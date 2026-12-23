import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import multer from 'multer';
import {
  db,
  initDatabase,
  cleanExpiredSessions,
  checkLoginLockout,
  clearLoginFailures,
  commitDbMutation,
  logSecurityEvent,
  recordLoginFailure,
  syncDbFromRemote,
  syncDbToRemote,
  ROOT_DIR,
  SPMB_UPLOAD_DIR,
  DOCS_UPLOAD_DIR,
  PRESTASI_UPLOAD_DIR,
} from './db.js';
import { validateServerSpmbFields, validateStrongPassword } from './validation.js';
import {
  deleteStoredFile,
  persistFile,
  readStoredFile,
  USE_BLOB_STORAGE,
  type MediaFolder,
} from './storage.js';
import { buildSpmbCsv, buildSpmbExcelBuffer, type SpmbExportRow } from './exportSpmb.js';
import {
  generateSessionToken,
  hashPassword,
  hashToken,
  verifyPassword,
} from './auth.js';
import {
  contentTypeForExt,
  docsImageUpload,
  prestasiImageUpload,
  safeDeleteFile,
  spmbUpload,
  verifyMagicBytes,
} from './upload.js';
import {
  getWaPublicSettings,
  isWaAutoNotifyConfigured,
  notifySpmbToAdminWhatsApp,
  saveWaSettings,
  sendWhatsAppNotification,
} from './whatsapp.js';

initDatabase();
cleanExpiredSessions();

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
const PORT = Number(process.env.PORT || 3001);
const SESSION_COOKIE = 'kbarrahman_admin_sid';
const SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours
const IS_PROD = process.env.NODE_ENV === 'production';

interface AdminSessionUser {
  id: number;
  username: string;
  display_name: string;
}

interface AuthedRequest extends Request {
  admin?: AdminSessionUser;
}

const VALID_DOC_CATEGORIES = new Set([
  'Kegiatan Belajar',
  'Keagamaan',
  'Lomba & Acara',
  'Fasilitas',
]);

const VALID_ACH_CATEGORIES = new Set([
  'Akademik',
  'Keagamaan',
  'Seni & Kreativitas',
  'Olahraga',
  'Lembaga & Guru',
]);

const VALID_ACH_LEVELS = new Set([
  'Internal',
  'Desa',
  'Kecamatan',
  'Kabupaten',
  'Provinsi',
  'Nasional',
  'Menyusul',
]);

const VALID_SPMB_STATUS = new Set(['Menunggu', 'Diverifikasi', 'Diterima', 'Ditolak']);

const VALID_SPMB_FILE_FIELDS = new Set([
  'file_kk',
  'file_ktp_ortu',
  'file_akta',
  'file_foto_anak',
]);

// Lightweight in-memory rate limiter for auth & public submissions
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function rateLimit(keyPrefix: string, maxRequests: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const now = Date.now();
    if (rateBuckets.size > 500) {
      for (const [k, v] of rateBuckets) {
        if (v.resetAt <= now) rateBuckets.delete(k);
      }
    }
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const key = `${keyPrefix}:${ip}`;
    const bucket = rateBuckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }
    if (bucket.count >= maxRequests) {
      res.status(429).json({
        error: 'Terlalu banyak percobaan. Silakan tunggu beberapa menit lalu coba lagi.',
      });
      return;
    }
    bucket.count += 1;
    next();
  };
}

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-eval'"],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
        imgSrc: ["'self'", 'data:', 'blob:'],
        connectSrc: ["'self'"],
        objectSrc: ["'none'"],
        frameAncestors: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'"],
        upgradeInsecureRequests: IS_PROD ? [] : null,
      },
    },
    frameguard: { action: 'deny' },
    hsts: IS_PROD ? { maxAge: 31536000, includeSubDomains: true } : false,
    crossOriginResourcePolicy: { policy: 'same-origin' },
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  })
);
app.use((_req, res, next) => {
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
  next();
});

// Block direct public probing of sensitive files, dotfiles, backups, or server directories
const EXPOSED_PATH_RE =
  /(^|\/)\.(env|git|htaccess|htpasswd|DS_Store)|(\.(sqlite|sqlite3|db|sql|bak|zip|tar|gz|log|map)$)|^\/(data|server|uploads)\//i;
app.use((req, res, next) => {
  if (EXPOSED_PATH_RE.test(req.path)) {
    res.status(404).json({ error: 'Tidak ditemukan.' });
    return;
  }
  next();
});

app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());

// Strict same-origin CORS & CSRF guard for cookie-authenticated endpoints
app.use('/api', (req, res, next) => {
  const expectedHost = (req.get('host') || '').toLowerCase();
  const origin = req.get('origin');
  const referer = req.get('referer');
  const secFetchSite = (req.get('sec-fetch-site') || '').toLowerCase();
  const isProtected = req.path.startsWith('/admin') || req.path.startsWith('/auth');
  const isMutating = !['GET', 'HEAD', 'OPTIONS'].includes(req.method);

  if (req.method === 'OPTIONS') {
    if (origin && expectedHost) {
      try {
        if (new URL(origin).host.toLowerCase() !== expectedHost) {
          res.status(403).end();
          return;
        }
      } catch {
        res.status(403).end();
        return;
      }
    }
    res.status(204).end();
    return;
  }

  if (isProtected && secFetchSite === 'cross-site') {
    logSecurityEvent('csrf_blocked', 'unknown', req.ip || '', `Cross-site ${req.method} ${req.path}`);
    res.status(403).json({ error: 'Permintaan lintas situs ditolak demi keamanan.' });
    return;
  }

  if (isMutating && (req.path.startsWith('/admin') || req.path === '/auth/logout')) {
    const sourceHeader = origin || referer;
    if (sourceHeader && expectedHost) {
      try {
        const parsed = new URL(sourceHeader);
        if (parsed.host.toLowerCase() !== expectedHost) {
          logSecurityEvent('csrf_blocked', 'unknown', req.ip || '', `Origin mismatch ${sourceHeader}`);
          res.status(403).json({ error: 'Permintaan lintas origin ditolak demi keamanan.' });
          return;
        }
      } catch {
        res.status(403).json({ error: 'Header origin tidak valid.' });
        return;
      }
    }
  }
  next();
});

function cleanText(value: unknown, maxLen = 500): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function parsePositiveInt(value: unknown, fallback: number, min: number, max: number): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  const rounded = Math.floor(num);
  if (rounded < min || rounded > max) return fallback;
  return rounded;
}

function parseBoolFlag(value: unknown, fallback = false): number {
  if (value === undefined || value === null || value === '') return fallback ? 1 : 0;
  if (value === true || value === 'true' || value === '1' || value === 1) return 1;
  return 0;
}

function generateSpmbCode(): string {
  const year = new Date().getFullYear();
  const prefix = `SPMB-${year}-`;
  const row = db
    .prepare(
      'SELECT kode_pendaftaran FROM spmb_requests WHERE kode_pendaftaran LIKE ? ORDER BY id DESC LIMIT 1'
    )
    .get(`${prefix}%`) as { kode_pendaftaran?: string } | undefined;

  let nextSeq = 1;
  if (row?.kode_pendaftaran) {
    const parts = row.kode_pendaftaran.split('-');
    const last = Number(parts[2]);
    if (Number.isFinite(last) && last >= 1) {
      nextSeq = last + 1;
    }
  }
  return `${prefix}${String(nextSeq).padStart(4, '0')}`;
}

