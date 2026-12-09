import React from 'react';
import type { CustomSelectOption } from '../CustomSelect';

export function PlusIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

export function DownloadIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 4v11m0 0l-4-4m4 4l4-4M5 19h14"
        stroke="currentColor"
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function EyeIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12s-3.5 6.5-9.5 6.5S2.5 12 2.5 12Z"
        stroke="currentColor"
        strokeWidth="2.1"
      />
      <circle cx="12" cy="12" r="2.7" stroke="currentColor" strokeWidth="2.1" />
    </svg>
  );
}

export function EyeOffIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M3 3l18 18M10.6 10.7a2.6 2.6 0 0 0 2.7 2.7M6.3 6.5C3.9 8.3 2.5 12 2.5 12s3.5 6.5 9.5 6.5c1.8 0 3.4-.5 4.8-1.3M9.7 5.8A9.8 9.8 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a15.3 15.3 0 0 1-2.1 2.9"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function EditIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M16.5 4.5l3 3L8 19l-4 1 1-4L16.5 4.5Z"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function TrashIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M4.5 7h15M9.5 7V5a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v2M7 7l.8 11.6a1.5 1.5 0 0 0 1.5 1.4h5.4a1.5 1.5 0 0 0 1.5-1.4L17 7"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function RefreshIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M19.5 12a7.5 7.5 0 1 1-2.1-5.2L19.5 9m0-4.5V9H15"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ExternalIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M14 5h5v5M19 5l-8.5 8.5M18 14v4a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 18V7.5A1.5 1.5 0 0 1 5.5 6H10"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function UploadImageIcon() {
  return (
    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="3.5" y="5" width="17" height="14" rx="3" stroke="currentColor" strokeWidth="2.1" />
      <circle cx="9" cy="10" r="1.5" fill="currentColor" />
      <path
        d="M4.5 17l4.2-4.2 3.2 2.9 2.6-2.6 5 4.4"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function CheckMiniIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M5 12.5l4.5 4.5L19 7.5"
        stroke="currentColor"
        strokeWidth="2.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function SaveIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M6 4h9.5L19 7.5V19a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 19V5.5A1.5 1.5 0 0 1 6.5 4Z"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
      <path d="M8.5 4v5h6V4M8.5 20v-5.5h7V20" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

export function SendIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M21 4L10 15M21 4l-6.5 16.5-4.5-6-6-4.5L21 4Z"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function BellIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M6.5 10a5.5 5.5 0 0 1 11 0v4l1.5 2.5H5L6.5 14v-4ZM10 19a2 2 0 0 0 4 0"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function SearchIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="2.2" />
      <path d="M16 16l4 4" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" />
    </svg>
  );
}

export function LogoutIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M15 7.5l4.5 4.5L15 16.5M19.5 12h-10M11 5H6.5A1.5 1.5 0 0 0 5 6.5v11A1.5 1.5 0 0 0 6.5 19H11"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function BadgeGlyph({ d }: { d: string }) {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
      <path
        d={d}
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export const SPMB_STATUS_OPTIONS: CustomSelectOption[] = [
  {
    value: 'Menunggu',
    label: 'Menunggu',
    note: 'Pendaftaran baru menunggu pemeriksaan admin',
    accentBg: '#fff1bf',
    accentColor: '#915a00',
    icon: <BadgeGlyph d="M12 7v5l3 2M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16Z" />,
  },
  {
    value: 'Diverifikasi',
    label: 'Diverifikasi',
    note: 'Berkas KK dan KTP sudah diperiksa lengkap',
    accentBg: '#dceeff',
    accentColor: '#0e5ca8',
    icon: <BadgeGlyph d="M12 3l7 3v5c0 4.5-3 8.2-7 10-4-1.8-7-5.5-7-10V6l7-3Zm-2.8 9.2 2 2 3.8-4" />,
  },
  {
    value: 'Diterima',
    label: 'Diterima',
    note: 'Calon peserta didik resmi diterima di KB Ar-Rahman',
    accentBg: '#dcf6e5',
    accentColor: '#146d3a',
    icon: <BadgeGlyph d="M5 12.5l4.5 4.5L19 7.5" />,
  },
  {
    value: 'Ditolak',
    label: 'Ditolak',
    note: 'Belum memenuhi syarat atau perlu daftar ulang berkas',
    accentBg: '#fee2e4',
    accentColor: '#a61e2a',
    icon: <BadgeGlyph d="M7 7l10 10M17 7L7 17" />,
  },
];

