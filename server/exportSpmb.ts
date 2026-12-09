import ExcelJS from 'exceljs';

export interface SpmbExportRow {
  kode_pendaftaran: string;
  status: string;
  created_at: string;
  nama_lengkap: string;
  nama_panggilan: string;
  tempat_lahir: string;
  tanggal_lahir: string;
  umur_tahun: number;
  umur_bulan: number;
  jenis_kelamin: string;
  agama: string;
  anak_ke: number;
  kewarganegaraan?: string;
  alamat_lengkap: string;
  nama_ortu?: string;
  nama_ibu?: string;
  nama_ayah?: string;
  tempat_lahir_ortu?: string;
  tanggal_lahir_ortu?: string;
  agama_ortu?: string;
  no_hp_ortu: string;
  pekerjaan_ortu?: string;
  pekerjaan_ibu?: string;
  pekerjaan_ayah?: string;
  pendidikan_ortu?: string;
  file_kk?: string;
  file_ktp_ortu?: string;
  catatan_admin?: string;
}

const COLUMNS: Array<{ header: string; key: string; width: number; align?: 'left' | 'center' }> = [
  { header: 'No', key: 'no', width: 5, align: 'center' },
  { header: 'Kode Pendaftaran', key: 'kode', width: 19, align: 'center' },
  { header: 'Status', key: 'status', width: 14, align: 'center' },
  { header: 'Tanggal Daftar', key: 'tgl_daftar', width: 20, align: 'center' },
  { header: 'Nama Lengkap Anak', key: 'nama_anak', width: 26 },
  { header: 'Nama Panggilan', key: 'panggilan', width: 16 },
  { header: 'Tempat Lahir Anak', key: 'tmp_lahir', width: 18 },
  { header: 'Tanggal Lahir Anak', key: 'tgl_lahir', width: 16, align: 'center' },
  { header: 'Umur', key: 'umur', width: 14, align: 'center' },
  { header: 'Jenis Kelamin', key: 'jk', width: 14, align: 'center' },
  { header: 'Agama Anak', key: 'agama', width: 13, align: 'center' },
  { header: 'Anak Ke-', key: 'anak_ke', width: 10, align: 'center' },
  { header: 'Kewarganegaraan', key: 'wni', width: 16, align: 'center' },
  { header: 'Alamat Rumah', key: 'alamat', width: 36 },
  { header: 'Nama Orang Tua / Wali', key: 'nama_ortu', width: 24 },
  { header: 'Tempat Lahir Ortu', key: 'tmp_ortu', width: 18 },
  { header: 'Tanggal Lahir Ortu', key: 'tgl_ortu', width: 16, align: 'center' },
  { header: 'Agama Ortu', key: 'agama_ortu', width: 13, align: 'center' },
  { header: 'Nomor Telepon / WA', key: 'hp', width: 18, align: 'center' },
  { header: 'Pekerjaan Ortu', key: 'pekerjaan', width: 20 },
  { header: 'Pendidikan Terakhir', key: 'pendidikan', width: 18, align: 'center' },
  { header: 'Berkas KK', key: 'kk', width: 12, align: 'center' },
  { header: 'Berkas KTP', key: 'ktp', width: 12, align: 'center' },
  { header: 'Catatan Admin', key: 'catatan', width: 28 },
];

function formatDateID(isoDate?: string): string {
  if (!isoDate) return '-';
  const m = String(isoDate).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return String(isoDate);
  return `${m[3]}/${m[2]}/${m[1]}`;
}

function formatDateTimeWIB(iso?: string): string {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  const wib = new Date(d.getTime() + 7 * 60 * 60 * 1000);
  const dd = String(wib.getUTCDate()).padStart(2, '0');
  const mm = String(wib.getUTCMonth() + 1).padStart(2, '0');
  const yyyy = wib.getUTCFullYear();
  const hh = String(wib.getUTCHours()).padStart(2, '0');
  const min = String(wib.getUTCMinutes()).padStart(2, '0');
  return `${dd}/${mm}/${yyyy} ${hh}:${min} WIB`;
}

