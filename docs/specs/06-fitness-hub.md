# 💪 ĐẶC TẢ MINI-APP #6: BODY FORGE 3D — THỂ HÌNH & GIẢI PHẪU 11 NHÓM CƠ

> **Mã Mini-App:** `FITNESS` | **Phím tắt:** `Alt + 6` | **Phiên bản:** `v2.19.0`  
> **Cập nhật lần cuối:** `2026-12-12`  
> **Dữ liệu chính (`MonkDatabaseSchema`):** `fitnessHub` (`weightUnit`, `weeklyTargets`, `checklistExercises`, `workoutLogs`, `activeWorkout`, `customExercises`, `favoriteExerciseIds`, `selectedSplitPresetId`, `weeklySplitPlan`, `bodyMetrics`, `syncToMonkTimeAudit`)  
> **File nguồn chính:** `src/views/FitnessHubView.tsx`, `src/three/RealAnatomy3DEngine.ts`, `src/three/Exercise3DMotions.ts`, `src/components/HumanBody3DViewer.tsx`, `src/components/Exercise3DAnimator.tsx`, `src/components/MuscleBodyMapSvg.tsx`, `src/components/FitnessModals.tsx`, `src/data/fitnessData.ts`, `src/services/fitnessEngine.ts`, `public/models/anatomy/male.glb` (Z-Anatomy & BodyParts3D, CC BY-SA 4.0)

---

## 1. Mục Đích & Triết Lý Cốt Lõi
Xây dựng một hình thể đẹp cân đối **từ mọi góc nhìn (trước • ngang • sau)** bằng cách hiểu rõ giải phẫu cơ thể người và tập đều **toàn bộ 11 nhóm cơ chính**, không bỏ sót nhóm cơ nào và tránh mất cân bằng gây chấn thương:
1. **Vai (`shoulders`)** — 3 bó Delta (Trước • Giữa tạo vai rộng • Sau hay bị quên).
2. **Ngực (`chest`)** — 1 cơ với 3 hướng thớ (Trên Incline • Giữa Flat • Dưới Dips).
3. **Lưng (`back`)** — Xô Lats (kéo dọc tạo dáng chữ V) • Cầu vai Traps • Giữa lưng Rhomboids (kéo ngang tạo độ dày) • Lưng dưới Erector Spinae.
4. **Tay Trước (`biceps`)** — 2 đầu (Dài & Ngắn, gập khuỷu + xoay ngửa lòng bàn tay) + cơ ẩn **Brachialis** (Hammer Curl đẩy tay dày lên).
5. **Tay Sau (`triceps`)** — 3 đầu chiếm **~2/3 kích thước cánh tay trên**; Đầu Dài lớn nhất vắt qua khớp vai nên cần Overhead Extension giơ tay qua đầu để giãn tối đa.
6. **Cẳng Tay (`forearms`)** — Nhóm Gập mặt trong (Wrist Curl) & Nhóm Duỗi mặt ngoài (Reverse Curl) giúp hoàn thiện vẻ đẹp cánh tay & tăng lực nắm.
7. **Bụng & Lõi Core (`abs`)** — Rectus Abdominis (6 múi), Obliques (liên sườn), Transverse Abdominis (đai lưng tự nhiên ổn định cột sống); xây múi bằng tập luyện & lộ múi bằng giảm mỡ.
8. **Cơ Mông (`glutes`) 👑** — **Cơ LỚN NHẤT toàn bộ cơ thể**, đẩy hông về trước; mông yếu khiến lưng dưới gánh thay dẫn đến nguy cơ chấn thương.
9. **Đùi Trước (`quads`)** — 4 bó cơ duỗi gối; biên độ xuống **SÂU** với mức tạ kiểm soát quyết định tăng trưởng.
10. **Đùi Sau (`hamstrings`)** — Đúng **2 chức năng riêng biệt** (Gập gối: Leg Curl & Duỗi hông: RDL); bỏ quên đùi sau so với đùi trước gây lệch lực và đau khớp gối.
11. **Bắp Chân (`calves`)** — Gastrocnemius hình kim cương (thẳng gối: Standing Calf Raise) & Soleus bên dưới (gập gối: Seated Calf Raise); đáp ứng rất tốt với tần suất cao 3–4 buổi/tuần.

---

