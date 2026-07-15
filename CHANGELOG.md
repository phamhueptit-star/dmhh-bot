# Changelog

## [1.0.0] — 2026-07-14

### Khởi tạo dự án
- Tạo Lark Custom App "DMHH Assistant" tại open.larksuite.com
- Cấu hình Bot feature, Permissions & Scopes
- Viết toàn bộ code bot (5 file JS)
- Kết nối Lark Base: `Wm6SbUcVua7MZBsZ0D2la3TUgLc` / table `tblErW6xJl2ORyqu`
- Tích hợp Claude API (`claude-sonnet-5`)
- Cài đặt cloudflared tunnel cho public HTTPS URL
- Cấu hình Event Subscription: `im.message.receive_v1`
- Thêm scope: "Get direct messages sent to bot"
- Submit version 1.0.0 lên workspace Sakuko (chờ Admin duyệt)

### Tính năng
- Luồng 1: Tra cứu công thức / NVL theo từ khóa
- Luồng 2: Đề xuất / khai báo mã mới với quy trình duyệt
- Luồng 3: Điều chỉnh công thức hiện có với quy trình duyệt
- Lưu lịch sử hội thoại per-user (in-memory, max 20 tin)
- Lệnh `/reset` xóa lịch sử

### Persona
- Thêm `docs/00-persona.md` — định nghĩa nhân vật Mio (AI Employee)
- Cập nhật `system-prompt.js` — áp dụng persona Mio: xưng em, gọi Anh/Chị, phong cách thân thiện chuyên nghiệp

### Tài liệu
- Thêm thư mục `docs/` với 5 file markdown
- `01-overview.md` — Tổng quan dự án
- `02-architecture.md` — Kiến trúc hệ thống
- `03-database.md` — Schema Lark Base
- `04-conversation-flow.md` — Luồng hội thoại chi tiết
- `05-api.md` — API Reference
