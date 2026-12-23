import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { hashPassword } from './auth.js';
import {
  DbConflictError,
  downloadDbSnapshot,
  uploadDbSnapshot,
  USE_BLOB_STORAGE,
} from './storage.js';

export const IS_VERCEL = Boolean(process.env.VERCEL);
export const ROOT_DIR = path.resolve(import.meta.dirname, '..');
const WRITABLE_BASE = IS_VERCEL ? path.join(os.tmpdir(), 'kb-arrahman') : ROOT_DIR;
export const DATA_DIR = path.join(WRITABLE_BASE, 'data');
export const UPLOADS_DIR = path.join(WRITABLE_BASE, 'uploads');
export const SPMB_UPLOAD_DIR = path.join(UPLOADS_DIR, 'spmb');
export const DOCS_UPLOAD_DIR = path.join(UPLOADS_DIR, 'docs');
export const PRESTASI_UPLOAD_DIR = path.join(UPLOADS_DIR, 'prestasi');

for (const dir of [DATA_DIR, SPMB_UPLOAD_DIR, DOCS_UPLOAD_DIR, PRESTASI_UPLOAD_DIR]) {
  fs.mkdirSync(dir, { recursive: true });
}

export const dbPath = path.join(DATA_DIR, 'kbarrahman.sqlite');
export let db = new DatabaseSync(dbPath);
let lastBlobEtag: string | undefined;
let syncQueue: Promise<void> = Promise.resolve();

function runSerialized<T>(fn: () => Promise<T>): Promise<T> {
  const next = syncQueue.then(fn, fn);
  syncQueue = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

export function syncDbFromRemote(force = false): Promise<void> {
  if (!USE_BLOB_STORAGE) return Promise.resolve();
  return runSerialized(async () => {
    const snap = await downloadDbSnapshot(dbPath, force ? undefined : lastBlobEtag);
    if (!snap.exists) {
      initDatabase();
      lastBlobEtag = await uploadDbSnapshot(dbPath);
      return;
    }
    if (snap.changed) {
      try {
        db.close();
      } catch {
        // Ignore already-closed handle
      }
      for (const suffix of ['-wal', '-shm']) {
        const aux = `${dbPath}${suffix}`;
        if (fs.existsSync(aux)) {
          try {
            fs.unlinkSync(aux);
          } catch {
            // Ignore cleanup failure
          }
        }
      }
      fs.renameSync(`${dbPath}.download`, dbPath);
      db = new DatabaseSync(dbPath);
      lastBlobEtag = snap.etag;
      initDatabase();
    } else if (snap.etag) {
      lastBlobEtag = snap.etag;
    }
  });
}

export function syncDbToRemote(): Promise<void> {
  if (!USE_BLOB_STORAGE) return Promise.resolve();
  return runSerialized(async () => {
    try {
      lastBlobEtag = await uploadDbSnapshot(dbPath, lastBlobEtag);
    } catch (err) {
      if (err instanceof DbConflictError) {
        // Fallback: upload without stale ETag if caller already committed outside retry loop
        lastBlobEtag = await uploadDbSnapshot(dbPath);
        return;
      }
      throw err;
    }
  });
}

export function commitDbMutation<T>(fn: () => T): Promise<T> {
  if (!USE_BLOB_STORAGE) {
    return Promise.resolve(fn());
  }
  return runSerialized(async () => {
    const maxAttempts = 3;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      const result = fn();
      try {
        lastBlobEtag = await uploadDbSnapshot(dbPath, lastBlobEtag);
        return result;
      } catch (err) {
        if (err instanceof DbConflictError && attempt < maxAttempts) {
          const snap = await downloadDbSnapshot(dbPath, undefined);
          if (snap.exists && snap.changed) {
            try {
              db.close();
            } catch {
              // Ignore already-closed handle
            }
            fs.renameSync(`${dbPath}.download`, dbPath);
            db = new DatabaseSync(dbPath);
            lastBlobEtag = snap.etag;
            initDatabase();
          }
          continue;
        }
        throw err;
      }
    }
    throw new Error('Gagal menyimpan perubahan karena konflik data bersamaan.');
  });
}

