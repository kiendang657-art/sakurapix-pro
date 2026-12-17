/* ==========================================================================
   SakuraPix Studio Pro — Full-Stack + High-Animation Frontend Controller
   Links: Node.js Express • MySQL XAMPP • Java NetBeans (.jar) • VS Code
   Includes: Multi-Layer Canvas FX, 3D Tilt, Ripples, Confetti, 24h Auto-Logout,
             RBAC Access Control, Audit Logs, Pure-JS ZIP & Offline Fallback
   ========================================================================== */

'use strict';

/* ==========================================================================
   1. PURE-JS CORE HELPERS (SHA-256, PRNG, DATAURL, PURE-JS PKZIP)
   ========================================================================== */

function sha256(str) {
    function rr(v, a) { return (v >>> a) | (v << (32 - a)); }
    const m = Math.pow(2, 32);
    const words = [];
    const bytes = new TextEncoder().encode(str);
    const bitLen = bytes.length * 8;
    const hash = [
        0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
        0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19
    ];
    const k = [
        0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
        0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
        0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
        0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
        0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
        0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
        0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
        0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
    ];
    for (let i = 0; i < bytes.length; i++) words[i >> 2] |= bytes[i] << (24 - (i % 4) * 8);
    words[bytes.length >> 2] |= 0x80 << (24 - (bytes.length % 4) * 8);
    const totalWords = (((bytes.length + 8) >> 6) + 1) * 16;
    while (words.length < totalWords - 2) words.push(0);
    words.push(Math.floor(bitLen / m), bitLen >>> 0);

    for (let j = 0; j < words.length; j += 16) {
        const w = words.slice(j, j + 16);
        for (let i = 16; i < 64; i++) {
            const s0 = rr(w[i - 15], 7) ^ rr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
            const s1 = rr(w[i - 2], 17) ^ rr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
            w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
        }
        let [a, b, c, d, e, f, g, h] = hash;
        for (let i = 0; i < 64; i++) {
            const S1 = rr(e, 6) ^ rr(e, 11) ^ rr(e, 25);
            const ch = (e & f) ^ (~e & g);
            const t1 = (h + S1 + ch + k[i] + w[i]) | 0;
            const S0 = rr(a, 2) ^ rr(a, 13) ^ rr(a, 22);
            const maj = (a & b) ^ (a & c) ^ (b & c);
            const t2 = (S0 + maj) | 0;
            h = g; g = f; f = e; e = (d + t1) | 0;
            d = c; c = b; b = a; a = (t1 + t2) | 0;
        }
        hash[0] = (hash[0] + a) | 0; hash[1] = (hash[1] + b) | 0;
        hash[2] = (hash[2] + c) | 0; hash[3] = (hash[3] + d) | 0;
        hash[4] = (hash[4] + e) | 0; hash[5] = (hash[5] + f) | 0;
        hash[6] = (hash[6] + g) | 0; hash[7] = (hash[7] + h) | 0;
    }
    return hash.map(v => (v >>> 0).toString(16).padStart(8, '0')).join('');
}

function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
        a |= 0;
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

function escapeHtml(str) {
    return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function dataUrlToUint8Array(dataUrl) {
    const parts = dataUrl.split(',');
    const bin = atob(parts[1] || '');
    const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return arr;
}

function dataUrlToBlob(dataUrl) {
    const mimeMatch = dataUrl.match(/^data:([^;]+);/);
    const mime = mimeMatch ? mimeMatch[1] : 'image/png';
    return new Blob([dataUrlToUint8Array(dataUrl)], { type: mime });
}

function formatBytes(bytes) {
    if (!bytes || bytes <= 0) return '0 KB';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
}

const CRC32_TABLE = (() => {
    const t = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
        let c = i;
        for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
        t[i] = c >>> 0;
    }
    return t;
})();

function crc32(bytes) {
    let c = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) c = CRC32_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
}

function buildZipBlob(entries) {
    const encoder = new TextEncoder();
    const localParts = [];
    const centralParts = [];
    let offset = 0;
    const now = new Date();
    const dosTime = ((now.getHours() & 0x1f) << 11) | ((now.getMinutes() & 0x3f) << 5) | ((now.getSeconds() >> 1) & 0x1f);
    const dosDate = (((Math.max(1980, now.getFullYear()) - 1980) & 0x7f) << 9) | (((now.getMonth() + 1) & 0x0f) << 5) | (now.getDate() & 0x1f);
    const used = new Set();

    for (const item of entries) {
        let name = item.name.replace(/[<>:"/\\|?*]+/g, '_');
        if (used.has(name)) {
            const dot = name.lastIndexOf('.');
            const stem = dot > 0 ? name.slice(0, dot) : name;
            const ext = dot > 0 ? name.slice(dot) : '';
            let n = 2;
            while (used.has(`${stem}_${n}${ext}`)) n++;
            name = `${stem}_${n}${ext}`;
        }
        used.add(name);

        const nameBytes = encoder.encode(name);
        const data = item.bytes;
        const crc = crc32(data);

        const lh = new Uint8Array(30 + nameBytes.length);
        const lv = new DataView(lh.buffer);
        lv.setUint32(0, 0x04034b50, true);
        lv.setUint16(4, 20, true);
        lv.setUint16(6, 0x0800, true);
        lv.setUint16(10, dosTime, true);
        lv.setUint16(12, dosDate, true);
        lv.setUint32(14, crc, true);
        lv.setUint32(18, data.length, true);
        lv.setUint32(22, data.length, true);
        lv.setUint16(26, nameBytes.length, true);
        lh.set(nameBytes, 30);
        localParts.push(lh, data);

        const ch = new Uint8Array(46 + nameBytes.length);
        const cv = new DataView(ch.buffer);
        cv.setUint32(0, 0x02014b50, true);
        cv.setUint16(4, 20, true);
        cv.setUint16(6, 20, true);
        cv.setUint16(8, 0x0800, true);
        cv.setUint16(12, dosTime, true);
        cv.setUint16(14, dosDate, true);
        cv.setUint32(16, crc, true);
        cv.setUint32(20, data.length, true);
        cv.setUint32(24, data.length, true);
        cv.setUint16(28, nameBytes.length, true);
        cv.setUint32(42, offset, true);
        ch.set(nameBytes, 46);
        centralParts.push(ch);

        offset += lh.length + data.length;
    }

    let centralSize = 0;
    for (const c of centralParts) centralSize += c.length;
    const eocd = new Uint8Array(22);
    const ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(8, entries.length, true);
    ev.setUint16(10, entries.length, true);
    ev.setUint32(12, centralSize, true);
    ev.setUint32(16, offset, true);
    return new Blob([...localParts, ...centralParts, eocd], { type: 'application/zip' });
}

function triggerDownload(blobOrUrl, filename) {
    const a = document.createElement('a');
    let revoke = null;
    if (blobOrUrl instanceof Blob) {
        revoke = URL.createObjectURL(blobOrUrl);
        a.href = revoke;
    } else {
        a.href = blobOrUrl;
    }
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    if (revoke) setTimeout(() => URL.revokeObjectURL(revoke), 3000);
}

/* ==========================================================================
   2. HIGH-ANIMATION ENGINE (PETALS + CONSTELLATION + SPARK TRAIL + CONFETTI + 3D TILT + RIPPLES)
   ========================================================================== */

let fxFull = localStorage.getItem('sakura_fx') !== 'lite';
const fxCanvas = document.getElementById('petal-canvas');
const fxCtx = fxCanvas.getContext('2d');

const mouseState = { x: -999, y: -999, vx: 0, vy: 0, lastX: -999, lastY: -999 };
const petals = [];
const fireflies = [];
const sparks = [];
const confetti = [];

function resizeFxCanvas() {
    fxCanvas.width = window.innerWidth;
    fxCanvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeFxCanvas);
resizeFxCanvas();

for (let i = 0; i < 46; i++) {
    const depth = 0.42 + Math.random() * 0.92;
    petals.push({
        x: Math.random() * fxCanvas.width,
        y: Math.random() * fxCanvas.height,
        size: (5 + Math.random() * 6.5) * depth,
        sy: (0.55 + Math.random() * 0.95) * depth,
        sx: -0.35 + Math.random() * 0.8,
        angle: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.028,
        tumble: Math.random() * Math.PI * 2,
        tumbleSpeed: 0.016 + Math.random() * 0.024,
        alpha: 0.24 + depth * 0.42,
        hue: Math.random() > 0.45 ? '255, 130, 180' : '244, 178, 224'
    });
}

for (let i = 0; i < 34; i++) {
    fireflies.push({
        x: Math.random() * fxCanvas.width,
        y: Math.random() * fxCanvas.height,
        vx: (Math.random() - 0.5) * 0.55,
        vy: (Math.random() - 0.5) * 0.55,
        r: 1.4 + Math.random() * 2.2,
        phase: Math.random() * Math.PI * 2,
        color: i % 3 === 0 ? '147, 51, 234' : i % 3 === 1 ? '236, 63, 125' : '6, 182, 212'
    });
}

function burstConfetti(cx = window.innerWidth / 2, cy = window.innerHeight / 2, count = 48) {
    const colors = ['#ff6b9d', '#ec3f7d', '#9333ea', '#06b6d4', '#fbbf24', '#34d399', '#ffffff'];
    for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
        const speed = 3 + Math.random() * 8.5;
        confetti.push({
            x: cx,
            y: cy,
            vx: Math.cos(ang) * speed,
            vy: Math.sin(ang) * speed - 2.5,
            size: 4 + Math.random() * 5,
            rot: Math.random() * Math.PI * 2,
            vrot: (Math.random() - 0.5) * 0.24,
            life: 1,
            decay: 0.012 + Math.random() * 0.012,
            color: colors[i % colors.length]
        });
    }
}

window.addEventListener('pointermove', e => {
    mouseState.vx = e.clientX - (mouseState.lastX < 0 ? e.clientX : mouseState.lastX);
    mouseState.vy = e.clientY - (mouseState.lastY < 0 ? e.clientY : mouseState.lastY);
    mouseState.x = mouseState.lastX = e.clientX;
    mouseState.y = mouseState.lastY = e.clientY;

    if (fxFull && sparks.length < 55 && Math.hypot(mouseState.vx, mouseState.vy) > 4) {
        sparks.push({
            x: e.clientX + (Math.random() - 0.5) * 10,
            y: e.clientY + (Math.random() - 0.5) * 10,
            vx: (Math.random() - 0.5) * 1.4,
            vy: -0.6 - Math.random() * 1.2,
            size: 2.2 + Math.random() * 3.2,
            life: 1,
            color: Math.random() > 0.4 ? '255, 107, 157' : '168, 85, 247'
        });
    }
});

function drawNotchedPetal(ctx, size) {
    ctx.beginPath();
    ctx.moveTo(0, -size);
    ctx.bezierCurveTo(size * 0.92, -size * 0.82, size * 0.96, size * 0.45, 0, size);
    ctx.bezierCurveTo(-size * 0.96, size * 0.45, -size * 0.92, -size * 0.82, 0, -size);
    ctx.fill();
}

function animateMasterCanvas() {
    fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);

    // Layer 1: Constellation particles + glowing thread connections
    if (fxFull) {
        for (let i = 0; i < fireflies.length; i++) {
            const f = fireflies[i];
            f.x += f.vx;
            f.y += f.vy;
            f.phase += 0.03;
            if (f.x < 0 || f.x > fxCanvas.width) f.vx *= -1;
            if (f.y < 0 || f.y > fxCanvas.height) f.vy *= -1;

            const mdx = f.x - mouseState.x;
            const mdy = f.y - mouseState.y;
            const mdist = Math.hypot(mdx, mdy);
            if (mdist < 140 && mdist > 1) {
                f.x += (mdx / mdist) * 0.9;
                f.y += (mdy / mdist) * 0.9;
            }

            const glowA = 0.25 + 0.35 * Math.sin(f.phase);
            fxCtx.fillStyle = `rgba(${f.color}, ${glowA})`;
            fxCtx.beginPath();
            fxCtx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
            fxCtx.fill();

            for (let j = i + 1; j < fireflies.length; j++) {
                const g = fireflies[j];
                const d = Math.hypot(f.x - g.x, f.y - g.y);
                if (d < 125) {
                    fxCtx.strokeStyle = `rgba(236, 63, 125, ${(1 - d / 125) * 0.14})`;
                    fxCtx.lineWidth = 1;
                    fxCtx.beginPath();
                    fxCtx.moveTo(f.x, f.y);
                    fxCtx.lineTo(g.x, g.y);
                    fxCtx.stroke();
                }
            }
        }
    }

    // Layer 2: 3D-tumbling sakura petals reacting to mouse breeze
    const petalLimit = fxFull ? petals.length : 16;
    for (let i = 0; i < petalLimit; i++) {
        const pt = petals[i];
        const dx = pt.x - mouseState.x;
        const dy = pt.y - mouseState.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 110 && dist > 1) {
            pt.x += (dx / dist) * 1.8;
            pt.y += (dy / dist) * 1.1;
        }
        pt.y += pt.sy;
        pt.x += pt.sx + Math.sin(pt.tumble) * 0.65;
        pt.angle += pt.spin;
        pt.tumble += pt.tumbleSpeed;

        if (pt.y > fxCanvas.height + 24) { pt.y = -24; pt.x = Math.random() * fxCanvas.width; }
        if (pt.x < -24) pt.x = fxCanvas.width + 24;
        if (pt.x > fxCanvas.width + 24) pt.x = -24;

        fxCtx.save();
        fxCtx.translate(pt.x, pt.y);
        fxCtx.rotate(pt.angle);
        fxCtx.scale(1, 0.42 + 0.58 * Math.abs(Math.cos(pt.tumble)));
        fxCtx.fillStyle = `rgba(${pt.hue}, ${pt.alpha})`;
        drawNotchedPetal(fxCtx, pt.size);
        fxCtx.restore();
    }

    // Layer 3: Cursor sparkle trail
    for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.x += s.vx;
        s.y += s.vy;
        s.life -= 0.032;
        if (s.life <= 0) { sparks.splice(i, 1); continue; }
        fxCtx.save();
        fxCtx.translate(s.x, s.y);
        fxCtx.rotate(s.life * 4);
        fxCtx.fillStyle = `rgba(${s.color}, ${s.life * 0.78})`;
        const r = s.size * s.life;
        fxCtx.beginPath();
        fxCtx.moveTo(0, -r * 1.5);
        fxCtx.lineTo(r * 0.6, 0);
        fxCtx.lineTo(0, r * 1.5);
        fxCtx.lineTo(-r * 0.6, 0);
        fxCtx.closePath();
        fxCtx.fill();
        fxCtx.restore();
    }

    // Layer 4: Celebratory confetti burst
    for (let i = confetti.length - 1; i >= 0; i--) {
        const c = confetti[i];
        c.x += c.vx;
        c.y += c.vy;
        c.vy += 0.19;
        c.vx *= 0.985;
        c.rot += c.vrot;
        c.life -= c.decay;
        if (c.life <= 0) { confetti.splice(i, 1); continue; }
        fxCtx.save();
        fxCtx.globalAlpha = c.life;
        fxCtx.translate(c.x, c.y);
        fxCtx.rotate(c.rot);
        fxCtx.fillStyle = c.color;
        fxCtx.fillRect(-c.size / 2, -c.size * 0.35, c.size, c.size * 0.7);
        fxCtx.restore();
    }

    requestAnimationFrame(animateMasterCanvas);
}
animateMasterCanvas();

