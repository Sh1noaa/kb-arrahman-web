export type DocCategory =
  | 'Kegiatan Belajar'
  | 'Keagamaan'
  | 'Lomba & Acara'
  | 'Fasilitas';

export type AchievementCategory =
  | 'Akademik'
  | 'Keagamaan'
  | 'Seni & Kreativitas'
  | 'Olahraga'
  | 'Lembaga & Guru';

export type AchievementLevel =
  | 'Internal'
  | 'Desa'
  | 'Kecamatan'
  | 'Kabupaten'
  | 'Provinsi'
  | 'Nasional'
  | 'Menyusul';

export type SpmbStatus = 'Menunggu' | 'Diverifikasi' | 'Diterima' | 'Ditolak';

export interface DocumentationItem {
  id: number;
  title: string;
  description: string;
  category: DocCategory;
  activity_date: string;
  image_url: string;
  image_filename?: string;
  is_featured: number;
  is_visible?: number;
  created_at: string;
  updated_at: string;
}

export interface AchievementItem {
  id: number;
  title: string;
  level: AchievementLevel;
  year: string;
  recipient: string;
  organizer: string;
  category: AchievementCategory;
  description: string;
  image_url: string;
  image_filename?: string;
  is_placeholder: number;
  is_visible?: number;
  created_at: string;
  updated_at: string;
}

export interface SpmbRequestItem {
  id: number;
  kode_pendaftaran: string;
  nama_lengkap: string;
  nama_panggilan: string;
  nik_anak: string;
  jenis_kelamin: 'Laki-laki' | 'Perempuan';
  tempat_lahir: string;
  tanggal_lahir: string;
  umur_tahun: number;
  umur_bulan: number;
  agama: string;
  anak_ke: number;
  jumlah_saudara: number;
  alamat_lengkap: string;
  kewarganegaraan: string;
  nama_ortu: string;
  tempat_lahir_ortu: string;
  tanggal_lahir_ortu: string;
  agama_ortu: string;
  pekerjaan_ortu: string;
  pendidikan_ortu: string;
  rt_rw: string;
  desa_kelurahan: string;
  kecamatan: string;
  nama_ayah: string;
  pekerjaan_ayah: string;
  nama_ibu: string;
  pekerjaan_ibu: string;
  no_kk: string;
  no_hp_ortu: string;
  email_ortu: string;
  riwayat_kesehatan: string;
  catatan_ortu: string;
  file_kk: string;
  file_ktp_ortu: string;
  file_akta: string;
  file_foto_anak: string;
  status: SpmbStatus;
  catatan_admin: string;
  created_at: string;
  updated_at: string;
}

export interface SpmbReceipt {
  kode_pendaftaran: string;
  nama_lengkap: string;
  nama_panggilan: string;
  tempat_lahir: string;
  tanggal_lahir: string;
  jenis_kelamin: string;
  agama: string;
  kewarganegaraan: string;
  nama_ortu: string;
  no_hp_ortu: string;
  status: SpmbStatus;
  created_at: string;
  wa_auto_enabled?: boolean;
  berkas: {
    kk: boolean;
    ktp_ortu: boolean;
  };
}

export interface SpmbStatusCheck {
  kode_pendaftaran: string;
  nama_lengkap: string;
  nama_samaran: string;
  status: SpmbStatus;
  catatan_admin: string;
  created_at: string;
  updated_at: string;
}

export interface AdminUser {
  id: number;
  username: string;
  display_name: string;
}

export interface SecurityLogItem {
  id: number;
  event: string;
  actor: string;
  ip: string;
  detail: string;
  created_at: string;
}

export type WaProvider = 'off' | 'fonnte' | 'callmebot' | 'meta' | 'webhook';

export interface WaPublicSettings {
  provider: WaProvider;
  target_phone: string;
  has_token: boolean;
  token_preview: string;
  webhook_url: string;
  meta_phone_id: string;
  enabled: boolean;
  last_status: string;
  last_sent_at: string;
  last_error: string;
}

export interface AdminSummary {
  counts: {
    totalSpmb: number;
    menunggu: number;
    diverifikasi: number;
    diterima: number;
    ditolak: number;
    totalDocs: number;
    visibleDocs: number;
    totalAch: number;
    placeholderAch: number;
  };
  recentSpmb: Array<{
    id: number;
    kode_pendaftaran: string;
    nama_lengkap: string;
    umur_tahun: number;
    umur_bulan: number;
    nama_ortu?: string;
    nama_ibu: string;
    no_hp_ortu: string;
    status: SpmbStatus;
    created_at: string;
  }>;
}
