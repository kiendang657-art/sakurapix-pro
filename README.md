# SakuraPix Pro

Ứng dụng xử lý ảnh SakuraPix Pro - Phiên bản web app.

[Demo Netlify](https://sakurapix-pro.netlify.app)

## Chức năng 

- Áp dụng bộ lọc màu và hiệu ứng ảnh 
- Chỉnh sửa ảnh (cắt, xoay, lật)
- Xuất file ảnh đã chỉnh sửa
- [TODO] Thư viện ảnh - lưu và chia sẻ ảnh 
- [TODO] Chuyển đổi định dạng ảnh hàng loạt
- [TODO] Trình tạo ảnh tổng hợp AI

## Công nghệ

- **Front-end:** HTML5 Canvas, CSS, JavaScript 
- **Back-end:** Node.js, Express, Java (xử lý ảnh)
- **Cơ sở dữ liệu:** MySQL
- **Bảo mật:** JWT, bcrypt, rate limit, audit log

## Cài đặt

1. Clone repo
2. Cài đặt Node.js, npm, Java, MySQL 
3. Tạo database MySQL `btl_xuly_anh` và chạy script `database/btl_xuly_anh.sql`  
4. Tạo file `.env` với biến môi trường (xem mẫu `.env.example`)
5. cd vào `BatchImageTool_web/`, chạy `npm install` 
6. Chạy `node db.js` để tạo bảng và dữ liệu ban đầu
7. Chạy `npm start` để khởi động server
8. Mở http://localhost:7080

## Triển khai

- Đẩy nhánh `main` lên GitHub
- Link repo với Netlify
- Netlify tự động deploy nhánh `main` 

## Tác giả

Đặng Văn Kiên - 0246800205002
"Thêm file README.md"
[TODO] Thư viện ảnh - lưu và chia sẻ ảnh
[TODO] Chuyển đổi định dạng ảnh hàng loạt
[TODO] Trình tạo ảnh tổng hợp AI
- [ ] Thư viện ảnh - lưu và chia sẻ ảnh
- [ ] Chuyển đổi định dạng ảnh hàng loạt
- [ ] Trình tạo ảnh tổng hợp AI
- [x] Tính năng đã hoàn thành