/* Global Magnetic Ripple on every .btn click */
document.addEventListener('click', e => {
    const btn = e.target.closest('.btn');
    if (!btn || btn.disabled) return;
    const rect = btn.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height);
    const ripple = document.createElement('span');
    ripple.className = 'btn-ripple';
    ripple.style.width = ripple.style.height = size + 'px';
    ripple.style.left = (e.clientX - rect.left - size / 2) + 'px';
    ripple.style.top = (e.clientY - rect.top - size / 2) + 'px';
    btn.appendChild(ripple);
    setTimeout(() => ripple.remove(), 680);
});

/* Global 3D Perspective Tilt + Specular Spotlight for [data-tilt] elements */
document.addEventListener('pointermove', e => {
    if (!fxFull) return;
    const card = e.target.closest('[data-tilt]');
    if (!card) return;
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const rx = ((y / rect.height) - 0.5) * -9;
    const ry = ((x / rect.width) - 0.5) * 9;
    card.style.setProperty('--mx', x + 'px');
    card.style.setProperty('--my', y + 'px');
    card.style.transform = `perspective(850px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-3px)`;
});

document.addEventListener('pointerout', e => {
    const card = e.target.closest('[data-tilt]');
    if (card && !card.contains(e.relatedTarget)) {
        card.style.transform = '';
    }
});

function toggleFxMode() {
    fxFull = !fxFull;
    localStorage.setItem('sakura_fx', fxFull ? 'full' : 'lite');
    const icon = fxFull ? '✨' : '🌸';
    const b1 = document.getElementById('btn-fx');
    const b2 = document.getElementById('btn-fx-landing');
    if (b1) b1.innerText = icon;
    if (b2) b2.innerText = icon;
    showToast(fxFull ? 'Đã bật chế độ Animation Tối Đa (Full FX)' : 'Đã chuyển sang chế độ Animation nhẹ');
}

function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('sakura_theme', theme);
    const icon = theme === 'dark' ? '☀️' : '🌙';
    const b1 = document.getElementById('btn-theme');
    const b2 = document.getElementById('btn-theme-landing');
    if (b1) b1.innerText = icon;
    if (b2) b2.innerText = icon;
}

function toggleTheme() {
    const cur = document.documentElement.getAttribute('data-theme') || 'light';
    applyTheme(cur === 'dark' ? 'light' : 'dark');
}

/* Toasts, Lightbox & Confirm */
function showToast(message, type = 'info') {
    const box = document.getElementById('toast-container');
    if (!box) return;
    const icon = type === 'success' ? '✨' : type === 'error' ? '⚠️' : '🌸';
    const el = document.createElement('div');
    el.className = 'toast ' + type;
    el.innerHTML = `<span>${icon}</span><span>${escapeHtml(message)}</span>`;
    box.appendChild(el);
    setTimeout(() => {
        el.style.opacity = '0';
        el.style.transform = 'translateX(32px)';
        el.style.transition = 'all 0.28s ease';
        setTimeout(() => el.remove(), 300);
    }, 3600);
}

let confirmResolver = null;
function showConfirm(title, text) {
    document.getElementById('confirm-title').innerText = title;
    document.getElementById('confirm-text').innerText = text;
    document.getElementById('confirm-modal').classList.remove('hidden');
    return new Promise(resolve => { confirmResolver = resolve; });
}
function resolveConfirm(ok) {
    document.getElementById('confirm-modal').classList.add('hidden');
    if (confirmResolver) {
        const fn = confirmResolver;
        confirmResolver = null;
        fn(ok);
    }
}
function openLightbox(src, title, subtitle, downloadName) {
    document.getElementById('lb-img').src = src;
    document.getElementById('lb-title').innerText = title;
    document.getElementById('lb-sub').innerText = subtitle || '';
    const dl = document.getElementById('lb-download');
    dl.href = src;
    dl.download = downloadName || 'sakurapix_image.png';
    document.getElementById('lightbox-modal').classList.remove('hidden');
}
function closeLightbox() { document.getElementById('lightbox-modal').classList.add('hidden'); }
document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { closeLightbox(); resolveConfirm(false); }
});

/* ==========================================================================
   3. SYSTEM HEALTH & HYBRID API CONNECTOR (NODE.JS + MYSQL + JAVA NETBEANS)
   ========================================================================== */

let systemHealth = {
    serverOnline: false,
    mysql: false,
    javaJarReady: false,
    nodeVersion: '',
    stats: { totalUsers: 0, totalWebImages: 0, netbeansBatches: 0 }
};

function isBackendFullReady() {
    return systemHealth.serverOnline && systemHealth.mysql;
}

async function refreshSystemHealth(announce = false) {
    try {
        if (window.location.protocol === 'file:') throw new Error('file://');
        const r = await fetch('/api/system/status', { cache: 'no-store' });
        const d = await r.json();
        if (!d.success) throw new Error('offline');
        systemHealth = {
            serverOnline: true,
            mysql: Boolean(d.mysql),
            javaJarReady: Boolean(d.javaJarReady),
            nodeVersion: d.nodeVersion || 'Node.js',
            stats: d.stats || { totalUsers: 0, totalWebImages: 0, netbeansBatches: 0 }
        };
    } catch {
        systemHealth = {
            serverOnline: false,
            mysql: false,
            javaJarReady: false,
            nodeVersion: 'Offline Fallback',
            stats: { totalUsers: 2, totalWebImages: 0, netbeansBatches: 0 }
        };
    }
    paintSystemStatusUI();
    if (announce) {
        showToast(
            isBackendFullReady()
                ? 'Đã liên kết đầy đủ Node.js + MySQL XAMPP + Java NetBeans!'
                : 'Đang chạy chế độ dự phòng trình duyệt (bật XAMPP MySQL & Node để lưu MySQL)',
            isBackendFullReady() ? 'success' : 'info'
        );
    }
}

function paintSystemStatusUI() {
    const setPill = (id, text, ok) => {
        const el = document.getElementById(id);
        if (!el) return;
        el.innerText = (ok ? '● ' : '○ ') + text;
        el.classList.toggle('warn', !ok);
    };

    setPill('pill-node', systemHealth.serverOnline ? `Node ${systemHealth.nodeVersion}` : 'Node: Offline', systemHealth.serverOnline);
    setPill('pill-mysql', systemHealth.mysql ? 'MySQL XAMPP: OK' : 'MySQL: Dự phòng IDB', systemHealth.mysql);
    setPill('pill-java', systemHealth.javaJarReady ? 'Java NetBeans: Ready' : 'Java: Canvas mode', systemHealth.javaJarReady);

    const heroDot = document.getElementById('hero-status-dot');
    const heroText = document.getElementById('hero-status-text');
    if (heroDot && heroText) {
        heroDot.classList.toggle('warn', !isBackendFullReady());
        if (isBackendFullReady()) {
            heroText.innerText = 'Đã liên kết trực tiếp Node.js + MySQL XAMPP + Java NetBeans Bridge';
        } else if (systemHealth.serverOnline) {
            heroText.innerText = 'Node.js đang chạy • Hãy bật MySQL trong XAMPP để đồng bộ CSDL btl_xuly_anh';
        } else {
            heroText.innerText = 'Chế độ Web Thuần Dự Phòng — Bật START_ALL / chạy ngầm để nối Node + MySQL';
        }
    }

    const hn = document.getElementById('hero-node-state');
    const hm = document.getElementById('hero-mysql-state');
    const hj = document.getElementById('hero-java-state');
    if (hn) hn.innerText = systemHealth.serverOnline ? `Online (${systemHealth.nodeVersion})` : 'Chế độ trình duyệt';
    if (hm) hm.innerText = systemHealth.mysql ? 'Đã nối btl_xuly_anh' : 'Dự phòng IndexedDB';
    if (hj) hj.innerText = systemHealth.javaJarReady ? 'BatchImageCore.jar OK' : 'HTML5 Canvas Engine';

    const dn = document.getElementById('dash-node-info');
    const dm = document.getElementById('dash-mysql-info');
    const dj = document.getElementById('dash-java-info');
    const db = document.getElementById('dash-nb-batches');
    if (dn) dn.innerText = systemHealth.serverOnline ? `Đang chạy (${systemHealth.nodeVersion})` : 'Offline (Fallback Web)';
    if (dm) dm.innerText = systemHealth.mysql ? `Kết nối btl_xuly_anh (${systemHealth.stats.totalUsers} users)` : 'Chưa bật MySQL XAMPP (dùng IDB)';
    if (dj) dj.innerText = systemHealth.javaJarReady ? 'BatchImageCore.jar sẵn sàng' : 'Chưa kết nối server Node';
    if (db) db.innerText = systemHealth.mysql ? `${systemHealth.stats.netbeansBatches} phiên đồng bộ NetBeans` : 'Sẵn sàng khi bật XAMPP';

    const smt = document.getElementById('side-mode-title');
    const smd = document.getElementById('side-mode-desc');
    if (smt && smd) {
        if (isBackendFullReady()) {
            smt.innerText = '🔗 Full-Stack Đang Nối';
            smd.innerText = 'Node.js + MySQL XAMPP (btl_xuly_anh) + Java NetBeans (.jar) đang hoạt động đồng bộ.';
        } else {
            smt.innerText = '⚡ Chế Độ Dự Phòng Web';
            smd.innerText = 'Đang xử lý ảnh cục bộ bằng Canvas + IndexedDB. Bật XAMPP MySQL & Node để ghi CSDL.';
        }
    }
}

async function apiFetch(url, options = {}) {
    const headers = { ...(options.headers || {}) };
    if (currentSession?.token) headers.Authorization = 'Bearer ' + currentSession.token;
    const r = await fetch(url, { ...options, headers });
    const data = await r.json().catch(() => ({ success: false, message: 'Phản hồi không hợp lệ' }));
    if ((r.status === 401 || r.status === 403) && data.expired) {
        showToast(data.message || 'Phiên 24h đã hết hạn — tự động đăng xuất!', 'error');
        logout(true);
        throw new Error(data.message || 'SESSION_EXPIRED');
    }
    return { ok: r.ok, status: r.status, data };
}

/* ==========================================================================
   4. OFFLINE INDEXEDDB FALLBACK STORAGE (FOR FILE:// OR MYSQL-OFF MODE)
   ========================================================================== */

const IDB_NAME = 'SakuraPixProFallbackDB';
let idbConnPromise = null;
let memFallback = [];

function openIDB() {
    if (idbConnPromise) return idbConnPromise;
    idbConnPromise = new Promise(resolve => {
        try {
            if (!window.indexedDB) return resolve(null);
            const req = indexedDB.open(IDB_NAME, 1);
            req.onupgradeneeded = e => {
                const db = e.target.result;
                if (!db.objectStoreNames.contains('history')) {
                    const st = db.createObjectStore('history', { keyPath: 'id', autoIncrement: true });
                    st.createIndex('userId', 'userId', { unique: false });
                }
            };
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => resolve(null);
        } catch { resolve(null); }
    });
    return idbConnPromise;
}

async function idbAdd(rec) {
    const db = await openIDB();
    if (!db) { rec.id = Date.now() + Math.floor(Math.random() * 999); memFallback.unshift(rec); return rec.id; }
    return new Promise((res, rej) => {
        const tx = db.transaction('history', 'readwrite');
        const req = tx.objectStore('history').add(rec);
        req.onsuccess = () => res(req.result);
        req.onerror = () => rej(req.error);
    });
}

async function idbList(userId) {
    const db = await openIDB();
    if (!db) return memFallback.filter(x => x.userId === userId);
    return new Promise(res => {
        const tx = db.transaction('history', 'readonly');
        const req = tx.objectStore('history').index('userId').getAll(userId);
        req.onsuccess = () => res((req.result || []).sort((a, b) => b.id - a.id));
        req.onerror = () => res([]);
    });
}

