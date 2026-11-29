# ⛰️ ĐẶC TẢ MINI-APP #1: LÊN NÚI — MONK MODE

> **Mã Mini-App:** `MONK` | **Phím tắt:** `Alt + 1` | **Phiên bản:** `v2.1.0`  
> **Cập nhật lần cuối:** `2026-11-29`  
> **Dữ liệu chính (`MonkDatabaseSchema`):** `session`, `peakGoals`, `ritualGroups`, `dailyStrikes`, `reflectionJournals`, `sacredScrolls`, `violations`, `climbingSchedulePlan`, `focusSessionLogs`, `savedScheduleProfiles`, `dailyWorkShiftLogs`, `dailySleepLogs`, `dailyBriefings`, `books`, `bookReadingLogs`  
> **File nguồn chính:** `src/App.tsx`, `src/views/GoalsHubView.tsx`, `src/views/GoalInnerView.tsx`, `src/views/UnifiedTasksView.tsx`, `src/views/FocusChamberView.tsx`, `src/views/AIScheduleView.tsx`, `src/views/TimeAuditView.tsx`, `src/views/ReadingLibraryView.tsx`, `src/views/SideQuestsView.tsx`, `src/views/RitualsView.tsx`, `src/views/LawsView.tsx`, `src/views/TangKinhCacView.tsx`, `src/views/SettingsView.tsx`, `src/services/mountainLaws.ts`, `src/services/aiSchedulePlanner.ts`, `src/services/timeAuditEngine.ts`, `scripts/tray-helper.ps1`

---

## 1. Mục Đích & Vai Trò
Hệ thống rèn luyện kỷ luật cá nhân cường độ cao giúp theo đuổi đồng thời nhiều mục tiêu lớn (**Đỉnh Núi**), đo lường quỹ thời gian 24 giờ thực tế chống lãng phí, duy trì thói quen hằng ngày (**Nghi Thức**) và tự động xử phạt vi phạm theo **Bộ Luật Núi** chạy nền 24/7.

---

## 2. Cấu Trúc 10 Phân Mục Chính (`Ctrl + 1..9`, `Ctrl + 0`)
1. **Các Đỉnh Núi (`GOALS_LIST` — `Ctrl+1`)**: Quản lý danh sách mục tiêu dài hạn, tiến độ %, checklist mốc cột mốc (Milestones), tâm niệm riêng từng núi, vào màn hình nội bộ của từng núi (`Công Phá`, `Tự Vấn`, `Lịch Sử Núi`).
2. **⚡ Bảng Việc Tập Trung (`UNIFIED_TASKS` — `Ctrl+2`)**: Gom toàn bộ Công Phá của mọi Đỉnh Núi + Việc Vặt hôm nay tại 1 màn hình duy nhất, hỗ trợ gán 1 việc quan trọng nhất ngày (MIT), tạo nhanh & vào thẳng Pomodoro 1 chạm.
3. **Lịch Trình AI (`AI_SCHEDULE` — `Ctrl+3`)**: Xếp khung giờ 7 ngày tối ưu theo **Ca Ngày / Ca Đêm**, khóa khung ngủ & chuẩn bị trước ca, tự động đổ lịch sang hôm nay, lưu/tải nhiều hồ sơ lịch (Schedule Profiles).
4. **Quỹ Thời Gian (`TIME_AUDIT` — `Ctrl+4`)**: Kiểm toán 24 giờ (Giờ đi làm, Giờ ngủ, Thời gian tập trung hữu ích, Việc vặt, Thời gian lãng phí chưa ghi nhận), chấm điểm nỗ lực 0–100, chốt ca tan làm, ghi bù thời gian quên bật Pomodoro và nhắc Pomodoro khi rảnh (`PomoIdleReminderModal`).
5. **📚 Thư Phòng Sách (`READING_LIBRARY` — `Ctrl+5`)**: Quản lý kệ sách Đang đọc / Đọc sau / Đã xong / Tạm dừng, đọc file PDF/TXT/MD/HTML/EPUB ngay trong app, mục tiêu trang/phút mỗi ngày, trích dẫn sách kèm ảnh, tự tick Nghi Thức đọc sách.
6. **Việc Vặt (`SIDE_QUESTS` — `Ctrl+6`)**: Các việc sinh hoạt (tắm, giặt, dọn phòng...) dùng chung đồng hồ Pomodoro nhưng tách biệt hoàn toàn với Luật Núi.
7. **Nghi Thức (`RITUALS` — `Ctrl+7`)**: Nhóm thói quen cố định theo ngữ cảnh (Sáng dậy, Mới đi làm về, Ngồi vào bàn), hỗ trợ đánh dấu "Không phát sinh", chạy lần lượt bằng Routine Runner, cảnh báo bỏ sót liên tiếp (Luật 2B).
8. **Luật Núi (`LAWS` — `Ctrl+8`)**: Cấu hình giờ vào Ca Ngày / Ca Đêm, ngưỡng đạt Nghi Thức (%), đăng ký Ngày Nghỉ Phép & Ngày Sinh Tồn, xem Sổ Án Vi Phạm (gộp 1 ngày = 1 vi phạm kèm ngăn kéo log chi tiết từng lỗi + khám nghiệm nguyên nhân Post-Mortem) và chuỗi Streak hiện tại + Kỷ lục dài nhất lịch sử (`longestStreak`).
9. **Tàng Kinh Các (`TANG_KINH_CAC` — `Ctrl+9`)**: Lưu giữ Cuộn Chứng Nhận chinh phục Đỉnh Núi (xuất được PDF) & Bản đồ nhiệt kỷ luật.
10. **Cài Đặt & Nền (`SETTINGS` — `Ctrl+0`)**: Trạng thái trình chạy nền 24/7, khởi động cùng Windows, dọn ảnh rác, sao lưu & khôi phục trọn gói Portable Backup (kèm ảnh), chế độ giảm chuyển động & Reset dữ liệu.

