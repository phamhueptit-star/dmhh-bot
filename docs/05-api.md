# 05 — API Reference

## Lark API

### Lấy Tenant Access Token
```
POST https://open.larksuite.com/open-apis/auth/v3/tenant_access_token/internal
Body: { app_id, app_secret }
Response: { tenant_access_token, expire }
```
- Cache token, tự refresh khi hết hạn (expire - 60 giây)

---

### Gửi tin nhắn
```
POST https://open.larksuite.com/open-apis/im/v1/messages?receive_id_type={type}
Headers: Authorization: Bearer {token}
Body:
{
  receive_id: "chat_id hoặc open_id",
  msg_type: "text",
  content: JSON.stringify({ text: "nội dung" })
}
```
- `receive_id_type`: `chat_id` (nhóm/DM) hoặc `open_id` (user cụ thể)

---

### Tìm kiếm bản ghi Lark Base
```
POST https://open.larksuite.com/open-apis/bitable/v1/apps/{appToken}/tables/{tableId}/records/search
Headers: Authorization: Bearer {token}
Body:
{
  filter: {
    conjunction: "or",
    conditions: [
      { field_name: "Tên mã chính", operator: "contains", value: ["keyword"] },
      { field_name: "Tên NVL", operator: "contains", value: ["keyword"] },
      { field_name: "Tên NVL điều chỉnh", operator: "contains", value: ["keyword"] }
    ]
  },
  page_size: 20
}
```

---

### Tạo bản ghi Lark Base
```
POST https://open.larksuite.com/open-apis/bitable/v1/apps/{appToken}/tables/{tableId}/records
Headers: Authorization: Bearer {token}
Body:
{
  fields: {
    "Tên mã chính": "SKK-001",
    "Quy cách món chính": "Suất",
    "Dung tích/khối lượng": "250g",
    "Ngày dự kiến bán": 1720000000000,  // timestamp ms
    "Tên NVL": "Cơm",
    "Quy cách món phụ": "Gram",
    "Định lượng": 200,
    "% Hao hụt": 0.05
  }
}
```

---

## Claude API (Anthropic)

### Tạo message với tools
```javascript
client.messages.create({
  model: "claude-sonnet-5",
  max_tokens: 2048,
  system: systemPrompt,
  tools: [search_records_tool, create_record_tool],
  messages: conversationHistory
})
```

### Tool definitions

**search_records**
```json
{
  "name": "search_records",
  "description": "Tìm kiếm bản ghi trong Lark Base theo tên mã hoặc tên NVL",
  "input_schema": {
    "type": "object",
    "properties": {
      "keyword": { "type": "string" }
    },
    "required": ["keyword"]
  }
}
```

**create_record**
```json
{
  "name": "create_record",
  "description": "Tạo bản ghi mới. CHỈ gọi sau khi Quản lý xác nhận duyệt.",
  "input_schema": {
    "type": "object",
    "properties": {
      "fields": { "type": "object" }
    },
    "required": ["fields"]
  }
}
```

---

## Webhook từ Lark

### URL Verification (khi cài đặt lần đầu)
```
POST /webhook
Body: { challenge: "xxx" }
Response: { challenge: "xxx" }
```

### Sự kiện tin nhắn (im.message.receive_v1)
```json
{
  "header": { "event_type": "im.message.receive_v1" },
  "event": {
    "sender": {
      "sender_id": { "open_id": "ou_xxx" },
      "sender_type": "user"
    },
    "message": {
      "message_type": "text",
      "chat_id": "oc_xxx",
      "content": "{\"text\": \"nội dung tin nhắn\"}"
    }
  }
}
```

---

## Biến môi trường (.env)

| Biến | Mô tả |
|---|---|
| `LARK_APP_ID` | App ID từ Lark Developer Console |
| `LARK_APP_SECRET` | App Secret từ Lark Developer Console |
| `LARK_VERIFICATION_TOKEN` | Token xác thực webhook (tùy chọn) |
| `LARK_BASE_APP_TOKEN` | Token của Lark Base |
| `LARK_TABLE_ID_MAIN` | ID bảng chính trong Lark Base |
| `ANTHROPIC_API_KEY` | API Key Claude (Anthropic Console) |
| `PORT` | Port server (mặc định 3000) |