async function idbDelete(id) {
    const db = await openIDB();
    if (!db) { memFallback = memFallback.filter(x => x.id !== id); return; }
    return new Promise(res => {
        const tx = db.transaction('history', 'readwrite');
        tx.objectStore('history').delete(id);
        tx.oncomplete = () => res();
        tx.onerror = () => res();
    });
}

/* ==========================================================================
   5. AUTHENTICATION, ANIMATED LOGIN PORTAL & 24H AUTO-LOGOUT RING
   ========================================================================== */

const SESSION_KEY = 'sakurapix_pro_session_v3';
const LOCAL_USERS_KEY = 'sakurapix_pro_local_users';
const LOCAL_AUDIT_KEY = 'sakurapix_pro_local_audit';
let currentSession = null;
let sessionTimerId = null;

function loadLocalUsers() {
    let list = [];
    try { list = JSON.parse(localStorage.getItem(LOCAL_USERS_KEY) || '[]'); } catch { list = []; }
    
    if (!list.some(u => u.username === 'demo')) {
        list.push({ id: 2, username: 'demo', email: 'demo@sakurapix.vn', passwordHash: sha256('1234'), role: 'USER', status: 'ACTIVE', last_login: new Date().toISOString() });
    }
    localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(list));
    return list;
}

function appendLocalAudit(action, status, details) {
    let logs = [];
    try { logs = JSON.parse(localStorage.getItem(LOCAL_AUDIT_KEY) || '[]'); } catch { logs = []; }
    logs.unshift({
        id: Date.now(),
        username: currentSession?.username || 'guest',
        role: currentSession?.role || 'GUEST',
        action,
        trang_thai: status,
        chi_tiet: details,
        thoi_gian: new Date().toISOString()
    });
    localStorage.setItem(LOCAL_AUDIT_KEY, JSON.stringify(logs.slice(0, 35)));
}

function goToAuth() {
    document.getElementById('landing-screen').classList.add('hidden');
    document.getElementById('auth-screen').classList.remove('hidden');
    const portal = document.getElementById('auth-portal');
    portal.classList.remove('auth-unlocked', 'auth-shake');
    document.getElementById('auth-shield-icon').innerText = '🔐';
    const u = localStorage.getItem('saved_username');
    if (u) document.getElementById('login-user').value = u;
}

function backToLanding() {
    document.getElementById('auth-screen').classList.add('hidden');
    document.getElementById('landing-screen').classList.remove('hidden');
}

function switchAuth(tab) {
    document.getElementById('auth-msg').innerText = '';
    const bar = document.getElementById('auth-tabs-bar');
    bar.classList.toggle('reg-active', tab === 'register');
    document.getElementById('tab-login').classList.toggle('active', tab === 'login');
    document.getElementById('tab-register').classList.toggle('active', tab === 'register');
    document.getElementById('form-login').classList.toggle('hidden', tab !== 'login');
    document.getElementById('form-register').classList.toggle('hidden', tab !== 'register');
}

function triggerAuthFailAnim(msg) {
    const portal = document.getElementById('auth-portal');
    document.getElementById('auth-msg').innerText = msg;
    portal.classList.remove('auth-shake');
    void portal.offsetWidth;
    portal.classList.add('auth-shake');
    showToast(msg, 'error');
}

function completeAuthAnimationAndEnter(session) {
    currentSession = session;
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    localStorage.setItem('saved_username', session.username);

    const portal = document.getElementById('auth-portal');
    const shield = document.getElementById('auth-shield-icon');
    if (portal && !document.getElementById('auth-screen').classList.contains('hidden')) {
        portal.classList.add('auth-unlocked');
        if (shield) shield.innerText = '🔓';
        const r = portal.getBoundingClientRect();
        burstConfetti(r.left + r.width / 2, r.top + 80, 56);
        setTimeout(() => enterWorkspace(), 520);
    } else {
        burstConfetti(window.innerWidth / 2, window.innerHeight / 3, 56);
        enterWorkspace();
    }
}

async function handleRegister() {
    const username = document.getElementById('reg-user').value.trim();
    const email = document.getElementById('reg-email').value.trim();
    const password = document.getElementById('reg-pass').value;
    if (!username || !email || !password) return triggerAuthFailAnim('Vui lòng nhập đầy đủ Tên đăng nhập, Email và Mật khẩu!');
    if (password.length < 4) return triggerAuthFailAnim('Mật khẩu cần tối thiểu 4 ký tự!');

    if (isBackendFullReady()) {
        try {
            const { ok, data } = await apiFetch('/api/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, email, password })
            });
            if (!ok || !data.success) return triggerAuthFailAnim(data.message || 'Đăng ký thất bại!');
            showToast('Đăng ký MySQL thành công! Đã cấp phiên 24h.', 'success');
            completeAuthAnimationAndEnter({
                mode: 'MYSQL',
                userId: data.userId,
                username: data.username,
                email: data.email,
                role: data.role || 'USER',
                status: 'ACTIVE',
                token: data.token,
                expiresAt: data.expiresAt
            });
            return;
        } catch (err) {
            return triggerAuthFailAnim('Lỗi kết nối server: ' + err.message);
        }
    }

    // Offline fallback
    const users = loadLocalUsers();
    if (users.some(u => u.username.toLowerCase() === username.toLowerCase() || u.email.toLowerCase() === email.toLowerCase())) {
        return triggerAuthFailAnim('Tên đăng nhập hoặc Email đã tồn tại!');
    }
    const newUser = {
        id: users.reduce((m, u) => Math.max(m, u.id), 0) + 1,
        username,
        email,
        passwordHash: sha256(password),
        role: 'USER',
        status: 'ACTIVE',
        last_login: new Date().toISOString()
    };
    users.push(newUser);
    localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(users));
    const expiresAt = Date.now() + 24 * 60 * 60 * 1000;
    appendLocalAudit('REGISTER_ACCOUNT', 'OK', `Tạo tài khoản cục bộ ${username}`);
    showToast('Đăng ký thành công (Chế độ dự phòng trình duyệt)!', 'success');
    completeAuthAnimationAndEnter({
        mode: 'LOCAL',
        userId: newUser.id,
        username: newUser.username,
        email: newUser.email,
        role: newUser.role,
        status: 'ACTIVE',
        token: sha256(username + expiresAt),
        expiresAt
    });
}

async function handleLogin(overrideUser = null, overridePass = null) {
    const username = (overrideUser !== null ? overrideUser : document.getElementById('login-user').value).trim();
    const password = overridePass !== null ? overridePass : document.getElementById('login-pass').value;
    if (!username || !password) return triggerAuthFailAnim('Vui lòng nhập Tên đăng nhập và Mật khẩu!');

    if (isBackendFullReady()) {
        try {
            const { ok, data } = await apiFetch('/api/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password })
            });
            if (!ok || !data.success) return triggerAuthFailAnim(data.message || 'Đăng nhập thất bại!');
            showToast(`Xác thực thành công • Vai trò ${data.role} (Phiên 24h)`, 'success');
            completeAuthAnimationAndEnter({
                mode: 'MYSQL',
                userId: data.userId,
                username: data.username,
                email: data.email,
                role: data.role || 'USER',
                status: data.status || 'ACTIVE',
                token: data.token,
                expiresAt: data.expiresAt
            });
            return;
        } catch (err) {
            return triggerAuthFailAnim('Lỗi máy chủ: ' + err.message);
        }
    }

    // Offline fallback
    const users = loadLocalUsers();
    const u = users.find(x => x.username.toLowerCase() === username.toLowerCase() || x.email.toLowerCase() === username.toLowerCase());
    if (!u) return triggerAuthFailAnim('Tài khoản không tồn tại!');
    if (u.status === 'LOCKED') return triggerAuthFailAnim('Tài khoản đang bị khóa bởi ADMIN!');
    if (u.passwordHash !== sha256(password)) return triggerAuthFailAnim('Mật khẩu không chính xác!');
    u.last_login = new Date().toISOString();
    localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(users));
    const expiresAt = Date.now() + 24 * 60 * 60 * 1000;
    showToast(`Đăng nhập thành công (${u.role}) • Phiên 24h`, 'success');
    const sess = {
        mode: 'LOCAL',
        userId: u.id,
        username: u.username,
        email: u.email,
        role: u.role,
        status: u.status,
        token: sha256(u.username + expiresAt),
        expiresAt
    };
    currentSession = sess;
    appendLocalAudit('LOGIN_SUCCESS', 'OK', 'Đăng nhập phiên 24h (Offline fallback)');
    completeAuthAnimationAndEnter(sess);
}

function quickLoginRole() {
    handleLogin('demo', '1234');
}

async function handleChangePassword() {
    const oldPassword = document.getElementById('cp-old').value;
    const newPassword = document.getElementById('cp-new').value;
    if (newPassword.length < 4) return showToast('Mật khẩu mới cần tối thiểu 4 ký tự!', 'error');

    if (isBackendFullReady() && currentSession?.mode === 'MYSQL') {
        const { ok, data } = await apiFetch('/api/change-password', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ oldPassword, newPassword })
        });
        if (!ok || !data.success) return showToast(data.message || 'Đổi mật khẩu thất bại!', 'error');
        document.getElementById('cp-old').value = '';
        document.getElementById('cp-new').value = '';
        showToast(data.message, 'success');
        loadSecurityOverview();
        return;
    }

    const users = loadLocalUsers();
    const u = users.find(x => x.id === currentSession.userId);
    if (!u || u.passwordHash !== sha256(oldPassword)) return showToast('Mật khẩu hiện tại không đúng!', 'error');
    u.passwordHash = sha256(newPassword);
    localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(users));
    document.getElementById('cp-old').value = '';
    document.getElementById('cp-new').value = '';
    appendLocalAudit('CHANGE_PASSWORD', 'OK', 'Đổi mật khẩu tài khoản');
    showToast('Đã cập nhật mật khẩu thành công!', 'success');
    loadSecurityOverview();
}

function enterWorkspace() {
    if (!currentSession || Date.now() >= currentSession.expiresAt) {
        logout(true);
        return;
    }
    document.getElementById('landing-screen').classList.add('hidden');
    document.getElementById('auth-screen').classList.add('hidden');
    document.getElementById('app-screen').classList.remove('hidden');
    fxCanvas.style.opacity = '0.42';

    const uname = currentSession.username;
    const role = currentSession.role || 'USER';
    const initial = uname.charAt(0).toUpperCase();

    document.getElementById('display-username').innerText = uname;
    document.getElementById('nav-avatar').innerText = initial;
    document.getElementById('prof-avatar').innerText = initial;
    document.getElementById('prof-name').innerText = uname;
    document.getElementById('prof-username').innerText = uname;
    document.getElementById('prof-email').innerText = currentSession.email;
    document.getElementById('prof-id').innerText = '#' + currentSession.userId;
    document.getElementById('stat-role-display').innerText = role;

    for (const bid of ['nav-role-badge', 'prof-role-badge']) {
        const el = document.getElementById(bid);
        if (el) {
            el.innerText = role;
            el.classList.toggle('user-role', role !== 'ADMIN');
        }
    }
    const expDate = new Date(currentSession.expiresAt).toLocaleString('vi-VN');
    const expEl = document.getElementById('prof-expire-at');
    if (expEl) expEl.innerText = expDate;

    initSampleGalleryUI();
    loadPresets();
    startSessionTimer(currentSession.expiresAt);
    loadHistoryAndStats();
    loadSecurityOverview();
    switchPage('home');
}

function startSessionTimer(expiresAt) {
    if (sessionTimerId) clearInterval(sessionTimerId);
    const totalMs = 24 * 60 * 60 * 1000;
    const ringCirc = 2 * Math.PI * 36; // 226.19

    const tick = () => {
        const diff = expiresAt - Date.now();
        if (diff <= 0) {
            clearInterval(sessionTimerId);
            showToast('Phiên đăng nhập 24 giờ đã hết hạn! Hệ thống tự động đăng xuất.', 'error');
            logout(true);
            return;
        }
        const h = String(Math.floor(diff / 3600000)).padStart(2, '0');
        const m = String(Math.floor((diff % 3600000) / 60000)).padStart(2, '0');
        const s = String(Math.floor((diff % 60000) / 1000)).padStart(2, '0');
        const str = `${h}:${m}:${s}`;
        document.getElementById('countdown-timer').innerText = '⏳ ' + str;
        const pt = document.getElementById('prof-timer');
        if (pt) pt.innerText = str;
        const st = document.getElementById('stat-session-left');
        if (st) st.innerText = str;

        const ring = document.getElementById('session-ring-fg');
        if (ring) {
            const pct = Math.max(0, Math.min(1, diff / totalMs));
            ring.style.strokeDashoffset = (ringCirc * (1 - pct)).toFixed(2);
        }
    };
    tick();
    sessionTimerId = setInterval(tick, 1000);
}

async function logout(silent = false) {
    if (!silent && isBackendFullReady() && currentSession?.mode === 'MYSQL') {
        apiFetch('/api/logout', { method: 'POST' }).catch(() => {});
    }
    localStorage.removeItem(SESSION_KEY);
    currentSession = null;
    if (sessionTimerId) clearInterval(sessionTimerId);
    fxCanvas.style.opacity = '1';
    document.getElementById('app-screen').classList.add('hidden');
    document.getElementById('landing-screen').classList.add('hidden');
    document.getElementById('auth-screen').classList.remove('hidden');
    const portal = document.getElementById('auth-portal');
    if (portal) portal.classList.remove('auth-unlocked');
    document.getElementById('auth-shield-icon').innerText = '🔐';
    if (!silent) {
        document.getElementById('auth-msg').innerText = 'Đã đăng xuất an toàn. Phiên JWT cũ đã được thu hồi trên máy khách!';
        showToast('Đã đăng xuất khỏi SakuraPix Studio');
    }
}

