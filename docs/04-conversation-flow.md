# 04 — Conversation Flow

## Luồng 0 — Chào hỏi / Không rõ ý định

```
Người dùng: "xin chào" / "em ơi" / câu không rõ
      ↓
Bot: Giới thiệu bản thân + liệt kê 3 việc có thể giúp
```

---

## Luồng 1 — TRA CỨU công thức / NVL

```
Người dùng: "tra cứu [tên mã hoặc tên NVL]"
      ↓
Bot gọi search_records(keyword)
      ↓
      ├── Tìm thấy 1 kết quả → Hiển thị chi tiết
      │
      ├── Tìm thấy nhiều kết quả → Liệt kê, hỏi chọn mã nào
      │         Người dùng chọn → Bot hiển thị chi tiết mã đó
      │
      └── Không tìm thấy → Thông báo, gợi ý từ khóa khác
```

**Thông tin hiển thị khi tìm thấy:**
- Tên mã chính, Quy cách, Dung tích/KL, Ngày dự kiến bán
- Danh sách NVL: Tên NVL | Quy cách | Định lượng | % Hao hụt

---

## Luồng 2 — ĐỀ XUẤT / KHAI BÁO MÓN MỚI

```
Người dùng: "tôi muốn đề xuất món mới" / "khai báo mã mới"
      ↓
Bot hỏi lần lượt (nếu chưa cung cấp):
  1. Tên mã chính?
  2. Quy cách món chính? (Suất/Pcs/Gram/Ml)
  3. Dung tích/khối lượng?
  4. Ngày dự kiến bán?
  5. Tên NVL thứ 1?
     → Quy cách món phụ?
     → Định lượng?
     → % Hao hụt?
  6. Còn NVL nào nữa không?
     → Có: lặp lại bước 5
     → Không: sang bước tiếp
      ↓
Bot kiểm tra trùng lặp tên mã (search_records)
      ↓
      ├── Trùng → Cảnh báo, hỏi có muốn tiếp tục không
      └── Không trùng → Tổng hợp bản tóm tắt
      ↓
Bot gửi bản tóm tắt:
  📋 ĐỀ XUẤT MÓN MỚI — Chờ duyệt
  Tên mã chính: ...
  Quy cách: ... | Dung tích/KL: ... | Ngày dự kiến bán: ...
  NVL:
   • [Tên NVL] | Quy cách: ... | Định lượng: ... | % Hao hụt: ...%
  ---
  Xác nhận để cập nhật vào hệ thống? (Duyệt / Từ chối / Yêu cầu sửa)
      ↓
      ├── Quản lý: "duyệt" / "OK" / "đồng ý"
      │     → Bot gọi create_record → Thông báo thành công + Record ID
      │
      ├── Quản lý: "từ chối"
      │     → Bot ghi nhận, kết thúc luồng
      │
      └── Quản lý: "sửa [field] thành [giá trị]"
            → Bot cập nhật thông tin → Gửi lại tóm tắt mới
```

---

## Luồng 3 — ĐIỀU CHỈNH CÔNG THỨC

```
Người dùng: "điều chỉnh công thức" / "sửa mã [tên]"
      ↓
Bot hỏi: Tên mã chính cần điều chỉnh?
      ↓
Bot gọi search_records(tên mã)
      ↓
      ├── Không tìm thấy → Thông báo, hỏi lại
      └── Tìm thấy → Hiển thị công thức HIỆN TẠI
      ↓
Bot hỏi lần lượt:
  1. Tên NVL cần điều chỉnh?
  2. Quy cách điều chỉnh?
  3. Định lượng mới?
  4. % Hao hụt mới?
  5. Lí do điều chỉnh?
  6. Ngày mong muốn áp dụng?
      ↓
Bot gửi bản so sánh:
  📋 ĐIỀU CHỈNH CÔNG THỨC — Chờ duyệt
  Mã: [Tên mã chính]
  NVL điều chỉnh: [Tên NVL]
  | Field        | Cũ    | Mới   |
  |--------------|-------|-------|
  | Định lượng   | ...   | ...   |
  | % Hao hụt   | ...%  | ...%  |
  Lí do: ...
  Ngày áp dụng: ...
  ---
  Xác nhận để cập nhật vào hệ thống? (Duyệt / Từ chối / Yêu cầu sửa)
      ↓
      ├── Duyệt → create_record → Thành công
      ├── Từ chối → Kết thúc
      └── Sửa → Cập nhật → Gửi lại tóm tắt
```

