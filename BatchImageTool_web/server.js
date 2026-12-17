try { process.loadEnvFile(__dirname + '/.env'); } catch {}
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const cors = require('cors');
const { Jimp } = require('jimp');
const { execFile } = require('child_process');
const { pool, initDatabase, ensureDbReady, getDbStatus } = require('./db');

const app = express();
const PORT = Number(process.env.PORT || 3000);
const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) throw new Error('Thiếu JWT_SECRET trong file .env');
const SESSION_SECONDS = 24 * 60 * 60; // Tự đăng xuất chính xác sau 24h
const STARTED_AT = Date.now();

const UPLOADS_DIR = path.join(__dirname, 'uploads');
const OUTPUTS_DIR = path.join(__dirname, 'outputs');
const PUBLIC_DIR = path.join(__dirname, 'public');
const JAVA_JAR_REL = path.join('java_bridge', 'BatchImageCore.jar');
const JAVA_JAR_ABS = path.join(__dirname, JAVA_JAR_REL);

fs.mkdirSync(UPLOADS_DIR, { recursive: true });
fs.mkdirSync(OUTPUTS_DIR, { recursive: true });

app.use(cors());
app.use(express.json({ limit: '60mb' }));
app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('X-XSS-Protection', '1; mode=block');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
});
app.use(express.static(PUBLIC_DIR));
app.use('/outputs', express.static(OUTPUTS_DIR));

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, UPLOADS_DIR),
    filename: (req, file, cb) => {
        const clean = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
        cb(null, `${Date.now()}_${Math.floor(Math.random() * 10000)}_${clean}`);
    }
});
const upload = multer({
    storage,
    limits: { fileSize: 25 * 1024 * 1024, files: 50 }
});

/* Login Brute-Force Guard (In-Memory Rate Limiter) */
const loginAttempts = new Map();
function checkRateLimit(ip) {
    const now = Date.now();
    const rec = loginAttempts.get(ip);
    if (!rec || now > rec.resetAt) return { allowed: true, remaining: 15 };
    if (rec.count >= 15) return { allowed: false, waitMin: Math.ceil((rec.resetAt - now) / 60000) };
    return { allowed: true, remaining: 15 - rec.count };
}
function recordFailedLogin(ip) {
    const now = Date.now();
    const rec = loginAttempts.get(ip);
    if (!rec || now > rec.resetAt) {
        loginAttempts.set(ip, { count: 1, resetAt: now + 15 * 60 * 1000 });
    } else {
        rec.count++;
    }
}
function clearFailedLogin(ip) {
    loginAttempts.delete(ip);
}

function getClientIp(req) {
    return (req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '127.0.0.1')
        .toString()
        .replace('::ffff:', '')
        .slice(0, 60);
}

