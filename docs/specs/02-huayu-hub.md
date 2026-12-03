# 🏮 ĐẶC TẢ MINI-APP #2: HUÁYǓ HUB (华语枢纽) — HỌC TIẾNG TRUNG ALL-IN-ONE

> **Mã Mini-App:** `CHINESE` | **Phím tắt:** `Alt + 2` | **Phiên bản:** `v2.10.0`  
> **Cập nhật lần cuối:** `2026-12-03`  
> **Dữ liệu chính (`MonkDatabaseSchema`):** `huayuHub` (`favorites`, `customResources`, `themeMode`, `customSongs`, `learnedSongIds`, `methodStatuses`)  
> **File nguồn chính:** `src/views/HuayuHubView.tsx`, `src/components/HuayuSongStudio.tsx`, `src/data/huayuHubData.ts`, `src/data/huayuBrainMethodsData.ts`

---

## 1. Mục Đích & Vai Trò
Cổng học tiếng Trung tập trung và thân thiện với não bộ, kết hợp **3 không gian học liền mạch**: **🌐 Kho 51+ Tài Nguyên Tinh Tuyển**, **🎤 Phòng Hát & Học Qua Lời Bài Hát (Lyrics Studio)** và **📚 Tổng Hợp 16 Phương Pháp Học Ngoại Ngữ Hiệu Quả Nhất Đã Được Nghiên Cứu** — đồng bộ lưu vĩnh viễn và khởi chạy phiên học Pomodoro ngay lập tức.

---

## 2. Danh Sách Tính Năng Chi Tiết
1. **Kho 51 Tài Nguyên Tinh Tuyển Sẵn Có (`HUAYU_INITIAL_RESOURCES`)**:
   - Đủ 35 nguồn học chuẩn cốt lõi (Pleco, Hanzii Dict, MDBG, HanziCraft, Du Chinese, Dong Chinese, TeaTime Chinese, Mandarin Corner, Migii HSK, AllSet Learning Grammar Wiki...) **cộng thêm 16 nền tảng học qua nhạc, phim & phương pháp độc lạ thân thiện não bộ** (Chintonic Chinese Karaoke, LyricLantern, Langbeats, ChineseSong.net, Language Reactor, Language Player, Yabla Chinese, YouTube Nhạc Hoa Pinyin+Vietsub, Chineasy, Mandarin Blueprint, Ninchanese RPG, Games to Learn Chinese, Lazy Chinese, M Mandarin Manhua, Zhongwen Popup Dictionary, Migaku).
2. **Phân Loại & Lọc Siêu Tốc**:
   - **11 Danh mục**: Tất Cả, **🎵 Học Qua Nhạc & Phim**, **🧠 Độc Lạ & Thân Thiện Não Bộ**, Luyện Nghe & Podcast, Luyện Nói & Phát Âm, Đọc Hiểu & Bài Khóa, Từ Vựng & Hán Tự, Ngữ Pháp Chuyên Sâu, Luyện Đề (HSK/TOCFL), Từ Điển & Tra Cứu, Kênh Youtube & Video.
   - **Lọc theo Cấp độ**: Mọi cấp độ / Sơ cấp (HSK 1–2) / Trung cấp (HSK 3–4) / Cao cấp (HSK 5–6+).
   - **Tìm kiếm nhanh** bằng phím tắt `/` (khớp tên, mô tả, mẹo, tags) & lọc **Chỉ xem Yêu thích ⭐**.
3. **🎤 Phòng Hát & Học Qua Lời Bài Hát (`HuayuSongStudio.tsx`)**:
   - **6 bài hát Hoa ngữ kinh điển & viral** phân cấp HSK 1→4 (*月亮代表我的心*, *甜蜜蜜*, *老鼠爱大米*, *童话*, *小幸运*, *起风了*) kèm Chữ Hán + Pinyin + Nghĩa Việt + Từ vựng nổi bật + link MV YouTube.
   - **Tô màu 4 thanh điệu Pinyin** (Đỏ / Cam / Xanh lá / Xanh dương) thích ứng cả giao diện Tối & Sáng.
   - **3 chế độ thử thách trí nhớ**: *Đầy đủ*, *Ẩn Pinyin* (bấm hé xem từng câu) và *Đục lỗ đoán chữ (Cloze Quiz)*.
   - **Đọc giọng chuẩn `zh-CN` 3 tốc độ** (`0.6x / 0.85x / 1.0x`), đọc nối tiếp cả bài sáng dòng karaoke, **lặp 1 câu liên tục (Loop Shadowing)**, đánh dấu *Đã thuộc* (`learnedSongIds`) và **tự thêm bài hát cá nhân** (`customSongs`).