function csvSafeCell(value: unknown): string {
  const raw = String(value ?? '');
  const guarded = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${guarded.replaceAll('"', '""')}"`;
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction): void {
  cleanExpiredSessions();
  const rawToken = req.cookies?.[SESSION_COOKIE];
  if (typeof rawToken !== 'string' || rawToken.length < 32) {
    res.status(401).json({ error: 'Sesi admin tidak ditemukan. Silakan masuk terlebih dahulu.' });
    return;
  }

  const tokenHash = hashToken(rawToken);
  const now = new Date().toISOString();
  const row = db
    .prepare(
      `
      SELECT a.id, a.username, a.display_name
      FROM sessions s
      JOIN admins a ON a.id = s.admin_id
      WHERE s.token_hash = ? AND s.expires_at > ?
    `
    )
    .get(tokenHash, now) as AdminSessionUser | undefined;

  if (!row) {
    res.clearCookie(SESSION_COOKIE, {
    path: '/',
    httpOnly: true,
    sameSite: 'strict',
    secure: IS_PROD || req.secure,
  });
    res.status(401).json({ error: 'Sesi admin telah berakhir. Silakan masuk kembali.' });
    return;
  }

  req.admin = row;
  next();
}

function serveSafePublicMedia(folder: MediaFolder, dir: string) {
  return async (req: Request, res: Response) => {
    const raw = String(req.params.filename || '');
    const safeName = path.basename(raw);
    if (!safeName || safeName !== raw || safeName.startsWith('.')) {
      res.status(400).json({ error: 'Nama berkas tidak valid.' });
      return;
    }
    const stored = await readStoredFile(folder, dir, safeName);
    if (!stored) {
      res.status(404).json({ error: 'Berkas tidak ditemukan.' });
      return;
    }
    res.setHeader('Content-Type', stored.contentType || contentTypeForExt(safeName));
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.send(stored.buffer);
  };
}

// Public uploaded media ONLY for docs & prestasi (SPMB files stay strictly private behind auth)
app.get('/media/docs/:filename', serveSafePublicMedia('docs', DOCS_UPLOAD_DIR));
app.get('/media/prestasi/:filename', serveSafePublicMedia('prestasi', PRESTASI_UPLOAD_DIR));

// Synchronize latest persistent SQLite snapshot from private Vercel Blob before handling API traffic
app.use('/api', async (req, res, next) => {
  if (req.path.startsWith('/admin') || req.path === '/spmb/status' || req.path.startsWith('/auth')) {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  }
  if (req.path === '/health') {
    next();
    return;
  }
  try {
    await syncDbFromRemote();
  } catch (err) {
    console.error('[DB-SYNC-READ]', err);
  }
  next();
});

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'kb-arrahman-api', storage: USE_BLOB_STORAGE ? 'vercel-blob' : 'local-sqlite' });
});

// Admin authentication
app.post('/api/auth/login', rateLimit('login', 20, 15 * 60 * 1000), async (req, res) => {
  const username = cleanText(req.body?.username, 80);
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const clientIp = req.ip || req.socket.remoteAddress || 'unknown';

  if (!username || !password) {
    res.status(400).json({ error: 'Username dan kata sandi wajib diisi.' });
    return;
  }

  const lockKey = `${username.toLowerCase()}|${clientIp}`;
  const lockStatus = checkLoginLockout(lockKey);
  if (lockStatus.locked) {
    res.status(429).json({
      error: `Terlalu banyak percobaan gagal login. Akun dikunci sementara selama ${lockStatus.retryMinutes} menit.`,
    });
    return;
  }

  const admin = db
    .prepare('SELECT id, username, display_name, password_hash FROM admins WHERE username = ?')
    .get(username) as
    | { id: number; username: string; display_name: string; password_hash: string }
    | undefined;

  if (!admin || !verifyPassword(password, admin.password_hash)) {
    const fail = recordLoginFailure(lockKey);
    logSecurityEvent(
      fail.lockedNow ? 'login_locked' : 'login_failed',
      username,
      clientIp,
      fail.lockedNow ? 'Akun dikunci 15 menit setelah 5x gagal login' : `Gagal login ke-${fail.failures}`
    );
    await syncDbToRemote();
    res.status(fail.lockedNow ? 429 : 401).json({
      error: fail.lockedNow
        ? 'Terlalu banyak percobaan gagal login (5x). Akun dikunci sementara selama 15 menit.'
        : 'Username atau kata sandi salah.',
    });
    return;
  }

  clearLoginFailures(lockKey);
  cleanExpiredSessions();
  const token = generateSessionToken();
  const tokenHash = hashToken(token);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_TTL_MS);

  db.prepare(
    'INSERT INTO sessions (token_hash, admin_id, expires_at, created_at) VALUES (?, ?, ?, ?)'
  ).run(tokenHash, admin.id, expiresAt.toISOString(), now.toISOString());
  logSecurityEvent('login_success', admin.username, clientIp, 'Berhasil masuk panel admin');
  await syncDbToRemote();

  res.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'strict',
    secure: IS_PROD || req.secure,
    maxAge: SESSION_TTL_MS,
    path: '/',
  });

  res.json({
    admin: {
      id: admin.id,
      username: admin.username,
      display_name: admin.display_name,
    },
  });
});

app.post('/api/auth/logout', async (req, res) => {
  const rawToken = req.cookies?.[SESSION_COOKIE];
  if (typeof rawToken === 'string' && rawToken.length >= 32) {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hashToken(rawToken));
    await syncDbToRemote();
  }
  res.clearCookie(SESSION_COOKIE, {
    path: '/',
    httpOnly: true,
    sameSite: 'strict',
    secure: IS_PROD || req.secure,
  });
  res.json({ ok: true });
});

app.get('/api/auth/session', (req, res) => {
  cleanExpiredSessions();
  const rawToken = req.cookies?.[SESSION_COOKIE];
  if (typeof rawToken !== 'string' || rawToken.length < 32) {
    res.json({ admin: null });
    return;
  }
  const row = db
    .prepare(
      `SELECT a.id, a.username, a.display_name
       FROM sessions s
       JOIN admins a ON a.id = s.admin_id
       WHERE s.token_hash = ? AND s.expires_at > ?`
    )
    .get(hashToken(rawToken), new Date().toISOString()) as AdminSessionUser | undefined;
  res.json({ admin: row || null });
});

app.get('/api/auth/me', requireAdmin, (req: AuthedRequest, res) => {
  res.json({ admin: req.admin });
});

