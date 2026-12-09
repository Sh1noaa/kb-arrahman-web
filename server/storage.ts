import fs from 'node:fs';
import path from 'node:path';
import { del, get, put } from '@vercel/blob';

export type MediaFolder = 'spmb' | 'docs' | 'prestasi';

export const USE_BLOB_STORAGE = Boolean(process.env.BLOB_READ_WRITE_TOKEN);

const DB_BLOB_KEY = 'db/kbarrahman.sqlite';

function mimeForExt(filename: string): string {
  const ext = path.extname(filename).toLowerCase();
  if (ext === '.jpg' || ext === '.jpeg') return 'image/jpeg';
  if (ext === '.png') return 'image/png';
  if (ext === '.webp') return 'image/webp';
  if (ext === '.pdf') return 'application/pdf';
  return 'application/octet-stream';
}

function unlinkLocal(dir: string, filename: string): void {
  const full = path.join(dir, path.basename(filename));
  if (fs.existsSync(full)) {
    try {
      fs.unlinkSync(full);
    } catch {
      // Ignore deletion errors on cleanup
    }
  }
}

export async function persistFile(
  folder: MediaFolder,
  localDir: string,
  filename: string
): Promise<void> {
  if (!USE_BLOB_STORAGE || !filename) return;
  const safeName = path.basename(filename);
  const fullPath = path.join(localDir, safeName);
  if (!fs.existsSync(fullPath)) return;
  const buffer = fs.readFileSync(fullPath);
  await put(`${folder}/${safeName}`, buffer, {
    access: 'private',
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: mimeForExt(safeName),
  });
}

export async function readStoredFile(
  folder: MediaFolder,
  localDir: string,
  filename: string
): Promise<{ buffer: Buffer; contentType: string } | null> {
  if (!filename) return null;
  const safeName = path.basename(filename);
  const fullPath = path.join(localDir, safeName);
  if (fs.existsSync(fullPath)) {
    return {
      buffer: fs.readFileSync(fullPath),
      contentType: mimeForExt(safeName),
    };
  }
  if (!USE_BLOB_STORAGE) return null;

  try {
    const result = await get(`${folder}/${safeName}`, { access: 'private' });
    if (!result || result.statusCode !== 200 || !result.stream) return null;
    const arrayBuf = await new Response(result.stream).arrayBuffer();
    const buffer = Buffer.from(arrayBuf);
    try {
      fs.mkdirSync(localDir, { recursive: true });
      fs.writeFileSync(fullPath, buffer);
    } catch {
      // Ignore ephemeral cache write failure
    }
    return {
      buffer,
      contentType: result.blob.contentType || mimeForExt(safeName),
    };
  } catch {
    return null;
  }
}

export async function deleteStoredFile(
  folder: MediaFolder,
  localDir: string,
  filename: string
): Promise<void> {
  if (!filename) return;
  const safeName = path.basename(filename);
  unlinkLocal(localDir, safeName);
  if (!USE_BLOB_STORAGE) return;
  try {
    await del(`${folder}/${safeName}`);
  } catch {
    // Ignore missing remote blob errors during cleanup
  }
}

export async function downloadDbSnapshot(
  dbPath: string,
  currentEtag?: string
): Promise<{ changed: boolean; etag?: string; exists: boolean }> {
  if (!USE_BLOB_STORAGE) {
    return { changed: false, exists: fs.existsSync(dbPath) };
  }
  const result = await get(DB_BLOB_KEY, {
    access: 'private',
    useCache: false,
    ...(currentEtag ? { ifNoneMatch: currentEtag } : {}),
  });
  if (!result) {
    return { changed: false, exists: false };
  }
  if (result.statusCode === 304) {
    return { changed: false, etag: currentEtag, exists: true };
  }
  if (result.statusCode !== 200 || !result.stream) {
    return { changed: false, exists: false };
  }
  const arrayBuf = await new Response(result.stream).arrayBuffer();
  const buffer = Buffer.from(arrayBuf);
  if (buffer.length < 100) {
    return { changed: false, exists: false };
  }
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  fs.writeFileSync(`${dbPath}.download`, buffer);
  return { changed: true, etag: result.blob.etag, exists: true };
}

export class DbConflictError extends Error {
  constructor(message = 'Database snapshot was updated concurrently by another request.') {
    super(message);
    this.name = 'DbConflictError';
  }
}

export async function uploadDbSnapshot(
  dbPath: string,
  expectedEtag?: string
): Promise<string | undefined> {
  if (!USE_BLOB_STORAGE || !fs.existsSync(dbPath)) return undefined;
  const buffer = fs.readFileSync(dbPath);
  try {
    const blob = await put(DB_BLOB_KEY, buffer, {
      access: 'private',
      addRandomSuffix: false,
      allowOverwrite: true,
      ...(expectedEtag ? { ifMatch: expectedEtag } : {}),
      contentType: 'application/x-sqlite3',
    });
    return blob.etag;
  } catch (err) {
    const name = err instanceof Error ? err.name : '';
    const msg = err instanceof Error ? err.message : '';
    if (
      name === 'BlobPreconditionFailedError' ||
      /precondition|412|etag/i.test(msg)
    ) {
      throw new DbConflictError(msg);
    }
    throw err;
  }
}