4. **📚 Tổng Hợp 16 Phương Pháp Học Ngoại Ngữ Hiệu Quả Nhất Đã Được Nghiên Cứu (`HUAYU_BRAIN_METHODS`)**:
   - Chia theo **5 trụ cột khoa học** (*Trí Nhớ & Nhận Thức*, *Hấp Thụ Tự Nhiên Input*, *Nói & Phản Xạ Output*, *Hệ Thống & Chữ Hán*, *Giấc Ngủ & Thói Quen*), kèm **trích dẫn tác giả/nghiên cứu gốc**, **kết quả thực nghiệm**, **cơ chế não bộ**, **quy trình áp dụng từng bước**, **3 Combo ghép phương pháp thực chiến**, thanh tìm kiếm/lọc và **nút theo dõi trạng thái cá nhân** (`Chưa thử` → `Đang thử` → `Hợp với tôi` lưu vào `methodStatuses`).
5. **Cá Nhân Hóa & Công Cụ Tích Hợp**:
   - Đánh dấu **Yêu thích ⭐**, **Tự thêm / xóa Link cá nhân**, **Chuyển giao diện Tối / Sáng**, **Danh ngôn tiếng Trung mỗi ngày**.
   - **Modal Bảng Pinyin & 4 Thanh Điệu**, **Modal Lộ Trình 3 Giai Đoạn & 70–20–10**, và **Sao lưu / Nhập JSON** (đồng bộ cả `customResources`, `favorites`, `customSongs`, `learnedSongIds` và tương thích ngược 100% với bản cũ).

---

## 3. Tích Hợp Liên App
- **Nút `⏱️ Học Pomo` trên từng thẻ tài nguyên & từng bài hát trong Lyrics Studio**: Bấm 1 chạm để tự động tạo/mở phiên Pomodoro học tiếng Trung trong **Lên Núi (`MONK`)** và cộng thẳng phút học vào **Quỹ Thời Gian**.

---

## 4. Lịch Sử Phiên Bản Mini-App
- **`v2.10.0` (2026-12-03)**: Chuyển đổi & mở rộng mục phương pháp học thành **📚 Tổng Hợp 16 Phương Pháp Học Ngoại Ngữ Hiệu Quả Nhất Đã Được Nghiên Cứu & Thực Nghiệm** (5 trụ cột khoa học, trích dẫn nghiên cứu & tác giả gốc, kết quả thực nghiệm, 3 Combo thực chiến, lọc/tìm kiếm và theo dõi trạng thái cá nhân `methodStatuses`).
- **`v2.9.0` (2026-12-03)**: Mở rộng Huáyǔ Hub thành **3 không gian học**: bổ sung 2 chuyên mục mới (*🎵 Học Qua Nhạc & Phim*, *🧠 Độc Lạ & Thân Thiện Não Bộ*) với 16 nền tảng tuyển chọn (nâng tổng lên 51 tài nguyên), tích hợp **🎤 Phòng Hát & Học Qua Lời Bài Hát (`HuayuSongStudio.tsx`)** có tô màu thanh điệu, đục lỗ đoán chữ, lặp câu `zh-CN` & tự thêm bài hát, cùng **🧠 Cẩm Nang 8 Phương Pháp Học Thân Thiện Não Bộ**.
- **`v2.0.0` (2026-11-29)**: Chuyển đổi hoàn chỉnh từ ứng dụng tĩnh `all in one chinese` thành Mini-App #2 (`Alt+2`) trong Super App, loại bỏ phụ thuộc CDN ngoài, lưu đồng bộ trong `len-nui-db.json`, tương thích JSON backup cũ và thêm nút `⏱️ Học Pomo`.
