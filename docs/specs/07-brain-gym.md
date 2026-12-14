# 🧠 ĐẶC TẢ MINI-APP #7: MINDSHARP — LUYỆN NÃO KHOA HỌC

> **Mã Mini-App:** `BRAIN` | **Phím tắt:** `Alt + 7` | **Phiên bản:** `v2.20.0`  
> **Cập nhật lần cuối:** `2026-12-14`  
> **Dữ liệu chính (`MonkDatabaseSchema`):** `brainHub` (`drillProgress`, `sessions`, `dailyGoalMins`, `dailyCircuitCompletedDates`, `soundEnabled`, `mathInputMode`, `autoSyncToMonkAudit`)  
> **File nguồn chính:** `src/views/BrainGymView.tsx`, `src/components/brain/BrainDrillArena.tsx`, `src/services/brainGymEngine.ts`, `src/utils/soundEngine.ts` (`playBrainHit`, `playBrainMiss`, `playBrainTone`, `playBrainLevelUp`)

---

## 1. Mục Đích & Triết Lý Khoa Học
Giải quyết trực tiếp tình trạng **"úng não" (brain fog), tính nhẩm chậm, suy luận ì ạch và phản xạ chuyển mạch chậm** bằng các giao thức khoa học thần kinh có thực nghiệm chứng minh, tối ưu cho thói quen **vi-phiên 3–10 phút mỗi ngày khi rảnh**:
- **Không lặp đề cứng:** 100% bài toán được sinh thủ tục (procedural generation) theo thời gian thực ở mọi cấp độ.
- **Tự động thích nghi (Adaptive Flow Zone):** Hệ thống tự nâng cấp khi bạn làm chủ (≥80–85% chuẩn & nhanh) và hạ nhẹ nếu quá tải (<50–55%), luôn giữ não ở ngưỡng tạo khớp thần kinh mới (*Neuroplasticity*).
- **Sửa sai để học thuật toán thật:** Mọi câu làm sai ở *Tính Nhẩm* và *Suy Luận Logic* đều hiển thị **mẹo tách số / giải thích tư duy từng bước** để não hấp thụ mô hình tư duy sắc bén thay vì đoán mò.
- **Định lượng sắc bén bằng mili-giây:** Theo dõi **Brain Index (`0–1000`)**, **5 Trụ Cột Radar**, **Phản xạ TB (`ms`)**, **Switch Cost (`ms`)** và **Chuỗi ngày luyện não**.

---

## 2. Danh Sách 6 Bài Tập Khoa Học + Mạch Khởi Động Não 3 Phút

### 2.1. 🔥 Khởi Động Não 3 Phút (`DAILY_CIRCUIT`)
- Mạch liên hoàn 3 chặng (`60s Tính Nhẩm Siêu Tốc → 60s Phản Xạ Chuyển Ngữ Cảnh → 60s Suy Luận Logic & Mẫu Hình`), có đồng hồ thở chuyển chặng `3s`, tổng kết điểm toàn mạch + ôn câu sai và ghi nhận hoàn thành chuỗi ngày hôm nay (`dailyCircuitCompletedDates`).

### 2.2. 6 Bài Tập Chuyên Biệt
1. **⚡ Tính Nhẩm Siêu Tốc (`SPEED_MATH`, `Lv.1 → Lv.10`, Trụ cột `ARITHMETIC`)**:
   - Tiến trình thích nghi từ cộng trừ nhanh → cộng trừ có nhớ 2 chữ số → nhân `2×1`, chia hết → chuỗi 3 số & tìm ẩn `X` → phần trăm đời thực (`15%`, `25%`, `35%`) → mẹo nhân `×11`, `×15`, `2×2` → chiết khấu tăng/giảm thực chiến.
   - Hỗ trợ đổi tức thì ngay trong đấu trường giữa **Trắc nghiệm 4 đáp án (`1–4`)** và **Gõ số trực tiếp (Hardcore — gõ đúng là tự chấm ngay không cần chờ)**.
   - Kèm **mẹo tính nhẩm** theo từng câu (*từ trái sang phải, làm tròn bù, tách chục, ghép Lego phần trăm*).
