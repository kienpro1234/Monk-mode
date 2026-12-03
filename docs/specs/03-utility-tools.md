# 🧰 ĐẶC TẢ MINI-APP #3: TRẠM TIỆN ÍCH ĐA NĂNG — UTILITY TOOLBOX (12 IN 1)

> **Mã Mini-App:** `TOOLS` | **Phím tắt:** `Alt + 3` | **Phiên bản:** `v2.8.0`  
> **Cập nhật lần cuối:** `2026-12-02`  
> **Dữ liệu chính (`MonkDatabaseSchema`):** `toolsHub` (`activeToolId`, `currency`, `calcHistory`, `countdowns`, `scratchpads`, `activeScratchpadId`, `chineseVocabNotes`, `wheelOptions`, `wheelPresets`, `tarotReadings`)  
> **File nguồn chính:** `src/views/ToolsAppView.tsx`, `src/components/CurrencyConverterTool.tsx`, `src/components/CurrencyFlags.tsx`, `src/components/tools/SmartNumberInput.tsx`, `src/components/tools/TarotReadingTool.tsx`, `src/components/tools/TarotCardArt.tsx`, `src/components/tools/*.tsx`, `src/services/currencyEngine.ts`, `src/services/proCalcEngine.ts`, `src/services/vietLunarCalendar.ts`, `src/services/qrCodeEngine.ts`, `src/services/chineseQuickEngine.ts`, `src/services/tarotEngine.ts`, `src/utils/ambientAudioEngine.ts`

---

## 1. Mục Đích & Vai Trò
**Trạm Tiện Ích Đa Năng (`TOOLS`, `Alt + 3`)** là tổ hợp **12 công cụ thiết thực All-in-One** phục vụ trực tiếp đời sống, toán học/khoa học, năng suất tập trung, sức khỏe, sáng tạo nội dung, học Tiếng Trung và chiêm nghiệm Tarot — chạy ưu tiên offline cục bộ, không quảng cáo, tích hợp phím nhảy nhanh qua `Ctrl + K`.

- **Chuẩn bộ nhập số & tiền tệ thông minh (`SmartNumberInput`) áp dụng đồng nhất toàn bộ 12 tiện ích:** tự loại bỏ hoàn toàn lỗi số `0` dư ở đầu (`003000000`, `07`), tự động tách dấu phẩy hàng nghìn theo thời gian thực (`12,000,000`) có giữ vị trí con trỏ gõ, tích hợp nút bấm nhanh **`000` (Nghìn)** và **`000000` (Triệu)** kèm đọc số tiền Việt trực tiếp (`≈ 12 triệu đồng`).

---

## 2. Danh Sách 12 Tiện Ích Tích Hợp (4 Khu Vực Sidebar)

### ⭐ Công Cụ Cốt Lõi
1. **💱 Chuyển Đổi Tiền Tệ & Biểu Đồ Tỷ Giá (`CURRENCY`)**:
   - **Nguồn tỷ giá chuẩn thời gian thực:** kết hợp song song **Coinbase Live Spot FX** (cập nhật từng phút, khớp sát tỷ giá thị trường & Vietcombank trung bình) + **Open ExchangeRate-API** (166 tiền tệ) + bổ sung kim loại quý `XAU/XAG`, hiển thị giờ:phút:giây & ngày thực địa phương (`HH:mm:ss • DD/MM/YYYY`), tự đồng bộ mỗi 5 phút & lưu cache offline vào `data/len-nui-db.json`.
   - **`Convert`:** 65+ tiền tệ thế giới + Crypto/Vàng kèm **quốc kỳ tròn SVG sắc nét offline**, nhập phép tính trực tiếp (`+ - * /`), bàn phím máy tính nhanh, thêm/bớt/sắp xếp, copy 1 chạm, đổi định dạng `1.234,56` ↔ `1,234.56`, chế độ **Song song Desktop**.
   - **`Chart`:** Biểu đồ vùng SVG lịch sử thực **`1D | 1W | 1M | 3M | 6M | 1Y | 2Y`** tự đổi tông đỏ/xanh theo xu hướng, crosshair rê chuột xem từng ngày, thống kê Cao/Thấp/Trung bình, đảo cặp 1 chạm (`⇅`), mở khóa miễn phí 100% mọi cặp tiền.
