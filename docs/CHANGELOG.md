# 📜 NHẬT KÝ PHIÊN BẢN (CHANGELOG) — LÊN NÚI SUPER APP

> Mọi thay đổi về tính năng, sửa lỗi, tái cấu trúc hoặc thay đổi dữ liệu của bất kỳ mini-app nào đều được ghi nhận đầy đủ tại đây theo chuẩn Semantic Versioning (`MAJOR.MINOR.PATCH`).

---

## [v2.27.0] — 2026-12-14 — Nâng Cấp Hộp Bắt Sóng: Thêm Ô Nhập Tiêu Đề, Lưới Thẻ Gallery Siêu Gọn & Modal Xem Chi Tiết
### ✨ Thêm mới & Cải tiến (Added & Changed)
- **Mini-App #8: ⚡ Hộp Bắt Sóng (`CAPTURE`, `Alt + 8`) (`src/types/models.ts`, `src/services/sparkCaptureEngine.ts`, `src/views/SparkCaptureView.tsx`, `src/components/QuickCommandPalette.tsx`, `src/styles/shanshui.css`)**:
  - **Trường Tiêu Đề (`title?: string`)**: Bổ sung ô nhập **`📌 Tiêu đề ngắn gọn (tùy chọn)`** ngay đầu ô Bắt Sóng 2 giây và ô **`📌 Tiêu đề sóng`** trong Modal Sửa thẻ; hàm `getSparkDisplayTitle()` tự lấy tiêu đề rõ nét nhất (ưu tiên `title`, tự lùi sang dòng đầu nội dung / đúc kết / tiêu đề link) để hiển thị trên thẻ, Góc Nhớ Lại, tìm kiếm toàn văn, `Ctrl + K` và khi đẩy sang MindVault.
  - **Lưới Thẻ Gallery Siêu Gọn (4–5 thẻ / hàng — xem được 8–12 thẻ cùng lúc)**: Thay thế các thẻ dài chiếm màn hình bằng thẻ gallery gọn đồng đều (`minmax(248px, 1fr)`):
    - Thẻ **có ảnh**: hiển thị ảnh bìa gọn sắc nét (`158px`, kèm nhãn loại + số ảnh + nút ghim/sao) và phần tiêu đề gọn bên dưới.
    - Thẻ **không có ảnh**: hiển thị nổi bật phần **tiêu đề** rõ nét cùng dòng thông tin siêu gọn (ngày, trạng thái, số dòng nối tiếp, biểu tượng link).
    - Chế độ **`💬 Dòng Zalo`** cũng được tinh gọn thành hàng ngang dễ lướt nhanh theo ngày.
  - **Modal Xem Chi Tiết Đầy Đủ (Bấm vào bất kỳ thẻ nào để mở)**: Cửa sổ rộng (`800px`) hiển thị trọn vẹn **tiêu đề**, **thẻ link nguồn**, **toàn bộ ảnh đính kèm** (bấm phóng to Lightbox lớp trên cùng), **nội dung đầy đủ**, **đúc kết vàng**, **danh sách ghi chú nối tiếp** (sửa/xóa/thêm mới), `#tag`, đầy đủ nút thao tác (`Đã xem`, `Đã ngấm`, `Nối thêm`, `Sửa thẻ`, `Sang MindVault`, `Xóa`) cùng phím **`← / →`** lật nhanh sang thẻ liền kề không cần đóng cửa sổ.

---

## [v2.26.0] — 2026-12-14 — Ra Mắt Mini-App #9: 🌐 Dịch Nhanh (Google Dịch 5 Ngôn Ngữ: Trung • Anh • Việt • Nhật • Hàn)
### ✨ Thêm mới (Added)
- **Mini-App #9: 🌐 Dịch Nhanh (`TRANSLATE`, `Alt + 9`) (`src/types/models.ts`, `src/services/translateEngine.ts`, `src/views/TranslateView.tsx`, `src/App.tsx`, `src/components/QuickCommandPalette.tsx`, `src/styles/shanshui.css`)**:
  - Thiết kế mô phỏng trọn vẹn trải nghiệm **Google Dịch** ngay trong Super App, tối ưu gọn gàng đúng **5 ngôn ngữ trọng tâm**: **Tiếng Việt 🇻🇳 • Tiếng Trung 🇨🇳 • Tiếng Anh 🇬🇧 • Tiếng Nhật 🇯🇵 • Tiếng Hàn 🇰🇷** (+ **✨ Phát hiện ngôn ngữ** tự động):
    - **Bố cục 2 cột chuẩn Google Dịch**: Thanh chọn ngôn ngữ trực diện 1 chạm (không phải mở danh sách dài), nút **⇄ Đảo chiều** (`Ctrl + Shift + X`), tự động dịch theo thời gian thực khi gõ (debounce 300ms, tối đa 5.000 ký tự), cỡ chữ tự co giãn theo độ dài đoạn văn.
    - **Phiên âm đầy đủ cả 2 chiều**: Tự hiện **Pinyin có dấu thanh** (Tiếng Trung), **Romaji** (Tiếng Nhật), **Romanization** (Tiếng Hàn) kèm nút copy nhanh phiên âm.
    - **Nghe phát âm chuẩn & nghe chậm 0.72×**: Phát âm thanh chuẩn **Google TTS (`audio/mpeg`)** cho cả 5 ngôn ngữ (tự dự phòng Web Speech API khi offline); bấm lần 2 trong vòng 6 giây tự đọc **chậm 0.72×** giống hệt Google Dịch.
    - **Từ điển đa nghĩa, Định nghĩa & Ví dụ thực tế**: Hiện bảng bản dịch theo từ loại (*Danh từ, Động từ, Tính từ...* kèm nghĩa ngược), gợi ý sửa lỗi chính tả (*"Có phải ý bạn là..."*), các cách diễn đạt thay thế và ví dụ tô đậm an toàn (không `innerHTML`).
    - **Lịch sử dịch & Sổ từ đã lưu (`🕒 Lịch sử` / `⭐ Đã lưu`)**: Tự lưu tối đa 80 lần dịch gần nhất, lưu sao lên tới 500 từ/câu vào Sổ Từ (lọc theo ngôn ngữ & tìm kiếm nhanh), và cầu nối 1 chạm **`⚡ Lưu Hộp Bắt Sóng`** gửi câu hay thẳng sang Mini-App #8 (`Alt + 8`).
    - **Phím tắt & Tìm nhanh**: **`Alt + 9`** nhảy thẳng sang Dịch Nhanh và đặt trỏ sẵn vào ô gõ; mở nhanh từng cặp ngôn ngữ và tìm trong Sổ Từ ngay tại **`Ctrl + K`**.
- **Server Nền & Cầu Nối (`scripts/desktop-server.mjs`, `src/services/desktopBridge.ts`)**:
  - Thêm `POST /api/utils/translate` (gọi Google Translate GTX qua POST hỗ trợ đoạn dài 5.000 ký tự, chuẩn hóa tiếng Việt NFC, tự dự phòng MyMemory) và `GET /api/utils/tts` (phát âm thanh chuẩn Google TTS `audio/mpeg`).
  - Nâng `DAEMON_API_VERSION` lên `2.5.0`, bảo vệ `translateHub.saved` trong `getDbRichnessScore`, đồng thời bổ sung dự phòng gọi trực tiếp GTX (`CORS: *`) ở `desktopBridge.translateText` giúp hoạt động ngay sau khi bấm `F5`.

---

## [v2.25.2] — 2026-12-14 — Modal Rộng Rãi Nhiều Dòng Cho Ghi Chú Nối Tiếp & Chỉnh Sửa Toàn Bộ Thẻ Sóng
### 🔧 Cải tiến (Changed)
- **Mini-App #8: ⚡ Hộp Bắt Sóng (`CAPTURE`, `Alt + 8`) (`src/views/SparkCaptureView.tsx`, `src/styles/shanshui.css`)**:
  - **Cửa sổ Modal riêng cho Ghi Chú Nối Tiếp (`Thêm / Sửa`)**: Thay thế ô nhập 1 dòng chật hẹp bằng Modal rộng rãi (`660px`) có sẵn **khung ngữ cảnh thẻ gốc** (ảnh/link/tóm tắt) và **ô gõ nhiều dòng cỡ lớn (`textarea 7 dòng`, chữ `15px`)** — bấm **`Enter`** xuống dòng tự nhiên (không còn bị lỡ tay gửi dở câu), bấm **`Ctrl + Enter`** để lưu ngay (`Esc` đóng), hiển thị danh sách dòng nối tiếp trước đó để bấm chuyển sang sửa nhanh, giữ nguyên xuống dòng (`white-space: pre-wrap`) khi hiển thị trên thẻ.
  - **Cửa sổ Modal riêng cho Chỉnh Sửa Toàn Bộ Thẻ Sóng (`✏️ Sửa`, rộng `760px`)**: Mở form rộng thoải mái thay vì nhồi chật vào cột thẻ; nâng cấp cả **Đúc kết bài học** lẫn từng **dòng ghi chú nối tiếp** bên trong thành khung `<textarea>` nhiều dòng dễ đọc & sửa từng câu dài.

---

## [v2.25.1] — 2026-12-14 — Sửa Trực Tiếp Ghi Chú Nối Tiếp & Điền Đủ 100% Dữ Liệu Khi Bấm Sửa Thẻ Hộp Bắt Sóng
### 🐛 Sửa lỗi & Cải tiến (Fixed & Changed)
- **Mini-App #8: ⚡ Hộp Bắt Sóng (`CAPTURE`, `Alt + 8`) (`src/views/SparkCaptureView.tsx`, `src/styles/shanshui.css`)**:
  - **Sửa trực tiếp từng dòng ghi chú nối tiếp (`followUps`)**: Thêm nút **`✏️` (Sửa)** ngay bên cạnh nút `×` (hoặc nhấn đúp chuột vào dòng chữ) trên mọi bong bóng nối tiếp ở cả `🌊 Dòng Sóng`, `📥 Hộp Chờ Dọn` lẫn `✨ Góc Nhớ Lại` — mở khung nhập sẵn nội dung cũ, bấm `Enter` lưu ngay (`Shift+Enter` xuống dòng, `Esc` hủy).
  - **Điền sẵn 100% thông tin thẻ khi bấm `✏️ Sửa`**: Hiển thị đầy đủ và điền sẵn toàn bộ dữ liệu của sóng gồm **Phân loại**, **🔗 Đường link nguồn (URL)** + **Tiêu đề link**, **🖼️ Ảnh đính kèm** (xem thu nhỏ, gỡ bớt hoặc dán thêm bằng `Ctrl+V` / chọn file), **📝 Nội dung ghi nhớ chính**, **🧠 Đúc kết bài học**, **↳ Danh sách toàn bộ dòng nối tiếp** (sửa/xóa/thêm ngay trong khung sửa) và **🏷️ Thẻ nhãn**, kèm phím tắt `Ctrl+Enter` để lưu nhanh.

---

## [v2.25.0] — 2026-12-14 — Ra Mắt Mini-App #8: ⚡ Hộp Bắt Sóng (SparkStream) — Ghi Nhớ Thông Minh Thay Thế Tự Nhắn Zalo
### ✨ Thêm mới (Added)
- **Mini-App #8: ⚡ Hộp Bắt Sóng — SparkStream (`CAPTURE`, `Alt + 8`) (`src/types/models.ts`, `src/services/sparkCaptureEngine.ts`, `src/views/SparkCaptureView.tsx`, `src/App.tsx`, `src/components/QuickCommandPalette.tsx`, `src/styles/shanshui.css`)**:
  - Xây dựng ứng dụng chuyên dụng thay thế hoàn toàn thói quen nhắn vào *Zalo Cloud của tôi* rồi mất công nhặt lại sang app ghi chú:
    - **Ô Bắt Sóng 2 Giây Kiểu Zalo (Omni-Composer)**: Luôn sẵn sàng trên cùng, **không bắt đặt tiêu đề**, dán thẳng ảnh chụp màn hình bằng `Ctrl + V` (hoặc kéo thả / chọn nhiều ảnh, tự nén giữ nguyên tỉ lệ gốc), dán link Facebook Reel/Video, YouTube (tự hiện ảnh thumbnail), TikTok, Instagram, Web, hỗ trợ `#hashtag` tiếng Việt, chọn nhanh 1 chạm, tự đoán phân loại 6 nhóm (`🎬 Video • 📖 Câu chuyện • 💡 Tư duy • 💬 Câu từ • ⚡ Ý tưởng • 🔗 Link Web`), nhấn **`Ctrl + Enter`** là lưu tức thì.
    - **2 Chế Độ Xem Đẹp & Quen Thuộc**: Chuyển 1 chạm giữa **`🧱 Lưới Thẻ Đẹp (CARDS)`** (thẻ ghim nổi bật lên đầu, dễ quét nhanh) và **`💬 Dòng Kiểu Zalo (ZALO_FEED)`** (nhóm theo mốc ngày `Hôm nay / Hôm qua / Thứ, dd/mm/yyyy`).
    - **Ghi Chú Nối Tiếp Mini-Thread (`followUps`)**: Bấm `+ Nối thêm` ngay dưới mỗi thẻ link/ảnh để gửi thêm 1–3 dòng cảm nhận nối tiếp (như thói quen nhắn thêm tin ngắn dưới link Reel ở Zalo) nhưng luôn gắn chặt vào đúng thẻ gốc, không bao giờ trôi rời rạc.
    - **3 Tab Điều Hướng Chuyên Biệt**: **`🌊 Dòng Sóng`** (tìm kiếm toàn văn + lọc khoảng ngày + lọc 6 loại + lọc Trạng thái/Ảnh + lọc `#Tag`), **`✨ Góc Nhớ Lại`** (chủ động chọn ngẫu nhiên 5 thẻ cũ theo thuật toán ưu tiên chưa ôn gần đây để đọc ngấm thật, bấm `💎 Đã ngấm (+1 ôn)` & theo dõi **Chuỗi ngày ôn ngấm**), và **`📥 Hộp Chờ Dọn`** (triage nhanh các ghi chú mới bắt).
    - **Cầu Nối 1 Chạm Sang MindVault (`Alt + 4`)**: Bấm **`🚀 Sang MindVault`** để thăng hạng 1 ghi chú tinh hoa thành thẻ chính thức trong *Kho Tư Duy* (`notesHub.mindsetNotes`), mang theo trọn vẹn ảnh, link nguồn, đúc kết và các dòng ghi chú nối tiếp.
  - **Tích Hợp Toàn Cục**: Phím tắt **`Alt + 8`** mở thẳng Hộp Bắt Sóng và đặt trỏ sẵn vào ô nhập nhanh; tìm kiếm tức thì toàn bộ ghi chú Hộp Bắt Sóng trong **`Ctrl + K`**.
- **Server Nền & Bảo Vệ Dữ Liệu (`scripts/desktop-server.mjs`, `src/services/desktopBridge.ts`)**:
  - Thêm API **`POST /api/utils/link-preview`** (có kiểm tra chống SSRF chặn IP nội bộ, timeout 4.5s, giới hạn dung lượng đọc, giải mã HTML entities) giúp tự động lấy tiêu đề `og:title`, mô tả `og:description` và ảnh `og:image` khi người dùng dán đường dẫn.
  - Nâng `DAEMON_API_VERSION` lên `2.4.0` và tích hợp đầy đủ cơ chế bảo vệ ảnh cho `captureHub.items[].imageUris` trong cả 3 hàm lõi: `extractEmbeddedProofsFromDb` (tách lưu `spark-*.jpg` tại `data/proofs/`), `collectReferencedProofNames` (chống xóa nhầm ảnh đang dùng) và `getDbRichnessScore` (chống ghi đè DB rỗng).

---