export function initDatabase(): void {
  const journalMode = USE_BLOB_STORAGE ? 'DELETE' : 'WAL';
  db.exec(`
    PRAGMA journal_mode = ${journalMode};
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS admins (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      display_name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      admin_id INTEGER NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (admin_id) REFERENCES admins(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS login_attempts (
      attempt_key TEXT PRIMARY KEY,
      failures INTEGER NOT NULL DEFAULT 0,
      locked_until TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS security_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event TEXT NOT NULL,
      actor TEXT NOT NULL DEFAULT '',
      ip TEXT NOT NULL DEFAULT '',
      detail TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS spmb_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      kode_pendaftaran TEXT NOT NULL UNIQUE,
      nama_lengkap TEXT NOT NULL,
      nama_panggilan TEXT NOT NULL,
      nik_anak TEXT NOT NULL,
      jenis_kelamin TEXT NOT NULL,
      tempat_lahir TEXT NOT NULL,
      tanggal_lahir TEXT NOT NULL,
      umur_tahun INTEGER NOT NULL,
      umur_bulan INTEGER NOT NULL DEFAULT 0,
      agama TEXT NOT NULL DEFAULT 'Islam',
      anak_ke INTEGER NOT NULL DEFAULT 1,
      jumlah_saudara INTEGER NOT NULL DEFAULT 0,
      alamat_lengkap TEXT NOT NULL,
      rt_rw TEXT NOT NULL DEFAULT '',
      desa_kelurahan TEXT NOT NULL DEFAULT '',
      kecamatan TEXT NOT NULL DEFAULT '',
      nama_ayah TEXT NOT NULL,
      pekerjaan_ayah TEXT NOT NULL,
      nama_ibu TEXT NOT NULL,
      pekerjaan_ibu TEXT NOT NULL,
      no_kk TEXT NOT NULL,
      no_hp_ortu TEXT NOT NULL,
      email_ortu TEXT NOT NULL DEFAULT '',
      riwayat_kesehatan TEXT NOT NULL DEFAULT '',
      catatan_ortu TEXT NOT NULL DEFAULT '',
      file_kk TEXT NOT NULL DEFAULT '',
      file_ktp_ortu TEXT NOT NULL DEFAULT '',
      file_akta TEXT NOT NULL DEFAULT '',
      file_foto_anak TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'Menunggu',
      catatan_admin TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS documentation (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL,
      activity_date TEXT NOT NULL DEFAULT '',
      image_url TEXT NOT NULL,
      image_filename TEXT NOT NULL DEFAULT '',
      is_featured INTEGER NOT NULL DEFAULT 0,
      is_visible INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS achievements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      level TEXT NOT NULL DEFAULT 'Menyusul',
      year TEXT NOT NULL DEFAULT '',
      recipient TEXT NOT NULL DEFAULT '',
      organizer TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL DEFAULT 'Lembaga & Guru',
      description TEXT NOT NULL DEFAULT '',
      image_url TEXT NOT NULL DEFAULT '',
      image_filename TEXT NOT NULL DEFAULT '',
      is_placeholder INTEGER NOT NULL DEFAULT 0,
      is_visible INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);

  // Safe additive migration for streamlined SPMB identity fields (A: Peserta Didik, B: Orang Tua/Wali)
  const existingCols = new Set(
    (db.prepare('PRAGMA table_info(spmb_requests)').all() as Array<{ name: string }>).map(
      (c) => c.name
    )
  );
  const newSpmbCols: Array<[string, string]> = [
    ['kewarganegaraan', "TEXT NOT NULL DEFAULT 'Indonesia'"],
    ['nama_ortu', "TEXT NOT NULL DEFAULT ''"],
    ['tempat_lahir_ortu', "TEXT NOT NULL DEFAULT ''"],
    ['tanggal_lahir_ortu', "TEXT NOT NULL DEFAULT ''"],
    ['agama_ortu', "TEXT NOT NULL DEFAULT 'Islam'"],
    ['pekerjaan_ortu', "TEXT NOT NULL DEFAULT ''"],
    ['pendidikan_ortu', "TEXT NOT NULL DEFAULT ''"],
  ];
  for (const [col, def] of newSpmbCols) {
    if (!existingCols.has(col)) {
      db.exec(`ALTER TABLE spmb_requests ADD COLUMN ${col} ${def}`);
    }
  }

  const now = new Date().toISOString();

  const adminCount = db.prepare('SELECT COUNT(*) as total FROM admins').get() as { total: number };
  if (adminCount.total === 0) {
    const defaultUser = process.env.ADMIN_USER || 'admin';
    const defaultPass = process.env.ADMIN_PASS || 'ArRahman2026!';
    db.prepare(
      'INSERT INTO admins (username, display_name, password_hash, created_at, updated_at) VALUES (?, ?, ?, ?, ?)'
    ).run(defaultUser, 'Admin KB Ar-Rahman', hashPassword(defaultPass), now, now);
  }

  const seeded = db.prepare('SELECT value FROM meta WHERE key = ?').get('seeded_v1');
  if (!seeded) {
    const insertDoc = db.prepare(`
      INSERT INTO documentation (title, description, category, activity_date, image_url, image_filename, is_featured, is_visible, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, '', ?, 1, ?, ?)
    `);

    insertDoc.run(
      'Gedung dan Halaman KB Ar-Rahman',
      'Tampak depan bangunan resmi KB Ar-Rahman di Perum Citalang Indah, Desa Citalang, Kec. Purwakarta, dengan paduan warna kuning, hijau, biru, dan pagar warna-warni yang ramah anak.',
      'Fasilitas',
      '',
      '/images/gedung-kb-arrahman.jpg',
      1,
      now,
      now
    );

    insertDoc.run(
      'Kebersamaan Pendidik di Gebyar Anak HIMPAUDI',
      'Para pendidik KB Ar-Rahman bersama piala penghargaan saat berpartisipasi dalam kegiatan Gebyar Anak HIMPAUDI.',
      'Lomba & Acara',
      '',
      '/images/guru-himpaudi-arrahman.jpg',
      1,
      now,
      now
    );

    const insertAch = db.prepare(`
      INSERT INTO achievements (title, level, year, recipient, organizer, category, description, image_url, image_filename, is_placeholder, is_visible, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, '', ?, 1, ?, ?)
    `);

    insertAch.run(
      'Partisipasi & Piala Gebyar Anak HIMPAUDI',
      'Menyusul',
      '',
      'KB Ar-Rahman',
      'HIMPAUDI',
      'Lembaga & Guru',
      'Foto piala kegiatan Gebyar Anak HIMPAUDI. Detail nama cabang lomba, peringkat, dan tahun dapat dilengkapi langsung melalui Panel Admin.',
      '/images/guru-himpaudi-arrahman.jpg',
      1,
      now,
      now
    );

    insertAch.run(
      'Slot Prestasi Seni & Kreativitas (Menunggu Data)',
      'Menyusul',
      '',
      '[Akan diisi Admin]',
      '[Data resmi menyusul]',
      'Seni & Kreativitas',
      'Slot sementara untuk prestasi kreativitas peserta didik KB Ar-Rahman. Admin dapat mengubah atau menambahkan data asli kapan saja.',
      '',
      1,
      now,
      now
    );

    insertAch.run(
      'Slot Prestasi Pembiasaan Islami (Menunggu Data)',
      'Menyusul',
      '',
      '[Akan diisi Admin]',
      '[Data resmi menyusul]',
      'Keagamaan',
      'Slot sementara untuk capaian lomba keagamaan anak KB Ar-Rahman. Admin dapat memperbarui atau menghapus slot ini di Panel Admin.',
      '',
      1,
      now,
      now
    );

    db.prepare('INSERT INTO meta (key, value) VALUES (?, ?)').run('seeded_v1', now);
  }

  // Seed 9 real verified achievements from KB Ar-Rahman (replaces only old v1 placeholders once)
  const seededPrestasiV2 = db.prepare('SELECT value FROM meta WHERE key = ?').get('seeded_prestasi_v2');
  if (!seededPrestasiV2) {
    db.prepare('DELETE FROM achievements WHERE is_placeholder = 1').run();
    const insertRealAch = db.prepare(`
      INSERT INTO achievements (title, level, year, recipient, organizer, category, description, image_url, image_filename, is_placeholder, is_visible, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, '', '', 0, 1, ?, ?)
    `);

    const realAchievements: Array<[string, string, string, string, string, string, string]> = [
      [
        'Juara 2 Lomba Senam Orang Tua',
        'Menyusul',
        '2024',
        'Orang Tua / Wali Murid',
        'Gebyar HUT HIMPAUDI',
        'Olahraga',
        'Meraih Juara 2 cabang Lomba Senam Orang Tua pada ajang Gebyar HUT HIMPAUDI tahun 2024.',
      ],
      [
        'Juara 2 Lomba Gerak dan Lagu',
        'Menyusul',
        '2024',
        'Peserta Didik KB Ar-Rahman',
        '',
        'Seni & Kreativitas',
        'Meraih Juara 2 pada Lomba Gerak dan Lagu tahun 2024.',
      ],
      [
        'Juara 2 Padus (Paduan Suara) Anak',
        'Menyusul',
        '2020',
        'Tim Padus Anak KB Ar-Rahman',
        'Festival HIMPAUDI',
        'Seni & Kreativitas',
        'Meraih Juara 2 cabang Paduan Suara Anak pada Festival HIMPAUDI tahun 2020.',
      ],
      [
        'Juara 1 Mewarnai Tahun Baru Islam',
        'Desa',
        '2017',
        'Peserta Didik KB Ar-Rahman',
        'Desa Citalang',
        'Seni & Kreativitas',
        'Meraih Juara 1 lomba mewarnai peringatan Tahun Baru Islam di Desa Citalang tahun 2017.',
      ],
      [
        'Juara 1 Lomba Hafalan Surat Pendek (Kategori Perempuan)',
        'Menyusul',
        '2016',
        'Peserta Didik KB Ar-Rahman',
        'Gebyar Kreatifitas Anak HIMPAUDI Purwakarta',
        'Keagamaan',
        'Meraih Juara 1 kategori perempuan pada Lomba Hafalan Surat Pendek, Gebyar Kreatifitas Anak HIMPAUDI Purwakarta tahun 2016.',
      ],
      [
        'Juara 1 Lomba Hafalan Surat Pendek (Kategori Laki-laki)',
        'Kecamatan',
        '2016',
        'Peserta Didik KB Ar-Rahman',
        'HIMPAUDI Kecamatan Purwakarta',
        'Keagamaan',
        'Meraih Juara 1 kategori laki-laki pada Lomba Hafalan Surat Pendek HIMPAUDI Kecamatan Purwakarta tahun 2016.',
      ],
      [
        'Juara 2 Lomba Hafalan Doa',
        'Menyusul',
        '2016',
        'Peserta Didik KB Ar-Rahman',
        'Gebyar HIMPAUDI',
        'Keagamaan',
        'Meraih Juara 2 Lomba Hafalan Doa pada kegiatan Gebyar HIMPAUDI tahun 2016.',
      ],
      [
        'Juara 2 Lomba Baca Surat Pendek',
        'Kecamatan',
        '2014',
        'Peserta Didik KB Ar-Rahman',
        'HIMPAUDI Kecamatan Purwakarta',
        'Keagamaan',
        'Meraih Juara 2 Lomba Baca Surat Pendek HIMPAUDI Kecamatan Purwakarta tahun 2014.',
      ],
      [
        'Juara Harapan 1 Lomba Tendangan Pinalti',
        'Kecamatan',
        '2013',
        'Peserta Didik KB Ar-Rahman',
        'Gebyar Kreatifitas Anak HIMPAUDI Kec. Purwakarta',
        'Olahraga',
        'Meraih Juara Harapan 1 Lomba Tendangan Pinalti pada Gebyar Kreatifitas Anak HIMPAUDI Kecamatan Purwakarta tahun 2013.',
      ],
    ];

    for (const row of realAchievements) {
      insertRealAch.run(row[0], row[1], row[2], row[3], row[4], row[5], row[6], now, now);
    }

    db.prepare('INSERT INTO meta (key, value) VALUES (?, ?)').run('seeded_prestasi_v2', now);
  }
}

export function cleanExpiredSessions(): void {
  const now = new Date().toISOString();
  db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(now);
}

const MAX_LOGIN_FAILURES = 5;
const LOCKOUT_MS = 15 * 60 * 1000; // 15 minutes

export function checkLoginLockout(attemptKey: string): { locked: boolean; retryMinutes: number } {
  const row = db
    .prepare('SELECT failures, locked_until FROM login_attempts WHERE attempt_key = ?')
    .get(attemptKey) as { failures: number; locked_until: string } | undefined;
  if (!row || !row.locked_until) return { locked: false, retryMinutes: 0 };
  const unlockAt = new Date(row.locked_until).getTime();
  const remaining = unlockAt - Date.now();
  if (remaining <= 0) {
    db.prepare('DELETE FROM login_attempts WHERE attempt_key = ?').run(attemptKey);
    return { locked: false, retryMinutes: 0 };
  }
  return { locked: true, retryMinutes: Math.max(1, Math.ceil(remaining / 60000)) };
}

export function recordLoginFailure(attemptKey: string): { lockedNow: boolean; failures: number } {
  const now = new Date();
  const row = db
    .prepare('SELECT failures FROM login_attempts WHERE attempt_key = ?')
    .get(attemptKey) as { failures: number } | undefined;
  const nextFailures = (row?.failures || 0) + 1;
  const lockedUntil =
    nextFailures >= MAX_LOGIN_FAILURES ? new Date(now.getTime() + LOCKOUT_MS).toISOString() : '';
  db.prepare(
    `INSERT INTO login_attempts (attempt_key, failures, locked_until, updated_at)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(attempt_key) DO UPDATE SET
       failures = excluded.failures,
       locked_until = excluded.locked_until,
       updated_at = excluded.updated_at`
  ).run(attemptKey, nextFailures, lockedUntil, now.toISOString());
  return { lockedNow: nextFailures >= MAX_LOGIN_FAILURES, failures: nextFailures };
}

export function clearLoginFailures(attemptKey: string): void {
  db.prepare('DELETE FROM login_attempts WHERE attempt_key = ?').run(attemptKey);
}

export function logSecurityEvent(
  event: string,
  actor: string,
  ip: string,
  detail: string
): void {
  try {
    db.prepare(
      'INSERT INTO security_logs (event, actor, ip, detail, created_at) VALUES (?, ?, ?, ?, ?)'
    ).run(event.slice(0, 40), actor.slice(0, 80), ip.slice(0, 64), detail.slice(0, 240), new Date().toISOString());
    db.prepare(
      'DELETE FROM security_logs WHERE id NOT IN (SELECT id FROM security_logs ORDER BY id DESC LIMIT 200)'
    ).run();
  } catch {
    // Never break request flow if logging fails
  }
}