## 2. Danh Sách Tính Năng Chi Tiết (5 Không Gian Chuyên Biệt — Toàn Diện 3D WebGL Offline)
1. **🧬 Bản Đồ Cơ Thể 3D Xoay 360° & Insight 11 Nhóm Cơ (`ANATOMY`)**:
   - **Mô Hình Cơ Thể 3D Giải Phẫu Tương Tác (`HumanBody3DViewer.tsx` + `RiggedHuman3D.ts`)**: Dựng bằng Three.js WebGL 100% offline, tách riêng đủ 11 nhóm cơ 3D có độ nổi khối, raycasting bấm/hover trực tiếp từng nhóm cơ, kéo xoay 360°, cuộn zoom, nút góc nhanh (*Trước / Ngang / Sau / Tự xoay 360°*), camera tự động xoay tới góc đẹp nhất (Trước/Sau/Nghiêng) khi đổi nhóm cơ; hỗ trợ chuyển mượt **🧊 3D ↔ 🗺️ 2D** và **🧬 Màu Giải Phẫu ↔ 🔥 Bản Đồ Nhiệt Tuần (`7 / 30 / 90 ngày`)**.
   - **Thanh 11 Nhóm Cơ (HUD `01` → `11`)** kèm tỷ lệ hiệp hiệu dụng so với mục tiêu tuần.
   - **Trình Diễn Hoạt Họa 3D Bài Tập Mẫu Ngay Trong Insight**: Tự động chiếu 3D bài tập đặc trưng của nhóm cơ đang xem kèm thanh chọn nhanh chuyển qua lại giữa mọi bài của nhóm cơ đó.
   - **Bảng Insight Chuyên Sâu cho từng nhóm cơ**: Chức năng cơ sinh học, giá trị thẩm mỹ, cấu tạo chi tiết từng bó cơ (sub-parts), các hộp Insight đắt giá & Cảnh báo lỗi sai/chấn thương, Quy tắc vàng và danh sách bài tập chuyên biệt ngay dưới cùng.
2. **🏋️ Thư Viện 44+ Bài Tập Có Hoạt Họa 3D (`EXERCISES`)**:
   - Đủ cả bài **Phòng Gym (Tạ đòn / Cáp / Máy)** lẫn **Tại Nhà (Tạ đơn / Bodyweight / Xà đơn)** cho toàn bộ 11 nhóm cơ.
   - **Hệ Thống Hoạt Họa 3D Thời Gian Thực (`Exercise3DAnimator.tsx` + `Exercise3DMotions.ts`)**: Toàn bộ 37 bài tích hợp (cùng cơ chế tự gán chuyển động cho bài tập cá nhân) đều có hoạt họa khung xương 3D + dụng cụ 3D (*Tạ đòn, Tạ đơn, Ghế phẳng/dốc 30°, Khung xà đơn, Xà kép, Trụ cáp có dây kéo động, Máy đạp đùi 45°, Máy đá/móc đùi, Bục bắp chân, Thảm sàn*), cơ chính & cơ phụ tự phát sáng phồng nhẹ theo nhịp co cơ, HUD hiển thị pha rep (*🔥 Co cơ / ✨ Siết đỉnh / ⬇️ Hạ chậm / 🎯 Giãn sâu*) + nhịp thở, nút Phát/Dừng, tốc độ **`0.5× / 1× / 1.5×`** và kéo xoay camera 360° soi form!
   - Hỗ trợ nút **`🧊 Chiếu 3D`** ngay đầu trang Thư viện và mở full trong `ExerciseDetailModal`.
3. **🔥 Phòng Tập & Ghi Hiệp Trực Tiếp Có Form 3D (`WORKOUT`)**:
   - **Khởi chạy 1 chạm**: Thẻ buổi tập theo lịch hôm nay, nút **🚑 Cứu Trợ Nhóm Cơ Bỏ Quên**, 10 giáo án mẫu và buổi tập trống tự do.
   - **Hoạt họa 3D trực tiếp trong từng thẻ bài tập**: Bấm **`🧊 Hoạt họa 3D`** ngay trên bài đang tập để xem động tác 3D & nhịp thở ngay phía trên bảng nhập hiệp mà không cần rời phòng tập.
   - **Ghi hiệp trực tiếp**: Bộ đếm tổng thời gian buổi tập, **Đồng hồ đếm ngược nghỉ giữa hiệp tích hợp** (`45s / 60s / 90s / 120s / 150s`), gợi ý tạ lần trước & PR, `+ Thêm hiệp`, `✓ Hoàn thành tất cả` và lưu nháp liên tục.
4. **📋 Bảng Kiểm Toán 11 Nhóm Cơ & Lịch Tuần (`AUDIT`)**:
   - **Bộ Chẩn Đoán Mất Cân Bằng Tự Động (`computeBodyBalanceDiagnostics`)**, **Clipboard 11 Nhóm Cơ** và **4 mẫu Lịch Chia Buổi Tuần**.
