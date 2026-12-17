const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');

const DB_CONFIG = {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'btl_xuly_anh'
};

const pool = mysql.createPool({
    host: DB_CONFIG.host,
    port: DB_CONFIG.port,
    user: DB_CONFIG.user,
    password: DB_CONFIG.password,
    database: DB_CONFIG.database,
    waitForConnections: true,
    connectionLimit: 12,
    charset: 'utf8mb4'
});

let dbReady = false;
let lastDbError = null;

async function ensureColumn(conn, table, column, definition) {
    const [rows] = await conn.query(
        `SELECT COUNT(*) AS cnt FROM INFORMATION_SCHEMA.COLUMNS
         WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
        [DB_CONFIG.database, table, column]
    );
    if (rows[0].cnt === 0) {
        await conn.query(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
    }
}

async function initDatabase() {
    let conn = null;
    try {
        conn = await mysql.createConnection({
            host: DB_CONFIG.host,
            port: DB_CONFIG.port,
            user: DB_CONFIG.user,
            password: DB_CONFIG.password,
            multipleStatements: true
        });

        await conn.query(
            `CREATE DATABASE IF NOT EXISTS \`${DB_CONFIG.database}\`
             CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
        );
        await conn.changeUser({ database: DB_CONFIG.database });

        await conn.query(`
            CREATE TABLE IF NOT EXISTS users (
                id INT AUTO_INCREMENT PRIMARY KEY,
                username VARCHAR(64) NOT NULL UNIQUE,
                email VARCHAR(150) NOT NULL UNIQUE,
                password_hash VARCHAR(255) NOT NULL,
                role ENUM('ADMIN', 'USER') NOT NULL DEFAULT 'USER',
                status ENUM('ACTIVE', 'LOCKED') NOT NULL DEFAULT 'ACTIVE',
                last_login DATETIME NULL,
                created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
            ) ENGINE=InnoDB;

            CREATE TABLE IF NOT EXISTS web_anh_da_xu_ly (
                id INT AUTO_INCREMENT PRIMARY KEY,
                user_id INT NOT NULL,
                ten_file_goc VARCHAR(255) NOT NULL,
                ten_file_xuat VARCHAR(255) NOT NULL,
                duong_dan_luu VARCHAR(500) NOT NULL,
                thao_tac_da_chon VARCHAR(500),
                engine_used VARCHAR(40) NOT NULL DEFAULT 'NODEJS',
                dinh_dang VARCHAR(16) NOT NULL DEFAULT 'png',
                kich_thuoc_px VARCHAR(40),
                dung_luong_bytes BIGINT NOT NULL DEFAULT 0,
                trang_thai VARCHAR(40) NOT NULL DEFAULT 'Thành công',
                ngay_tao DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                CONSTRAINT fk_web_anh_user FOREIGN KEY (user_id)
                    REFERENCES users(id) ON DELETE CASCADE
            ) ENGINE=InnoDB;

            CREATE TABLE IF NOT EXISTS security_audit_logs (
                id INT AUTO_INCREMENT PRIMARY KEY,
                user_id INT NULL,
                username VARCHAR(64),
                role VARCHAR(20),
                action VARCHAR(80) NOT NULL,
                ip_address VARCHAR(64),
                trang_thai VARCHAR(30) NOT NULL DEFAULT 'OK',
                chi_tiet VARCHAR(500),
                thoi_gian DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
            ) ENGINE=InnoDB;

            CREATE TABLE IF NOT EXISTS web_presets (
                id INT AUTO_INCREMENT PRIMARY KEY,
                user_id INT NOT NULL,
                ten VARCHAR(100) NOT NULL,
                cau_hinh_json TEXT NOT NULL,
                ngay_tao DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                CONSTRAINT fk_web_preset_user FOREIGN KEY (user_id)
                    REFERENCES users(id) ON DELETE CASCADE
            ) ENGINE=InnoDB;

            CREATE TABLE IF NOT EXISTS lich_su_xu_ly (
                id INT AUTO_INCREMENT PRIMARY KEY,
                thoi_gian DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                thu_muc_nguon VARCHAR(500) NOT NULL,
                thu_muc_dich VARCHAR(500) NOT NULL,
                cau_hinh VARCHAR(1000),
                tong_so INT NOT NULL DEFAULT 0,
                so_thanh_cong INT NOT NULL DEFAULT 0,
                so_loi INT NOT NULL DEFAULT 0,
                thoi_gian_ms BIGINT NOT NULL DEFAULT 0
            ) ENGINE=InnoDB;

            CREATE TABLE IF NOT EXISTS chi_tiet_anh (
                id INT AUTO_INCREMENT PRIMARY KEY,
                id_lich_su INT NOT NULL,
                ten_file VARCHAR(255) NOT NULL,
                kich_thuoc_goc VARCHAR(30),
                kich_thuoc_moi VARCHAR(30),
                dung_luong_goc BIGINT,
                dung_luong_moi BIGINT,
                trang_thai VARCHAR(20) NOT NULL,
                ghi_chu VARCHAR(500),
                thoi_gian_ms INT,
                CONSTRAINT fk_ct_ls FOREIGN KEY (id_lich_su)
                    REFERENCES lich_su_xu_ly(id) ON DELETE CASCADE
            ) ENGINE=InnoDB;

            CREATE TABLE IF NOT EXISTS preset (
                id INT AUTO_INCREMENT PRIMARY KEY,
                ten VARCHAR(100) NOT NULL UNIQUE,
                cau_hinh TEXT NOT NULL,
                ngay_tao DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
            ) ENGINE=InnoDB;
        `);

        // Upgrade legacy users table safely if created previously without role/status
        await ensureColumn(conn, 'users', 'role', "ENUM('ADMIN', 'USER') NOT NULL DEFAULT 'USER'");
        await ensureColumn(conn, 'users', 'status', "ENUM('ACTIVE', 'LOCKED') NOT NULL DEFAULT 'ACTIVE'");
        await ensureColumn(conn, 'users', 'last_login', 'DATETIME NULL');
        await ensureColumn(conn, 'users', 'created_at', 'DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP');

        // Seed default ADMIN & DEMO accounts if missing
        const [adminRows] = await conn.query('SELECT id FROM users WHERE username = ?', ['admin']);
        if (adminRows.length === 0) {
                        const adminPassword = process.env.ADMIN_PASSWORD;
            if (!adminPassword) throw new Error('Thiếu ADMIN_PASSWORD trong file .env');
            const adminHash = await bcrypt.hash(adminPassword, 10);
            await conn.query(
                'INSERT INTO users (username, email, password_hash, role, status) VALUES (?, ?, ?, ?, ?)',
                ['admin', 'admin@sakurapix.vn', adminHash, 'ADMIN', 'ACTIVE']
            );
        }
        const [demoRows] = await conn.query('SELECT id FROM users WHERE username = ?', ['demo']);
        if (demoRows.length === 0) {
            const demoHash = await bcrypt.hash('1234', 10);
            await conn.query(
                'INSERT INTO users (username, email, password_hash, role, status) VALUES (?, ?, ?, ?, ?)',
                ['demo', 'demo@sakurapix.vn', demoHash, 'USER', 'ACTIVE']
            );
        }

        dbReady = true;
        lastDbError = null;
        return true;
    } catch (err) {
        dbReady = false;
        lastDbError = err.message;
        return false;
    } finally {
        if (conn) await conn.end().catch(() => {});
    }
}

async function ensureDbReady() {
    if (dbReady) {
        try {
            await pool.query('SELECT 1');
            return true;
        } catch (err) {
            dbReady = false;
            lastDbError = err.message;
        }
    }
    return initDatabase();
}

function getDbStatus() {
    return {
        connected: dbReady,
        host: DB_CONFIG.host,
        port: DB_CONFIG.port,
        database: DB_CONFIG.database,
        error: lastDbError
    };
}

module.exports = {
    pool,
    initDatabase,
    ensureDbReady,
    getDbStatus
};
