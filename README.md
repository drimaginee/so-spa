# Mei Spa

Ứng dụng quản lý spa chạy trên điện thoại, dùng được khi không có mạng: lịch hẹn, lịch sử, khách hàng, kho, công nợ.

Dữ liệu chỉ lưu trên máy của người dùng (IndexedDB). Kho mã này không chứa dữ liệu khách hàng. **Đừng tải tệp sao lưu lên đây.**

- `store.js`: dữ liệu và cách tính tồn kho, công nợ
- `brand.js`: logo
- `theme.js`, đầu `style.css`: các bộ màu
- `app.js`: các màn hình
- `local.js`: lưu trên máy, xuất tệp
- `drive.js`: sao lưu lên Google Drive (mã kết nối ở đầu tệp)
- `install.js`: hướng dẫn cài, nhắc sao lưu
- Sau khi sửa, chạy `node build.mjs` để điện thoại nhận bản mới.

Phông chữ Be Vietnam Pro theo giấy phép OFL (`fonts/OFL.txt`).