### Các Tiện Ích Cốt Lõi Xuyên Suốt
- **Phòng Tập Trung Pomodoro & Flowtime (`FocusChamberView`)**: Hỗ trợ đếm ngược Pomodoro, đếm tiến Flowtime vượt giờ, âm thanh nền, chụp/đính kèm ảnh minh chứng Proof-of-Work (`ZoomableImageStage` phóng to/xoay), ghi nhanh Bí Kíp 1 Công Đôi Việc.
- **Đồng Hồ Góc Trong App (`PinnedCornerPomoWidget`) & Cửa Sổ Trôi Nổi Ngoài Desktop (`tray-helper.ps1`)**: Chạy xuyên suốt khi chuyển sang 4 mini-app khác; bấm **"Mở phiên"** nhảy thẳng về phòng Tập Trung.
- **Khởi Động Ngày Mới 60 Giây (`DailyBriefingModal`)**: Chốt ca, đổ lịch AI và chọn 1 MIT đầu ngày.

---

## 3. Tích Hợp Liên App
- Chia sẻ sống `db.optimizationNotes` với **MindVault (`NOTES`)**: bí kíp được ghim hiện ngay trong Phòng Pomodoro & Lịch AI.
- Nhận phiên học tiếng Trung từ **Huáyǔ Hub (`CHINESE`)** qua nút `⏱️ Học Pomo`.
- Cung cấp bối cảnh Công phá & phút Pomodoro ngày cho **Nhật Ký MindVault** và cung cấp highlight sách cho **Kho Tư Duy MindVault**.

---

## 4. Lịch Sử Phiên Bản Mini-App
- **`v2.1.0` (2026-11-29)**: Gỡ bỏ tab 8 (*Bí Kíp & Ý Tưởng*) sang Mini-App #4 MindVault (không mất dữ liệu, giữ đồng bộ sống với Pomodoro/AI); bố cục lại 10 tab cân đối 2 hàng 5×2 và đồng bộ `Ctrl+8/9/0`.
- **`v2.0.0` (2026-11-29)**: Đưa Lên Núi vào vị trí Mini-App #1 (`Alt+1`) trong Super App, duy trì Pomodoro chạy xuyên mini-app.
- **`v1.2.0` (2026-11-28)**: Gộp vi phạm theo ngày kèm log chi tiết, thêm phóng to/xoay ảnh Lightbox, hiển thị kỷ lục `longestStreak`, click đồng hồ góc để quay lại phiên Pomodoro, tối ưu hiệu năng giảm lag và vá lỗi lặp vô hạn hộp thoại nhắc Pomodoro sau khi F5.
