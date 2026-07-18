const { GoogleGenerativeAI } = require('@google/generative-ai');
const systemPrompt = require('./system-prompt');
const { getHistory, addMessage, clearHistory } = require('./conversation-store');
const { searchRecords, createRecord } = require('./lark-client');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

const tools = [{
  functionDeclarations: [
    {
      name: 'search_records',
      description: 'Tìm kiếm bản ghi trong Lark Base Quản trị DMHH RTE-RTD theo tên mã hoặc tên NVL',
      parameters: {
        type: 'OBJECT',
        properties: {
          keyword: { type: 'STRING', description: 'Từ khóa tìm kiếm (tên mã chính hoặc tên NVL)' },
        },
        required: ['keyword'],
      },
    },
    {
      name: 'create_record',
      description: 'Tạo bản ghi mới vào Lark Base. CHỈ gọi sau khi Quản lý đã xác nhận duyệt.',
      parameters: {
        type: 'OBJECT',
        properties: {
          fields: { type: 'OBJECT', description: 'Các field cần ghi (không điền field Formula/Auto)' },
        },
        required: ['fields'],
      },
    },
  ],
}];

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

  const model = genAI.getGenerativeModel({
    model: 'gemini-2.0-flash',
    systemInstruction: systemPrompt,
    tools,
  });

  const history = getHistory(userId);
  const geminiHistory = history.slice(0, -1).map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: typeof m.content === 'string' ? m.content : JSON.stringify(m.content) }],
  }));

  const chat = model.startChat({ history: geminiHistory });

  let result = await chat.sendMessage(userText);

  for (let i = 0; i < 5; i++) {
    const response = result.response;
    const fnCalls = response.functionCalls();
    if (!fnCalls || fnCalls.length === 0) {
      const text = response.text().trim();
      addMessage(userId, 'assistant', text);
      return text || 'Có lỗi xảy ra. Vui lòng thử lại.';
    }

    const fnResults = [];
    for (const fn of fnCalls) {
      const toolResult = await runTool(fn.name, fn.args);
      fnResults.push({ functionResponse: { name: fn.name, response: { result: toolResult } } });
    }
    result = await chat.sendMessage(fnResults);
  }

  return 'Có lỗi xảy ra khi xử lý. Vui lòng thử lại.';
}

module.exports = { handleMessage };
