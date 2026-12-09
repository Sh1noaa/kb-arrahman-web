import React from 'react';
import { SCHOOL_INFO } from '../data/schoolData';

export function HeroSection() {
  return (
    <div id="beranda" className="ar-hero">
      {/* Subtle architectural orbital accents on soft dreamy sky blue */}
      <svg
        className="ar-hero-orbits"
        viewBox="0 0 1440 660"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <g stroke="#ffffff" strokeWidth="1.25" fill="none" opacity="0.28">
          <circle cx="1320" cy="460" r="195" />
          <circle cx="1040" cy="128" r="18" />
          <ellipse cx="1040" cy="128" rx="36" ry="9" transform="rotate(-18 1040 128)" />
          <circle cx="655" cy="430" r="14" />
          <ellipse cx="655" cy="430" rx="28" ry="7" transform="rotate(20 655 430)" />
          <circle cx="165" cy="460" r="115" />
          <path d="M512 108l5 14 14 5-14 5-5 14-5-14-14-5 14-5z" />
          <path d="M1262 104l4 11 11 4-11 4-4 11-4-11-11-4 11-4z" />
        </g>
      </svg>

      {/* Authentic uploaded 3D fluffy clouds framing the dreamy blue sky */}
      <img
        src="/images/elements/cloud-3d.png"
        alt=""
        aria-hidden="true"
        width={496}
        height={294}
        className="ar-hero-cloud ar-hero-cloud--tl"
      />
      <img
        src="/images/elements/cloud-3d.png"
        alt=""
        aria-hidden="true"
        width={496}
        height={294}
        className="ar-hero-cloud ar-hero-cloud--tr"
      />

      <div className="container ar-hero-grid">
        <div className="ar-hero-copy ar-hero-enter">
          <h1 className="ar-hero-title">
            BERMAIN,
            <br />
            BELAJAR &amp;
            <br />
            BERAKHLAK
          </h1>

          <p className="ar-hero-sub num-tabular">
            Satuan pendidikan PAUD resmi di {SCHOOL_INFO.alamat}, {SCHOOL_INFO.kabupaten} (NPSN{' '}
            {SCHOOL_INFO.npsn}). Belajar ceria setiap {SCHOOL_INFO.jadwalHari}, pukul{' '}
            {SCHOOL_INFO.jadwalJam}.
          </p>

          <div className="ar-hero-cta-row">
            <a href="#spmb" className="btn btn-sun">
              Daftar SPMB
            </a>
            <a href="#cek-status-spmb" className="ar-hero-text-link">
              Cek Status Pendaftaran <span aria-hidden="true">&rarr;</span>
            </a>
          </div>
        </div>

        {/* Main Hero focal visual: uploaded 3D boy with megaphone */}
        <div className="ar-hero-visual ar-hero-enter ar-hero-enter--delay">
          <div className="ar-hero-char-stage">
            <img
              src="/images/elements/cloud-3d.png"
              alt=""
              aria-hidden="true"
              width={496}
              height={294}
              className="ar-hero-stage-cloud ar-hero-stage-cloud--back"
            />
            <img
              src="/images/elements/bee-3d.png"
              alt=""
              aria-hidden="true"
              width={420}
              height={274}
              className="ar-hero-stage-bee"
            />
            <div className="ar-hero-ground-shadow" aria-hidden="true" />
            <img
              src="/images/elements/hero-boy-megaphone.png"
              alt="Ilustrasi 3D anak laki-laki ceria memegang megafon mengajak bergabung di KB Ar-Rahman"
              width={736}
              height={736}
              fetchPriority="high"
              className="ar-hero-main-boy"
            />
            <img
              src="/images/elements/cloud-3d.png"
              alt=""
              aria-hidden="true"
              width={496}
              height={294}
              className="ar-hero-stage-cloud ar-hero-stage-cloud--front"
            />
          </div>
        </div>
      </div>

      {/* Playful fluffy cloud bank softening the transition from sky-blue hero into snow canvas */}
      <div className="ar-divider ar-divider--hero" aria-hidden="true">
        <svg viewBox="0 0 1440 150" preserveAspectRatio="none">
          <path
            d="M-20 150 L-20 96 C26 68 82 70 120 98 C158 50 232 36 290 66 C334 38 402 42 440 76 C486 42 560 40 612 74 C662 34 748 30 806 68 C858 38 934 40 982 74 C1034 32 1126 28 1188 66 C1242 36 1322 40 1372 74 C1408 56 1438 58 1460 72 L1460 150 Z"
            fill="#d9eeff"
            opacity="0.82"
          />
          <path
            d="M-10 150 L-10 112 C42 82 108 86 154 114 C202 72 284 68 338 102 C390 66 472 68 524 102 C580 62 672 60 732 98 C792 64 880 66 936 100 C996 60 1090 58 1152 96 C1210 66 1298 68 1354 100 C1392 80 1428 80 1450 94 L1450 150 Z"
            fill="#f2f8ff"
          />
        </svg>
      </div>
    </div>
  );
}