2. **🧠 Dual N-Back (`DUAL_N_BACK`, `N=1 → N=5`, Trụ cột `WORKING_MEMORY`)**:
   - Giao thức chuẩn vàng Jaeggi et al. (2008, *PNAS*) mở rộng **Working Memory (RAM não bộ)** và **Trí Thông Minh Lỏng (Fluid Intelligence)**.
   - Lưới không gian `3×3` phát sáng đồng thời với chữ cái (`C, H, K, L, Q, R, S, T`) phát nốt marimba riêng biệt qua Web Audio; bấm **`A`** khi trùng vị trí cách `N` bước và **`L`** khi trùng âm/chữ cách `N` bước (có hướng dẫn bước khởi động `N` lượt đầu cho người mới).
   - Tự tăng `N+1` khi đạt ≥80% và giảm `N-1` nếu <50%.
3. **🎨 Stroop Xung Đột & Ức Chế (`STROOP_SWITCH`, `Lv.1 → Lv.10`, Trụ cột `INHIBITION`)**:
   - Rèn vỏ não trước trán (ACC/DLPFC) chặn phản xạ sai theo thói quen qua xung đột màu mực – nghĩa chữ (4 màu `ĐỎ / XANH DƯƠNG / XANH LÁ / VÀNG`, phím `1–4` hoặc `A/S/D/F`), kèm đảo luật đột ngột **`🎨 CHỌN MÀU MỰC`** ↔ **`📝 CHỌN NGHĨA CHỮ`** từ `Lv.3+`.
4. **🔀 Phản Xạ Chuyển Ngữ Cảnh (`TASK_SWITCH`, `Lv.1 → Lv.10`, Trụ cột `AGILITY`)**:
   - Giao thức Monsell (2003) gồm 2 vùng sáng tách biệt: **Vùng Trên (Trục Số)** (*Nhỏ/Lớn hơn 5* hoặc *Chẵn/Lẻ*) và **Vùng Dưới (Trục Chữ)** (*Nguyên âm / Phụ âm*).
   - Phản xạ nhị phân siêu nhanh bằng phím **`← / →`** (hoặc `A / L`), đo trực tiếp **Switch Cost (`avgSwitchMs − avgRepeatMs`)** để giảm độ trễ khi xoay trục tình huống thực tế.
5. **🧩 Suy Luận Logic & Mẫu Hình (`LOGIC_MATRIX`, `Lv.1 → Lv.10`, Trụ cột `LOGIC`)**:
   - 5 họ bài toán sinh thủ tục: **Dãy số đa tầng / đan xen / cộng dồn**, **Ma trận số Raven `3×3`**, **Xếp thứ tự ràng buộc 4 nhân vật**, **Tam đoạn luận & Logic điều kiện chống ngụy biện (Modus Tollens)**, và **Bài toán bẫy tỷ lệ / phần trăm / chuyển động**.
   - Dừng ngắn khi làm sai để hiện **giải thích tư duy rõ ràng**, nhấn `Space / Enter` sang câu kế tiếp.
6. **🎯 Trí Nhớ Không Gian & Đảo Chuỗi (`MEMORY_SPAN`, `Lv.1 → Lv.10`, Trụ cột `WORKING_MEMORY` & `AGILITY`)**:
   - 6 vòng xen kẽ giữa **Ma trận không gian Corsi** (`3×3` → `4×4` → `5×5`, ghi nhớ `3–9` ô sáng) và **Đảo ngược dãy số (Reverse Digit Span)** (`4–8` chữ số nhập ngược từ phải sang trái).

---

## 3. Ba Không Gian Giao Diện Sạch Gọn (`BrainSubTab`)
1. **`ARENA` — ⚡ Phòng Tập Não (6 Bài)**:
   - Banner **🔥 Khởi Động Não 3 Phút** kèm chuỗi ngày, mục tiêu phút hôm nay và gợi ý trụ cột yếu nhất từ bộ phân tích thông minh.
   - Lưới gọn `3×2` cho 6 bài tập hiển thị cấp độ hiện tại, kỷ lục, phản xạ tốt nhất (`ms`) và nút vào tập 1 chạm.
   - Khi bấm tập, chuyển sang **Đấu trường tập trung (`BrainDrillArena`)** sạch sẽ, không nhiễu, hỗ trợ bàn phím toàn diện (`Esc` thoát an toàn).