function normalizeRow(r: SpmbExportRow, idx: number) {
  const ortuName = r.nama_ortu || r.nama_ibu || r.nama_ayah || '-';
  const ortuJob = r.pekerjaan_ortu || r.pekerjaan_ibu || r.pekerjaan_ayah || '-';
  const umurText =
    typeof r.umur_tahun === 'number' || typeof r.umur_bulan === 'number'
      ? `${r.umur_tahun || 0} thn ${r.umur_bulan || 0} bln`
      : '-';
  return {
    no: idx + 1,
    kode: r.kode_pendaftaran || '-',
    status: r.status || 'Menunggu',
    tgl_daftar: formatDateTimeWIB(r.created_at),
    nama_anak: r.nama_lengkap || '-',
    panggilan: r.nama_panggilan || '-',
    tmp_lahir: r.tempat_lahir || '-',
    tgl_lahir: formatDateID(r.tanggal_lahir),
    umur: umurText,
    jk: r.jenis_kelamin || '-',
    agama: r.agama || '-',
    anak_ke: r.anak_ke ? `Anak ke-${r.anak_ke}` : '-',
    wni: r.kewarganegaraan || 'Indonesia',
    alamat: r.alamat_lengkap || '-',
    nama_ortu: ortuName,
    tmp_ortu: r.tempat_lahir_ortu || '-',
    tgl_ortu: formatDateID(r.tanggal_lahir_ortu),
    agama_ortu: r.agama_ortu || '-',
    hp: r.no_hp_ortu ? String(r.no_hp_ortu) : '-',
    pekerjaan: ortuJob,
    pendidikan: r.pendidikan_ortu || '-',
    kk: r.file_kk ? 'Terlampir' : 'Belum',
    ktp: r.file_ktp_ortu ? 'Terlampir' : 'Belum',
    catatan: r.catatan_admin || '-',
  };
}

function statusStyle(status: string): { bg: string; fg: string } {
  if (status === 'Diterima') return { bg: 'FFECFDF5', fg: 'FF166534' };
  if (status === 'Diverifikasi') return { bg: 'FFF3F4F6', fg: 'FF374151' };
  if (status === 'Ditolak') return { bg: 'FFFEF2F2', fg: 'FF991B1B' };
  return { bg: 'FFFEF9E7', fg: 'FF7C5A00' };
}

