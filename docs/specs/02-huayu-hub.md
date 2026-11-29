# 🏮 ĐẶC TẢ MINI-APP #2: HUÁYǓ HUB (华语枢纽) — HỌC TIẾNG TRUNG ALL-IN-ONE

> **Mã Mini-App:** `CHINESE` | **Phím tắt:** `Alt + 2` | **Phiên bản:** `v2.0.0`  
> **Cập nhật lần cuối:** `2026-11-29`  
> **Dữ liệu chính (`MonkDatabaseSchema`):** `huayuHub` (`favorites`, `customResources`, `themeMode`)  
> **File nguồn chính:** `src/views/HuayuHubView.tsx`, `src/data/huayuHubData.ts`

---

## 1. Mục Đích & Vai Trò
Cổng tài nguyên học tiếng Trung tập trung (tích hợp nguyên bản từ ứng dụng ngoài Desktop `all in one chinese`), giúp tìm nhanh công cụ Nghe – Nói – Đọc – Từ vựng – Ngữ pháp – Luyện đề HSK/TOCFL – Từ điển – Video, lưu tài nguyên cá nhân và khởi chạy phiên học Pomodoro ngay lập tức.

---

## 2. Danh Sách Tính Năng Chi Tiết
1. **Kho 35 Tài Nguyên Tinh Tuyển Sẵn Có (`HUAYU_INITIAL_RESOURCES`)**:
   - Đầy đủ 35 nguồn học chuẩn (Pleco, Hanzii Dict, MDBG, HanziCraft, Du Chinese, Dong Chinese, Slow Chinese, ChinesePod, HSK Mock, AllSet Learning Grammar Wiki, Migaku...) kèm mô tả, mẹo dùng thực tế (`tips`), nhãn học phí (`pricing`) và thẻ kỹ năng.
2. **Phân Loại & Lọc Siêu Tốc**:
   - **9 Danh mục**: Tất Cả, Luyện Nghe & Podcast, Luyện Nói & Phát Âm, Đọc Hiểu & Bài Khóa, Từ Vựng & Hán Tự, Ngữ Pháp Chuyên Sâu, Luyện Đề (HSK/TOCFL), Từ Điển & Tra Cứu, Kênh Youtube & Video.
   - **Lọc theo Cấp độ**: Mọi cấp độ / Sơ cấp (HSK 1–2) / Trung cấp (HSK 3–4) / Cao cấp (HSK 5–6+).
   - **Tìm kiếm nhanh** bằng phím tắt `/` (khớp tên, mô tả, mẹo, tags) & lọc **Chỉ xem Yêu thích ⭐**.
3. **Cá Nhân Hóa Toàn Diện**:
   - Đánh dấu **Yêu thích ⭐** (hiện số lượng ngay trên thanh Super App).
   - **Tự thêm / xóa Link tài nguyên cá nhân** (kèm danh mục, cấp độ, mô tả, mẹo & tags).
   - **Chuyển giao diện Tối / Sáng** riêng cho Huáyǔ Hub (`themeMode: 'dark' | 'light'`).
   - **Danh ngôn tiếng Trung mỗi ngày** (chữ Hán + Pinyin + Nghĩa tiếng Việt + Tác giả, bấm đổi câu khác).
4. **Bộ Công Cụ Học Tích Hợp**:
   - **Modal Bảng Pinyin & 4 Thanh Điệu**: 23 thanh mẫu, 24 vận mẫu và mô tả chuẩn 4 thanh điệu + thanh nhẹ.
   - **Modal Lộ Trình Học 3 Giai Đoạn & Quy tắc 70–20–10**: định hướng từ số 0 đến HSK 5–6+.
   - **Sao lưu / Nhập JSON tương thích 100%** với file backup (`huayu-hub-backup-*.json`) của bản `index.html` độc lập cũ.

---

## 3. Tích Hợp Liên App
- **Nút `⏱️ Học Pomo` trên từng thẻ tài nguyên**: Bấm 1 chạm để tự động tạo/mở phiên Pomodoro học tiếng Trung trong **Lên Núi (`MONK`)** và cộng thẳng phút học vào **Quỹ Thời Gian**, đồng thời giữ link tài nguyên mở sẵn trên trình duyệt.

---

## 4. Lịch Sử Phiên Bản Mini-App
- **`v2.0.0` (2026-11-29)**: Chuyển đổi hoàn chỉnh từ ứng dụng tĩnh `all in one chinese` thành Mini-App #2 (`Alt+2`) trong Super App, loại bỏ phụ thuộc CDN ngoài, lưu đồng bộ trong `len-nui-db.json`, tương thích JSON backup cũ và thêm nút `⏱️ Học Pomo`.
