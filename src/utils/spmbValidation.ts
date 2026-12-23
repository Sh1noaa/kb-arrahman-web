export const VALID_AGAMA = [
  'Islam',
  'Kristen',
  'Katolik',
  'Hindu',
  'Buddha',
  'Konghucu',
] as const;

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

export function getChildDateBounds(now = new Date()): { min: string; max: string } {
  const y = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return {
    min: `${y - 7}-${mm}-${dd}`,
    max: `${y - 1}-${mm}-${dd}`,
  };
}

export function getParentDateBounds(now = new Date()): { min: string; max: string } {
  const y = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return {
    min: `${y - 85}-${mm}-${dd}`,
    max: `${y - 17}-${mm}-${dd}`,
  };
}

export function isValidIndonesianPhone(raw: string): boolean {
  const cleaned = raw.trim().replace(/[\s()-]/g, '');
  if (!/^\+?[0-9]{10,15}$/.test(cleaned)) return false;
  const digits = cleaned.startsWith('+') ? cleaned.slice(1) : cleaned;
  return digits.startsWith('0') || digits.startsWith('62');
}

export interface SpmbFormInput {
  nama_lengkap: string;
  nama_panggilan: string;
  tempat_lahir: string;
  tanggal_lahir: string;
  jenis_kelamin: string;
  agama: string;
  anak_ke: string | number;
  kewarganegaraan: string;
  alamat_lengkap: string;
  nama_ortu: string;
  tempat_lahir_ortu: string;
  tanggal_lahir_ortu: string;
  agama_ortu: string;
  no_hp_ortu: string;
  pekerjaan_ortu: string;
  pendidikan_ortu: string;
}