app.patch('/api/admin/account', requireAdmin, async (req: AuthedRequest, res) => {
  const adminId = req.admin!.id;
  const displayName = cleanText(req.body?.display_name, 80);
  const username = cleanText(req.body?.username, 50);
  const currentPassword =
    typeof req.body?.current_password === 'string' ? req.body.current_password : '';
  const newPassword = typeof req.body?.new_password === 'string' ? req.body.new_password : '';

  const row = db
    .prepare('SELECT id, username, display_name, password_hash FROM admins WHERE id = ?')
    .get(adminId) as
    | { id: number; username: string; display_name: string; password_hash: string }
    | undefined;

  if (!row) {
    res.status(404).json({ error: 'Akun admin tidak ditemukan.' });
    return;
  }

  if (!currentPassword || !verifyPassword(currentPassword, row.password_hash)) {
    res.status(400).json({ error: 'Kata sandi saat ini tidak sesuai.' });
    return;
  }

  const nextUsername = username || row.username;
  const nextDisplay = displayName || row.display_name;

  if (!/^[a-zA-Z0-9_.-]{3,50}$/.test(nextUsername)) {
    res.status(400).json({
      error: 'Username harus 3-50 karakter (huruf, angka, titik, garis bawah, atau strip).',
    });
    return;
  }

  if (newPassword) {
    const pwdErr = validateStrongPassword(newPassword);
    if (pwdErr) {
      res.status(400).json({ error: pwdErr });
      return;
    }
  }

  const dup = db
    .prepare('SELECT id FROM admins WHERE username = ? AND id != ?')
    .get(nextUsername, adminId);
  if (dup) {
    res.status(409).json({ error: 'Username tersebut sudah digunakan.' });
    return;
  }

  const nextHash = newPassword ? hashPassword(newPassword) : row.password_hash;
  const now = new Date().toISOString();

  db.prepare(
    'UPDATE admins SET username = ?, display_name = ?, password_hash = ?, updated_at = ? WHERE id = ?'
  ).run(nextUsername, nextDisplay, nextHash, now, adminId);
  if (newPassword) {
    const currentRawToken = req.cookies?.[SESSION_COOKIE];
    if (typeof currentRawToken === 'string' && currentRawToken.length >= 32) {
      db.prepare('DELETE FROM sessions WHERE admin_id = ? AND token_hash != ?').run(
        adminId,
        hashToken(currentRawToken)
      );
    } else {
      db.prepare('DELETE FROM sessions WHERE admin_id = ?').run(adminId);
    }
    logSecurityEvent(
      'password_changed',
      nextUsername,
      req.ip || '',
      'Kata sandi admin diubah dan sesi lama dicabut'
    );
  }
  await syncDbToRemote();

  res.json({
    admin: { id: adminId, username: nextUsername, display_name: nextDisplay },
    message: 'Pengaturan akun admin berhasil diperbarui.',
  });
});

app.get('/api/admin/security-logs', requireAdmin, (_req, res) => {
  const logs = db
    .prepare(
      'SELECT id, event, actor, ip, detail, created_at FROM security_logs ORDER BY id DESC LIMIT 30'
    )
    .all();
  res.json({ logs });
});

// Admin WhatsApp notification settings & live test
app.get('/api/admin/whatsapp-settings', requireAdmin, (_req, res) => {
  res.json({ settings: getWaPublicSettings() });
});