## [v2.24.0] — 2026-12-14 — Phân Cấp 3 Mức Độ Khó & Tốc Độ (🟢 Dễ • 🟡 Vừa • 🔴 Khó) Cho Toàn Bộ 7 Trò Chơi Não
### ✨ Thêm mới (Added)
- **MindSharp — Luyện Não (`BRAIN`, `Alt + 7`) — Hệ Thống 3 Cấp Tốc Độ & Độ Khó (`src/types/models.ts`, `src/services/brainGymEngine.ts`, `src/data/detectiveCasesData.ts`, `src/components/brain/BrainDrillArena.tsx`, `src/views/BrainGymView.tsx`, `src/styles/shanshui.css`)**:
  - Phân tách rõ **3 mức độ chơi** cho toàn bộ 7 trò chơi — mặc định khởi đầu ở **`🟢 Dễ — Làm quen`** để người mới thoải mái nắm nhịp trước khi lên **`🟡 Vừa — Tiêu chuẩn`** và **`🔴 Khó — Cao thủ`**:
    - **🧠 Dual N-Back**: `🟢 Dễ` (**`N=1`, chậm rãi `4.2s/lượt`, sáng `1.5s`, 14 lượt**) • `🟡 Vừa` (`N=2`, `3.0s/lượt`, 18 lượt) • `🔴 Khó` (`N=3+`, `2.15s/lượt`, 23 lượt) — bổ sung **thanh đếm nhịp trực quan từng lượt** để người chơi luôn thấy rõ còn bao nhiêu giây bấm `A/L`.
    - **🎨 Stroop & 🔀 Đổi Ngữ Cảnh**: `🟢 Dễ` (**90 giây**, Stroop giữ 100% 1 luật `Màu Mực`, Đổi Ngữ Cảnh giữ cùng khung 3–4 lượt mới đổi) • `🟡 Vừa` (60s, đổi luật cân bằng) • `🔴 Khó` (60s, trộn cả 3 luật & đảo trục 68%).
    - **⚡ Tính Nhẩm & 🧩 Logic**: `🟢 Dễ` (**90–120 giây**, phép tính & ma trận nền tảng) • `🟡 Vừa` (60–90s) • `🔴 Khó` (60–75s, tăng +3 cấp đề nâng cao).
    - **🎯 Trí Nhớ Không Gian & Đảo Chuỗi**: `🟢 Dễ` (lưới `3×3` sáng lâu **`2.6s`**, đảo chuỗi `3–4` số hiện **`3.2s`**) • `🟡 Vừa` (`1.7s` / `4–6` số) • `🔴 Khó` (`1.0s` / `6–8` số).
    - **🕵️ Thám Tử Conan**: `🟢 Dễ` ưu tiên hồ sơ ★ cơ bản • `🟡 Vừa` trộn đều • `🔴 Khó` ưu tiên hồ sơ ★★★ & mật mã nâng cao.
  - Bổ sung bộ chọn **🟢 Dễ / 🟡 Vừa / 🔴 Khó** ở **2 vị trí thuận tiện**: ngay thanh công cụ Phòng Tập và trong màn Phổ Biến Luật (hiển thị tức thì thông số nhịp độ/thời lượng tương ứng), gắn huy hiệu cấp độ trên HUD và Lịch sử phiên luyện.

---

## [v2.23.2] — 2026-12-14 — Loại Bỏ Nhãn Nổi Trên Viền Spotlight Để Không Bao Giờ Che Chữ Phần Tử Liền Kề
### 🐛 Sửa lỗi (Fixed)
- **MindSharp (`BRAIN`, `Alt + 7`) — Xóa nhãn nổi thò ra ngoài viền Spotlight (`src/components/brain/InteractiveBrainTutorial.tsx`, `src/styles/shanshui.css`)**:
  - Gỡ bỏ nhãn nổi `✨ Chú ý vùng này` / `👇 Bấm vào đây!` gắn nhô lên phía trên viền Spotlight (từng đè lên dòng dưới của khung `RAM não bộ` phía trên), giữ vòng Spotlight gọn sắc nét (`outset 6px`), tăng khoảng thoáng `gap: 22px` giữa các khối và dùng trực tiếp **mũi tên cong SVG phát sáng + khung Spotlight** để chỉ đúng vùng mà không che mất bất kỳ chữ nào.

---

## [v2.23.1] — 2026-12-14 — Sửa Triệt Để Lỗi Thẻ Hướng Dẫn Che Bàn Chơi Trong "Hướng Dẫn Trực Quan"
### 🐛 Sửa lỗi (Fixed)
- **MindSharp (`BRAIN`, `Alt + 7`) — Bố cục 2 cột + mũi tên SVG nối thẳng Spotlight (`src/components/brain/InteractiveBrainTutorial.tsx`, `src/styles/shanshui.css`)**:
  - Chuyển **Hướng Dẫn Trực Quan** từ thẻ nổi đè lên giữa màn hình sang **bố cục 2 cột tách biệt** (*Trái: 100% bàn chơi mô phỏng không bị che dù chỉ 1 pixel • Phải: bảng hướng dẫn cố định + lộ trình các bước*), nối trực tiếp tới vùng Spotlight bằng **mũi tên cong SVG phát sáng** theo thời gian thực.
  - Giảm độ tối màn che Spotlight (`0.72 → 0.36`) và giới hạn trong khung bàn chơi bên trái giúp người dùng luôn quan sát rõ đồng thời cả vùng nổi bật lẫn toàn cảnh bàn chơi (VD: vừa đọc thanh RAM vừa thấy rõ Ô 5 & chữ R ở Bước 2 Dual N-Back).

---

## [v2.23.0] — 2026-12-14 — Ra Mắt "Hướng Dẫn Trực Quan" Cầm Tay Chỉ Việc Trên Bàn Chơi Thật Cho Cả 7 Trò Chơi Não
### ✨ Thêm mới (Added)
- **MindSharp — Luyện Não (`BRAIN`, `Alt + 7`) — Hệ Thống Hướng Dẫn Trực Quan Tương Tác (`src/components/brain/InteractiveBrainTutorial.tsx`, `src/components/brain/BrainDrillArena.tsx`, `src/views/BrainGymView.tsx`, `src/styles/shanshui.css`)**:
  - Xây dựng trình mô phỏng hướng dẫn trực quan kiểu AAA (*Spotlight cắt vùng phát sáng + mũi tên chỉ trực tiếp + thẻ huấn luyện nổi*) hoạt động **ngay trên giao diện bàn chơi thật** của cả **7 trò chơi** (*Dual N-Back 5 bước mô phỏng RAM N=2*, *Phá Án Conan 5 bước ghim nghi phạm/Kính Lúp/lật chân tướng*, *Stroop vượt bẫy & đổi luật*, *Chuyển Ngữ Cảnh Trên/Dưới*, *Tính Nhẩm tách số trái-phải*, *Ma trận Logic 3×3*, *Corsi không gian & Đảo ngược dãy số*).
  - Kết hợp 2 loại bước tương tác: **Xem & Hiểu** (dừng hẳn chờ người dùng bấm *"Hiểu rồi, bước tiếp theo"*) và **Thực Hành Thật Tại Chỗ** (bấm trực tiếp qua vòng sáng Spotlight bằng chuột hoặc phím tắt thật `A/L`, `1-4`, `←/→`, `H` — bấm nhầm sẽ nhắc nhẹ, bấm đúng phát âm thanh chúc mừng rồi mở khóa bước kế).
  - Bổ sung nút **`🎓 Hướng Dẫn Trực Quan (Cầm Tay Chỉ Việc)`** nổi bật ngay tại màn Luật Chơi (có hiệu ứng phát sáng khuyên dùng cho lần chơi đầu), nút **`🎓 Trực quan`** ngay trên từng thẻ bài tập và trong màn Tạm Dừng (`P`) giữa trận.

---

## [v2.22.0] — 2026-12-14 — Tính Năng F5 Làm Mới Tức Thì Xuyên Electron & Tự Động Báo Có Bản Build Mới
### ✨ Thêm mới (Added)
- **Hệ Thống F5 Hard Refresh Xuyên Electron & Trình Duyệt (`electron/main.cjs`, `electron/preload.cjs`, `src/services/desktopBridge.ts`, `src/App.tsx`, `src/components/QuickCommandPalette.tsx`, `src/styles/shanshui.css`)**:
  - Khắc phục triệt để việc cửa sổ Electron (`autoHideMenuBar: true`) trước đây không nhận phím `F5`: gắn trực tiếp bộ nghe `before-input-event` trong `electron/main.cjs` + IPC `os:hard-reload` tự xóa cache Chromium (`session.clearCache()`) và gọi `reloadIgnoringCache()` khi bấm **`F5`**, **`Ctrl + F5`**, **`Ctrl + R`** hoặc **`Ctrl + Shift + R`**.
  - Thêm bộ nghe `F5` / `Ctrl + R` dự phòng ở lớp React kèm `desktopBridge.hardReloadApp()`: tự động xả ngay mọi thay đổi DB đang chờ (`flushPendingDatabaseSave(true)` — không bao giờ mất dữ liệu) trước khi nạp lại sạch cache.
  - Thêm nút **`🔄 F5`** ngay trên thanh Super App trên cùng (và trong `Ctrl + K`).
- **Tự Động Phát Hiện Bản Cập Nhật Mới (`scripts/desktop-server.mjs`, `src/App.tsx`)**:
  - Thêm endpoint `GET /api/app-build-info` đọc trực tiếp phiên bản `package.json` + dấu thời gian biên dịch `dist/app.bundle.js` / `shanshui.css` (header `no-store`).
  - Ngay khi có bản build mới trong lúc app đang mở, nút `🔄 F5` trên thanh Super App tự động phát sáng chuyển thành **`✨ Bản mới vX.Y.Z • F5`** — bấm vào hoặc ấn `F5` là nạp phiên bản mới trong tích tắc không cần tắt mở lại app.

---

## [v2.21.0] — 2026-12-14 — Nâng Cấp Công Phu Trải Nghiệm MindSharp: Phổ Biến Luật & Ví Dụ Trực Quan Cho Mọi Trò + Trò Chơi #7 Phá Án Như Thám Tử Conan
### ✨ Thêm mới (Added)
- **MindSharp — Luyện Não (`BRAIN`, `Alt + 7`) — Trò Chơi #7: 🕵️ Thám Tử Conan — Phá Án & Suy Luận (`src/data/detectiveCasesData.ts`, `src/services/brainGymEngine.ts`, `src/components/brain/BrainDrillArena.tsx`)**:
  - Xây dựng **20 hồ sơ trinh thám thủ công sắc bén** theo 5 thể loại kinh điển kiểu *Thám Tử Lừng Danh Conan* (*Soi Kẽ Hở Lời Khai / Lỡ miệng biết chi tiết mật*, *Phá Bằng Chứng Ngoại Phạm & Múi Giờ / Đồng Hồ Kim*, *Giải Mật Mã Hấp Hối bàn phím số / QWERTY / Caesar / Gương*, *Hiện Trường Kín & Vật Lý Đời Thực — trà đá, tay thuận, nhiệt độ, chốt cửa*, *Suy Luận Loại Trừ Đa Ràng Buộc*) + **Bộ sinh vụ án thủ tục vô hạn** (loại trừ 4 nghi phạm, tính nhẩm quãng đường phá ngoại phạm, giải mã Caesar) ưu tiên vụ án chưa từng phá (`solvedDetectiveCaseIds`).
  - Giao diện **Hồ Sơ Điều Tra (Case Dossier)**: chia thẻ bối cảnh, lưới thẻ manh mối có thể bấm **📌 Ghim nghi ngờ**, nút **🔍 Kính Lúp Gợi Ý (`H`)**, bộ đếm thời gian phá từng vụ (không cắt ngang khi đang đọc), và màn lật mở chân tướng **"⚡ SỰ THẬT CHỈ CÓ MỘT!"** trình bày chi tiết chốt hạ + 3 bước suy luận chuẩn sau mỗi vụ án.
  - Phá án Conan tự động tăng trực tiếp 2 trụ cột **Suy Luận (`LOGIC`)** và **Ứng Biến (`AGILITY`)** trên biểu đồ Radar 5 Trụ Cột.
- **MindSharp (`BRAIN`) — Hệ Thống Phổ Biến Luật Chơi, Ví Dụ Trực Quan, Đếm Ngược `3-2-1` & Tạm Dừng (`src/components/brain/BrainDrillArena.tsx`, `src/services/brainGymEngine.ts`, `src/views/BrainGymView.tsx`, `src/styles/shanshui.css`)**:
  - **Màn hình Phổ Biến Luật (`BRIEFING`)** bắt buộc trước khi đồng hồ chạy cho **toàn bộ 7 trò chơi & Mạch 3 Phút**: hướng dẫn 3 bước ngắn gọn, **hộp Ví Dụ Trực Quan minh họa riêng từng trò** (timeline 3 lượt Dual N-Back, mẫu chữ màu Stroop, mẫu khung Trên/Dưới Task-Switch...), bảng phím tắt keycap, tùy chọn ngay trước trận (*4 đáp án vs Gõ số trực tiếp* cho Tính Nhẩm; chọn mức *N=1/2/3* cho người mới ở Dual N-Back) và tùy chọn ghi nhớ *"Lần sau bỏ qua hướng dẫn của bài này"* (`skippedBriefingDrills`).
  - **Đếm ngược chuẩn bị `3 → 2 → 1`** trước khi vào câu #1 để người chơi đặt sẵn tay lên phím.
  - **Nút `⏸ Tạm dừng` (`P`) & `❓ Xem lại luật`** ngay trên thanh HUD trong trận: đóng băng đồng hồ sạch sẽ và hiện lại luật + phím tắt bất cứ lúc nào.

### 🔧 Cải tiến (Changed)
- **Bố cục Phòng Tập Não cân đối 2 Hero + 6 Bài Đối Xứng (`src/views/BrainGymView.tsx`, `src/components/QuickCommandPalette.tsx`, `src/styles/shanshui.css`)**:
  - Đưa **🔥 Khởi Động Não 3 Phút** và **🕵️ Thám Tử Conan — Phá Án & Nảy Số** lên hàng 2 thẻ nổi bật phía trên, theo sau là lưới `3×2` đối xứng 6 bài tập nền tảng — mỗi thẻ đều có nút **`❓ Luật chơi`** ngay cạnh nút **`▶ Tập`**.

---

## [v2.20.0] — 2026-12-14 — Ra Mắt Mini-App #7: MindSharp — Luyện Não Khoa Học (Alt + 7)
### ✨ Thêm mới (Added)
- **Mini-App #7: 🧠 MindSharp — Luyện Não Khoa Học (`BRAIN`, `Alt + 7`)**:
  - **Lõi huấn luyện nhận thức thuần khoa học (`src/services/brainGymEngine.ts`, `src/types/models.ts`)**:
    - Bộ sinh bài tập thủ tục vô hạn (procedural generators — không lặp lại đề cứng) cho **6 bài tập khoa học** nhắm đúng vào tình trạng chậm tính toán, úng não, suy luận chậm & phản xạ kém:
      1. **⚡ Tính Nhẩm Siêu Tốc (`SPEED_MATH`, Lv.1–10)**: Cộng trừ 2–3 chữ số tách trái-phải, nhân phân phối, chia hết, chuỗi hỗn hợp, tìm ẩn `X`, phần trăm đời thực & chiết khấu; hỗ trợ **2 chế độ** (*Trắc nghiệm `1–4`* hoặc *Gõ số trực tiếp tự chấm tức thì*) kèm **mẹo tính nhẩm cụ thể** cho từng câu sai.
      2. **🧠 Dual N-Back (`DUAL_N_BACK`, `N=1..5`)**: Chuẩn vàng nghiên cứu Jaeggi (2008, *PNAS*) mở rộng Trí Nhớ Làm Việc (RAM não bộ) & Trí Thông Minh Lỏng — lưới không gian 3×3 kết hợp chữ cái + nốt nhạc marimba riêng biệt qua Web Audio (`A` = Vị trí, `L` = Âm/Chữ), tự động tăng/giảm mức `N`.
      3. **🎨 Stroop Xung Đột & Ức Chế (`STROOP_SWITCH`, Lv.1–10)**: Luyện kiểm soát xung động & lọc nhiễu bằng xung đột Màu mực – Nghĩa chữ kèm đảo luật đột ngột (`MÀU MỰC` ↔ `NGHĨA CHỮ`).
      4. **🔀 Phản Xạ Chuyển Ngữ Cảnh (`TASK_SWITCH`, Lv.1–10)**: Giao thức Monsell (2003) chuyển trục tức thì giữa Luật Số (*So với 5 / Chẵn-Lẻ*) và Luật Chữ (*Nguyên âm / Phụ âm*) bằng phím `← / →`, đo trực tiếp chỉ số **Switch Cost (ms)** để rèn tốc độ ứng biến.
      5. **🧩 Suy Luận Logic & Mẫu Hình (`LOGIC_MATRIX`, Lv.1–10)**: 5 họ bài toán sinh động (dãy số đa tầng, ma trận Raven 3×3, xếp thứ tự ràng buộc, tam đoạn luận chống ngụy biện Modus Tollens, bài toán bẫy tỷ lệ/phần trăm) — hiển thị **giải thích tư duy từng bước** ngay khi làm sai.
      6. **🎯 Trí Nhớ Không Gian & Đảo Chuỗi (`MEMORY_SPAN`, Lv.1–10)**: Xen kẽ ghi nhớ Ma trận ô sáng Corsi (`3×3` → `5×5`) và **Đảo ngược dãy số** (`4–8` chữ số từ phải sang trái).
    - **🔥 Khởi Động Não 3 Phút (`DAILY_CIRCUIT`)**: Mạch liên hoàn 3 chặng (`60s Tính Nhẩm → 60s Đổi Ngữ Cảnh → 60s Suy Luận Logic`) có đồng hồ chuyển chặng 3s, tổng kết & ôn nhanh câu sai, thắp chuỗi luyện não hằng ngày.
    - **Độ khó tự thích nghi (Adaptive Flow Engine)** & **Hồ sơ Radar 5 Trụ Cột** (`Tính Nhẩm`, `Trí Nhớ RAM`, `Ức Chế Nhiễu`, `Suy Luận`, `Ứng Biến`), chỉ số **Brain Index (`0–1000`)**, cấp bậc thần kinh, gợi ý trụ cột yếu nhất & Lịch sử phiên dùng `HistoryFilterBar`.
    - **🔬 Tab Bí Kíp Tính Nhẩm & Khoa Học Thần Kinh**: 6 thuật toán tính nhẩm tốc độ cao + 4 nguyên lý khoa học chống "úng não" (Brain Fog).
  - **Đấu trường tập trung tối giản & Giao diện chính (`src/components/brain/BrainDrillArena.tsx`, `src/views/BrainGymView.tsx`, `src/styles/shanshui.css`, `src/utils/soundEngine.ts`)**:
    - Đấu trường tách biệt không nhiễu, hỗ trợ bàn phím toàn diện (`1–4`, `A/S/D/F`, `A/L`, `←/→`, `Enter`, `Esc`) cùng 4 hiệu ứng âm thanh Web Audio offline (`playBrainHit`, `playBrainMiss`, `playBrainTone`, `playBrainLevelUp`).

