# 💰 ĐẶC TẢ MINI-APP #3: SỔ TÀI CHÍNH CÁ NHÂN — PERSONAL FINANCE PRO

> **Mã Mini-App:** `FINANCE` | **Phím tắt:** `Alt + 3` | **Phiên bản:** `v2.3.1`  
> **Cập nhật lần cuối:** `2026-11-29`  
> **Dữ liệu chính (`MonkDatabaseSchema`):** `financeHub` (`currency`, `privacyMode`, `rule503020`, `wallets`, `categories`, `transactions`, `budgets`, `savingsGoals`, `recurringBills`, `debts`)  
> **File nguồn chính:** `src/views/FinanceAppView.tsx`, `src/components/FinanceCharts.tsx`, `src/components/FinanceModals.tsx`, `src/services/financeEngine.ts`

---

## 1. Mục Đích & Vai Trò
Ứng dụng quản lý tài chính cá nhân chuyên nghiệp giúp theo dõi **Tài sản ròng (Net Worth)** thực tế, dòng tiền Thu – Chi – Chuyển ví, kiểm soát ngân sách theo quy tắc 50/30/20, tích lũy mục tiêu tiết kiệm, quản lý hóa đơn định kỳ, sổ nợ 2 chiều và chấm điểm sức khỏe tài chính mỗi tháng.

---

## 2. Cấu Trúc 7 Phân Mục Chính
1. **Tổng Quan (`OVERVIEW`)**:
   - Thẻ KPI: Tài sản ròng (Tổng tài sản + Phải thu − Dư nợ thẻ − Nợ phải trả), Thu nhập tháng, Chi tiêu tháng, Dòng tiền ròng & Tỷ lệ tiết kiệm (%).
   - Cảnh báo thông minh (hóa đơn quá hạn / sắp đến hạn, ngân sách vượt mức).
   - Biểu đồ tròn SVG **Cơ cấu chi tiêu theo danh mục** (`ExpenseDonutChart`) & Biểu đồ cột **Xu hướng Thu–Chi 6 tháng** (`CashflowTrendChart`).
   - Tóm tắt ví nhanh, thanh Quy tắc 50/30/20 và giao dịch gần nhất.
2. **Sổ Giao Dịch (`TRANSACTIONS`)**:
   - Đầy đủ 3 loại: **Chi tiêu (`EXPENSE`)**, **Thu nhập (`INCOME`)**, **Chuyển khoản giữa 2 ví (`TRANSFER`)** — chuyển ví chỉ di chuyển tiền giữa 2 ví mà KHÔNG làm phồng tổng Thu/Chi.
   - Tìm kiếm, lọc theo loại / ví / danh mục, gom nhóm theo ngày, nút chọn nhanh mệnh giá VND.
   - **Đính kèm nhiều ảnh hóa đơn** (hỗ trợ `Ctrl+V` dán ảnh, lưu tại `data/proofs/`, xem phóng to Lightbox).
   - Sửa/Xóa giao dịch tự động tính lại số dư mọi ví; **Xuất Excel CSV (UTF-8 BOM)** chuẩn tiếng Việt.
3. **Ví & Tài Khoản (`WALLETS`)**:
   - 6 loại ví: Tiền mặt, Ngân hàng, Ví điện tử, **Thẻ tín dụng** (hiện hạn mức & thanh tỷ lệ đã dùng), Sổ tiết kiệm, Đầu tư.
   - Tùy chọn **Tính vào Tài sản ròng (`includeInNetWorth`)**, **Đối soát số dư thực tế**, Chuyển ví nhanh và Ẩn/Khôi phục ví.
4. **Ngân Sách & Quy Tắc 50/30/20 (`BUDGETS`)**:
   - Đặt ngân sách tổng tháng hoặc từng danh mục (áp dụng mặc định mọi tháng hoặc riêng từng tháng).
   - Tự tính **mức chi an toàn mỗi ngày còn lại trong tháng (`dailySafeSpend`)**, cảnh báo Vàng (≥80%) và Đỏ (≥100%).
   - Tùy chỉnh tỷ lệ 50/30/20 và thêm danh mục Thu/Chi riêng.
