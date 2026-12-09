import React, { useEffect, useRef, useState } from 'react';
import { checkSpmbStatus, submitSpmb } from '../api';
import { CheckMiniIcon, WhatsAppIcon } from './BrandIcons';
import { CustomSelect, type CustomSelectOption } from './CustomSelect';
import { formatDateTimeID, formatTanggalID, SCHOOL_INFO } from '../data/schoolData';
import { compressImageIfNeeded } from '../utils/compressImage';
import { downloadReceiptPng } from '../utils/receiptPng';
import type { SpmbReceipt, SpmbStatus, SpmbStatusCheck } from '../types';

const MAX_MB = 5;
const MAX_TOTAL_BYTES = 4.2 * 1024 * 1024;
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

function isPdfFile(file: File | null): boolean {
  if (!file) return false;
  return file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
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

function ImageMiniIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="2.5" stroke="currentColor" strokeWidth="2.1" />
      <circle cx="8.5" cy="10" r="1.5" fill="currentColor" />
      <path d="M4.5 17l4.2-4.2 3.3 2.8 2.6-2.4 4.9 3.8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function PdfMiniIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M7 3.5h6.5L19 9v11.5a1.5 1.5 0 0 1-1.5 1.5h-10A1.5 1.5 0 0 1 6 20.5V5A1.5 1.5 0 0 1 7 3.5Z" stroke="currentColor" strokeWidth="2.1" strokeLinejoin="round" />
      <path d="M13 3.5V9h5.5M9 14h6M9 17.5h4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function DownloadMiniIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M12 4v11m0 0-4-4m4 4 4-4M4.5 18.5h15" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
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
  nama_lengkap: '',
  nama_panggilan: '',
  tempat_lahir: '',
  tanggal_lahir: '',
  jenis_kelamin: 'Laki-laki',
  agama: 'Islam',
  anak_ke: '1',
  alamat_lengkap: '',
  kewarganegaraan: 'Indonesia',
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
  const kkImgInputRef = useRef<HTMLInputElement>(null);
  const kkPdfInputRef = useRef<HTMLInputElement>(null);
  const ktpImgInputRef = useRef<HTMLInputElement>(null);
  const ktpPdfInputRef = useRef<HTMLInputElement>(null);
  const receiptRef = useRef<HTMLDivElement>(null);

  const [submitting, setSubmitting] = useState(false);
  const [downloadingPng, setDownloadingPng] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [errorField, setErrorField] = useState('');
  const [errorTick, setErrorTick] = useState(0);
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

  // Auto-scroll smoothly directly to the success notification card after submission
  useEffect(() => {
    if (!receipt) return;
    const raf = window.requestAnimationFrame(() => {
      const target = receiptRef.current;
      if (!target) return;
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      target.focus({ preventScroll: true });
    });
    return () => window.cancelAnimationFrame(raf);
  }, [receipt]);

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

  function raiseFormError(msg: string, fieldId = '') {
    setErrorMsg(msg);
    setErrorField(fieldId);
    setErrorTick((n) => n + 1);
  }

  function jumpToErrorField() {
    if (!errorField) return;
    const el = document.getElementById(errorField);
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    if (el instanceof HTMLElement) {
      window.setTimeout(() => el.focus({ preventScroll: true }), 260);
    }
  }

  function handleField(name: keyof typeof INITIAL_FORM, value: string | boolean) {
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errorField === name || (name === 'setuju' && errorField === 'setuju_spmb')) {
      setErrorField('');
      setErrorMsg('');
    }
  }

  async function handleFileChange(
    e: React.ChangeEvent<HTMLInputElement>,
    setter: React.Dispatch<React.SetStateAction<FileState>>,
    prev: FileState,
    fieldKey: 'drop_kk' | 'drop_ktp',
    siblingRef: React.RefObject<HTMLInputElement | null>
  ) {
    const rawFile = e.target.files?.[0] || null;
    if (siblingRef.current) siblingRef.current.value = '';
    if (prev.previewUrl) URL.revokeObjectURL(prev.previewUrl);

    if (!rawFile) {
      setter(EMPTY_FILE);
      return;
    }

    if (!isAllowedDoc(rawFile)) {
      raiseFormError('Berkas harus berformat PDF, JPEG/JPG, atau PNG.', fieldKey);
      e.target.value = '';
      setter(EMPTY_FILE);
      return;
    }

    const processed = await compressImageIfNeeded(rawFile);

    if (processed.size > MAX_MB * 1024 * 1024) {
      raiseFormError(`Ukuran berkas "${rawFile.name}" melebihi ${MAX_MB} MB.`, fieldKey);
      e.target.value = '';
      setter(EMPTY_FILE);
      return;
    }

    setErrorMsg('');
    setErrorField('');
    const previewUrl =
      processed.type === 'image/jpeg' || processed.type === 'image/png'
        ? URL.createObjectURL(processed)
        : '';
    setter({ file: processed, previewUrl });
  }

  function clearFile(
    prev: FileState,
    setter: React.Dispatch<React.SetStateAction<FileState>>,
    imgRef: React.RefObject<HTMLInputElement | null>,
    pdfRef: React.RefObject<HTMLInputElement | null>
  ) {
    if (prev.previewUrl) URL.revokeObjectURL(prev.previewUrl);
    setter(EMPTY_FILE);
    if (imgRef.current) imgRef.current.value = '';
    if (pdfRef.current) pdfRef.current.value = '';
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    setErrorField('');

    const anakKeNum = Number(form.anak_ke);
    const cleanPhone = form.no_hp_ortu.trim().replace(/\s+/g, '');

    if (form.nama_lengkap.trim().length < 2) {
      raiseFormError('Nama lengkap peserta didik wajib diisi (minimal 2 huruf).', 'nama_lengkap');
      return;
    }
    if (!form.nama_panggilan.trim()) {
      raiseFormError('Nama panggilan peserta didik wajib diisi.', 'nama_panggilan');
      return;
    }
    if (!form.tempat_lahir.trim()) {
      raiseFormError('Tempat lahir peserta didik wajib diisi.', 'tempat_lahir');
      return;
    }
    if (!form.tanggal_lahir) {
      raiseFormError('Tanggal lahir peserta didik wajib dipilih.', 'tanggal_lahir');
      return;
    }
    if (!Number.isInteger(anakKeNum) || anakKeNum < 1 || anakKeNum > 20) {
      raiseFormError('Urutan anak ke- wajib diisi dengan angka 1 sampai 20.', 'anak_ke');
      return;
    }
    if (!form.kewarganegaraan.trim()) {
      raiseFormError('Kewarganegaraan peserta didik wajib diisi.', 'kewarganegaraan');
      return;
    }
    if (form.alamat_lengkap.trim().length < 5) {
      raiseFormError('Alamat rumah wajib diisi dengan lengkap.', 'alamat_lengkap');
      return;
    }
    if (form.nama_ortu.trim().length < 2) {
      raiseFormError('Nama lengkap orang tua / wali wajib diisi.', 'nama_ortu');
      return;
    }
    if (!form.tempat_lahir_ortu.trim()) {
      raiseFormError('Tempat lahir orang tua / wali wajib diisi.', 'tempat_lahir_ortu');
      return;
    }
    if (!form.tanggal_lahir_ortu) {
      raiseFormError('Tanggal lahir orang tua / wali wajib dipilih.', 'tanggal_lahir_ortu');
      return;
    }
    if (!/^[0-9+()-]{9,20}$/.test(cleanPhone)) {
      raiseFormError('Nomor telepon orang tua / wali wajib diisi (9-15 digit).', 'no_hp_ortu');
      return;
    }
    if (!form.pekerjaan_ortu.trim()) {
      raiseFormError('Pekerjaan orang tua / wali wajib diisi.', 'pekerjaan_ortu');
      return;
    }
    if (!fileKk.file) {
      raiseFormError('Mohon unggah Fotocopy Kartu Keluarga (KK) berupa foto atau PDF.', 'drop_kk');
      return;
    }
    if (!fileKtp.file) {
      raiseFormError('Mohon unggah Fotocopy KTP Orang Tua / Wali berupa foto atau PDF.', 'drop_ktp');
      return;
    }
    if (fileKk.file.size + fileKtp.file.size > MAX_TOTAL_BYTES) {
      raiseFormError(
        `Total gabungan berkas KK & KTP adalah ${formatFileSize(fileKk.file.size + fileKtp.file.size)}. Mohon pastikan total gabungan tidak melebihi 4 MB.`,
        'drop_kk'
      );
      return;
    }
    if (!form.setuju) {
      raiseFormError(
        'Centang kotak pernyataan kebenaran data di atas sebelum mengirim formulir.',
        'setuju_spmb'
      );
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
      clearFile(fileKk, setFileKk, kkImgInputRef, kkPdfInputRef);
      clearFile(fileKtp, setFileKtp, ktpImgInputRef, ktpPdfInputRef);
    } catch (err) {
      raiseFormError(err instanceof Error ? err.message : 'Gagal mengirim pendaftaran.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDownloadPng() {
    if (!receipt || downloadingPng) return;
    setDownloadingPng(true);
    try {
      await downloadReceiptPng(receipt);
    } catch {
      window.print();
    } finally {
      setDownloadingPng(false);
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
              width={1024}
              height={678}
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
                    <strong>Fotocopy Kartu Keluarga (KK)</strong> dalam format foto (JPG/PNG) atau
                    dokumen <strong>PDF</strong> (wajib).
                  </span>
                </li>
                <li>
                  <span className="req-check" aria-hidden="true"><CheckMiniIcon /></span>
                  <span>
                    <strong>Fotocopy KTP Orang Tua / Wali</strong> dalam format foto (JPG/PNG) atau
                    dokumen <strong>PDF</strong> (wajib).
                  </span>
                </li>
              </ul>
              <p className="field-hint" style={{ marginTop: 14 }}>
                Privasi terjaga: dokumen KK dan KTP disimpan secara privat dan hanya dapat dibuka
                oleh Admin {SCHOOL_INFO.nama} setelah masuk. Foto besar otomatis diperkecil agar
                cepat diunggah dari HP.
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
                    Nama calon siswa:{' '}
                    <strong>{lookupResult.nama_lengkap || lookupResult.nama_samaran}</strong>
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
              <div
                ref={receiptRef}
                tabIndex={-1}
                className="receipt-box kp-panel-animate"
                role="status"
                aria-live="polite"
                style={{ scrollMarginTop: 92, outline: 'none' }}
              >
                <div className="alert-banner alert-success receipt-success-banner" style={{ marginBottom: 0 }}>
                  <span className="receipt-success-ico" aria-hidden="true">
                    <CheckMiniIcon />
                  </span>
                  <span>
                    Pendaftaran berhasil dikirim dan sudah tersimpan di Panel Admin{' '}
                    {SCHOOL_INFO.nama}!
                  </span>
                </div>

                <div className="receipt-code-card">
                  <span>KODE PENDAFTARAN ANDA</span>
                  <strong className="num-tabular">{receipt.kode_pendaftaran}</strong>
                  <p className="field-hint" style={{ marginTop: 4 }}>
                    Simpan bukti pendaftaran (1 halaman PNG) untuk cek status dan daftar ulang.
                  </p>
                  <div
                    style={{
                      marginTop: 14,
                      display: 'flex',
                      justifyContent: 'center',
                      gap: 10,
                      flexWrap: 'wrap',
                    }}
                    className="no-print"
                  >
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => handleCopyCode(receipt.kode_pendaftaran)}
                    >
                      {copied ? 'Kode Tersalin ✓' : 'Salin Kode'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-sky-pill btn-sm"
                      disabled={downloadingPng}
                      onClick={() => void handleDownloadPng()}
                    >
                      <DownloadMiniIcon />
                      <span>{downloadingPng ? 'Menyiapkan PNG...' : 'Simpan Bukti (PNG)'}</span>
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
                    borderRadius: 14,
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

                <div className="receipt-guide-box no-print">
                  <strong>Langkah Daftar Ulang:</strong>
                  <p>
                    Bawa fotokopi fisik <strong>KK &amp; KTP Orang Tua</strong> ke{' '}
                    <strong>{SCHOOL_INFO.nama}</strong> ({SCHOOL_INFO.alamat},{' '}
                    {SCHOOL_INFO.kabupaten}) pada hari <strong>{SCHOOL_INFO.jadwalHari}</strong>{' '}
                    pukul <strong>{SCHOOL_INFO.jadwalJam}</strong>, atau pantau status melalui
                    kolom cek kode pendaftaran.
                  </p>
                </div>

                <div className="no-print" style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn-sun"
                    style={{ width: '100%' }}
                    onClick={() => setReceipt(null)}
                  >
                    Daftarkan Anak Lain
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate>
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
                        aria-invalid={errorField === 'nama_lengkap'}
                        className={`input ${errorField === 'nama_lengkap' ? 'is-invalid' : ''}`}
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
                        aria-invalid={errorField === 'nama_panggilan'}
                        className={`input ${errorField === 'nama_panggilan' ? 'is-invalid' : ''}`}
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
                        aria-invalid={errorField === 'tempat_lahir'}
                        className={`input ${errorField === 'tempat_lahir' ? 'is-invalid' : ''}`}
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
                        aria-invalid={errorField === 'tanggal_lahir'}
                        className={`input ${errorField === 'tanggal_lahir' ? 'is-invalid' : ''}`}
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
                        aria-invalid={errorField === 'anak_ke'}
                        className={`input ${errorField === 'anak_ke' ? 'is-invalid' : ''}`}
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
                        aria-invalid={errorField === 'kewarganegaraan'}
                        className={`input ${errorField === 'kewarganegaraan' ? 'is-invalid' : ''}`}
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
                        aria-invalid={errorField === 'alamat_lengkap'}
                        className={`textarea ${errorField === 'alamat_lengkap' ? 'is-invalid' : ''}`}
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
                        aria-invalid={errorField === 'nama_ortu'}
                        className={`input ${errorField === 'nama_ortu' ? 'is-invalid' : ''}`}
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
                        aria-invalid={errorField === 'tempat_lahir_ortu'}
                        className={`input ${errorField === 'tempat_lahir_ortu' ? 'is-invalid' : ''}`}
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
                        aria-invalid={errorField === 'tanggal_lahir_ortu'}
                        className={`input ${errorField === 'tanggal_lahir_ortu' ? 'is-invalid' : ''}`}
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
                        aria-invalid={errorField === 'no_hp_ortu'}
                        className={`input ${errorField === 'no_hp_ortu' ? 'is-invalid' : ''}`}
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
                        aria-invalid={errorField === 'pekerjaan_ortu'}
                        className={`input ${errorField === 'pekerjaan_ortu' ? 'is-invalid' : ''}`}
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
                      <div
                        id="drop_kk"
                        tabIndex={-1}
                        className={`file-drop ${fileKk.file ? 'has-file' : ''} ${errorField === 'drop_kk' ? 'is-invalid' : ''}`}
                      >
                        <input
                          ref={kkImgInputRef}
                          id="file_kk"
                          type="file"
                          className="sr-only"
                          accept="image/jpeg,image/png,.jpg,.jpeg,.png"
                          onChange={(e) =>
                            void handleFileChange(e, setFileKk, fileKk, 'drop_kk', kkPdfInputRef)
                          }
                        />
                        <input
                          ref={kkPdfInputRef}
                          id="file_kk_pdf"
                          type="file"
                          className="sr-only"
                          accept="application/pdf,.pdf"
                          onChange={(e) =>
                            void handleFileChange(e, setFileKk, fileKk, 'drop_kk', kkImgInputRef)
                          }
                        />
                        <div className="file-drop-card file-drop-card--static">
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
                                  ? `${formatFileSize(fileKk.file.size)} · Siap dikirim`
                                  : 'Pilih Foto (JPG/PNG) atau Dokumen PDF'}
                              </span>
                            </span>
                          </span>
                          <div className="file-drop-actions">
                            <button
                              type="button"
                              className="file-drop-btn"
                              onClick={() => kkImgInputRef.current?.click()}
                            >
                              <ImageMiniIcon />
                              <span>Pilih Foto</span>
                            </button>
                            <button
                              type="button"
                              className="file-drop-btn file-drop-btn--pdf"
                              onClick={() => kkPdfInputRef.current?.click()}
                            >
                              <PdfMiniIcon />
                              <span>Dokumen PDF</span>
                            </button>
                          </div>
                        </div>
                        {fileKk.file && (
                          <div className="file-drop-foot">
                            {fileKk.previewUrl ? (
                              <img
                                src={fileKk.previewUrl}
                                alt="Pratinjau Fotocopy KK"
                                width={72}
                                height={54}
                                className="file-preview-thumb"
                              />
                            ) : isPdfFile(fileKk.file) ? (
                              <span className="file-pdf-pill">PDF</span>
                            ) : null}
                            <button
                              type="button"
                              className="file-clear-btn"
                              onClick={() =>
                                clearFile(fileKk, setFileKk, kkImgInputRef, kkPdfInputRef)
                              }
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
                      <div
                        id="drop_ktp"
                        tabIndex={-1}
                        className={`file-drop ${fileKtp.file ? 'has-file' : ''} ${errorField === 'drop_ktp' ? 'is-invalid' : ''}`}
                      >
                        <input
                          ref={ktpImgInputRef}
                          id="file_ktp_ortu"
                          type="file"
                          className="sr-only"
                          accept="image/jpeg,image/png,.jpg,.jpeg,.png"
                          onChange={(e) =>
                            void handleFileChange(e, setFileKtp, fileKtp, 'drop_ktp', ktpPdfInputRef)
                          }
                        />
                        <input
                          ref={ktpPdfInputRef}
                          id="file_ktp_pdf"
                          type="file"
                          className="sr-only"
                          accept="application/pdf,.pdf"
                          onChange={(e) =>
                            void handleFileChange(e, setFileKtp, fileKtp, 'drop_ktp', ktpImgInputRef)
                          }
                        />
                        <div className="file-drop-card file-drop-card--static">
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
                                  ? `${formatFileSize(fileKtp.file.size)} · Siap dikirim`
                                  : 'Pilih Foto (JPG/PNG) atau Dokumen PDF'}
                              </span>
                            </span>
                          </span>
                          <div className="file-drop-actions">
                            <button
                              type="button"
                              className="file-drop-btn"
                              onClick={() => ktpImgInputRef.current?.click()}
                            >
                              <ImageMiniIcon />
                              <span>Pilih Foto</span>
                            </button>
                            <button
                              type="button"
                              className="file-drop-btn file-drop-btn--pdf"
                              onClick={() => ktpPdfInputRef.current?.click()}
                            >
                              <PdfMiniIcon />
                              <span>Dokumen PDF</span>
                            </button>
                          </div>
                        </div>
                        {fileKtp.file && (
                          <div className="file-drop-foot">
                            {fileKtp.previewUrl ? (
                              <img
                                src={fileKtp.previewUrl}
                                alt="Pratinjau Fotocopy KTP"
                                width={72}
                                height={54}
                                className="file-preview-thumb"
                              />
                            ) : isPdfFile(fileKtp.file) ? (
                              <span className="file-pdf-pill">PDF</span>
                            ) : null}
                            <button
                              type="button"
                              className="file-clear-btn"
                              onClick={() =>
                                clearFile(fileKtp, setFileKtp, ktpImgInputRef, ktpPdfInputRef)
                              }
                            >
                              Hapus berkas
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </fieldset>

                <label
                  className={`consent-row ${errorField === 'setuju_spmb' ? 'is-invalid' : ''}`}
                  htmlFor="setuju_spmb"
                >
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

                {errorMsg && (
                  <div
                    key={errorTick}
                    className="alert-banner alert-error spmb-submit-error kp-panel-animate"
                    role="alert"
                    aria-live="assertive"
                  >
                    <div className="spmb-submit-error-body">
                      <strong>Periksa kembali formulir:</strong>
                      <span>{errorMsg}</span>
                    </div>
                    {errorField && (
                      <button
                        type="button"
                        className="spmb-jump-err-btn"
                        onClick={jumpToErrorField}
                      >
                        Lihat Kolom &uarr;
                      </button>
                    )}
                  </div>
                )}

                <button
                  type="submit"
                  className="btn btn-sun"
                  style={{ width: '100%' }}
                  disabled={submitting}
                >
                  {submitting ? 'Mengunggah & Mengirim...' : 'Kirim Pendaftaran SPMB'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