### 🔧 Cải tiến (Changed)
- **Tích hợp toàn diện vào Super App (`src/App.tsx`, `src/components/QuickCommandPalette.tsx`, `src/services/desktopBridge.ts`, `scripts/desktop-server.mjs`)**:
  - Thêm tab **🧠 Luyện Não** cùng phím tắt toàn cục **`Alt + 7`** (cập nhật nhãn `Alt + 1..7`) và tích hợp các lối tắt `Ctrl + K` nhảy thẳng vào bài 3 phút hoặc từng bài tập não.
  - **Liên kết trực tiếp với Lên Núi (`MONK`)**: Nút `⏱️ Bật Pomo 15p` và chế độ **Tự động đồng bộ Quỹ** tự nhận diện Đỉnh Núi liên quan (*"Luyện não / trí nhớ / tính toán"*) để cộng thời gian luyện thẳng vào `focusSessionLogs` & Quỹ Thời Gian Hôm Nay.
  - Bảo vệ lưu trữ `brainHub` (và `fitnessHub`) trong `sanitizeDatabase` (`src/services/desktopBridge.ts`) và bổ sung điểm richness vào `getDbRichnessScore` (`scripts/desktop-server.mjs`).

---

## [v2.19.1] — 2026-12-14 — Rà Soát & Vá Toàn Diện Lỗi Logic Đồng Bộ Todo ↔ Pomodoro ↔ Quỹ Thời Gian & Phân Loại Việc Vặt
### 🐛 Sửa lỗi (Fixed)
- **Lên Núi (`MONK`, `Alt + 1`) — Tự động tích hoàn thành Todo khi đạt 100% thời lượng Pomodoro (`src/hooks/useFocusEngine.ts`, `src/App.tsx`, `src/services/desktopBridge.ts`)**:
  - Bổ sung hàm lõi `computeStrikeAfterFocusMinutes` trong cả 3 luồng chốt phiên (*Chốt hiệp thực tế / Flowtime / Vượt giờ*, *Hết giờ Pomodoro*, *Khôi phục phiên gián đoạn*): ngay khi `completedPomodoroMins >= requiredPomodoroMins` (và không bật bắt buộc ảnh PoW hoặc đã có ảnh), hệ thống tự động đánh dấu `status: 'COMPLETED'` + `completedAt` giúp đồng bộ tức thì giữa **Quỹ Thời Gian Hôm Nay** và **Danh Sách Todo Chi Tiết**.
  - Bổ sung cơ chế tự chữa an toàn `healCompletedStrikesOnLoad` trong `desktopBridge.ts` để tự động tích hoàn thành các Todo cũ từng bị treo ở trạng thái `IN_PROGRESS` dù đã chạy vượt 100% mục tiêu và `PoW: TẮT`.
  - Chuyển `handleStartBudgetPomodoro` & `handleStartBudgetSubTaskPomodoro` sang giữ đúng mục tiêu thật (`allocation.targetMins` / `subTask.targetMins`) và truyền thời lượng hiệp vào `overrideDurationMins` của bộ đếm, đồng thời tái dùng Todo trong ngày khi bấm *Cày thêm* / *Chạy thêm* (không sinh bản sao Todo thừa) và tự đồng bộ khi chỉnh `−15p/+15p` trên thẻ quỹ.
- **Lên Núi (`MONK`, `Alt + 1`) — Chuẩn hóa phân loại 3 nguồn `Việc Vặt / Quỹ Ngày Tự Chọn / Công Phá Đỉnh Núi` (`src/services/unifiedTasksEngine.ts`, `src/views/UnifiedTasksView.tsx`, `src/App.tsx`, `src/services/mountainLaws.ts`, `src/styles/shanshui.css`)**:
  - Xây dựng bộ phân loại nguồn chuẩn duy nhất `isStrikeSideQuest` & `classifyStrikeSource`: toàn bộ Việc Vặt & Pomodoro con tạo từ Quỹ Ngày (`activityType === 'CHORE'` hoặc có `budgetSubTaskId`) được nhận diện đúng là **`🧹 VIỆC VẶT (KHÔNG PHẠT LUẬT)`**, không còn bị gắn nhầm tag `⛰️ CÔNG PHÁ • Đỉnh Núi`, không rơi mất khỏi Tab **Việc Vặt**, không trừ nhầm lượt sửa/xóa Công Phá và không còn bị Luật 1B xét nhầm.
  - Các nhiệm vụ tự chọn từ Quỹ Ngày / Ngoài Quỹ (`CUSTOM::...`) hiển thị bằng badge vàng riêng **`⚡ NGOÀI QUỸ • TỰ CHỌN`** / **`🎯 QUỸ NGÀY • TỰ CHỌN`** (bấm vào quay về Bảng Quỹ Hôm Nay thay vì nhảy tới Goal không tồn tại), gom gọn vào 1 nhóm duy nhất — xóa sạch loạt chip ảo `⛰️ Đỉnh Núi • 0/0` ở đầu danh sách và hết lỗi hiện `"Đỉnh Núi đã xóa"` trong Buồng Tập Trung.
- **Lên Núi (`MONK`, `Alt + 1`) — Sửa công thức quỹ tối khi làm xong sớm ngoài giờ & thống kê giờ Đỉnh Núi (`src/services/mountainBudgetEngine.ts`, `src/components/DailyMountainBudgetPanel.tsx`, `src/App.tsx`)**:
  - Thêm `officialInWindowReservedMins`: nhiệm vụ quỹ chính đã hoàn thành sớm **trước giờ mở quỹ** không còn trừ oan dung lượng khung quỹ tối (VD: xong 30p trước 19:00 thì quỹ tối 19:00–23:00 vẫn giữ nguyên đủ `4h`).
  - Cộng thêm các phiên ghi bù độc lập (`focusSessionLogs` không gắn `strikeId`) vào `getMountainStats` để tổng giờ trên từng Đỉnh Núi khớp 100% với Thống Kê Thời Gian Leo Núi.

---

## [v2.19.0] — 2026-12-12 — Nâng Cấp Mô Hình Cơ Thể 3D Kiểu Người Thật (Z-Anatomy 126 Khối Cơ + Vân Thớ Cơ 2048px + Hoạt Họa SkinnedMesh 17 Khớp)
### ✨ Thêm mới (Added)
- **Bộ Lõi Giải Phẫu Người Thật 3D (`src/three/RealAnatomy3DEngine.ts`, `public/models/anatomy/male.glb` + `manifest.json` + giấy phép `CC BY-SA 4.0`)**:
  - Tích hợp offline hoàn toàn mô hình giải phẫu cơ thể nam thật chuẩn y khoa **Z-Anatomy / BodyParts3D** gồm **126 khối cơ tách chi tiết từng bó** (*Ngực trên/giữa/dưới, Delta trước/giữa/sau, Lats/Traps/Lưng dưới, 2 đầu Biceps + Brachialis, 3 đầu Triceps, 34 cơ Cẳng tay, 6 múi + Liên sườn, Cơ Mông lớn/nhỡ, 4 đầu Đùi trước, 4 cơ Đùi sau, Gastrocnemius/Soleus/Gân Achilles*), kèm **bản đồ pháp tuyến vân thớ cơ `2048×2048px`**, gân trắng, đầu/bàn tay/bàn chân thật.
  - Tự động giải nén & tối ưu lưới bằng `MeshoptDecoder` + `MeshoptSimplifier` (tối ưu xuống ~240K tam giác giữ nguyên vân thớ cơ 2048px để đạt 60 FPS mượt mà và lưu đệm singleton chuyển tab 0ms).
  - Tự động gắn bộ xương **`THREE.SkinnedMesh` 17 khớp giải phẫu** theo đúng tọa độ khớp thực của mô hình kèm **phân cụm đảo lưới liên thông (Union-Find)** tách biệt tuyệt đối xương/gân tay, chân, đầu và thân — loại bỏ hoàn toàn hiện tượng kéo rách lưới vùng nách/eo khi giơ tay cao.
  - Nâng cấp ánh sáng phản xạ môi trường studio **`RoomEnvironment` (PMREM)** giúp từng thớ cơ đỏ tự nhiên và lớp gân bóng mịn nổi khối sống động.

### 🔧 Cải tiến (Changed)
- **Nâng Cấp Bản Đồ 3D, Hoạt Họa 44+ Bài Tập & Server MIME (`src/components/HumanBody3DViewer.tsx`, `src/components/Exercise3DAnimator.tsx`, `src/three/Exercise3DMotions.ts`, `src/App.tsx`, `scripts/desktop-server.mjs`)**:
  - Rê chuột trên cơ thể 3D hiển thị trực tiếp **tên chính xác từng bó cơ thật** bằng tiếng Việt + thuật ngữ giải phẫu (*VD: Ngực Trên Clavicular Pec, Đầu Dài Tay Sau, Cơ Mông Lớn Gluteus Maximus*).
  - Chính **mô hình giải phẫu người thật 3D** thực hiện toàn bộ hoạt họa 44+ bài tập (tinh chỉnh biên độ A-pose cho Đẩy Vai, Dang Vai Ngang, Hít Xà, Kéo Xô và tay cầm tạ đòn sau vai cho Squat Xuống Sâu) với hiệu ứng phát sáng tăng dần theo độ co cơ.
  - Bổ sung MIME types `.glb` / `.gltf` / `.wasm` vào `scripts/desktop-server.mjs` và cập nhật nhãn phím tắt `Alt + 1..6` trên thanh Super App.

---

## [v2.18.0] — 2026-12-12 — Nâng Cấp Toàn Diện Mini-App Thể Hình Lên 3D WebGL & Hoạt Họa 3D Thời Gian Thực Cho 44+ Bài Tập
### ✨ Thêm mới (Added)
- **Lõi Đồ Họa 3D WebGL Offline bằng Three.js (`src/three/RiggedHuman3D.ts`, `src/three/Exercise3DMotions.ts`, `package.json`)**:
  - Xây dựng **mô hình người 3D cơ bắp có khớp xương phân tầng (`pelvis → spine → chest → neck/head → arms → legs`)** với đủ **11 nhóm cơ tách khối riêng biệt**, hỗ trợ raycasting bấm/hover trực tiếp, ánh sáng studio 3 điểm, bệ đèn hologram và hiệu ứng phồng + phát sáng co cơ thời gian thực.
  - Xây dựng **thư viện hoạt họa 3D & đạo cụ 3D sinh động** cho toàn bộ 37 bài tập tích hợp (cùng cơ chế tự khớp chuyển động cho bài tập cá nhân): *Tạ đòn Olympic, Tạ đơn lục giác, Ghế phẳng / ghế dốc 30° / ghế thẳng / ghế Hip Thrust, Khung xà đơn, Xà kép, Trụ cáp có dây cáp co giãn động, Máy đạp đùi 45°, Máy đá/móc đùi, Bục nhón bắp chân, Thảm tập sàn*.
- **Mô Hình Cơ Thể 3D Xoay 360° (`src/components/HumanBody3DViewer.tsx`)**:
  - Hỗ trợ kéo chuột xoay 360°, cuộn zoom, nút góc nhanh (*Trước • Ngang • Sau • Tự xoay 360°*), camera tự động xoay tới góc tối ưu khi chọn bất kỳ nhóm cơ nào và chuyển đổi tức thì giữa **Màu Giải Phẫu 3D** ↔ **Bản Đồ Nhiệt Tuần 3D**.
- **Phòng Chiếu Hoạt Họa Bài Tập 3D Tương Tác (`src/components/Exercise3DAnimator.tsx`)**:
  - Hiển thị pha chuyển động & nhịp thở đồng bộ trực tiếp (*🔥 Co cơ / ✨ Siết đỉnh / ⬇️ Hạ chậm / 🎯 Giãn sâu*), làm nổi bật cơ chính (phát sáng theo biên độ co cơ) và cơ phụ, điều khiển **Phát/Tạm dừng**, chỉnh tốc độ **`0.5× / 1× / 1.5×`** và kéo xoay camera 360° soi form từ mọi hướng.

### 🔧 Cải tiến (Changed)
- **Nâng Cấp 3D Xuyên Suốt Toàn Bộ 5 Không Gian Body Forge (`src/views/FitnessHubView.tsx`, `src/components/FitnessModals.tsx`, `src/styles/shanshui.css`)**:
  - **Bản Đồ & Insight 11 Cơ**: Mặc định dùng mô hình 3D xoay 360° (kèm nút chuyển nhanh `🧊 3D | 🗺️ 2D`), bổ sung **Phòng chiếu Hoạt họa 3D bài tập mẫu** ngay trong cột Insight từng nhóm cơ.
  - **Thư Viện Bài Tập & Modal Chi Tiết**: Nhúng thẳng trình chiếu Hoạt họa 3D tương tác ở đầu mọi cửa sổ chi tiết bài tập (`ExerciseDetailModal`) và thêm nút **`🧊 Chiếu 3D`** ngay đầu trang Thư viện.
  - **Phòng Tập Trực Tiếp**: Thêm nút **`🧊 Hoạt họa 3D`** trên từng thẻ bài tập đang tập để xem mẫu chuyển động 3D trực tiếp ngay phía trên bảng ghi hiệp.
  - **Tiến Độ & Xếp Hạng RPG**: Nhúng **Hologram Cơ Thể Bản Đồ Nhiệt 3D tự xoay** ngay cạnh huy hiệu Level/XP.

---