app.patch('/api/admin/whatsapp-settings', requireAdmin, async (req, res) => {
  try {
    const settings = saveWaSettings({
      provider: cleanText(req.body?.provider, 30) || 'off',
      target_phone: cleanText(req.body?.target_phone, 30),
      api_token: typeof req.body?.api_token === 'string' ? req.body.api_token : undefined,
      clear_token: Boolean(req.body?.clear_token),
      webhook_url: typeof req.body?.webhook_url === 'string' ? req.body.webhook_url : '',
      meta_phone_id: cleanText(req.body?.meta_phone_id, 60),
    });
    await syncDbToRemote();
    res.json({
      settings,
      message: settings.enabled
        ? 'Notifikasi WhatsApp otomatis aktif dan siap mengirim saat ada pendaftar SPMB.'
        : 'Pengaturan notifikasi WhatsApp berhasil disimpan.',
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal menyimpan pengaturan WhatsApp.';
    res.status(400).json({ error: message });
  }
});

app.post('/api/admin/whatsapp-test', requireAdmin, async (_req, res) => {
  const testMsg = [
    '*TES NOTIFIKASI SPMB - KB AR-RAHMAN*',
    'Halo Ibu Susmiah, koneksi notifikasi WhatsApp otomatis dari website KB Ar-Rahman berhasil terhubung.',
    `Waktu uji: ${new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })} WIB`,
  ].join('\n');

  const result = await sendWhatsAppNotification(testMsg, { event: 'spmb.test' });
  await syncDbToRemote();
  const settings = getWaPublicSettings();
  if (!result.ok) {
    res.status(400).json({ error: result.detail, settings });
    return;
  }
  res.json({ ok: true, message: result.detail, settings });
});

// Public documentation
app.get('/api/documentation', (req, res) => {
  const category = cleanText(req.query.category, 60);
  let rows: Record<string, unknown>[];
  if (category && category !== 'Semua' && VALID_DOC_CATEGORIES.has(category)) {
    rows = db
      .prepare(
        `SELECT id, title, description, category, activity_date, image_url, is_featured, created_at, updated_at
         FROM documentation
         WHERE is_visible = 1 AND category = ?
         ORDER BY is_featured DESC, id DESC`
      )
      .all(category);
  } else {
    rows = db
      .prepare(
        `SELECT id, title, description, category, activity_date, image_url, is_featured, created_at, updated_at
         FROM documentation
         WHERE is_visible = 1
         ORDER BY is_featured DESC, id DESC`
      )
      .all();
  }
  res.json({ items: rows });
});

// Public achievements
app.get('/api/achievements', (_req, res) => {
  const rows = db
    .prepare(
      `SELECT id, title, level, year, recipient, organizer, category, description, image_url, is_placeholder, created_at, updated_at
       FROM achievements
       WHERE is_visible = 1
       ORDER BY is_placeholder ASC, CAST(NULLIF(year, '') AS INTEGER) DESC, id ASC`
    )
    .all();
  res.json({ items: rows });
});

// Public SPMB submission (no login required)
app.post(
  '/api/spmb',
  rateLimit('spmb', 15, 15 * 60 * 1000),
  spmbUpload.fields([
    { name: 'file_kk', maxCount: 1 },
    { name: 'file_ktp_ortu', maxCount: 1 },
  ]),
  async (req, res) => {
    const uploaded = (req.files || {}) as Record<string, Express.Multer.File[]>;

    const cleanupUploaded = () => {
      for (const list of Object.values(uploaded)) {
        for (const f of list) {
          safeDeleteFile(SPMB_UPLOAD_DIR, f.filename);
        }
      }
    };

    try {
      const pickFile = (field: string): string => {
        const list = uploaded[field];
        if (!list || list.length === 0) return '';
        const f = list[0];
        if (!verifyMagicBytes(f.path, true, false)) {
          throw new Error(
            `Berkas ${field === 'file_kk' ? 'Fotocopy KK' : 'Fotocopy KTP'} rusak atau bukan format PDF, JPEG, atau PNG.`
          );
        }
        return f.filename;
      };

      const file_kk = pickFile('file_kk');
      const file_ktp_ortu = pickFile('file_ktp_ortu');

      // A. Identitas Peserta Didik
      const nama_lengkap = cleanText(req.body?.nama_lengkap, 120);
      const nama_panggilan = cleanText(req.body?.nama_panggilan, 60);
      const tempat_lahir = cleanText(req.body?.tempat_lahir, 80);
      const tanggal_lahir = cleanText(req.body?.tanggal_lahir, 20);
      const jenis_kelamin = cleanText(req.body?.jenis_kelamin, 20);
      const agama = cleanText(req.body?.agama, 30);
      const anak_ke = parsePositiveInt(req.body?.anak_ke, -1, 1, 20);
      const alamat_lengkap = cleanText(req.body?.alamat_lengkap, 350);
      const kewarganegaraan = cleanText(req.body?.kewarganegaraan, 60);

      // B. Identitas Orang Tua / Wali
      const nama_ortu = cleanText(req.body?.nama_ortu, 120);
      const tempat_lahir_ortu = cleanText(req.body?.tempat_lahir_ortu, 80);
      const tanggal_lahir_ortu = cleanText(req.body?.tanggal_lahir_ortu, 20);
      const agama_ortu = cleanText(req.body?.agama_ortu, 30);
      const no_hp_ortu = cleanText(req.body?.no_hp_ortu, 25).replace(/[\s()-]/g, '');
      const pekerjaan_ortu = cleanText(req.body?.pekerjaan_ortu, 100);
      const pendidikan_ortu = cleanText(req.body?.pendidikan_ortu, 60);

      const errors = validateServerSpmbFields({
        nama_lengkap,
        nama_panggilan,
        tempat_lahir,
        tanggal_lahir,
        jenis_kelamin,
        agama,
        anak_ke,
        alamat_lengkap,
        kewarganegaraan,
        nama_ortu,
        tempat_lahir_ortu,
        tanggal_lahir_ortu,
        agama_ortu,
        no_hp_ortu,
        pekerjaan_ortu,
        pendidikan_ortu,
      });

      if (!file_kk) errors.push('Fotocopy KK (PDF, JPEG, atau PNG) wajib diunggah.');
      if (!file_ktp_ortu) errors.push('Fotocopy KTP orang tua/wali (PDF, JPEG, atau PNG) wajib diunggah.');

      if (errors.length > 0) {
        cleanupUploaded();
        res.status(400).json({ error: errors[0], errors });
        return;
      }

      // Compute approximate child age from tanggal_lahir for reporting columns
      let umur_tahun = 0;
      let umur_bulan = 0;
      const birth = new Date(`${tanggal_lahir}T00:00:00`);
      const today = new Date();
      if (!Number.isNaN(birth.getTime()) && birth <= today) {
        umur_tahun = today.getFullYear() - birth.getFullYear();
        umur_bulan = today.getMonth() - birth.getMonth();
        if (today.getDate() < birth.getDate()) umur_bulan -= 1;
        if (umur_bulan < 0) {
          umur_tahun = Math.max(0, umur_tahun - 1);
          umur_bulan += 12;
        }
      }

      // Persist private KK & KTP files to Blob before committing row, and refresh DB after upload stream finishes
      await Promise.all([
        persistFile('spmb', SPMB_UPLOAD_DIR, file_kk),
        persistFile('spmb', SPMB_UPLOAD_DIR, file_ktp_ortu),
      ]);
      await syncDbFromRemote();

      const now = new Date().toISOString();
      const kode_pendaftaran = await commitDbMutation(() => {
        const nextKode = generateSpmbCode();
        db.prepare(
          `
          INSERT INTO spmb_requests (
            kode_pendaftaran, nama_lengkap, nama_panggilan, nik_anak, jenis_kelamin,
            tempat_lahir, tanggal_lahir, umur_tahun, umur_bulan, agama,
            anak_ke, jumlah_saudara, alamat_lengkap, rt_rw, desa_kelurahan, kecamatan,
            kewarganegaraan, nama_ortu, tempat_lahir_ortu, tanggal_lahir_ortu,
            agama_ortu, pekerjaan_ortu, pendidikan_ortu,
            nama_ayah, pekerjaan_ayah, nama_ibu, pekerjaan_ibu,
            no_kk, no_hp_ortu, email_ortu, riwayat_kesehatan, catatan_ortu,
            file_kk, file_ktp_ortu, file_akta, file_foto_anak,
            status, catatan_admin, created_at, updated_at
          ) VALUES (
            ?, ?, ?, '', ?,
            ?, ?, ?, ?, ?,
            ?, 0, ?, '', '', '',
            ?, ?, ?, ?,
            ?, ?, ?,
            ?, ?, '', '',
            '', ?, '', '', '',
            ?, ?, '', '',
            'Menunggu', '', ?, ?
          )
        `
        ).run(
          nextKode,
          nama_lengkap,
          nama_panggilan,
          jenis_kelamin,
          tempat_lahir,
          tanggal_lahir,
          umur_tahun,
          umur_bulan,
          agama,
          anak_ke,
          alamat_lengkap,
          kewarganegaraan,
          nama_ortu,
          tempat_lahir_ortu,
          tanggal_lahir_ortu,
          agama_ortu,
          pekerjaan_ortu,
          pendidikan_ortu,
          nama_ortu,
          pekerjaan_ortu,
          no_hp_ortu,
          file_kk,
          file_ktp_ortu,
          now,
          now
        );
        return nextKode;
      });

      const waAutoEnabled = isWaAutoNotifyConfigured();
      notifySpmbToAdminWhatsApp({
        kode_pendaftaran,
        nama_lengkap,
        nama_panggilan,
        tempat_lahir,
        tanggal_lahir,
        jenis_kelamin,
        agama,
        anak_ke,
        alamat_lengkap,
        kewarganegaraan,
        nama_ortu,
        tempat_lahir_ortu,
        tanggal_lahir_ortu,
        agama_ortu,
        no_hp_ortu,
        pekerjaan_ortu,
        pendidikan_ortu,
        created_at: now,
      });

      res.status(201).json({
        message: 'Pendaftaran SPMB berhasil dikirim. Simpan kode pendaftaran Anda untuk cek status.',
        receipt: {
          kode_pendaftaran,
          nama_lengkap,
          nama_panggilan,
          tempat_lahir,
          tanggal_lahir,
          jenis_kelamin,
          agama,
          kewarganegaraan,
          nama_ortu,
          no_hp_ortu,
          status: 'Menunggu',
          created_at: now,
          wa_auto_enabled: waAutoEnabled,
          berkas: {
            kk: Boolean(file_kk),
            ktp_ortu: Boolean(file_ktp_ortu),
          },
        },
      });
    } catch (err) {
      cleanupUploaded();
      const message = err instanceof Error ? err.message : 'Gagal mengirim pendaftaran SPMB.';
      res.status(400).json({ error: message });
    }
  }
);

// Public non-sensitive status check by kode_pendaftaran
app.get('/api/spmb/status', rateLimit('spmb-status', 40, 15 * 60 * 1000), (req, res) => {
  const kode = cleanText(req.query.kode, 30).toUpperCase();
  if (!kode || !/^SPMB-\d{4}-\d{4}$/.test(kode)) {
    res.status(400).json({
      error: 'Format kode tidak valid. Contoh format: SPMB-2026-0001.',
    });
    return;
  }

  const row = db
    .prepare(
      'SELECT kode_pendaftaran, nama_lengkap, status, catatan_admin, created_at, updated_at FROM spmb_requests WHERE kode_pendaftaran = ?'
    )
    .get(kode) as
    | {
        kode_pendaftaran: string;
        nama_lengkap: string;
        status: string;
        catatan_admin: string;
        created_at: string;
        updated_at: string;
      }
    | undefined;

  if (!row) {
    res.status(404).json({
      error: `Kode pendaftaran ${kode} tidak ditemukan. Periksa kembali penulisan kode Anda.`,
    });
    return;
  }

  res.json({
    result: {
      kode_pendaftaran: row.kode_pendaftaran,
      nama_lengkap: row.nama_lengkap,
      nama_samaran: row.nama_lengkap,
      status: row.status,
      catatan_admin: row.catatan_admin,
      created_at: row.created_at,
      updated_at: row.updated_at,
    },
  });
});

// Admin dashboard summary
app.get('/api/admin/summary', requireAdmin, (_req, res) => {
  const totalSpmb = (db.prepare('SELECT COUNT(*) as c FROM spmb_requests').get() as { c: number }).c;
  const menunggu = (
    db.prepare("SELECT COUNT(*) as c FROM spmb_requests WHERE status = 'Menunggu'").get() as {
      c: number;
    }
  ).c;
  const diverifikasi = (
    db.prepare("SELECT COUNT(*) as c FROM spmb_requests WHERE status = 'Diverifikasi'").get() as {
      c: number;
    }
  ).c;
  const diterima = (
    db.prepare("SELECT COUNT(*) as c FROM spmb_requests WHERE status = 'Diterima'").get() as {
      c: number;
    }
  ).c;
  const ditolak = (
    db.prepare("SELECT COUNT(*) as c FROM spmb_requests WHERE status = 'Ditolak'").get() as {
      c: number;
    }
  ).c;
  const totalDocs = (db.prepare('SELECT COUNT(*) as c FROM documentation').get() as { c: number }).c;
  const visibleDocs = (
    db.prepare('SELECT COUNT(*) as c FROM documentation WHERE is_visible = 1').get() as {
      c: number;
    }
  ).c;
  const totalAch = (db.prepare('SELECT COUNT(*) as c FROM achievements').get() as { c: number }).c;
  const placeholderAch = (
    db.prepare('SELECT COUNT(*) as c FROM achievements WHERE is_placeholder = 1').get() as {
      c: number;
    }
  ).c;

  const recentSpmb = db
    .prepare(
      `SELECT id, kode_pendaftaran, nama_lengkap, umur_tahun, umur_bulan, nama_ortu, nama_ibu, no_hp_ortu, status, created_at
       FROM spmb_requests
       ORDER BY id DESC
       LIMIT 5`
    )
    .all();

  res.json({
    counts: {
      totalSpmb,
      menunggu,
      diverifikasi,
      diterima,
      ditolak,
      totalDocs,
      visibleDocs,
      totalAch,
      placeholderAch,
    },
    recentSpmb,
  });
});

function buildSpmbQueryFilters(query: Record<string, unknown>): {
  where: string;
  params: string[];
} {
  const status = cleanText(query.status, 30);
  const q = cleanText(query.q, 100);
  const year = cleanText(query.year, 10);

  const clauses: string[] = [];
  const params: string[] = [];

  if (status && status !== 'Semua' && VALID_SPMB_STATUS.has(status)) {
    clauses.push('status = ?');
    params.push(status);
  }
  if (year && /^\d{4}$/.test(year)) {
    clauses.push('substr(created_at, 1, 4) = ?');
    params.push(year);
  }
  if (q) {
    const like = `%${q}%`;
    clauses.push(
      '(kode_pendaftaran LIKE ? OR nama_lengkap LIKE ? OR nama_panggilan LIKE ? OR nama_ortu LIKE ? OR nama_ayah LIKE ? OR nama_ibu LIKE ? OR no_hp_ortu LIKE ?)'
    );
    params.push(like, like, like, like, like, like, like);
  }

  return {
    where: clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '',
    params,
  };
}

// Admin SPMB endpoints
app.get('/api/admin/spmb', requireAdmin, (req, res) => {
  const { where, params } = buildSpmbQueryFilters(req.query as Record<string, unknown>);
  const items = db
    .prepare(`SELECT * FROM spmb_requests ${where} ORDER BY id DESC`)
    .all(...params);

  res.json({ items });
});

app.get('/api/admin/spmb/export/xlsx', requireAdmin, async (req, res) => {
  try {
    const { where, params } = buildSpmbQueryFilters(req.query as Record<string, unknown>);
    const items = db
      .prepare(`SELECT * FROM spmb_requests ${where} ORDER BY id DESC`)
      .all(...params) as unknown as SpmbExportRow[];
    const buffer = await buildSpmbExcelBuffer(items);
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader('Content-Disposition', 'attachment; filename="Data-SPMB-KB-ArRahman.xlsx"');
    res.send(buffer);
  } catch (err) {
    console.error('Excel export failed:', err);
    res.status(500).json({ error: 'Gagal membuat file Excel data SPMB.' });
  }
});

app.get('/api/admin/spmb/export/csv', requireAdmin, (req, res) => {
  const { where, params } = buildSpmbQueryFilters(req.query as Record<string, unknown>);
  const items = db
    .prepare(`SELECT * FROM spmb_requests ${where} ORDER BY id DESC`)
    .all(...params) as unknown as SpmbExportRow[];
  const csv = buildSpmbCsv(items);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="Data-SPMB-KB-ArRahman.csv"');
  res.send(csv);
});

app.get('/api/admin/spmb/:id/file/:field', requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const field = String(req.params.field || '');
  if (!Number.isInteger(id) || id < 1 || !VALID_SPMB_FILE_FIELDS.has(field)) {
    res.status(400).json({ error: 'Permintaan berkas tidak valid.' });
    return;
  }

  const row = db
    .prepare(
      'SELECT kode_pendaftaran, file_kk, file_ktp_ortu, file_akta, file_foto_anak FROM spmb_requests WHERE id = ?'
    )
    .get(id) as Record<string, string> | undefined;

  if (!row) {
    res.status(404).json({ error: 'Data pendaftar tidak ditemukan.' });
    return;
  }

  const stored = row[field];
  if (!stored) {
    res.status(404).json({ error: 'Berkas belum diunggah oleh pendaftar.' });
    return;
  }

  const safeName = path.basename(stored);
  const fileData = await readStoredFile('spmb', SPMB_UPLOAD_DIR, safeName);
  if (!fileData) {
    res.status(404).json({ error: 'Berkas tidak ditemukan di server.' });
    return;
  }

  const download = req.query.download === '1';
  const ext = path.extname(safeName);
  const label = field.replace('file_', '');
  const friendlyName = `${row.kode_pendaftaran}-${label}${ext}`;

  res.setHeader('Content-Type', fileData.contentType || contentTypeForExt(safeName));
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader(
    'Content-Disposition',
    `${download ? 'attachment' : 'inline'}; filename="${friendlyName}"`
  );
  res.send(fileData.buffer);
});

app.patch('/api/admin/spmb/:id', requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    res.status(400).json({ error: 'ID pendaftar tidak valid.' });
    return;
  }

  const existing = db.prepare('SELECT * FROM spmb_requests WHERE id = ?').get(id) as
    | Record<string, string | number>
    | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Data pendaftar tidak ditemukan.' });
    return;
  }

  const nextStatus = cleanText(req.body?.status, 30) || String(existing.status);
  if (!VALID_SPMB_STATUS.has(nextStatus)) {
    res.status(400).json({ error: 'Status pendaftaran tidak valid.' });
    return;
  }

  const catatan_admin =
    req.body?.catatan_admin !== undefined
      ? cleanText(req.body.catatan_admin, 500)
      : String(existing.catatan_admin || '');

  const nama_lengkap =
    req.body?.nama_lengkap !== undefined
      ? cleanText(req.body.nama_lengkap, 120)
      : String(existing.nama_lengkap || '');
  const nama_panggilan =
    req.body?.nama_panggilan !== undefined
      ? cleanText(req.body.nama_panggilan, 60)
      : String(existing.nama_panggilan || '');
  const tempat_lahir =
    req.body?.tempat_lahir !== undefined
      ? cleanText(req.body.tempat_lahir, 80)
      : String(existing.tempat_lahir || '');
  const tanggal_lahir =
    req.body?.tanggal_lahir !== undefined
      ? cleanText(req.body.tanggal_lahir, 20)
      : String(existing.tanggal_lahir || '');
  const jenis_kelamin =
    req.body?.jenis_kelamin !== undefined
      ? cleanText(req.body.jenis_kelamin, 20)
      : String(existing.jenis_kelamin || '');
  const agama =
    req.body?.agama !== undefined ? cleanText(req.body.agama, 30) : String(existing.agama || '');
  const anak_ke =
    req.body?.anak_ke !== undefined
      ? parsePositiveInt(req.body.anak_ke, -1, 1, 20)
      : Number(existing.anak_ke || 1);
  const kewarganegaraan =
    req.body?.kewarganegaraan !== undefined
      ? cleanText(req.body.kewarganegaraan, 60)
      : String(existing.kewarganegaraan || 'Indonesia');
  const alamat_lengkap =
    req.body?.alamat_lengkap !== undefined
      ? cleanText(req.body.alamat_lengkap, 350)
      : String(existing.alamat_lengkap || '');

  const nama_ortu =
    req.body?.nama_ortu !== undefined
      ? cleanText(req.body.nama_ortu, 120)
      : String(existing.nama_ortu || existing.nama_ibu || existing.nama_ayah || '');
  const tempat_lahir_ortu =
    req.body?.tempat_lahir_ortu !== undefined
      ? cleanText(req.body.tempat_lahir_ortu, 80)
      : String(existing.tempat_lahir_ortu || '');
  const tanggal_lahir_ortu =
    req.body?.tanggal_lahir_ortu !== undefined
      ? cleanText(req.body.tanggal_lahir_ortu, 20)
      : String(existing.tanggal_lahir_ortu || '');
  const agama_ortu =
    req.body?.agama_ortu !== undefined
      ? cleanText(req.body.agama_ortu, 30)
      : String(existing.agama_ortu || '');
  const no_hp_ortu =
    req.body?.no_hp_ortu !== undefined
      ? cleanText(req.body.no_hp_ortu, 25).replace(/\s+/g, '')
      : String(existing.no_hp_ortu || '');
  const pekerjaan_ortu =
    req.body?.pekerjaan_ortu !== undefined
      ? cleanText(req.body.pekerjaan_ortu, 100)
      : String(existing.pekerjaan_ortu || existing.pekerjaan_ibu || existing.pekerjaan_ayah || '');
  const pendidikan_ortu =
    req.body?.pendidikan_ortu !== undefined
      ? cleanText(req.body.pendidikan_ortu, 60)
      : String(existing.pendidikan_ortu || '');

  const fieldErrors = validateServerSpmbFields({
    nama_lengkap,
    nama_panggilan,
    tempat_lahir,
    tanggal_lahir,
    jenis_kelamin,
    agama,
    anak_ke,
    alamat_lengkap,
    kewarganegaraan,
    nama_ortu,
    tempat_lahir_ortu,
    tanggal_lahir_ortu,
    agama_ortu,
    no_hp_ortu,
    pekerjaan_ortu,
    pendidikan_ortu,
  });
  if (fieldErrors.length > 0) {
    res.status(400).json({ error: fieldErrors[0] });
    return;
  }

  let umur_tahun = Number(existing.umur_tahun || 0);
  let umur_bulan = Number(existing.umur_bulan || 0);
  const birth = new Date(`${tanggal_lahir}T00:00:00`);
  const today = new Date();
  if (!Number.isNaN(birth.getTime()) && birth <= today) {
    umur_tahun = today.getFullYear() - birth.getFullYear();
    umur_bulan = today.getMonth() - birth.getMonth();
    if (today.getDate() < birth.getDate()) umur_bulan -= 1;
    if (umur_bulan < 0) {
      umur_tahun = Math.max(0, umur_tahun - 1);
      umur_bulan += 12;
    }
  }

  const now = new Date().toISOString();

  db.prepare(
    `UPDATE spmb_requests
     SET status = ?, catatan_admin = ?,
         nama_lengkap = ?, nama_panggilan = ?, tempat_lahir = ?, tanggal_lahir = ?,
         umur_tahun = ?, umur_bulan = ?, jenis_kelamin = ?, agama = ?, anak_ke = ?,
         kewarganegaraan = ?, alamat_lengkap = ?,
         nama_ortu = ?, nama_ayah = ?, tempat_lahir_ortu = ?, tanggal_lahir_ortu = ?,
         agama_ortu = ?, no_hp_ortu = ?, pekerjaan_ortu = ?, pekerjaan_ayah = ?,
         pendidikan_ortu = ?, updated_at = ?
     WHERE id = ?`
  ).run(
    nextStatus,
    catatan_admin,
    nama_lengkap,
    nama_panggilan,
    tempat_lahir,
    tanggal_lahir,
    umur_tahun,
    umur_bulan,
    jenis_kelamin,
    agama,
    anak_ke,
    kewarganegaraan,
    alamat_lengkap,
    nama_ortu,
    nama_ortu,
    tempat_lahir_ortu,
    tanggal_lahir_ortu,
    agama_ortu,
    no_hp_ortu,
    pekerjaan_ortu,
    pekerjaan_ortu,
    pendidikan_ortu,
    now,
    id
  );
  await syncDbToRemote();

  const updated = db.prepare('SELECT * FROM spmb_requests WHERE id = ?').get(id);
  res.json({ item: updated, message: 'Data dan status pendaftaran berhasil diperbarui.' });
});

