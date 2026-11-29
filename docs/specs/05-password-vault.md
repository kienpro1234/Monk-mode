# 🔐 ĐẶC TẢ MINI-APP #5: KÉT MẬT KHẨU ZERO-KNOWLEDGE (PASSWORD VAULT)

> **Mã Mini-App:** `VAULT` | **Phím tắt:** `Alt + 5` | **Phiên bản:** `v2.4.0`  
> **Cập nhật lần cuối:** `2026-11-29`  
> **Dữ liệu chính (`MonkDatabaseSchema`):** `passwordVault` (`EncryptedPasswordVaultEnvelope` — CHỈ lưu bản mã hóa `AES-256-GCM`, tuyệt đối không lưu chữ rõ)  
> **File nguồn chính:** `src/views/PasswordVaultView.tsx`, `src/components/VaultModals.tsx`, `src/services/vaultCrypto.ts`, `scripts/desktop-server.mjs` (`/api/vault-bridge/*`), `extensions/len-nui-autofill/*`

---

## 1. Mục Đích & Vai Trò
Trình quản lý toàn bộ tài khoản, mật khẩu, thẻ ngân hàng, API key, ghi chú mật và mã 2FA TOTP theo chuẩn **Zero-Knowledge** (tương đương kiến trúc Bitwarden / KeePassXC), chống đánh cắp dữ liệu từ ổ cứng, dễ dàng di chuyển sang máy tính mới và tự động điền trực tiếp vào trình duyệt Chrome / Edge / Brave cũng như mọi phần mềm Windows.

---

## 2. Kiến Trúc Bảo Mật & Mật Mã Học
1. **Mã hóa đầu cuối trên RAM trước khi ghi đĩa**:
   - Thuật toán: **`AES-256-GCM`** (mã hóa có xác thực — sửa đổi 1 byte bản mã lập tức bị từ chối).
   - Dẫn xuất khóa (KDF): **`PBKDF2-HMAC-SHA256` với 600.000 vòng lặp** (chuẩn OWASP) + muối ngẫu nhiên 256-bit (`saltB64`) + IV ngẫu nhiên 96-bit mới ở **mọi lần lưu** (`ivB64`).
   - Khóa `CryptoKey` được đánh dấu `extractable: false`, chỉ tồn tại trong bộ nhớ RAM tạm thời và bị xóa sạch ngay khi khóa két.
   - **Mật Khẩu Chủ không bao giờ được lưu** tại ổ cứng, `localStorage` hay máy chủ nền.
2. **Bảo vệ 2 lớp tùy chọn bằng Chìa Khóa Vật Lý (`.lnkey`)**:
   - File khóa ngẫu nhiên 256-bit được băm `SHA-256` trộn cùng Mật Khẩu Chủ trước khi chạy PBKDF2. Mất file DB lẫn lộ Mật Khẩu Chủ mà không có `.lnkey` vẫn bất khả giải mã.
3. **Phòng thủ lúc vận hành**:
   - Tự động khóa két khi không thao tác (1–30 phút) + tùy chọn khóa ngay khi ẩn/thu nhỏ cửa sổ + nút **🔒 Khóa Két Ngay**.
   - Khóa trễ tăng dần theo cấp số nhân (1s → 3s → 10s → 30s) chống dò mật khẩu.
   - **Tự xóa trắng Clipboard** sau 15–60 giây mỗi khi copy mật khẩu / mã 2FA.
   - **Lá Chắn Live Stream (`Stream Shield` — từ `v2.3.0`)**: Khi mở Két Mật Khẩu trong lúc có OBS / Discord / Google Meet / Zoom / Teams..., trên stream hiển thị **đen thui** (`WDA_EXCLUDEFROMCAPTURE` trên Electron hoặc màn che đen trên trình duyệt), vẫn hỗ trợ chụp ảnh màn hình chủ động (`Ctrl + Shift + S` hoặc `Win + Shift + S` khi không stream).

---