## [v2.17.0] — 2026-12-11 — Ra Mắt Mini-App #6: Body Forge — Thể Hình & Giải Phẫu 11 Nhóm Cơ (`FITNESS`, `Alt + 6`)
### ✨ Thêm mới (Added)
- **Mini-App #6: Body Forge — Thể Hình 11 Nhóm Cơ (`FITNESS`, `Alt + 6`)**:
  - **Bản Đồ Cơ Thể SVG Tương Tác 2 Mặt (`src/components/MuscleBodyMapSvg.tsx`)**: Hiển thị đồng thời Mặt Trước & Mặt Sau với toàn bộ 11 nhóm cơ (*Vai, Ngực, Lưng, Tay Trước, Tay Sau, Cẳng Tay, Bụng/Core, Cơ Mông 👑 lớn nhất cơ thể, Đùi Trước, Đùi Sau, Bắp Chân*), hỗ trợ bấm/hover trực tiếp và chuyển đổi giữa **Chế độ Giải Phẫu** và **Bản Đồ Nhiệt Hiệp Tuần (`7 / 30 / 90 ngày`)** phát hiện ngay nhóm cơ `0 hiệp`.
  - **Kho Kiến Thức Giải Phẫu & 44 Bài Tập Chuẩn (`src/data/fitnessData.ts`, `src/services/fitnessEngine.ts`)**: Cung cấp đầy đủ Insight cơ sinh học cho từng nhóm cơ (cấu tạo chi tiết từng bó cơ/hướng thớ, vai trò thẩm mỹ, lỗi sai kinh điển & cảnh báo chấn thương như lệch Đùi Trước/Đùi Sau, Mông yếu/Lưng dưới, Tay Sau = 2/3 bắp tay, Đầu Dài Tay Sau qua đầu, Bắp chân 2 góc gối 3+ buổi/tuần...) cùng 44 bài tập (đủ cả Gym & Tại Nhà) có hướng dẫn Form Cues, hít thở & lỗi sai.
  - **Giao Diện 5 Không Gian & Hệ Thống Cửa Sổ `ZenModal` (`src/views/FitnessHubView.tsx`, `src/components/FitnessModals.tsx`, `src/styles/shanshui.css`)**:
    1. *🧬 Bản Đồ & Insight 11 Cơ*
    2. *🏋️ Thư Viện 44+ Bài Tập* (lọc đa chiều, tìm nhanh `/`, thêm bài tập cá nhân)
    3. *🔥 Phòng Tập & Ghi Hiệp Trực Tiếp* (10 giáo án mẫu PPL / Upper-Lower / Home / Full Body, nút **🚑 Cứu Trợ Nhóm Cơ Bỏ Quên**, ghi hiệp `tạ × reps`, `✓ Hoàn thành tất cả`, đồng hồ đếm ngược nghỉ giữa hiệp có chuông)
    4. *📋 Kiểm Toán 11 Nhóm Cơ & Lịch Tuần* (Clipboard 11 nhóm cơ + Chẩn đoán mất cân bằng tự động + 4 mẫu lịch chia buổi tuần)
    5. *🏆 Tiến Độ, Xếp Hạng RPG, Kỷ Lục PR & Nhật Ký* (Level/XP đến hạng Obsidian, bảng PR & 1RM Epley, theo dõi Cân nặng/% Mỡ/Vòng eo lộ 6 múi, sao lưu/nhập JSON).

### 🔧 Cải tiến (Changed)
- **Tích Hợp Xuyên Super App (`src/App.tsx`, `src/components/QuickCommandPalette.tsx`, `src/types/models.ts`, `src/services/defaultData.ts`, `scripts/desktop-server.mjs`)**:
  - Thêm tab **`💪 Thể Hình 11 Cơ`** kèm phím tắt toàn cục **`Alt + 6`**, tìm nhanh toàn bộ 11 nhóm cơ trực tiếp trong `Ctrl + K`, nút `⏱️ Tập Pomo` liên kết Lên Núi, tự động đồng bộ phút tập hoàn thành vào **Quỹ Thời Gian 24h (`HEALTH_REST`)**, và bổ sung chấm điểm `fitnessHub` trong `getDbRichnessScore` để bảo vệ dữ liệu tập luyện ở server nền.

---

## [v2.16.1] — 2026-12-10 — Sửa Lỗi Co Dẹt & Đè Chồng Thẻ Trong Hộp Thoại Cảnh Báo Vi Phạm Luật Núi
### 🐛 Sửa lỗi (Fixed)
- **Lên Núi (`MONK`, `Alt + 1`) — Sửa triệt để lỗi đè chồng & tràn khung ở Modal Sổ Án Vi Phạm (`src/styles/shanshui.css`, `src/views/AppModals.tsx`, `src/components/ViolationLedgerList.tsx`)**:
  - Thêm `flex: 0 0 auto` cho `.vio-consolidated-card` và `.violations-log-list > *` để khắc phục hoàn toàn lỗi CSS Flexbox co dẹt các thẻ vi phạm có `overflow: hidden` khi danh sách có nhiều bản ghi.
  - Giới hạn chiều cao khung modal `.violation-modal-crimson` & `.violation-modal-clean` (`max-height: min(880px, calc(100vh - 36px))`) kèm thanh tiêu đề cố định và vùng cuộn duy nhất `.violation-modal-body` giúp modal không bị tràn khỏi màn hình và không tạo thanh cuộn lồng nhau.
  - Bổ sung `.zmod-body > * { flex-shrink: 0; }` phòng ngừa lỗi co thẻ trên toàn bộ hệ thống cửa sổ `ZenModal`, đồng thời cập nhật lại ghi chú phạm vi Luật Núi trong modal cho khớp chuẩn mới (`Quỹ ngày, Công Phá, Nghi Thức...`).

---

## [v2.16.0] — 2026-12-09 — Sửa Thời Gian Ngủ Trực Tiếp Ngay Tại Quỹ Thời Gian Hôm Nay & Đồng Bộ 2 Chiều Sang Lịch Trình AI
### ✨ Thêm mới (Added)
- **Lên Núi (`MONK`, `Alt + 1`) — Chỉnh Giờ Ngủ Ngay Tại Bảng Quỹ Thời Gian (`src/components/DailyMountainBudgetPanel.tsx`, `src/styles/shanshui.css`)**:
  - Hiển thị nút pill **`🌙 Ngủ XX:XX → XX:XX (Xh Yp) ✎`** ngay cạnh dòng khung giờ `Khung 19:00 → 23:00` và nâng cấp nút **`Khung & Ngủ`**.
  - Nâng cấp cửa sổ **Sửa Khung Quỹ & Giờ Ngủ (`ZenModal`)** cho phép chỉnh đồng thời **Giờ về nhà**, **Giờ đi ngủ** (có chip chọn nhanh `22:00 / 22:30 / 23:00 / 23:30 / 00:00 / 00:30`), **Giờ thức dậy** và **chọn nhanh số tiếng ngủ (`6h / 6h30p / 7h / 7h30p / 8h`)** với 2 tùy chọn lưu rõ ràng: **`✓ Lưu & Đồng bộ Lịch AI`** hoặc **`Chỉ đổi hôm nay`**.

### 🔧 Cải tiến (Changed)
- **Lên Núi (`MONK`, `Alt + 1`) — Đồng Bộ 2 Chiều Giờ Ngủ Giữa Quỹ Hôm Nay, Quỹ 24h & Lịch Trình AI (`src/App.tsx`, `src/views/UnifiedTasksView.tsx`, `src/services/mountainBudgetEngine.ts`, `src/services/aiSchedulePlanner.ts`)**:
  - Thêm `resolveSleepWindowForDate` và `computeSleepDurationMins` trong `mountainBudgetEngine.ts` để tự đọc giờ ngủ theo thứ tự ưu tiên (*Ghi đè hôm nay → Khung Ngủ Lịch AI → Cấu hình mặc định*) và tự dùng làm giờ chốt quỹ mặc định cho ngày mới.
  - Nâng cấp `handleSaveSleep` trong `src/App.tsx` và `syncPlanSleepSlots` trong `src/services/aiSchedulePlanner.ts`: khi sửa giờ ngủ ở **Bảng Quỹ Hôm Nay** hay **Modal Giờ Ngủ toàn cục**, hệ thống tự đồng bộ cả `dailyMountainBudgets[todayStr].bedTime`, `lastMountainBudgetTemplate.bedTime`, `dailySleepLogs`, `timeAuditConfig.sleepHoursPerDay`, toàn bộ khung `SLEEP` 7 ngày và `dayShiftClimbEnd` / `nightWakeUpTime` trên Lịch Trình AI mà không cần mở tab Lịch Trình AI.

---

## [v2.15.0] — 2026-12-09 — Cơ Chế Thời Gian Tranh Thủ Ngoài Quỹ Chính Thức (Badge ⚡ Ngoài Quỹ & Thống Kê Giờ Tận Dụng Thêm)
### ✨ Thêm mới (Added)
- **Lên Núi (`MONK`, `Alt + 1`) — Cơ Chế & Engine Thời Gian Tranh Thủ Ngoài Quỹ (`src/types/models.ts`, `src/services/mountainBudgetEngine.ts`, `src/services/mountainLaws.ts`)**:
  - Bổ sung cờ `isBonusOffWindow?: boolean` cho `DailyMountainBudgetAllocation` và bộ tách giờ tự động theo mốc thời gian thực (`computeLogOffWindowMins`, `resolveOfficialWindowForDate`): tự động nhận diện cả nhiệm vụ gắn nhãn tường minh lẫn các phiên tập trung làm trước giờ mở quỹ hoặc sau giờ chốt quỹ (VD: học 06:00–07:00 sáng khi quỹ chính là 19:00–23:00 tối).
  - **Bảo toàn 100% quỹ chính & miễn phạt Luật 1 (`≥ 50%`)**: các việc tranh thủ ngoài quỹ tuyệt đối không trừ vào dung lượng khung quỹ chính (quỹ 4h tối vẫn còn nguyên 4h), không bị cắt bởi bộ tự co gọn, không ghi đè mẫu quỹ `lastMountainBudgetTemplate`, và được miễn trừ vi phạm Luật 1 kể cả trong trình xét luật chạy nền `scripts/lawEngine.mjs`.
  - Hỗ trợ cùng một Đỉnh Núi xuất hiện song song ở cả chế độ **⚡ Tranh thủ ngoài quỹ** (buổi sáng) và **🎯 Quỹ chính** (buổi tối) mà không bị cộng trùng phiên giữa 2 thẻ.
  - Bổ sung hàm tổng hợp đa khung thời gian `computeBonusOffWindowStats` (`Hôm nay / 7 ngày / 30 ngày / Toàn bộ`) tính tổng giờ tận dụng thêm, số phiên, số ngày, ngày kỷ lục và top hoạt động hay tranh thủ ngoài quỹ nhất (kể cả ngày không lập quỹ chính).

### 🔧 Cải tiến (Changed)
- **Lên Núi (`MONK`, `Alt + 1`) — Giao Diện Badge `⚡ Tranh Thủ Ngoài Quỹ` & Cửa Sổ Thêm Việc 2 Chế Độ (`src/components/DailyMountainBudgetPanel.tsx`, `src/App.tsx`, `src/styles/shanshui.css`)**:
  - Hiển thị nút pill phát sáng **`⚡ Ngoài quỹ: +Xh Yp`** ngay trên thanh tiêu đề bảng quỹ và gắn badge **`⚡ Tranh thủ ngoài quỹ • Không trừ quỹ chính`** cùng viền vàng hổ phách tinh tế trên thẻ nhiệm vụ ngoài quỹ (và tag **`⚡ +Xp tranh thủ ngoài quỹ`** trên nhiệm vụ quỹ chính nếu có phần làm sớm).
  - Bổ sung bộ chuyển đổi **2 chế độ ngay đầu Modal Thêm Nhiệm Vụ** (`⚡ Tranh thủ ngoài quỹ` tự động chọn sẵn khi chưa tới giờ mở quỹ hoặc đã qua giờ chốt quỹ vs `🎯 Quỹ chính`).
- **Lên Núi (`MONK`, `Alt + 1`) — Biểu Đồ & Thống Kê Thời Gian Ngoài Quỹ (`src/components/MountainTimeStatsPanel.tsx`, `src/styles/shanshui.css`)**:
  - Nâng cấp lưới KPI lên 6 thẻ với thẻ nổi bật **`⚡ Tranh thủ ngoài quỹ`**, bổ sung đoạn cột màu vàng hổ phách **`.mts-seg-bonus`** trên biểu đồ cột chồng 7/14 ngày (hiện cột ngay cả những ngày không lập quỹ chính nhưng có học sớm ngoài giờ).
  - Thêm bảng tổng hợp nhanh **Hôm nay / 7 ngày / 30 ngày / Toàn thời gian** + danh sách top việc hay tranh thủ ngoài quỹ + lời khen của Trợ Lý Kỷ Luật + hiển thị chi tiết giờ ngoài quỹ trong Nhật Ký Từng Ngày và Modal Soi Chi Tiết Ngày.

---

## [v2.14.0] — 2026-12-08 — Tái Thiết Kế Màn Hình Các Đỉnh Núi Gọn Đẹp & Bộ Lọc Lịch Sử Thông Minh Toàn Hệ Thống
### ✨ Thêm mới (Added)
- **Bộ Lọc Lịch Sử Chuẩn Hóa Toàn Hệ Thống (`src/components/HistoryFilterBar.tsx`, `src/styles/shanshui.css`)**:
  - Cung cấp bộ lọc thời gian thông minh mặc định **`7 ngày gần nhất`** (`Hôm nay | 3 ngày | 7 ngày | 30 ngày | 90 ngày | Tất cả | 📅 Khoảng ngày tùy chọn`), ô tìm kiếm từ khóa, gom nhóm theo từng ngày kèm tổng số việc & tổng phút (`groupItemsByDate`), và nút phân trang **`Xem thêm`** (`HistoryLoadMoreBar`) giúp loại bỏ hoàn toàn tình trạng danh sách lịch sử kéo dài bất tận.

### 🔧 Cải tiến (Changed)
- **Lên Núi (`MONK`, `Alt + 1`) — Tái Thiết Kế Toàn Diện Màn Hình Các Đỉnh Núi (`src/views/GoalsHubView.tsx`, `src/styles/shanshui.css`)**:
  - Loại bỏ toàn bộ chữ mẫu lặp lại và các khối vuông cao cồng kềnh (~410px → ~165px, gọn hơn **2.5 lần**), hiển thị mượt **6–9 Đỉnh Núi ngay trên 1 màn hình** với **vòng tròn tiến độ SVG 38px tinh xảo**, thanh tiến độ mảnh, chỉ số 1 dòng gọn gàng và nút Sửa/Xóa tinh tế.
  - Bổ sung **2 chế độ xem lưu bền vững (`⊞ Thẻ gọn` / `☰ Danh sách siêu gọn 1 dòng/núi`)**, ô tìm kiếm nhanh Đỉnh Núi, và chip lọc (*Tất cả / 🎯 Lịch hôm nay / ⏳ Có việc chờ / 🏆 Đã chinh phục / Danh mục*).
  - Rút gọn thanh **Lịch Trình Leo Núi Hôm Nay** từ 3 dòng xuống **1 dòng duy nhất** chỉ hiển thị các khung giờ leo núi thực tế (ẩn các khối Ngủ/Chuẩn bị/Nghỉ gây rối).
- **Lên Núi (`MONK`, `Alt + 1`) — Tích Hợp Bộ Lọc Lịch Sử Thông Minh Trên Toàn Bộ Các Màn Hình Lịch Sử Dài**:
  - **Lịch Sử Việc Vặt (`src/views/SideQuestsView.tsx`)**: mặc định lọc `7 ngày gần nhất`, hỗ trợ lọc trạng thái (*Đã xong / Chưa xong*), loại hoạt động, tìm kiếm, gom nhóm từng ngày kèm tổng thời lượng và phân trang `Xem thêm`.
  - **Todo Chi Tiết (`src/views/UnifiedTasksView.tsx`)**: tự động kích hoạt `HistoryFilterBar` (mặc định `7 ngày`) + phân trang khi xem *Toàn bộ lịch sử*.
  - **Lịch Sử Đỉnh Núi & Tự Vấn (`src/views/GoalInnerView.tsx`)**: thêm lọc ngày + tìm kiếm + `Xem thêm` cho *Lịch sử Công Phá*, *Dòng thời gian Ảnh PoW*, và *Nhật trình Tự Vấn*.
  - **Sổ Án Vi Phạm (`src/components/ViolationLedgerList.tsx`)**: thêm bộ lọc khoảng ngày + lọc theo nguyên nhân gốc + phân trang khi có nhiều bản ghi.

---

## [v2.13.0] — 2026-12-08 — Đại Phẫu UI/UX Toàn Hệ Thống: Chuẩn Hóa Cửa Sổ Modal Tập Trung (ZenModal), Tách Gọn Màn Hình & Loại Bỏ Hoàn Toàn Form/Drawer Bung Xen Lẫn
### ✨ Thêm mới (Added)
- **Hệ Thống Cửa Sổ Tập Trung `ZenModal` (`src/components/ZenModal.tsx`, `src/styles/shanshui.css`)**:
  - Render độc lập qua `ReactDOM.createPortal(..., document.body)` với nền mờ backdrop blur, hiệu ứng mở mượt, phím tắt `Esc` / click ra ngoài để đóng và 3 kích cỡ (`sm | md | lg`).