2. **🧮 Máy Tính Khoa Học & Đa Năng VIP (`PRO_CALC`)**:
   - **Chế độ Khoa Học & Tiêu Chuẩn (Casio Pro):** bộ phân tích AST không dùng `eval()`, hỗ trợ nhân ẩn (`2(3+4)`, `2π`, `3sin(30)`, `2√9`), lũy thừa phải (`2^3^2 = 512`), phần trăm thông minh (`200+10% = 220`), nút đổi phân số **`S⇔D`**, chế độ góc `DEG/RAD/GRAD`, tầng `2nd`, bộ nhớ `MC/MR/M+/M-/MS` + `Ans`, gõ bàn phím vật lý trực tiếp, xem trước kết quả sống, và **Băng Lịch Sử Tính Toán lưu bền vững vào DB** có thể gắn ghi chú tên phép tính.
   - **Chế độ Giải Phương Trình & Hệ PT:** Bậc 2 (Δ, nghiệm phức, đỉnh Parabol), Bậc 3, Hệ 2 ẩn (`2×2`) và Hệ 3 ẩn (`3×3`) kèm phân số `a/b`.
   - **Chế độ Lập Trình Viên:** HEX/DEC/OCT/BIN bằng `BigInt` (8/16/32/64-bit), phép toán Bitwise & bảng bấm đảo từng bit trực tiếp.
   - **Chế độ Đồ Thị Hàm Số & Thống Kê:** vẽ đồng thời 3 hàm `y = f(x)` SVG tương tác (zoom + crosshair đọc tọa độ) + thống kê dãy số (`n`, Σx, trung bình, trung vị, Min/Max, `s`, `σ`).

### 🔋 Nhóm 1 — Đời Sống & Tính Toán Hằng Ngày
2. **📏 Quy Đổi Đơn Vị & Đồng Hồ Thế Giới (`UNIT_CLOCK`)**:
   - 7 nhóm đơn vị (Độ dài, Cân nặng + lượng/chỉ vàng VN, Diện tích + sào/mẫu VN, Nhiệt độ, Tốc độ, Dung lượng số + Mbps/MB/s, Thể tích) quy đổi đồng loạt mọi đơn vị + copy 1 chạm.
   - Đồng hồ thế giới 10 thành phố (VN, Trung Quốc, Nhật, Hàn, Singapore, Úc, Anh, Châu Âu, Mỹ Đông/Tây) kèm **thanh trượt mô phỏng 24h theo giờ Việt Nam**.
3. **📅 Lịch Vạn Niên (Âm–Dương Việt Nam) & Đếm Ngược (`LUNAR_DATE`)**:
   - Lịch Vạn Niên thiên văn chuẩn múi giờ UTC+7 (1900–2100): Dương ↔ Âm 2 chiều, tháng nhuận, Can Chi Năm/Tháng/Ngày, Con Giáp, **Mệnh ngày (60 Nạp Âm)**, **Ngày Hoàng Đạo / Hắc Đạo (chấm xanh/xám trên ô lịch)**, **6 Giờ Hoàng Đạo**, **Tuổi xung (Lục Xung + Nạp Âm Tương Khắc)**, **Tam hợp / Lục hợp**, **Hướng xuất hành (Hỷ Thần / Tài Thần)** và **24 Tiết khí**.
   - **Đầy đủ bộ ngày lễ Việt Nam cập nhật 2026**: 12 ngày nghỉ lễ hưởng nguyên lương (gồm **24/11 Ngày Văn hóa Việt Nam** từ 2026), 30+ ngày kỷ niệm Dương lịch & 15+ lễ truyền thống Âm lịch (Tết Thường Tân, Hạ Nguyên, Vía Thần Tài, Giao Thừa động 29/30 Tết...), danh sách lễ theo tháng, bộ chọn nhanh Tháng/Năm & nút nhảy ngày `< >`.
   - Tính khoảng cách ngày (kèm ngày làm việc T2–T6) & cộng/trừ ngày từ mốc; bộ đếm ngược lưu bền vững vào DB (tự tính **Tết Nguyên Đán tiếp theo**).
4. **🧮 Bộ Tính Nhanh Đời Sống (`SMART_CALC`)**:
   - **Lương Gross ↔ Net Việt Nam**: đầy đủ BHXH (8%), BHYT (1.5%), BHTN (1%), 4 vùng lương tối thiểu, chọn mức giảm trừ gia cảnh 2025/2026, chi tiết 7 bậc Thuế TNCN & tổng chi phí công ty.
   - **Chia Tiền Nhóm (Split Bill)**: chia đều hoặc *ai ăn gì tính nấy*, tự chia VAT/Tip/Voucher theo tỷ lệ + nút Copy tin nhắn gửi Zalo.
   - **Lãi Kép Tiết Kiệm**: mô phỏng vốn gốc + góp tháng + lãi suất kèm biểu đồ cột chồng SVG.
   - **Giảm Giá Chồng & So Sánh Trả Góp**: giảm chồng 2 tầng + VAT, so sánh trả góp 0% (phí chuyển đổi) vs trả góp có lãi suất dư nợ giảm dần.

