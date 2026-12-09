import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import { DOCS_UPLOAD_DIR, PRESTASI_UPLOAD_DIR, SPMB_UPLOAD_DIR } from './db.js';

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

const IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const SPMB_DOC_MIMES = new Set(['image/jpeg', 'image/png', 'application/pdf']);

const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'application/pdf': '.pdf',
};

function createDiskStorage(destinationDir: string): multer.StorageEngine {
  return multer.diskStorage({
    destination: (_req, _file, cb) => {
      fs.mkdirSync(destinationDir, { recursive: true });
      cb(null, destinationDir);
    },
    filename: (_req, file, cb) => {
      const ext = MIME_TO_EXT[file.mimetype] || '.bin';
      const unique = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${ext}`;
      cb(null, unique);
    },
  });
}

export const spmbUpload = multer({
  storage: createDiskStorage(SPMB_UPLOAD_DIR),
  limits: { fileSize: MAX_FILE_SIZE, files: 2 },
  fileFilter: (_req, file, cb) => {
    if (!SPMB_DOC_MIMES.has(file.mimetype)) {
      cb(new Error('Format berkas harus PDF, JPEG/JPG, atau PNG (maks. 5 MB).'));
      return;
    }
    cb(null, true);
  },
});

export const docsImageUpload = multer({
  storage: createDiskStorage(DOCS_UPLOAD_DIR),
  limits: { fileSize: MAX_FILE_SIZE, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (!IMAGE_MIMES.has(file.mimetype)) {
      cb(new Error('Format foto harus JPG, PNG, atau WEBP (maks. 5 MB).'));
      return;
    }
    cb(null, true);
  },
});

export const prestasiImageUpload = multer({
  storage: createDiskStorage(PRESTASI_UPLOAD_DIR),
  limits: { fileSize: MAX_FILE_SIZE, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (!IMAGE_MIMES.has(file.mimetype)) {
      cb(new Error('Format foto harus JPG, PNG, atau WEBP (maks. 5 MB).'));
      return;
    }
    cb(null, true);
  },
});

export function verifyMagicBytes(filePath: string, allowPdf: boolean, allowWebp = true): boolean {
  let fd: number | null = null;
  try {
    fd = fs.openSync(filePath, 'r');
    const buf = Buffer.alloc(12);
    const bytesRead = fs.readSync(fd, buf, 0, 12, 0);
    if (bytesRead < 4) return false;

    const isJpeg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
    const isPng =
      bytesRead >= 8 &&
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47 &&
      buf[4] === 0x0d &&
      buf[5] === 0x0a &&
      buf[6] === 0x1a &&
      buf[7] === 0x0a;
    const isWebp =
      allowWebp &&
      bytesRead >= 12 &&
      buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buf.subarray(8, 12).toString('ascii') === 'WEBP';
    const isPdf = allowPdf && buf.subarray(0, 4).toString('ascii') === '%PDF';

    return isJpeg || isPng || isWebp || isPdf;
  } catch {
    return false;
  } finally {
    if (fd !== null) {
      fs.closeSync(fd);
    }
  }
}

export function safeDeleteFile(dir: string, filename: string): void {
  if (!filename) return;
  const base = path.basename(filename);
  const full = path.join(dir, base);
  if (fs.existsSync(full)) {
    try {
      fs.unlinkSync(full);
    } catch {
      // Ignore deletion errors on cleanup
    }
  }
}

export function contentTypeForExt(filename: string): string {
  const ext = path.extname(filename).toLowerCase();
  if (ext === '.jpg' || ext === '.jpeg') return 'image/jpeg';
  if (ext === '.png') return 'image/png';
  if (ext === '.webp') return 'image/webp';
  if (ext === '.pdf') return 'application/pdf';
  return 'application/octet-stream';
}