### 🔧 Cải tiến (Changed)
- **Lên Núi (`MONK`, `Alt + 1`) — Tái thiết kế gọn thoáng toàn bộ 5 màn hình lõi**:
  - **Bảng Quỹ Thời Gian (`src/components/DailyMountainBudgetPanel.tsx`)**: Bỏ hoàn toàn drawer bung giữa trang và mảng chip Đỉnh Núi dài dán dưới bảng. Bảng chính giờ chỉ còn các thẻ nhiệm vụ tối giản + 1 thẻ nét đứt **`+ Thêm nhiệm vụ mới`** + thanh micro-footer 1 dòng gọn sạch. Bấm vào **Việc vặt**, **+ Thêm nhiệm vụ** (có ô tìm kiếm Đỉnh Núi gọn 2 cột + thêm nhiều mục liên tục) hay **🕒 Khung giờ** đều mở ra **cửa sổ `ZenModal` riêng biệt**.
  - **Bảng Tập Trung (`src/views/UnifiedTasksView.tsx`)**: Tách rõ thành **2 tab riêng biệt** (*🎯 Quỹ Thời Gian & Nhiệm Vụ Hôm Nay* vs *⚔️ Danh Sách Todo Chi Tiết*) thay vì dồn cả 2 hệ thống cùng lúc trên 1 trang; chuyển form thêm Todo chi tiết sang `ZenModal`.
  - **Thống Kê Leo Núi (`src/components/MountainTimeStatsPanel.tsx`)**: Chia gọn thành **3 phân khu sạch sẽ** (*📊 Biểu Đồ Lãng Phí & Tự Vấn* • *📋 Nhật Ký Chi Tiết Từng Ngày* • *⛰️ Xếp Hạng Thời Gian Leo Núi*) bỏ cuộn dài bất tận; bấm vào bất kỳ cột ngày nào trên biểu đồ sẽ mở cửa sổ `ZenModal` soi chi tiết ngày đó.
  - **Việc Vặt (`src/views/SideQuestsView.tsx`), Nghi Thức (`src/views/RitualsView.tsx`) & Quỹ Thời Gian 24h (`src/views/TimeAuditView.tsx`)**: Chuyển toàn bộ form thêm/sửa Việc Vặt, tạo nhóm Nghi Thức mới và nhập/sửa thủ công giờ đi làm/ngủ từ dạng bung inline sang cửa sổ `ZenModal` tập trung.
- **Trạm Tiện Ích (`TOOLS`, `Alt + 3`) — Lịch Vạn Niên (`src/components/tools/LunarDateTool.tsx`)**:
  - Chuyển form **`🎯 Thêm ngày vào Đếm ngược`** từ dạng bung inline (làm tụt lưới lịch tháng) sang cửa sổ `ZenModal` gọn sạch.

---

## [v2.12.1] — 2026-12-08 — Thêm Thẳng Nhiệm Vụ Trực Tiếp Trên Bảng Quỹ Thời Gian (Bỏ Thủ Tục Chỉnh Phân Bổ / Chốt Quỹ)
### 🔧 Cải tiến (Changed)
- **Lên Núi (`MONK`, `Alt + 1`) — Loại bỏ quy trình rườm rà "Chỉnh phân bổ → Thêm mục → Chốt Quỹ / Đóng chỉnh sửa"** (`src/components/DailyMountainBudgetPanel.tsx`, `src/styles/shanshui.css`):
  - Giữ bảng nhiệm vụ hôm nay **luôn mở sẵn** và bổ sung thanh **`➕ Thêm thẳng nhiệm vụ mới vào hôm nay`** ngay bên dưới các thẻ nhiệm vụ đang chạy.
  - Hỗ trợ **bấm 1 chạm các chip Đỉnh Núi / `🧹 Việc vặt & Sinh hoạt`** hoặc gõ tên nhiệm vụ tùy chọn, chọn thời lượng (`15p / 30p / 45p / 1h / 1h30p / 2h / Vừa khít quỹ`) rồi bấm **`+ Thêm ngay`** hoặc **`▶ Thêm & Làm luôn`** — thêm bao nhiêu mục trong ngày cũng được, vào chạy Pomodoro ngay lập tức (vẫn giữ nguyên bộ chặn vượt quỹ thời gian thực còn lại).
  - Thêm nút **`−15p` / `+15p`** (và nút **`×`** khi chưa chạy phút nào) ngay trên từng thẻ nhiệm vụ để chỉnh nhanh không cần chuyển chế độ; rút gọn nút sửa khung giờ thành thanh nhỏ **`Đổi khung giờ`** chỉ mở khi cần đổi giờ đi làm về / giờ đi ngủ.

---

## [v2.12.0] — 2026-12-07 — Đồng Hồ Quỹ Thời Gian Thực & Chặn Vượt Quỹ, Luật Vi Phạm ≥50%, Nhắc Nhở & Lịch Sử Tự Vấn, Pomodoro Con Cho Việc Vặt và Biểu Đồ Kỷ Luật Lãng Phí
### ✨ Thêm mới (Added)
- **Lên Núi (`MONK`, `Alt + 1`) — Đồng Hồ Đếm Ngược Quỹ Thời Gian Thực & Chặn Đặt Nhiệm Vụ Vượt Quỹ** (`src/services/mountainBudgetEngine.ts`, `src/components/DailyMountainBudgetPanel.tsx`):
  - Hiển thị đồng hồ đếm ngược thời gian thực từng giây (`HH:MM:SS`) cho khung quỹ rảnh đến giờ đi ngủ (hỗ trợ cả ca ngày, ca đêm và khung giờ qua nửa đêm như `20:00 → 01:00`).
  - **Chặn nghiêm ngặt việc tạo/chốt kế hoạch vượt quá quỹ thực tế còn lại** (ví dụ 22:00 chỉ còn 1h đến 23:00 mà đặt 3h nhiệm vụ chưa làm → chặn chốt, báo chính xác số giờ vượt quá, kèm nút 1 chạm **`✂️ Tự co gọn vừa đúng quỹ còn lại`**; tính năng *Chia khoa học tự động* cũng tự căn theo quỹ thực còn lại).
  - Cảnh báo nhịp độ trực tiếp khi quỹ thực không còn đủ để làm trọn 100% số việc còn lại (`deficitMins`) và hiển thị số phút đã trôi qua chưa sử dụng.
- **Lên Núi (`MONK`, `Alt + 1`) — Phòng Pomodoro Con Có Tên Riêng Cho Nhiệm Vụ Loại "Việc Vặt"** (`src/types/models.ts`, `src/components/DailyMountainBudgetPanel.tsx`, `src/hooks/useFocusEngine.ts`, `src/App.tsx`):
  - Đối với các mục loại `Việc vặt` (`SIDE_QUEST_GOAL_ID` hoặc `activityType === 'CHORE'`), thay vì chạy Pomodoro chung chung, người dùng mở vào **Phòng Pomodoro Con** để tạo nhiều Pomodoro nhỏ với tiêu đề & thời lượng riêng (*Tắm rửa*, *Dọn phòng*, *Giặt áo quần*, *Rửa bát*... kèm 6 gợi ý nhanh 1 chạm).
  - Bắt đầu bất kỳ Pomodoro con nào sẽ chạy đúng tiêu đề việc đó và **tự động trừ trực tiếp vào cả tiến độ việc con lẫn tổng quỹ Việc vặt hôm nay**.
- **Lên Núi (`MONK`, `Alt + 1`) — Hệ Thống Kiểm Toán Lãng Phí Quỹ & Biểu Đồ Kỷ Luật Thông Minh** (`src/services/mountainBudgetEngine.ts`, `src/components/MountainTimeStatsPanel.tsx`, `src/components/DailyMountainBudgetPanel.tsx`):
  - Lưu trữ & hiển thị đầy đủ lịch sử từng ngày: thời gian đã làm, thời gian đặt ra nhưng bị bỏ dở, thời gian trôi lãng phí trong khung quỹ, trạng thái đạt/vi phạm luật `≥ 50%` của từng nhiệm vụ và trạng thái Đã/Chưa viết Tự Vấn.
  - **Biểu Đồ Cột Chồng 7 / 14 Ngày** (*Thực làm* vs *Đặt ra bị bỏ dở* vs *Quỹ trống chưa đặt* + huy hiệu kỷ luật & dấu Tự Vấn), **Trợ Lý Phân Tích Kỷ Luật Thông Minh** tự chỉ ra "Điểm nghẽn hay bị bỏ dở nhất", **Nhật Ký Kiểm Toán Từng Ngày mở rộng được**, và dải **🔍 Gương kỷ luật hôm qua** ngay trên bảng việc hằng ngày.
- **Lên Núi (`MONK`, `Alt + 1`) — Hiển Thị Trực Quan Lịch Sử Viết Tự Vấn** (`src/views/DisciplineHeatmap.tsx`, `src/components/MountainTimeStatsPanel.tsx`, `src/views/GoalInnerView.tsx`, `src/views/LawsView.tsx`):
  - Dải lịch sử **14 ngày Tự Vấn** (`✓ Đã viết` / `○ Chưa viết`) xuất hiện trực quan trong cả *Thống Kê Leo Núi* lẫn màn hình *Tự Vấn Đỉnh Núi*, cùng chấm dấu cyan góc ô ngày + KPI `📝 Đã Tự Vấn` trên **Bản Đồ Nhiệt Kỷ Luật**.