async function logSecurityEvent({ userId = null, username = 'anonymous', role = 'GUEST', action, ip = '127.0.0.1', status = 'OK', details = '' }) {
    try {
        if (!(await ensureDbReady())) return;
        await pool.query(
            `INSERT INTO security_audit_logs (user_id, username, role, action, ip_address, trang_thai, chi_tiet)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [userId, username, role, action, ip, status, String(details).slice(0, 480)]
        );
    } catch { /* non-blocking audit log */ }
}

const RBAC_MATRIX = {
    ADMIN: [
        { code: 'IMAGE_BATCH', label: 'Xử lý & đóng dấu ảnh hàng loạt (Node / Java NetBeans / Canvas)', allowed: true },
        { code: 'STORAGE_OWN', label: 'Quản lý, tải ZIP & xóa kho ảnh cá nhân trên MySQL', allowed: true },
        { code: 'JAVA_BRIDGE', label: 'Gọi lõi xử lý Java NetBeans (BatchImageCore.jar)', allowed: true },
        { code: 'AUDIT_ALL', label: 'Xem toàn bộ Nhật ký Bảo mật hệ thống (Security Audit)', allowed: true },
        { code: 'USER_RBAC', label: 'Quản trị người dùng: Phân quyền ADMIN/USER & Khóa tài khoản', allowed: true }
    ],
    USER: [
        { code: 'IMAGE_BATCH', label: 'Xử lý & đóng dấu ảnh hàng loạt (Node / Java NetBeans / Canvas)', allowed: true },
        { code: 'STORAGE_OWN', label: 'Quản lý, tải ZIP & xóa kho ảnh cá nhân trên MySQL', allowed: true },
        { code: 'JAVA_BRIDGE', label: 'Gọi lõi xử lý Java NetBeans (BatchImageCore.jar)', allowed: true },
        { code: 'AUDIT_ALL', label: 'Xem toàn bộ Nhật ký Bảo mật hệ thống (chỉ xem cá nhân)', allowed: false },
        { code: 'USER_RBAC', label: 'Quản trị người dùng: Phân quyền ADMIN/USER & Khóa tài khoản', allowed: false }
    ]
};

function checkJavaRuntime() {
    return new Promise(resolve => {
        execFile('java', ['-version'], { timeout: 2500 }, err => resolve(!err));
    });
}

async function requireDb(req, res, next) {
    const ok = await ensureDbReady();
    if (!ok) {
        return res.status(503).json({
            success: false,
            dbDown: true,
            message: 'Chưa kết nối được MySQL (XAMPP). Hãy bật MySQL trong XAMPP Control Panel (cổng 3306)!'
        });
    }
    next();
}

async function xacThuc24h(req, res, next) {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
    if (!token) {
        return res.status(401).json({ success: false, expired: true, message: 'Vui lòng đăng nhập để tiếp tục!' });
    }
    let decoded;
    try {
        decoded = jwt.verify(token, JWT_SECRET);
    } catch (err) {
        await logSecurityEvent({
            action: 'TOKEN_EXPIRED_OR_INVALID',
            ip: getClientIp(req),
            status: 'DENIED',
            details: err.message
        });
        return res.status(403).json({
            success: false,
            expired: true,
            message: 'Phiên bảo mật 24h đã hết hạn hoặc không hợp lệ. Hệ thống tự động đăng xuất!'
        });
    }

    try {
        if (await ensureDbReady()) {
            const [rows] = await pool.query(
                'SELECT id, username, email, role, status, last_login, created_at FROM users WHERE id = ?',
                [decoded.id]
            );
            if (!rows.length) {
                return res.status(401).json({ success: false, expired: true, message: 'Tài khoản không còn tồn tại!' });
            }
            const user = rows[0];
            if (user.status === 'LOCKED') {
                await logSecurityEvent({
                    userId: user.id,
                    username: user.username,
                    role: user.role,
                    action: 'ACCESS_BLOCKED_LOCKED',
                    ip: getClientIp(req),
                    status: 'DENIED',
                    details: 'Tài khoản đang bị quản trị viên khóa quyền truy cập'
                });
                return res.status(403).json({
                    success: false,
                    expired: true,
                    message: 'Tài khoản của bạn đã bị khóa bởi Quản trị viên!'
                });
            }
            req.user = {
                id: user.id,
                username: user.username,
                email: user.email,
                role: user.role,
                status: user.status,
                lastLogin: user.last_login,
                createdAt: user.created_at,
                exp: decoded.exp
            };
        } else {
            req.user = decoded;
        }
        next();
    } catch (err) {
        res.status(500).json({ success: false, message: 'Lỗi xác thực phiên: ' + err.message });
    }
}

function yeuCauQuyen(...allowedRoles) {
    return async (req, res, next) => {
        const role = req.user?.role || 'USER';
        if (!allowedRoles.includes(role)) {
            await logSecurityEvent({
                userId: req.user?.id,
                username: req.user?.username,
                role,
                action: 'RBAC_FORBIDDEN',
                ip: getClientIp(req),
                status: 'DENIED',
                details: `Truy cập trái phép ${req.method} ${req.originalUrl}`
            });
            return res.status(403).json({
                success: false,
                message: 'Từ chối quyền truy cập: Chức năng này yêu cầu vai trò Quản trị viên (ADMIN)!'
            });
        }
        next();
    };
}

/* ==========================================================================
   SYSTEM HEALTH & INTEGRATION STATUS (Node.js + MySQL XAMPP + Java NetBeans)
   ========================================================================== */

app.get('/api/system/status', async (req, res) => {
    const mysqlOk = await ensureDbReady();
    const javaOk = await checkJavaRuntime();
    const jarExists = fs.existsSync(JAVA_JAR_ABS);
    let netbeansBatches = 0;
    let totalUsers = 0;
    let totalWebImages = 0;
    if (mysqlOk) {
        try {
            const [[uRow]] = await pool.query('SELECT COUNT(*) AS c FROM users');
            const [[iRow]] = await pool.query('SELECT COUNT(*) AS c FROM web_anh_da_xu_ly');
            const [[nRow]] = await pool.query('SELECT COUNT(*) AS c FROM lich_su_xu_ly');
            totalUsers = uRow.c;
            totalWebImages = iRow.c;
            netbeansBatches = nRow.c;
        } catch { /* ignore */ }
    }
    res.json({
        success: true,
        node: true,
        nodeVersion: process.version,
        mysql: mysqlOk,
        dbStatus: getDbStatus(),
        javaRuntime: javaOk,
        javaJarReady: jarExists && javaOk,
        netbeansSynced: mysqlOk,
        stats: { totalUsers, totalWebImages, netbeansBatches },
        sessionTtlHours: 24,
        uptimeSec: Math.floor((Date.now() - STARTED_AT) / 1000)
    });
});

/* ==========================================================================
   AUTH + 24H SESSION + SECURITY LOGGING
   ========================================================================== */

app.post('/api/register', requireDb, async (req, res) => {
    const ip = getClientIp(req);
    try {
        const username = String(req.body.username || '').trim();
        const email = String(req.body.email || '').trim();
        const password = String(req.body.password || '');

        if (!username || !email || !password) {
            return res.status(400).json({ success: false, message: 'Vui lòng nhập đầy đủ Tên đăng nhập, Email và Mật khẩu!' });
        }
        if (username.length < 3 || password.length < 4) {
            return res.status(400).json({ success: false, message: 'Tên đăng nhập >= 3 ký tự, mật khẩu >= 4 ký tự!' });
        }

        const hashed = await bcrypt.hash(password, 10);
        const [result] = await pool.query(
            'INSERT INTO users (username, email, password_hash, role, status) VALUES (?, ?, ?, ?, ?)',
            [username, email, hashed, 'USER', 'ACTIVE']
        );

        await logSecurityEvent({
            userId: result.insertId,
            username,
            role: 'USER',
            action: 'REGISTER_ACCOUNT',
            ip,
            status: 'OK',
            details: `Tạo tài khoản mới (${email}) với bcrypt 10 rounds`
        });

        const expiresAt = Date.now() + SESSION_SECONDS * 1000;
        const token = jwt.sign({ id: result.insertId, username, email, role: 'USER' }, JWT_SECRET, { expiresIn: SESSION_SECONDS });

        res.json({
            success: true,
            message: 'Đăng ký thành công! Đã cấp phiên bảo mật 24h.',
            token,
            userId: result.insertId,
            username,
            email,
            role: 'USER',
            expiresAt
        });
    } catch (err) {
        if (err.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ success: false, message: 'Tên đăng nhập hoặc Email đã tồn tại trong MySQL!' });
        }
        res.status(500).json({ success: false, message: 'Lỗi máy chủ đăng ký: ' + err.message });
    }
});

app.post('/api/login', requireDb, async (req, res) => {
    const ip = getClientIp(req);
    const rate = checkRateLimit(ip);
    if (!rate.allowed) {
        await logSecurityEvent({
            username: String(req.body.username || 'unknown'),
            action: 'LOGIN_RATE_LIMITED',
            ip,
            status: 'BLOCKED',
            details: `Quá số lần thử sai, khóa tạm ${rate.waitMin} phút`
        });
        return res.status(429).json({
            success: false,
            message: `IP tạm bị giới hạn do đăng nhập sai quá nhiều lần. Thử lại sau ${rate.waitMin} phút!`
        });
    }

    try {
        const username = String(req.body.username || '').trim();
        const password = String(req.body.password || '');
        const [rows] = await pool.query('SELECT * FROM users WHERE username = ? OR email = ?', [username, username]);
        if (!rows.length) {
            recordFailedLogin(ip);
            await logSecurityEvent({ username, action: 'LOGIN_FAILED', ip, status: 'DENIED', details: 'Tài khoản không tồn tại' });
            return res.status(401).json({ success: false, message: 'Tài khoản không tồn tại trên hệ thống MySQL!' });
        }

        const user = rows[0];
        if (user.status === 'LOCKED') {
            await logSecurityEvent({
                userId: user.id,
                username: user.username,
                role: user.role,
                action: 'LOGIN_LOCKED',
                ip,
                status: 'DENIED',
                details: 'Tài khoản đang ở trạng thái LOCKED'
            });
            return res.status(403).json({ success: false, message: 'Tài khoản đã bị khóa quyền truy cập. Liên hệ ADMIN!' });
        }

        const match = await bcrypt.compare(password, user.password_hash);
        if (!match) {
            recordFailedLogin(ip);
            await logSecurityEvent({
                userId: user.id,
                username: user.username,
                role: user.role,
                action: 'LOGIN_WRONG_PASSWORD',
                ip,
                status: 'DENIED',
                details: 'Sai mật khẩu bcrypt'
            });
            return res.status(401).json({ success: false, message: 'Mật khẩu không chính xác!' });
        }

        clearFailedLogin(ip);
        await pool.query('UPDATE users SET last_login = NOW() WHERE id = ?', [user.id]);
        const expiresAt = Date.now() + SESSION_SECONDS * 1000;
        const token = jwt.sign(
            { id: user.id, username: user.username, email: user.email, role: user.role },
            JWT_SECRET,
            { expiresIn: SESSION_SECONDS }
        );

        await logSecurityEvent({
            userId: user.id,
            username: user.username,
            role: user.role,
            action: 'LOGIN_SUCCESS',
            ip,
            status: 'OK',
            details: 'Cấp JWT HS256 (tự đăng xuất sau 24 giờ)'
        });

        res.json({
            success: true,
            token,
            userId: user.id,
            username: user.username,
            email: user.email,
            role: user.role,
            status: user.status,
            expiresAt
        });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Lỗi đăng nhập: ' + err.message });
    }
});

app.post('/api/logout', xacThuc24h, async (req, res) => {
    await logSecurityEvent({
        userId: req.user.id,
        username: req.user.username,
        role: req.user.role,
        action: 'LOGOUT',
        ip: getClientIp(req),
        status: 'OK',
        details: 'Người dùng chủ động đăng xuất'
    });
    res.json({ success: true });
});

app.get('/api/me', requireDb, xacThuc24h, async (req, res) => {
    const [[agg]] = await pool.query(
        'SELECT COUNT(*) AS count, COALESCE(SUM(dung_luong_bytes), 0) AS totalBytes FROM web_anh_da_xu_ly WHERE user_id = ?',
        [req.user.id]
    );
    res.json({
        success: true,
        user: req.user,
        storage: agg,
        permissions: RBAC_MATRIX[req.user.role] || RBAC_MATRIX.USER
    });
});

app.post('/api/change-password', requireDb, xacThuc24h, async (req, res) => {
    try {
        const oldPass = String(req.body.oldPassword || '');
        const newPass = String(req.body.newPassword || '');
        if (newPass.length < 4) {
            return res.status(400).json({ success: false, message: 'Mật khẩu mới cần ít nhất 4 ký tự!' });
        }
        const [rows] = await pool.query('SELECT password_hash FROM users WHERE id = ?', [req.user.id]);
        if (!rows.length) return res.status(404).json({ success: false, message: 'Không tìm thấy tài khoản!' });

        const ok = await bcrypt.compare(oldPass, rows[0].password_hash);
        if (!ok) {
            await logSecurityEvent({
                userId: req.user.id,
                username: req.user.username,
                role: req.user.role,
                action: 'CHANGE_PASSWORD_FAILED',
                ip: getClientIp(req),
                status: 'DENIED',
                details: 'Mật khẩu hiện tại không khớp'
            });
            return res.status(400).json({ success: false, message: 'Mật khẩu hiện tại không đúng!' });
        }

        const newHash = await bcrypt.hash(newPass, 10);
        await pool.query('UPDATE users SET password_hash = ? WHERE id = ?', [newHash, req.user.id]);
        await logSecurityEvent({
            userId: req.user.id,
            username: req.user.username,
            role: req.user.role,
            action: 'CHANGE_PASSWORD',
            ip: getClientIp(req),
            status: 'OK',
            details: 'Cập nhật mật khẩu mã hóa bcrypt thành công'
        });
        res.json({ success: true, message: 'Đã cập nhật mật khẩu bảo mật thành công!' });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Lỗi đổi mật khẩu: ' + err.message });
    }
});

/* ==========================================================================
   BATCH IMAGE PROCESSING (JAVA NETBEANS .JAR / NODEJS JIMP / CANVAS SYNC)
   ========================================================================== */

function runJavaBridge(relInput, relOutput, opts) {
    return new Promise((resolve, reject) => {
        const args = [
            '-Dfile.encoding=UTF-8',
            '-jar',
            JAVA_JAR_REL,
            relInput,
            relOutput,
            opts.filter || 'NONE',
            String(opts.width || 0),
            String(opts.brightness || 0),
            String(opts.contrast || 0),
            String(opts.blurVal || 0),
            String(opts.rotate || 0),
            opts.flip || 'none',
            opts.watermark || '',
            opts.wmPos || 'BOTTOM_LEFT',
            opts.wmColor || '#ffffff',
            String(opts.wmSize || 28),
            String(opts.wmOpacity || 0.85),
            opts.format || 'png'
        ];
        execFile('java', args, { cwd: __dirname, timeout: 45000 }, (err, stdout, stderr) => {
            if (err) reject(new Error(stderr || err.message));
            else resolve(stdout.trim());
        });
    });
}

app.post('/api/process', requireDb, xacThuc24h, upload.array('images', 50), async (req, res) => {
    const startMs = Date.now();
    try {
        if (!req.files || !req.files.length) {
            return res.status(400).json({ success: false, message: 'Chưa nhận được tệp ảnh nào!' });
        }

        const {
            mode = 'NODEJS',
            filter = 'NONE',
            width = '0',
            brightness = '0',
            contrast = '0',
            blurVal = '0',
            rotate = '0',
            flip = 'none',
            watermark = '',
            wmPos = 'BOTTOM_LEFT',
            wmColor = '#ffffff',
            wmSize = '28',
            wmOpacity = '0.85',
            format = 'png',
            clientRendered = 'false',
            dimensions = ''
        } = req.body;

        const ext = format === 'jpg' || format === 'jpeg' ? 'jpg' : format === 'webp' ? 'webp' : 'png';
        const results = [];
        let okCount = 0;
        let failCount = 0;

        for (const file of req.files) {
            const stem = path.parse(file.originalname).name.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 48) || 'img';
            const outExt = mode === 'JAVA' && ext === 'webp' ? 'png' : ext;
            const outputFilename = `sakura_${Date.now()}_${Math.floor(Math.random() * 1000)}_${stem}.${outExt}`;
            const relInput = path.relative(__dirname, file.path);
            const relOutput = path.join('outputs', outputFilename);
            const absOutput = path.join(OUTPUTS_DIR, outputFilename);
            const publicUrl = '/outputs/' + outputFilename;

            let dims = dimensions || '';
            try {
                if (clientRendered === 'true' || mode === 'CANVAS_SYNC') {
                    fs.copyFileSync(file.path, absOutput);
                } else if (mode === 'JAVA') {
                    const javaOut = await runJavaBridge(relInput, relOutput, {
                        filter, width, brightness, contrast, blurVal, rotate, flip,
                        watermark, wmPos, wmColor, wmSize, wmOpacity, format: outExt
                    });
                    const m = javaOut.match(/JAVA_OK:(\d+x\d+)/);
                    if (m) dims = m[1];
                } else {
                    const img = await Jimp.read(file.path);
                    const wNum = parseInt(width, 10) || 0;
                    if (wNum > 0) img.resize({ w: wNum });
                    const rNum = parseInt(rotate, 10) || 0;
                    if (rNum !== 0) img.rotate(rNum);
                    if (flip === 'horizontal') img.flip({ horizontal: true, vertical: false });
                    else if (flip === 'vertical') img.flip({ horizontal: false, vertical: true });
                    if (filter === 'GRAYSCALE' || filter === 'NOIR') img.greyscale();
                    if (filter === 'INVERT') img.invert();
                    if (filter === 'SEPIA' || filter === 'VINTAGE') img.sepia();
                    const bl = parseInt(blurVal, 10) || 0;
                    if (bl > 0) img.blur(bl);
                    const br = parseFloat(brightness) || 0;
                    if (br !== 0) img.brightness(br);
                    const ct = parseFloat(contrast) || 0;
                    if (ct !== 0) img.contrast(ct);

                    if (watermark && watermark.trim()) {
                        try {
                            const jimpMod = require('jimp');
                            const isDarkText = wmColor.toLowerCase() === '#000000' || wmColor.toUpperCase() === 'BLACK';
                            const fontPath = isDarkText ? jimpMod.SANS_32_BLACK : jimpMod.SANS_32_WHITE;
                            if (jimpMod.loadFont && fontPath) {
                                const font = await jimpMod.loadFont(fontPath);
                                let wx = 24;
                                let wy = Math.max(20, img.height - 56);
                                if (wmPos === 'TOP_LEFT') { wx = 24; wy = 24; }
                                else if (wmPos === 'TOP_RIGHT') { wx = Math.max(20, img.width - 280); wy = 24; }
                                else if (wmPos === 'CENTER' || wmPos === 'TILED') {
                                    wx = Math.max(20, Math.floor(img.width / 2) - 120);
                                    wy = Math.max(20, Math.floor(img.height / 2) - 16);
                                } else if (wmPos === 'BOTTOM_RIGHT') {
                                    wx = Math.max(20, img.width - 280);
                                    wy = Math.max(20, img.height - 56);
                                }
                                img.print({ font, x: wx, y: wy, text: watermark.trim() });
                            }
                        } catch { /* fallback without bitmap font */ }
                    }
                    dims = `${img.width}x${img.height}`;
                    await img.write(absOutput);
                }

                const stat = fs.statSync(absOutput);
                const desc = [
                    `Engine: ${mode}`,
                    `Lọc: ${filter || 'NONE'}`,
                    Number(blurVal) > 0 ? `Mờ: ${blurVal}px` : '',
                    watermark ? `WM: ${watermark}` : '',
                    outExt.toUpperCase()
                ].filter(Boolean).join(' • ');

                const [ins] = await pool.query(
                    `INSERT INTO web_anh_da_xu_ly
                     (user_id, ten_file_goc, ten_file_xuat, duong_dan_luu, thao_tac_da_chon, engine_used, dinh_dang, kich_thuoc_px, dung_luong_bytes, trang_thai)
                     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                    [req.user.id, file.originalname, outputFilename, publicUrl, desc, mode, outExt, dims, stat.size, 'Thành công']
                );

                okCount++;
                results.push({
                    id: ins.insertId,
                    originalName: file.originalname,
                    outputName: outputFilename,
                    url: publicUrl,
                    format: outExt,
                    sizeBytes: stat.size,
                    dimensions: dims,
                    desc,
                    mode,
                    createdAt: Date.now()
                });
            } catch (fileErr) {
                failCount++;
                throw fileErr;
            } finally {
                fs.unlink(file.path, () => {});
            }
        }

        // Sync batch summary into NetBeans Desktop table `lich_su_xu_ly`!
        const elapsedMs = Date.now() - startMs;
        try {
            await pool.query(
                `INSERT INTO lich_su_xu_ly (thu_muc_nguon, thu_muc_dich, cau_hinh, tong_so, so_thanh_cong, so_loi, thoi_gian_ms)
                 VALUES (?, ?, ?, ?, ?, ?, ?)`,
                [
                    `Web Studio (${req.user.username})`,
                    'BatchImageTool_web/outputs',
                    `Engine=${mode} | Filter=${filter} | WM=${watermark || 'none'}`,
                    req.files.length,
                    okCount,
                    failCount,
                    elapsedMs
                ]
            );
        } catch { /* non-blocking NetBeans sync */ }

        await logSecurityEvent({
            userId: req.user.id,
            username: req.user.username,
            role: req.user.role,
            action: 'BATCH_PROCESS_IMAGES',
            ip: getClientIp(req),
            status: 'OK',
            details: `Xuất ${okCount}/${req.files.length} ảnh qua ${mode} (${elapsedMs}ms)`
        });

        res.json({ success: true, files: results, elapsedMs });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Lỗi xử lý ảnh trên server: ' + err.message });
    }
});

