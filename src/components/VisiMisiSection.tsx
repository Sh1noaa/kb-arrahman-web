import React from 'react';
import { SCHOOL_INFO } from '../data/schoolData';

const MISI_CARDS = [
  {
    id: 'nasional',
    title: 'Standar Nasional',
    desc: SCHOOL_INFO.misi[0].teks,
    href: '#profil',
    tabTarget: 'profil' as const,
    iconType: 'plus' as const,
    art: '/images/elements/sticker-notebook.png',
    aw: 416,
    ah: 520,
  },
  {
    id: 'islami',
    title: 'Pembiasaan Islami',
    desc: SCHOOL_INFO.misi[1].teks,
    href: '#profil',
    tabTarget: 'visi' as const,
    iconType: 'plus' as const,
    art: '/images/elements/cloud-sun-3d.png',
    aw: 603,
    ah: 418,
  },
  {
    id: 'kreatif',
    title: 'Baik & Kreatif',
    desc: SCHOOL_INFO.misi[2].teks,
    href: '#prestasi',
    tabTarget: null,
    iconType: 'chevrons' as const,
    art: '/images/elements/sticker-crayons.png',
    aw: 375,
    ah: 520,
  },
];

const TUJUAN_STICKERS = [
  { src: '/images/elements/sticker-heart.png', w: 420, h: 354 },
  { src: '/images/elements/sticker-star.png', w: 370, h: 420 },
  { src: '/images/elements/sticker-rocket.png', w: 233, h: 460 },
];

function CircleActionIcon({ type }: { type: 'plus' | 'chevrons' }) {
  if (type === 'chevrons') {
    return (
      <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <path
          d="M4.25 4.25L8 8L4.25 11.75M8.75 4.25L12.5 8L8.75 11.75"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M8 3.5V12.5M3.5 8H12.5"
        stroke="currentColor"
        strokeWidth="2.3"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function VisiMisiSection() {
  function handleAction(tab: 'sejarah' | 'visi' | 'profil' | null) {
    if (tab) {
      window.dispatchEvent(new CustomEvent('kb-open-tab', { detail: tab }));
    }
  }

  return (
    <section
      id="visi-misi"
      className="ar-service-section"
      aria-labelledby="visi-heading"
    >
      <img
        src="/images/elements/cloud-3d.png"
        alt=""
        aria-hidden="true"
        width={496}
        height={294}
        loading="lazy"
        className="ar-service-bg-cloud"
      />

      <div className="container ar-service-inner">
        <div className="ar-service-head reveal-item">
          <div>
            <span className="kp-eyebrow">VISI, MISI &amp; TUJUAN</span>
            <h2 id="visi-heading" className="kp-section-title">
              3 Pilar Misi <span className="kp-accent-blue nowrap">{SCHOOL_INFO.nama}</span>
            </h2>
          </div>

          <blockquote className="ar-service-visi">
            <span className="ar-service-visi-label">VISI</span>
            <p>&ldquo;{SCHOOL_INFO.visi}&rdquo;</p>
          </blockquote>
        </div>

        <div className="ar-service-grid">
          {MISI_CARDS.map((card, idx) => (
            <article
              key={card.id}
              className={`ar-service-card reveal-item reveal-delay-${idx + 1}`}
            >
              <div className="ar-service-copy">
                <h3>{card.title}</h3>
                <p>{card.desc}</p>
                <a
                  href={card.href}
                  className="ar-circle-cta"
                  aria-label={`${card.title}, lihat selengkapnya`}
                  onClick={() => handleAction(card.tabTarget)}
                >
                  <CircleActionIcon type={card.iconType} />
                </a>
              </div>
              <img
                src={card.art}
                alt=""
                aria-hidden="true"
                width={card.aw}
                height={card.ah}
                loading="lazy"
                className={`ar-service-art ar-service-art--${card.id}`}
              />
            </article>
          ))}
        </div>

        <div className="ar-goals-strip reveal-item">
          <div className="ar-goals-label-row">
            <h3 className="ar-goals-heading">Tujuan Pendidikan</h3>
            <span className="ar-goals-line" aria-hidden="true" />
          </div>
          <ol className="ar-goals-grid">
            {SCHOOL_INFO.tujuan.map((t, idx) => {
              const st = TUJUAN_STICKERS[idx];
              return (
                <li key={t.nomor} className="ar-goal-item">
                  <img
                    src={st.src}
                    alt=""
                    aria-hidden="true"
                    width={st.w}
                    height={st.h}
                    loading="lazy"
                    className="ar-goal-sticker"
                  />
                  <div>
                    <h4>
                      <span className="num-tabular">{t.nomor}.</span> {t.judul}
                    </h4>
                    <p>{t.deskripsi}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </div>

      {/* Playful scalloped puffy cloud border rising softly into cosmic violet Prestasi band */}
      <div className="ar-divider ar-divider--to-violet" aria-hidden="true">
        <svg viewBox="0 0 1440 96" preserveAspectRatio="none">
          <path
            d="M0 96 L0 56 C44 26 102 28 142 54 C178 18 248 12 300 44 C346 16 416 20 456 50 C504 16 582 12 634 46 C684 18 758 18 806 48 C856 12 942 8 996 42 C1048 16 1122 18 1170 48 C1222 16 1300 14 1354 44 C1388 26 1418 28 1440 40 L1440 96 Z"
            fill="#d6e9fb"
          />
          <path
            d="M0 96 L0 68 C48 40 108 42 152 66 C192 30 264 26 318 56 C366 28 438 32 480 60 C532 28 610 24 662 56 C714 30 788 30 838 58 C890 24 976 20 1030 52 C1084 28 1158 30 1208 58 C1260 28 1338 26 1390 54 C1412 42 1428 42 1440 48 L1440 96 Z"
            fill="#310b6d"
          />
        </svg>
      </div>
    </section>
  );
}
