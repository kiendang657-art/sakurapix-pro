# SakuraPix Pro

Ứng dụng web đóng dấu và chỉnh sửa ảnh hàng loạt, phát triển từ bài tập lớn môn Lập trình Java.

**Demo giao diện:** https://sakurapix-pro.netlify.app (bấm "Dùng thử tài khoản Demo")

> Bản demo chỉ chạy phần giao diện, dữ liệu lưu trong trình duyệt. Muốn dùng đủ API và MySQL thì chạy trên máy theo hướng dẫn bên dưới.

## Chức năng

- Đóng dấu chữ hoặc logo lên ảnh, chọn vị trí, màu, độ mờ
- Bộ lọc màu, chỉnh độ sáng, tương phản, độ mờ
- Xoay, lật, đổi kích thước ảnh
- Xử lý tối đa 50 ảnh một lần, xuất PNG, JPG, WebP
- Lưu lịch sử ảnh, tải về file ZIP
- Đăng ký, đăng nhập, phân quyền ADMIN/USER
- Trang quản trị: đổi quyền, khóa tài khoản, xem nhật ký bảo mật

## Công nghệ

- **Backend:** Node.js, Express, REST API
- **Cơ sở dữ liệu:** MySQL
- **Frontend:** HTML, CSS, JavaScript (Canvas)
- **Xử lý ảnh:** Canvas, Jimp, Java
- **Bảo mật:** JWT, bcrypt, giới hạn 15 lần đăng nhập sai trong 15 phút

## Chạy trên máy

Cần có Node.js 22 trở lên, XAMPP (MySQL) và Java 17 nếu dùng chế độ xử lý bằng Java.

1. Tải mã nguồn và cài thư viện:

```bash
git clone https://github.com/kiendang657-art/sakurapix-pro.git
cd sakurapix-pro/BatchImageTool_web
npm install
```

2. Tạo file `.env` trong thư mục `BatchImageTool_web`:

```
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=btl_xuly_anh
JWT_SECRET=chuoi_bi_mat_cua_ban
ADMIN_PASSWORD=mat_khau_admin_cua_ban
```

3. Bật MySQL trong XAMPP, rồi chạy:

```bash
npm start
```

4. Mở http://localhost:3000. Database và các bảng được tạo tự động.

## Tác giả

Đặng Văn Kiên