/* ==========================================================================
   PERSONAL STORAGE HISTORY (MYSQL + DISK)
   ========================================================================== */

app.get('/api/history', requireDb, xacThuc24h, async (req, res) => {
    try {
        const [rows] = await pool.query(
            'SELECT * FROM web_anh_da_xu_ly WHERE user_id = ? ORDER BY id DESC',
            [req.user.id]
        );
        res.json({ success: true, history: rows });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Lỗi tải kho ảnh: ' + err.message });
    }
});

app.delete('/api/history/:id', requireDb, xacThuc24h, async (req, res) => {
    try {
        const imgId = Number(req.params.id);
        const query = req.user.role === 'ADMIN'
            ? 'SELECT * FROM web_anh_da_xu_ly WHERE id = ?'
            : 'SELECT * FROM web_anh_da_xu_ly WHERE id = ? AND user_id = ?';
        const params = req.user.role === 'ADMIN' ? [imgId] : [imgId, req.user.id];

        const [rows] = await pool.query(query, params);
        if (!rows.length) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy ảnh hoặc bạn không có quyền xóa!' });
        }

        const rel = String(rows[0].duong_dan_luu || '').replace(/^\/+/, '');
        const absFile = path.join(__dirname, rel);
        if (absFile.startsWith(OUTPUTS_DIR) && fs.existsSync(absFile)) {
            fs.unlinkSync(absFile);
        }
        await pool.query('DELETE FROM web_anh_da_xu_ly WHERE id = ?', [imgId]);

        await logSecurityEvent({
            userId: req.user.id,
            username: req.user.username,
            role: req.user.role,
            action: 'DELETE_IMAGE',
            ip: getClientIp(req),
            status: 'OK',
            details: `Xóa ảnh #${imgId} (${rows[0].ten_file_xuat})`
        });
        res.json({ success: true, message: 'Đã xóa vĩnh viễn ảnh khỏi ổ đĩa và MySQL!' });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Lỗi xóa ảnh: ' + err.message });
    }
});

