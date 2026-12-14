# ⛰️ ĐẶC TẢ MINI-APP #1: LÊN NÚI — MONK MODE

> **Mã Mini-App:** `MONK` | **Phím tắt:** `Alt + 1` | **Phiên bản:** `v2.19.1`  
> **Cập nhật lần cuối:** `2026-12-14`  
> **Dữ liệu chính (`MonkDatabaseSchema`):** `session`, `peakGoals`, `ritualGroups`, `dailyStrikes` (+ `budgetSubTaskId`), `reflectionJournals`, `sacredScrolls`, `violations`, `climbingSchedulePlan`, `focusSessionLogs` (+ `budgetSubTaskId`), `dailyMountainBudgets` (+ `allocations[].subTasks`, `allocations[].isBonusOffWindow`), `lastMountainBudgetTemplate`, `savedScheduleProfiles`, `dailyWorkShiftLogs`, `dailySleepLogs`, `dailyBriefings`, `books`, `bookReadingLogs`  
> **File nguồn chính:** `src/App.tsx`, `src/components/ZenModal.tsx`, `src/components/HistoryFilterBar.tsx`, `src/views/GoalsHubView.tsx`, `src/views/GoalInnerView.tsx`, `src/views/UnifiedTasksView.tsx`, `src/components/DailyMountainBudgetPanel.tsx`, `src/components/MountainTimeStatsPanel.tsx`, `src/views/FocusChamberView.tsx`, `src/views/AIScheduleView.tsx`, `src/views/TimeAuditView.tsx`, `src/views/ReadingLibraryView.tsx`, `src/views/SideQuestsView.tsx`, `src/views/RitualsView.tsx`, `src/views/LawsView.tsx`, `src/views/DisciplineHeatmap.tsx`, `src/views/TangKinhCacView.tsx`, `src/views/SettingsView.tsx`, `src/services/mountainLaws.ts`, `src/services/mountainBudgetEngine.ts`, `src/services/aiSchedulePlanner.ts`, `src/services/timeAuditEngine.ts`, `scripts/lawEngine.mjs`, `scripts/tray-helper.ps1`

---

## 1. Mục Đích & Vai Trò
Hệ thống rèn luyện kỷ luật cá nhân cường độ cao giúp theo đuổi đồng thời nhiều mục tiêu lớn (**Đỉnh Núi**), phân bổ quỹ thời gian tự do mỗi ngày cho từng ngọn núi và đếm ngược trực tiếp bằng Pomodoro, đo lường quỹ thời gian 24 giờ thực tế & thống kê thời gian tích lũy theo từng mục tiêu, duy trì thói quen hằng ngày (**Nghi Thức**) và tự động xử phạt vi phạm theo **Bộ Luật Núi** chạy nền 24/7.

---

