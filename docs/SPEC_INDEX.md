# 🏔️ ĐẶC TẢ HỆ THỐNG TỔNG QUAN — LÊN NÚI PERSONAL SUPER APP

> **Phiên bản hiện tại:** `v2.27.0`  
> **Cập nhật lần cuối:** `2026-12-14`  
> **Nền tảng:** Windows Desktop App (Electron Native + Node.js Background Daemon `127.0.0.1:5173` + React 18 + TypeScript + Vite)  
> **Nhật ký phiên bản chi tiết:** Xem [`docs/CHANGELOG.md`](./CHANGELOG.md)

---

## 1. Tầm Nhìn & Kiến Trúc Super App

**Lên Núi Super App** là hệ điều hành cá nhân All-in-One chạy hoàn toàn offline trên máy tính Windows của bạn, hợp nhất **9 mini-app chuyên biệt** vào một khung giao diện duy nhất, chia sẻ cùng một bộ lưu trữ dữ liệu tự sao lưu và các tính năng liên ứng dụng thông minh:

| # | Mã App (`SuperAppId`) | Tên Mini-App | Phím tắt | File Đặc Tả Chi Tiết | Phiên bản Mini-App |
|---|---|---|---|---|---|
| 1 | `MONK` | ⛰️ **Lên Núi (Monk Mode)** — Quỹ Thời Gian Thực, Tranh Thủ Ngoài Quỹ ⚡, Sửa Giờ Ngủ Đồng Bộ AI 🌙, Luật ≥50%, Pomodoro Con Việc Vặt & Tự Vấn | `Alt + 1` | [`01-monk-mode.md`](./specs/01-monk-mode.md) | `v2.19.1` |
| 2 | `CHINESE` | 🏮 **Huáyǔ Hub (华语枢纽)** — 51+ Tài Nguyên, Phòng Hát & Học Lyrics Studio & 16 Phương Pháp Khoa Học | `Alt + 2` | [`02-huayu-hub.md`](./specs/02-huayu-hub.md) | `v2.10.0` |
| 3 | `TOOLS` | 🧰 **Trạm Tiện Ích Đa Năng** — 12 Tiện Ích All-in-One (Tiền Tệ, Máy Tính VIP, Lịch Vạn Niên, Tính Lương Công Ty, Tarot 78 Lá...) | `Alt + 3` | [`03-utility-tools.md`](./specs/03-utility-tools.md) | `v2.13.0` |
| 4 | `NOTES` | 🧠 **MindVault** — Nhật Ký, Kho Tư Duy & Bí Kíp Sống | `Alt + 4` | [`04-mindvault-notes.md`](./specs/04-mindvault-notes.md) | `v2.7.2` |
| 5 | `VAULT` | 🔐 **Két Mật Khẩu** — Zero-Knowledge Password Vault | `Alt + 5` | [`05-password-vault.md`](./specs/05-password-vault.md) | `v2.4.0` |
| 6 | `FITNESS` | 💪 **Body Forge 3D — Giải Phẫu Người Thật 11 Nhóm Cơ** — Mô Hình Z-Anatomy 126 Khối Cơ Thật 3D Xoay 360°, Hoạt Họa SkinnedMesh 44+ Bài Tập, Insight Giải Phẫu & Kiểm Toán Cân Bằng | `Alt + 6` | [`06-fitness-hub.md`](./specs/06-fitness-hub.md) | `v2.19.0` |
| 7 | `BRAIN` | 🧠 **MindSharp — Luyện Não Khoa Học** — 7 Bài Tập (Phá Án Conan 🕵️, Tính Nhẩm, Dual N-Back, Stroop, Đổi Ngữ Cảnh, Logic, Trí Nhớ), **3 Cấp Tốc Độ Dễ / Vừa / Khó 🎚️**, **Hướng Dẫn Trực Quan Spotlight 🎓**, Mạch 3 Phút & Radar 5 Trụ Cột | `Alt + 7` | [`07-brain-gym.md`](./specs/07-brain-gym.md) | `v2.24.0` |
| 8 | `CAPTURE` | ⚡ **SparkStream — Hộp Bắt Sóng & Ghi Nhớ Thông Minh** — Thay Thế Tự Nhắn Zalo: Ô Lưu 2 Giây (Tiêu Đề + `Ctrl+V` Ảnh & Tự Bắt Link FB/YouTube), Lưới Thẻ Gallery Siêu Gọn + Modal Chi Tiết, Ghi Chú Nối Tiếp, Góc Nhớ Lại Ôn Ngấm & Đẩy 1 Chạm Sang MindVault | `Alt + 8` | [`08-spark-capture.md`](./specs/08-spark-capture.md) | `v2.27.0` |
| 9 | `TRANSLATE` | 🌐 **Dịch Nhanh (Google Dịch 5 Ngôn Ngữ)** — Trung 🇨🇳 • Anh 🇬🇧 • Việt 🇻🇳 • Nhật 🇯🇵 • Hàn 🇰🇷 (+ Tự nhận diện), Pinyin/Romaji, Từ Điển Đa Nghĩa, Nghe Chuẩn/Chậm `0.72×`, Lịch Sử & Sổ Từ | `Alt + 9` | [`09-quick-translate.md`](./specs/09-quick-translate.md) | `v2.26.0` |