---

## Ví dụ hội thoại — Thêm món mới

```
👤 Anh/Chị: Mio ơi, em ơi thêm món mới giúp anh

🤖 Mio: Dạ, anh cho em biết tên mã chính của món mới là gì ạ?

👤 Anh/Chị: SKK-RTE-088

🤖 Mio: Dạ. Quy cách món chính là gì ạ? (Suất / Pcs / Gram / Ml)

👤 Anh/Chị: Suất

🤖 Mio: Dạ. Dung tích/khối lượng của món là bao nhiêu ạ?

👤 Anh/Chị: 350g

🤖 Mio: Dạ. Ngày dự kiến bán là ngày nào ạ? (định dạng dd/mm/yyyy)

👤 Anh/Chị: 01/08/2026

🤖 Mio: Dạ. Anh cho em biết tên NVL thứ 1 là gì ạ?

👤 Anh/Chị: Cơm trắng

🤖 Mio: Quy cách của Cơm trắng là gì ạ? (Pcs / Suất / Gram / Ml)

👤 Anh/Chị: Gram

🤖 Mio: Định lượng Cơm trắng là bao nhiêu gram ạ?

👤 Anh/Chị: 200

🤖 Mio: % Hao hụt của Cơm trắng là bao nhiêu ạ? (VD: 5% → nhập 5)

👤 Anh/Chị: 3

🤖 Mio: Dạ. Anh có thêm NVL nào nữa không ạ?

👤 Anh/Chị: có, Thịt kho

🤖 Mio: Quy cách của Thịt kho là gì ạ? (Pcs / Suất / Gram / Ml)

👤 Anh/Chị: Gram

🤖 Mio: Định lượng Thịt kho là bao nhiêu gram ạ?

👤 Anh/Chị: 120

🤖 Mio: % Hao hụt của Thịt kho là bao nhiêu ạ?

👤 Anh/Chị: 5

🤖 Mio: Dạ. Anh có thêm NVL nào nữa không ạ?

👤 Anh/Chị: không

🤖 Mio: Em kiểm tra trùng mã... không tìm thấy mã SKK-RTE-088 trong hệ thống.

📋 ĐỀ XUẤT MÓN MỚI — Chờ duyệt
Tên mã chính: SKK-RTE-088
Quy cách: Suất  |  Dung tích/KL: 350g  |  Ngày dự kiến bán: 01/08/2026
NVL:
 • Cơm trắng | Gram | 200g | Hao hụt: 3%
 • Thịt kho  | Gram | 120g | Hao hụt: 5%
---
Anh/Chị xác nhận để em cập nhật vào hệ thống không ạ? (Duyệt / Từ chối / Yêu cầu sửa)

👤 Anh/Chị: duyệt

🤖 Mio: Dạ, em đã tạo bản ghi thành công ạ! ✅
Mã SKK-RTE-088 đã được lưu vào hệ thống.
```

---

## Lệnh đặc biệt

| Lệnh | Hành động |
|---|---|
| `/reset` | Xóa lịch sử hội thoại, bắt đầu lại |

---

## Quy tắc hội thoại

- Không tự suy diễn / điền thông tin chưa được cung cấp
- Hỏi từng field một, không hỏi dồn
- Nếu người dùng yêu cầu "ghi luôn không cần duyệt" → từ chối
- Giọng văn ngắn gọn, chuyên nghiệp
- Cảnh báo khi phát hiện tên mã có khả năng trùng lặp
