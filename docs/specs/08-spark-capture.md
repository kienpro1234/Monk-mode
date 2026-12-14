# ⚡ ĐẶC TẢ MINI-APP #8: SPARKSTREAM — HỘP BẮT SÓNG & GHI NHỚ THÔNG MINH

> **Mã Mini-App:** `CAPTURE` | **Phím tắt:** `Alt + 8` | **Phiên bản:** `v2.27.0`  
> **Cập nhật lần cuối:** `2026-12-14`  
> **Dữ liệu chính (`MonkDatabaseSchema`):** `captureHub` (`items`, `viewLayout`, `customTags`, `dailyFlashbackReviewedDates`)  
> **File nguồn chính:** `src/views/SparkCaptureView.tsx`, `src/services/sparkCaptureEngine.ts`, `scripts/desktop-server.mjs` (`/api/utils/link-preview` + bảo vệ ảnh `spark-*`)

---

## 1. Mục Đích & Vấn Đề Giải Quyết
Thay thế hoàn toàn quy trình rườm rà **"tự nhắn vào Zalo Cloud của tôi → sau này lại phải lướt tìm nhặt sang app ghi chú khác"** bằng một không gian chuyên dụng có **tốc độ lưu nhanh ngang Zalo (2 giây)** nhưng **quản lý khoa học, dễ xem lại và giúp ngấm thật**:
- **Không rào cản lúc lưu:** Không bắt đặt tiêu đề, không bắt chọn thư mục phức tạp — bấm `Alt + 8` là con trỏ đã sẵn sàng để dán ảnh (`Ctrl + V`), dán link Facebook Reel / YouTube / Web, hoặc gõ vài dòng suy nghĩ rồi nhấn `Ctrl + Enter`.
- **Giữ nguyên thói quen nhắn nối tiếp nhưng gom gọn 1 chỗ:** Cho phép gắn các dòng `followUps` nối tiếp trực tiếp dưới đúng thẻ link/ảnh gốc thay vì bị trôi thành nhiều tin nhắn rời rạc.
- **Không bao giờ trôi mất vào quên lãng:** Tab **✨ Góc Nhớ Lại** chủ động đưa các ghi chú cũ đáng nhớ quay lại trước mắt mỗi ngày để đọc ngấm và viết thêm bài học đúc kết.

---

## 2. Kiến Trúc Chức Năng

### 2.1. Ô Bắt Sóng 2 Giây Kiểu Zalo (Always-Ready Omni-Composer)
- Luôn hiển thị ở đầu tab `🌊 Dòng Sóng` và `📥 Hộp Chờ Dọn`.
- **Ô Tiêu đề tùy chọn (`title?: string`):** Cho phép đặt nhanh tên gợi nhớ nổi bật cho sóng (không bắt buộc — nếu bỏ trống `getSparkDisplayTitle` tự rút dòng đầu nội dung / đúc kết / tiêu đề link).
- **Dán ảnh tức thì (`Ctrl + V` / Kéo thả / Chọn file):** Nén ảnh giữ nguyên 100% tỉ lệ gốc qua `compressImagePreservingAspect` (tối đa 8 ảnh/thẻ); khi lưu DB, `desktop-server.mjs` tự tách sang `data/proofs/spark-*.jpg` và bảo vệ chống dọn nhầm.
- **Tự nhận diện Link & Xem trước thông minh:** Tự bóc URL đầu tiên (`Facebook Reel`, `Facebook Video`, `YouTube` / `YouTube Shorts` kèm thumbnail tức thì `i.ytimg.com`, `TikTok`, `Instagram`, `X/Twitter`, `Web`), đồng thời gọi nền `POST /api/utils/link-preview` lấy `og:title`, `og:description`, `og:image` (có chặn SSRF nội bộ & fallback an toàn khi offline hoặc link chặn đăng nhập).
- **Tự phân loại thông minh 6 nhóm (`SparkCaptureKind`):**
  - `VIDEO` (🎬 Video / Reel Hay)
  - `STORY` (📖 Câu Chuyện & Bài Học)
  - `MINDSET` (💡 Tư Duy & Góc Nhìn)
  - `QUOTE` (💬 Câu Từ Tâm Đắc)
  - `IDEA` (⚡ Ý Tưởng & Nâng Cấp Bản Thân)
  - `LINK` (🔗 Link & Tài Liệu)
  - Người dùng vẫn có thể chọn tay đè lại bằng 1 click.
- **Nhãn `#Hashtag` & Đúc kết bài học:** Tự tách `#tag` ngay trong đoạn gõ, hỗ trợ hàng chip tag 1 chạm + tạo tag tùy chỉnh; tùy chọn mở nhanh ô **`🧠 Đúc kết bài học`** 1 câu.