---

## 2. Kiến Trúc Kỹ Thuật & Dữ Liệu Dùng Chung

### 2.1. Lớp Chạy Nền & Cửa Sổ Desktop
- **Background Server (`scripts/desktop-server.mjs`)**: Máy chủ HTTP nội bộ gắn cứng `127.0.0.1:5173`, chạy nền 24/7 cùng biểu tượng khay hệ thống (`scripts/tray-helper.ps1`), chịu trách nhiệm:
  - Lưu trữ nguyên tử (`atomic write`) cơ sở dữ liệu `data/len-nui-db.json` kèm chấm điểm chống ghi đè rỗng (`getDbRichnessScore`) và xoay vòng 7 bản sao lưu tự động tại `data/backups/`.
  - Tách ảnh base64 ra thư mục `data/proofs/` và bảo vệ mọi ảnh đang tham chiếu (Proof-of-Work, Nhật ký Tự vấn, Ảnh hóa đơn Tài chính, Ảnh Nhật ký/Tư duy/Bí kíp MindVault, Trích dẫn Sách, Ảnh Hộp Bắt Sóng `spark-*`).
  - API xem trước liên kết an toàn `POST /api/utils/link-preview` (chống SSRF nội bộ, lấy `og:title`/`og:description`/`og:image`) phục vụ Hộp Bắt Sóng, cùng `POST /api/utils/translate` & `GET /api/utils/tts` phục vụ Dịch Nhanh 5 Ngôn Ngữ.
  - Xét duyệt Luật Núi tự động 24/7 (`scripts/lawEngine.mjs`), hiển thị đồng hồ Pomodoro trôi nổi trên desktop Windows và thông báo nhắc Pomodoro.
  - Cầu nối bảo mật **Vault Bridge** (`/api/vault-bridge/*`) chỉ giữ phiên trong RAM, xác thực Origin + token 256-bit, cùng tính năng **Auto-Type** qua stdin.
  - Bộ phát hiện ứng dụng Live Stream / Họp nhóm / Quay màn hình (`/api/daemon/stream-shield-status`).
- **Electron Native Window (`electron/main.cjs`, `electron/preload.cjs`)**: Cửa sổ desktop gốc kết nối trực tiếp tới `desktop-server.mjs`, mở khóa các quyền cấp nhân Windows:
  - **Lá Chắn Chống Lộ Live Stream (`setContentProtection` / `WDA_EXCLUDEFROMCAPTURE`)** khiến OBS, Discord, Google Meet, Zoom, Teams... thấy **đen thui** khi mở Két Mật Khẩu, trong khi mắt người dùng vẫn nhìn rõ 100%.
  - **Chụp Màn Hình Chủ Động Xuyên Khiên (`captureSafeScreenshot` / `Ctrl + Shift + S`)**: Chụp thẳng từ bộ dựng hình nội bộ Chromium vào Clipboard & `data/screenshots/` mà không hạ lớp chống quay màn hình dù chỉ 1 mili-giây.
  - **Làm Mới Tức Thì Không Cần Tắt App (`F5` / `Ctrl + R` + Live Update Beacon)**: Gắn cứng bộ nghe `before-input-event` xóa cache Chromium + `reloadIgnoringCache()`, xả sạch DB đang chờ trước khi reload, đồng thời tự theo dõi `/api/app-build-info` để bật đèn báo **`✨ Bản mới vX.Y.Z • F5`** ngay khi có bản build mới.

### 2.2. Cấu Trúc Lưu Trữ (`MonkDatabaseSchema` trong `src/types/models.ts`)
Toàn bộ 9 mini-app nằm trong 1 file JSON chuẩn duy nhất `data/len-nui-db.json`:
- `session`, `peakGoals`, `ritualGroups`, `dailyStrikes`, `reflectionJournals`, `sacredScrolls`, `violations`, `climbingSchedulePlan`, `focusSessionLogs`, `books`, `bookReadingLogs` → **Lên Núi (Monk)**
- `optimizationNotes` → **Dùng chung sống** giữa **MindVault (Mẹo, Bí Kíp & Ý Tưởng)** và **Monk Pomodoro / Lịch AI**
- `huayuHub` → **Huáyǔ Hub (Tiếng Trung)**
- `toolsHub` → **Trạm Tiện Ích Đa Năng** (Danh sách tiền tệ theo dõi, cặp biểu đồ, tỷ giá lưu cache offline...)
- `notesHub` → **MindVault (Nhật Ký & Kho Tư Duy)**
- `passwordVault` → **Két Mật Khẩu** (CHỈ lưu vỏ mã hóa `AES-256-GCM`, tuyệt đối không lưu chữ rõ)
- `fitnessHub` → **Body Forge — Thể Hình 11 Nhóm Cơ** (Lịch sử buổi tập, hiệp đang tập dở, mục tiêu hiệp tuần, Checklist 11 nhóm cơ, bài tập tùy biến, lịch chia buổi & chỉ số cơ thể)
- `brainHub` → **MindSharp — Luyện Não Khoa Học** (Cấp độ thích nghi 7 bài tập, lịch sử phiên & tốc độ phản xạ ms / Switch Cost, chuỗi Khởi Động Não 3 Phút, cài đặt âm thanh & đồng bộ Quỹ)
- `captureHub` → **SparkStream — Hộp Bắt Sóng** (Danh sách ghi chú nhanh thay Zalo kèm ảnh `spark-*`, link preview, ghi chú nối tiếp `followUps`, trạng thái ôn ngấm, chế độ xem `CARDS`/`ZALO_FEED` & chuỗi ngày ôn Góc Nhớ Lại)
- `translateHub` → **Dịch Nhanh 5 Ngôn Ngữ** (Cặp ngôn ngữ đang chọn, tối đa 80 lịch sử dịch gần đây & tối đa 500 từ/câu lưu sao trong Sổ Từ)

