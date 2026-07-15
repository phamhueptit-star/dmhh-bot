# 02 — Kiến trúc hệ thống

## Sơ đồ luồng dữ liệu

```
Người dùng (Lark App)
        │
        │ nhắn tin
        ▼
Lark Server
        │
        │ POST /webhook (HTTP)
        ▼
Cloudflare Tunnel (trycloudflare.com)
        │
        │ forward đến localhost
        ▼
Express Server (port 3000)  ← index.js
        │
        │ gọi handleMessage()
        ▼
Claude Handler              ← claude-handler.js
        │
        ├─── gọi Claude API (claude-sonnet-5)
        │         │
        │         │ tool_use: search_records / create_record
        │         ▼
        └─── Lark Client    ← lark-client.js
                  │
                  ├── GET  Lark Base (tìm kiếm)
                  └── POST Lark Base (tạo bản ghi)
        │
        │ reply text
        ▼
Lark Server → Người dùng
```

## Cấu trúc file

```
dmhh-bot/
├── docs/                     # Tài liệu (đọc trước khi code)
│   ├── 01-overview.md
│   ├── 02-architecture.md
│   ├── 03-database.md
│   ├── 04-conversation-flow.md
│   └── 05-api.md
├── index.js                  # Entry point — Express server + webhook handler
├── claude-handler.js         # AI logic — agentic loop, tool definitions
├── lark-client.js            # Lark API calls — token, send, search, create
├── system-prompt.js          # System prompt — nghiệp vụ + schema bảng
├── conversation-store.js     # In-memory history per user
├── cloudflared.exe           # Tunnel binary
├── .env                      # Credentials (không commit)
├── .env.example              # Template
├── package.json
├── CHANGELOG.md
└── SETUP.md
```

## Các thành phần chính

### index.js
- Nhận POST `/webhook` từ Lark
- Trả `{ challenge }` khi Lark verify URL
- Ack ngay `{ code: 0 }` trước khi xử lý (tránh Lark retry)
- Gọi `handleMessage()` async

### claude-handler.js
- Khởi tạo Anthropic client
- Định nghĩa 2 tools: `search_records`, `create_record`
- Vòng lặp agentic tối đa 6 lần
- Xử lý lệnh `/reset`

### lark-client.js
- Cache tenant_access_token (hết hạn tự refresh)
- `sendMessage(receiveId, type, content)`
- `searchRecords(keyword)` — tìm OR trên 3 field
- `createRecord(fields)` — ghi bản ghi mới

### system-prompt.js
- Định nghĩa vai trò, giới hạn quyền
- Schema đầy đủ bảng Lark Base
- 3 luồng nghiệp vụ chi tiết
- Định dạng bản tóm tắt gửi Quản lý

### conversation-store.js
- Map `userId → messages[]`
- Tối đa 20 tin nhắn/user
- `clearHistory(userId)` khi `/reset`