2. **`PROFILE` — 📊 Hồ Sơ & Radar 5 Trụ Cột**:
   - **Biểu đồ Radar Ngũ Giác SVG** vẽ 5 chỉ số (`0–100`) và **Brain Index (`0–1000`)** ở tâm kèm xếp hạng (*Khởi Động → Đang Đánh Thức → Nhạy Bén → Tư Duy Sắc Bén → Siêu Phản Xạ → Bậc Thầy Tư Duy*).
   - Lưới 4 chỉ số KPI (Chuỗi ngày, Phản xạ TB `ms`, Switch Cost TB `ms`, Tổng phút luyện) + thanh tiến độ cấp độ của 6 bài tập.
   - **Lịch Sử Phiên Luyện Não** tích hợp bộ lọc `HistoryFilterBar` (mặc định 7 ngày gần nhất, chọn khoảng ngày, tìm kiếm & lọc theo bài tập).
3. **`SCIENCE` — 🔬 Bí Kíp Tính Nhẩm & Khoa Học Thần Kinh**:
   - **6 Công Thức Tính Nhẩm Siêu Tốc** (Trái sang phải, Làm tròn bù, Nhân phân phối, Ghép Lego phần trăm, Nhân đôi–Chia đôi, Mẹo `×11` & đuôi `5`).
   - **4 Nguyên Lý Khoa Học Chống "Úng Não"** (Dual N-Back, Switch Cost, Spaced Micro-Bursts & Nhiên liệu sinh học não bộ).

---

## 4. Tích Hợp Liên App (Cross-App Synergy)
- **Phím tắt toàn cục `Alt + 7`** & **Tìm Nhanh `Ctrl + K`**: Gõ `luyện não`, `3 phút`, `tính nhẩm`, `n-back`, `stroop`, `logic`, `trí nhớ` để nhảy thẳng vào đúng bài tập mong muốn.
- **Tự động đồng bộ vào Lên Núi (`MONK`)**:
  - Nút **`⏱️ Bật Pomo 15p`** tạo/bật phiên Pomodoro loại `STUDY`, tự động khớp vào Đỉnh Núi liên quan (*"Luyện não / trí nhớ / tính toán / tư duy"*) nếu người dùng có đỉnh núi đó.
  - Khi bật **`Tự đồng bộ Quỹ ✓`** (`autoSyncToMonkAudit`), mọi phiên luyện não hoàn thành (≥25s) tự ghi vào `focusSessionLogs` (`activityType: 'STUDY'`, gắn `goalId` của Đỉnh Núi Luyện Não) để cộng trực tiếp vào **Quỹ Thời Gian Hôm Nay** & **Thống Kê Đỉnh Núi**.
- **Bảo vệ dữ liệu nền**: Chuẩn hóa qua `normalizeBrainHubData` trong `src/services/desktopBridge.ts` và chấm điểm bảo vệ trong `getDbRichnessScore` (`scripts/desktop-server.mjs`).

---

## 5. Lịch Sử Phiên Bản Mini-App
- **`v2.20.0` (2026-12-14)**: Ra mắt hoàn chỉnh Mini-App #7 **MindSharp — Luyện Não Khoa Học (`BRAIN`, `Alt + 7`)** với 6 bài tập nhận thức sinh đề vô hạn (*Tính Nhẩm Siêu Tốc, Dual N-Back, Stroop Xung Đột, Chuyển Ngữ Cảnh đo Switch Cost, Suy Luận Logic & Ma Trận Raven, Trí Nhớ Không Gian & Đảo Chuỗi*), mạch **Khởi Động Não 3 Phút**, độ khó tự thích nghi, Radar 5 Trụ Cột SVG, lịch sử có bộ lọc, 6 bí kíp tính nhẩm + khoa học chống úng não và tự động đồng bộ vào Quỹ Thời Gian & Đỉnh Núi Lên Núi.
