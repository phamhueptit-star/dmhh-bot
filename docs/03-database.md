# 03 — Database (Lark Base)

## Thông tin kết nối

| Thuộc tính | Giá trị |
|---|---|
| Base App Token | `Wm6SbUcVua7MZBsZ0D2la3TUgLc` |
| Table ID | `tblErW6xJl2ORyqu` |
| Tên bảng | 1. ĐỀ XUẤT MÓN MỚI RTE-RTD |
| Workspace | Sakuko (sakukovn.sg.larksuite.com) |

## Schema bảng

### Nhóm 1 — MÓN CHÍNH (Đề xuất mới)

| Field | Kiểu | Bắt buộc | Ghi chú |
|---|---|---|---|
| Tên mã chính | Text | ✅ | Tên định danh món |
| Quy cách món chính | SingleSelect | ✅ | Suất / Pcs / Gram / Ml |
| Dung tích/khối lượng | Text | ✅ | VD: 250g, 500ml |
| Ngày dự kiến bán | DateTime | ✅ | Định dạng yyyy/MM/dd |
| Hình ảnh đính kèm | Attachment | ❌ | Không bắt buộc |

### Nhóm 2 — MÓN PHỤ / NVL

| Field | Kiểu | Bắt buộc | Ghi chú |
|---|---|---|---|
| Tên NVL | Text | ✅ | |
| Quy cách món phụ | SingleSelect | ✅ | Pcs / Suất / Gram / Ml |
| Định lượng | Number | ✅ | |
| % Hao hụt | Number | ✅ | Dạng thập phân: 5% → 0.05 |
| Đơn giá dự kiến (1g) | Number | ❌ | |
| NVL sử dụng | Formula | 🚫 | AUTO = Định lượng / (1 − % Hao hụt) |
| Tổng GT thành phần | Formula | 🚫 | AUTO = NVL sử dụng × Đơn giá |

### Nhóm 3 — ĐIỀU CHỈNH CÔNG THỨC

| Field | Kiểu | Bắt buộc | Ghi chú |
|---|---|---|---|
| Tên NVL điều chỉnh | Text | ✅ | |
| Quy cách điều chỉnh | SingleSelect | ✅ | Pcs / Suất / Gram / Ml |
| Định lượng điều chỉnh | Number | ✅ | |
| % Hao hụt điều chỉnh | Number | ✅ | Dạng thập phân |
| Lí do điều chỉnh | Text | ✅ | |
| Ngày mong muốn áp dụng | DateTime | ✅ | Định dạng yyyy/MM/dd |
| NVL sử dụng điều chỉnh | Formula | 🚫 | AUTO |
| Cost điều chỉnh (1g) | Formula | 🚫 | AUTO |

### Nhóm 4 — TRẠNG THÁI (chỉ Quản lý cập nhật)

| Field | Kiểu | Ghi chú |
|---|---|---|
| Ngành hàng xử lí tạo mã | SingleSelect | Hoàn thành |
| Ngành hàng đ/c BOM | SingleSelect | Đã hoàn thành |
| Thông báo NH | Checkbox | |
| Thông báo NH đ/c Bom | Checkbox | |

### Nhóm 5 — AUTO-FILL (hệ thống tự điền)

| Field | Ghi chú |
|---|---|
| STT | Tự tăng |
| Ngày yêu cầu | Ngày tạo bản ghi |
| Người tạo | User Lark |

## Quy tắc ghi dữ liệu

- 🚫 **KHÔNG bao giờ** điền các field Formula/Auto vào `create_record`
- ✅ **CHỈ** ghi khi Quản lý xác nhận bằng: "duyệt" / "OK" / "đồng ý"
- ⚠️ Kiểm tra trùng "Tên mã chính" trước khi tạo mới
- DateTime phải truyền dạng **timestamp milliseconds**