app.delete('/api/history', requireDb, xacThuc24h, async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT duong_dan_luu FROM web_anh_da_xu_ly WHERE user_id = ?', [req.user.id]);
        for (const r of rows) {
            const abs = path.join(__dirname, String(r.duong_dan_luu || '').replace(/^\/+/, ''));
            if (abs.startsWith(OUTPUTS_DIR) && fs.existsSync(abs)) fs.unlinkSync(abs);
        }
        await pool.query('DELETE FROM web_anh_da_xu_ly WHERE user_id = ?', [req.user.id]);
        await logSecurityEvent({
            userId: req.user.id,
            username: req.user.username,
            role: req.user.role,
            action: 'CLEAR_STORAGE',
            ip: getClientIp(req),
            status: 'OK',
            details: `Dọn sạch ${rows.length} ảnh cá nhân`
        });
        res.json({ success: true, deleted: rows.length });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Lỗi dọn kho ảnh: ' + err.message });
    }
});

/* ==========================================================================
   USER PRESETS SYNCED IN MYSQL
   ========================================================================== */

app.get('/api/presets', requireDb, xacThuc24h, async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT id, ten, cau_hinh_json, ngay_tao FROM web_presets WHERE user_id = ? ORDER BY id DESC', [req.user.id]);
        const presets = rows.map(r => {
            let cfg = {};
            try { cfg = JSON.parse(r.cau_hinh_json); } catch { /* ignore */ }
            return { ...cfg, id: 'db_' + r.id, dbId: r.id, name: r.ten };
        });
        res.json({ success: true, presets });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

app.post('/api/presets', requireDb, xacThuc24h, async (req, res) => {
    try {
        const name = String(req.body.name || '').trim().slice(0, 80);
        const config = req.body.config || {};
        if (!name) return res.status(400).json({ success: false, message: 'Tên Preset không được trống!' });
        const [ins] = await pool.query(
            'INSERT INTO web_presets (user_id, ten, cau_hinh_json) VALUES (?, ?, ?)',
            [req.user.id, name, JSON.stringify(config)]
        );
        res.json({ success: true, id: 'db_' + ins.insertId, dbId: ins.insertId });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

app.delete('/api/presets/:id', requireDb, xacThuc24h, async (req, res) => {
    try {
        const raw = String(req.params.id).replace(/^db_/, '');
        await pool.query('DELETE FROM web_presets WHERE id = ? AND user_id = ?', [Number(raw), req.user.id]);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

/* ==========================================================================
   SECURITY OVERVIEW & ADMIN ACCESS CONTROL (RBAC)
   ========================================================================== */

app.get('/api/security/overview', requireDb, xacThuc24h, async (req, res) => {
    try {
        const isAdmin = req.user.role === 'ADMIN';
        const [logs] = isAdmin
            ? await pool.query('SELECT * FROM security_audit_logs ORDER BY id DESC LIMIT 40')
            : await pool.query('SELECT * FROM security_audit_logs WHERE user_id = ? ORDER BY id DESC LIMIT 25', [req.user.id]);

        let users = [];
        if (isAdmin) {
            const [uRows] = await pool.query(`
                SELECT u.id, u.username, u.email, u.role, u.status, u.last_login, u.created_at,
                       COUNT(w.id) AS image_count
                FROM users u
                LEFT JOIN web_anh_da_xu_ly w ON w.user_id = u.id
                GROUP BY u.id
                ORDER BY u.id ASC
            `);
            users = uRows;
        }

        res.json({
            success: true,
            security: {
                authScheme: 'JWT HS256 (Tự động đăng xuất sau 24 giờ)',
                passwordHash: 'bcrypt (10 salt rounds)',
                role: req.user.role,
                status: req.user.status,
                rateLimit: '15 lần sai / 15 phút theo IP',
                headers: ['X-Content-Type-Options', 'X-Frame-Options', 'X-XSS-Protection', 'Referrer-Policy'],
                permissions: RBAC_MATRIX[req.user.role] || RBAC_MATRIX.USER
            },
            auditLogs: logs,
            users
        });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

app.patch('/api/admin/users/:id/role', requireDb, xacThuc24h, yeuCauQuyen('ADMIN'), async (req, res) => {
    try {
        const targetId = Number(req.params.id);
        const role = req.body.role === 'ADMIN' ? 'ADMIN' : 'USER';
        if (targetId === req.user.id && role !== 'ADMIN') {
            return res.status(400).json({ success: false, message: 'Không thể tự hạ quyền ADMIN của chính bạn!' });
        }
        await pool.query('UPDATE users SET role = ? WHERE id = ?', [role, targetId]);
        await logSecurityEvent({
            userId: req.user.id,
            username: req.user.username,
            role: req.user.role,
            action: 'ADMIN_CHANGE_ROLE',
            ip: getClientIp(req),
            status: 'OK',
            details: `Đổi quyền user #${targetId} -> ${role}`
        });
        res.json({ success: true, message: `Đã cập nhật vai trò người dùng #${targetId} thành ${role}` });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

app.patch('/api/admin/users/:id/status', requireDb, xacThuc24h, yeuCauQuyen('ADMIN'), async (req, res) => {
    try {
        const targetId = Number(req.params.id);
        const status = req.body.status === 'LOCKED' ? 'LOCKED' : 'ACTIVE';
        if (targetId === req.user.id && status === 'LOCKED') {
            return res.status(400).json({ success: false, message: 'Không thể tự khóa tài khoản ADMIN đang đăng nhập!' });
        }
        await pool.query('UPDATE users SET status = ? WHERE id = ?', [status, targetId]);
        await logSecurityEvent({
            userId: req.user.id,
            username: req.user.username,
            role: req.user.role,
            action: 'ADMIN_CHANGE_STATUS',
            ip: getClientIp(req),
            status: 'OK',
            details: `Đổi trạng thái user #${targetId} -> ${status}`
        });
        res.json({ success: true, message: `Đã chuyển trạng thái tài khoản #${targetId} sang ${status}` });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

initDatabase().then(ok => {
    if (ok) console.log('✅ MySQL XAMPP (btl_xuly_anh) đã kết nối & khởi tạo đủ bảng.');
    else console.log('⚠️ MySQL XAMPP chưa bật (sẽ tự kết nối lại ngay khi bật MySQL trong XAMPP).');
});

app.listen(PORT, () => {
    console.log(`🌸 SakuraPix Studio Full-Stack Pro đang chạy tại: http://localhost:${PORT}`);
    console.log(`☕ Java NetBeans Bridge: ${fs.existsSync(JAVA_JAR_ABS) ? 'Sẵn sàng (' + JAVA_JAR_REL + ')' : 'Chưa build JAR'}`);
});