### 2.2. 3 Tab Điều Hướng Chính (`SparkCaptureSubTab`)
1. **`🌊 Dòng Sóng (`STREAM`)`**:
   - Chuyển đổi 1 chạm giữa **`🧱 Lưới Thẻ Gallery Siêu Gọn (`CARDS`, 4–5 thẻ/hàng)`** (thẻ có ảnh chỉ hiện ảnh bìa + tiêu đề gọn; thẻ không ảnh chỉ hiện tiêu đề rõ nét + chỉ số siêu gọn — ưu tiên thẻ ghim lên đầu) và **`💬 Dòng Kiểu Zalo (`ZALO_FEED`)`** (hàng ngang gọn theo mốc ngày qua `groupItemsByDate`).
   - Bộ lọc toàn diện: `HistoryFilterBar` (khoảng ngày + tìm kiếm toàn văn trong tiêu đề, nội dung, đúc kết, tiêu đề link, ghi chú nối tiếp, `#tag`), lọc theo 6 loại, lọc theo trạng thái/thuộc tính (`📥 Mới bắt`, `⭐ Tâm đắc`, `💎 Đã ngấm`, `🖼️ Có ảnh`) và thanh `#Tag phổ biến`.
   - **Modal Xem Chi Tiết Đầy Đủ (`800px`):** Bấm vào bất kỳ thẻ gọn nào để mở xem trọn vẹn tiêu đề, link nguồn, toàn bộ ảnh (bấm phóng to **Lightbox** ở lớp trên cùng), nội dung đầy đủ, đúc kết, mini-thread dòng nối tiếp (`+ Nối thêm` / `✏️` mở Modal gõ nhiều dòng riêng), `✏️ Sửa thẻ` (Modal điền sẵn 100%), `📌 Ghim`, `⭐ Tâm đắc`, `💎 Đã ngấm (+1 lần ôn)`, `🚀 Sang MindVault`, xóa an toàn 2 bước, và lật nhanh thẻ liền kề bằng **`← / →`**.
2. **`✨ Góc Nhớ Lại (`FLASHBACK`)`**:
   - Dùng `pickFlashbackItems` chấm điểm tái hiện theo khoảng thời gian chưa ôn lại, trạng thái `INBOX`, độ yêu thích/ghim và loại nội dung tư duy để dựng bộ 5 thẻ Spotlight lớn dễ đọc.
   - Hỗ trợ `🎲 Xáo bộ mới`, chuyển `← / →`, thêm/sửa `🧠 Đúc kết vàng` tại chỗ, ghi thêm dòng cảm nhận mới, bấm `👀 Đã đọc lại` hoặc `💎 Đã ngấm sâu! (+1 ôn)` để tích lũy **Chuỗi ngày ôn ngấm (`flashbackStreakDays`)**.
3. **`📥 Hộp Chờ Dọn (`INBOX`)`**:
   - Gom riêng các thẻ `status === 'INBOX'` để lướt dọn nhanh lúc rảnh (đánh dấu `👀 Đã xem`, `💎 Đã ngấm`, thêm đúc kết, đẩy sang MindVault, hoặc `Đánh dấu tất cả đã xem`), kèm trạng thái **Inbox Zero** gọn gàng.

---

## 3. Liên Kết Xuyên App & Bảo Vệ Dữ Liệu
- **Thăng hạng 1 chạm sang MindVault (`Alt + 4`):** `convertSparkToMindsetNote` chuyển thẻ Hộp Bắt Sóng thành `MindsetNoteEntity` trong `db.notesHub.mindsetNotes` (giữ trọn ảnh, link nguồn, đúc kết, ghi chú nối tiếp & gắn thẻ `#SparkStream`), đồng thời đánh dấu `promotedToMindsetId` để chống trùng lặp.
- **Tìm nhanh `Ctrl + K`:** Tìm trực tiếp 3 màn hình con và tối đa 40 ghi chú Hộp Bắt Sóng gần nhất.
- **Bảo vệ ảnh đính kèm (`scripts/desktop-server.mjs`):** Đã gắn đầy đủ `captureHub.items[].imageUris` vào `extractEmbeddedProofsFromDb`, `collectReferencedProofNames` và `getDbRichnessScore`.

---

## 4. Lịch Sử Phiên Bản Mini-App
- **`v2.25.0` (2026-12-14):** Khởi tạo Mini-App #8 **Hộp Bắt Sóng (`SparkStream`, `Alt + 8`)** với ô nhập nhanh 2 giây kiểu Zalo (`Ctrl+V` ảnh & tự nhận link), 2 chế độ Lưới Thẻ / Dòng Zalo, Mini-Thread ghi chú nối tiếp, Góc Nhớ Lại ôn ngấm, Hộp Chờ Dọn, API `/api/utils/link-preview`, bảo vệ ảnh `spark-*` và cầu nối 1 chạm sang MindVault.
- **`v2.25.1` (2026-12-14):** Bổ sung nút sửa trực tiếp (`✏️` / nhấn đúp) trên từng dòng ghi chú nối tiếp (`followUps`) ở cả Dòng Sóng & Góc Nhớ Lại; nâng cấp form `✏️ Sửa` thẻ hiển thị & điền sẵn 100% dữ liệu sóng (URL nguồn, ảnh đính kèm hỗ trợ thêm/xóa & `Ctrl+V`, nội dung chính, đúc kết, các dòng nối tiếp và `#tag`).
- **`v2.25.2` (2026-12-14):** Chuyển trải nghiệm Thêm/Sửa ghi chú nối tiếp (`+ Nối thêm`, `✏️`, nhấn đúp) và Sửa toàn bộ thẻ (`✏️ Sửa`) sang 2 cửa sổ Modal rộng rãi riêng biệt với khung gõ nhiều dòng (`Enter` xuống dòng, `Ctrl+Enter` lưu) kèm thanh ngữ cảnh thẻ gốc và giữ nguyên xuống dòng trên thẻ.
- **`v2.27.0` (2026-12-14):** Bổ sung trường tiêu đề tùy chọn (`title`) tại ô Bắt Sóng & Modal Sửa; thiết kế lại lưới thẻ thành **Gallery Siêu Gọn (4–5 thẻ/hàng)** chỉ hiện ảnh bìa + tiêu đề (hoặc tiêu đề rõ nét khi không có ảnh) để dễ lướt tìm; bấm vào thẻ mở **Modal Xem Chi Tiết đầy đủ** hỗ trợ lật thẻ `← / →` và phóng to Lightbox.
