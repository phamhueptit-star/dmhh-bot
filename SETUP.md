# DMHH Bot — Hướng dẫn cài đặt

## Thông tin đã có sẵn (đã điền vào .env)
- **LARK_BASE_APP_TOKEN**: `Wm6SbUcVua7MZBsZ0D2la3TUgLc`
- **LARK_TABLE_ID_MAIN**: `tblErW6xJl2ORyqu` (bảng "1. ĐỀ XUẤT MÓN MỚI RTE-RTD")

## Bước 1 — Tạo Lark Custom App (Bot)

1. Truy cập https://open.larksuite.com/app
2. Nhấn **Create App** → **Custom App**
3. Đặt tên: `DMHH Assistant`
4. Vào **Features** → bật **Bot**
5. Vào **Permissions & Scopes** → thêm các quyền:
   - `im:message` — đọc & gửi tin nhắn
   - `im:message.receive_v1` — nhận sự kiện tin nhắn
   - `bitable:app:readonly` — đọc Lark Base
   - `bitable:record:create` — tạo bản ghi khi được duyệt
6. Vào **Credentials & Basic Info** → copy:
   - `App ID` → điền vào `.env`: `LARK_APP_ID`
   - `App Secret` → điền vào `.env`: `LARK_APP_SECRET`

## Bước 2 — Cấu hình Webhook (Event Subscription)

1. Vào tab **Event Subscriptions**
2. **Request URL**: `https://YOUR_DOMAIN/webhook`
   - Dùng ngrok nếu chạy local: `ngrok http 3000` → lấy URL https
3. Copy **Verification Token** → điền vào `.env`: `LARK_VERIFICATION_TOKEN`
4. Nhấn **Add Event** → thêm: `im.message.receive_v1`
5. Lưu lại

## Bước 3 — Điền API Key Claude

Mở file `.env` và điền:
```
ANTHROPIC_API_KEY=sk-ant-...
LARK_APP_ID=cli_...
LARK_APP_SECRET=...
LARK_VERIFICATION_TOKEN=...
```

## Bước 4 — Chạy bot

```bash
cd "D:\Forder AI Agent\Sakuko-LarkCLI\dmhh-bot"
npm start
```

## Bước 5 — Publish App lên workspace Sakuko

1. Lark Developer Console → **App Release** → **Create Version**
2. Submit → Workspace Admin phê duyệt
3. Sau khi được duyệt, người dùng trong workspace có thể tìm và chat với bot

## Dùng ngrok (local development)

```bash
ngrok http 3000
# Copy URL dạng https://xxxx.ngrok.io
# Dán vào Event Subscription > Request URL trên Lark Developer Console
```

## Lệnh người dùng
- `/reset` — Xóa lịch sử hội thoại với bot, bắt đầu lại

## Cấu trúc file
```
dmhh-bot/
├── index.js              # Server Express + webhook handler
├── claude-handler.js     # Xử lý AI + tool calls
├── lark-client.js        # Gọi Lark API (gửi tin, đọc/ghi Base)
├── conversation-store.js # Lưu lịch sử hội thoại theo user
├── system-prompt.js      # System prompt đầy đủ
├── .env                  # Cấu hình (app_token đã điền sẵn)
└── .env.example          # Template
```
