const https = require('https');
const systemPrompt = require('./system-prompt');
const { getHistory, addMessage, clearHistory } = require('./conversation-store');
const { searchRecords, createRecord } = require('./lark-client');

async function geminiRequest(messages) {
  const apiKey = process.env.GEMINI_API_KEY;
  const body = JSON.stringify({
    system_instruction: { parts: [{ text: systemPrompt }] },
    contents: messages,
    tools: [{
      function_declarations: [
        {
          name: 'search_records',
          description: 'Tìm kiếm bản ghi trong Lark Base theo tên mã hoặc tên NVL',
          parameters: {
            type: 'OBJECT',
            properties: { keyword: { type: 'STRING', description: 'Từ khóa tìm kiếm' } },
            required: ['keyword'],
          },
        },
        {
          name: 'create_record',
          description: 'Tạo bản ghi mới vào Lark Base. CHỈ gọi sau khi Quản lý đã xác nhận duyệt.',
          parameters: {
            type: 'OBJECT',
            properties: { fields: { type: 'OBJECT', description: 'Các field cần ghi' } },
            required: ['fields'],
          },
        },
      ],
    }],
    generation_config: { max_output_tokens: 2048 },
  });

  return new Promise((resolve, reject) => {
    const req = https.request({
      hostname: 'generativelanguage.googleapis.com',
      path: `/v1/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) },
    }, (res) => {
      let raw = '';
      res.on('data', (c) => (raw += c));
      res.on('end', () => {
        try { resolve(JSON.parse(raw)); } catch { resolve({ raw }); }
      });
    });
    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

async function runTool(name, args) {
  if (name === 'search_records') {
    const res = await searchRecords(args.keyword);
    if (!res || res.code !== 0) return `Lỗi tìm kiếm: ${JSON.stringify(res?.msg || res)}`;
    const items = res.data?.items || [];
    if (items.length === 0) return `Không tìm thấy bản ghi nào với từ khóa "${args.keyword}".`;
    const exclude = ['STT', 'Ngày yêu cầu', 'Người', 'NVL sử dụng', 'Tổng GT thành phần',
      'NVL sử dụng điều chỉnh', 'Cost điều chỉnh (1g)'];
    const cleaned = items.map((r) => {
      const f = {};
      for (const [k, v] of Object.entries(r.fields || {})) {
        if (!exclude.includes(k) && v !== null && v !== '') f[k] = v;
      }
      return f;
    });
    return JSON.stringify(cleaned, null, 2);
  }
  if (name === 'create_record') {
    const res = await createRecord(args.fields);
    if (!res || res.code !== 0) return `Lỗi tạo bản ghi: ${JSON.stringify(res?.msg || res)}`;
    return `✅ Đã tạo bản ghi thành công. Record ID: ${res.data?.record?.record_id}`;
  }
  return 'Tool không xác định.';
}

async function handleMessage(userId, userText) {
  if (userText.trim().toLowerCase() === '/reset') {
    clearHistory(userId);
    return '🔄 Đã xóa lịch sử hội thoại. Anh/Chị có thể bắt đầu lại ạ.';
  }

  addMessage(userId, 'user', userText);

  const messages = getHistory(userId).map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: typeof m.content === 'string' ? m.content : JSON.stringify(m.content) }],
  }));

  for (let i = 0; i < 6; i++) {
    const response = await geminiRequest(messages);

    if (response.error) {
      console.error('Gemini error:', JSON.stringify(response.error));
      return 'Xin lỗi, có lỗi xảy ra. Vui lòng thử lại.';
    }

    const candidate = response.candidates?.[0];
    if (!candidate) return 'Xin lỗi, không có phản hồi. Vui lòng thử lại.';

    const parts = candidate.content?.parts || [];
    const textParts = parts.filter((p) => p.text);
    const fnParts = parts.filter((p) => p.functionCall);

    messages.push({ role: 'model', parts });

    if (fnParts.length === 0) {
      const text = textParts.map((p) => p.text).join('').trim();
      addMessage(userId, 'assistant', text);
      return text || 'Xin lỗi, có lỗi xảy ra. Vui lòng thử lại.';
    }

    const toolResults = [];
    for (const fp of fnParts) {
      const result = await runTool(fp.functionCall.name, fp.functionCall.args);
      toolResults.push({ functionResponse: { name: fp.functionCall.name, response: { result } } });
    }
    messages.push({ role: 'user', parts: toolResults });
  }

  return 'Xin lỗi, có lỗi xảy ra. Vui lòng thử lại.';
}

module.exports = { handleMessage };
