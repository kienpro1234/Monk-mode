# 🌐 ĐẶC TẢ MINI-APP #9: DỊCH NHANH (GOOGLE DỊCH 5 NGÔN NGỮ)

> **Mã Mini-App:** `TRANSLATE` | **Phím tắt:** `Alt + 9` | **Phiên bản:** `v2.26.0`  
> **Cập nhật lần cuối:** `2026-12-14`  
> **Dữ liệu chính (`MonkDatabaseSchema`):** `translateHub` (`sourceLang`, `targetLang`, `history`, `saved`)  
> **File nguồn chính:** `src/views/TranslateView.tsx`, `src/services/translateEngine.ts`, `src/services/desktopBridge.ts` (`translateText`, `getTranslateTtsUrl`), `scripts/desktop-server.mjs` (`/api/utils/translate`, `/api/utils/tts`)

---

## 1. Mục Đích & Phạm Vi Ngôn Ngữ
Mang trải nghiệm **Google Dịch** ngay vào bên trong Super App để bấm **`Alt + 9`** là dịch tức thì không cần mở trình duyệt hay tìm Google, giới hạn tinh gọn đúng **5 ngôn ngữ sử dụng thực tế nhất**:
- **`auto`**: ✨ Phát hiện ngôn ngữ (chỉ ở cột nguồn, tự hiển thị `<Ngôn ngữ> — Đã phát hiện`)
- **`vi`**: 🇻🇳 Tiếng Việt
- **`zh-CN`**: 🇨🇳 Tiếng Trung (Giản thể)
- **`en`**: 🇬🇧 Tiếng Anh
- **`ja`**: 🇯🇵 Tiếng Nhật
- **`ko`**: 🇰🇷 Tiếng Hàn

---

## 2. Chức Năng Chi Tiết

### 2.1. Khung Dịch 2 Cột Chuẩn Google Dịch
- **Thanh chọn ngôn ngữ trực diện (1 chạm):** Hiện sẵn toàn bộ 5 ngôn ngữ ở cả 2 phía; khi chọn trùng ngôn ngữ đối diện tự động đảo chiều thông minh; có thêm hàng nút **cặp dịch nhanh** (`Trung ↔ Việt`, `Anh ↔ Việt`, `Nhật ↔ Việt`, `Hàn ↔ Việt`, `Trung → Anh`) và nút **⇄ Đảo chiều (`Ctrl + Shift + X`)** đảo cả ngôn ngữ lẫn nội dung.
- **Dịch tự động thời gian thực:** Tự động gọi dịch sau `300ms` khi gõ/dán (hỗ trợ tối đa `5.000` ký tự qua `POST`), cỡ chữ tự co giãn mượt theo độ dài (`22px → 18px → 15.5px`), có nút **`📋 Dán nhanh`** và **`× Xóa`**.
- **Phiên âm cả 2 chiều (`sourceTranslit` / `targetTranslit`):** Tự hiển thị **Pinyin có dấu thanh** (Tiếng Trung), **Romaji** (Tiếng Nhật), **Romanization** (Tiếng Hàn) kèm nút copy phiên âm 1 chạm.
- **Gợi ý thông minh:**
  - Gợi ý sửa chính tả (*"Có phải ý bạn là..."*) khi gõ sai từ.
  - Gợi ý chuyển nhanh ngôn ngữ đích khi chọn `Phát hiện ngôn ngữ` mà dán đúng ngôn ngữ đang chọn ở cột đích.
  - Hiển thị các cách diễn đạt thay thế (`alternatives`) bấm để sao chép nhanh.

### 2.2. Phát Âm Chuẩn & Nghe Chậm 0.72×
- Gọi **`GET /api/utils/tts`** phát âm thanh chuẩn **Google Translate TTS (`audio/mpeg`)** cho cả 5 ngôn ngữ; tự động dự phòng sang Web Speech API (`speechSynthesis`) khi offline hoặc daemon chưa khởi động lại.
- Bấm **`🔊 Nghe`** lần 1 đọc tốc độ thường (`1.0×`), bấm lần 2 trong vòng 6 giây đọc **chậm `0.72×`** giống hệt Google Dịch.

### 2.3. Từ Điển Đa Nghĩa, Định Nghĩa, Ví Dụ, Lịch Sử & Sổ Từ
- **Từ điển & Ví dụ:** Khi tra từ/cụm từ, tự động hiện bảng **Bản dịch khác theo từ loại** (*Danh từ, Động từ, Tính từ...* kèm nghĩa dịch ngược), **Định nghĩa** và **Ví dụ thực tế** (tô đậm an toàn bằng `parseExampleHighlightSegments`, không dùng `innerHTML`).
- **Lịch sử dịch (`🕒 Lịch sử`):** Tự lưu tối đa 80 bản dịch gần nhất (khử trùng lặp theo nội dung + ngôn ngữ đích), hỗ trợ tìm kiếm, nạp lại 1 chạm, gắn sao hoặc xóa.
- **Sổ từ đã lưu (`⭐ Đã lưu`):** Lưu vĩnh viễn tới 500 từ/câu yêu thích, lọc theo từng ngôn ngữ, nghe phát âm & sao chép nhanh.

---

## 3. Liên Kết Xuyên App & Bảo Vệ Dữ Liệu
- **Dịch Nhanh (`Alt + 9`) → Hộp Bắt Sóng (`Alt + 8`):** Nút **`⚡ Lưu Hộp Bắt Sóng`** gửi trực tiếp câu gốc, phiên âm và bản dịch sang Mini-App #8 với nhãn `#DịchNhanh` + nhãn ngôn ngữ (`#TiếngTrung`, `#TiếngAnh`, `#TiếngNhật`, `#TiếngHàn`) để ôn ngấm lại ở *Góc Nhớ Lại*.
- **Tìm nhanh `Ctrl + K`:** Mở thẳng Dịch Nhanh, nhảy tới từng cặp ngôn ngữ hoặc tìm trực tiếp các mục trong Sổ Từ Đã Lưu.
- **Bảo vệ dữ liệu:** `translateHub.saved` được tính điểm trong `getDbRichnessScore` (`scripts/desktop-server.mjs`) chống ghi đè rỗng.

---

## 4. Lịch Sử Phiên Bản Mini-App
- **`v2.26.0` (2026-12-14):** Khởi tạo Mini-App #9 **Dịch Nhanh (`TRANSLATE`, `Alt + 9`)** chuẩn Google Dịch cho 5 ngôn ngữ (*Trung • Anh • Việt • Nhật • Hàn* + Tự nhận diện), kèm Pinyin/Romaji, Từ điển đa nghĩa & ví dụ, phát âm Google TTS chuẩn/chậm `0.72×`, Lịch sử, Sổ Từ đã lưu và cầu nối 1 chạm sang Hộp Bắt Sóng.