/* ==========================================================================
   6. SECURITY OVERVIEW & RBAC ACCESS CONTROL MANAGEMENT
   ========================================================================== */

async function loadSecurityOverview() {
    if (!currentSession) return;
    let permissions = [];
    let auditLogs = [];
    let users = [];

    if (isBackendFullReady() && currentSession.mode === 'MYSQL') {
        try {
            const { ok, data } = await apiFetch('/api/security/overview');
            if (ok && data.success) {
                permissions = data.security.permissions || [];
                auditLogs = data.auditLogs || [];
                users = data.users || [];
            }
        } catch { /* handled */ }
    } else {
        const isAdmin = currentSession.role === 'ADMIN';
        permissions = [
            { label: 'Xử lý & đóng dấu ảnh hàng loạt (Canvas Pro)', allowed: true },
            { label: 'Quản lý & tải ZIP kho ảnh cá nhân', allowed: true },
            { label: 'Gọi lõi Java NetBeans (.jar) — cần bật Node.js', allowed: false },
            { label: 'Xem toàn bộ Nhật ký Bảo mật hệ thống', allowed: isAdmin },
            { label: 'Quản trị phân quyền ADMIN/USER & Khóa tài khoản', allowed: isAdmin }
        ];
        try { auditLogs = JSON.parse(localStorage.getItem(LOCAL_AUDIT_KEY) || '[]'); } catch { auditLogs = []; }
        if (isAdmin) users = loadLocalUsers();
    }

    const permWrap = document.getElementById('rbac-perm-list');
    if (permWrap) {
        permWrap.innerHTML = permissions.map(p => `
            <div class="perm-item">
                <span>${escapeHtml(p.label)}</span>
                <span class="perm-badge ${p.allowed ? 'ok' : 'no'}">${p.allowed ? '✓ ĐƯỢC CẤP' : '✕ GIỚI HẠN'}</span>
            </div>
        `).join('');
    }

    const logBody = document.getElementById('audit-log-tbody');
    if (logBody) {
        logBody.innerHTML = auditLogs.length
            ? auditLogs.map(l => `
                <tr>
                    <td style="white-space:nowrap">${new Date(l.thoi_gian).toLocaleString('vi-VN')}</td>
                    <td><b>${escapeHtml(l.username || '-')}</b> <span style="font-size:10.5px;color:var(--text-muted)">(${escapeHtml(l.role || '')})</span></td>
                    <td><code>${escapeHtml(l.action)}</code></td>
                    <td><span class="audit-pill ${escapeHtml(l.trang_thai)}">${escapeHtml(l.trang_thai)}</span></td>
                    <td style="color:var(--text-secondary)">${escapeHtml(l.chi_tiet || '')}</td>
                </tr>`).join('')
            : '<tr><td colspan="5" style="text-align:center;color:var(--text-muted);padding:18px">Chưa có bản ghi nhật ký nào.</td></tr>';
    }

    const adminPanel = document.getElementById('admin-users-panel');
    const adminBody = document.getElementById('admin-users-tbody');
    if (adminPanel && adminBody) {
        const isAdmin = currentSession.role === 'ADMIN';
        adminPanel.classList.toggle('hidden', !isAdmin);
        if (isAdmin) {
            adminBody.innerHTML = users.map(u => `
                <tr>
                    <td>#${u.id}</td>
                    <td><b>${escapeHtml(u.username)}</b></td>
                    <td>${escapeHtml(u.email)}</td>
                    <td><span class="role-badge ${u.role === 'ADMIN' ? '' : 'user-role'}">${escapeHtml(u.role)}</span></td>
                    <td><span class="audit-pill ${u.status === 'ACTIVE' ? 'OK' : 'DENIED'}">${escapeHtml(u.status)}</span></td>
                    <td>${u.image_count ?? '-'}</td>
                    <td style="white-space:nowrap">${u.last_login ? new Date(u.last_login).toLocaleString('vi-VN') : 'Chưa đăng nhập'}</td>
                    <td style="white-space:nowrap">
                        <button type="button" class="btn btn-soft btn-sm" onclick="adminToggleRole(${u.id}, '${u.role === 'ADMIN' ? 'USER' : 'ADMIN'}')">
                            ${u.role === 'ADMIN' ? 'Hạ USER' : 'Lên ADMIN'}
                        </button>
                        <button type="button" class="btn ${u.status === 'ACTIVE' ? 'btn-danger' : 'btn-primary'} btn-sm" onclick="adminToggleStatus(${u.id}, '${u.status === 'ACTIVE' ? 'LOCKED' : 'ACTIVE'}')">
                            ${u.status === 'ACTIVE' ? '🔒 Khóa' : '🔓 Mở'}
                        </button>
                    </td>
                </tr>
            `).join('');
        }
    }
}

async function adminToggleRole(userId, newRole) {
    if (isBackendFullReady() && currentSession.mode === 'MYSQL') {
        const { ok, data } = await apiFetch(`/api/admin/users/${userId}/role`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ role: newRole })
        });
        showToast(data.message || (ok ? 'Đã đổi vai trò' : 'Lỗi đổi vai trò'), ok ? 'success' : 'error');
        loadSecurityOverview();
        return;
    }
    const users = loadLocalUsers();
    const u = users.find(x => x.id === userId);
    if (u) {
        u.role = newRole;
        localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(users));
        appendLocalAudit('ADMIN_CHANGE_ROLE', 'OK', `Đổi quyền #${userId} -> ${newRole}`);
        showToast(`Đã đổi vai trò #${userId} thành ${newRole}`, 'success');
        loadSecurityOverview();
    }
}

async function adminToggleStatus(userId, newStatus) {
    if (isBackendFullReady() && currentSession.mode === 'MYSQL') {
        const { ok, data } = await apiFetch(`/api/admin/users/${userId}/status`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: newStatus })
        });
        showToast(data.message || (ok ? 'Đã cập nhật trạng thái' : 'Lỗi cập nhật'), ok ? 'success' : 'error');
        loadSecurityOverview();
        return;
    }
    const users = loadLocalUsers();
    const u = users.find(x => x.id === userId);
    if (u) {
        u.status = newStatus;
        localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(users));
        appendLocalAudit('ADMIN_CHANGE_STATUS', 'OK', `Đổi trạng thái #${userId} -> ${newStatus}`);
        showToast(`Đã chuyển tài khoản #${userId} sang ${newStatus}`, 'success');
        loadSecurityOverview();
    }
}

/* ==========================================================================
   7. 200 PROCEDURAL ARTWORK GALLERY
   ========================================================================== */

const SAMPLE_CATEGORIES = [
    { id: 'ALL', label: 'Tất cả (200)' },
    { id: 'FUJI', label: '🗻 Hoàng Hôn Phú Sĩ' },
    { id: 'OCEAN', label: '🌊 Sóng Biển Pastel' },
    { id: 'AURORA', label: '🌌 Cực Quang Đêm' },
    { id: 'SAKURA', label: '🌸 Vườn Anh Đào' },
    { id: 'BAUHAUS', label: '🎨 Trừu Tượng Bauhaus' },
    { id: 'LAVENDER', label: '🪻 Đồi Oải Hương' },
    { id: 'NEON', label: '🌆 Đô Thị Neon' },
    { id: 'MIST', label: '☁️ Bình Minh Sương Mù' }
];

const SAMPLE_ITEMS = [];
for (let i = 1; i <= 200; i++) {
    const cat = SAMPLE_CATEGORIES[1 + ((i - 1) % 8)];
    const cname = cat.label.replace(/^[^ ]+ /, '');
    SAMPLE_ITEMS.push({ id: i, category: cat.id, categoryName: cname, title: `${cname} #${String(i).padStart(3, '0')}` });
}

const sampleThumbCache = new Map();
let activeSampleCategory = 'ALL';
let currentSamplePage = 1;