app.delete('/api/admin/spmb/:id', requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    res.status(400).json({ error: 'ID pendaftar tidak valid.' });
    return;
  }

  const row = db
    .prepare('SELECT file_kk, file_ktp_ortu, file_akta, file_foto_anak FROM spmb_requests WHERE id = ?')
    .get(id) as Record<string, string> | undefined;

  if (!row) {
    res.status(404).json({ error: 'Data pendaftar tidak ditemukan.' });
    return;
  }

  db.prepare('DELETE FROM spmb_requests WHERE id = ?').run(id);
  logSecurityEvent('spmb_deleted', (req as AuthedRequest).admin?.username || 'admin', req.ip || '', `Menghapus SPMB ID #${id}`);
  await syncDbToRemote();
  await Promise.all([
    deleteStoredFile('spmb', SPMB_UPLOAD_DIR, row.file_kk),
    deleteStoredFile('spmb', SPMB_UPLOAD_DIR, row.file_ktp_ortu),
    deleteStoredFile('spmb', SPMB_UPLOAD_DIR, row.file_akta),
    deleteStoredFile('spmb', SPMB_UPLOAD_DIR, row.file_foto_anak),
  ]);

  res.json({ ok: true, message: 'Data pendaftar SPMB berhasil dihapus.' });
});