export const DOC_CATEGORY_OPTIONS: CustomSelectOption[] = [
  {
    value: 'Kegiatan Belajar',
    label: 'Kegiatan Belajar',
    note: 'Aktivitas kelas, bermain edukatif, dan motorik',
    accentBg: '#ddf1ff',
    accentColor: '#0d63ad',
    icon: <BadgeGlyph d="M4 6.5A2.5 2.5 0 0 1 6.5 4H12v15.5H6.5A2.5 2.5 0 0 0 4 21V6.5Zm16 0A2.5 2.5 0 0 0 17.5 4H12v15.5h5.5A2.5 2.5 0 0 1 20 21V6.5Z" />,
  },
  {
    value: 'Keagamaan',
    label: 'Keagamaan',
    note: 'Doa harian, praktik ibadah, dan peringatan hari besar',
    accentBg: '#dcf6e5',
    accentColor: '#146d3a',
    icon: <BadgeGlyph d="M15.5 4.8A7.5 7.5 0 1 0 19.2 15a6 6 0 1 1-3.7-10.2Z" />,
  },
  {
    value: 'Lomba & Acara',
    label: 'Lomba & Acara',
    note: 'Gebyar HIMPAUDI, pentas, dan kegiatan bersama',
    accentBg: '#fff1bf',
    accentColor: '#915a00',
    icon: <BadgeGlyph d="M8 4h8v5a4 4 0 0 1-8 0V4ZM12 13v6M8.5 19h7" />,
  },
  {
    value: 'Fasilitas',
    label: 'Fasilitas',
    note: 'Ruang kelas, area bermain, dan gedung sekolah',
    accentBg: '#efe9ff',
    accentColor: '#5435ad',
    icon: <BadgeGlyph d="M4 11l8-6 8 6v8a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-8Zm5 9v-6h6v6" />,
  },
];

export const ACH_CATEGORY_OPTIONS: CustomSelectOption[] = [
  {
    value: 'Seni & Kreativitas',
    label: 'Seni & Kreativitas',
    note: 'Mewarnai, paduan suara, gerak dan lagu',
    accentBg: '#ffe6ee',
    accentColor: '#b0244e',
    icon: <BadgeGlyph d="M12 4a8 8 0 0 0 0 16h1.2a1.8 1.8 0 0 0 1.2-3.1 1.8 1.8 0 0 1 1.2-3.1H17a3 3 0 0 0 3-3A7 7 0 0 0 12 4Z" />,
  },
  {
    value: 'Keagamaan',
    label: 'Keagamaan',
    note: 'Hafalan surat pendek, baca doa, dan syiar islami',
    accentBg: '#dcf6e5',
    accentColor: '#146d3a',
    icon: <BadgeGlyph d="M15.5 4.8A7.5 7.5 0 1 0 19.2 15a6 6 0 1 1-3.7-10.2Z" />,
  },
  {
    value: 'Olahraga',
    label: 'Olahraga',
    note: 'Tendangan pinalti, senam, dan ketangkasan',
    accentBg: '#ddf1ff',
    accentColor: '#0d63ad',
    icon: <BadgeGlyph d="M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm0-11 3 2.2-1.2 3.5h-3.6L9 11.2 12 9Z" />,
  },
  {
    value: 'Akademik',
    label: 'Akademik',
    note: 'Literasi dini, berhitung, dan kecerdasan anak',
    accentBg: '#efe9ff',
    accentColor: '#5435ad',
    icon: <BadgeGlyph d="M3 9.5L12 5l9 4.5-9 4.5-9-4.5Zm3 2v4.8c0 1.4 2.7 2.7 6 2.7s6-1.3 6-2.7v-4.8" />,
  },
  {
    value: 'Lembaga & Guru',
    label: 'Lembaga & Guru',
    note: 'Penghargaan institusi, pendidik, dan orang tua',
    accentBg: '#fff1bf',
    accentColor: '#915a00',
    icon: <BadgeGlyph d="M12 4l2.3 4.7 5.2.8-3.8 3.6.9 5.2L12 15.8 7.4 18.3l.9-5.2-3.8-3.6 5.2-.8L12 4Z" />,
  },
];