### 🧠 Nhóm 2 — Năng Suất, Sức Khỏe & Tập Trung Sâu
5. **🎧 Bàn Trộn Âm Thanh Tập Trung (`AMBIENT`)**:
   - Tổng hợp Web Audio API **100% offline** dạng singleton (tiếp tục phát mượt khi bạn chuyển qua Monk Mode, Huáyǔ Hub hay MindVault).
   - 8 kênh độc lập: Mưa rào, Sấm rền xa, Sóng biển, Lửa trại tí tách, Gió rừng đêm, Quán cà phê, Brown Noise chống ồn, Sóng Alpha 10Hz binaural + 5 Preset 1 chạm + hẹn giờ tự tắt (`15/30/45/60p`).
6. **😴 Chu Kỳ Giấc Ngủ 90p, Nhịp Thở & Sức Khỏe (`WELLNESS`)**:
   - Tính khung giờ ngủ/dậy theo chu kỳ 90 phút (kèm độ trễ chìm giấc ngủ).
   - Dẫn nhịp thở trực quan: **Box Breathing 4-4-4-4**, **Thở 4-7-8**, **Xả não 4-2-6**, **Nghỉ mắt 20-20-20** có chuông báo chuyển pha.
   - Tính **BMI (thang WHO Châu Á)**, **BMR**, **TDEE**, Calo giảm mỡ/tăng cơ & **lượng nước cần uống mỗi ngày**.
7. **📋 Sổ Nháp Tạm, Đếm Chữ & So Sánh Diff (`SCRATCHPAD`)**:
   - Đa tab nháp tự lưu vào DB, đếm sống từ Việt/Anh, **chữ Hán**, ký tự, dòng & thời gian đọc; 10 nút dọn định dạng rác / lọc dòng trùng / sắp xếp / đổi hoa thường / Undo.
   - Bộ so sánh 2 đoạn văn bản **LCS Line Diff** đánh dấu rõ dòng thêm mới (`+`) và đã xóa (`−`).

### ⚡ Nhóm 3 — Công Việc, Nội Dung & Học Tiếng Trung
8. **🖼️ Tạo Mã QR / VietQR & Nén/Đổi Đuôi Ảnh Offline (`QR_IMAGE`)**:
   - Trình mã hóa QR chuẩn **ISO/IEC 18004** (pure TypeScript offline) hỗ trợ **VietQR NAPAS 247 + CRC-16/CCITT-FALSE** cho 20 ngân hàng VN, Link/Text UTF-8, Wi-Fi tự kết nối, Danh thiếp vCard — tải & copy PNG 1 chạm.
   - Phòng nén, đổi đuôi (**WebP / JPEG / PNG**) & Resize ảnh 100% cục bộ trên trình duyệt (kéo thả, chọn nhiều ảnh hoặc dán `Ctrl + V`), hiện dung lượng gốc vs sau nén.
9. **🇨🇳 Tiện Ích Chữ Hán Nhanh (`CHINESE_TOOLS`)**:
   - Chuyển đổi 2 chiều **Giản thể ↔ Phồn thể** (phủ dày nhóm chữ HSK 1–6), đếm tổng chữ Hán thực & chữ không trùng.
   - Tách từng câu kèm nút **🔊 Đọc phát âm `zh-CN`** chỉnh tốc độ (`0.65x / 0.85x / 1.0x`), bảng tần suất chữ Hán bấm 1 chạm lưu vào **Sổ từ vựng chưa biết** (lưu bền vững vào DB + Copy TSV nhập Anki/Quizlet/Excel).
11. **🎲 Vòng Quay Quyết Định (`WHEEL`)**:
    - Vòng quay SVG vật lý giảm tốc mượt kèm tiếng gõ mõ qua từng ô, 4 bộ mẫu nhanh, tùy chọn loại mục đã trúng, lưu danh sách riêng + **Tung đồng xu & Bốc số ngẫu nhiên**.
