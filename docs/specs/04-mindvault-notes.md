# 🧠 ĐẶC TẢ MINI-APP #4: MINDVAULT — SỔ GHI CHÚ, NHẬT KÝ & TƯ DUY

> **Mã Mini-App:** `NOTES` | **Phím tắt:** `Alt + 4` | **Phiên bản:** `v2.7.2`  
> **Cập nhật lần cuối:** `2026-11-29`  
> **Dữ liệu chính (`MonkDatabaseSchema`):** `notesHub` (`diaryEntries`, `mindsetNotes`, `privacyDiaryBlur`, `customPrompts`) + dùng chung sống `optimizationNotes` với Monk  
> **File nguồn chính:** `src/views/NotesAppView.tsx`, `src/components/NotesModals.tsx`, `src/components/MarkdownRenderer.tsx`, `src/services/notesEngine.ts`

---

## 1. Mục Đích & Vai Trò
Không gian ghi chú cá nhân thay thế Notion, được thiết kế chuyên biệt xoay quanh đúng **3 trụ cột ghi chú đời sống** của bạn:
1. **📖 Nhật Ký Đời Sống**
2. **🧠 Kho Tư Duy & Ngộ Ra** (tự ngộ ra, nghe từ người khác, đọc từ sách/podcast)
3. **💡 Mẹo, Bí Kíp & Ý Tưởng** (tích hợp trực tiếp từ tab 8 cũ của Monk Mode)

---

## 2. Cấu Trúc 5 Phân Mục & Tính Năng Cốt Lõi
- **⚡ Thanh Ghi Nhanh 3 Giây (Quick Capture Omni-Box)**: Luôn nằm trên đầu trang — chọn loại ghi chú, gõ nhanh + `#tags`, bấm `Ctrl + Enter` để lưu tức thì trước khi quên ý tưởng.
1. **Tổng Quan & Ôn Lại (`OVERVIEW`)**:
   - **Thẻ Ôn Lại Ngẫu Nhiên (Serendipity)**: Mỗi ngày/mỗi lần đổi thẻ tự rút ngẫu nhiên **1 Tư Duy + 1 Bí Kíp** từ chính kho của bạn để ôn lại thực sự.
   - **Bản Đồ Nhiệt 12 Tuần** & **Chuỗi Viết Nhật Ký Liên Tiếp 🔥**.
   - Tìm kiếm toàn văn (`/`) xuyên suốt cả 3 kho, lọc Ghim & Yêu thích.
2. **📖 Nhật Ký Đời Sống (`DIARY`)**:
   - **Lịch Tháng chấm màu Tâm Trạng** (5 mức cảm xúc + Năng lượng 1–5⚡), bấm từng ngày để lọc hoặc viết bù.
   - **4 Mẫu viết 1 chạm** (*Trang trắng tự do*, *Tổng kết cuối ngày*, *3 Điều Biết Ơn*, *Xả não & Gỡ rối*) + nút **🎲 Chèn câu hỏi gợi mở**.
   - **🕰️ Ngày này trước đây (On This Day)** + **🔒 Chế độ Ẩn Nhật Ký** (làm mờ văn bản riêng tư) + đính kèm nhiều ảnh (`Ctrl+V` + Lightbox).
   - **Dấu ấn Lên Núi trong ngày**: tự hiển thị số Công phá đã xong & phút tập trung Pomodoro từ Monk cho ngày nhật ký đó.
3. **🧠 Kho Tư Duy & Ngộ Ra (`MINDSET`)**:
   - 4 nguồn gốc (*Tự ngộ ra*, *Từ sách*, *Nghe từ người khác*, *Podcast/Video*) + 6 lĩnh vực tư duy.
   - Cấu trúc 3 tầng: **💎 Câu tư duy cốt lõi** • **📖 Diễn giải & bối cảnh** • **🎯 Hành động áp dụng cho bản thân**.
   - Theo dõi độ thấm (`🌱 Mới ghi nhận` → `🔥 Đang thực hành` → `💎 Đã thấm nhuần`) & số lần ôn lại.
   - **🎴 Chế độ Lật Thẻ Flashcard toàn màn hình** (`Space` lật thẻ, `← / →` chuyển thẻ, nâng độ thấm ngay trên thẻ).
   - **📚 Kéo trích dẫn từ Thư Phòng Sách Monk (1 chạm)**.
4. **💡 Mẹo, Bí Kíp & Ý Tưởng (`HACKS`)**:
   - Đọc/ghi trực tiếp vào `db.optimizationNotes` — giữ nguyên 100% bí kíp cũ từ tab 8 của Monk.
   - 4 nhóm (*1 Công Đôi Việc*, *Cách Học Nhanh*, *Life Hack*, *Ý Tưởng Mới*) + **Độ đỉnh 1–5⭐**, **Trạng thái kiểm chứng** (`💡 Mới` / `🧪 Đang thử` / `🏆 Đỉnh`), bộ đếm **⚡ Áp dụng hôm nay (+1)**, và **📌 Ghim vào Pomodoro Monk**.
5. **🏷️ Thẻ, Liên Kết & Sao Lưu (`ARCHIVE`)**:
   - Trình khám phá `#tags` nối xuyên 3 kho + **Liên kết ngược (Backlinks)** giữa các ghi chú chung thẻ.
   - Trình soạn thảo Markdown an toàn kèm **chế độ Song Song (viết + xem trước)**, thanh đếm từ/ký tự trực tiếp và **checkbox `- [ ]` bấm tick trực tiếp ngoài giao diện đọc**.
   - **Không gian soạn thảo ngang rộng rãi (2 cột desktop — `1320px`)**: toàn bộ các hộp thoại viết **Nhật Ký**, **Tư Duy** và **Bí Kíp** sử dụng bố cục 2 cột rộng thoáng (cột trái rộng ~63% chuyên viết nội dung & Markdown toàn chiều ngang; cột phải gọn gàng cho ngày, tâm trạng, năng lượng, nguồn, thẻ `#tags` và ảnh đính kèm).
   - **Xuất toàn bộ ra file Markdown (`.md`)** (tương thích Obsidian/Notion) + **Sao lưu / Nhập JSON**.

---

## 3. Lịch Sử Phiên Bản Mini-App
- **`v2.7.2` (2026-11-29)**: Sửa lỗi dồn dòng trên **Câu tư duy cốt lõi**, **Hành động áp dụng**, **Thẻ Ôn Tập Flashcard** và **Thẻ Ôn Lại Ngẫu Nhiên** (`white-space: pre-wrap`), đồng thời tăng chiều cao mặc định ô nhập câu tư duy lên 5 dòng để dễ soạn thảo nhiều ý.
- **`v2.5.0` (2026-11-29)**: Mở rộng toàn bộ hộp thoại soạn thảo Nhật Ký, Tư Duy và Bí Kíp (`NotesModals.tsx`) lên kích thước ngang rộng `1320px` với bố cục 2 cột desktop thân thiện, vá triệt để lỗi bị kẹp `max-width: 780px` và lỗi ô nhập liệu/khung Markdown bị hẹp; thêm thanh đếm từ & ký tự trong khung viết.
- **`v2.1.0` (2026-11-29)**: Ra mắt hoàn chỉnh MindVault (Mini-App #4, `Alt+4`), tiếp nhận toàn bộ kho Bí Kíp & Ý Tưởng từ tab 8 của Monk, thêm cầu nối Thư Phòng Sách, Flashcard ôn tư duy, Markdown tương tác và bảo vệ ảnh đính kèm ở `desktop-server.mjs`.