export const ACH_LEVEL_OPTIONS: CustomSelectOption[] = [
  {
    value: 'Internal',
    label: 'Internal',
    note: 'Lingkup KB Ar-Rahman / Yayasan',
    accentBg: '#eef3f8',
    accentColor: '#3f5368',
    icon: <BadgeGlyph d="M5 19V8l7-4 7 4v11H5Z" />,
  },
  {
    value: 'Desa',
    label: 'Desa',
    note: 'Tingkat Desa Citalang',
    accentBg: '#dcf6e5',
    accentColor: '#146d3a',
    icon: <BadgeGlyph d="M12 20s6-5.2 6-10a6 6 0 1 0-12 0c0 4.8 6 10 6 10Z" />,
  },
  {
    value: 'Kecamatan',
    label: 'Kecamatan',
    note: 'Tingkat Kecamatan Purwakarta / HIMPAUDI',
    accentBg: '#ddf1ff',
    accentColor: '#0d63ad',
    icon: <BadgeGlyph d="M8 4h8v5a4 4 0 0 1-8 0V4ZM12 13v6M8.5 19h7" />,
  },
  {
    value: 'Kabupaten',
    label: 'Kabupaten',
    note: 'Tingkat Kabupaten Purwakarta',
    accentBg: '#fff1bf',
    accentColor: '#915a00',
    icon: <BadgeGlyph d="M12 15a5 5 0 1 0 0-10 5 5 0 0 0 0 10Zm-3-.5L7.5 21l4.5-2.2L16.5 21 15 14.5" />,
  },
  {
    value: 'Provinsi',
    label: 'Provinsi',
    note: 'Tingkat Provinsi Jawa Barat',
    accentBg: '#efe9ff',
    accentColor: '#5435ad',
    icon: <BadgeGlyph d="M12 4l2.3 4.7 5.2.8-3.8 3.6.9 5.2L12 15.8 7.4 18.3l.9-5.2-3.8-3.6 5.2-.8L12 4Z" />,
  },
  {
    value: 'Nasional',
    label: 'Nasional',
    note: 'Tingkat Nasional Indonesia',
    accentBg: '#ffe6ee',
    accentColor: '#b0244e',
    icon: <BadgeGlyph d="M6 19V5m0 0h11l-2.5 4L17 13H6" />,
  },
  {
    value: 'Menyusul',
    label: 'Menyusul',
    note: 'Belum dicantumkan pada kartu publik',
    accentBg: '#f1f5f9',
    accentColor: '#64748b',
    icon: <BadgeGlyph d="M12 7v5l3 2M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16Z" />,
  },
];

export const WA_PROVIDER_OPTIONS: CustomSelectOption[] = [
  {
    value: 'fonnte',
    label: 'Fonnte (Rekomendasi Indonesia)',
    note: 'Stabil, mudah scan QR dari fonnte.com',
    accentBg: '#dcf6e5',
    accentColor: '#146d3a',
    icon: <BadgeGlyph d="M20 11.5a7.5 7.5 0 0 1-11.2 6.5L4 19.5l1.5-4.6A7.5 7.5 0 1 1 20 11.5Z" />,
  },
  {
    value: 'callmebot',
    label: 'CallMeBot (Gratis Notifikasi Pribadi)',
    note: 'Cocok untuk kirim pengingat ke satu nomor pribadi',
    accentBg: '#ddf1ff',
    accentColor: '#0d63ad',
    icon: <BadgeGlyph d="M7 10h10v7a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2v-7Zm5-5v5m-3-3h6" />,
  },
  {
    value: 'meta',
    label: 'WhatsApp Business Cloud API (Meta)',
    note: 'API resmi Meta Business Suite',
    accentBg: '#efe9ff',
    accentColor: '#5435ad',
    icon: <BadgeGlyph d="M7.5 18h9.8a3.7 3.7 0 0 0 .5-7.3 5.2 5.2 0 0 0-10-1.2A3.6 3.6 0 0 0 7.5 18Z" />,
  },
  {
    value: 'webhook',
    label: 'Webhook Custom (Wablas / WAHA / n8n)',
    note: 'Kirim payload POST JSON ke endpoint pribadi',
    accentBg: '#fff1bf',
    accentColor: '#915a00',
    icon: <BadgeGlyph d="M9.5 14.5l5-5M8 11.5l-1.8 1.8a3 3 0 1 0 4.2 4.2L12.2 16M16 12.5l1.8-1.8a3 3 0 1 0-4.2-4.2L11.8 8" />,
  },
  {
    value: 'off',
    label: 'Nonaktif (Tombol Manual Saja)',
    note: 'Orang tua tetap bisa klik tombol kirim WA manual',
    accentBg: '#f1f5f9',
    accentColor: '#526174',
    icon: <BadgeGlyph d="M6.5 10a5.5 5.5 0 0 1 11 0v4l1.5 2.5H5L6.5 14v-4ZM4 4l16 16" />,
  },
];