12. **🔮 Bói Bài Tarot 78 Lá Rider-Waite (`TAROT`)**:
    - Đủ trọn bộ **78 lá bài Tarot chuẩn Rider-Waite 100% offline** (22 Ẩn Chính + 56 Ẩn Phụ 4 bộ Gậy/Cốc/Kiếm/Tiền) kèm **tranh bài SVG thiên văn mạ vàng riêng cho từng lá**, hỗ trợ Lá Xuôi & Lá Ngược (`180°`).
    - **6 kiểu trải bài kinh điển**: *Thông Điệp Hôm Nay (1 lá)*, *Bói Có / Không (Yes–No Oracle)*, *Quá Khứ – Hiện Tại – Tương Lai (3 lá)*, *Vấn Đề – Trở Ngại – Lời Khuyên (3 lá)*, *Tình Yêu & Kết Nối (3 lá)* và *Chữ Thập Định Mệnh (5 lá)*.
    - Trải nghiệm xào bài (`crypto.getRandomValues` Fisher-Yates), tự tay rút trên **quạt bài úp**, hiệu ứng **lật bài 3D**, luận giải chi tiết 4 khía cạnh (*Tổng quan, Tình cảm, Công việc & Học tập, Tài chính*), lời khuyên, khẳng định & **Tổng hợp Luận Giải Thông Minh** theo nguyên tố.
    - **📖 Nhật Ký Trải Bài** lưu bền vững vào DB (`tarotReadings`) có ô ghi chú chiêm nghiệm đối chiếu thực tế + **📚 Thư Viện Tra Cứu 78 Lá Bài** có tìm kiếm & xem Xuôi/Ngược.

---

## 3. Lịch Sử Phiên Bản Mini-App
- **`v2.8.0` (2026-12-02)**: Bổ sung **🔮 Bói Bài Tarot 78 Lá Rider-Waite (`TAROT`)** — trọn bộ 78 lá SVG vẽ riêng (22 Ẩn Chính + 56 Ẩn Phụ), 6 kiểu trải bài kinh điển, quạt bài úp chạm rút theo trực giác, lật bài 3D, luận giải 4 khía cạnh + tổng hợp nguyên tố, Nhật ký trải bài lưu DB và Thư viện tra cứu 78 lá.
- **`v2.7.1` (2026-11-29)**: Chuẩn hóa toàn bộ bộ nhập số & tiền tệ qua `SmartNumberInput` — triệt tiêu lỗi số `0` đầu (`003000000`, `07`), tự động tách dấu phẩy hàng nghìn sống (`12,000,000`) và bổ sung nút bấm nhanh **`000`** / **`000000`** trên Máy tính VIP, Chuyển đổi tiền tệ, Bộ tính nhanh đời sống & VietQR.
- **`v2.7.0` (2026-11-29)**: Bổ sung **🧮 Máy Tính Khoa Học & Đa Năng VIP (`PRO_CALC`)** gồm 4 chế độ Pro (Khoa học Casio `S⇔D` + Lịch sử có ghi chú, Giải PT bậc 2–3 & Hệ 2–3 ẩn, Lập trình viên `BigInt` HEX/BIN/Bit Flipper, Vẽ đồ thị `y = f(x)` & Thống kê).
- **`v2.6.1` (2026-11-29)**: Nâng cấp toàn diện **Lịch Vạn Niên** với Mệnh ngày (60 Nạp Âm), Ngày Hoàng/Hắc Đạo, 6 Giờ Hoàng Đạo, Tuổi xung, Tam hợp/Lục hợp, Hướng Hỷ/Tài Thần, 24 Tiết khí, ô lịch hiển thị Can Chi & lễ trực tiếp, cập nhật đủ 12 ngày nghỉ lễ 2026 (gồm 24/11 Ngày Văn hóa VN) và danh sách sự kiện trong tháng.
- **`v2.6.0` (2026-11-29)**: Nâng cấp nguồn tỷ giá Currency Pro lên **Coinbase Real-Time Spot + Open FX** chuẩn xác từng phút và hiển thị đúng ngày/giờ thực địa phương; bổ sung trọn vẹn **9 tiện ích mới across 3 nhóm** (nâng tổng lên 10 công cụ All-in-One), sidebar phân nhóm và tích hợp nhảy nhanh `Ctrl + K`.
- **`v2.5.0` (2026-11-29)**: Ra mắt **Trạm Tiện Ích Đa Năng (`TOOLS`, `Alt + 3`)** thay thế mini-app Tài Chính Cá Nhân cũ; hoàn thiện tiện ích đầu tiên **Currency Pro** (`Convert` + `Chart` 1D→2Y + 65+ tiền tệ/Crypto/Vàng + Quốc kỳ SVG offline).