function drawArtworkToCanvas(cv, id) {
    const w = cv.width, h = cv.height;
    const ctx = cv.getContext('2d');
    const rng = mulberry32(id * 2654435761);
    const styleIdx = (id - 1) % 8;

    const skyPalettes = [
        ['#ff5e8e', '#ff9ebb', '#ffd8be'],
        ['#4facfe', '#8fd3f4', '#fbc2eb'],
        ['#0f172a', '#312e81', '#0d9488'],
        ['#ffd1dc', '#ffe6f0', '#fff8fa'],
        ['#fef3c7', '#fde68a', '#fbcfe8'],
        ['#4c1d95', '#a855f7', '#f9a8d4'],
        ['#111827', '#4c1d95', '#ec4899'],
        ['#c7d2fe', '#fbcfe8', '#fef3c7']
    ];
    const pal = skyPalettes[styleIdx];
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, pal[0]);
    sky.addColorStop(0.55, pal[1]);
    sky.addColorStop(1, pal[2]);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    if (styleIdx === 2 || styleIdx === 6) {
        for (let s = 0; s < 55; s++) {
            ctx.fillStyle = `rgba(255,255,255,${0.25 + rng() * 0.7})`;
            ctx.beginPath();
            ctx.arc(rng() * w, rng() * h * 0.62, 0.8 + rng() * 1.8, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    const sunX = w * (0.2 + rng() * 0.6);
    const sunY = h * (0.18 + rng() * 0.22);
    const sunR = 32 + rng() * 28;
    const glow = ctx.createRadialGradient(sunX, sunY, sunR * 0.2, sunX, sunY, sunR * 2.6);
    glow.addColorStop(0, 'rgba(255,255,255,0.92)');
    glow.addColorStop(0.4, 'rgba(255,240,245,0.45)');
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunR * 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = styleIdx === 6 ? '#ffe066' : 'rgba(255,255,255,0.92)';
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
    ctx.fill();

    if (styleIdx === 4) {
        const cols = ['#ec3f7d', '#3b82f6', '#f59e0b', '#10b981', '#1e1b4b', '#ffffff'];
        for (let g = 0; g < 9; g++) {
            ctx.fillStyle = cols[Math.floor(rng() * cols.length)];
            ctx.globalAlpha = 0.72;
            const gx = rng() * w, gy = rng() * h, gs = 35 + rng() * 90;
            ctx.beginPath();
            if (g % 3 === 0) ctx.arc(gx, gy, gs * 0.6, 0, Math.PI * 2);
            else if (g % 3 === 1) ctx.rect(gx - gs / 2, gy - gs / 2, gs, gs * 0.65);
            else { ctx.moveTo(gx, gy - gs * 0.6); ctx.lineTo(gx + gs * 0.6, gy + gs * 0.5); ctx.lineTo(gx - gs * 0.6, gy + gs * 0.5); ctx.closePath(); }
            ctx.fill();
        }
        ctx.globalAlpha = 1;
    } else if (styleIdx === 6) {
        const horizon = h * 0.68;
        let bx = 0;
        while (bx < w) {
            const bw = 24 + rng() * 44, bh = 60 + rng() * 150;
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(bx, horizon - bh, bw - 3, bh);
            ctx.fillStyle = rng() > 0.5 ? 'rgba(236,72,153,0.75)' : 'rgba(56,189,248,0.75)';
            for (let wy = horizon - bh + 10; wy < horizon - 10; wy += 14) {
                for (let wx = bx + 5; wx < bx + bw - 10; wx += 10) {
                    if (rng() > 0.4) ctx.fillRect(wx, wy, 5, 7);
                }
            }
            bx += bw;
        }
        const water = ctx.createLinearGradient(0, horizon, 0, h);
        water.addColorStop(0, 'rgba(236,72,153,0.35)');
        water.addColorStop(1, '#090d16');
        ctx.fillStyle = water;
        ctx.fillRect(0, horizon, w, h - horizon);
    } else {
        if (styleIdx === 2) {
            ctx.save();
            ctx.globalAlpha = 0.45;
            const aur = ctx.createLinearGradient(0, 40, w, 180);
            aur.addColorStop(0, '#34d399'); aur.addColorStop(0.5, '#38bdf8'); aur.addColorStop(1, '#c084fc');
            ctx.fillStyle = aur;
            ctx.beginPath();
            ctx.moveTo(0, h * 0.36);
            ctx.bezierCurveTo(w * 0.3, h * 0.1, w * 0.65, h * 0.52, w, h * 0.2);
            ctx.lineTo(w, h * 0.42);
            ctx.bezierCurveTo(w * 0.65, h * 0.68, w * 0.3, h * 0.25, 0, h * 0.48);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
        }
        const layerColors = [
            ['rgba(128,45,86,0.32)', 'rgba(89,20,56,0.62)', '#330c24'],
            ['rgba(59,130,246,0.28)', 'rgba(37,99,235,0.52)', '#1e3a8a'],
            ['rgba(30,41,59,0.45)', 'rgba(15,23,42,0.75)', '#090d16'],
            ['rgba(236,72,153,0.22)', 'rgba(190,24,93,0.48)', '#6b183d'],
            ['#666', '#444', '#222'],
            ['rgba(139,92,246,0.35)', 'rgba(91,33,182,0.65)', '#3b0764'],
            ['#111', '#111', '#111'],
            ['rgba(100,116,139,0.24)', 'rgba(71,85,105,0.48)', '#334155']
        ][styleIdx];
        for (let layer = 0; layer < 3; layer++) {
            const baseY = h * (0.54 + layer * 0.12);
            ctx.beginPath();
            ctx.moveTo(0, h); ctx.lineTo(0, baseY);
            for (let s = 1; s <= 5; s++) {
                const px = (w / 5) * s;
                const peak = styleIdx === 0 && layer === 1 && s === 3 ? baseY - h * 0.28 : baseY - (rng() * 55 - 15);
                ctx.lineTo(px, peak);
            }
            ctx.lineTo(w, h); ctx.closePath();
            ctx.fillStyle = layerColors[layer]; ctx.fill();
        }
        if (styleIdx === 0 || styleIdx === 3) {
            for (let p = 0; p < 22; p++) {
                ctx.save();
                ctx.translate(rng() * w, rng() * h);
                ctx.rotate(rng() * Math.PI * 2);
                ctx.fillStyle = `rgba(255,228,240,${0.45 + rng() * 0.45})`;
                ctx.beginPath(); ctx.ellipse(0, 0, 4 + rng() * 5, 2.5 + rng() * 2, 0, 0, Math.PI * 2); ctx.fill();
                ctx.restore();
            }
        }
    }

    ctx.fillStyle = 'rgba(14, 10, 20, 0.38)';
    ctx.beginPath(); ctx.roundRect(16, h - 46, 192, 30, 15); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = '700 13px "Be Vietnam Pro", Segoe UI, sans-serif';
    ctx.fillText(`SakuraPix Art #${String(id).padStart(3, '0')}`, 28, h - 26);
}

function getSampleDataUrl(id, width = 600, height = 400) {
    const key = `${id}_${width}x${height}`;
    if (sampleThumbCache.has(key)) return sampleThumbCache.get(key);
    const cv = document.createElement('canvas');
    cv.width = width; cv.height = height;
    drawArtworkToCanvas(cv, id);
    const url = cv.toDataURL('image/jpeg', 0.9);
    if (sampleThumbCache.size > 160) sampleThumbCache.delete(sampleThumbCache.keys().next().value);
    sampleThumbCache.set(key, url);
    return url;
}

function getFilteredSamples() {
    const q = (document.getElementById('sample-search')?.value || '').trim().toLowerCase();
    return SAMPLE_ITEMS.filter(item => {
        if (activeSampleCategory !== 'ALL' && item.category !== activeSampleCategory) return false;
        if (q && !item.title.toLowerCase().includes(q) && !String(item.id).includes(q)) return false;
        return true;
    });
}

function initSampleGalleryUI() {
    const chipWrap = document.getElementById('sample-category-chips');
    if (chipWrap && !chipWrap.children.length) {
        chipWrap.innerHTML = SAMPLE_CATEGORIES.map(c =>
            `<button type="button" class="filter-chip ${c.id === activeSampleCategory ? 'active' : ''}" onclick="setSampleCategory('${c.id}')">${c.label}</button>`
        ).join('');
    }
    onSampleFilterChange();
}

function setSampleCategory(catId) {
    activeSampleCategory = catId;
    document.querySelectorAll('#sample-category-chips .filter-chip').forEach((btn, idx) => {
        btn.classList.toggle('active', SAMPLE_CATEGORIES[idx].id === catId);
    });
    onSampleFilterChange();
}

function onSampleFilterChange() {
    const filtered = getFilteredSamples();
    const totalPages = Math.max(1, Math.ceil(filtered.length / 20));
    const sel = document.getElementById('sample-page-select');
    if (sel) {
        sel.innerHTML = '';
        for (let p = 1; p <= totalPages; p++) {
            const opt = document.createElement('option');
            opt.value = p;
            opt.innerText = `Trang ${p}/${totalPages} (${(p - 1) * 20 + 1}–${Math.min(filtered.length, p * 20)})`;
            sel.appendChild(opt);
        }
    }
    renderSamplePage(1);
}

function renderSamplePage(page) {
    const filtered = getFilteredSamples();
    const totalPages = Math.max(1, Math.ceil(filtered.length / 20));
    currentSamplePage = Math.min(Math.max(1, page), totalPages);
    const sel = document.getElementById('sample-page-select');
    if (sel) sel.value = String(currentSamplePage);

    const slice = filtered.slice((currentSamplePage - 1) * 20, currentSamplePage * 20);
    const gal = document.getElementById('sample-gallery');
    if (!gal) return;

    gal.innerHTML = slice.length
        ? slice.map((item, idx) => {
            const url = getSampleDataUrl(item.id, 450, 300);
            return `
            <div class="img-card" style="animation-delay:${Math.min(idx * 25, 280)}ms">
                <div class="img-thumb-wrap" onclick="previewSampleLightbox(${item.id})">
                    <img src="${url}" alt="${escapeHtml(item.title)}" loading="lazy">
                    <span class="thumb-tag">#${String(item.id).padStart(3, '0')}</span>
                </div>
                <div class="img-card-title">${escapeHtml(item.title)}</div>
                <div class="img-card-sub">${escapeHtml(item.categoryName)} • 1200×800 HD</div>
                <div class="card-actions">
                    <button type="button" class="btn btn-primary btn-sm" onclick="useSampleInStudio(${item.id}, false)">🎨 Sửa ngay</button>
                    <button type="button" class="btn btn-soft btn-sm" onclick="useSampleInStudio(${item.id}, true)">+ Vào lô</button>
                </div>
            </div>`;
        }).join('')
        : '<div style="grid-column:1/-1;text-align:center;padding:36px;color:var(--text-muted)">Không tìm thấy ảnh mẫu phù hợp.</div>';

    const pag = document.getElementById('sample-pagination');
    if (pag) {
        let html = `<button type="button" class="btn btn-ghost btn-sm" ${currentSamplePage <= 1 ? 'disabled' : ''} onclick="renderSamplePage(${currentSamplePage - 1})">◀ Trước</button>`;
        for (let p = 1; p <= totalPages; p++) {
            if (totalPages > 7 && Math.abs(p - currentSamplePage) > 2 && p !== 1 && p !== totalPages) continue;
            html += `<button type="button" class="btn ${p === currentSamplePage ? 'btn-primary' : 'btn-soft'} btn-sm" onclick="renderSamplePage(${p})">${p}</button>`;
        }
        html += `<button type="button" class="btn btn-ghost btn-sm" ${currentSamplePage >= totalPages ? 'disabled' : ''} onclick="renderSamplePage(${currentSamplePage + 1})">Sau ▶</button>`;
        pag.innerHTML = html;
    }
}

function previewSampleLightbox(id) {
    const item = SAMPLE_ITEMS.find(x => x.id === id);
    openLightbox(getSampleDataUrl(id, 1200, 800), item ? item.title : 'Ảnh mẫu #' + id, '1200 × 800 px • Ảnh nghệ thuật HD', `SakuraPix_Mau_${id}.jpg`);
}

function createSampleFile(id) {
    const blob = dataUrlToBlob(getSampleDataUrl(id, 1200, 800));
    return new File([blob], `SakuraPix_Mau_${String(id).padStart(3, '0')}.jpg`, { type: 'image/jpeg' });
}

function useSampleInStudio(id, append = false) {
    const file = createSampleFile(id);
    if (append) {
        if (activeFiles.length >= 50) return showToast('Lô ảnh đã đạt tối đa 50 ảnh!', 'error');
        activeFiles.push(file);
        refreshBatchUI(activeFiles.length - 1);
        showToast(`Đã thêm ảnh mẫu #${id} vào lô (${activeFiles.length} ảnh)`, 'success');
    } else {
        activeFiles = [file];
        switchPage('studio');
        refreshBatchUI(0);
        showToast(`Đã nạp ảnh mẫu #${id} vào Studio`, 'success');
    }
}

function addRandomBatchSamples() {
    const picked = new Set();
    while (picked.size < 5) picked.add(1 + Math.floor(Math.random() * 200));
    for (const id of picked) if (activeFiles.length < 50) activeFiles.push(createSampleFile(id));
    switchPage('studio');
    refreshBatchUI(0);
    showToast(`Đã nạp nhanh 5 ảnh mẫu ngẫu nhiên (${activeFiles.length} ảnh)`, 'success');
}

function switchPage(pageName) {
    for (const pg of ['home', 'samples', 'studio', 'storage', 'profile']) {
        const nav = document.getElementById('nav-' + pg);
        const el = document.getElementById('page-' + pg);
        if (nav) nav.classList.toggle('active', pg === pageName);
        if (el) {
            const show = pg === pageName;
            el.classList.toggle('hidden', !show);
            if (show) {
                el.classList.remove('page-enter');
                void el.offsetWidth;
                el.classList.add('page-enter');
            }
        }
    }
    if (pageName === 'home' || pageName === 'storage' || pageName === 'profile') loadHistoryAndStats();
    if (pageName === 'profile') loadSecurityOverview();
    if (pageName === 'studio' && activeFiles.length) scheduleLivePreview();
}

/* ==========================================================================
   8. PRESETS (BUILT-IN + MYSQL SYNCED CUSTOM PRESETS)
   ========================================================================== */

const BUILTIN_PRESETS = [
    { id: 'orig', name: '🌿 Ảnh gốc', filter: 'NONE', bright: 0, contrast: 0, sat: 0, blur: 0, shadow: 0, wm: '' },
    { id: 'sakura', name: '🌸 Phim Sakura', filter: 'VINTAGE', bright: 0.08, contrast: 0.1, sat: 0.15, blur: 0, shadow: 14, wm: '© SakuraPix' },
    { id: 'noir', name: '🖤 Noir Điện Ảnh', filter: 'NOIR', bright: -0.05, contrast: 0.25, sat: 0, blur: 0, shadow: 18, wm: 'SAKURAPIX PRO' },
    { id: 'sepia', name: '🍂 Hoài Cổ 1990', filter: 'SEPIA', bright: 0.05, contrast: 0.1, sat: -0.1, blur: 0, shadow: 12, wm: '© Vintage 2026' },
    { id: 'cyber', name: '🧊 Tông Lạnh Pro', filter: 'COOL', bright: 0.05, contrast: 0.18, sat: 0.2, blur: 0, shadow: 10, wm: '© Pro Edition' },
    { id: 'soft', name: '✨ Mơ Màng Soft', filter: 'NONE', bright: 0.15, contrast: -0.05, sat: 0.1, blur: 2, shadow: 22, wm: '© Bản Quyền' }
];

let customPresets = [];

function localPresetsKey() {
    return 'sakurapix_pro_presets_' + (currentSession?.userId || 'guest');
}

async function loadPresets() {
    if (isBackendFullReady() && currentSession?.mode === 'MYSQL') {
        try {
            const { ok, data } = await apiFetch('/api/presets');
            if (ok && data.success) customPresets = data.presets || [];
        } catch { customPresets = []; }
    } else {
        try { customPresets = JSON.parse(localStorage.getItem(localPresetsKey()) || '[]'); } catch { customPresets = []; }
    }
    renderPresetButtons();
}

function renderPresetButtons() {
    const wrap = document.getElementById('preset-grid');
    if (!wrap) return;
    const all = [...BUILTIN_PRESETS.map(p => ({ ...p, isBuiltin: true })), ...customPresets.map(p => ({ ...p, isBuiltin: false }))];
    wrap.innerHTML = all.map(p => `
        <button type="button" class="preset-btn" onclick="applyPresetById('${escapeHtml(p.id)}')">
            <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHtml(p.name)}</span>
            ${p.isBuiltin ? '' : `<span style="color:var(--danger);font-weight:800" title="Xóa preset" onclick="event.stopPropagation(); deleteCustomPreset('${escapeHtml(p.id)}')">×</span>`}
        </button>
    `).join('');
}

function applyPresetById(id) {
    const p = [...BUILTIN_PRESETS, ...customPresets].find(x => x.id === id);
    if (!p) return;
    document.getElementById('proc-filter').value = p.filter || 'NONE';
    document.getElementById('proc-bright').value = p.bright ?? 0;
    document.getElementById('proc-contrast').value = p.contrast ?? 0;
    document.getElementById('proc-sat').value = p.sat ?? 0;
    document.getElementById('proc-blur').value = p.blur ?? 0;
    document.getElementById('proc-shadow').value = p.shadow ?? 0;
    document.getElementById('proc-wm').value = p.wm ?? '';
    if (p.wmPos) document.getElementById('proc-wm-pos').value = p.wmPos;
    if (p.wmColor) document.getElementById('proc-wm-color').value = p.wmColor;
    scheduleLivePreview();
    showToast('Đã áp dụng Preset: ' + p.name);
}

async function saveCustomPreset() {
    const name = prompt('Đặt tên cho bộ Preset mới:', 'Preset của tôi #' + (customPresets.length + 1));
    if (!name || !name.trim()) return;
    const cfg = readControls();
    const label = '⭐ ' + name.trim().slice(0, 22);
    const payload = { filter: cfg.filter, bright: cfg.bright, contrast: cfg.contrast, sat: cfg.sat, blur: cfg.blur, shadow: cfg.shadow, wm: cfg.wm, wmPos: cfg.wmPos, wmColor: cfg.wmColor };

    if (isBackendFullReady() && currentSession?.mode === 'MYSQL') {
        const { ok, data } = await apiFetch('/api/presets', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name: label, config: payload })
        });
        if (ok && data.success) {
            await loadPresets();
            showToast('Đã lưu Preset vào MySQL XAMPP!', 'success');
        }
        return;
    }

    customPresets.push({ id: 'cp_' + Date.now(), name: label, ...payload });
    localStorage.setItem(localPresetsKey(), JSON.stringify(customPresets));
    renderPresetButtons();
    showToast('Đã lưu Preset cá nhân!', 'success');
}

