import React, { useState } from 'react';
import { BrandWordmark, WhatsAppIcon } from './BrandIcons';
import { SCHOOL_INFO } from '../data/schoolData';

export function LandingFooter() {
  const year = new Date().getFullYear();
  const [quickCode, setQuickCode] = useState('');

  function handleQuickCheck(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = quickCode.trim().toUpperCase();
    const target = document.getElementById('cek-status-spmb');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    if (cleaned) {
      window.dispatchEvent(new CustomEvent('kb-lookup-spmb', { detail: cleaned }));
    }
  }

  return (
    <footer className="ar-footer no-print">
      {/* Gentle organic curvy crest transitioning from snow-sky SPMB into clean white footer */}
      <div className="ar-divider ar-divider--to-footer" aria-hidden="true">
        <svg viewBox="0 0 1440 62" preserveAspectRatio="none">
          <path
            d="M0 62 L0 26 C320 62 640 -4 1020 32 C1210 50 1350 38 1440 20 L1440 62 Z"
            fill="#ffffff"
          />
        </svg>
      </div>

      <div className="container ar-footer-main reveal-item">
        <div className="ar-footer-char-col" aria-hidden="true">
          <img
            src="/images/elements/char3d-teacher.png"
            alt=""
            width={474}
            height={570}
            loading="lazy"
            className="ar-footer-char"
          />
        </div>

        <div className="ar-footer-content">
          <div className="ar-footer-top-row">
            <div>
              <a href="#beranda" className="kp-footer-brand" aria-label="KB Ar-Rahman, kembali ke atas">
                <BrandWordmark compact showText />
              </a>
              <h2 className="ar-footer-heading">Pantau Status Pendaftaran</h2>
            </div>

            <form className="ar-footer-quick" onSubmit={handleQuickCheck} noValidate>
              <label htmlFor="footer-kode-spmb" className="sr-only">
                Masukkan kode pendaftaran SPMB
              </label>
              <input
                id="footer-kode-spmb"
                type="text"
                className="ar-footer-input"
                placeholder="Cek kode SPMB-2026-..."
                value={quickCode}
                onChange={(e) => setQuickCode(e.target.value.toUpperCase())}
              />
              <button
                type="submit"
                className="ar-footer-go"
                aria-label="Cek status pendaftaran SPMB"
              >
                <span aria-hidden="true">&rarr;</span>
              </button>
            </form>
          </div>

          <nav className="ar-footer-nav" aria-label="Navigasi footer">
            <a href="#beranda">Beranda</a>
            <a href="#profil">Profil</a>
            <a href="#visi-misi">Visi &amp; Misi</a>
            <a href="#prestasi">Prestasi</a>
            <a href="#dokumentasi">Galeri</a>
            <a href="#spmb">SPMB</a>
          </nav>

          <p className="ar-footer-meta num-tabular">
            <strong>{SCHOOL_INFO.namaFormal}</strong> ({SCHOOL_INFO.yayasan}) · {SCHOOL_INFO.alamat}
            , Kec. {SCHOOL_INFO.kecamatan}, Kab. {SCHOOL_INFO.kabupaten}, {SCHOOL_INFO.provinsi} ·
            NPSN {SCHOOL_INFO.npsn} · Jadwal {SCHOOL_INFO.jadwalHari} ({SCHOOL_INFO.jadwalJam}) ·
            SK {SCHOOL_INFO.skPendirian}
          </p>
        </div>
      </div>

      {/* Deep cobalt-navy bottom accent bar with official WhatsApp contact */}
      <div className="ar-footer-bar">
        <div className="container ar-footer-bar-inner num-tabular">
          <span className="ar-footer-legal">
            &copy; {year} {SCHOOL_INFO.namaFormal} · Izin Operasional: {SCHOOL_INFO.izinOperasional}
            <span className="ar-footer-dev"> · Dev: Razief Afkar Rusli</span>
          </span>
          <a
            href={SCHOOL_INFO.kontakWaUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="ar-footer-wa-link"
          >
            <WhatsAppIcon size={16} />
            <span>
              Info Lebih Lanjut: {SCHOOL_INFO.kontakTelepon} ({SCHOOL_INFO.kontakNama})
            </span>
          </a>
        </div>
      </div>
    </footer>
  );
}