5. **🏆 Tiến Độ, Xếp Hạng RPG + Hologram 3D, Kỷ Lục PR & Nhật Ký (`PROGRESS`)**:
   - **Hologram Cơ Thể Bản Đồ Nhiệt 3D tự xoay** hiển thị cạnh huy hiệu RPG Level/XP (*Tân Binh → Obsidian*), bảng PR & 1RM Epley, chỉ số cơ thể lộ 6 múi (`bodyMetrics`), nhật ký tập có nút `🔄 Tập lại` và sao lưu/nhập JSON.

---

## 3. Tích Hợp Liên App (Cross-App Synergy)
- **Phím tắt toàn cục `Alt + 6`** & **Tìm Nhanh `Ctrl + K`**: Gõ thẳng tên bất kỳ nhóm cơ nào (VD: `mông`, `glutes`, `vai`, `tay sau`, `đùi sau`, `bắp chân`) trong `Ctrl + K` để nhảy ngay tới bảng giải phẫu nhóm cơ đó.
- **Tích hợp Pomodoro Lên Núi (`MONK`)**: Nút `⏱️ Tập Pomo` tự động khởi chạy phiên Pomodoro loại `HEALTH_REST` (tự gắn vào Đỉnh Núi thể chất/sức khỏe nếu có).
- **Đồng bộ Quỹ Thời Gian 24h (`Time Audit`)**: Khi chốt hoàn thành buổi tập trong Body Forge, thời lượng tập thực tế tự động ghi vào `focusSessionLogs` (`activityType: 'HEALTH_REST'`) của Lên Núi.
- **Bảo vệ DB nền (`scripts/desktop-server.mjs`)**: `getDbRichnessScore` chấm điểm `workoutLogs`, `customExercises` và `bodyMetrics` để bảo vệ dữ liệu tập luyện khỏi ghi đè rỗng.

---

## 4. Lịch Sử Phiên Bản Mini-App
- **`v2.19.0` (2026-12-12)**: Thay thế hoàn toàn mô hình dựng hình học bằng **Mô Hình Giải Phẫu Cơ Thể Người Thật 3D chuẩn y khoa (Z-Anatomy & BodyParts3D, `male.glb` offline — 126 khối cơ, vân thớ cơ `2048px`, gân trắng, đầu/tay/chân thật)** qua bộ lõi `RealAnatomy3DEngine.ts` (`MeshoptDecoder` + `MeshoptSimplifier` tối ưu 60 FPS, ánh sáng studio `RoomEnvironment`, soi tên từng bó cơ khi rê chuột, tự động gắn bộ xương `SkinnedMesh` 17 khớp kèm phân cụm đảo lưới chống kéo rách nách/hông để chính mô hình người thật thực hiện toàn bộ hoạt họa 3D 44+ bài tập).
- **`v2.18.0` (2026-12-12)**: Nâng cấp toàn diện lên **Đồ Họa 3D WebGL (Three.js — 100% Offline)**: thay thế bản đồ mặc định bằng **Mô Hình Cơ Thể 3D Giải Phẫu & Bản Đồ Nhiệt Xoay 360° (`HumanBody3DViewer.tsx`, `RiggedHuman3D.ts`)**, bổ sung **Hệ Thống Hoạt Họa 3D Thời Gian Thực & Dụng Cụ 3D cho toàn bộ 44+ bài tập (`Exercise3DAnimator.tsx`, `Exercise3DMotions.ts`)** tích hợp ngay trong Insight 11 cơ, Thư viện bài tập, Modal Chi Tiết, Phòng Tập trực tiếp và Hologram 3D trong Thẻ Xếp Hạng RPG.
- **`v2.17.0` (2026-12-11)**: Ra mắt hoàn chỉnh Mini-App #6 **Body Forge — Thể Hình & Giải Phẫu 11 Nhóm Cơ (`FITNESS`, `Alt + 6`)** với Bản đồ cơ thể SVG 2 mặt tương tác, bộ kiến thức giải phẫu & insight 11 nhóm cơ, 44 bài tập (Gym + Tại nhà), Phòng tập ghi hiệp trực tiếp có đồng hồ nghỉ, Bảng Kiểm toán 11 nhóm cơ + Chẩn đoán mất cân bằng, Lịch chia buổi tuần, Hệ thống RPG Rank/PR và đồng bộ liên ứng dụng với Lên Núi.
