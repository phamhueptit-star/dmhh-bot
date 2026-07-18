const Anthropic = require('@anthropic-ai/sdk');
const systemPrompt = require('./system-prompt');
const { getHistory, addMessage, clearHistory } = require('./conversation-store');
const { searchRecords, createRecord } = require('./lark-client');

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const tools = [
  {
    name: 'search_records',
    description: 'Tìm kiếm bản ghi trong Lark Base Quản trị DMHH RTE-RTD theo tên mã hoặc tên NVL',
    input_schema: {
      type: 'object',
      properties: {
        keyword: { type: 'string', description: 'Từ khóa tìm kiếm (tên mã chính hoặc tên NVL)' },
      },
      required: ['keyword'],
    },
  },
  {
    name: 'create_record',
    description: 'Tạo bản ghi mới vào Lark Base. CHỈ gọi sau khi Quản lý đã xác nhận duyệt.',
    input_schema: {
      type: 'object',
      properties: {
        fields: {
          type: 'object',
          description: 'Các field cần ghi (không điền field Formula/Auto)',
        },
      },
      required: ['fields'],
    },
  },
];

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
    role: m.role === 'assistant' ? 'assistant' : 'user',
    content: typeof m.content === 'string' ? m.content : JSON.stringify(m.content),
  }));

  for (let i = 0; i < 6; i++) {
    const response = await client.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 2048,
      system: systemPrompt,
      messages,
      tools,
    });

    // Collect text and tool_use blocks
    const textBlocks = response.content.filter((b) => b.type === 'text');
    const toolBlocks = response.content.filter((b) => b.type === 'tool_use');

    messages.push({ role: 'assistant', content: response.content });

    if (response.stop_reason === 'end_turn' || toolBlocks.length === 0) {
      const text = textBlocks.map((b) => b.text).join('').trim();
      addMessage(userId, 'assistant', text);
      return text || 'Có lỗi xảy ra. Vui lòng thử lại.';
    }

    // Run tools
    const toolResults = [];
    for (const tb of toolBlocks) {
      const result = await runTool(tb.name, tb.input);
      toolResults.push({ type: 'tool_result', tool_use_id: tb.id, content: result });
    }
    messages.push({ role: 'user', content: toolResults });
  }

  return 'Có lỗi xảy ra khi xử lý. Vui lòng thử lại.';
}

module.exports = { handleMessage };