async function deleteCustomPreset(id) {
    if (isBackendFullReady() && currentSession?.mode === 'MYSQL' && String(id).startsWith('db_')) {
        await apiFetch('/api/presets/' + id, { method: 'DELETE' });
        await loadPresets();
        showToast('Đã xóa Preset khỏi MySQL');
        return;
    }
    customPresets = customPresets.filter(p => p.id !== id);
    localStorage.setItem(localPresetsKey(), JSON.stringify(customPresets));
    renderPresetButtons();
    showToast('Đã xóa Preset');
}

function exportPresetsJson() {
    const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), user: currentSession?.username, presets: customPresets }, null, 2)], { type: 'application/json' });
    triggerDownload(blob, 'sakurapix_presets.json');
    showToast('Đã tải xuống file sao lưu Preset (.JSON)', 'success');
}

function resetControls() {
    document.getElementById('proc-filter').value = 'NONE';
    document.getElementById('proc-bright').value = '0';
    document.getElementById('proc-contrast').value = '0';
    document.getElementById('proc-sat').value = '0';
    document.getElementById('proc-blur').value = '0';
    document.getElementById('proc-shadow').value = '0';
    document.getElementById('proc-wm').value = '';
    document.getElementById('proc-wm-pos').value = 'BOTTOM_LEFT';
    document.getElementById('proc-wm-color').value = '#ffffff';
    document.getElementById('proc-wm-size').value = '28';
    document.getElementById('proc-wm-opacity').value = '85';
    document.getElementById('proc-rotate').value = '0';
    document.getElementById('proc-flip').value = 'none';
    document.getElementById('proc-width').value = '0';
    document.getElementById('proc-format').value = 'png';
    document.getElementById('proc-quality').value = '92';
    document.getElementById('quality-val').innerText = '92%';
    clearWatermarkLogo(true);
    scheduleLivePreview();
    showToast('Đã đặt lại thông số chỉnh sửa');
}

/* ==========================================================================
   9. BATCH STUDIO ENGINE (HYBRID CANVAS + JAVA NETBEANS .JAR + NODE JIMP)
   ========================================================================== */

let activeFiles = [];
let activeThumbUrls = [];
let currentFileIdx = 0;
let currentLoadedBitmap = null;
let watermarkLogoImg = null;
let compareMode = false;
let compareSplitPct = 50;
let previewRaf = null;
let lastBatchResults = [];

const dropArea = document.getElementById('drop-area');
if (dropArea) {
    dropArea.addEventListener('dragover', e => { e.preventDefault(); dropArea.classList.add('dragover'); });
    dropArea.addEventListener('dragleave', () => dropArea.classList.remove('dragover'));
    dropArea.addEventListener('drop', e => { e.preventDefault(); dropArea.classList.remove('dragover'); handleFilesInput(e.dataTransfer.files); });
}

function handleFilesInput(fileList) {
    const imgs = Array.from(fileList || []).filter(f => f.type.startsWith('image/'));
    if (!imgs.length) return showToast('Không tìm thấy file ảnh hợp lệ!', 'error');
    activeFiles = [...activeFiles, ...imgs].slice(0, 50);
    refreshBatchUI(Math.min(currentFileIdx, activeFiles.length - 1));
    showToast(`Đã nạp ${imgs.length} ảnh (Tổng lô: ${activeFiles.length} ảnh)`, 'success');
}

function clearBatchFiles() {
    revokeThumbUrls();
    activeFiles = [];
    currentFileIdx = 0;
    currentLoadedBitmap = null;
    refreshBatchUI(0);
    showToast('Đã xóa lô ảnh đang chọn');
}

function removeBatchFileAt(idx) {
    activeFiles.splice(idx, 1);
    refreshBatchUI(Math.min(currentFileIdx, Math.max(0, activeFiles.length - 1)));
}

function revokeThumbUrls() {
    for (const u of activeThumbUrls) URL.revokeObjectURL(u);
    activeThumbUrls = [];
}

function refreshBatchUI(selectIdx = 0) {
    revokeThumbUrls();
    const badge = document.getElementById('nav-batch-count');
    if (badge) badge.innerText = String(activeFiles.length);
    const clearBtn = document.getElementById('btn-clear-batch');
    const strip = document.getElementById('batch-thumbs');
    const label = document.getElementById('file-count-label');

    if (!activeFiles.length) {
        label.innerText = 'Kéo thả nhiều ảnh vào đây hoặc chọn từ máy tính';
        clearBtn.classList.add('hidden');
        strip.classList.add('hidden');
        strip.innerHTML = '';
        document.getElementById('compare-container').classList.add('hidden');
        document.getElementById('preview-placeholder').classList.remove('hidden');
        document.getElementById('preview-title').innerText = '👁️ Xem trước trực tiếp (Live Preview)';
        return;
    }

    label.innerText = `Đã nạp ${activeFiles.length} ảnh — Sẵn sàng xử lý hàng loạt`;
    clearBtn.classList.remove('hidden');
    strip.classList.remove('hidden');
    strip.innerHTML = activeFiles.map((f, i) => {
        const u = URL.createObjectURL(f);
        activeThumbUrls.push(u);
        return `
            <div class="batch-thumb ${i === selectIdx ? 'active' : ''}" onclick="showPreviewAt(${i})" title="${escapeHtml(f.name)}">
                <img src="${u}" alt="${escapeHtml(f.name)}">
                <button type="button" class="batch-thumb-del" onclick="event.stopPropagation(); removeBatchFileAt(${i})">×</button>
            </div>`;
    }).join('');
    showPreviewAt(selectIdx);
}

function loadImageElementFromFile(file) {
    return new Promise((resolve, reject) => {
        const url = URL.createObjectURL(file);
        const img = new Image();
        img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
        img.onerror = err => { URL.revokeObjectURL(url); reject(err); };
        img.src = url;
    });
}

async function showPreviewAt(idx) {
    if (!activeFiles.length) return;
    currentFileIdx = (idx + activeFiles.length) % activeFiles.length;
    document.querySelectorAll('.batch-thumb').forEach((el, i) => el.classList.toggle('active', i === currentFileIdx));
    const file = activeFiles[currentFileIdx];
    try {
        currentLoadedBitmap = await loadImageElementFromFile(file);
        document.getElementById('preview-placeholder').classList.add('hidden');
        document.getElementById('compare-container').classList.remove('hidden');
        document.getElementById('preview-title').innerText = `👁️ Ảnh ${currentFileIdx + 1}/${activeFiles.length}: ${file.name} (${currentLoadedBitmap.naturalWidth}×${currentLoadedBitmap.naturalHeight})`;
        scheduleLivePreview();
    } catch {
        showToast('Không thể đọc tệp ảnh: ' + file.name, 'error');
    }
}

function stepPreview(delta) { if (activeFiles.length) showPreviewAt(currentFileIdx + delta); }

function handleLogoUpload(file) {
    if (!file) return;
    loadImageElementFromFile(file).then(img => {
        watermarkLogoImg = img;
        document.getElementById('btn-wm-logo').innerText = '✅ Logo: ' + file.name.slice(0, 18);
        document.getElementById('btn-clear-logo').classList.remove('hidden');
        scheduleLivePreview();
        showToast('Đã nạp Logo PNG đóng dấu', 'success');
    }).catch(() => showToast('File logo không hợp lệ!', 'error'));
}

function clearWatermarkLogo(silent = false) {
    watermarkLogoImg = null;
    const inp = document.getElementById('wm-logo-file');
    if (inp) inp.value = '';
    const btn = document.getElementById('btn-wm-logo');
    if (btn) btn.innerText = '🏷️ Chọn ảnh Logo PNG';
    const clr = document.getElementById('btn-clear-logo');
    if (clr) clr.classList.add('hidden');
    if (!silent) { scheduleLivePreview(); showToast('Đã gỡ Logo đóng dấu'); }
}

function readControls() {
    return {
        mode: document.getElementById('proc-mode').value || 'CANVAS_SYNC',
        filter: document.getElementById('proc-filter').value,
        bright: parseFloat(document.getElementById('proc-bright').value) || 0,
        contrast: parseFloat(document.getElementById('proc-contrast').value) || 0,
        sat: parseFloat(document.getElementById('proc-sat').value) || 0,
        blur: parseInt(document.getElementById('proc-blur').value, 10) || 0,
        shadow: parseInt(document.getElementById('proc-shadow').value, 10) || 0,
        wm: document.getElementById('proc-wm').value.trim(),
        wmPos: document.getElementById('proc-wm-pos').value,
        wmColor: document.getElementById('proc-wm-color').value || '#ffffff',
        wmSize: parseInt(document.getElementById('proc-wm-size').value, 10) || 28,
        wmOpacity: (parseInt(document.getElementById('proc-wm-opacity').value, 10) || 85) / 100,
        rotate: parseInt(document.getElementById('proc-rotate').value, 10) || 0,
        flip: document.getElementById('proc-flip').value || 'none',
        width: parseInt(document.getElementById('proc-width').value, 10) || 0,
        format: document.getElementById('proc-format').value || 'png',
        quality: (parseInt(document.getElementById('proc-quality').value, 10) || 92) / 100
    };
}

function buildFilterString(cfg) {
    const parts = [
        `brightness(${(1 + cfg.bright).toFixed(2)})`,
        `contrast(${(1 + cfg.contrast).toFixed(2)})`,
        `saturate(${(1 + cfg.sat).toFixed(2)})`
    ];
    if (cfg.blur > 0) parts.push(`blur(${cfg.blur}px)`);
    if (cfg.filter === 'GRAYSCALE') parts.push('grayscale(100%)');
    else if (cfg.filter === 'SEPIA') parts.push('sepia(100%)');
    else if (cfg.filter === 'INVERT') parts.push('invert(100%)');
    else if (cfg.filter === 'VINTAGE') parts.push('sepia(35%) saturate(125%) hue-rotate(-8deg)');
    else if (cfg.filter === 'COOL') parts.push('saturate(115%) hue-rotate(16deg) contrast(108%)');
    else if (cfg.filter === 'NOIR') parts.push('grayscale(100%) contrast(145%) brightness(95%)');
    return parts.join(' ');
}

function renderProcessedCanvas(sourceImg, cfg, maxPreviewDim = 0, rawOnly = false) {
    let baseW = sourceImg.naturalWidth || sourceImg.width;
    let baseH = sourceImg.naturalHeight || sourceImg.height;
    if (!rawOnly && cfg.width > 0 && cfg.width !== baseW) {
        baseH = Math.max(1, Math.round((baseH / baseW) * cfg.width));
        baseW = cfg.width;
    }
    if (maxPreviewDim > 0 && Math.max(baseW, baseH) > maxPreviewDim) {
        const sc = maxPreviewDim / Math.max(baseW, baseH);
        baseW = Math.max(1, Math.round(baseW * sc));
        baseH = Math.max(1, Math.round(baseH * sc));
    }

    const rotated90 = cfg.rotate === 90 || cfg.rotate === 270;
    const innerW = rotated90 ? baseH : baseW;
    const innerH = rotated90 ? baseW : baseH;
    const pad = (!rawOnly && cfg.shadow > 0) ? Math.round(cfg.shadow * 1.45) : 0;
    const outW = innerW + pad * 2;
    const outH = innerH + pad * 2;

    const innerCanvas = document.createElement('canvas');
    innerCanvas.width = innerW; innerCanvas.height = innerH;
    const ictx = innerCanvas.getContext('2d');

    ictx.save();
    ictx.translate(innerW / 2, innerH / 2);
    if (cfg.rotate) ictx.rotate((cfg.rotate * Math.PI) / 180);
    if (cfg.flip === 'horizontal') ictx.scale(-1, 1);
    else if (cfg.flip === 'vertical') ictx.scale(1, -1);
    if (!rawOnly) ictx.filter = buildFilterString(cfg);
    ictx.drawImage(sourceImg, -baseW / 2, -baseH / 2, baseW, baseH);
    ictx.restore();

    if (!rawOnly) {
        const sc = Math.max(0.5, innerW / 900);
        if (cfg.wm) {
            ictx.save();
            ictx.globalAlpha = cfg.wmOpacity;
            const fontSize = Math.max(12, Math.round(cfg.wmSize * sc));
            ictx.font = `800 ${fontSize}px "Be Vietnam Pro", Segoe UI, sans-serif`;
            ictx.fillStyle = cfg.wmColor;
            ictx.shadowColor = cfg.wmColor.toLowerCase() === '#000000' ? 'rgba(255,255,255,0.75)' : 'rgba(0,0,0,0.65)';
            ictx.shadowBlur = Math.max(4, fontSize * 0.25);
            ictx.shadowOffsetY = 2;
            const margin = Math.round(24 * sc);

            if (cfg.wmPos === 'TILED') {
                ictx.textAlign = 'center'; ictx.textBaseline = 'middle';
                const stepX = Math.max(180, ictx.measureText(cfg.wm).width + 90 * sc);
                const stepY = Math.max(110, fontSize * 3.8);
                ictx.translate(innerW / 2, innerH / 2);
                ictx.rotate(-Math.PI / 6);
                const diag = Math.hypot(innerW, innerH);
                for (let y = -diag / 2; y <= diag / 2; y += stepY) {
                    for (let x = -diag / 2; x <= diag / 2; x += stepX) ictx.fillText(cfg.wm, x, y);
                }
            } else {
                ictx.textBaseline = 'alphabetic';
                let tx = margin, ty = innerH - margin;
                if (cfg.wmPos === 'BOTTOM_LEFT') { ictx.textAlign = 'left'; tx = margin; ty = innerH - margin; }
                else if (cfg.wmPos === 'BOTTOM_RIGHT') { ictx.textAlign = 'right'; tx = innerW - margin; ty = innerH - margin; }
                else if (cfg.wmPos === 'TOP_LEFT') { ictx.textAlign = 'left'; tx = margin; ty = margin + fontSize; }
                else if (cfg.wmPos === 'TOP_RIGHT') { ictx.textAlign = 'right'; tx = innerW - margin; ty = margin + fontSize; }
                else { ictx.textAlign = 'center'; ictx.textBaseline = 'middle'; tx = innerW / 2; ty = innerH / 2; }
                ictx.fillText(cfg.wm, tx, ty);
            }
            ictx.restore();
        }
        if (watermarkLogoImg) {
            ictx.save();
            ictx.globalAlpha = cfg.wmOpacity;
            const lw = Math.min(innerW * 0.22, Math.max(48, 130 * sc));
            const lh = (watermarkLogoImg.naturalHeight / watermarkLogoImg.naturalWidth) * lw;
            const m = Math.round(22 * sc);
            let lx = m, ly = innerH - lh - m;
            if (cfg.wmPos === 'BOTTOM_RIGHT') { lx = innerW - lw - m; ly = innerH - lh - m; }
            else if (cfg.wmPos === 'TOP_LEFT') { lx = m; ly = m; }
            else if (cfg.wmPos === 'TOP_RIGHT') { lx = innerW - lw - m; ly = m; }
            else if (cfg.wmPos === 'CENTER' || cfg.wmPos === 'TILED') { lx = (innerW - lw) / 2; ly = (innerH - lh) / 2; }
            ictx.drawImage(watermarkLogoImg, lx, ly, lw, lh);
            ictx.restore();
        }
    }

    const outCanvas = document.createElement('canvas');
    outCanvas.width = outW; outCanvas.height = outH;
    const octx = outCanvas.getContext('2d');
    if (pad > 0) {
        octx.fillStyle = '#fff9fb';
        octx.fillRect(0, 0, outW, outH);
        const radius = Math.min(24, Math.round(cfg.shadow * 0.7));
        octx.save();
        octx.shadowColor = 'rgba(42, 24, 34, 0.36)';
        octx.shadowBlur = cfg.shadow * 1.15;
        octx.shadowOffsetY = Math.round(cfg.shadow * 0.35);
        octx.fillStyle = '#ffffff';
        octx.beginPath(); octx.roundRect(pad, pad, innerW, innerH, radius); octx.fill();
        octx.restore();
        octx.save();
        octx.beginPath(); octx.roundRect(pad, pad, innerW, innerH, radius); octx.clip();
        octx.drawImage(innerCanvas, pad, pad);
        octx.restore();
    } else {
        if (cfg.format === 'jpg') { octx.fillStyle = '#ffffff'; octx.fillRect(0, 0, outW, outH); }
        octx.drawImage(innerCanvas, 0, 0);
    }
    return outCanvas;
}