export async function buildSpmbExcelBuffer(items: SpmbExportRow[]): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'KB Ar-Rahman Purwakarta';
  wb.created = new Date();

  const ws = wb.addWorksheet('Data SPMB', {
    views: [{ state: 'frozen', ySplit: 5, showGridLines: true }],
    pageSetup: {
      paperSize: 9,
      orientation: 'landscape',
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
    },
  });

  ws.columns = COLUMNS.map((c) => ({ key: c.key, width: c.width }));

  // Row 1: Minimalist plain title
  ws.mergeCells('A1:X1');
  const titleCell = ws.getCell('A1');
  titleCell.value = 'DATA PENDAFTARAN SPMB - KB AR-RAHMAN PURWAKARTA';
  titleCell.font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FF1F2937' } };
  titleCell.alignment = { vertical: 'middle', horizontal: 'left' };
  ws.getRow(1).height = 26;

  // Row 2: School metadata & export timestamp
  ws.mergeCells('A2:X2');
  const subCell = ws.getCell('A2');
  subCell.value = `NPSN: 69827495 | Yayasan Ilmu Berkah Utama | Perum Citalang Indah, Desa Citalang, Purwakarta | Total: ${items.length} pendaftar | Dicetak: ${formatDateTimeWIB(new Date().toISOString())}`;
  subCell.font = { name: 'Calibri', size: 10, color: { argb: 'FF6B7280' } };
  subCell.alignment = { vertical: 'middle', horizontal: 'left' };
  ws.getRow(2).height = 19;

  // Row 3: Clean spacer
  ws.getRow(3).height = 8;

  // Row 4: Minimalist neutral section group headers (no dark blue)
  const groups: Array<{ range: string; title: string; fill: string }> = [
    { range: 'A4:D4', title: 'DATA PENDAFTARAN', fill: 'FFEFEFEF' },
    { range: 'E4:N4', title: 'A. IDENTITAS PESERTA DIDIK', fill: 'FFEEF2F0' },
    { range: 'O4:U4', title: 'B. IDENTITAS ORANG TUA / WALI', fill: 'FFF4F2EE' },
    { range: 'V4:X4', title: 'C. BERKAS & CATATAN', fill: 'FFEFEFEF' },
  ];

  const thinGray = { style: 'thin' as const, color: { argb: 'FFD1D5DB' } };
  const medGray = { style: 'medium' as const, color: { argb: 'FF9CA3AF' } };
  const lightGrid = { style: 'thin' as const, color: { argb: 'FFE5E7EB' } };

  ws.getRow(4).height = 22;
  for (const g of groups) {
    ws.mergeCells(g.range);
    const startCol = g.range.split(':')[0];
    const cell = ws.getCell(startCol);
    cell.value = g.title;
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF374151' } };
    cell.alignment = { vertical: 'middle', horizontal: 'center' };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: g.fill } };
  }
  for (let c = 1; c <= COLUMNS.length; c++) {
    const cell = ws.getRow(4).getCell(c);
    cell.border = { top: thinGray, left: thinGray, right: thinGray, bottom: thinGray };
  }

  // Row 5: Column headers in light minimalist gray
  const headerRow = ws.getRow(5);
  headerRow.height = 28;
  COLUMNS.forEach((col, i) => {
    const cell = headerRow.getCell(i + 1);
    cell.value = col.header;
    cell.font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FF111827' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF3F4F6' } };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    cell.border = { top: thinGray, left: thinGray, right: thinGray, bottom: medGray };
  });

  ws.autoFilter = {
    from: { row: 5, column: 1 },
    to: { row: 5, column: COLUMNS.length },
  };

  if (items.length === 0) {
    ws.mergeCells('A6:X6');
    const emptyRow = ws.getRow(6);
    emptyRow.height = 26;
    const cell = ws.getCell('A6');
    cell.value = 'Belum ada data pendaftaran SPMB yang masuk.';
    cell.font = { name: 'Calibri', size: 11, italic: true, color: { argb: 'FF6B7280' } };
    cell.alignment = { vertical: 'middle', horizontal: 'center' };
    for (let c = 1; c <= COLUMNS.length; c++) {
      emptyRow.getCell(c).border = {
        top: lightGrid,
        left: lightGrid,
        right: lightGrid,
        bottom: thinGray,
      };
    }
  } else {
    items.forEach((raw, idx) => {
      const data = normalizeRow(raw, idx);
      const row = ws.addRow(data);
      row.height = 24;
      const isAlt = idx % 2 === 1;
      const rowFill = isAlt ? 'FFF9FAFB' : 'FFFFFFFF';

      COLUMNS.forEach((col, cIdx) => {
        const cell = row.getCell(cIdx + 1);
        cell.font = { name: 'Calibri', size: 11, color: { argb: 'FF1F2937' } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: rowFill } };
        cell.alignment = {
          vertical: 'middle',
          horizontal: col.align || 'left',
          wrapText: col.key === 'alamat' || col.key === 'catatan' || col.key === 'nama_anak',
        };
        cell.border = {
          top: lightGrid,
          left: lightGrid,
          right: lightGrid,
          bottom: idx === items.length - 1 ? thinGray : lightGrid,
        };

        if (col.key === 'hp') {
          cell.numFmt = '@';
        }
        if (col.key === 'status') {
          const st = statusStyle(String(data.status));
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: st.bg } };
          cell.font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: st.fg } };
        }
      });
    });
  }

  const arrBuf = await wb.xlsx.writeBuffer();
  return Buffer.from(arrBuf);
}

function csvSafeCell(val: unknown): string {
  let str = val === null || val === undefined ? '' : String(val);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

export function buildSpmbCsv(items: SpmbExportRow[]): string {
  const headerLine = COLUMNS.map((c) => csvSafeCell(c.header)).join(';');
  const lines = ['sep=;', headerLine];
  items.forEach((raw, idx) => {
    const d = normalizeRow(raw, idx);
    const values = COLUMNS.map((c) => d[c.key as keyof typeof d]);
    lines.push(values.map(csvSafeCell).join(';'));
  });
  return `\uFEFF${lines.join('\r\n')}`;
}
