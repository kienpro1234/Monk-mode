# 🏔️ WORKSPACE RULES — LÊN NÚI PERSONAL SUPER APP

> File này được tự động nạp ở **mọi phiên làm việc AI** trong thư mục `d:\App\Monk app`. Mọi trợ lý AI khi phát triển, sửa lỗi hoặc thay đổi dự án này **BẮT BUỘC** tuân thủ đầy đủ các quy tắc bên dưới.

---

## 1. Quy Tắc Bắt Buộc: Tự Động Cập Nhật Đặc Tả Hệ Thống & Lịch Sử Phiên Bản

Bản đồ tài liệu chuẩn của dự án:
- **Đặc tả tổng quan & mục lục:** `docs/SPEC_INDEX.md`
- **Nhật ký phiên bản (Changelog):** `docs/CHANGELOG.md`
- **Đặc tả từng mini-app:**
  - `docs/specs/01-monk-mode.md` — Mini-App #1: Lên Núi (Monk Mode, `MONK`, `Alt+1`)
  - `docs/specs/02-huayu-hub.md` — Mini-App #2: Huáyǔ Hub Tiếng Trung (`CHINESE`, `Alt+2`)
  - `docs/specs/03-finance-pro.md` — Mini-App #3: Sổ Tài Chính Cá Nhân (`FINANCE`, `Alt+3`)
  - `docs/specs/04-mindvault-notes.md` — Mini-App #4: MindVault Ghi Chú, Nhật Ký & Tư Duy (`NOTES`, `Alt+4`)
  - `docs/specs/05-password-vault.md` — Mini-App #5: Két Mật Khẩu Zero-Knowledge (`VAULT`, `Alt+5`)

### Quy trình bắt buộc cho MỌI lần prompt có chỉnh sửa code:
1. **Trước khi thiết kế / sửa tính năng lớn:** Đọc nhanh `docs/SPEC_INDEX.md` và file `docs/specs/0X-*.md` tương ứng với mini-app sắp sửa để nắm đúng kiến trúc, mô hình dữ liệu và các liên kết chéo giữa các mini-app.
2. **Ngay sau khi code xong & pass kiểm thử (TRƯỚC khi trả lời kết thúc cho người dùng):**
   - **Tăng phiên bản trong `package.json`** theo Semantic Versioning:
     - `PATCH` (`x.y.Z`): sửa lỗi nhỏ, tinh chỉnh UI/CSS, tối ưu hiệu năng.
     - `MINOR` (`x.Y.0`): thêm tính năng mới, thêm mini-app mới, nâng cấp đáng kể.
     - `MAJOR` (`X.0.0`): thay đổi lớn cấu trúc lõi / breaking changes.
   - **Ghi chèn lên đầu `docs/CHANGELOG.md`** một mục phiên bản mới (`## [vX.Y.Z] — YYYY-MM-DD — Tiêu đề ngắn`) ghi rõ các phần phù hợp:
     - `### ✨ Thêm mới (Added)`
     - `### 🔧 Cải tiến (Changed)`
     - `### 🐛 Sửa lỗi (Fixed)`
     - `### 🗑️ Gỡ bỏ (Removed)`
     - Nêu rõ tên mini-app và các file chính đã thay đổi.
   - **Cập nhật file đặc tả mini-app tương ứng** trong `docs/specs/` (hoặc **tạo file `docs/specs/0X-<ten-app>.md` mới** nếu tạo thêm mini-app mới):
     - Cập nhật dòng `Phiên bản` & `Cập nhật lần cuối`.
     - Cập nhật danh sách tính năng / cấu trúc dữ liệu / quy tắc nghiệp vụ cho khớp 100% với code mới nhất.
     - Thêm 1 dòng vào mục **Lịch Sử Phiên Bản Mini-App** ở cuối file đó.
   - **Cập nhật `docs/SPEC_INDEX.md`**: cập nhật `Phiên bản hiện tại`, `Cập nhật lần cuối`, bảng danh sách mini-app (và phím tắt mới nếu có).
3. Chỉ bỏ qua bước cập nhật tài liệu nếu người dùng chỉ hỏi đáp thuần túy và không hề sửa file mã nguồn nào.

---

## 2. Quy Tắc An Toàn, Bảo Mật & Kiểm Thử Dự Án

- **Zero-Knowledge cho Két Mật Khẩu (`VAULT`):** Tuyệt đối KHÔNG ghi mật khẩu rõ, username rõ hay Mật Khẩu Chủ xuống `data/len-nui-db.json`, `localStorage` hay file log. Mọi lưu trữ của `passwordVault` phải là vỏ mã hóa `AES-256-GCM`.
- **Bảo vệ chống lộ Live Stream (`Stream Shield`):** Giữ nguyên cơ chế bảo vệ chống quay màn hình (`setContentProtection` / màn che đen dự phòng) cho 2 mini-app nhạy cảm `FINANCE` và `VAULT` (và mở rộng nếu sau này có thêm mini-app nhạy cảm mới).
- **Bảo vệ ảnh đính kèm:** Khi thêm bất kỳ trường `imageUris` mới nào trong `MonkDatabaseSchema`, phải cập nhật đồng thời `extractEmbeddedProofsFromDb`, `collectReferencedProofNames` và `getDbRichnessScore` trong `scripts/desktop-server.mjs`.
- **Kiểm thử bắt buộc sau khi sửa code:**
  - Chạy `npm run typecheck` và `npm run build` đảm bảo 0 lỗi.
  - Nếu sửa file trong `scripts/`, `electron/` hoặc `extensions/`, chạy `node --check <file>`.
- **Vận hành nền Windows:** Không khởi chạy trực tiếp `Start-Background.vbs`, `Mo-App-Khong-Can-CMD.vbs` hay `scripts/desktop-server.mjs` trong shell của agent (vì tách desktop session); sau khi build xong, nhắc người dùng bấm `F5` hoặc khởi động lại 1 lần từ System Tray / `Chay-App-Len-Nui.bat` nếu có thay đổi ở `desktop-server.mjs` hoặc `electron/main.cjs`.