function scheduleLivePreview() {
    const cfg = readControls();
    document.getElementById('bright-val').innerText = (cfg.bright > 0 ? '+' : '') + Math.round(cfg.bright * 100) + '%';
    document.getElementById('contrast-val').innerText = (cfg.contrast > 0 ? '+' : '') + Math.round(cfg.contrast * 100) + '%';
    document.getElementById('sat-val').innerText = (cfg.sat > 0 ? '+' : '') + Math.round(cfg.sat * 100) + '%';
    document.getElementById('blur-val').innerText = cfg.blur + 'px';
    document.getElementById('shadow-val').innerText = cfg.shadow + 'px';
    document.getElementById('wm-size-val').innerText = cfg.wmSize + 'px';
    document.getElementById('wm-opacity-val').innerText = Math.round(cfg.wmOpacity * 100) + '%';

    if (!currentLoadedBitmap) return;
    if (previewRaf) cancelAnimationFrame(previewRaf);
    previewRaf = requestAnimationFrame(() => {
        const afterCv = renderProcessedCanvas(currentLoadedBitmap, cfg, 900, false);
        const liveCv = document.getElementById('live-preview-canvas');
        liveCv.width = afterCv.width; liveCv.height = afterCv.height;
        liveCv.getContext('2d').drawImage(afterCv, 0, 0);

        if (compareMode) {
            const beforeCv = renderProcessedCanvas(currentLoadedBitmap, { ...cfg, shadow: 0 }, 900, true);
            const bTarget = document.getElementById('before-preview-canvas');
            bTarget.width = afterCv.width; bTarget.height = afterCv.height;
            const bctx = bTarget.getContext('2d');
            bctx.fillStyle = '#fff9fb';
            bctx.fillRect(0, 0, bTarget.width, bTarget.height);
            bctx.drawImage(beforeCv, Math.round((bTarget.width - beforeCv.width) / 2), Math.round((bTarget.height - beforeCv.height) / 2));
            updateComparePosition(compareSplitPct);
        }
    });
}

function toggleCompareMode() {
    compareMode = !compareMode;
    document.getElementById('btn-toggle-compare').innerText = '⇄ So sánh Trước / Sau: ' + (compareMode ? 'Bật' : 'Tắt');
    document.getElementById('before-layer').classList.toggle('hidden', !compareMode);
    document.getElementById('compare-divider').classList.toggle('hidden', !compareMode);
    document.getElementById('tag-before').classList.toggle('hidden', !compareMode);
    document.getElementById('tag-after').classList.toggle('hidden', !compareMode);
    scheduleLivePreview();
}

function updateComparePosition(pct) {
    compareSplitPct = Math.min(96, Math.max(4, pct));
    document.getElementById('before-layer').style.clipPath = `inset(0 ${100 - compareSplitPct}% 0 0)`;
    document.getElementById('compare-divider').style.left = compareSplitPct + '%';
}

(function bindCompareDrag() {
    let dragging = false;
    const container = document.getElementById('compare-container');
    if (!container) return;
    const moveX = cx => {
        const r = container.getBoundingClientRect();
        if (r.width > 0) updateComparePosition(((cx - r.left) / r.width) * 100);
    };
    container.addEventListener('pointerdown', e => { if (!compareMode) return; dragging = true; container.setPointerCapture(e.pointerId); moveX(e.clientX); });
    container.addEventListener('pointermove', e => { if (dragging) moveX(e.clientX); });
    container.addEventListener('pointerup', () => { dragging = false; });
    container.addEventListener('pointercancel', () => { dragging = false; });
})();

