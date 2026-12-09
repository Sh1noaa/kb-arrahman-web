import type { AchievementCategory, AchievementLevel, DocCategory, SpmbStatus } from '../types';

export const SCHOOL_INFO = {
  nama: 'KB Ar-Rahman',
  namaFormal: 'KB Arrahman',
  jenjang: 'Kelompok Bermain (PAUD)',
  yayasan: 'Yayasan Ilmu Berkah Utama',
  yayasanSingkat: 'IBU',
  tanggalYayasan: '1 Agustus 2008',
  noPendirianYayasan: '742/460/SOS/2009',
  npsn: '69827495',
  skPendirian: '421/IPPSP-0134/DPMPTSP/2021',
  izinOperasional: '421/IPSPN-0135/DPMPTSP/2021',
  tanggalPenetapan: '12 Januari 2021',
  alamat: 'Perum Citalang Indah, Desa Citalang',
  alamatPapan: 'Perum Taman Citalang Indah Blok J18-20 RT.22/05, Desa Citalang',
  kecamatan: 'Purwakarta',
  kabupaten: 'Purwakarta',
  provinsi: 'Jawa Barat',
  jadwalHari: 'Senin - Jumat',
  jadwalJam: '07.30 - 10.15 WIB',
  kontakNama: 'Susmiah',
  kontakTelepon: '+62 852-2367-5634',
  kontakWaUrl: 'https://wa.me/6285223675634',
  sejarahParagraf:
    'KB Arrahman merupakan satuan pendidikan anak usia dini jenjang Kelompok Bermain yang berada di bawah naungan Yayasan Ilmu Berkah Utama. Yayasan tersebut didirikan pada tanggal 1 Agustus 2008 dengan nomor pendirian 742/460/SOS/2009. KB Arrahman memiliki Surat Keputusan Pendirian Nomor 421/IPPSP-0134/DPMPTSP/2021 dan izin operasional Nomor 421/IPSPN-0135/DPMPTSP/2021 yang keduanya ditetapkan pada tanggal 12 Januari 2021. Legalitas tersebut menjadi dasar bagi KB Arrahman dalam menyelenggarakan program pendidikan secara resmi sesuai dengan ketentuan yang berlaku.',
  visi: 'Menjadi sekolah yang bermutu dan kreatif serta berbudi luhur dalam mencetak generasi yang berilmu, beriman, bertakwa, berakhlak, cerdas, terampil, dan kreatif.',
  misi: [
    {
      id: 'standar',
      judul: 'Pembelajaran Standar Nasional',
      singkat: 'Misi 01',
      teks: 'Melaksanakan pembelajaran sesuai dengan standar kegiatan belajar mengajar nasional.',
      tone: 'yellow' as const,
    },
    {
      id: 'islami',
      judul: 'Pembiasaan Nilai Islami',
      singkat: 'Misi 02',
      teks: 'Menanamkan dasar keimanan dan ketakwaan anak melalui pembiasaan islami dalam kehidupan sehari-hari.',
      tone: 'blue' as const,
    },
    {
      id: 'kreatif',
      judul: 'Berperilaku Baik & Kreatif',
      singkat: 'Misi 03',
      teks: 'Melahirkan peserta didik yang berperilaku baik dan kreatif.',
      tone: 'pink' as const,
    },
  ],
  tujuan: [
    {
      nomor: '01',
      judul: 'Membentuk karakter anak sejak dini',
      deskripsi: 'Menumbuhkan adab, rasa hormat, kemandirian, dan sikap saling menyayangi melalui rutinitas harian yang hangat.',
    },
    {
      nomor: '02',
      judul: 'Membentuk generasi yang berkualitas',
      deskripsi: 'Menyiapkan pondasi ilmu, iman, akhlak, dan kesiapan belajar anak sesuai tahapan tumbuh kembang usia dini.',
    },
    {
      nomor: '03',
      judul: 'Mengembangkan potensi anak',
      deskripsi: 'Memberi ruang aman bagi anak untuk bereksplorasi, berkarya, bertanya, dan mengekspresikan kreativitasnya.',
    },
  ],
  profilRows: [
    { label: 'Nama Sekolah', value: 'KB Arrahman' },
    { label: 'NPSN', value: '69827495', mono: true },
    { label: 'Yayasan Penaung', value: 'Yayasan Ilmu Berkah Utama (IBU)' },
    { label: 'Alamat', value: 'Perum Citalang Indah, Desa Citalang' },
    { label: 'Kecamatan', value: 'Purwakarta' },
    { label: 'Kabupaten', value: 'Purwakarta' },
    { label: 'Provinsi', value: 'Jawa Barat' },
    { label: 'SK Pendirian', value: '421/IPPSP-0134/DPMPTSP/2021', mono: true },
    { label: 'Izin Operasional', value: '421/IPSPN-0135/DPMPTSP/2021', mono: true },
    { label: 'Tanggal Penetapan', value: '12 Januari 2021' },
    { label: 'Jadwal Belajar', value: 'Senin - Jumat, 07.30 - 10.15 WIB' },
    { label: 'Kontak / WhatsApp', value: '+62 852-2367-5634 (Susmiah)' },
  ],
};

export const DOC_CATEGORIES: DocCategory[] = [
  'Kegiatan Belajar',
  'Keagamaan',
  'Lomba & Acara',
  'Fasilitas',
];

export const ACH_CATEGORIES: AchievementCategory[] = [
  'Akademik',
  'Keagamaan',
  'Seni & Kreativitas',
  'Olahraga',
  'Lembaga & Guru',
];

export const ACH_LEVELS: AchievementLevel[] = [
  'Internal',
  'Desa',
  'Kecamatan',
  'Kabupaten',
  'Provinsi',
  'Nasional',
  'Menyusul',
];

export const SPMB_STATUSES: SpmbStatus[] = [
  'Menunggu',
  'Diverifikasi',
  'Diterima',
  'Ditolak',
];

export function formatTanggalID(isoOrDate: string): string {
  if (!isoOrDate) return '-';
  const parsed = new Date(isoOrDate.length === 10 ? `${isoOrDate}T00:00:00` : isoOrDate);
  if (Number.isNaN(parsed.getTime())) return isoOrDate;
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(parsed);
}

export function formatDateTimeID(iso: string): string {
  if (!iso) return '-';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(parsed);
}
