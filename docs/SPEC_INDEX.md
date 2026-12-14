# 🏔️ ĐẶC TẢ HỆ THỐNG TỔNG QUAN — LÊN NÚI PERSONAL SUPER APP

> **Phiên bản hiện tại:** `v2.20.0`  
> **Cập nhật lần cuối:** `2026-12-14`  
> **Nền tảng:** Windows Desktop App (Electron Native + Node.js Background Daemon `127.0.0.1:5173` + React 18 + TypeScript + Vite)  
> **Nhật ký phiên bản chi tiết:** Xem [`docs/CHANGELOG.md`](./CHANGELOG.md)

---

## 1. Tầm Nhìn & Kiến Trúc Super App

**Lên Núi Super App** là hệ điều hành cá nhân All-in-One chạy hoàn toàn offline trên máy tính Windows của bạn, hợp nhất **7 mini-app chuyên biệt** vào một khung giao diện duy nhất, chia sẻ cùng một bộ lưu trữ dữ liệu tự sao lưu và các tính năng liên ứng dụng thông minh:

| # | Mã App (`SuperAppId`) | Tên Mini-App | Phím tắt | File Đặc Tả Chi Tiết | Phiên bản Mini-App |
|---|---|---|---|---|---|
| 1 | `MONK` | ⛰️ **Lên Núi (Monk Mode)** — Quỹ Thời Gian Thực, Tranh Thủ Ngoài Quỹ ⚡, Sửa Giờ Ngủ Đồng Bộ AI 🌙, Luật ≥50%, Pomodoro Con Việc Vặt & Tự Vấn | `Alt + 1` | [`01-monk-mode.md`](./specs/01-monk-mode.md) | `v2.19.1` |
| 2 | `CHINESE` | 🏮 **Huáyǔ Hub (华语枢纽)** — 51+ Tài Nguyên, Phòng Hát & Học Lyrics Studio & 16 Phương Pháp Khoa Học | `Alt + 2` | [`02-huayu-hub.md`](./specs/02-huayu-hub.md) | `v2.10.0` |
| 3 | `TOOLS` | 🧰 **Trạm Tiện Ích Đa Năng** — 12 Tiện Ích All-in-One (Tiền Tệ, Máy Tính VIP, Lịch Vạn Niên, Tính Lương Công Ty, Tarot 78 Lá...) | `Alt + 3` | [`03-utility-tools.md`](./specs/03-utility-tools.md) | `v2.13.0` |
| 4 | `NOTES` | 🧠 **MindVault** — Nhật Ký, Kho Tư Duy & Bí Kíp Sống | `Alt + 4` | [`04-mindvault-notes.md`](./specs/04-mindvault-notes.md) | `v2.7.2` |
| 5 | `VAULT` | 🔐 **Két Mật Khẩu** — Zero-Knowledge Password Vault | `Alt + 5` | [`05-password-vault.md`](./specs/05-password-vault.md) | `v2.4.0` |
| 6 | `FITNESS` | 💪 **Body Forge 3D — Giải Phẫu Người Thật 11 Nhóm Cơ** — Mô Hình Z-Anatomy 126 Khối Cơ Thật 3D Xoay 360°, Hoạt Họa SkinnedMesh 44+ Bài Tập, Insight Giải Phẫu & Kiểm Toán Cân Bằng | `Alt + 6` | [`06-fitness-hub.md`](./specs/06-fitness-hub.md) | `v2.19.0` |
| 7 | `BRAIN` | 🧠 **MindSharp — Luyện Não Khoa Học** — 6 Bài Tập Nhận Thức Thích Nghi (Tính Nhẩm, Dual N-Back, Stroop, Chuyển Ngữ Cảnh đo Switch Cost, Logic Ma Trận, Trí Nhớ Không Gian), Mạch 3 Phút & Radar 5 Trụ Cột | `Alt + 7` | [`07-brain-gym.md`](./specs/07-brain-gym.md) | `v2.20.0` |

---

## 2. Kiến Trúc Kỹ Thuật & Dữ Liệu Dùng Chung

### 2.1. Lớp Chạy Nền & Cửa Sổ Desktop
- **Background Server (`scripts/desktop-server.mjs`)**: Máy chủ HTTP nội bộ gắn cứng `127.0.0.1:5173`, chạy nền 24/7 cùng biểu tượng khay hệ thống (`scripts/tray-helper.ps1`), chịu trách nhiệm:
  - Lưu trữ nguyên tử (`atomic write`) cơ sở dữ liệu `data/len-nui-db.json` kèm chấm điểm chống ghi đè rỗng (`getDbRichnessScore`) và xoay vòng 7 bản sao lưu tự động tại `data/backups/`.
  - Tách ảnh base64 ra thư mục `data/proofs/` và bảo vệ mọi ảnh đang tham chiếu (Proof-of-Work, Nhật ký Tự vấn, Ảnh hóa đơn Tài chính, Ảnh Nhật ký/Tư duy/Bí kíp MindVault, Trích dẫn Sách).
  - Xét duyệt Luật Núi tự động 24/7 (`scripts/lawEngine.mjs`), hiển thị đồng hồ Pomodoro trôi nổi trên desktop Windows và thông báo nhắc Pomodoro.
  - Cầu nối bảo mật **Vault Bridge** (`/api/vault-bridge/*`) chỉ giữ phiên trong RAM, xác thực Origin + token 256-bit, cùng tính năng **Auto-Type** qua stdin.
  - Bộ phát hiện ứng dụng Live Stream / Họp nhóm / Quay màn hình (`/api/daemon/stream-shield-status`).