## 2. Cấu Trúc 10 Phân Mục Chính (`Ctrl + 1..9`, `Ctrl + 0`)
1. **Các Đỉnh Núi (`GOALS_LIST` — `Ctrl+1`)**: Giao diện thẻ gọn cao cấp (vòng tiến độ SVG 38px, hiện 6–9 đỉnh núi ngay trên 1 màn hình) & chế độ **Danh sách siêu gọn** (1 dòng/núi), thanh Lịch AI hôm nay 1 dòng gọn gàng, ô tìm kiếm nhanh & bộ lọc trạng thái/danh mục; bấm vào từng núi để vào Công Phá, Tự Vấn và Lịch Sử Núi (đều có bộ lọc lịch sử `HistoryFilterBar`).
2. **⚡ Bảng Việc Tập Trung (`UNIFIED_TASKS` — `Ctrl+2`)**:
   - **⛰️ Quỹ Thời Gian Thực & Đếm Ngược Leo Núi Hôm Nay (`DailyMountainBudgetPanel`)**:
     - Hiển thị **đồng hồ đếm ngược thời gian thực từng giây (`HH:MM:SS`)** từ giờ đi làm về → giờ đi ngủ (hỗ trợ cả ca ngày, ca đêm và khung giờ qua 00:00).
     - **Thêm thẳng nhiệm vụ trực tiếp trên bảng sống (bỏ thủ tục Chỉnh phân bổ / Chốt quỹ)**: bấm 1 chạm chip Đỉnh Núi / `Việc vặt` hoặc gõ tên nhiệm vụ + chọn thời lượng (`+ Thêm ngay` / `▶ Thêm & Làm luôn`) để thêm bao nhiêu mục tùy ý; nút `−15p / +15p` và gỡ nhanh `×` (khi 0p) nằm ngay trên từng thẻ nhiệm vụ.
     - **Chặn tuyệt đối đặt nhiệm vụ vượt quỹ thực tế còn lại** (VD: 22:00 chỉ còn 1h đến 23:00 thì không thể thêm mục 2h–3h); nút pill **`🌙 Ngủ XX:XX → XX:XX ✎`** ngay cạnh khung giờ và nút **`Khung & Ngủ`** mở cửa sổ `ZenModal` cho phép sửa trực tiếp **Giờ về nhà**, **Giờ đi ngủ** (có chip chọn nhanh), **Giờ thức dậy** và **số tiếng ngủ** rồi lưu **đồng bộ 2 chiều ngay sang Quỹ 24h & Lịch Trình AI 7 ngày** (hoặc chỉ áp dụng cho hôm nay) mà không cần chuyển tab sang Lịch Trình AI (+ nút tự co gọn nếu thu hẹp khung giờ).
     - **⚡ Cơ Chế Thời Gian Tranh Thủ Ngoài Quỹ Chính Thức (`isBonusOffWindow`)**:
       - Khi chưa tới giờ mở quỹ (VD: học 06:00–07:00 sáng trước khi đi làm khi quỹ chính là 19:00–23:00 tối) hoặc đã qua giờ chốt quỹ, Modal Thêm Nhiệm Vụ mặc định gợi ý chế độ **`⚡ Tranh thủ ngoài quỹ`** (chuyển đổi 1 chạm với `🎯 Quỹ chính`).
       - Thẻ ngoài quỹ hiển thị badge phát sáng **`⚡ Tranh thủ ngoài quỹ • Không trừ quỹ chính`**, bảo toàn 100% dung lượng khung quỹ chính, miễn trừ Luật 1 (`≥ 50%`), và hỗ trợ cùng 1 Đỉnh Núi xuất hiện đồng thời ở cả thẻ sáng ngoài quỹ lẫn thẻ tối quỹ chính mà không đếm trùng.
       - Tự động tách & nhận diện số phút làm ngoài khung giờ thực (`computeLogOffWindowMins`) kể cả với các phiên/thẻ cũ hoặc phần làm sớm trước giờ mở quỹ, hiển thị ngay nút pill **`⚡ Ngoài quỹ: +Xh Yp`** trên tiêu đề.
     - Vạch mốc **`| 50%`** trên từng thanh tiến độ quỹ chính báo rõ đã qua ngưỡng an toàn Luật 1 hay còn thiếu bao nhiêu phút.
     - **Phòng Pomodoro Con cho mục loại `Việc vặt` (`CHORE`)**: mở cửa sổ `ZenModal` riêng để tạo các Pomodoro nhỏ có tiêu đề riêng (*Tắm rửa*, *Dọn phòng*, *Giặt áo quần*...) kèm gợi ý 1 chạm; chạy việc con nào tự trừ trực tiếp vào tổng quỹ Việc vặt.
     - Thanh micro-footer 1 dòng gọn gàng gồm nút **Nhắc nhở Tự Vấn** (không phạt) và nút **🔍 Gương kỷ luật hôm qua** nếu ngày trước còn bỏ dở thời gian.
   - Gom toàn bộ Công Phá của mọi Đỉnh Núi + Việc Vặt hôm nay trong tab *⚔️ Danh Sách Todo Chi Tiết*, hỗ trợ gán 1 việc quan trọng nhất ngày (MIT), tạo nhanh qua `ZenModal` & vào thẳng Pomodoro 1 chạm.
