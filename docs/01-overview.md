# 01 — Tổng quan dự án

## Tên dự án
**DMHH Assistant** — Bot Lark AI hỗ trợ Quản trị Định mức Hao hụt RTE-RTD

## Mục tiêu
Tạo một tài khoản bot riêng trên Lark workspace Sakuko. Khi người dùng nhắn tin, bot tự động trả lời bằng Claude AI, hỗ trợ 3 nghiệp vụ chính của Phòng Ngành hàng.

## Công nghệ
| Thành phần | Công nghệ |
|---|---|
| Bot platform | Lark Custom App (larksuite.com) |
| AI | Claude claude-sonnet-5 (Anthropic API) |
| Server | Node.js + Express |
| Database | Lark Bitable (Base) |
| Tunnel | Cloudflare Quick Tunnel (trycloudflare.com) |

## Người dùng mục tiêu
- Nhân viên Phòng Ngành hàng Sakuko
- Quản lý phê duyệt đề xuất

## Phạm vi
- ✅ Tra cứu công thức / NVL trong Lark Base
- ✅ Lập đề xuất mã mới, gửi Quản lý duyệt
- ✅ Điều chỉnh công thức hiện có, gửi Quản lý duyệt
- ✅ Ghi vào Lark Base sau khi Quản lý xác nhận
- ❌ Không tự động duyệt
- ❌ Không xóa / sửa bản ghi đã tạo