5. **Mục Tiêu Tiết Kiệm (`SAVINGS`)**:
   - Theo dõi tiến độ từng quỹ (Quỹ khẩn cấp, Mua xe, Du lịch...), tự tính số tiền cần để dành mỗi tháng theo hạn chót, Nạp/Rút kèm tùy chọn tự tạo giao dịch trừ ví nguồn.
6. **Hóa Đơn Định Kỳ & Sổ Nợ 2 Chiều (`RECURRING_DEBTS`)**:
   - Hóa đơn định kỳ (Ngày / Tuần / Tháng / Năm — kẹp ngày cuối tháng & năm nhuận chuẩn xác), bấm **1 chạm "Ghi kỳ này"** tự tạo giao dịch và nhảy ngày kỳ tiếp theo.
   - Sổ Nợ 2 chiều: **Tôi đi vay (`I_OWE`)** & **Tôi cho vay (`OWED_TO_ME`)**, ghi nhận trả từng phần (tùy chọn gắn ví) & tự động tất toán.
7. **Báo Cáo & Điểm Sức Khỏe Tài Chính (`REPORTS`)**:
   - **Điểm Sức Khỏe Tài Chính (0–100)** (`HealthScoreGauge`) chấm trên 4 trụ cột: Tỷ lệ tiết kiệm tháng (30đ), Kỷ luật ngân sách (25đ), Quỹ dự phòng sinh hoạt theo tháng (25đ), An toàn nợ & tín dụng (20đ).
   - Biểu đồ cột **Tốc độ chi tiêu từng ngày trong tháng (`DailySpendBarChart`)**, Top khoản chi lớn nhất, Sao lưu/Khôi phục JSON riêng phần tài chính.

---

## 3. Quy Tắc Bảo Mật & Riêng Tư
- **Chế độ Ẩn Tiền (`👁 Ẩn tiền` / `privacyMode`)**: che toàn bộ con số VND thành `•••••• ₫`.
- **Lá Chắn Chống Lộ Live Stream (`Stream Shield` — từ `v2.3.0`)**: Khi mở Tài Chính trong lúc chạy app Live Stream / Họp nhóm (OBS, Discord, Google Meet, Zoom, Teams...), trên stream tự động hiển thị **đen thui hoàn toàn** (`WDA_EXCLUDEFROMCAPTURE` trên Electron hoặc màn che đen dự phòng trên trình duyệt), trong khi chụp ảnh màn hình chủ động (`Ctrl + Shift + S` hoặc `Win + Shift + S` khi không stream) vẫn hiển thị đủ giao diện.
- Ảnh hóa đơn được máy chủ nền bảo vệ tự động khỏi dọn ảnh rác và đóng gói cùng Portable Backup.

---

## 4. Lịch Sử Phiên Bản Mini-App
- **`v2.3.1` (2026-11-29)**: Bật mặc định Stream Shield 24/7 trên Electron Native, vá lỗi bỏ sót Discord/OBS đang chạy khay và thêm cảnh báo nếu đang mở trên cửa sổ Chrome cũ.
- **`v2.3.0` (2026-11-29)**: Tích hợp **Stream Shield** tự động che đen trên OBS/Discord/Google Meet/Zoom và hỗ trợ chụp ảnh màn hình chủ động xuyên khiên (`Ctrl + Shift + S`).
- **`v2.0.0` (2026-11-29)**: Ra mắt hoàn chỉnh Personal Finance Pro (7 phân mục, 4 biểu đồ SVG, 19 danh mục tiếng Việt, ảnh hóa đơn, xuất CSV/JSON) và vá lỗi kẹp ngày năm nhuận trong `advanceRecurringDate`.
