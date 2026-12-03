# 📜 NHẬT KÝ PHIÊN BẢN (CHANGELOG) — LÊN NÚI SUPER APP

> Mọi thay đổi về tính năng, sửa lỗi, tái cấu trúc hoặc thay đổi dữ liệu của bất kỳ mini-app nào đều được ghi nhận đầy đủ tại đây theo chuẩn Semantic Versioning (`MAJOR.MINOR.PATCH`).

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