export function validateSpmbFields(
  form: SpmbFormInput
): { field: keyof SpmbFormInput; message: string } | null {
  const nama = form.nama_lengkap.trim();
  if (countLetters(nama) < 2 || !ALPHA_NAME_RE.test(nama)) {
    return {
      field: 'nama_lengkap',
      message:
        'Nama lengkap peserta didik hanya boleh berisi huruf alfabet dan spasi (tanpa angka atau simbol), minimal 2 huruf.',
    };
  }

  const panggilan = form.nama_panggilan.trim();
  if (countLetters(panggilan) < 2 || !ALPHA_NICK_RE.test(panggilan)) {
    return {
      field: 'nama_panggilan',
      message:
        'Nama panggilan hanya boleh berisi huruf alfabet dan spasi (tanpa angka atau simbol), minimal 2 huruf.',
    };
  }

  const tmpLahir = form.tempat_lahir.trim();
  if (countLetters(tmpLahir) < 2 || !ALPHA_NAME_RE.test(tmpLahir)) {
    return {
      field: 'tempat_lahir',
      message:
        'Tempat lahir peserta didik hanya boleh berisi huruf alfabet (nama kota/kabupaten, tanpa angka atau simbol).',
    };
  }

  const childBirth = parseStrictIsoDate(form.tanggal_lahir);
  const today = new Date();
  today.setHours(23, 59, 59, 999);
  if (!childBirth || childBirth > today) {
    return {
      field: 'tanggal_lahir',
      message: 'Tanggal lahir peserta didik tidak valid atau melebihi hari ini.',
    };
  }
  const childAge = calcAgeYears(childBirth);
  if (childAge < 1 || childAge > 7) {
    return {
      field: 'tanggal_lahir',
      message:
        'Tanggal lahir peserta didik tidak sesuai rentang usia PAUD / Kelompok Bermain (1 sampai 7 tahun).',
    };
  }

  if (form.jenis_kelamin !== 'Laki-laki' && form.jenis_kelamin !== 'Perempuan') {
    return {
      field: 'jenis_kelamin',
      message: 'Jenis kelamin peserta didik wajib dipilih.',
    };
  }

  if (!(VALID_AGAMA as readonly string[]).includes(form.agama)) {
    return {
      field: 'agama',
      message: 'Agama peserta didik wajib dipilih dari daftar yang tersedia.',
    };
  }

  const anakKeNum = Number(form.anak_ke);
  if (!Number.isInteger(anakKeNum) || anakKeNum < 1 || anakKeNum > 15) {
    return {
      field: 'anak_ke',
      message: 'Urutan anak ke- wajib berupa angka bulat 1 sampai 15.',
    };
  }

  const wni = form.kewarganegaraan.trim();
  if (countLetters(wni) < 2 || !ALPHA_COUNTRY_RE.test(wni)) {
    return {
      field: 'kewarganegaraan',
      message: 'Kewarganegaraan hanya boleh berisi huruf alfabet (contoh: Indonesia).',
    };
  }

  const alamat = form.alamat_lengkap.trim();
  if (alamat.length < 8 || countLetters(alamat) < 3 || !SAFE_ADDRESS_RE.test(alamat)) {
    return {
      field: 'alamat_lengkap',
      message:
        'Alamat rumah wajib diisi lengkap (minimal 8 karakter, tanpa simbol aneh). Contoh: Perum Citalang Indah Blok J18.',
    };
  }

  const namaOrtu = form.nama_ortu.trim();
  if (countLetters(namaOrtu) < 2 || !ALPHA_PARENT_RE.test(namaOrtu)) {
    return {
      field: 'nama_ortu',
      message:
        'Nama lengkap orang tua / wali hanya boleh berisi huruf alfabet (tanpa angka atau simbol aneh), minimal 2 huruf.',
    };
  }

  const tmpOrtu = form.tempat_lahir_ortu.trim();
  if (countLetters(tmpOrtu) < 2 || !ALPHA_NAME_RE.test(tmpOrtu)) {
    return {
      field: 'tempat_lahir_ortu',
      message:
        'Tempat lahir orang tua / wali hanya boleh berisi huruf alfabet (nama kota/kabupaten, tanpa angka atau simbol).',
    };
  }

  const parentBirth = parseStrictIsoDate(form.tanggal_lahir_ortu);
  if (!parentBirth || parentBirth > today) {
    return {
      field: 'tanggal_lahir_ortu',
      message: 'Tanggal lahir orang tua / wali tidak valid atau melebihi hari ini.',
    };
  }
  const parentAge = calcAgeYears(parentBirth);
  if (parentAge < 17 || parentAge > 85) {
    return {
      field: 'tanggal_lahir_ortu',
      message: 'Tanggal lahir orang tua / wali harus masuk akal (usia 17 sampai 85 tahun).',
    };
  }
  if (parentAge - childAge < 14) {
    return {
      field: 'tanggal_lahir_ortu',
      message:
        'Tanggal lahir orang tua / wali tidak masuk akal (minimal 14 tahun lebih tua dari peserta didik).',
    };
  }

  if (!(VALID_AGAMA as readonly string[]).includes(form.agama_ortu)) {
    return {
      field: 'agama_ortu',
      message: 'Agama orang tua / wali wajib dipilih dari daftar yang tersedia.',
    };
  }

  if (!isValidIndonesianPhone(form.no_hp_ortu)) {
    return {
      field: 'no_hp_ortu',
      message:
        'Nomor telepon / WA harus berupa 10 sampai 15 digit angka Indonesia yang diawali 0 atau 62 (contoh: 085223675634).',
    };
  }

  const pekerjaan = form.pekerjaan_ortu.trim();
  if (countLetters(pekerjaan) < 2 || !ALPHA_JOB_RE.test(pekerjaan)) {
    return {
      field: 'pekerjaan_ortu',
      message:
        'Pekerjaan orang tua / wali hanya boleh berisi huruf alfabet (tanpa angka atau simbol aneh).',
    };
  }

  if (!form.pendidikan_ortu.trim()) {
    return {
      field: 'pendidikan_ortu',
      message: 'Pendidikan terakhir orang tua / wali wajib dipilih.',
    };
  }

  return null;
}
