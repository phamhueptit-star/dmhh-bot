require('dotenv').config();
const express = require('express');
const crypto = require('crypto');
const { sendMessage } = require('./lark-client');
const { handleMessage } = require('./claude-handler');

const app = express();
app.use(express.json());

// Lark challenge verification (URL verification when setting up Event Subscription)
app.post('/webhook', async (req, res) => {
  const body = req.body;

  // URL verification handshake
  if (body.challenge) {
    return res.json({ challenge: body.challenge });
  }

  // Verify token
  if (process.env.LARK_VERIFICATION_TOKEN && body.token !== process.env.LARK_VERIFICATION_TOKEN) {
    console.warn('Invalid verification token');
    return res.status(403).json({ error: 'Forbidden' });
  }

  // Only handle message events
  const event = body.event;
  if (!event || body.header?.event_type !== 'im.message.receive_v1') {
    return res.json({ code: 0 });
  }

  // Ack immediately to avoid Lark retry
  res.json({ code: 0 });

  const msg = event.message;

  // Only handle text messages
  if (msg.message_type !== 'text') return;

  // Ignore messages sent by the bot itself
  if (event.sender?.sender_type === 'app') return;

  const senderId = event.sender?.sender_id?.open_id;
  if (!senderId) return;

  let userText = '';
  try {
    userText = JSON.parse(msg.content).text || '';
  } catch {
    return;
  }

  if (!userText.trim()) return;

  console.log(`[${new Date().toISOString()}] User ${senderId}: ${userText}`);

  try {
    const reply = await handleMessage(senderId, userText);
    // Reply in the same chat
    await sendMessage(msg.chat_id, 'chat_id', reply);
    console.log(`[${new Date().toISOString()}] Bot replied to ${senderId}`);
  } catch (err) {
    console.error('Error handling message:', err);
    await sendMessage(msg.chat_id, 'chat_id', 'Xin lỗi, có lỗi xảy ra. Vui lòng thử lại sau.');
  }
});

app.get('/health', (_req, res) => res.json({ status: 'ok', time: new Date().toISOString() }));

process.on('uncaughtException', (err) => console.error('[CRASH]', err));
process.on('unhandledRejection', (err) => console.error('[REJECTION]', err));

const PORT = process.env.PORT || 3000;
const server = app.listen(PORT, () => {
  console.log(`DMHH Bot server running on port ${PORT}`);
  console.log(`Webhook URL: http://YOUR_DOMAIN:${PORT}/webhook`);
});
server.on('error', (err) => {
  console.error('[SERVER ERROR]', err);
  process.exit(1);
});