// Admin documentation endpoints
app.get('/api/admin/documentation', requireAdmin, (_req, res) => {
  const items = db
    .prepare('SELECT * FROM documentation ORDER BY is_featured DESC, id DESC')
    .all();
  res.json({ items });
});

app.post(
  '/api/admin/documentation',
  requireAdmin,
  docsImageUpload.single('image'),
  async (req, res) => {
    const file = req.file;
    const cleanup = () => {
      if (file) safeDeleteFile(DOCS_UPLOAD_DIR, file.filename);
    };

    try {
      if (!file) {
        res.status(400).json({ error: 'Foto dokumentasi wajib diunggah (JPG/PNG/WEBP).' });
        return;
      }
      if (!verifyMagicBytes(file.path, false)) {
        cleanup();
        res.status(400).json({ error: 'Berkas foto tidak valid atau rusak.' });
        return;
      }

      const title = cleanText(req.body?.title, 140);
      const description = cleanText(req.body?.description, 500);
      const category = cleanText(req.body?.category, 60);
      const activity_date = cleanText(req.body?.activity_date, 20);
      const is_featured = parseBoolFlag(req.body?.is_featured, false);
      const is_visible = parseBoolFlag(req.body?.is_visible, true);

      if (title.length < 3) {
        cleanup();
        res.status(400).json({ error: 'Judul dokumentasi minimal 3 karakter.' });
        return;
      }
      if (!VALID_DOC_CATEGORIES.has(category)) {
        cleanup();
        res.status(400).json({ error: 'Kategori dokumentasi tidak valid.' });
        return;
      }

      await persistFile('docs', DOCS_UPLOAD_DIR, file.filename);
      const image_url = `/media/docs/${file.filename}`;
      const now = new Date().toISOString();
      const result = db
        .prepare(
          `INSERT INTO documentation (title, description, category, activity_date, image_url, image_filename, is_featured, is_visible, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          title,
          description,
          category,
          activity_date,
          image_url,
          file.filename,
          is_featured,
          is_visible,
          now,
          now
        );

      await syncDbToRemote();
      const item = db
        .prepare('SELECT * FROM documentation WHERE id = ?')
        .get(Number(result.lastInsertRowid));
      res.status(201).json({ item, message: 'Dokumentasi berhasil ditambahkan.' });
    } catch (err) {
      cleanup();
      const message = err instanceof Error ? err.message : 'Gagal menambah dokumentasi.';
      res.status(400).json({ error: message });
    }
  }
);

app.patch(
  '/api/admin/documentation/:id',
  requireAdmin,
  docsImageUpload.single('image'),
  async (req, res) => {
    const id = Number(req.params.id);
    const file = req.file;
    const cleanup = () => {
      if (file) safeDeleteFile(DOCS_UPLOAD_DIR, file.filename);
    };

    if (!Number.isInteger(id) || id < 1) {
      cleanup();
      res.status(400).json({ error: 'ID dokumentasi tidak valid.' });
      return;
    }

    const existing = db.prepare('SELECT * FROM documentation WHERE id = ?').get(id) as
      | {
          id: number;
          title: string;
          description: string;
          category: string;
          activity_date: string;
          image_url: string;
          image_filename: string;
          is_featured: number;
          is_visible: number;
        }
      | undefined;

    if (!existing) {
      cleanup();
      res.status(404).json({ error: 'Dokumentasi tidak ditemukan.' });
      return;
    }

    if (file && !verifyMagicBytes(file.path, false)) {
      cleanup();
      res.status(400).json({ error: 'Berkas foto pengganti tidak valid.' });
      return;
    }

    const title = req.body?.title !== undefined ? cleanText(req.body.title, 140) : existing.title;
    const description =
      req.body?.description !== undefined
        ? cleanText(req.body.description, 500)
        : existing.description;
    const category =
      req.body?.category !== undefined ? cleanText(req.body.category, 60) : existing.category;
    const activity_date =
      req.body?.activity_date !== undefined
        ? cleanText(req.body.activity_date, 20)
        : existing.activity_date;
    const is_featured =
      req.body?.is_featured !== undefined
        ? parseBoolFlag(req.body.is_featured, Boolean(existing.is_featured))
        : existing.is_featured;
    const is_visible =
      req.body?.is_visible !== undefined
        ? parseBoolFlag(req.body.is_visible, Boolean(existing.is_visible))
        : existing.is_visible;

    if (title.length < 3) {
      cleanup();
      res.status(400).json({ error: 'Judul dokumentasi minimal 3 karakter.' });
      return;
    }
    if (!VALID_DOC_CATEGORIES.has(category)) {
      cleanup();
      res.status(400).json({ error: 'Kategori dokumentasi tidak valid.' });
      return;
    }

    if (file) {
      await persistFile('docs', DOCS_UPLOAD_DIR, file.filename);
    }
    const image_url = file ? `/media/docs/${file.filename}` : existing.image_url;
    const image_filename = file ? file.filename : existing.image_filename;
    const now = new Date().toISOString();

    db.prepare(
      `UPDATE documentation
       SET title = ?, description = ?, category = ?, activity_date = ?, image_url = ?, image_filename = ?, is_featured = ?, is_visible = ?, updated_at = ?
       WHERE id = ?`
    ).run(
      title,
      description,
      category,
      activity_date,
      image_url,
      image_filename,
      is_featured,
      is_visible,
      now,
      id
    );

    await syncDbToRemote();
    if (file && existing.image_filename) {
      await deleteStoredFile('docs', DOCS_UPLOAD_DIR, existing.image_filename);
    }

    const updated = db.prepare('SELECT * FROM documentation WHERE id = ?').get(id);
    res.json({ item: updated, message: 'Dokumentasi berhasil diperbarui.' });
  }
);

app.delete('/api/admin/documentation/:id', requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    res.status(400).json({ error: 'ID dokumentasi tidak valid.' });
    return;
  }

  const existing = db
    .prepare('SELECT image_filename FROM documentation WHERE id = ?')
    .get(id) as { image_filename: string } | undefined;

  if (!existing) {
    res.status(404).json({ error: 'Dokumentasi tidak ditemukan.' });
    return;
  }

  db.prepare('DELETE FROM documentation WHERE id = ?').run(id);
  await syncDbToRemote();
  if (existing.image_filename) {
    await deleteStoredFile('docs', DOCS_UPLOAD_DIR, existing.image_filename);
  }
  res.json({ ok: true, message: 'Dokumentasi berhasil dihapus.' });
});

// Admin achievements endpoints
app.get('/api/admin/achievements', requireAdmin, (_req, res) => {
  const items = db
    .prepare('SELECT * FROM achievements ORDER BY is_placeholder ASC, year DESC, id DESC')
    .all();
  res.json({ items });
});

app.post(
  '/api/admin/achievements',
  requireAdmin,
  prestasiImageUpload.single('image'),
  async (req, res) => {
    const file = req.file;
    const cleanup = () => {
      if (file) safeDeleteFile(PRESTASI_UPLOAD_DIR, file.filename);
    };

    try {
      if (file && !verifyMagicBytes(file.path, false)) {
        cleanup();
        res.status(400).json({ error: 'Berkas foto prestasi tidak valid.' });
        return;
      }

      const title = cleanText(req.body?.title, 160);
      const level = cleanText(req.body?.level, 40) || 'Menyusul';
      const year = cleanText(req.body?.year, 10);
      const recipient = cleanText(req.body?.recipient, 120);
      const organizer = cleanText(req.body?.organizer, 140);
      const category = cleanText(req.body?.category, 60) || 'Lembaga & Guru';
      const description = cleanText(req.body?.description, 500);
      const is_placeholder = parseBoolFlag(req.body?.is_placeholder, false);
      const is_visible = parseBoolFlag(req.body?.is_visible, true);

      if (title.length < 3) {
        cleanup();
        res.status(400).json({ error: 'Judul prestasi minimal 3 karakter.' });
        return;
      }
      if (!VALID_ACH_LEVELS.has(level)) {
        cleanup();
        res.status(400).json({ error: 'Tingkat prestasi tidak valid.' });
        return;
      }
      if (!VALID_ACH_CATEGORIES.has(category)) {
        cleanup();
        res.status(400).json({ error: 'Kategori prestasi tidak valid.' });
        return;
      }

      if (file) {
        await persistFile('prestasi', PRESTASI_UPLOAD_DIR, file.filename);
      }
      const image_url = file ? `/media/prestasi/${file.filename}` : '';
      const image_filename = file ? file.filename : '';
      const now = new Date().toISOString();

      const result = db
        .prepare(
          `INSERT INTO achievements (title, level, year, recipient, organizer, category, description, image_url, image_filename, is_placeholder, is_visible, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          title,
          level,
          year,
          recipient,
          organizer,
          category,
          description,
          image_url,
          image_filename,
          is_placeholder,
          is_visible,
          now,
          now
        );

      await syncDbToRemote();
      const item = db
        .prepare('SELECT * FROM achievements WHERE id = ?')
        .get(Number(result.lastInsertRowid));
      res.status(201).json({ item, message: 'Data prestasi berhasil ditambahkan.' });
    } catch (err) {
      cleanup();
      const message = err instanceof Error ? err.message : 'Gagal menambah prestasi.';
      res.status(400).json({ error: message });
    }
  }
);

app.patch(
  '/api/admin/achievements/:id',
  requireAdmin,
  prestasiImageUpload.single('image'),
  async (req, res) => {
    const id = Number(req.params.id);
    const file = req.file;
    const cleanup = () => {
      if (file) safeDeleteFile(PRESTASI_UPLOAD_DIR, file.filename);
    };

    if (!Number.isInteger(id) || id < 1) {
      cleanup();
      res.status(400).json({ error: 'ID prestasi tidak valid.' });
      return;
    }

    const existing = db.prepare('SELECT * FROM achievements WHERE id = ?').get(id) as
      | {
          id: number;
          title: string;
          level: string;
          year: string;
          recipient: string;
          organizer: string;
          category: string;
          description: string;
          image_url: string;
          image_filename: string;
          is_placeholder: number;
          is_visible: number;
        }
      | undefined;

    if (!existing) {
      cleanup();
      res.status(404).json({ error: 'Data prestasi tidak ditemukan.' });
      return;
    }

    if (file && !verifyMagicBytes(file.path, false)) {
      cleanup();
      res.status(400).json({ error: 'Berkas foto pengganti tidak valid.' });
      return;
    }

    const title = req.body?.title !== undefined ? cleanText(req.body.title, 160) : existing.title;
    const level = req.body?.level !== undefined ? cleanText(req.body.level, 40) : existing.level;
    const year = req.body?.year !== undefined ? cleanText(req.body.year, 10) : existing.year;
    const recipient =
      req.body?.recipient !== undefined ? cleanText(req.body.recipient, 120) : existing.recipient;
    const organizer =
      req.body?.organizer !== undefined ? cleanText(req.body.organizer, 140) : existing.organizer;
    const category =
      req.body?.category !== undefined ? cleanText(req.body.category, 60) : existing.category;
    const description =
      req.body?.description !== undefined
        ? cleanText(req.body.description, 500)
        : existing.description;
    const is_placeholder =
      req.body?.is_placeholder !== undefined
        ? parseBoolFlag(req.body.is_placeholder, Boolean(existing.is_placeholder))
        : existing.is_placeholder;
    const is_visible =
      req.body?.is_visible !== undefined
        ? parseBoolFlag(req.body.is_visible, Boolean(existing.is_visible))
        : existing.is_visible;
    const removeImage = parseBoolFlag(req.body?.remove_image, false) === 1;

    if (title.length < 3) {
      cleanup();
      res.status(400).json({ error: 'Judul prestasi minimal 3 karakter.' });
      return;
    }
    if (!VALID_ACH_LEVELS.has(level)) {
      cleanup();
      res.status(400).json({ error: 'Tingkat prestasi tidak valid.' });
      return;
    }
    if (!VALID_ACH_CATEGORIES.has(category)) {
      cleanup();
      res.status(400).json({ error: 'Kategori prestasi tidak valid.' });
      return;
    }

    let image_url = existing.image_url;
    let image_filename = existing.image_filename;
    if (file) {
      await persistFile('prestasi', PRESTASI_UPLOAD_DIR, file.filename);
      image_url = `/media/prestasi/${file.filename}`;
      image_filename = file.filename;
    } else if (removeImage) {
      image_url = '';
      image_filename = '';
    }

    const now = new Date().toISOString();
    db.prepare(
      `UPDATE achievements
       SET title = ?, level = ?, year = ?, recipient = ?, organizer = ?, category = ?, description = ?, image_url = ?, image_filename = ?, is_placeholder = ?, is_visible = ?, updated_at = ?
       WHERE id = ?`
    ).run(
      title,
      level,
      year,
      recipient,
      organizer,
      category,
      description,
      image_url,
      image_filename,
      is_placeholder,
      is_visible,
      now,
      id
    );

    await syncDbToRemote();
    if ((file || removeImage) && existing.image_filename) {
      await deleteStoredFile('prestasi', PRESTASI_UPLOAD_DIR, existing.image_filename);
    }

    const updated = db.prepare('SELECT * FROM achievements WHERE id = ?').get(id);
    res.json({ item: updated, message: 'Data prestasi berhasil diperbarui.' });
  }
);

app.delete('/api/admin/achievements/:id', requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    res.status(400).json({ error: 'ID prestasi tidak valid.' });
    return;
  }

  const existing = db
    .prepare('SELECT image_filename FROM achievements WHERE id = ?')
    .get(id) as { image_filename: string } | undefined;

  if (!existing) {
    res.status(404).json({ error: 'Data prestasi tidak ditemukan.' });
    return;
  }

  db.prepare('DELETE FROM achievements WHERE id = ?').run(id);
  await syncDbToRemote();
  if (existing.image_filename) {
    await deleteStoredFile('prestasi', PRESTASI_UPLOAD_DIR, existing.image_filename);
  }
  res.json({ ok: true, message: 'Data prestasi berhasil dihapus.' });
});

// Upload and general error handler (never leak stack traces in production)
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      res.status(400).json({ error: 'Ukuran berkas melebihi batas maksimal 5 MB.' });
      return;
    }
    res.status(400).json({ error: 'Gagal memproses berkas unggahan. Pastikan format dan ukuran sesuai.' });
    return;
  }
  if (err instanceof Error && !IS_PROD) {
    res.status(400).json({ error: err.message });
    return;
  }
  if (err instanceof Error) {
    console.error('[SERVER-ERR]', err.message);
    if (err.message.startsWith('Format berkas') || err.message.startsWith('Format foto')) {
      res.status(400).json({ error: err.message });
      return;
    }
  }
  res.status(500).json({ error: 'Terjadi kesalahan pada server. Silakan coba lagi.' });
});

// Production static SPA serving (local Node server; on Vercel static dist/ is served by CDN)
const distDir = path.join(ROOT_DIR, 'dist');
if (!process.env.VERCEL && fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get(/^\/(?!api|media).*/, (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`KB Ar-Rahman API aktif di http://localhost:${PORT}`);
  });
}

export { app };
export default app;
