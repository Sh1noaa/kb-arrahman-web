import React, { useEffect, useRef, useState } from 'react';
import { checkSpmbStatus, submitSpmb } from '../api';
import { CheckMiniIcon, WhatsAppIcon } from './BrandIcons';
import { CustomSelect, type CustomSelectOption } from './CustomSelect';
import { formatDateTimeID, formatTanggalID, SCHOOL_INFO } from '../data/schoolData';
import type { SpmbReceipt, SpmbStatus, SpmbStatusCheck } from '../types';

const MAX_MB = 5;
const ALLOWED_DOC_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function isAllowedDoc(file: File): boolean {
  if (ALLOWED_DOC_TYPES.includes(file.type)) return true;
  const lower = file.name.toLowerCase();
  return (
    lower.endsWith('.pdf') ||
    lower.endsWith('.jpg') ||
    lower.endsWith('.jpeg') ||
    lower.endsWith('.png')
  );
}

const GENDER_OPTIONS: CustomSelectOption[] = [
  {
    value: 'Laki-laki',
    label: 'Laki-laki',
    note: 'Calon peserta didik putra',
    accentBg: '#dff1ff',
    accentColor: '#136db5',
    icon: (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
        <circle cx="10.5" cy="13.5" r="5.5" stroke="currentColor" strokeWidth="2.3" />
        <path
          d="M14.5 9.5L19.5 4.5M15 4.5H19.5V9"
          stroke="currentColor"
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    value: 'Perempuan',
    label: 'Perempuan',
    note: 'Calon peserta didik putri',
    accentBg: '#ffe6f0',
    accentColor: '#c92d6b',
    icon: (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
        <circle cx="12" cy="9.5" r="5.5" stroke="currentColor" strokeWidth="2.3" />
        <path d="M12 15V21M9 18.5H15" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" />
      </svg>
    ),
  },
];

const AGAMA_OPTIONS: CustomSelectOption[] = [
  {
    value: 'Islam',
    label: 'Islam',
    note: 'Pembiasaan doa & adab islami',
    accentBg: '#dcf5e4',
    accentColor: '#18753c',
    icon: (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
        <path
          d="M15.8 17.6A7 7 0 0 1 11 5.2a7.5 7.5 0 1 0 8.8 11.4 6.7 6.7 0 0 1-4 1Z"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
        <path
          d="M17.5 6.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7.7-1.8Z"
          fill="currentColor"
        />
      </svg>
    ),
  },
  {
    value: 'Kristen',
    label: 'Kristen',
    note: 'Pendidikan karakter & kasih',
    accentBg: '#e1efff',
    accentColor: '#1863b8',
    icon: (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
        <path d="M12 4V20M7 9.5H17" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    value: 'Katolik',
    label: 'Katolik',
    note: 'Pendidikan karakter & kasih',
    accentBg: '#ece6ff',
    accentColor: '#5c33b8',
    icon: (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
        <path d="M12 3.5V20.5M7.5 9H16.5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="12" cy="9" r="2.2" fill="currentColor" />
      </svg>
    ),
  },
  {
    value: 'Hindu',
    label: 'Hindu',
    note: 'Nilai harmoni & budi pekerti',
    accentBg: '#fff1db',
    accentColor: '#c46308',
    icon: (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
        <path
          d="M12 4C9.5 8 7 10.5 7 14a5 5 0 0 0 10 0c0-3.5-2.5-6-5-10Z"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
        <circle cx="12" cy="14" r="1.8" fill="currentColor" />
      </svg>
    ),
  },
  {
    value: 'Buddha',
    label: 'Buddha',
    note: 'Nilai kedamaian & welas asih',
    accentBg: '#fff3d6',
    accentColor: '#9e6b00',
    icon: (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
        <circle cx="12" cy="12" r="7.5" stroke="currentColor" strokeWidth="2" />
        <circle cx="12" cy="12" r="2.2" fill="currentColor" />
        <path
          d="M12 4.5V19.5M4.5 12H19.5M6.7 6.7L17.3 17.3M17.3 6.7L6.7 17.3"
          stroke="currentColor"
          strokeWidth="1.5"
        />
      </svg>
    ),
  },
  {
    value: 'Konghucu',
    label: 'Konghucu',
    note: 'Nilai kebajikan & hormat',
    accentBg: '#ffe6e9',
    accentColor: '#ba2537',
    icon: (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
        <rect x="6" y="7" width="12" height="11" rx="4" stroke="currentColor" strokeWidth="2.1" />
        <path d="M9.5 4.5H14.5M12 7V18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    ),
  },
];

function BookIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
      <path
        d="M5 6.5A2.5 2.5 0 0 1 7.5 4H12v15.5H7.5A2.5 2.5 0 0 0 5 22V6.5ZM19 6.5A2.5 2.5 0 0 0 16.5 4H12v15.5h4.5A2.5 2.5 0 0 1 19 22V6.5Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function GradCapIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
      <path
        d="M3 10L12 5.5L21 10L12 14.5L3 10Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M6.5 11.8V16.2C6.5 17.6 9 19 12 19C15 19 17.5 17.6 17.5 16.2V11.8"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

const PENDIDIKAN_OPTIONS: CustomSelectOption[] = [
  {
    value: 'SD / Sederajat',
    label: 'SD / Sederajat',
    note: 'Pendidikan dasar',
    accentBg: '#e1f2ff',
    accentColor: '#1368b0',
    icon: <BookIcon />,
  },
  {
    value: 'SMP / Sederajat',
    label: 'SMP / Sederajat',
    note: 'Menengah pertama',
    accentBg: '#e4f6ea',
    accentColor: '#1a753d',
    icon: <BookIcon />,
  },
  {
    value: 'SMA / SMK / Sederajat',
    label: 'SMA / SMK / Sederajat',
    note: 'Menengah atas / kejuruan',
    accentBg: '#fff2d6',
    accentColor: '#a46800',
    icon: <BookIcon />,
  },
  {
    value: 'D1 / D2 / D3',
    label: 'D1 / D2 / D3',
    note: 'Pendidikan diploma',
    accentBg: '#ebe6ff',
    accentColor: '#5630b5',
    icon: <GradCapIcon />,
  },
  {
    value: 'S1 / D4',
    label: 'S1 / D4',
    note: 'Sarjana / sarjana terapan',
    accentBg: '#dff1ff',
    accentColor: '#0e528f',
    icon: <GradCapIcon />,
  },
  {
    value: 'S2 / S3',
    label: 'S2 / S3',
    note: 'Pascasarjana',
    accentBg: '#ffe8ef',
    accentColor: '#b5285f',
    icon: <GradCapIcon />,
  },
  {
    value: 'Lainnya',
    label: 'Lainnya',
    note: 'Pendidikan lainnya',
    accentBg: '#eef2f6',
    accentColor: '#46546b',
    icon: <BookIcon />,
  },
];

function UploadCloudIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M7.5 18H17a4 4 0 0 0 .8-7.9A5.5 5.5 0 0 0 7.1 8.4 4.2 4.2 0 0 0 7.5 18Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M12 16V10.5M9.5 12.8L12 10.3L14.5 12.8"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function statusClassName(status: SpmbStatus): string {
  if (status === 'Diverifikasi') return 'status-chip status-diverifikasi';
  if (status === 'Diterima') return 'status-chip status-diterima';
  if (status === 'Ditolak') return 'status-chip status-ditolak';
  return 'status-chip status-menunggu';
}

function buildReceiptWaUrl(receipt: SpmbReceipt): string {
  const text = [
    'Assalamu\'alaikum Ibu Susmiah, saya baru saja mengirim pendaftaran SPMB KB Ar-Rahman:',
    `• Kode Pendaftaran: ${receipt.kode_pendaftaran}`,
    `• Nama Anak: ${receipt.nama_lengkap} (${receipt.nama_panggilan})`,
    `• TTL: ${receipt.tempat_lahir}, ${formatTanggalID(receipt.tanggal_lahir)}`,
    `• Jenis Kelamin: ${receipt.jenis_kelamin}`,
    `• Orang Tua / Wali: ${receipt.nama_ortu} (${receipt.no_hp_ortu})`,
    '• Berkas Fotocopy KK & KTP sudah diunggah di website.',
    'Mohon bantuan verifikasinya. Terima kasih.',
  ].join('\n');
  return `${SCHOOL_INFO.kontakWaUrl}?text=${encodeURIComponent(text)}`;
}

interface FileState {
  file: File | null;
  previewUrl: string;
}

const EMPTY_FILE: FileState = { file: null, previewUrl: '' };

const INITIAL_FORM = {
  // A. Identitas Peserta Didik
  nama_lengkap: '',
  nama_panggilan: '',
  tempat_lahir: '',
  tanggal_lahir: '',
  jenis_kelamin: 'Laki-laki',
  agama: 'Islam',
  anak_ke: '1',
  alamat_lengkap: '',
  kewarganegaraan: 'Indonesia',
  // B. Identitas Orang Tua / Wali
  nama_ortu: '',
  tempat_lahir_ortu: '',
  tanggal_lahir_ortu: '',
  agama_ortu: 'Islam',
  no_hp_ortu: '',
  pekerjaan_ortu: '',
  pendidikan_ortu: 'SMA / SMK / Sederajat',
  setuju: false,
};

export function SpmbSection() {
  const [form, setForm] = useState(INITIAL_FORM);
  const [fileKk, setFileKk] = useState<FileState>(EMPTY_FILE);
  const [fileKtp, setFileKtp] = useState<FileState>(EMPTY_FILE);
  const kkInputRef = useRef<HTMLInputElement>(null);
  const ktpInputRef = useRef<HTMLInputElement>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [receipt, setReceipt] = useState<SpmbReceipt | null>(null);
  const [copied, setCopied] = useState(false);

  const [lookupCode, setLookupCode] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState('');
  const [lookupResult, setLookupResult] = useState<SpmbStatusCheck | null>(null);

  useEffect(() => {
    return () => {
      if (fileKk.previewUrl) URL.revokeObjectURL(fileKk.previewUrl);
      if (fileKtp.previewUrl) URL.revokeObjectURL(fileKtp.previewUrl);
    };
  }, [fileKk.previewUrl, fileKtp.previewUrl]);

  useEffect(() => {
    const onFooterLookup = (e: Event) => {
      const code = ((e as CustomEvent<string>).detail || '').trim().toUpperCase();
      if (!code) return;
      setLookupCode(code);
      setLookupError('');
      setLookupResult(null);
      setLookupLoading(true);
      checkSpmbStatus(code)
        .then((res) => setLookupResult(res))
        .catch((err) =>
          setLookupError(err instanceof Error ? err.message : 'Gagal memeriksa status.')
        )
        .finally(() => setLookupLoading(false));
    };
    window.addEventListener('kb-lookup-spmb', onFooterLookup);
    return () => window.removeEventListener('kb-lookup-spmb', onFooterLookup);
  }, []);

  function handleField(name: keyof typeof INITIAL_FORM, value: string | boolean) {
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  function handleFileChange(
    e: React.ChangeEvent<HTMLInputElement>,
    setter: React.Dispatch<React.SetStateAction<FileState>>,
    prev: FileState
  ) {
    const file = e.target.files?.[0] || null;
    if (prev.previewUrl) URL.revokeObjectURL(prev.previewUrl);

    if (!file) {
      setter(EMPTY_FILE);
      return;
    }

    if (!isAllowedDoc(file)) {
      setErrorMsg('Berkas harus berformat PDF, JPEG/JPG, atau PNG.');
      e.target.value = '';
      setter(EMPTY_FILE);
      return;
    }

    if (file.size > MAX_MB * 1024 * 1024) {
      setErrorMsg(`Ukuran berkas "${file.name}" melebihi ${MAX_MB} MB.`);
      e.target.value = '';
      setter(EMPTY_FILE);
      return;
    }

    setErrorMsg('');
    const previewUrl =
      file.type === 'image/jpeg' || file.type === 'image/png' ? URL.createObjectURL(file) : '';
    setter({ file, previewUrl });
  }

  function clearFile(
    prev: FileState,
    setter: React.Dispatch<React.SetStateAction<FileState>>,
    inputRef: React.RefObject<HTMLInputElement | null>
  ) {
    if (prev.previewUrl) URL.revokeObjectURL(prev.previewUrl);
    setter(EMPTY_FILE);
    if (inputRef.current) inputRef.current.value = '';
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg('');

    const anakKeNum = Number(form.anak_ke);
    const cleanPhone = form.no_hp_ortu.trim().replace(/\s+/g, '');

    if (form.nama_lengkap.trim().length < 2) {
      setErrorMsg('Nama lengkap peserta didik wajib diisi.');
      return;
    }
    if (!form.nama_panggilan.trim()) {
      setErrorMsg('Nama panggilan peserta didik wajib diisi.');
      return;
    }
    if (!form.tempat_lahir.trim() || !form.tanggal_lahir) {
      setErrorMsg('Tempat dan tanggal lahir peserta didik wajib diisi.');
      return;
    }
    if (!Number.isInteger(anakKeNum) || anakKeNum < 1 || anakKeNum > 20) {
      setErrorMsg('Urutan anak ke- wajib diisi dengan angka 1 sampai 20.');
      return;
    }
    if (!form.kewarganegaraan.trim()) {
      setErrorMsg('Kewarganegaraan peserta didik wajib diisi.');
      return;
    }
    if (form.alamat_lengkap.trim().length < 5) {
      setErrorMsg('Alamat rumah wajib diisi dengan lengkap.');
      return;
    }
    if (form.nama_ortu.trim().length < 2) {
      setErrorMsg('Nama lengkap orang tua / wali wajib diisi.');
      return;
    }
    if (!form.tempat_lahir_ortu.trim() || !form.tanggal_lahir_ortu) {
      setErrorMsg('Tempat dan tanggal lahir orang tua / wali wajib diisi.');
      return;
    }
    if (!/^[0-9+()-]{9,20}$/.test(cleanPhone)) {
      setErrorMsg('Nomor telepon orang tua / wali wajib diisi (9-15 digit).');
      return;
    }
    if (!form.pekerjaan_ortu.trim()) {
      setErrorMsg('Pekerjaan orang tua / wali wajib diisi.');
      return;
    }
    if (!fileKk.file) {
      setErrorMsg('Mohon unggah Fotocopy Kartu Keluarga (KK) dalam format PDF, JPEG, atau PNG.');
      return;
    }
    if (!fileKtp.file) {
      setErrorMsg('Mohon unggah Fotocopy KTP Orang Tua / Wali dalam format PDF, JPEG, atau PNG.');
      return;
    }
    if (!form.setuju) {
      setErrorMsg('Centang pernyataan kebenaran data sebelum mengirim formulir.');
      return;
    }

    const fd = new FormData();
    fd.append('nama_lengkap', form.nama_lengkap.trim());
    fd.append('nama_panggilan', form.nama_panggilan.trim());
    fd.append('tempat_lahir', form.tempat_lahir.trim());
    fd.append('tanggal_lahir', form.tanggal_lahir);
    fd.append('jenis_kelamin', form.jenis_kelamin);
    fd.append('agama', form.agama);
    fd.append('anak_ke', String(anakKeNum));
    fd.append('alamat_lengkap', form.alamat_lengkap.trim());
    fd.append('kewarganegaraan', form.kewarganegaraan.trim());

    fd.append('nama_ortu', form.nama_ortu.trim());
    fd.append('tempat_lahir_ortu', form.tempat_lahir_ortu.trim());
    fd.append('tanggal_lahir_ortu', form.tanggal_lahir_ortu);
    fd.append('agama_ortu', form.agama_ortu);
    fd.append('no_hp_ortu', cleanPhone);
    fd.append('pekerjaan_ortu', form.pekerjaan_ortu.trim());
    fd.append('pendidikan_ortu', form.pendidikan_ortu);

    fd.append('file_kk', fileKk.file);
    fd.append('file_ktp_ortu', fileKtp.file);

    setSubmitting(true);
    try {
      const res = await submitSpmb(fd);
      setReceipt(res.receipt);
      setLookupCode(res.receipt.kode_pendaftaran);
      setForm(INITIAL_FORM);
      clearFile(fileKk, setFileKk, kkInputRef);
      clearFile(fileKtp, setFileKtp, ktpInputRef);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal mengirim pendaftaran.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCopyCode(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  }

  async function handleLookup(e: React.FormEvent) {
    e.preventDefault();
    setLookupError('');
    setLookupResult(null);
    if (!lookupCode.trim()) {
      setLookupError('Masukkan kode pendaftaran Anda terlebih dahulu.');
      return;
    }
    setLookupLoading(true);
    try {
      const result = await checkSpmbStatus(lookupCode);
      setLookupResult(result);
    } catch (err) {
      setLookupError(err instanceof Error ? err.message : 'Gagal memeriksa status.');
    } finally {
      setLookupLoading(false);
    }
  }

  return (
    <section id="spmb" className="kp-white-band kp-spmb-band" aria-labelledby="spmb-heading">
      <div className="container">
        <div className="ar-spmb-invite reveal-item no-print">
          <div className="ar-spmb-invite-visual">
            <img
              src="/images/elements/cloud-3d.png"
              alt=""
              aria-hidden="true"
              width={496}
              height={294}
              loading="lazy"
              className="ar-invite-cloud ar-invite-cloud--l"
            />
            <img
              src="/images/elements/kids-group-3d.png"
              alt="Ilustrasi 3D lima anak ceria melambaikan tangan menyambut calon peserta didik KB Ar-Rahman"
              width={583}
              height={404}
              loading="lazy"
              className="ar-invite-kids"
            />
            <img
              src="/images/elements/cloud-3d.png"
              alt=""
              aria-hidden="true"
              width={496}
              height={294}
              loading="lazy"
              className="ar-invite-cloud ar-invite-cloud--r"
            />
          </div>
          <span className="kp-eyebrow">SPMB ONLINE KB AR-RAHMAN</span>
          <h2 id="spmb-heading" className="ar-spmb-invite-title">
            Ayo Jadi Bagian dari Kami
          </h2>
          <p className="ar-spmb-invite-sub">
            Daftarkan putra-putri Anda di lingkungan belajar yang hangat, ceria, dan islami.
            Lengkapi formulir online di bawah ini tanpa perlu membuat akun.
          </p>
        </div>

        <div className="spmb-layout">
          <div className="spmb-info-col no-print reveal-item">
            <div className="ar-spmb-char-card">
              <img
                src="/images/elements/cloud-sun-3d.png"
                alt=""
                aria-hidden="true"
                width={603}
                height={418}
                loading="lazy"
                className="ar-spmb-cloud-top"
              />
              <img
                src="/images/elements/sticker-excl.png"
                alt=""
                aria-hidden="true"
                width={160}
                height={420}
                loading="lazy"
                className="ar-spmb-excl"
              />
              <img
                src="/images/elements/char3d-boy-notes.png"
                alt="Ilustrasi 3D anak mencatat formulir pendaftaran"
                width={547}
                height={564}
                loading="lazy"
                className="ar-spmb-boy-notes"
              />
              <img
                src="/images/elements/cloud-3d.png"
                alt=""
                aria-hidden="true"
                width={496}
                height={294}
                loading="lazy"
                className="ar-spmb-cloud-front"
              />
            </div>

            <div className="spmb-soft-card">
              <h3>Berkas Persyaratan</h3>
              <p className="field-hint num-tabular" style={{ marginBottom: 12 }}>
                {SCHOOL_INFO.jadwalHari}, pukul {SCHOOL_INFO.jadwalJam} · {SCHOOL_INFO.alamat},{' '}
                {SCHOOL_INFO.kabupaten}.
              </p>
              <ul className="req-list">
                <li>
                  <span className="req-check" aria-hidden="true"><CheckMiniIcon /></span>
                  <span>
                    <strong>Fotocopy Kartu Keluarga (KK)</strong> dalam format PDF, JPEG/JPG, atau
                    PNG (wajib, maks. 5 MB).
                  </span>
                </li>
                <li>
                  <span className="req-check" aria-hidden="true"><CheckMiniIcon /></span>
                  <span>
                    <strong>Fotocopy KTP Orang Tua / Wali</strong> dalam format PDF, JPEG/JPG, atau
                    PNG (wajib, maks. 5 MB).
                  </span>
                </li>
              </ul>
              <p className="field-hint" style={{ marginTop: 14 }}>
                Privasi terjaga: dokumen KK dan KTP disimpan secara privat dan hanya dapat dibuka
                oleh Admin {SCHOOL_INFO.nama} setelah masuk.
              </p>
            </div>

            <div className="spmb-soft-card ar-wa-card">
              <h3>Butuh Informasi Lebih Lanjut?</h3>
              <p className="ar-wa-desc">
                Hubungi kontak resmi {SCHOOL_INFO.nama} melalui WhatsApp untuk menanyakan info
                pendaftaran atau jadwal belajar.
              </p>
              <a
                href={SCHOOL_INFO.kontakWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="ar-wa-btn num-tabular"
              >
                <WhatsAppIcon size={19} />
                <span>
                  {SCHOOL_INFO.kontakTelepon} ({SCHOOL_INFO.kontakNama})
                </span>
              </a>
            </div>

            <div id="cek-status-spmb" className="spmb-soft-card">
              <h3>Cek Status Pendaftaran</h3>
              <p style={{ fontSize: '0.86rem', color: 'var(--ink-500)', marginBottom: 12 }}>
                Sudah mendaftar? Masukkan kode pendaftaran untuk melihat status verifikasi.
              </p>
              <form className="status-check-form" onSubmit={handleLookup} noValidate>
                <label htmlFor="cek-kode-spmb" className="sr-only">
                  Kode Pendaftaran SPMB
                </label>
                <input
                  id="cek-kode-spmb"
                  type="text"
                  className="input"
                  placeholder="SPMB-2026-0001"
                  value={lookupCode}
                  onChange={(e) => setLookupCode(e.target.value.toUpperCase())}
                />
                <button
                  type="submit"
                  className="btn btn-sun btn-rect"
                  disabled={lookupLoading}
                >
                  {lookupLoading ? 'Memeriksa...' : 'Cek Status'}
                </button>
              </form>

              {lookupError && (
                <div
                  className="alert-banner alert-error"
                  role="alert"
                  style={{ marginTop: 12, marginBottom: 0 }}
                >
                  {lookupError}
                </div>
              )}

              {lookupResult && (
                <div className="status-result-box" role="status">
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 8,
                      flexWrap: 'wrap',
                    }}
                  >
                    <strong className="num-tabular">{lookupResult.kode_pendaftaran}</strong>
                    <span className={statusClassName(lookupResult.status)}>
                      {lookupResult.status}
                    </span>
                  </div>
                  <span>
                    Nama calon siswa: <strong>{lookupResult.nama_samaran}</strong>
                  </span>
                  <span className="num-tabular">
                    Dikirim: {formatDateTimeID(lookupResult.created_at)}
                  </span>
                  {lookupResult.catatan_admin && (
                    <span>
                      <strong>Catatan Admin:</strong> {lookupResult.catatan_admin}
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="spmb-form-shell receipt-printable reveal-item reveal-delay-1">
            <div className="spmb-form-top no-print">
              <div>
                <h3 className="kp-spmb-title">Pendaftaran SPMB Online</h3>
                <p>Kirim biodata &amp; berkas tanpa login. Kolom bertanda (*) wajib diisi.</p>
              </div>
              <img
                src="/images/elements/sticker-notebook.png"
                alt=""
                aria-hidden="true"
                width={416}
                height={520}
                loading="lazy"
                style={{ width: 44, height: 'auto', flexShrink: 0 }}
              />
            </div>

            {receipt ? (
              <div className="receipt-box" role="status" aria-live="polite">
                <div className="alert-banner alert-success" style={{ marginBottom: 0 }}>
                  Pendaftaran berhasil dikirim dan telah masuk ke Panel Admin {SCHOOL_INFO.nama}.
                </div>

                <div className="receipt-code-card">
                  <span>KODE PENDAFTARAN ANDA</span>
                  <strong className="num-tabular">{receipt.kode_pendaftaran}</strong>
                  <div
                    style={{
                      marginTop: 10,
                      display: 'flex',
                      justifyContent: 'center',
                      gap: 8,
                      flexWrap: 'wrap',
                    }}
                    className="no-print"
                  >
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => handleCopyCode(receipt.kode_pendaftaran)}
                    >
                      {copied ? 'Kode Tersalin' : 'Salin Kode'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => window.print()}
                    >
                      Cetak Bukti
                    </button>
                  </div>
                </div>

                <div className="receipt-wa-box no-print">
                  <div>
                    <strong>
                      {receipt.wa_auto_enabled
                        ? `Notifikasi otomatis terkirim ke WA Ibu ${SCHOOL_INFO.kontakNama}`
                        : `Kirim Konfirmasi ke WA Ibu ${SCHOOL_INFO.kontakNama}`}
                    </strong>
                    <p>
                      {receipt.wa_auto_enabled
                        ? `Ringkasan pendaftaran sudah diteruskan otomatis ke ${SCHOOL_INFO.kontakTelepon}. Anda juga dapat menyapa langsung via WhatsApp.`
                        : `Klik tombol di bawah untuk langsung mengirim kode pendaftaran dan ringkasan biodata ke WhatsApp admin (${SCHOOL_INFO.kontakTelepon}).`}
                    </p>
                  </div>
                  <a
                    href={buildReceiptWaUrl(receipt)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ar-wa-btn"
                  >
                    <WhatsAppIcon size={18} />
                    <span>
                      {receipt.wa_auto_enabled
                        ? `Hubungi Ibu ${SCHOOL_INFO.kontakNama}`
                        : `Kirim ke WhatsApp Ibu ${SCHOOL_INFO.kontakNama}`}
                    </span>
                  </a>
                </div>

                <dl
                  className="profil-dl num-tabular"
                  style={{
                    border: '1px solid var(--border-soft)',
                    borderRadius: 12,
                    overflow: 'hidden',
                  }}
                >
                  <div className="profil-dl-row">
                    <dt>Nama Peserta Didik</dt>
                    <dd>
                      {receipt.nama_lengkap} ({receipt.nama_panggilan})
                    </dd>
                  </div>
                  <div className="profil-dl-row">
                    <dt>Tempat, Tgl Lahir</dt>
                    <dd>
                      {receipt.tempat_lahir}, {formatTanggalID(receipt.tanggal_lahir)}
                    </dd>
                  </div>
                  <div className="profil-dl-row">
                    <dt>Jenis Kelamin</dt>
                    <dd>{receipt.jenis_kelamin}</dd>
                  </div>
                  <div className="profil-dl-row">
                    <dt>Agama</dt>
                    <dd>{receipt.agama}</dd>
                  </div>
                  <div className="profil-dl-row">
                    <dt>Kewarganegaraan</dt>
                    <dd>{receipt.kewarganegaraan}</dd>
                  </div>
                  <div className="profil-dl-row">
                    <dt>Orang Tua / Wali</dt>
                    <dd>
                      {receipt.nama_ortu} ({receipt.no_hp_ortu})
                    </dd>
                  </div>
                  <div className="profil-dl-row">
                    <dt>Status Awal</dt>
                    <dd>
                      <span className={statusClassName(receipt.status)}>{receipt.status}</span>
                    </dd>
                  </div>
                  <div className="profil-dl-row">
                    <dt>Berkas Diterima</dt>
                    <dd>
                      {[
                        receipt.berkas.kk && 'Fotocopy KK',
                        receipt.berkas.ktp_ortu && 'Fotocopy KTP',
                      ]
                        .filter(Boolean)
                        .join(', ')}
                    </dd>
                  </div>
                  <div className="profil-dl-row">
                    <dt>Waktu Daftar</dt>
                    <dd>{formatDateTimeID(receipt.created_at)}</dd>
                  </div>
                </dl>

                <div className="no-print" style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn-sun"
                    onClick={() => setReceipt(null)}
                  >
                    Daftarkan Anak Lain
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate>
                {errorMsg && (
                  <div className="alert-banner alert-error" role="alert">
                    {errorMsg}
                  </div>
                )}

                <fieldset className="form-section-group">
                  <legend className="form-section-legend">
                    <span className="legend-step" aria-hidden="true">A</span>
                    Identitas Peserta Didik
                  </legend>
                  <div className="form-grid form-grid--2">
                    <div className="field">
                      <label htmlFor="nama_lengkap">
                        Nama Lengkap<span className="req-star">*</span>
                      </label>
                      <input
                        id="nama_lengkap"
                        type="text"
                        required
                        className="input"
                        placeholder="Sesuai Kartu Keluarga / Akta"
                        value={form.nama_lengkap}
                        onChange={(e) => handleField('nama_lengkap', e.target.value)}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="nama_panggilan">
                        Nama Panggilan<span className="req-star">*</span>
                      </label>
                      <input
                        id="nama_panggilan"
                        type="text"
                        required
                        className="input"
                        placeholder="Nama sapaan anak"
                        value={form.nama_panggilan}
                        onChange={(e) => handleField('nama_panggilan', e.target.value)}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="tempat_lahir">
                        Tempat Lahir<span className="req-star">*</span>
                      </label>
                      <input
                        id="tempat_lahir"
                        type="text"
                        required
                        className="input"
                        placeholder="Contoh: Purwakarta"
                        value={form.tempat_lahir}
                        onChange={(e) => handleField('tempat_lahir', e.target.value)}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="tanggal_lahir">
                        Tanggal Lahir<span className="req-star">*</span>
                      </label>
                      <input
                        id="tanggal_lahir"
                        type="date"
                        required
                        className="input"
                        value={form.tanggal_lahir}
                        onChange={(e) => handleField('tanggal_lahir', e.target.value)}
                      />
                    </div>
                    <div className="field">
                      <label id="lbl_jenis_kelamin" htmlFor="jenis_kelamin">
                        Jenis Kelamin<span className="req-star">*</span>
                      </label>
                      <CustomSelect
                        id="jenis_kelamin"
                        labelId="lbl_jenis_kelamin"
                        value={form.jenis_kelamin}
                        options={GENDER_OPTIONS}
                        onChange={(val) => handleField('jenis_kelamin', val)}
                      />
                    </div>
                    <div className="field">
                      <label id="lbl_agama" htmlFor="agama">
                        Agama<span className="req-star">*</span>
                      </label>
                      <CustomSelect
                        id="agama"
                        labelId="lbl_agama"
                        value={form.agama}
                        options={AGAMA_OPTIONS}
                        onChange={(val) => handleField('agama', val)}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="anak_ke">
                        Anak Ke-<span className="req-star">*</span>
                      </label>
                      <input
                        id="anak_ke"
                        type="number"
                        min={1}
                        max={20}
                        required
                        className="input"
                        placeholder="Contoh: 1"
                        value={form.anak_ke}
                        onChange={(e) => handleField('anak_ke', e.target.value)}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="kewarganegaraan">
                        Kewarganegaraan<span className="req-star">*</span>
                      </label>
                      <input
                        id="kewarganegaraan"
                        type="text"
                        required
                        className="input"
                        placeholder="Indonesia"
                        value={form.kewarganegaraan}
                        onChange={(e) => handleField('kewarganegaraan', e.target.value)}
                      />
                    </div>
                    <div className="field field--full">
                      <label htmlFor="alamat_lengkap">
                        Alamat Rumah<span className="req-star">*</span>
                      </label>
                      <textarea
                        id="alamat_lengkap"
                        required
                        className="textarea"
                        placeholder="Nama perumahan / jalan, blok, nomor rumah, RT/RW, desa/kelurahan"
                        value={form.alamat_lengkap}
                        onChange={(e) => handleField('alamat_lengkap', e.target.value)}
                      />
                    </div>
                  </div>
                </fieldset>

                <fieldset className="form-section-group">
                  <legend className="form-section-legend">
                    <span className="legend-step" aria-hidden="true">B</span>
                    Identitas Orang Tua / Wali
                  </legend>
                  <div className="form-grid form-grid--2">
                    <div className="field field--full">
                      <label htmlFor="nama_ortu">
                        Nama Lengkap<span className="req-star">*</span>
                      </label>
                      <input
                        id="nama_ortu"
                        type="text"
                        required
                        className="input"
                        placeholder="Nama lengkap ayah / ibu / wali"
                        value={form.nama_ortu}
                        onChange={(e) => handleField('nama_ortu', e.target.value)}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="tempat_lahir_ortu">
                        Tempat Lahir<span className="req-star">*</span>
                      </label>
                      <input
                        id="tempat_lahir_ortu"
                        type="text"
                        required
                        className="input"
                        placeholder="Contoh: Purwakarta"
                        value={form.tempat_lahir_ortu}
                        onChange={(e) => handleField('tempat_lahir_ortu', e.target.value)}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="tanggal_lahir_ortu">
                        Tanggal Lahir<span className="req-star">*</span>
                      </label>
                      <input
                        id="tanggal_lahir_ortu"
                        type="date"
                        required
                        className="input"
                        value={form.tanggal_lahir_ortu}
                        onChange={(e) => handleField('tanggal_lahir_ortu', e.target.value)}
                      />
                    </div>
                    <div className="field">
                      <label id="lbl_agama_ortu" htmlFor="agama_ortu">
                        Agama<span className="req-star">*</span>
                      </label>
                      <CustomSelect
                        id="agama_ortu"
                        labelId="lbl_agama_ortu"
                        value={form.agama_ortu}
                        options={AGAMA_OPTIONS}
                        onChange={(val) => handleField('agama_ortu', val)}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="no_hp_ortu">
                        Nomor Telepon / WhatsApp<span className="req-star">*</span>
                      </label>
                      <input
                        id="no_hp_ortu"
                        type="tel"
                        required
                        className="input"
                        placeholder="08xxxxxxxxxx"
                        value={form.no_hp_ortu}
                        onChange={(e) => handleField('no_hp_ortu', e.target.value)}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="pekerjaan_ortu">
                        Pekerjaan<span className="req-star">*</span>
                      </label>
                      <input
                        id="pekerjaan_ortu"
                        type="text"
                        required
                        className="input"
                        placeholder="Contoh: Ibu Rumah Tangga / Karyawan"
                        value={form.pekerjaan_ortu}
                        onChange={(e) => handleField('pekerjaan_ortu', e.target.value)}
                      />
                    </div>
                    <div className="field">
                      <label id="lbl_pendidikan_ortu" htmlFor="pendidikan_ortu">
                        Pendidikan Terakhir<span className="req-star">*</span>
                      </label>
                      <CustomSelect
                        id="pendidikan_ortu"
                        labelId="lbl_pendidikan_ortu"
                        value={form.pendidikan_ortu}
                        options={PENDIDIKAN_OPTIONS}
                        onChange={(val) => handleField('pendidikan_ortu', val)}
                      />
                    </div>
                  </div>
                </fieldset>

                <fieldset className="form-section-group">
                  <legend className="form-section-legend">
                    <span className="legend-step" aria-hidden="true">C</span>
                    Dokumen Persyaratan
                  </legend>
                  <div className="form-grid form-grid--2">
                    <div className="field">
                      <span className="field-label-text">
                        Fotocopy KK<span className="req-star">*</span>
                      </span>
                      <div className={`file-drop ${fileKk.file ? 'has-file' : ''}`}>
                        <input
                          ref={kkInputRef}
                          id="file_kk"
                          type="file"
                          className="sr-only"
                          accept=".pdf,.jpg,.jpeg,.png"
                          onChange={(e) => handleFileChange(e, setFileKk, fileKk)}
                        />
                        <label htmlFor="file_kk" className="file-drop-card">
                          <span className="file-drop-top">
                            <span className="file-drop-icon" aria-hidden="true">
                              {fileKk.file ? <CheckMiniIcon /> : <UploadCloudIcon />}
                            </span>
                            <span className="file-drop-info">
                              <strong className="file-drop-name">
                                {fileKk.file ? fileKk.file.name : 'Unggah Fotocopy KK'}
                              </strong>
                              <span className="field-hint">
                                {fileKk.file
                                  ? `${formatFileSize(fileKk.file.size)} · Klik untuk mengganti`
                                  : 'PDF, JPEG, PNG · maks. 5 MB'}
                              </span>
                            </span>
                          </span>
                          <span className="file-drop-btn">
                            {fileKk.file ? 'Ganti Berkas' : 'Pilih Berkas'}
                          </span>
                        </label>
                        {fileKk.file && (
                          <div className="file-drop-foot">
                            {fileKk.previewUrl && (
                              <img
                                src={fileKk.previewUrl}
                                alt="Pratinjau Fotocopy KK"
                                width={72}
                                height={54}
                                className="file-preview-thumb"
                              />
                            )}
                            <button
                              type="button"
                              className="file-clear-btn"
                              onClick={() => clearFile(fileKk, setFileKk, kkInputRef)}
                            >
                              Hapus berkas
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="field">
                      <span className="field-label-text">
                        Fotocopy KTP Orang Tua / Wali<span className="req-star">*</span>
                      </span>
                      <div className={`file-drop ${fileKtp.file ? 'has-file' : ''}`}>
                        <input
                          ref={ktpInputRef}
                          id="file_ktp_ortu"
                          type="file"
                          className="sr-only"
                          accept=".pdf,.jpg,.jpeg,.png"
                          onChange={(e) => handleFileChange(e, setFileKtp, fileKtp)}
                        />
                        <label htmlFor="file_ktp_ortu" className="file-drop-card">
                          <span className="file-drop-top">
                            <span className="file-drop-icon" aria-hidden="true">
                              {fileKtp.file ? <CheckMiniIcon /> : <UploadCloudIcon />}
                            </span>
                            <span className="file-drop-info">
                              <strong className="file-drop-name">
                                {fileKtp.file ? fileKtp.file.name : 'Unggah Fotocopy KTP'}
                              </strong>
                              <span className="field-hint">
                                {fileKtp.file
                                  ? `${formatFileSize(fileKtp.file.size)} · Klik untuk mengganti`
                                  : 'PDF, JPEG, PNG · maks. 5 MB'}
                              </span>
                            </span>
                          </span>
                          <span className="file-drop-btn">
                            {fileKtp.file ? 'Ganti Berkas' : 'Pilih Berkas'}
                          </span>
                        </label>
                        {fileKtp.file && (
                          <div className="file-drop-foot">
                            {fileKtp.previewUrl && (
                              <img
                                src={fileKtp.previewUrl}
                                alt="Pratinjau Fotocopy KTP"
                                width={72}
                                height={54}
                                className="file-preview-thumb"
                              />
                            )}
                            <button
                              type="button"
                              className="file-clear-btn"
                              onClick={() => clearFile(fileKtp, setFileKtp, ktpInputRef)}
                            >
                              Hapus berkas
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </fieldset>

                <label className="consent-row" htmlFor="setuju_spmb">
                  <input
                    id="setuju_spmb"
                    type="checkbox"
                    checked={form.setuju}
                    onChange={(e) => handleField('setuju', e.target.checked)}
                  />
                  <span>
                    Saya menyatakan data dan berkas yang dikirimkan adalah benar untuk keperluan
                    pendaftaran SPMB di {SCHOOL_INFO.nama}.
                  </span>
                </label>

                <button
                  type="submit"
                  className="btn btn-sun"
                  style={{ width: '100%' }}
                  disabled={submitting}
                >
                  {submitting ? 'Mengirim Pendaftaran...' : 'Kirim Pendaftaran SPMB'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
