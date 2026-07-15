const Groq = require('groq-sdk');
const systemPrompt = require('./system-prompt');
const { getHistory, addMessage, clearHistory } = require('./conversation-store');
const { searchRecords, createRecord } = require('./lark-client');

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

const tools = [
  {
    type: 'function',
    function: {
      name: 'search_records',
      description: 'Tìm kiếm bản ghi trong Lark Base Quản trị DMHH RTE-RTD theo tên mã hoặc tên NVL',
      parameters: {
        type: 'object',
        properties: {
          keyword: { type: 'string', description: 'Từ khóa tìm kiếm (tên mã chính hoặc tên NVL)' },
        },
        required: ['keyword'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'create_record',
      description: 'Tạo bản ghi mới vào Lark Base. CHỈ gọi sau khi Quản lý đã xác nhận duyệt.',
      parameters: {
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

  const messages = [
    { role: 'system', content: systemPrompt },
    ...getHistory(userId).map((m) => ({
      role: m.role === 'assistant' ? 'assistant' : 'user',
      content: typeof m.content === 'string' ? m.content : JSON.stringify(m.content),
    })),
  ];

  for (let i = 0; i < 6; i++) {
    let response;
    try {
      response = await groq.chat.completions.create({
        model: 'llama-3.1-8b-instant',
        messages,
        tools,
        tool_choice: 'auto',
        max_tokens: 2048,
      });
    } catch (err) {
      // Groq rejects malformed tool calls — try to parse failed_generation and run tool
      if (err?.status === 400 && err?.error?.code === 'tool_use_failed') {
        const failed = err.error.failed_generation || '';
        // Parse <function=name{...}> or <function=name>{...}</function>
        const m = failed.match(/<function=(\w+)[>{]({[\s\S]*?})/);
        if (m) {
          try {
            const toolName = m[1];
            const toolArgs = JSON.parse(m[2]);
            const toolResult = await runTool(toolName, toolArgs);
            messages.push({
              role: 'assistant',
              content: null,
              tool_calls: [{ id: 'recovered_' + i, type: 'function', function: { name: toolName, arguments: JSON.stringify(toolArgs) } }],
            });
            messages.push({ role: 'tool', tool_call_id: 'recovered_' + i, content: toolResult });
            continue;
          } catch { /* fall through to text fallback */ }
        }
        const fallback = await groq.chat.completions.create({
          model: 'llama-3.1-8b-instant',
          messages: messages.filter((m) => m.role !== 'tool'),
          max_tokens: 2048,
        });
        const text = fallback.choices[0].message.content || '';
        addMessage(userId, 'assistant', text);
        return text;
      }
      throw err;
    }

    const msg = response.choices[0].message;
    messages.push(msg);

    // Detect tool calls — either structured (tool_calls) or text-embedded (<function=...>)
    let toolCalls = msg.tool_calls || [];
    if (toolCalls.length === 0 && msg.content) {
      const match = msg.content.match(/<function=(\w+)>([\s\S]*?)<\/function>/);
      if (match) {
        try {
          toolCalls = [{ id: 'text_tc_' + i, function: { name: match[1], arguments: match[2] } }];
        } catch { /* ignore */ }
      }
    }

    if (toolCalls.length === 0) {
      const text = (msg.content || '').replace(/<function[\s\S]*?<\/function>/g, '').trim();
      addMessage(userId, 'assistant', text);
      return text || 'Có lỗi xảy ra. Vui lòng thử lại.';
    }

    for (const tc of toolCalls) {
      const args = JSON.parse(tc.function.arguments);
      const result = await runTool(tc.function.name, args);
      messages.push({
        role: 'tool',
        tool_call_id: tc.id,
        content: result,
      });
    }
  }

  return 'Có lỗi xảy ra khi xử lý. Vui lòng thử lại.';
}

module.exports = { handleMessage };
