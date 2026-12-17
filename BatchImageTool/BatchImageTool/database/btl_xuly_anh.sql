-- =====================================================
--  CSDL HỢP NHẤT: NetBeans Java Desktop + Node.js Web Studio
--  XAMPP / MySQL Database: btl_xuly_anh
--  Bao gồm: Quản lý User, Phân quyền RBAC, Nhật ký Bảo mật,
--           Kho ảnh Web, Lịch sử xử lý NetBeans, Preset cá nhân
-- =====================================================
CREATE DATABASE IF NOT EXISTS btl_xuly_anh
    CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE btl_xuly_anh;

-- 1. Tài khoản người dùng + Quyền truy cập (RBAC)
CREATE TABLE IF NOT EXISTS users (
    id            INT AUTO_INCREMENT PRIMARY KEY,
    username      VARCHAR(64)  NOT NULL UNIQUE,
    email         VARCHAR(150) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role          ENUM('ADMIN', 'USER') NOT NULL DEFAULT 'USER',
    status        ENUM('ACTIVE', 'LOCKED') NOT NULL DEFAULT 'ACTIVE',
    last_login    DATETIME NULL,
    created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 2. Kho ảnh đã chỉnh sửa & đóng dấu từ Web Studio
CREATE TABLE IF NOT EXISTS web_anh_da_xu_ly (
    id               INT AUTO_INCREMENT PRIMARY KEY,
    user_id          INT NOT NULL,
    ten_file_goc     VARCHAR(255) NOT NULL,
    ten_file_xuat    VARCHAR(255) NOT NULL,
    duong_dan_luu    VARCHAR(500) NOT NULL,
    thao_tac_da_chon VARCHAR(500),
    engine_used      VARCHAR(40)  NOT NULL DEFAULT 'NODEJS',
    dinh_dang        VARCHAR(16)  NOT NULL DEFAULT 'png',
    kich_thuoc_px    VARCHAR(40),
    dung_luong_bytes BIGINT NOT NULL DEFAULT 0,
    trang_thai       VARCHAR(40)  NOT NULL DEFAULT 'Thành công',
    ngay_tao         DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_web_anh_user FOREIGN KEY (user_id)
        REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 3. Nhật ký bảo mật & kiểm soát quyền truy cập (Security Audit Log)
CREATE TABLE IF NOT EXISTS security_audit_logs (
    id         INT AUTO_INCREMENT PRIMARY KEY,
    user_id    INT NULL,
    username   VARCHAR(64),
    role       VARCHAR(20),
    action     VARCHAR(80) NOT NULL,
    ip_address VARCHAR(64),
    trang_thai VARCHAR(30) NOT NULL DEFAULT 'OK',
    chi_tiet   VARCHAR(500),
    thoi_gian  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 4. Bộ Preset cá nhân hóa trên Web Studio
CREATE TABLE IF NOT EXISTS web_presets (
    id            INT AUTO_INCREMENT PRIMARY KEY,
    user_id       INT NOT NULL,
    ten           VARCHAR(100) NOT NULL,
    cau_hinh_json TEXT NOT NULL,
    ngay_tao      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_web_preset_user FOREIGN KEY (user_id)
        REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 5. Bảng dùng chung với NetBeans Java Desktop (BatchImageTool)
CREATE TABLE IF NOT EXISTS lich_su_xu_ly (
    id            INT AUTO_INCREMENT PRIMARY KEY,
    thoi_gian     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    thu_muc_nguon VARCHAR(500) NOT NULL,
    thu_muc_dich  VARCHAR(500) NOT NULL,
    cau_hinh      VARCHAR(1000),
    tong_so       INT NOT NULL DEFAULT 0,
    so_thanh_cong INT NOT NULL DEFAULT 0,
    so_loi        INT NOT NULL DEFAULT 0,
    thoi_gian_ms  BIGINT NOT NULL DEFAULT 0
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS chi_tiet_anh (
    id             INT AUTO_INCREMENT PRIMARY KEY,
    id_lich_su     INT NOT NULL,
    ten_file       VARCHAR(255) NOT NULL,
    kich_thuoc_goc VARCHAR(30),
    kich_thuoc_moi VARCHAR(30),
    dung_luong_goc BIGINT,
    dung_luong_moi BIGINT,
    trang_thai     VARCHAR(20) NOT NULL,
    ghi_chu        VARCHAR(500),
    thoi_gian_ms   INT,
    CONSTRAINT fk_ct_ls FOREIGN KEY (id_lich_su)
        REFERENCES lich_su_xu_ly(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS preset (
    id       INT AUTO_INCREMENT PRIMARY KEY,
    ten      VARCHAR(100) NOT NULL UNIQUE,
    cau_hinh TEXT NOT NULL,
    ngay_tao DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

INSERT IGNORE INTO preset (ten, cau_hinh) VALUES
('Thu nhỏ web 1280px',
 'resize.bat=true\nresize.cheDo=TOI_DA\nresize.rong=1280\nresize.cao=1280\nresize.phanTram=50\n'),
('Ảnh đen trắng + đóng dấu chữ',
 'gray.bat=true\nwmtext.bat=true\nwmtext.noiDung=© Bản quyền\nwmtext.coChu=5\nwmtext.doMo=60\nwmtext.viTri=PHAI_DUOI\n');