/* Execute Batch Export — Full-Stack Server (JAVA / NODEJS / CANVAS_SYNC) OR Offline Fallback */
async function handleProcessImages() {
    if (!activeFiles.length) return showToast('Vui lòng nạp ít nhất 1 ảnh trước khi xuất!', 'error');

    const cfg = readControls();
    const btn = document.getElementById('btn-submit-img');
    const progPanel = document.getElementById('batch-progress-panel');
    const progFill = document.getElementById('progress-fill');
    const progLabel = document.getElementById('progress-label');
    const progPct = document.getElementById('progress-percent');
    const stage = document.getElementById('preview-stage');

    btn.disabled = true;
    btn.innerText = `⏳ Đang xử lý ${activeFiles.length} ảnh...`;
    progPanel.classList.remove('hidden');
    stage.classList.add('processing');
    progFill.style.width = '12%';
    progPct.innerText = '12%';
    lastBatchResults = [];

    const mimeMap = { png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp' };
    const ext = cfg.format === 'jpg' ? 'jpg' : cfg.format === 'webp' ? 'webp' : 'png';
    const mime = mimeMap[ext];

    try {
        if (isBackendFullReady() && currentSession?.mode === 'MYSQL') {
            const fd = new FormData();
            if (cfg.mode === 'CANVAS_SYNC') {
                // Render full FX (shadow + logo + tiled WM + exact fonts) in Canvas and upload to Node + MySQL + NetBeans sync!
                for (let i = 0; i < activeFiles.length; i++) {
                    progLabel.innerText = `Kết xuất Canvas & đồng bộ MySQL (${i + 1}/${activeFiles.length})...`;
                    const img = await loadImageElementFromFile(activeFiles[i]);
                    const cv = renderProcessedCanvas(img, cfg, 0, false);
                    const dataUrl = cv.toDataURL(mime, cfg.quality);
                    const blob = dataUrlToBlob(dataUrl);
                    const stem = activeFiles[i].name.replace(/\.[^.]+$/, '');
                    fd.append('images', blob, `${stem}.${ext}`);
                    if (i === 0) fd.append('dimensions', `${cv.width}x${cv.height}`);
                    const p = Math.round(((i + 1) / activeFiles.length) * 65);
                    progFill.style.width = p + '%'; progPct.innerText = p + '%';
                }
                fd.append('clientRendered', 'true');
            } else {
                progLabel.innerText = cfg.mode === 'JAVA'
                    ? `Đang gửi ${activeFiles.length} ảnh qua Java NetBeans Bridge (BatchImageCore.jar)...`
                    : `Đang gửi ${activeFiles.length} ảnh qua Node.js Jimp Server...`;
                for (const f of activeFiles) fd.append('images', f);
                fd.append('clientRendered', 'false');
                progFill.style.width = '55%'; progPct.innerText = '55%';
            }

            fd.append('mode', cfg.mode);
            fd.append('filter', cfg.filter);
            fd.append('width', String(cfg.width));
            fd.append('brightness', String(cfg.bright));
            fd.append('contrast', String(cfg.contrast));
            fd.append('blurVal', String(cfg.blur));
            fd.append('rotate', String(cfg.rotate));
            fd.append('flip', cfg.flip);
            fd.append('watermark', cfg.wm);
            fd.append('wmPos', cfg.wmPos);
            fd.append('wmColor', cfg.wmColor);
            fd.append('wmSize', String(cfg.wmSize));
            fd.append('wmOpacity', String(cfg.wmOpacity));
            fd.append('format', ext);

            const { ok, data } = await apiFetch('/api/process', { method: 'POST', body: fd });
            if (!ok || !data.success) throw new Error(data.message || 'Lỗi server xử lý lô ảnh');

            progFill.style.width = '100%'; progPct.innerText = '100%';
            lastBatchResults = (data.files || []).map(f => ({
                ...f,
                src: f.url
            }));
            renderBatchResults();
            await loadHistoryAndStats();
            await refreshSystemHealth(false);
            burstConfetti(window.innerWidth / 2, window.innerHeight * 0.42, 62);
            showToast(`Hoàn tất ${lastBatchResults.length} ảnh (${cfg.mode}) • Đã lưu MySQL & đồng bộ NetBeans!`, 'success');
        } else {
            // Local Canvas + IndexedDB Fallback
            const desc = [`Engine: LOCAL_CANVAS`, `Lọc: ${cfg.filter}`, cfg.wm ? `WM: ${cfg.wm}` : '', ext.toUpperCase()].filter(Boolean).join(' • ');
            for (let i = 0; i < activeFiles.length; i++) {
                const file = activeFiles[i];
                progLabel.innerText = `Đang xuất cục bộ (${i + 1}/${activeFiles.length}): ${file.name}`;
                const img = await loadImageElementFromFile(file);
                const cv = renderProcessedCanvas(img, cfg, 0, false);
                const dataUrl = cv.toDataURL(mime, cfg.quality);
                const bytes = dataUrlToUint8Array(dataUrl);
                const outputName = `sakura_${file.name.replace(/\.[^.]+$/, '')}.${ext}`;
                const rec = {
                    userId: currentSession.userId,
                    originalName: file.name,
                    outputName,
                    src: dataUrl,
                    dataUrl,
                    format: ext,
                    sizeBytes: bytes.length,
                    dimensions: `${cv.width}x${cv.height}`,
                    desc,
                    createdAt: Date.now()
                };
                await idbAdd(rec);
                lastBatchResults.push({ ...rec, bytes });
                const p = Math.round(((i + 1) / activeFiles.length) * 100);
                progFill.style.width = p + '%'; progPct.innerText = p + '%';
                await new Promise(r => setTimeout(r, 20));
            }
            renderBatchResults();
            await loadHistoryAndStats();
            burstConfetti(window.innerWidth / 2, window.innerHeight * 0.42, 62);
            showToast(`Hoàn tất xuất ${lastBatchResults.length} ảnh (Lưu IndexedDB)!`, 'success');
        }
    } catch (err) {
        if (err.message !== 'SESSION_EXPIRED') showToast('Lỗi xử lý lô ảnh: ' + err.message, 'error');
    } finally {
        btn.disabled = false;
        btn.innerText = '🚀 Áp Dụng & Xuất Hàng Loạt';
        stage.classList.remove('processing');
        setTimeout(() => progPanel.classList.add('hidden'), 1100);
    }
}

function renderBatchResults() {
    const wrap = document.getElementById('process-result');
    const zipBtn = document.getElementById('btn-download-zip');
    if (!lastBatchResults.length) { zipBtn.classList.add('hidden'); return; }
    zipBtn.classList.remove('hidden');
    wrap.innerHTML = lastBatchResults.map((item, idx) => `
        <div class="img-card" style="animation-delay:${idx * 40}ms">
            <div class="img-thumb-wrap" onclick="openBatchResultLightbox(${idx})">
                <img src="${item.src}" alt="${escapeHtml(item.outputName)}">
                <span class="thumb-tag">${(item.format || 'png').toUpperCase()} • ${formatBytes(item.sizeBytes)}</span>
            </div>
            <div class="img-card-title" title="${escapeHtml(item.outputName)}">${escapeHtml(item.outputName)}</div>
            <div class="img-card-sub">${escapeHtml(item.dimensions || '')} • ${escapeHtml(item.desc || '')}</div>
            <div class="card-actions">
                <a class="btn btn-primary btn-sm" href="${item.src}" download="${escapeHtml(item.outputName)}">⬇ Tải về</a>
            </div>
        </div>
    `).join('');
}

function openBatchResultLightbox(idx) {
    const item = lastBatchResults[idx];
    if (item) openLightbox(item.src, item.outputName, `${item.dimensions || ''} • ${formatBytes(item.sizeBytes)} • ${item.desc || ''}`, item.outputName);
}

async function resolveItemBytes(item) {
    if (item.bytes) return item.bytes;
    if (item.dataUrl) return dataUrlToUint8Array(item.dataUrl);
    const resp = await fetch(item.src || item.duong_dan_luu);
    return new Uint8Array(await resp.arrayBuffer());
}

async function downloadLastBatchZip() {
    if (!lastBatchResults.length) return;
    showToast('Đang nén gói ZIP...');
    const entries = [];
    for (const r of lastBatchResults) {
        entries.push({ name: r.outputName, bytes: await resolveItemBytes(r) });
    }
    triggerDownload(buildZipBlob(entries), `SakuraPix_Batch_${entries.length}_anh.zip`);
    showToast(`Đã tải xuống gói ZIP (${entries.length} ảnh)!`, 'success');
}

/* ==========================================================================
   10. STORAGE GALLERY & DASHBOARD ANALYTICS
   ========================================================================== */

let cachedHistoryList = [];

function animateCounter(el, target) {
    if (!el) return;
    const startVal = parseInt(el.innerText.replace(/\D/g, ''), 10) || 0;
    const t0 = performance.now();
    function frame(now) {
        const p = Math.min(1, (now - t0) / 560);
        el.innerText = String(Math.round(startVal + (target - startVal) * (1 - Math.pow(1 - p, 3))));
        if (p < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
}

async function loadHistoryAndStats() {
    if (!currentSession) return;
    if (isBackendFullReady() && currentSession.mode === 'MYSQL') {
        try {
            const { ok, data } = await apiFetch('/api/history');
            if (ok && data.success) {
                cachedHistoryList = (data.history || []).map(r => ({
                    id: r.id,
                    originalName: r.ten_file_goc,
                    outputName: r.ten_file_xuat || r.ten_file_goc,
                    src: r.duong_dan_luu,
                    desc: r.thao_tac_da_chon || '',
                    engine: r.engine_used || 'NODEJS',
                    format: r.dinh_dang || 'png',
                    dimensions: r.kich_thuoc_px || '',
                    sizeBytes: Number(r.dung_luong_bytes || 0),
                    createdAt: r.ngay_tao || Date.now()
                }));
            }
        } catch { cachedHistoryList = []; }
    } else {
        const list = await idbList(currentSession.userId);
        cachedHistoryList = list.map(r => ({ ...r, src: r.dataUrl || r.src, engine: 'LOCAL_CANVAS' }));
    }

    const totalBytes = cachedHistoryList.reduce((a, i) => a + (i.sizeBytes || 0), 0);
    animateCounter(document.getElementById('stat-total-imgs'), cachedHistoryList.length);
    document.getElementById('stat-storage-size').innerText = 'Dung lượng: ' + formatBytes(totalBytes);
    document.getElementById('nav-storage-count').innerText = String(cachedHistoryList.length);
    document.getElementById('prof-count').innerText = cachedHistoryList.length + ' ảnh cá nhân';
    document.getElementById('prof-bytes').innerText = formatBytes(totalBytes);

    const stats = { 'Màu gốc': 0, 'Đen trắng': 0, 'Hoài cổ': 0, 'Đóng dấu': 0, 'Hiệu ứng khác': 0 };
    let pngC = 0, jpgC = 0, webpC = 0, javaC = 0;
    for (const item of cachedHistoryList) {
        const d = item.desc || '';
        if (d.includes('WM:') || d.includes('Logo')) stats['Đóng dấu']++;
        if (d.includes('GRAYSCALE') || d.includes('NOIR')) stats['Đen trắng']++;
        else if (d.includes('SEPIA') || d.includes('VINTAGE')) stats['Hoài cổ']++;
        else if (d.includes('NONE')) stats['Màu gốc']++;
        else stats['Hiệu ứng khác']++;

        if (item.format === 'jpg') jpgC++;
        else if (item.format === 'webp') webpC++;
        else pngC++;
        if (item.engine === 'JAVA') javaC++;
    }

    const isFresh = cachedHistoryList.length === 0;
    const displayStats = isFresh
        ? { 'Màu gốc': 6, 'Đen trắng': 9, 'Hoài cổ': 7, 'Đóng dấu': 12, 'Hiệu ứng khác': 5 }
        : stats;

    const barEl = document.getElementById('usage-bar-chart');
    if (barEl) {
        const maxVal = Math.max(4, ...Object.values(displayStats));
        barEl.innerHTML = Object.entries(displayStats).map(([lbl, val], idx) => {
            const h = Math.max(14, Math.round((val / maxVal) * 126));
            return `
                <div class="bar-col">
                    <span class="bar-val">${val}${isFresh ? '*' : ''}</span>
                    <div class="bar-track"><div class="bar-fill" style="height:${h}px;animation-delay:${idx * 70}ms"></div></div>
                    <span class="bar-lbl">${lbl}</span>
                </div>`;
        }).join('');
    }

    const donutWrap = document.getElementById('usage-donut-wrap');
    if (donutWrap) {
        const slices = isFresh
            ? [
                { label: 'PNG Nét cao', val: 55, color: '#ec3f7d' },
                { label: 'JPG Tối ưu', val: 30, color: '#9333ea' },
                { label: 'WebP Siêu nhẹ', val: 15, color: '#06b6d4' }
            ]
            : [
                { label: 'PNG Nét cao', val: pngC, color: '#ec3f7d' },
                { label: 'JPG Tối ưu', val: jpgC, color: '#9333ea' },
                { label: 'WebP Siêu nhẹ', val: webpC, color: '#06b6d4' }
            ];
        const total = Math.max(1, slices.reduce((a, s) => a + s.val, 0));
        const r = 48, circ = 2 * Math.PI * r;
        let offset = 0;
        const segs = slices.map(s => {
            const dash = (s.val / total) * circ;
            const seg = `<circle class="donut-seg" cx="66" cy="66" r="${r}" fill="none" stroke="${s.color}" stroke-width="18" stroke-dasharray="${dash.toFixed(2)} ${circ.toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}"></circle>`;
            offset += dash;
            return seg;
        }).join('');

        donutWrap.innerHTML = `
            <svg class="donut-svg" viewBox="0 0 132 132">
                <circle cx="66" cy="66" r="${r}" fill="none" stroke="var(--border)" stroke-width="18"></circle>
                ${segs}
            </svg>
            <div class="donut-legend">
                ${slices.map(s => `<div class="legend-item"><span><i class="legend-dot" style="background:${s.color}"></i>${s.label}</span><b>${Math.round((s.val / total) * 100)}%</b></div>`).join('')}
                <div style="font-size:11.5px;color:var(--text-muted);margin-top:4px;padding-top:6px;border-top:1px dashed var(--border)">
                    ${isFresh ? '*Biểu đồ minh họa ban đầu — hãy xuất lô ảnh đầu tiên!' : `Ảnh xử lý qua Java NetBeans: <b>${javaC}/${cachedHistoryList.length}</b>`}
                </div>
            </div>`;
    }

    renderHistoryGallery();
}

function renderHistoryGallery() {
    const gal = document.getElementById('history-gallery');
    if (!gal) return;
    const q = (document.getElementById('storage-search')?.value || '').trim().toLowerCase();
    const list = cachedHistoryList.filter(i =>
        !q ||
        (i.outputName || '').toLowerCase().includes(q) ||
        (i.originalName || '').toLowerCase().includes(q) ||
        (i.desc || '').toLowerCase().includes(q) ||
        (i.engine || '').toLowerCase().includes(q)
    );

    if (!list.length) {
        gal.innerHTML = `
            <div style="grid-column:1/-1;text-align:center;padding:44px 20px;color:var(--text-muted)">
                <div style="font-size:40px;margin-bottom:10px">🗂️</div>
                <div style="font-weight:700;color:var(--text);margin-bottom:6px">${q ? 'Không có ảnh khớp từ khóa' : 'Kho quản lý ảnh cá nhân đang trống'}</div>
                <div style="font-size:13px;margin-bottom:16px">Vào Bộ Công Cụ Sửa Chữa &amp; Đóng Dấu để xuất lô ảnh đầu tiên!</div>
                <button type="button" class="btn btn-primary btn-sm" onclick="switchPage('studio')">🎨 Mở Studio ngay</button>
            </div>`;
        return;
    }

    gal.innerHTML = list.map((item, idx) => `
        <div class="img-card" style="animation-delay:${Math.min(idx * 25, 250)}ms">
            <div class="img-thumb-wrap" onclick="openHistoryLightbox(${item.id})">
                <img src="${item.src}" alt="${escapeHtml(item.outputName)}" loading="lazy">
                <span class="thumb-tag">${escapeHtml(item.engine || 'PRO')} • ${formatBytes(item.sizeBytes)}</span>
            </div>
            <div class="img-card-title" title="${escapeHtml(item.outputName)}">${escapeHtml(item.outputName)}</div>
            <div class="img-card-sub">${escapeHtml(item.desc || '')}<br>${new Date(item.createdAt).toLocaleString('vi-VN')}</div>
            <div class="card-actions">
                <a class="btn btn-soft btn-sm" href="${item.src}" download="${escapeHtml(item.outputName)}">⬇ Tải về</a>
                <button type="button" class="btn btn-danger btn-sm" onclick="deleteHistoryItem(${item.id})">🗑️ Xóa</button>
            </div>
        </div>
    `).join('');
}

function openHistoryLightbox(id) {
    const item = cachedHistoryList.find(x => x.id === id);
    if (item) openLightbox(item.src, item.outputName, `${item.dimensions || ''} • ${formatBytes(item.sizeBytes)} • ${item.desc || ''}`, item.outputName);
}

async function deleteHistoryItem(id) {
    const ok = await showConfirm('Xóa vĩnh viễn ảnh?', 'Ảnh sẽ bị xóa khỏi kho lưu trữ (MySQL & ổ đĩa).');
    if (!ok) return;
    if (isBackendFullReady() && currentSession.mode === 'MYSQL') {
        const { ok: rOk, data } = await apiFetch('/api/history/' + id, { method: 'DELETE' });
        if (!rOk || !data.success) return showToast(data.message || 'Lỗi xóa ảnh', 'error');
    } else {
        await idbDelete(id);
    }
    await loadHistoryAndStats();
    showToast('Đã xóa vĩnh viễn ảnh!', 'success');
}

async function clearAllHistory() {
    if (!cachedHistoryList.length) return showToast('Kho lưu trữ đang trống!');
    const ok = await showConfirm('Xóa toàn bộ kho ảnh?', `Sẽ xóa vĩnh viễn tất cả ${cachedHistoryList.length} ảnh của tài khoản này.`);
    if (!ok) return;
    if (isBackendFullReady() && currentSession.mode === 'MYSQL') {
        await apiFetch('/api/history', { method: 'DELETE' });
    } else {
        for (const item of cachedHistoryList) await idbDelete(item.id);
    }
    await loadHistoryAndStats();
    showToast('Đã dọn sạch toàn bộ kho ảnh!', 'success');
}

async function downloadAllStorageZip() {
    if (!cachedHistoryList.length) return showToast('Kho đang trống, chưa có ảnh để tải ZIP!', 'error');
    showToast(`Đang đóng gói ${cachedHistoryList.length} ảnh thành ZIP...`);
    const entries = [];
    for (const item of cachedHistoryList) {
        entries.push({ name: item.outputName || `sakura_${item.id}.png`, bytes: await resolveItemBytes(item) });
    }
    triggerDownload(buildZipBlob(entries), `SakuraPix_KhoAnh_${entries.length}_anh.zip`);
    showToast(`Đã tải gói ZIP (${entries.length} ảnh)!`, 'success');
}

/* ==========================================================================
   11. BOOTSTRAP
   ========================================================================== */

window.addEventListener('DOMContentLoaded', async () => {
    applyTheme(localStorage.getItem('sakura_theme') || 'light');
    const fxIcon = fxFull ? '✨' : '🌸';
    const bf1 = document.getElementById('btn-fx');
    const bf2 = document.getElementById('btn-fx-landing');
    if (bf1) bf1.innerText = fxIcon;
    if (bf2) bf2.innerText = fxIcon;

    const heroCv = document.getElementById('hero-showcase-canvas');
    if (heroCv) drawArtworkToCanvas(heroCv, 1);

    await refreshSystemHealth(false);
    loadLocalUsers();

    // Auto-resume valid 24h session
    try {
        const raw = localStorage.getItem(SESSION_KEY);
        if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed && parsed.token && Date.now() < parsed.expiresAt) {
                if (parsed.mode === 'MYSQL' && isBackendFullReady()) {
                    currentSession = parsed;
                    const { ok, data } = await apiFetch('/api/me');
                    if (ok && data.success) {
                        currentSession.role = data.user.role;
                        currentSession.status = data.user.status;
                        enterWorkspace();
                        return;
                    }
                } else if (parsed.mode === 'LOCAL' || !isBackendFullReady()) {
                    currentSession = parsed;
                    enterWorkspace();
                }
            }
        }
    } catch {
        localStorage.removeItem(SESSION_KEY);
    }
});