- **Electron Native Window (`electron/main.cjs`, `electron/preload.cjs`)**: Cửa sổ desktop gốc kết nối trực tiếp tới `desktop-server.mjs`, mở khóa các quyền cấp nhân Windows:
  - **Lá Chắn Chống Lộ Live Stream (`setContentProtection` / `WDA_EXCLUDEFROMCAPTURE`)** khiến OBS, Discord, Google Meet, Zoom, Teams... thấy **đen thui** khi mở Két Mật Khẩu, trong khi mắt người dùng vẫn nhìn rõ 100%.
  - **Chụp Màn Hình Chủ Động Xuyên Khiên (`captureSafeScreenshot` / `Ctrl + Shift + S`)**: Chụp thẳng từ bộ dựng hình nội bộ Chromium vào Clipboard & `data/screenshots/` mà không hạ lớp chống quay màn hình dù chỉ 1 mili-giây.

### 2.2. Cấu Trúc Lưu Trữ (`MonkDatabaseSchema` trong `src/types/models.ts`)
Toàn bộ 7 mini-app nằm trong 1 file JSON chuẩn duy nhất `data/len-nui-db.json`:
- `session`, `peakGoals`, `ritualGroups`, `dailyStrikes`, `reflectionJournals`, `sacredScrolls`, `violations`, `climbingSchedulePlan`, `focusSessionLogs`, `books`, `bookReadingLogs` → **Lên Núi (Monk)**
- `optimizationNotes` → **Dùng chung sống** giữa **MindVault (Mẹo, Bí Kíp & Ý Tưởng)** và **Monk Pomodoro / Lịch AI**
- `huayuHub` → **Huáyǔ Hub (Tiếng Trung)**
- `toolsHub` → **Trạm Tiện Ích Đa Năng** (Danh sách tiền tệ theo dõi, cặp biểu đồ, tỷ giá lưu cache offline...)
- `notesHub` → **MindVault (Nhật Ký & Kho Tư Duy)**
- `passwordVault` → **Két Mật Khẩu** (CHỈ lưu vỏ mã hóa `AES-256-GCM`, tuyệt đối không lưu chữ rõ)
- `fitnessHub` → **Body Forge — Thể Hình 11 Nhóm Cơ** (Lịch sử buổi tập, hiệp đang tập dở, mục tiêu hiệp tuần, Checklist 11 nhóm cơ, bài tập tùy biến, lịch chia buổi & chỉ số cơ thể)
- `brainHub` → **MindSharp — Luyện Não Khoa Học** (Cấp độ thích nghi 6 bài tập, lịch sử phiên & tốc độ phản xạ ms / Switch Cost, chuỗi Khởi Động Não 3 Phút, cài đặt âm thanh & đồng bộ Quỹ)

### 2.3. Tính Năng Xuyên Ứng Dụng (Cross-App Synergy)
1. **Pomodoro Xuyên App**: Đồng hồ Pomodoro chạy liên tục trên góc màn hình & desktop widget khi bạn chuyển qua lại giữa cả 7 mini-app; bấm **"Mở phiên Pomodoro"** lập tức quay về phòng Tập Trung.
2. **Huáyǔ Hub, Body Forge & MindSharp → Monk Pomodoro / Quỹ Thời Gian**: Bấm `⏱️ Học Pomo` / `⏱️ Tập Pomo` / `⏱️ Bật Pomo 15p` hoặc chốt hoàn thành phiên tập Thể Hình / Luyện Não để tự động khớp Đỉnh Núi & đồng bộ thời gian vào **Quỹ Thời Gian Lên Núi**.
3. **Thư Phòng Sách Monk ↔ MindVault**: Kéo 1 chạm trích dẫn sách sang Kho Tư Duy; Nhật Ký MindVault tự hiện dấu ấn Công phá & phút tập trung trong ngày từ Monk; Bí Kíp ghim trong MindVault tự hiện trong phòng Pomodoro Monk.
4. **Lá Chắn Live Stream (`Stream Shield`)**: Tự động bảo vệ `VAULT` (Két Mật Khẩu) trên OBS/Discord/Meet/Zoom mà vẫn cho phép học nhóm live stream bình thường ở `MONK`, `CHINESE`, `TOOLS`, `NOTES`, `FITNESS`, `BRAIN`.
5. **Tìm Nhanh Toàn Super App (`Ctrl + K`)**: Nhảy tức thì tới mọi Đỉnh Núi, Todo, Sách, Tiện Ích Tiền Tệ, Nhật Ký, Tư Duy, Bí Kíp, Két Mật Khẩu, 11 Nhóm Cơ Body Forge và cả 6 bài tập Luyện Não + Mạch 3 Phút MindSharp.

---

## 3. Bảng Phím Tắt Toàn Cục

| Phím tắt | Tác dụng |
|---|---|
| `Alt + 1` / `2` / `3` / `4` / `5` / `6` / `7` | Chuyển nhanh giữa 7 mini-app (Monk / Tiếng Trung / Tiện Ích / Ghi Chú / Két Mật Khẩu / Thể Hình 11 Cơ / Luyện Não) |
| `Ctrl + K` | Mở hộp Tìm kiếm & Điều hướng nhanh toàn Super App |
| `Ctrl + 1..9`, `Ctrl + 0` | Chuyển nhanh 10 tab trong Lên Núi (Monk Mode) |
| `Ctrl + Shift + S` | Chụp ảnh màn hình cửa sổ app an toàn vào Clipboard + `data/screenshots/` (xuyên lớp Stream Shield!) |
| `/` | Đưa con trỏ thẳng vào ô Tìm kiếm (trong Huáyǔ Hub, MindVault, Két Mật Khẩu) |
| `Alt + Shift + L` | (Trong Chrome/Edge) Kích hoạt tự điền tài khoản từ Extension Két Lên Núi |