### 🔧 Cải tiến (Changed)
- **Bộ Luật Núi (`src/services/mountainLaws.ts`, `scripts/lawEngine.mjs`, `src/views/LawsView.tsx`, `src/App.tsx`)**:
  - **Luật 1 — Chuẩn Vi Phạm `≥ 50%` Cho MỌI Nhiệm Vụ Đặt Ra Trong Ngày:** Áp dụng đồng đều cho toàn bộ nhiệm vụ đã đặt trong Quỹ Thời Gian (Đỉnh Núi, hoạt động tự chọn và Việc vặt) lẫn Todo Công Phá độc lập — mỗi nhiệm vụ cần đạt tối thiểu 50% thời lượng (VD: đặt 2h phải làm ≥ 1h). Chỉ cần **bất kỳ 1 nhiệm vụ nào** không đạt 50% (kể cả đã xong 3/5 mục, mục 4–5 chưa đủ 50%) sẽ tính gộp thành **1 lần vi phạm** vào cuối ngày. Hiển thị vạch mốc `50%` trực tiếp trên thanh tiến độ từng thẻ nhiệm vụ.
  - **Tự Vấn (Luật #4) Không Còn Tính Vi Phạm:** Không viết Tự Vấn sẽ **không bao giờ bị tính vi phạm hay mất Streak** (đồng bộ cả giao diện React lẫn daemon nền `scripts/lawEngine.mjs`); chuyển sang cơ chế **nhắc nhở thân thiện màu vàng hổ phách** trên thanh đầu trang, bảng Quỹ ngày và màn hình Bộ Luật Núi.

---

## [v2.11.0] — 2026-12-07 — Quỹ Thời Gian Leo Núi Hằng Ngày & Thống Kê Thời Gian, Lịch Thêm Đếm Ngược 1 Chạm, và Tiện Ích Tính Lương Thực Nhận Công Ty
### ✨ Thêm mới (Added)
- **Lên Núi (`MONK`, `Alt + 1`) — Quỹ Thời Gian Leo Núi Hằng Ngày & Đếm Ngược Tự Động Theo Pomodoro** (`src/services/mountainBudgetEngine.ts`, `src/components/DailyMountainBudgetPanel.tsx`, `src/views/UnifiedTasksView.tsx`, `src/App.tsx`, `src/types/models.ts`, `src/styles/shanshui.css`):
  - Bổ sung bảng **⛰️ Quỹ Thời Gian Leo Núi Hôm Nay** ngay đầu tab **`⚡ Bảng Việc Tập Trung` (`Ctrl + 2`)**: nhập **giờ đi làm về → giờ đi ngủ** (hỗ trợ cả ca đêm qua nửa đêm, ví dụ `19:00 → 23:00 = 4 giờ` hoặc `20:00 → 01:00 = 5 giờ`), tự tính tổng quỹ thời gian rảnh trong ngày.
  - Cho phép người dùng tự chọn hôm nay leo những **Đỉnh Núi / Mục tiêu** nào (hoặc thêm **Hoạt động tự chọn** như *Học Guitar*, *Tập thể dục*, *Việc vặt*) và phân bổ thời lượng cụ thể (`-15p / +15p / +30p / +1h`, **✨ Chia khoa học tự động**, hoặc **📋 Dùng lại khung hôm trước**).
  - Bảng nhiệm vụ đếm ngược trực tiếp: bấm **1 chạm `▶ Pomodoro 25p / 50p / Trọn còn lại`** trên từng ngọn núi (không cần tạo Todo thủ công trước); thời gian Pomodoro đã làm + phiên đang chạy tự động trừ trực tiếp vào số phút còn lại của ngọn núi đó, hiện thanh tiến độ và dấu hoàn thành `✅ ĐẠT CHỈ TIÊU`.
  - Lưu lịch sử kế hoạch quỹ hằng ngày vào `dailyMountainBudgets` và khuôn mẫu gần nhất vào `lastMountainBudgetTemplate` trong `data/len-nui-db.json`.
- **Lên Núi (`MONK`, `Alt + 1`) — Thống Kê Thời Gian Leo Núi Theo Từng Mục Tiêu** (`src/components/MountainTimeStatsPanel.tsx`, `src/views/TimeAuditView.tsx`, `src/services/mountainBudgetEngine.ts`):
  - Thêm tab con **`⛰️ Thống Kê Thời Gian Leo Núi` (`MOUNTAIN_STATS`)** trong **`Quỹ Thời Gian` (`Ctrl + 4`)** (mở nhanh 1 chạm từ nút `📊 Thống Kê Thời Gian Leo Núi` ở bảng quỹ ngày).
  - Xếp hạng tổng số giờ/phút & số phiên đã đổ vào từng **Đỉnh Núi / Hoạt động** theo 4 khung thời gian (**Hôm nay / 7 ngày / 30 ngày / Toàn thời gian**), kèm tỷ trọng %, tiến độ so với chỉ tiêu kế hoạch và **biểu đồ cột 7 ngày Thực tế vs Kế hoạch**.
- **Trạm Tiện Ích (`TOOLS`, `Alt + 3`) — 💰 Tính Lương Thực Nhận Công Ty (`SALARY_CALC`)** (`src/components/tools/SalaryCalculatorTool.tsx`, `src/views/ToolsAppView.tsx`, `src/components/QuickCommandPalette.tsx`, `src/services/currencyEngine.ts`, `src/types/models.ts`):
  - Tiện ích tính lương thực nhận chuyên dụng theo đúng cơ cấu lương thực tế tại công ty, điền thủ công các thành phần qua `SmartNumberInput` (tách số `12,000,000` + phím nhanh `000` / `000000`):
    1. **Lương cơ bản** (kèm công chuẩn tháng, số công thực tế, giờ/ngày → tự tính lương theo công & đơn giá lương 1 giờ làm chuẩn).
    2. **Phụ cấp linh hoạt nhiều khoản** (*Tiền nhà ở, Tiền hiệu suất, Tiền chuyên cần, Hỗ trợ ăn/xăng* + thêm/xóa tùy biến).
    3. **Tổng lương làm thêm giờ (OT)** tách rõ 3 mức hệ số: **Tăng ca 150% (`×1.5`)**, **Tăng ca 200% (`×2.0`)**, và **Tăng ca 390% (`×3.9`)** theo giờ (có thể khóa/ghi đè đơn giá 1 giờ riêng nếu công ty tính khác lương cơ bản).
    4. **Trợ cấp ca đêm** linh hoạt 3 cách nhập (*Nhập thẳng VNĐ*, *Theo số ca đêm × đơn giá/ca*, hoặc *Theo số giờ ca đêm × % phụ cấp*).
    5. **Tổng các khoản khấu trừ** (*BHXH/BHYT/BHTN* có nút điền nhanh `10.5%`, *Thuế TNCN*, *Khấu trừ khác* + thêm khoản tùy chỉnh).
  - Phiếu lương tổng hợp trực tiếp **Tổng Thu Nhập (Gross) − Tổng Khấu Trừ = Lương Thực Nhận (Net)** kèm biểu đồ cơ cấu thu nhập, nút Copy phiếu lương và **Lưu lịch sử bảng lương theo từng tháng** vào `toolsHub.salaryRecords`.
- **Trạm Tiện Ích (`TOOLS`, `Alt + 3`) — Chọn Ngày Trực Tiếp Trên Lịch Vạn Niên Để Thêm Vào "Đếm Ngược Mốc Quan Trọng"** (`src/components/tools/LunarDateTool.tsx`):
  - Ngay trong thẻ ngày đang chọn trên Lịch Vạn Niên bổ sung thanh hành động hiển thị khoảng cách so với hôm nay, danh sách mốc đếm ngược hiện có của ngày đó và nút **`🎯 Thêm DD/MM/YYYY vào Đếm ngược`** mở form tạo nhanh ngay tại chỗ (chọn icon, 4 gợi ý nhanh *Thi HSK / Deadline / Sinh nhật / Chuyến đi*, tiêu đề & ghi chú).
  - Các ô ngày trên lưới Lịch Tháng tự động đánh dấu huy hiệu mốc đếm ngược (`has-countdown` + icon + tên mốc).

### 🔧 Cải tiến (Changed)
- **Trạm Tiện Ích (`TOOLS`, `Alt + 3`)**: Thay thế tiện ích **`Bộ Tính Nhanh Đời Sống` (`SMART_CALC`)** trong thanh bên và bảng nhảy nhanh `Ctrl + K` bằng **`💰 Tính Lương Thực Nhận` (`SALARY_CALC`)**; tự động chuyển đổi an toàn nếu dữ liệu cũ đang chọn `SMART_CALC` sang `SALARY_CALC`.

---

## [v2.10.0] — 2026-12-03 — Thư Viện 16 Phương Pháp Học Ngoại Ngữ Khoa Học Đã Được Nghiên Cứu & Thực Nghiệm (Huáyǔ Hub)
### 🔧 Cải tiến (Changed)
- **Huáyǔ Hub (`CHINESE`, `Alt + 2`) — Nâng cấp tab "8 Cách Học Độc Lạ" thành "📚 Tổng Hợp Phương Pháp Học Ngoại Ngữ Hiệu Quả Nhất Đã Được Nghiên Cứu (16 phương pháp)"** (`src/data/huayuBrainMethodsData.ts`, `src/views/HuayuHubView.tsx`, `src/types/models.ts`, `src/styles/shanshui.css`):
  - Mở rộng thành **16 phương pháp khoa học đã qua thực nghiệm** chia theo **5 trụ cột** (*🧠 Trí Nhớ & Nhận Thức* • *👂 Hấp Thụ Tự Nhiên Input* • *🗣️ Nói & Phản Xạ Output* • *🧩 Hệ Thống & Chữ Hán* • *⚡ Giấc Ngủ & Thói Quen*): **SRS (Ebbinghaus / Cepeda 254 nghiên cứu)**, **Active Recall (Roediger & Karpicke / Dunlosky)**, **Dual-Coding & Hanzi Movie (Paivio)**, **Sentence Mining & Interleaving (Paul Nation)**, **Comprehensible Input i+1 (Krashen)**, **Extensive & Narrow Reading**, **Listen-and-Sing (ĐH Edinburgh 2014)**, **Active Video Immersion L2 Captions**, **Shadowing 3 tốc độ (Hamada/Kadota)**, **Chorusing (Kjellin)**, **Output Hypothesis & Self-Talk (Swain)**, **Pimsleur Graduated-Interval Recall**, **Four Strands 25%×4 (Paul Nation)**, **Giải phẫu chữ Hình Thanh & Tô màu 4 thanh điệu**, **Sleep Consolidation (Gais/Schreiner)**, và **Low Affective Filter + Feynman + Habit Stacking**.
  - Mỗi phương pháp hiển thị rõ **Độ mạnh bằng chứng (`🏆 Bằng chứng Vàng` / `⭐ Thực nghiệm xác nhận`)**, **Nguồn nghiên cứu & Tác giả gốc**, **Kết quả thực nghiệm**, **Cơ chế não bộ**, **Quy trình áp dụng từng bước**, và các công cụ/web liên kết trực tiếp.
  - Bổ sung **🎯 3 Combo ghép phương pháp thực chiến** (bấm để lọc nhanh các phương pháp trong combo), **thanh tìm kiếm theo tên/tác giả/nghiên cứu**, lọc 5 trụ cột, và **nút theo dõi trạng thái cá nhân** (`📖 Chưa thử` → `🔥 Đang thử` → `✅ Hợp với tôi`) lưu bền vững vào `huayuHub.methodStatuses` (có kèm trong sao lưu/nhập JSON).

---

## [v2.9.0] — 2026-12-03 — Huáyǔ Hub 2.9: Phòng Hát & Học Qua Bài Hát (Lyrics Studio), 8 Cách Học Độc Lạ & 16 Web Thân Thiện Não Bộ
### ✨ Thêm mới (Added)
- **Huáyǔ Hub (`CHINESE`, `Alt + 2`) — Nâng cấp lên 3 Không Gian Học Toàn Diện** (`src/views/HuayuHubView.tsx`, `src/components/HuayuSongStudio.tsx`, `src/data/huayuHubData.ts`, `src/data/huayuBrainMethodsData.ts`, `src/types/models.ts`, `src/styles/shanshui.css`):
  - **2 Chuyên mục & 16 Nền tảng Học Độc Lạ Thân Thiện Não Bộ (nâng kho lên 51 tài nguyên):**
    - **`🎵 Học Qua Nhạc & Phim` (`music` — 8 nguồn):** *Chintonic Chinese Karaoke* (hát karaoke YouTube chạy chữ Hán + Pinyin đồng bộ), *LyricLantern* (học qua nhạc C-Pop bấm tra từ), *Langbeats* (quiz điền từ theo nhạc), *ChineseSong.net*, *Language Reactor* (Netflix/YouTube 2 phụ đề + tự dừng câu), *Language Player* (tô màu thanh điệu), *Yabla Chinese*, và *YouTube Nhạc Hoa Pinyin + Vietsub*.
    - **`🧠 Độc Lạ & Thân Thiện Não Bộ` (`brainhack` — 8 nguồn):** *Chineasy* (học chữ Hán bằng tranh tượng hình), *Mandarin Blueprint — Hanzi Movie Method* (cung điện ký ức đóng phim chữ Hán), *Ninchanese* (game RPG học HSK), *Games to Learn Chinese* (arcade mini-game miễn phí), *Lazy Chinese* (Comprehensible Input kể chuyện), *M Mandarin* (học qua truyện tranh Manhua có lồng tiếng), *Zhongwen Popup Dictionary* (rê chuột tra từ + màu thanh điệu), và *Migaku* (biến phim/nhạc thành thẻ ôn tập).
  - **🎤 Phòng Hát & Học Qua Lời Bài Hát (`HuayuSongStudio.tsx`):**
    - Tích hợp sẵn **6 ca khúc Hoa ngữ kinh điển & viral** phân cấp HSK 1→4 (*月亮代表我的心*, *甜蜜蜜*, *老鼠爱大米*, *童话*, *小幸运*, *起风了*) đầy đủ Chữ Hán + Pinyin + Nghĩa Việt + Từ vựng đắt giá + nút mở MV YouTube & `⏱️ Học Pomo`.
    - **Tô màu 4 thanh điệu Pinyin** (Đỏ / Cam / Xanh lá / Xanh dương) hỗ trợ cả chế độ Tối & Sáng, **3 chế độ thử thách não** (*Đầy đủ*, *Ẩn Pinyin*, *Đục lỗ đoán chữ Cloze Quiz*), đọc giọng chuẩn `zh-CN` 3 tốc độ (`0.6x / 0.85x / 1.0x`), đọc nối tiếp cả bài highlight karaoke, **lặp 1 câu liên tục (Loop Shadowing)**, đánh dấu *Đã thuộc* và **tự dán thêm bài hát yêu thích của riêng bạn** lưu bền vững vào `huayuHub.customSongs` (tương thích cả xuất/nhập JSON).
  - **🧠 Cẩm Nang 8 Phương Pháp Học Độc Lạ & Thân Thiện Não Bộ (`HUAYU_BRAIN_METHODS`):** phân tích cơ chế khoa học não bộ & quy trình từng bước cho *Earworm Melody Hack*, *Hanzi Movie Method*, *Comprehensible Input i+1*, *Cày Phim Song Ngữ*, *Tone Color Synesthesia*, *Shadowing 3 tốc độ*, *Gamification* và *Độc thoại 3 phút + Habit Stacking* kèm nút mở thẳng web & Phòng Hát tương ứng.

---

## [v2.8.0] — 2026-12-02 — Bộ Bói Bài Tarot 78 Lá Rider-Waite VIP Trong Trạm Tiện Ích
### ✨ Thêm mới (Added)
- **Trạm Tiện Ích (`TOOLS`, `Alt + 3`) — 🔮 Bói Bài Tarot 78 Lá Rider-Waite (`TAROT`, nâng tổng lên 12 công cụ All-in-One)** (`src/services/tarotTypes.ts`, `src/services/tarotMajorArcana.ts`, `src/services/tarotMinorWandsCups.ts`, `src/services/tarotMinorSwordsPentacles.ts`, `src/services/tarotEngine.ts`, `src/components/tools/TarotCardArt.tsx`, `src/components/tools/TarotReadingTool.tsx`, `src/views/ToolsAppView.tsx`, `src/components/QuickCommandPalette.tsx`, `src/types/models.ts`, `src/services/currencyEngine.ts`, `src/styles/shanshui.css`):
  - **Đủ trọn bộ 78 lá chuẩn Rider-Waite 100% offline**: **22 Lá Ẩn Chính** (`0 — The Fool` → `XXI — The World`) + **56 Lá Ẩn Phụ** (đủ 4 bộ Gậy / Cốc / Kiếm / Tiền, từ Át→10 và Tiểu Đồng / Kỵ Sĩ / Nữ Hoàng / Vua). Mỗi lá có đầy đủ giải nghĩa **Lá Xuôi & Lá Ngược**, 4 khía cạnh thực tế (*Tổng quan, Tình cảm, Công việc & Học tập, Tài chính*), lời khuyên hành động, câu khẳng định (Affirmation), cung hoàng đạo/hành tinh và cực tính Yes/No.
  - **Tranh bài Tarot SVG mạ vàng huyền bí vẽ riêng cho từng lá**: mặt lưng thiên văn mạ vàng trên nền chàm, 22 biểu tượng riêng cho Ẩn Chính, bố cục pip đối xứng cho 4 bộ Ẩn Phụ, huy hiệu vương miện Hoàng Gia và xoay ngược `180°` chuẩn khi rút phải **Lá Ngược (Reversed)**.
  - **6 kiểu trải bài kinh điển & trải nghiệm tự tay rút bài 3D**: *Thông Điệp Hôm Nay (1 lá)*, *Bói Có hay Không? (Yes/No Oracle)*, *Quá Khứ – Hiện Tại – Tương Lai (3 lá)*, *Vấn Đề – Trở Ngại – Lời Khuyên (3 lá)*, *Tình Yêu & Kết Nối (3 lá)* và *Chữ Thập Định Mệnh (5 lá)* — xào bài bằng `crypto.getRandomValues` (Fisher-Yates), hiệu ứng xào bài, quạt bài úp chạm tay chọn từng lá theo trực giác, hiệu ứng lật bài 3D (`rotateY`), âm thanh chuông/gõ nhẹ (có nút tắt), và **Động cơ Tổng Hợp Luận Giải Thông Minh** theo tỷ lệ Nguyên tố (Lửa/Nước/Khí/Đất) & Ẩn Chính/Ẩn Phụ.
  - **📖 Nhật Ký Trải Bài lưu bền vững vào `toolsHub.tarotReadings`** (`data/len-nui-db.json`): lưu lại câu hỏi, các lá đã rút, bản tổng hợp, thêm ghi chú chiêm nghiệm đối chiếu thực tế, copy bản luận giải 1 chạm; kèm **📚 Thư Viện Tra Cứu 78 Lá Bài** tìm kiếm & xem thử cả chiều Xuôi/Ngược và phím nhảy nhanh trong `Ctrl + K`.

---

## [v2.7.2] — 2026-11-29 — Sửa Lỗi Mất Xuống Dòng Khi Hiển Thị Tư Duy Trong MindVault
### 🐛 Sửa lỗi (Fixed)
- **MindVault (`NOTES`, `Alt + 4`) — Giữ nguyên ký tự xuống dòng (`Enter`) khi hiển thị Tư Duy & Hành Động Áp Dụng** (`src/styles/shanshui.css`, `src/components/NotesModals.tsx`):
  - Bổ sung `white-space: pre-wrap; word-break: break-word;` cho toàn bộ vùng hiển thị văn bản nhiều dòng trong MindVault: **Câu tư duy cốt lõi** trên thẻ (`.nv-mindset-quote-box`), **Hành động áp dụng** (`.nv-takeaway-box`), **Thẻ Ôn Tập Flashcard** mặt trước/sau & hộp hành động (`.nv-flashcard-quote`, `.nv-flashcard-back-quote`, `.nv-flashcard-action-box p`), và **Thẻ Ôn Lại Ngẫu Nhiên** ở Tổng quan (`.nv-serendipity-quote`, `.nv-serendipity-hack-desc`).
  - Tăng chiều cao mặc định khung nhập **Câu tư duy cốt lõi** trong hộp thoại soạn thảo (`NotesModals.tsx`, `rows={5}`) để dễ nhìn khi viết nhiều dòng.

---

## [v2.7.1] — 2026-11-29 — Chuẩn Hóa Bộ Nhập Số & Tiền Tệ Thông Minh (Tách Số 12,000,000, Hết Lỗi Số 0 Đầu & Phím Nhanh 000 / 000000)
### 🐛 Sửa lỗi (Fixed)
- **Trạm Tiện Ích (`TOOLS`, `Alt + 3`) — Triệt tiêu hoàn toàn lỗi dính số `0` ở đầu (`003000000`, `07`...) trên mọi ô nhập số & tiền tệ** (`src/components/tools/SmartNumberInput.tsx`, `src/components/tools/SmartCalcTool.tsx`, `src/components/tools/ProCalculatorTool.tsx`, `src/components/CurrencyConverterTool.tsx`, `src/components/tools/QrImageLabTool.tsx`, `src/components/tools/UnitClockTool.tsx`, `src/components/tools/SleepBreathHealthTool.tsx`, `src/components/tools/LunarDateTool.tsx`, `src/components/tools/DecisionWheelTool.tsx`):
  - Thay thế toàn bộ `<input type="number">` dễ dính số `0` đầu của React bằng bộ nhập số chuẩn hóa **`SmartNumberInput`** (tự bỏ số `0` thừa ở đầu khi gõ, cho phép xóa trắng tạm thời khi sửa mà không nhảy ngược về giá trị cũ, chỉ chuẩn hóa giới hạn `min/max` khi rời ô, đồng thời giữ chính xác vị trí con trỏ gõ).

### ✨ Thêm mới (Added)
- **Hiển thị tự động tách dấu phẩy hàng nghìn theo thời gian thực (`12,000,000`) & phím bấm nhanh 3 số 0 (`000`) / 6 số 0 (`000000`)** (`src/components/tools/SmartNumberInput.tsx`, `src/services/proCalcEngine.ts`, `src/components/tools/ProCalculatorTool.tsx`, `src/components/CurrencyConverterTool.tsx`, `src/styles/shanshui.css`):
  - **Ô nhập tiền trên các tiện ích** (*Lương Gross↔Net, Chia Bill nhóm, Lãi kép tiết kiệm, Giảm giá/Trả góp, VietQR*): tự tách `12,000,000` ngay lúc gõ, tích hợp sẵn 2 nút nhanh **`000`** (`×1,000`) và **`000000`** (`×1,000,000`) ngay cạnh ô nhập (gõ `12` → bấm `000` hai lần hoặc bấm `000000` một lần = `12,000,000`), kèm dòng đọc nhanh tiền Việt (`≈ 12 triệu đồng`, `≈ 1,25 tỷ đồng`).
  - **Máy Tính Khoa Học VIP (`PRO_CALC`)**: tự tách hàng nghìn sống ngay trong biểu thức (`12,000,000 + 3,500,000`) mà không ảnh hưởng dấu phẩy hàm nhiều tham số (`ncr(10, 3)`), kèm thanh phím nhanh **`+000 (Nghìn)`** và **`+000,000 (Triệu)`** ngay trên bàn phím.
  - **Chuyển Đổi Tiền Tệ (`CURRENCY`)**: tự tách hàng nghìn sống theo định dạng đang chọn (`12.000.000` / `12,000,000`, tự đồng bộ khi đổi kiểu số), thêm phím nhanh **`+000`** & **`+000,000`** ở cả thanh gợi ý nhanh lẫn bàn phím máy tính thả xuống.

---

## [v2.7.0] — 2026-11-29 — Máy Tính Khoa Học & Đa Năng VIP (4 Chế Độ Pro) Trong Trạm Tiện Ích
### ✨ Thêm mới (Added)
- **Trạm Tiện Ích (`TOOLS`, `Alt + 3`) — 🧮 Máy Tính Khoa Học VIP (`PRO_CALC`, nâng tổng lên 11 công cụ)** (`src/services/proCalcEngine.ts`, `src/components/tools/ProCalculatorTool.tsx`, `src/views/ToolsAppView.tsx`, `src/styles/shanshui.css`):
  - **Bộ máy tính toán AST đệ quy thuần TypeScript (không dùng `eval()`)**: hỗ trợ nhân ẩn chuẩn Casio (`2(3+4)`, `2π`, `3sin(30)`, `2√9`), lũy thừa kết hợp phải (`2^3^2 = 512`), tính phần trăm thông minh (`200+10% = 220`, `200-15% = 170`), khử nhiễu dấu phẩy động (`0.1+0.2 = 0.3`), đổi **Phân số chính xác ↔ Thập phân (`S⇔D`)**, góc **DEG / RAD / GRAD**, tầng **2nd SHIFT**, thanh nhớ **`MC MR M+ M- MS`** & biến `Ans`, gõ trực tiếp bằng bàn phím vật lý, hiển thị kết quả xem trước sống khi đang gõ, cùng **Băng Lịch Sử Tính Toán lưu bền vững vào DB** cho phép gắn ghi chú tên phép tính và bấm chèn lại kết quả.
  - **Chế độ Giải Phương Trình & Hệ PT (Casio EQN):** giải phương trình **Bậc 2** (kèm Δ, nghiệm phức & tọa độ đỉnh parabol), **Bậc 3** (Cardano / lượng giác), **Hệ 2 ẩn (2×2)** và **Hệ 3 ẩn (3×3)** bằng khử Gauss-Jordan kèm biểu diễn phân số `a/b`.
  - **Chế độ Lập Trình Viên (Programmer):** chuyển đổi sống đồng thời **HEX / DEC / OCT / BIN** bằng `BigInt` (8/16/32/64-bit), phép toán Bitwise (`AND`, `OR`, `XOR`, `NOT`, `<<`, `>>`) và **bảng đảo từng bit `0 ↔ 1` trực tiếp**.
  - **Chế độ Đồ Thị Hàm Số & Thống Kê:** vẽ đồng thời tối đa 3 hàm số `y = f(x)` trên mặt phẳng tọa độ SVG tương tác (phóng to/thu nhỏ, rê chuột đọc tọa độ chính xác) + phân tích thống kê dãy số (`n`, Tổng, Trung bình, Trung vị, Min/Max, Độ lệch chuẩn `s` & `σ`).

---

## [v2.6.1] — 2026-11-29 — Nâng Cấp Lịch Vạn Niên Chuẩn Chi Tiết & Cập Nhật Đầy Đủ Ngày Lễ 2026
### ✨ Thêm mới (Added)
- **Trạm Tiện Ích (`TOOLS`, `Alt + 3`) — Lịch Vạn Niên Chi Tiết** (`src/services/vietLunarCalendar.ts`, `src/components/tools/LunarDateTool.tsx`, `src/styles/shanshui.css`):
  - **Đầy đủ thông tin Lịch Vạn Niên chuẩn Việt Nam** cho mọi ngày (1900–2100):
    - **Mệnh ngày (Ngũ hành Nạp Âm — 60 Lục Thập Hoa Giáp)** (VD: `Thiên Hà Thủy`).
    - **Ngày Hoàng Đạo / Hắc Đạo & 12 Thần Sát** (chấm xanh lá 🟢 Hoàng đạo / chấm xám ⚫ Hắc đạo ngay trên từng ô lịch tháng & giải thích chi tiết sao chủ).
    - **Giờ Hoàng Đạo** (đủ 6 khung giờ tốt trong ngày, VD: `Dần (3h-5h), Mão (5h-7h), Tỵ (9h-11h)...`).
    - **Tuổi xung ngày** (tính chuẩn theo Lục Xung + Ngũ Hành Nạp Âm Tương Khắc), **Tam hợp**, **Lục hợp**, **Hướng xuất hành (Hỷ Thần & Tài Thần)** và **24 Tiết khí** tính theo kinh độ Mặt Trời thiên văn.
  - **Cập nhật đầy đủ bộ ngày lễ Việt Nam mới nhất 2026**:
    - Đủ **12 ngày nghỉ lễ hưởng nguyên lương chính thức**, bao gồm ngày nghỉ lễ mới **24/11 — Ngày Văn hóa Việt Nam** (áp dụng từ 2026 theo NQ 28/2026/QH16).
    - Đủ **30+ ngày lễ kỷ niệm Dương lịch** (Ngày Pháp luật VN `09/11`, Nhà giáo VN `20/11`, Hội Chữ thập đỏ VN `23/11`, QĐND VN `22/12`...) và **15+ ngày lễ truyền thống Âm lịch** (Tết Thường Tân `10/10`, Tết Hạ Nguyên `15/10`, Vía Thần Tài `10/1`, Hàn Thực `3/3`, Vu Lan `15/7`, động tính Đêm Giao Thừa 29/30 Tết...).
  - Bổ sung thanh chọn nhanh **Tháng / Năm**, nút tiến/lùi từng ngày (`<` `>`), ô lịch hiển thị trực tiếp **Can Chi ngày / Tên ngày lễ**, lấp đầy các ngày đầu/cuối tuần từ tháng liền kề và danh sách **Sự kiện trong tháng** bấm là nhảy tới ngày đó ngay (giữ nguyên ngôn ngữ giao diện tối đồng nhất của Super App).

---

## [v2.6.0] — 2026-11-29 — Trọn Bộ 10 Tiện Ích Đa Năng (3 Nhóm Đầy Đủ) & Tỷ Giá Spot Thời Gian Thực Chuẩn Ngày/Giờ
### 🐛 Sửa lỗi (Fixed)
- **Trạm Tiện Ích (`TOOLS`) — Chuẩn hóa ngày giờ & giá trị tỷ giá Currency Pro** (`src/services/currencyEngine.ts`, `src/components/CurrencyConverterTool.tsx`):
  - Chuyển nguồn tỷ giá chính sang kết hợp song song **Coinbase Real-Time Spot FX** (cập nhật theo từng phút, chính xác sát tỷ giá thị trường & Vietcombank trung bình) + **Open ExchangeRate-API** (đủ 166 tiền tệ pháp định), khắc phục hoàn toàn tình trạng nguồn cũ bị chậm 1 ngày (`28/11` thay vì `29/11`) và lệch ~100đ trên `USD/VND`.
  - Hiển thị trực tiếp giờ:phút:giây & ngày thực địa phương (`HH:mm:ss • DD/MM/YYYY`), tự làm mới mỗi 5 phút khi đang mở và ghim điểm cuối biểu đồ vào đúng ngày & tỷ giá thực hôm nay.

### ✨ Thêm mới (Added)
- **Hoàn thiện trọn bộ 9 tiện ích mở rộng (nâng tổng lên 10 công cụ trong 🧰 Trạm Tiện Ích `Alt + 3`)** với thanh điều hướng bên trái phân 3 nhóm khoa học + tích hợp nhảy nhanh trong `Ctrl + K` (`QuickCommandPalette.tsx`):
  - **🔋 Nhóm 1 — Đời sống & Tính toán:**
    1. **📏 Quy Đổi Đơn Vị & Đồng Hồ Thế Giới** (`src/components/tools/UnitClockTool.tsx`): 7 nhóm đơn vị (độ dài, cân nặng/vàng VN, diện tích/sào mẫu VN, nhiệt độ, tốc độ, dung lượng & Mbps/MB/s, thể tích) + đồng hồ sống 10 thành phố thế giới kèm thanh trượt mô phỏng múi giờ theo giờ Việt Nam.
    2. **📅 Lịch Âm–Dương Việt Nam & Đếm Ngược** (`src/services/vietLunarCalendar.ts`, `src/components/tools/LunarDateTool.tsx`): thuật toán thiên văn UTC+7 chuẩn xác (Dương ↔ Âm, tháng nhuận, Can Chi, Con Giáp, lễ Tết), tính khoảng cách/cộng trừ ngày, và danh sách đếm ngược tự lưu (có sẵn mốc Tết Nguyên Đán tiếp theo).
    3. **🧮 Bộ Tính Nhanh Đời Sống** (`src/components/tools/SmartCalcTool.tsx`): Quy đổi lương **Gross ↔ Net Việt Nam** (BHXH/BHYT/BHTN + 7 bậc thuế TNCN + chọn mức giảm trừ 2025/2026), **Chia Bill nhóm** (chia đều hoặc ai ăn gì tính nấy + copy gửi Zalo), **Lãi kép** kèm biểu đồ cột SVG, và **Giảm giá chồng / So sánh Trả góp 0% vs có lãi**.
  - **🧠 Nhóm 2 — Năng suất & Sức khỏe:**
    4. **🎧 Bàn Trộn Âm Thanh Tập Trung 100% Offline** (`src/utils/ambientAudioEngine.ts`, `src/components/tools/AmbientMixerTool.tsx`): tổng hợp Web Audio API 8 kênh độc lập (Mưa, Sấm, Sóng biển, Lửa trại, Gió rừng, Cà phê, Brown Noise, Sóng Alpha 10Hz), 5 Preset 1 chạm, hẹn giờ tự tắt, **phát liên tục xuyên suốt kể cả khi chuyển sang Monk Mode / Huáyǔ Hub / MindVault**.
    5. **😴 Chu Kỳ Giấc Ngủ 90 Phút, Nhịp Thở & Sức Khỏe** (`src/components/tools/SleepBreathHealthTool.tsx`): tính giờ ngủ/dậy tỉnh táo theo chu kỳ 90p, vòng tròn dẫn thở **Box 4-4-4-4 / 4-7-8 / 4-2-6 / Nghỉ mắt 20-20-20** có chuông pha, và tính **BMI (WHO Châu Á) / BMR / TDEE / Lượng nước**.
    6. **📋 Sổ Nháp Tạm, Đếm Chữ & So Sánh Diff** (`src/components/tools/ScratchpadTextTool.tsx`): đa tab nháp tự lưu DB, đếm từ Việt/Anh & chữ Hán, 10 nút dọn định dạng/lọc trùng/sắp xếp/Undo và công cụ so sánh 2 đoạn văn bản LCS Diff từng dòng.
  - **⚡ Nhóm 3 — Công việc, Nội dung & Tiếng Trung:**
    7. **🖼️ Tạo Mã QR / VietQR & Nén/Đổi Đuôi Ảnh Offline** (`src/services/qrCodeEngine.ts`, `src/components/tools/QrImageLabTool.tsx`): bộ mã hóa QR ISO/IEC 18004 + **VietQR chuẩn NAPAS 247 (CRC-16/CCITT-FALSE)** cho 20 ngân hàng VN, Wi-Fi, Link, vCard (tải/copy PNG offline) + nén & đổi đuôi **WebP / JPEG / PNG** + Resize ảnh 100% cục bộ hỗ trợ `Ctrl + V`.
    8. **🇨🇳 Tiện Ích Chữ Hán Nhanh** (`src/services/chineseQuickEngine.ts`, `src/components/tools/ChineseQuickTool.tsx`): chuyển **Giản thể ↔ Phồn thể**, đếm tổng & tần suất chữ Hán, tách câu kèm **đọc phát âm `zh-CN` chỉnh tốc độ**, và sổ lưu từ vựng chưa biết xuất **TSV Anki/Excel**.
    9. **🎲 Vòng Quay Quyết Định** (`src/components/tools/DecisionWheelTool.tsx`): vòng quay SVG giảm tốc mượt có âm thanh gõ mõ, 4 bộ mẫu nhanh, tùy chọn loại mục đã trúng, cộng thêm Tung đồng xu & Bốc số ngẫu nhiên.

---

## [v2.5.0] — 2026-11-29 — Trạm Tiện Ích Đa Năng (Currency Pro Live + Biểu Đồ) & Nâng Cấp Modal Viết MindVault
### ✨ Thêm mới (Added)
- **Mini-App #3 mới: 🧰 Trạm Tiện Ích Đa Năng (`TOOLS`, `Alt + 3`)** thay thế mini-app Tài Chính cũ (`src/views/ToolsAppView.tsx`, `src/components/CurrencyConverterTool.tsx`, `src/components/CurrencyFlags.tsx`, `src/services/currencyEngine.ts`):
  - **Tiện ích #1 — 💱 Chuyển Đổi Tiền Tệ (Currency Pro)** thiết kế theo phong cách dark-mode tối giản:
    - Chế độ **`Convert`**: Danh sách 65+ tiền tệ thế giới + Crypto/Vàng (`USD`, `VND`, `CNY`, `EUR`, `GBP`, `JPY`, `KRW`, `AUD`, `CAD`, `CHF`, `INR`, `BTC`, `XAU`...) kèm quốc kỳ tròn SVG sắc nét hoạt động 100% offline, ô xanh lá sáng cho đồng tiền gốc đang gõ, nhập trực tiếp phép tính (`+`, `-`, `*`, `/`), bàn phím máy tính nhanh gập mở, nút `+` thêm/bớt tiền tệ, sắp xếp thứ tự, copy 1 chạm, định dạng số `1.234,56` ↔ `1,234.56` và chế độ **Song Song Desktop (Convert + Chart)**.
    - Chế độ **`Chart`**: Biểu đồ vùng lịch sử tỷ giá thực cho 7 khung thời gian **`1D` | `1W` | `1M` | `3M` | `6M` | `1Y` | `2Y`**, tự đổi màu đỏ/xanh theo xu hướng kèm `%` biến động, rê chuột xem chính xác tỷ giá từng ngày, thống kê Cao/Thấp/Trung bình, đảo cặp 1 chạm (`⇅`) và **mở khóa miễn phí 100% mọi cặp tiền tệ** (không giới hạn Currency+, không quảng cáo).
    - Đồng bộ tỷ giá live đa nguồn (`jsDelivr Currency API` / `Pages Mirror` / `Open ER-API`) có lưu cache offline vào `data/len-nui-db.json` & `localStorage`; thanh điều hướng Super App hiển thị tỷ giá nhanh `1$ ≈ ...k₫`.

### 🔧 Cải tiến (Changed)
- **MindVault (`NOTES`, `Alt + 4`) — Mở rộng toàn bộ Hộp Thoại Viết** (`src/components/NotesModals.tsx`, `src/styles/shanshui.css`):
  - Vá triệt để lỗi `.zen-modal-card` kẹp `max-width: 780px` và lỗi các ô nhập liệu / khung Markdown `.zen-input` bị thu hẹp thành dải nhỏ.
  - Nâng cấp 3 hộp thoại viết **Nhật Ký**, **Kho Tư Duy** và **Mẹo/Bí Kíp** lên không gian ngang rộng rãi (`1320px`) theo bố cục **2 cột desktop** thân thiện (cột trái rộng viết nội dung + Markdown song song kèm đếm từ/ký tự; cột phải gọn cho ngày, tâm trạng, năng lượng, thẻ `#tags` và ảnh đính kèm), đồng thời nới rộng hộp thoại **Flashcard** (`920px`) và **Nhập Trích Dẫn Sách** (`880px`).
- Cập nhật `QuickCommandPalette.tsx` (`Ctrl + K`), `App.tsx`, `desktopBridge.ts`, `defaultData.ts` và thu gọn phạm vi bảo vệ `Stream Shield` về riêng **Két Mật Khẩu (`VAULT`)**.

### 🗑️ Gỡ bỏ (Removed)
- Gỡ bỏ mini-app **Sổ Tài Chính Cá Nhân (`FINANCE`)** theo yêu cầu (`src/views/FinanceAppView.tsx`, `src/components/FinanceModals.tsx`, `src/components/FinanceCharts.tsx`, `src/services/financeEngine.ts`, `docs/specs/03-finance-pro.md`); trường `financeHub` cũ vẫn được giữ thụ động trong schema JSON để tương thích ngược an toàn với tệp dữ liệu cũ.

---

## [v2.4.0] — 2026-11-29 — Nhập Trọn Bộ Enpass JSON, Bộ Lọc Thư Mục & Hiển Thị Trường Tùy Chỉnh (Két Mật Khẩu)
### ✨ Thêm mới (Added)
- **Két Mật Khẩu (`VAULT`) — Trình nhập Enpass JSON (`parseEnpassJson`)** trong `src/services/vaultCrypto.ts`, `src/components/VaultModals.tsx` và `src/views/PasswordVaultView.tsx`:
  - Hỗ trợ nhập 1 chạm file JSON xuất từ **Enpass** (cả ngay tại màn hình Khởi tạo Két lần đầu lẫn trong hộp thoại **Xuất / Nhập .lnvault** khi đã mở khóa).
  - Tự động giải mã & giữ nguyên toàn bộ **thư mục Enpass** (kể cả cây thư mục cha–con) thành nhãn `#tag`, giữ đủ nhiều URL (để Extension tự điền Chrome/Edge), mã 2FA TOTP, lịch sử ngày cập nhật mật khẩu và bảo toàn 100% các **trường phụ** (email phụ, SĐT, PIN, trường nhạy cảm) trong `customFields`.
  - Chống trùng lặp khi nhập lại nhờ ID định danh theo `uuid` gốc của Enpass.
- **Thanh lọc theo Thư mục / Nhãn (`vlt-folder-bar`)** & **hiển thị trực tiếp các trường tùy chỉnh (`customFields`)** có nút Copy 1 chạm ngay trên từng thẻ tài khoản trong Két Mật Khẩu.

---

## [v2.3.1] — 2026-11-29 — Vá Lỗi Stream Shield Trên Discord/OBS & Tự Nâng Cấp Máy Chủ Nền
### 🐛 Sửa lỗi (Fixed)
- **Tài Chính (`FINANCE`) & Két Mật Khẩu (`VAULT`) — Stream Shield** (`scripts/desktop-server.mjs`, `src/App.tsx`):
  - Vá lỗi máy chủ nền phiên bản cũ vẫn giữ cổng `5173` khiến khi bấm chạy lại `Chay-App-Len-Nui.bat` app vẫn mở lại cửa sổ Chrome cũ chưa lên Electron Native (và trả về 404 ở `/api/daemon/stream-shield-status`). Nay `desktop-server.mjs` gắn `DAEMON_API_VERSION = '2.3.1'` và **tự động tắt máy chủ cũ + khởi chạy lại máy chủ mới + mở cửa sổ Electron Native** mỗi khi phát hiện phiên bản nền cũ hơn.
  - Vá lỗi lệnh dò app Live Stream cũ lọc `MainWindowTitle -ne ""` làm bỏ sót `Discord` và `obs64` khi đang chạy nền / thu gọn khay. Nay quét toàn bộ danh sách tiến trình để luôn bắt trúng Discord/OBS/Zoom/Teams.

### 🔧 Cải tiến (Changed)
- Chuyển chế độ mặc định của **Stream Shield** trên cửa sổ **Electron Native** sang **Luôn bật 24/7 (`ALWAYS`)** cho Tài Chính & Két Mật Khẩu (mắt người dùng thấy rõ bình thường, mọi app live stream/quay màn hình thứ 3 đều bị ẩn/đen thui tự động; chụp ảnh chủ động qua `Ctrl + Shift + S` hoặc nút `📸 Chụp ảnh`).
- Thêm thanh cảnh báo rõ ràng nếu người dùng đang mở Tài Chính / Két Mật Khẩu trên cửa sổ trình duyệt Chrome cũ thay vì Electron Native.

---

## [v2.3.0] — 2026-11-29 — Lá Chắn Live Stream (Stream Shield) & Hệ Thống Đặc Tả Tự Động
### ✨ Thêm mới (Added)
- **Lá Chắn Chống Lộ Live Stream (`Stream Shield`)** bảo vệ riêng 2 mini-app nhạy cảm **💰 Tài Chính (`FINANCE`)** và **🔐 Két Mật Khẩu (`VAULT`)**:
  - Tích hợp Windows Kernel `WDA_EXCLUDEFROMCAPTURE` (`mainWindow.setContentProtection`) trong `electron/main.cjs` & `electron/preload.cjs`: mắt người dùng nhìn thấy rõ 100%, nhưng OBS Studio, Discord Screen Share, Google Meet, Zoom, Microsoft Teams, Bandicam... thấy **màu đen thui hoàn toàn**.
  - **Chụp màn hình chủ động xuyên khiên (`Ctrl + Shift + S` / nút `📸 Chụp ảnh`)**: dùng `webContents.capturePage()` copy ảnh rõ nét thẳng vào Clipboard & lưu PNG vào `data/screenshots/` mà không hạ lớp chống quay màn hình dù chỉ 1ms.
  - **Bộ tự động phát hiện app Live Stream / Họp nhóm** (`/api/daemon/stream-shield-status` trong `scripts/desktop-server.mjs`): 3 chế độ **Tự động (AUTO)** / **Luôn bật 24/7 (ALWAYS)** / **Tắt (OFF)**. Khi không có app stream nào chạy ở chế độ Tự động, phím `Win + Shift + S` của Windows chụp Tài Chính & Két Mật Khẩu bình thường.
  - **Màn che đen dự phòng (Browser Fallback Blackout Curtain)** nếu người dùng mở app trên trình duyệt web thường chưa qua Electron.
- **Hệ thống Đặc Tả Hệ Thống & Quy Tắc AI Tự Cập Nhật**:
  - Tạo `docs/SPEC_INDEX.md`, `docs/CHANGELOG.md`, và 5 file đặc tả riêng `docs/specs/01-monk-mode.md` → `05-password-vault.md`.
  - Tạo luật dự án thường trực `AGENTS.md` để mọi phiên làm việc AI sau này tự động cập nhật đặc tả, phiên bản và changelog sau mỗi lần chỉnh sửa mã nguồn.

### 🔧 Cải tiến (Changed)
- `scripts/desktop-server.mjs`: `focusOrLaunchDesktopWindow` ưu tiên mở cửa sổ **Electron Native** (khi có `node_modules/electron/dist/electron.exe`) thay vì Edge/Chrome `--app` để kích hoạt đầy đủ Stream Shield cấp hệ điều hành (vẫn giữ tự động dự phòng sang Chrome/Edge).
- `src/services/desktopBridge.ts`: khi chạy Electron kết nối `http://127.0.0.1:*`, đồng bộ DB thống nhất qua HTTP `/api/db` để hưởng trọn cơ chế xoay vòng backup, chống ghi đè rỗng và tách ảnh nền.
- `package.json`: nâng phiên bản từ `1.2.0` lên `2.3.0`.

---

## [v2.2.0] — 2026-11-29 — Mini-App #5: 🔐 Két Mật Khẩu Zero-Knowledge & Extension Tự Điền Trình Duyệt
### ✨ Thêm mới (Added)
- **Mini-App #5 (`VAULT`, `Alt + 5`)**: Két Quản Lý Mật Khẩu Zero-Knowledge (`src/services/vaultCrypto.ts`, `src/components/VaultModals.tsx`, `src/views/PasswordVaultView.tsx`):
  - Mã hóa đầu cuối `AES-256-GCM` + dẫn xuất khóa `PBKDF2-HMAC-SHA256` (600.000 vòng chuẩn OWASP), muối ngẫu nhiên 256-bit, IV 96-bit mới mỗi lần lưu, khóa `CryptoKey` không xuất được và chỉ nằm trên RAM.
  - Tùy chọn **Chìa Khóa Vật Lý 2FA (`.lnkey`)** kiểu KeePassXC.
  - Quản lý 4 loại mục mật: Đăng nhập Web/App, Thẻ Ngân hàng/Visa, API Key/SSH/License, Ghi chú mật.
  - **Trình xác thực 2FA TOTP sống** chuẩn RFC 6238 (mã 6 số tự xoay 30 giây).
  - **Lò rèn mật khẩu chuẩn mật mã** (`crypto.getRandomValues` không lệch xác suất + chế độ Passphrase dễ nhớ + ước tính thời gian phá khóa).
  - **Kiểm toán Bảo mật (0–100 điểm)**: phát hiện mật khẩu yếu, dùng trùng, quá cũ (>180 ngày), thiếu 2FA.
  - **Tự khóa két khi rảnh**, khóa trễ chống dò mật khẩu tăng dần, **tự xóa trắng Clipboard** đếm ngược.
  - **Xuất / Nhập file mã hóa `.lnvault`** mang sang máy mới & **nhập CSV từ Chrome / Edge / Brave / Bitwarden**.
- **2 cơ chế tự điền trình duyệt & app Windows**:
  - **Extension trình duyệt Manifest V3** (`extensions/len-nui-autofill/`): tự nhận diện ô đăng nhập Chrome/Edge/Brave, điền chuẩn SPA/React + copy mã 2FA, phím tắt `Alt + Shift + L`.
  - **Cầu nối bảo mật Vault Bridge** (`/api/vault-bridge/*` trong `scripts/desktop-server.mjs`): cô lập Origin, kiểm tra token 256-bit bằng `timingSafeEqual`, chỉ giữ RAM và tự xóa trắng khi khóa két.
  - **Auto-Type kiểu KeePassXC**: truyền ký tự qua `stdin` tới PowerShell (không lộ command-line, không qua Clipboard).

---

## [v2.1.0] — 2026-11-29 — Mini-App #4: 🧠 MindVault (Nhật Ký, Tư Duy & Bí Kíp Sống) & Tái Cấu Trúc Monk
### ✨ Thêm mới (Added)
- **Mini-App #4 (`NOTES`, `Alt + 4`)**: `src/services/notesEngine.ts`, `src/components/MarkdownRenderer.tsx`, `src/components/NotesModals.tsx`, `src/views/NotesAppView.tsx`:
  - **Thanh Ghi Nhanh 3 Giây** (`Ctrl + Enter`), **Thẻ Ôn Lại Ngẫu Nhiên (Serendipity)**, **Bản đồ nhiệt 12 tuần** và **Chuỗi viết Nhật Ký**.
  - **Nhật Ký Đời Sống**: lịch tháng chấm màu tâm trạng, 5 tâm trạng + năng lượng 1–5, 4 mẫu viết 1 chạm, câu hỏi gợi mở, tự hiển thị bối cảnh ngày hôm đó từ Monk, tính năng Ngày này trước đây, nút **Ẩn Nhật Ký** làm mờ riêng tư, đính kèm nhiều ảnh.
  - **Kho Tư Duy & Ngộ Ra**: 4 nguồn (Tự ngộ ra, Từ sách, Nghe người khác, Podcast/Video), 6 lĩnh vực, 3 cấp độ thấm nhuần, **chế độ Lật Thẻ Flashcard toàn màn hình**, và **kéo 1 chạm trích dẫn từ Thư Phòng Sách Monk**.
  - **Kho Mẹo, Bí Kíp & Ý Tưởng**: tích hợp trực tiếp dữ liệu `db.optimizationNotes`, bổ sung độ đỉnh 1–5⭐, trạng thái kiểm chứng, `#tags`, giữ nguyên đồng bộ ghim vào Pomodoro Monk.
  - **Trình soạn thảo Markdown song song** kèm checkbox bấm trực tiếp ngoài giao diện đọc, liên kết ghi chú cùng `#tag` (Backlinks), xuất toàn bộ `.md` & backup JSON.
- `scripts/desktop-server.mjs`: tách & bảo vệ ảnh đính kèm của Nhật Ký & Tư Duy khỏi tiến trình dọn ảnh rác.

### 🗑️ Gỡ bỏ / Chuyển chỗ (Removed / Moved)
- **Lên Núi (Monk Mode)**: Gỡ bỏ tab **8. Bí Kíp & Ý Tưởng** khỏi thanh điều hướng Monk (chuyển toàn bộ sang Mini-App #4 MindVault không mất dữ liệu); Monk gọn còn **10 tab cân đối 2 hàng 5×2** (`8. Luật Núi`, `9. Tàng Kinh Các`, `10. Cài Đặt & Nền`, đồng bộ lại `Ctrl + 8 / 9 / 0`).

---

## [v2.0.0] — 2026-11-29 — Chuyển Đổi Thành Super App All-in-One (Monk + Huáyǔ Hub + Tài Chính Pro)
### ✨ Thêm mới (Added)
- **Khung Super App OS Dock** (`Alt + 1 / 2 / 3`) trong `src/App.tsx`, giữ nguyên đồng hồ Pomodoro chạy xuyên app.
- **Mini-App #2 (`CHINESE`, `Alt + 2`) — Huáyǔ Hub**: Tích hợp trọn vẹn 35 tài nguyên học tiếng Trung tinh tuyển, 8 nhóm kỹ năng, lọc cấp độ HSK, tìm kiếm `/`, Yêu thích ⭐, thêm/xóa link cá nhân, Bảng Pinyin & 4 thanh điệu, Lộ trình 3 giai đoạn + 70-20-10, Sáng/Tối, Backup JSON tương thích bản cũ và nút `⏱️ Học Pomo` liên kết Monk.
- **Mini-App #3 (`FINANCE`, `Alt + 3`) — Sổ Tài Chính Cá Nhân Pro**: 7 phân mục (Tổng quan Tài sản ròng, Sổ giao dịch Thu/Chi/Chuyển ví + ảnh hóa đơn + xuất Excel CSV, Ví & Thẻ tín dụng + Đối soát số dư, Ngân sách tháng & Quy tắc 50/30/20 + mức chi an toàn/ngày, Mục tiêu tiết kiệm, Hóa đơn định kỳ & Sổ nợ 2 chiều, Báo cáo & Điểm Sức Khỏe Tài Chính 0–100 + Chế độ Ẩn tiền).
- `scripts/desktop-server.mjs`: bảo vệ ảnh hóa đơn tài chính khi dọn ảnh rác và sao lưu Portable.

### 🐛 Sửa lỗi (Fixed)
- Vá lỗi kẹp ngày năm nhuận (`2024-02-29` → `2025-02-28`) trong `advanceRecurringDate` của `financeEngine.ts`.

---

## [v1.2.0] — 2026-11-28 — Cải Tiến Toàn Diện Lên Núi (Monk Mode), Hiệu Năng & Trải Nghiệm
### ✨ Thêm mới & Cải tiến (Added & Changed)
- **Đồng hồ Pomodoro trôi nổi ngoài Desktop Windows** (`scripts/tray-helper.ps1`): thiết kế gọn đẹp ở góc màn hình, đủ thông tin và thao tác nhanh; hỗ trợ click vào góc dưới trong app để quay thẳng về phiên Pomodoro đang chạy.
- **Hiển thị chuỗi Streak dài nhất lịch sử (`longestStreak`)** trên thanh tiêu đề & Luật Núi.
- **Cơ chế gộp vi phạm theo ngày**: mọi lỗi mắc trong cùng 1 ngày được gộp thành **1 lần vi phạm duy nhất** kèm ngăn kéo log chi tiết từng lỗi đã mắc (`ViolationLedgerList`).
- **Phóng to / Xoay ảnh minh chứng (`ZoomableImageStage`)** trong Lightbox xem lại ảnh.
- **Cải tiến giao diện toàn app**: mở rộng vùng nội dung gần full-width, phân tách trực quan 3 tầng Header / Title / Content và tối ưu hiệu năng giảm giật lag.

### 🐛 Sửa lỗi (Fixed)
- Vá lỗi hộp thoại nhắc chưa chạy Pomodoro (`PomoIdleReminderModal`) tự bật lại vô hạn sau khi tắt lúc vừa F5 và bấm bắt đầu Pomodoro.
- Vá lỗi font tiếng Việt UTF-8 BOM cho script PowerShell `tray-helper.ps1`.