### 2.3. Tính Năng Xuyên Ứng Dụng (Cross-App Synergy)
1. **Pomodoro Xuyên App**: Đồng hồ Pomodoro chạy liên tục trên góc màn hình & desktop widget khi bạn chuyển qua lại giữa cả 9 mini-app; bấm **"Mở phiên Pomodoro"** lập tức quay về phòng Tập Trung.
2. **Huáyǔ Hub, Body Forge & MindSharp → Monk Pomodoro / Quỹ Thời Gian**: Bấm `⏱️ Học Pomo` / `⏱️ Tập Pomo` / `⏱️ Bật Pomo 15p` hoặc chốt hoàn thành phiên tập Thể Hình / Luyện Não để tự động khớp Đỉnh Núi & đồng bộ thời gian vào **Quỹ Thời Gian Lên Núi**.
3. **Dịch Nhanh (`Alt + 9`) → Hộp Bắt Sóng (`Alt + 8`) → MindVault (`Alt + 4`)**: Dịch câu/từ hay rồi bấm 1 chạm **`⚡ Lưu Hộp Bắt Sóng`** để lưu kèm phiên âm vào Hộp Bắt Sóng; từ Hộp Bắt Sóng bấm **`🚀 Sang MindVault`** để thăng hạng tinh hoa vào **Kho Tư Duy** chính thức.
4. **Thư Phòng Sách Monk ↔ MindVault**: Kéo 1 chạm trích dẫn sách sang Kho Tư Duy; Nhật Ký MindVault tự hiện dấu ấn Công phá & phút tập trung trong ngày từ Monk; Bí Kíp ghim trong MindVault tự hiện trong phòng Pomodoro Monk.
5. **Lá Chắn Live Stream (`Stream Shield`)**: Tự động bảo vệ `VAULT` (Két Mật Khẩu) trên OBS/Discord/Meet/Zoom mà vẫn cho phép học nhóm live stream bình thường ở `MONK`, `CHINESE`, `TOOLS`, `NOTES`, `FITNESS`, `BRAIN`, `CAPTURE`, `TRANSLATE`.
6. **Tìm Nhanh Toàn Super App (`Ctrl + K`)**: Nhảy tức thì tới mọi Đỉnh Núi, Todo, Sách, Tiện Ích, Nhật Ký, Tư Duy, Bí Kíp, Két Mật Khẩu, 11 Nhóm Cơ Body Forge, 7 bài tập Luyện Não MindSharp, ghi chú **Hộp Bắt Sóng** và **Dịch Nhanh + Sổ Từ**.

---

## 3. Bảng Phím Tắt Toàn Cục

| Phím tắt | Tác dụng |
|---|---|
| `Alt + 1` .. `Alt + 9` | Chuyển nhanh giữa 9 mini-app (Monk / Tiếng Trung / Tiện Ích / Ghi Chú / Két Mật Khẩu / Thể Hình 11 Cơ / Luyện Não / Hộp Bắt Sóng / **Dịch Nhanh**) |
| `F5` / `Ctrl + R` | Làm mới ứng dụng sạch cache & nạp phiên bản mới nhất ngay lập tức (tự xả lưu DB trước khi tải lại) |
| `Ctrl + K` | Mở hộp Tìm kiếm & Điều hướng nhanh toàn Super App |
| `Ctrl + 1..9`, `Ctrl + 0` | Chuyển nhanh 10 tab trong Lên Núi (Monk Mode) |
| `Ctrl + Shift + S` | Chụp ảnh màn hình cửa sổ app an toàn vào Clipboard + `data/screenshots/` (xuyên lớp Stream Shield!) |
| `/` | Đưa con trỏ thẳng vào ô Tìm kiếm (trong Huáyǔ Hub, MindVault, Két Mật Khẩu) |
| `Alt + Shift + L` | (Trong Chrome/Edge) Kích hoạt tự điền tài khoản từ Extension Két Lên Núi |
