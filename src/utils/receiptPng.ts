import { formatDateTimeID, formatTanggalID, SCHOOL_INFO } from '../data/schoolData';
import type { SpmbReceipt } from '../types';

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = String(text || '-').split(/\s+/);
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      line = candidate;
    } else {
      if (line) lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines.length > 0 ? lines : ['-'];
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export async function downloadReceiptPng(receipt: SpmbReceipt): Promise<void> {
  const W = 1080;
  const padX = 56;
  const cardX = padX;
  const cardY = 48;
  const cardW = W - padX * 2;
  const innerX = cardX + 48;
  const innerW = cardW - 96;

  const berkasLabel =
    [receipt.berkas.kk && 'Fotocopy KK', receipt.berkas.ktp_ortu && 'Fotocopy KTP']
      .filter(Boolean)
      .join(', ') || '-';

  const rows: Array<[string, string]> = [
    ['Nama Peserta Didik', receipt.nama_lengkap],
    ['Nama Panggilan', receipt.nama_panggilan],
    ['Tempat, Tgl Lahir', `${receipt.tempat_lahir}, ${formatTanggalID(receipt.tanggal_lahir)}`],
    ['Jenis Kelamin', receipt.jenis_kelamin],
    ['Agama', receipt.agama],
    ['Kewarganegaraan', receipt.kewarganegaraan || 'Indonesia'],
    ['Orang Tua / Wali', receipt.nama_ortu],
    ['No. Telepon / WA', receipt.no_hp_ortu],
    ['Berkas Diterima', berkasLabel],
    ['Status Awal', receipt.status],
    ['Waktu Daftar', formatDateTimeID(receipt.created_at)],
  ];

  // Measure height dynamically so 1 single PNG page fits cleanly with zero clipping
  const probe = document.createElement('canvas').getContext('2d');
  const labelColW = 300;
  const valColW = innerW - labelColW - 44;
  const rowMetrics = rows.map(([label, val]) => {
    if (probe) {
      probe.font = '700 24px "Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif';
    }
    const lines = probe ? wrapText(probe, val, valColW) : [val];
    const rowH = Math.max(58, lines.length * 32 + 26);
    return { label, lines, rowH };
  });

  const tableH = rowMetrics.reduce((acc, r) => acc + r.rowH, 0);
  const headerH = 228;
  const statusBannerH = 68;
  const codeBoxH = 166;
  const footerH = 132;
  const cardH = headerH + 34 + statusBannerH + 26 + codeBoxH + 30 + tableH + 40 + footerH;
  const H = cardY * 2 + cardH;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Peramban tidak mendukung pembuatan gambar PNG.');
  }

  // Soft snow-sky page backdrop
  const pageGrad = ctx.createLinearGradient(0, 0, 0, H);
  pageGrad.addColorStop(0, '#dff0fe');
  pageGrad.addColorStop(1, '#f4f9ff');
  ctx.fillStyle = pageGrad;
  ctx.fillRect(0, 0, W, H);

  // Outer card drop shadow + rounded crisp white card
  ctx.save();
  ctx.shadowColor = 'rgba(10, 62, 114, 0.14)';
  ctx.shadowBlur = 36;
  ctx.shadowOffsetY = 16;
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 34);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.restore();

  // Clip interior to rounded sheet
  ctx.save();
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 34);
  ctx.clip();

  // Header band
  const headGrad = ctx.createLinearGradient(cardX, cardY, cardX + cardW, cardY + headerH);
  headGrad.addColorStop(0, '#5eb3f7');
  headGrad.addColorStop(1, '#0a4c86');
  ctx.fillStyle = headGrad;
  ctx.fillRect(cardX, cardY, cardW, headerH);

  // Decorative subtle circles inside header
  ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.beginPath();
  ctx.arc(cardX + cardW - 60, cardY + 34, 110, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cardX + cardW - 190, cardY + headerH + 10, 88, 0, Math.PI * 2);
  ctx.fill();

  // Official logo tile
  const logoBoxX = innerX;
  const logoBoxY = cardY + 52;
  const logoBoxSize = 124;
  drawRoundedRect(ctx, logoBoxX, logoBoxY, logoBoxSize, logoBoxSize, 26);
  ctx.fillStyle = '#ffffff';
  ctx.fill();

  const logoImg = await loadImage('/images/logo-kb-arrahman.png');
  if (logoImg) {
    const scale = Math.min(96 / logoImg.naturalWidth, 96 / logoImg.naturalHeight);
    const dw = logoImg.naturalWidth * scale;
    const dh = logoImg.naturalHeight * scale;
    ctx.drawImage(
      logoImg,
      logoBoxX + (logoBoxSize - dw) / 2,
      logoBoxY + (logoBoxSize - dh) / 2,
      dw,
      dh
    );
  }

  // School heading inside header
  const textStartX = logoBoxX + logoBoxSize + 28;
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#fff1b8';
  ctx.font = '800 19px "Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif';
  ctx.fillText('BUKTI PENDAFTARAN SPMB ONLINE', textStartX, cardY + 58);

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 44px "Outfit", "Segoe UI", system-ui, sans-serif';
  ctx.fillText(SCHOOL_INFO.nama.toUpperCase(), textStartX, cardY + 90);

  ctx.fillStyle = 'rgba(236, 247, 255, 0.94)';
  ctx.font = '600 20px "Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`${SCHOOL_INFO.yayasan} · NPSN ${SCHOOL_INFO.npsn}`, textStartX, cardY + 148);

  // Success badge banner
  let cursorY = cardY + headerH + 34;
  drawRoundedRect(ctx, innerX, cursorY, innerW, statusBannerH, 18);
  ctx.fillStyle = '#e7f8ee';
  ctx.fill();
  ctx.strokeStyle = '#8ad6aa';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#126336';
  ctx.font = '800 23px "Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    'PENDAFTARAN BERHASIL DIKIRIM KE PANEL ADMIN',
    cardX + cardW / 2,
    cursorY + statusBannerH / 2 + 1
  );

  // Registration code dashed box
  cursorY += statusBannerH + 26;
  drawRoundedRect(ctx, innerX, cursorY, innerW, codeBoxH, 24);
  ctx.fillStyle = '#f2f8ff';
  ctx.fill();
  ctx.save();
  ctx.setLineDash([12, 8]);
  ctx.strokeStyle = '#147ec7';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = '#486581';
  ctx.font = '800 19px "Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif';
  ctx.fillText('KODE PENDAFTARAN ANDA', cardX + cardW / 2, cursorY + 40);

  ctx.fillStyle = '#0a4c86';
  ctx.font = '800 58px "Outfit", "Segoe UI", system-ui, sans-serif';
  ctx.fillText(receipt.kode_pendaftaran, cardX + cardW / 2, cursorY + 98);

  ctx.fillStyle = '#5c6f82';
  ctx.font = '600 17px "Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif';
  ctx.fillText(
    'Simpan gambar ini untuk cek status verifikasi & daftar ulang di sekolah',
    cardX + cardW / 2,
    cursorY + 142
  );

  // Details table container
  cursorY += codeBoxH + 30;
  ctx.save();
  drawRoundedRect(ctx, innerX, cursorY, innerW, tableH, 22);
  ctx.clip();

  let ry = cursorY;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  rowMetrics.forEach((row, idx) => {
    ctx.fillStyle = idx % 2 === 0 ? '#ffffff' : '#f7fbff';
    ctx.fillRect(innerX, ry, innerW, row.rowH);

    if (idx > 0) {
      ctx.fillStyle = '#e2edf7';
      ctx.fillRect(innerX, ry, innerW, 1.5);
    }

    ctx.fillStyle = '#52657a';
    ctx.font = '700 22px "Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif';
    ctx.fillText(row.label, innerX + 24, ry + 17);

    if (row.label === 'Status Awal') {
      const badgeText = row.lines[0];
      ctx.font = '800 21px "Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif';
      const bw = ctx.measureText(badgeText).width + 32;
      drawRoundedRect(ctx, innerX + labelColW + 20, ry + 12, bw, 35, 10);
      ctx.fillStyle = '#fff0b8';
      ctx.fill();
      ctx.fillStyle = '#734800';
      ctx.fillText(badgeText, innerX + labelColW + 36, ry + 18);
    } else {
      ctx.fillStyle = '#152238';
      ctx.font = '700 23px "Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif';
      row.lines.forEach((ln, li) => {
        ctx.fillText(ln, innerX + labelColW + 20, ry + 16 + li * 32);
      });
    }

    ry += row.rowH;
  });
  ctx.restore();

  // Table border stroke
  drawRoundedRect(ctx, innerX, cursorY, innerW, tableH, 22);
  ctx.strokeStyle = '#cfe0f0';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Footer band inside sheet
  const footY = cardY + cardH - footerH;
  ctx.fillStyle = '#073864';
  ctx.fillRect(cardX, footY, cardW, footerH);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 21px "Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif';
  ctx.fillText(
    `${SCHOOL_INFO.alamat}, Kec. ${SCHOOL_INFO.kecamatan}, Kab. ${SCHOOL_INFO.kabupaten}, ${SCHOOL_INFO.provinsi}`,
    cardX + cardW / 2,
    footY + 42
  );
  ctx.fillStyle = '#cde6ff';
  ctx.font = '600 19px "Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif';
  ctx.fillText(
    `Jadwal: ${SCHOOL_INFO.jadwalHari}, ${SCHOOL_INFO.jadwalJam} · WhatsApp Admin: ${SCHOOL_INFO.kontakTelepon} (${SCHOOL_INFO.kontakNama})`,
    cardX + cardW / 2,
    footY + 84
  );

  ctx.restore();

  // Outer card crisp rim
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 34);
  ctx.strokeStyle = '#c5dcf2';
  ctx.lineWidth = 2;
  ctx.stroke();

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), 'image/png')
  );
  if (!blob) {
    throw new Error('Gagal menghasilkan berkas PNG bukti pendaftaran.');
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Bukti-${receipt.kode_pendaftaran}.png`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}
