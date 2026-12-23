export const VALID_AGAMA = new Set([
  'Islam',
  'Kristen',
  'Katolik',
  'Hindu',
  'Buddha',
  'Konghucu',
]);

const ALPHA_NAME_RE = /^[A-Za-zÀ-ÿ\s'.-]+$/;
const ALPHA_NICK_RE = /^[A-Za-zÀ-ÿ\s'-]+$/;
const ALPHA_PARENT_RE = /^[A-Za-zÀ-ÿ\s'.,-]+$/;
const ALPHA_COUNTRY_RE = /^[A-Za-zÀ-ÿ\s-]+$/;
const ALPHA_JOB_RE = /^[A-Za-zÀ-ÿ\s/.\-&]+$/;
const SAFE_ADDRESS_RE = /^[A-Za-zÀ-ÿ0-9\s.,/\-()]+$/;

function countLetters(text: string): number {
  const m = text.match(/[A-Za-zÀ-ÿ]/g);
  return m ? m.length : 0;
}

export function parseStrictIsoDate(raw: string): Date | null {
  const m = raw.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const dt = new Date(y, mo - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d) {
    return null;
  }
  return dt;
}

export function calcAgeYears(birth: Date, now = new Date()): number {
  let age = now.getFullYear() - birth.getFullYear();
  const m = now.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < birth.getDate())) {
    age -= 1;
  }
  return age;
}

export function isValidIndonesianPhone(raw: string): boolean {
  const cleaned = raw.trim().replace(/[\s()-]/g, '');
  if (!/^\+?[0-9]{10,15}$/.test(cleaned)) return false;
  const digits = cleaned.startsWith('+') ? cleaned.slice(1) : cleaned;
  return digits.startsWith('0') || digits.startsWith('62');
}

export interface ServerSpmbFields {
  nama_lengkap: string;
  nama_panggilan: string;
  tempat_lahir: string;
  tanggal_lahir: string;
  jenis_kelamin: string;
  agama: string;
  anak_ke: number;
  alamat_lengkap: string;
  kewarganegaraan: string;
  nama_ortu: string;
  tempat_lahir_ortu: string;
  tanggal_lahir_ortu: string;
  agama_ortu: string;
  no_hp_ortu: string;
  pekerjaan_ortu: string;
  pendidikan_ortu: string;
}

export function validateServerSpmbFields(f: ServerSpmbFields): string[] {
  const errors: string[] = [];
  const today = new Date();
  today.setHours(23, 59, 59, 999);

  if (countLetters(f.nama_lengkap) < 2 || !ALPHA_NAME_RE.test(f.nama_lengkap)) {
    errors.push('Nama lengkap peserta didik hanya boleh berisi huruf alfabet dan spasi (tanpa angka/simbol).');
  }
  if (countLetters(f.nama_panggilan) < 2 || !ALPHA_NICK_RE.test(f.nama_panggilan)) {
    errors.push('Nama panggilan peserta didik hanya boleh berisi huruf alfabet dan spasi.');
  }
  if (countLetters(f.tempat_lahir) < 2 || !ALPHA_NAME_RE.test(f.tempat_lahir)) {
    errors.push('Tempat lahir peserta didik hanya boleh berisi huruf alfabet.');
  }

  const childBirth = parseStrictIsoDate(f.tanggal_lahir);
  let childAge = -1;
  if (!childBirth || childBirth > today) {
    errors.push('Tanggal lahir peserta didik tidak valid atau melebihi hari ini.');
  } else {
    childAge = calcAgeYears(childBirth);
    if (childAge < 1 || childAge > 7) {
      errors.push('Usia peserta didik harus berada dalam rentang PAUD / Kelompok Bermain (1 sampai 7 tahun).');
    }
  }

  if (f.jenis_kelamin !== 'Laki-laki' && f.jenis_kelamin !== 'Perempuan') {
    errors.push('Jenis kelamin peserta didik wajib dipilih.');
  }
  if (!VALID_AGAMA.has(f.agama)) {
    errors.push('Agama peserta didik tidak valid.');
  }
  if (!Number.isInteger(f.anak_ke) || f.anak_ke < 1 || f.anak_ke > 15) {
    errors.push('Urutan anak ke- wajib berupa angka 1 sampai 15.');
  }
  if (f.alamat_lengkap.length < 8 || countLetters(f.alamat_lengkap) < 3 || !SAFE_ADDRESS_RE.test(f.alamat_lengkap)) {
    errors.push('Alamat rumah wajib diisi lengkap tanpa simbol berbahaya.');
  }
  if (countLetters(f.kewarganegaraan) < 2 || !ALPHA_COUNTRY_RE.test(f.kewarganegaraan)) {
    errors.push('Kewarganegaraan hanya boleh berisi huruf alfabet.');
  }

  if (countLetters(f.nama_ortu) < 2 || !ALPHA_PARENT_RE.test(f.nama_ortu)) {
    errors.push('Nama lengkap orang tua/wali hanya boleh berisi huruf alfabet.');
  }
  if (countLetters(f.tempat_lahir_ortu) < 2 || !ALPHA_NAME_RE.test(f.tempat_lahir_ortu)) {
    errors.push('Tempat lahir orang tua/wali hanya boleh berisi huruf alfabet.');
  }

  const parentBirth = parseStrictIsoDate(f.tanggal_lahir_ortu);
  if (!parentBirth || parentBirth > today) {
    errors.push('Tanggal lahir orang tua/wali tidak valid atau melebihi hari ini.');
  } else {
    const parentAge = calcAgeYears(parentBirth);
    if (parentAge < 17 || parentAge > 85) {
      errors.push('Tanggal lahir orang tua/wali harus masuk akal (usia 17 sampai 85 tahun).');
    } else if (childAge >= 0 && parentAge - childAge < 14) {
      errors.push('Tanggal lahir orang tua/wali minimal 14 tahun lebih tua dari peserta didik.');
    }
  }

  if (!VALID_AGAMA.has(f.agama_ortu)) {
    errors.push('Agama orang tua/wali tidak valid.');
  }
  if (!isValidIndonesianPhone(f.no_hp_ortu)) {
    errors.push('Nomor telepon orang tua/wali harus 10 sampai 15 digit angka Indonesia (diawali 0 atau 62).');
  }
  if (countLetters(f.pekerjaan_ortu) < 2 || !ALPHA_JOB_RE.test(f.pekerjaan_ortu)) {
    errors.push('Pekerjaan orang tua/wali hanya boleh berisi huruf alfabet.');
  }
  if (!f.pendidikan_ortu || f.pendidikan_ortu.length > 60) {
    errors.push('Pendidikan terakhir orang tua/wali wajib dipilih.');
  }

  return errors;
}

export function validateStrongPassword(password: string): string | null {
  if (password.length < 8) {
    return 'Kata sandi baru minimal 8 karakter.';
  }
  if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password)) {
    return 'Kata sandi baru harus mengandung minimal 1 huruf besar, 1 huruf kecil, dan 1 angka.';
  }
  return null;
}