3. **Lịch Trình AI (`AI_SCHEDULE` — `Ctrl+3`)**: Xếp khung giờ 7 ngày tối ưu theo **Ca Ngày / Ca Đêm**, khóa khung ngủ & chuẩn bị trước ca, tự động đổ lịch sang hôm nay, lưu/tải nhiều hồ sơ lịch (Schedule Profiles).
4. **Quỹ Thời Gian (`TIME_AUDIT` — `Ctrl+4`)**:
   - Kiểm toán 24 giờ (Giờ đi làm, Giờ ngủ, Thời gian tập trung hữu ích, Việc vặt, Thời gian lãng phí chưa ghi nhận), chấm điểm nỗ lực 0–100, chốt ca tan làm, ghi bù thời gian quên bật Pomodoro và nhắc Pomodoro khi rảnh (`PomoIdleReminderModal`).
   - **⛰️ Thống Kê Leo Núi & Kỷ Luật Quỹ Thời Gian (`MountainTimeStatsPanel`, tab `MOUNTAIN_STATS`)**:
     - Lưới 6 KPI nổi bật (bao gồm thẻ **`⚡ Tranh thủ ngoài quỹ`**), **Biểu đồ cột chồng 7/14 ngày** (*⚡ Ngoài quỹ* + *Thực làm* vs *Đặt ra bị bỏ dở* vs *Quỹ trống chưa đặt* + huy hiệu Luật ≥50% & dấu Tự Vấn), **Bảng tổng hợp thời gian tận dụng ngoài quỹ** (Hôm nay / 7N / 30N / Toàn thời gian + ngày kỷ lục + top việc hay tranh thủ nhất), **Trợ Lý Kỷ Luật**, **Nhật Ký Kiểm Toán Từng Ngày + Modal Soi Chi Tiết Ngày**, **Dải lịch sử Tự Vấn 14 ngày**, cùng bảng xếp hạng tổng giờ đổ vào từng Đỉnh Núi theo Hôm nay / 7N / 30N / Toàn thời gian.
