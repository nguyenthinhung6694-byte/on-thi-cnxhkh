# Ôn thi CNXHKH — Chủ nghĩa xã hội khoa học

Ứng dụng web ôn thi trắc nghiệm môn **Chủ nghĩa xã hội khoa học (CNXHKH)** xây dựng bằng **React + Vite + Tailwind CSS + Lucide React**, thiết kế tối giản, dịu mắt cho phiên đọc kéo dài.

## Tính năng chính

1. **Giao diện dịu mắt 3 chế độ**: Chuyển đổi linh hoạt giữa **Light Mode** (nền giấy ấm), **Dark Mode** (nền tối học đêm) và **Grayscale Mode** (đơn sắc kiểu e-ink đọc lâu không mỏi mắt), tự động lưu lựa chọn.
2. **Module 1 — Ôn Lý thuyết & Mẹo giải**:
   - Đầy đủ khung 7 chương (đã nạp sẵn dữ liệu mẫu đầy đủ cho **Chương 1** và **Chương 2**).
   - Mỗi chương gồm 3 tab: *Kiến thức cốt lõi*, *Từ khóa & Bẫy trắc nghiệm*, *Câu nói kinh điển & Tác phẩm*.
   - Thanh tìm kiếm nhanh từ khóa (trong chương hiện tại hoặc toàn bộ 7 chương) có highlight kết quả.
3. **Module 2 — Luyện đề theo chương**:
   - Chọn từng chương cụ thể để làm trắc nghiệm (44 câu mẫu cho Chương 1 & 2).
   - Chế độ **Chấm điểm ngay sau mỗi câu (Học thuộc)** hiển thị tức thì `ExplanationCard` 3 phần, hoặc chế độ làm hết rồi nộp.
4. **Module 3 — Thi thử 40 câu (Xáo trộn)**:
   - Tự động rút ngẫu nhiên 40 câu phân bổ đều theo các chương, xáo trộn cả thứ tự câu hỏi và thứ tự đáp án A/B/C/D.
   - Đồng hồ đếm ngược 45 phút (tự nộp khi hết giờ), bảng danh sách câu hỏi (**Question Palette**) nhảy câu nhanh & đánh dấu câu xem lại.
   - Chấm điểm thang 10, thống kê theo chương và xem lại từng câu kèm `ExplanationCard`.
5. **Module 4 — Sổ tay câu sai & Thống kê**:
   - Tự động lưu mọi câu làm sai vào `localStorage`.
   - Biểu đồ tỷ lệ đúng/sai theo từng chương, lịch sử thi thử và chế độ **Ôn lại riêng các câu sai**.
6. **ExplanationCard 3 phần**: Mỗi câu hỏi sau khi trả lời hoặc nộp bài đều hiển thị đầy đủ *Giải thích logic*, *Cảnh báo bẫy đề thi* và *Kiến thức mở rộng*.

## Chạy dự án

```bash
npm install
npm run dev
```

Build bản production:

```bash
npm run build
```