## 3. Cấu Trúc 4 Phân Mục & Công Cụ Đi Kèm
1. **Kho Tài Khoản (`ALL`)**: Quản lý 4 loại (*Đăng nhập Web/App*, *Thẻ Ngân hàng/Visa*, *API Key/SSH/License*, *Ghi chú mật*), tìm nhanh (`/`), trường tùy chỉnh ẩn/hiện, chấm độ mạnh mật khẩu, **mã 2FA TOTP 6 số sống (RFC 6238)** xoay mỗi 30s, nút Copy User / Copy MK / Tự gõ Auto-Type.
2. **Tự Điền Trình Duyệt (`BROWSER`)**:
   - **Cách 1 — Extension Manifest V3 (`extensions/len-nui-autofill/`)**: Cài vào Chrome / Edge / Brave / Cốc Cốc, ghép nối bằng **Mã Ghép Nối 256-bit (`X-Vault-Bridge-Token`)**. Tự hiện bảng điền khi bấm vào ô đăng nhập hoặc bấm `Alt + Shift + L`, điền chuẩn form React/SPA và tự copy mã 2FA.
   - Bảo mật cầu nối (`/api/vault-bridge/*`): chỉ lắng nghe `127.0.0.1`, chặn HTTP 403 mọi website ngoài, chặn Extension lạ bằng `crypto.timingSafeEqual`, khớp tên miền chống giả mạo (`evil-google.com`, `.com.vn`), chỉ giữ phiên trên RAM và tự hủy ngay khi khóa két hoặc hết TTL.
   - **Cách 2 — Tự Gõ Trực Tiếp (Auto-Type kiểu KeePassXC)**: Dùng được cho Firefox, Zalo, Discord, Steam... bằng cách truyền ký tự qua đường ống `stdin` tới PowerShell (không lộ command line, không đụng Clipboard).
3. **Kiểm Toán Bảo Mật (`AUDIT`)**: Chấm điểm an toàn 0–100, liệt kê mật khẩu yếu, nhóm tài khoản dùng trùng mật khẩu, mật khẩu cũ >180 ngày và tỷ lệ bật 2FA.
4. **An Ninh & Sao Lưu (`SECURITY`)**: Cấu hình tự khóa, xóa Clipboard, đổi Mật Khẩu Chủ / cài Key File `.lnkey`, **xuất/nhập file mã hóa `.lnvault`** mang sang máy khác, **nhập 1 chạm Enpass JSON** (giữ nguyên thư mục, URL, 2FA TOTP & trường phụ) và **nhập nhanh CSV từ Chrome / Edge / Brave / Bitwarden**.

---

## 4. Lịch Sử Phiên Bản Mini-App
- **`v2.4.0` (2026-11-29)**: Thêm trình nhập 1 chạm **Enpass JSON** (`parseEnpassJson`) bảo toàn 100% thư mục, đa URL, TOTP 2FA và trường tùy chỉnh; bổ sung thanh lọc thư mục/nhãn và hiển thị Copy nhanh trường tùy chỉnh trên thẻ tài khoản.
- **`v2.3.1` (2026-11-29)**: Bật mặc định Stream Shield 24/7 trên Electron Native, vá lỗi bỏ sót Discord/OBS chạy khay, tự động nâng cấp máy chủ nền cũ sang Electron Native và thêm cảnh báo rõ nếu đang mở trên Chrome cũ.
- **`v2.3.0` (2026-11-29)**: Tích hợp **Stream Shield** cấp nhân Windows (`WDA_EXCLUDEFROMCAPTURE`) giúp OBS/Discord/Meet/Zoom thấy đen thui khi mở Két, hỗ trợ chụp ảnh chủ động xuyên khiên (`Ctrl + Shift + S`).
- **`v2.2.0` (2026-11-29)**: Ra mắt Két Mật Khẩu Zero-Knowledge (`Alt+5`),Extension Manifest V3 Chrome/Edge, Cầu nối Vault Bridge 256-bit, Auto-Type qua stdin, TOTP 2FA RFC 6238, Lò rèn mật khẩu, Kiểm toán bảo mật và Xuất/Nhập `.lnvault` + CSV.