5. **📚 Thư Phòng Sách (`READING_LIBRARY` — `Ctrl+5`)**: Quản lý kệ sách Đang đọc / Đọc sau / Đã xong / Tạm dừng, đọc file PDF/TXT/MD/HTML/EPUB ngay trong app, mục tiêu trang/phút mỗi ngày, trích dẫn sách kèm ảnh, tự tick Nghi Thức đọc sách.
6. **Việc Vặt (`SIDE_QUESTS` — `Ctrl+6`)**: Các việc sinh hoạt (tắm, giặt, dọn phòng...) dùng chung đồng hồ Pomodoro nhưng tách biệt hoàn toàn với Luật Núi.
7. **Nghi Thức (`RITUALS` — `Ctrl+7`)**: Nhóm thói quen cố định theo ngữ cảnh (Sáng dậy, Mới đi làm về, Ngồi vào bàn), hỗ trợ đánh dấu "Không phát sinh", chạy lần lượt bằng Routine Runner, cảnh báo bỏ sót liên tiếp (Luật 2B).
8. **Luật Núi (`LAWS` — `Ctrl+8`)**:
   - **Luật 1 (Chuẩn `≥ 50%` mọi nhiệm vụ quỹ chính):** Mọi nhiệm vụ thuộc Quỹ Thời Gian chính thức của ngày (Đỉnh Núi, hoạt động tự chọn, Việc vặt) & Todo Công Phá đều phải hoàn thành ít nhất 50% thời lượng; bất kỳ 1 mục nào dưới 50% sẽ gộp thành 1 lần vi phạm cuối ngày. Các mục gắn cờ **`⚡ Tranh thủ ngoài quỹ` (`isBonusOffWindow`)** là điểm cộng khuyến khích nên được miễn phạt Luật 1.
   - **Luật 2 & 2B (Nghi Thức ≥70% & Chống bỏ sót lặp lại)**, **Luật 3 (Không Ngày Trống)**, và **Nhắc Nhở #4 (Tự Vấn — KHÔNG tính vi phạm, chỉ nhắc nhở & đánh dấu lịch sử trực quan trên Bản Đồ Nhiệt & Thống Kê)**.
   - Cấu hình giờ vào Ca Ngày / Ca Đêm, đăng ký Ngày Nghỉ Phép & Ngày Sinh Tồn, Sổ Án Vi Phạm (gộp 1 ngày = 1 vi phạm kèm Post-Mortem) và Bản Đồ Nhiệt Kỷ Luật (có dấu chấm cyan cho ngày đã viết Tự Vấn + `longestStreak`).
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
- **`v2.19.1` (2026-12-14)**: Rà soát & vá toàn diện lỗi logic đồng bộ: tự động tích `COMPLETED` cho Todo ngay khi phiên Pomodoro/Flowtime đạt ≥100% mục tiêu (`computeStrikeAfterFocusMinutes` + tự chữa Todo cũ bị treo `healCompletedStrikesOnLoad`), chuẩn hóa phân loại 3 nguồn `Việc Vặt / Quỹ Ngày Tự Chọn / Công Phá Đỉnh Núi` (`isStrikeSideQuest`, `classifyStrikeSource` — loại bỏ hoàn toàn lỗi gắn nhầm tag `CÔNG PHÁ • Đỉnh Núi` lên Việc Vặt, xóa chip ảo `Đỉnh Núi • 0/0`, sửa hiển thị Buồng Tập Trung & chặn nhảy Goal ảo), bảo toàn dung lượng quỹ tối khi làm xong sớm trước giờ mở quỹ (`officialInWindowReservedMins`), chống sinh Todo trùng khi bấm *Cày thêm* và đồng bộ tổng giờ ghi bù lên `getMountainStats`.
- **`v2.16.1` (2026-12-10)**: Vá lỗi co dẹt & đè chồng thẻ vi phạm (`.vio-consolidated-card`) trong danh sách Sổ Án Vi Phạm (`flex: 0 0 auto`), giới hạn chiều cao modal cảnh báo vi phạm (`max-height` + thanh cuộn gọn `.violation-modal-body`) tránh tràn màn hình và thêm chống co thẻ cho `.zmod-body > *`.
- **`v2.16.0` (2026-12-09)**: Tích hợp sửa **Thời gian ngủ** trực tiếp ngay tại Bảng Quỹ Thời Gian Hôm Nay (nút pill **`🌙 Ngủ XX:XX → XX:XX ✎`** cạnh dòng khung giờ + cửa sổ **`Khung & Ngủ`** chỉnh giờ về nhà, giờ đi ngủ, giờ thức dậy & chọn nhanh số tiếng ngủ `6h..8h`), đồng bộ 2 chiều tự động sang **Quỹ Thời Gian 24h** (`dailySleepLogs`, `timeAuditConfig`) và **Lịch Trình AI 7 ngày** (`syncPlanSleepSlots`, `dayShiftClimbEnd`, `nightWakeUpTime`) mà không cần chuyển sang tab Lịch Trình AI.
- **`v2.15.0` (2026-12-09)**: Thêm **⚡ Cơ Chế Thời Gian Tranh Thủ Ngoài Quỹ Chính Thức** (`isBonusOffWindow` + tự tách giờ ngoài khung quỹ thực tế theo `startedAt/endedAt`), gắn badge **`⚡ Tranh thủ ngoài quỹ • Không trừ quỹ chính`** trên thẻ nhiệm vụ, bảo toàn 100% quỹ chính & miễn phạt Luật 1 (`≥ 50%`), thêm bộ chuyển đổi 2 chế độ (`Tranh thủ ngoài quỹ` / `Quỹ chính`) trong Modal Thêm Nhiệm Vụ, cùng thẻ KPI, đoạn cột vàng biểu đồ 7/14 ngày và bảng thống kê cộng dồn giờ ngoài quỹ (`Hôm nay / 7N / 30N / Toàn thời gian` + kỷ lục + top việc hay tranh thủ nhất) trong `MountainTimeStatsPanel`.
- **`v2.14.0` (2026-12-08)**: Tái thiết kế màn hình **Các Đỉnh Núi (`GoalsHubView`)** siêu gọn – đẹp (vòng tiến độ SVG, 2 chế độ `⊞ Thẻ gọn` / `☰ Danh sách`, tìm kiếm/lọc nhanh, thu gọn Lịch AI hôm nay xuống 1 dòng); tạo bộ lọc lịch sử dùng chung **`HistoryFilterBar`** (mặc định 7 ngày, chọn khoảng ngày, gom nhóm theo ngày & phân trang `Xem thêm`) áp dụng đồng bộ cho *Lịch Sử Việc Vặt*, *Todo Chi Tiết*, *Lịch Sử Đỉnh Núi / Ảnh PoW / Tự Vấn* và *Sổ Án Vi Phạm*.
- **`v2.13.0` (2026-12-08)**: Đại phẫu UI/UX với hệ thống cửa sổ `ZenModal` chuẩn hóa — chuyển Phòng Pomodoro Con (Việc Vặt), Thêm Nhiệm Vụ, Khung Giờ, Thêm Todo, Việc Vặt, Nhóm Nghi Thức & Sửa Giờ Làm sang Modal tập trung riêng biệt; tách gọn `UnifiedTasksView` thành 2 tab và `MountainTimeStatsPanel` thành 3 phân khu + Modal soi chi tiết ngày.
- **`v2.12.1` (2026-12-08)**: Bỏ thủ tục Chỉnh phân bổ / Chốt quỹ lằng nhằng — cho phép thêm thẳng bao nhiêu nhiệm vụ tùy thích trực tiếp trên bảng Quỹ Thời Gian (1 chạm chip Đỉnh Núi/Việc vặt hoặc gõ tên + `+ Thêm ngay` / `▶ Thêm & Làm luôn`, chỉnh nhanh `−15p/+15p` ngay trên thẻ) mà vẫn giữ nguyên bộ chặn vượt quỹ thời gian thực.
- **`v2.12.0` (2026-12-07)**: Nâng cấp Quỹ Thời Gian Leo Núi với đồng hồ đếm ngược thời gian thực (`HH:MM:SS`), chặn đặt nhiệm vụ vượt quỹ thực tế còn lại (+ nút tự co gọn), Phòng Pomodoro Con có tên riêng cho mục `Việc vặt`, hệ thống biểu đồ cột chồng & Trợ Lý Kỷ Luật soi việc bỏ dở/lãng phí; cập nhật Luật 1 sang chuẩn `≥ 50%` cho toàn bộ nhiệm vụ đặt ra trong ngày và chuyển Tự Vấn sang chế độ chỉ nhắc nhở (không phạt vi phạm) kèm hiển thị lịch sử trực quan trên Bản Đồ Nhiệt, Thống Kê và Tự Vấn Đỉnh Núi.
- **`v2.11.0` (2026-12-07)**: Thêm **⛰️ Quỹ Thời Gian Leo Núi Hôm Nay** (`DailyMountainBudgetPanel` + `mountainBudgetEngine.ts`) tính quỹ rảnh từ giờ tan làm → giờ đi ngủ, tự chọn mục tiêu & chia thời lượng, vào Pomodoro 1 chạm tự đếm ngược trừ vào chỉ tiêu ngày; bổ sung tab **⛰️ Thống Kê Thời Gian Leo Núi** (`MountainTimeStatsPanel`) trong Quỹ Thời Gian xếp hạng thời gian đổ vào từng ngọn núi theo Hôm nay / 7N / 30N / Toàn thời gian.
- **`v2.1.0` (2026-11-29)**: Gỡ bỏ tab 8 (*Bí Kíp & Ý Tưởng*) sang Mini-App #4 MindVault (không mất dữ liệu, giữ đồng bộ sống với Pomodoro/AI); bố cục lại 10 tab cân đối 2 hàng 5×2 và đồng bộ `Ctrl+8/9/0`.
- **`v2.0.0` (2026-11-29)**: Đưa Lên Núi vào vị trí Mini-App #1 (`Alt+1`) trong Super App, duy trì Pomodoro chạy xuyên mini-app.
- **`v1.2.0` (2026-11-28)**: Gộp vi phạm theo ngày kèm log chi tiết, thêm phóng to/xoay ảnh Lightbox, hiển thị kỷ lục `longestStreak`, click đồng hồ góc để quay lại phiên Pomodoro, tối ưu hiệu năng giảm lag và vá lỗi lặp vô hạn hộp thoại nhắc Pomodoro sau khi F5.
