import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { AchievementItem } from '../types';

interface PrestasiSectionProps {
  items: AchievementItem[];
  loading: boolean;
  error: string;
  onRetry: () => void;
}

const PAGE_SIZE = 3;

function getRankBadge(title: string): { label: string; tone: string } {
  const lower = title.toLowerCase();
  if (lower.includes('harapan 1')) return { label: 'Harapan 1', tone: 'green' };
  if (lower.includes('harapan 2')) return { label: 'Harapan 2', tone: 'green' };
  if (lower.includes('harapan 3')) return { label: 'Harapan 3', tone: 'green' };
  if (lower.includes('juara 1')) return { label: 'Juara 1', tone: 'gold' };
  if (lower.includes('juara 2')) return { label: 'Juara 2', tone: 'blue' };
  if (lower.includes('juara 3')) return { label: 'Juara 3', tone: 'coral' };
  return { label: 'Apresiasi', tone: 'blue' };
}

export function PrestasiSection({
  items,
  loading,
  error,
  onRetry,
}: PrestasiSectionProps) {
  const [selectedCat, setSelectedCat] = useState<string>('Semua');
  const [page, setPage] = useState<number>(0);
  const [showAllRoster, setShowAllRoster] = useState<boolean>(false);
  const [zoomPhoto, setZoomPhoto] = useState<{ src: string; title: string; caption?: string } | null>(
    null
  );
  const closeRef = useRef<HTMLButtonElement>(null);

  const railRef = useRef<HTMLDivElement>(null);
  const railBtnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [railGlider, setRailGlider] = useState({ x: 0, y: 0, w: 0, h: 0, ready: false });

  const categories = useMemo(() => {
    const unique = Array.from(new Set(items.map((i) => i.category)));
    return ['Semua', ...unique];
  }, [items]);

  const syncRailGlider = useCallback(() => {
    const btn = railBtnRefs.current[selectedCat];
    if (!btn) return;
    setRailGlider({
      x: btn.offsetLeft,
      y: btn.offsetTop,
      w: btn.offsetWidth,
      h: btn.offsetHeight,
      ready: true,
    });
  }, [selectedCat]);

  useLayoutEffect(() => {
    syncRailGlider();
  }, [syncRailGlider, categories.length, loading]);

  useEffect(() => {
    const rail = railRef.current;
    if (!rail) return;
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(syncRailGlider) : null;
    ro?.observe(rail);
    window.addEventListener('resize', syncRailGlider, { passive: true });
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', syncRailGlider);
    };
  }, [syncRailGlider, loading]);

  const filtered =
    selectedCat === 'Semua' ? items : items.filter((i) => i.category === selectedCat);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount - 1);
  const pageItems = filtered.slice(safePage * PAGE_SIZE, safePage * PAGE_SIZE + PAGE_SIZE);

  const summary = useMemo(() => {
    let j1 = 0;
    let j2 = 0;
    let harapan = 0;
    for (const item of items) {
      const low = item.title.toLowerCase();
      if (low.includes('harapan')) harapan += 1;
      else if (low.includes('juara 1')) j1 += 1;
      else if (low.includes('juara 2')) j2 += 1;
    }
    const years = items
      .map((i) => Number(i.year))
      .filter((n) => Number.isFinite(n) && n > 1990);
    const range = years.length > 0 ? `${Math.min(...years)} - ${Math.max(...years)}` : '';
    return { j1, j2, harapan, range };
  }, [items]);

  useEffect(() => {
    if (!zoomPhoto) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setZoomPhoto(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [zoomPhoto]);

  return (
    <section id="prestasi" className="ar-how-band on-dark" aria-labelledby="prestasi-heading">
      <svg
        className="ar-hero-orbits"
        viewBox="0 0 1440 560"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <g stroke="#ffffff" strokeWidth="1.2" fill="none" opacity="0.16">
          <circle cx="1280" cy="400" r="165" />
          <circle cx="190" cy="440" r="14" />
          <ellipse cx="190" cy="440" rx="28" ry="7" transform="rotate(-18 190 440)" />
          <path d="M1210 155l4 12 12 4-12 4-4 12-4-12-12-4 12-4z" />
          <path d="M1260 265l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" />
        </g>
      </svg>

      <img
        src="/images/elements/cloud-3d.png"
        alt=""
        aria-hidden="true"
        width={496}
        height={294}
        loading="lazy"
        className="ar-how-bg-cloud"
      />

      <div className="container ar-how-inner">
        <div className="ar-how-head reveal-item">
          <span className="ar-how-kicker num-tabular">
            {summary.range ? `${summary.range} · ` : ''}{items.length} PRESTASI RESMI
          </span>
          <h2 id="prestasi-heading" className="ar-how-title">
            Prestasi Kebanggaan <span className="nowrap">KB Ar-Rahman</span>
          </h2>
        </div>

        {loading ? (
          <div className="skeleton" style={{ height: 280, borderRadius: 24 }} role="status" aria-busy="true" />
        ) : error ? (
          <div className="state-box state-box--error" role="alert">
            <h3>Gagal memuat data prestasi</h3>
            <p>{error}</p>
            <button type="button" className="btn btn-sun btn-sm" onClick={onRetry}>
              Coba Muat Ulang
            </button>
          </div>
        ) : (
          <>
            <div className="ar-how-stage reveal-item reveal-delay-1">
              <div ref={railRef} className="ar-how-rail" role="group" aria-label="Filter kategori prestasi">
                <span
                  className={`ar-rail-glider ${railGlider.ready ? 'is-ready' : ''}`}
                  style={{
                    transform: `translate3d(${railGlider.x}px, ${railGlider.y}px, 0)`,
                    width: railGlider.w,
                    height: railGlider.h,
                  }}
                  aria-hidden="true"
                />
                {categories.map((cat) => {
                  const active = selectedCat === cat;
                  return (
                    <button
                      key={cat}
                      ref={(el) => {
                        railBtnRefs.current[cat] = el;
                      }}
                      type="button"
                      className={`ar-rail-btn ${active ? 'is-active' : ''}`}
                      aria-pressed={active}
                      onClick={() => {
                        setSelectedCat(cat);
                        setPage(0);
                      }}
                    >
                      <span className="ar-rail-tri" aria-hidden="true">&#9656;</span>
                      <span>{cat}</span>
                    </button>
                  );
                })}
              </div>

              <div className="ar-how-card">
                <div key={`${selectedCat}-${safePage}`} className="ar-how-card-body kp-panel-animate">
                  <div className="ar-how-card-meta num-tabular">
                    <span className="ar-star-tag">
                      <span aria-hidden="true">★</span>{' '}
                      {summary.j1}x Juara 1 · {summary.j2}x Juara 2 · {summary.harapan}x Harapan
                    </span>
                    <button
                      type="button"
                      className="ar-photo-link-btn"
                      onClick={() =>
                        setZoomPhoto({
                          src: '/images/guru-himpaudi-arrahman.jpg',
                          title: 'Pendidik KB Ar-Rahman di Gebyar Anak HIMPAUDI',
                          caption: 'Kebersamaan para pendidik KB Ar-Rahman bersama piala penghargaan.',
                        })
                      }
                    >
                      Lihat Foto Piala
                    </button>
                  </div>

                  <h3 className="ar-how-card-heading">
                    {selectedCat === 'Semua'
                      ? 'Seluruh Capaian Resmi'
                      : `Kategori ${selectedCat}`}
                  </h3>

                  {pageItems.length === 0 ? (
                    <p style={{ color: 'var(--ink-500)', fontSize: '0.92rem' }}>
                      Belum ada prestasi pada kategori ini.
                    </p>
                  ) : (
                    <ul className="ar-ach-list">
                      {pageItems.map((item) => {
                        const badge = getRankBadge(item.title);
                        return (
                          <li key={item.id} className="ar-ach-row">
                            <span className={`kp-rank-pill kp-rank-pill--${badge.tone}`}>
                              {badge.label}
                            </span>
                            <div className="ar-ach-row-text">
                              <strong>{item.title}</strong>
                              <span>{item.organizer || 'Kegiatan Lomba PAUD'}</span>
                            </div>
                            {item.year && (
                              <span className="ar-ach-row-year num-tabular">{item.year}</span>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>

                <div className="ar-how-card-ribbon">
                  <button
                    type="button"
                    className="ar-ribbon-btn"
                    onClick={() => setShowAllRoster((prev) => !prev)}
                    aria-expanded={showAllRoster}
                  >
                    <span>
                      {showAllRoster
                        ? 'Tutup Daftar Lengkap'
                        : `Lihat Semua (${filtered.length} Prestasi)`}
                    </span>
                    <span aria-hidden="true">&rarr;</span>
                  </button>

                  {pageCount > 1 && (
                    <div className="ar-ribbon-pager num-tabular">
                      <button
                        type="button"
                        className="ar-ribbon-step"
                        aria-label="Halaman prestasi sebelumnya"
                        onClick={() => setPage((prev) => (prev - 1 + pageCount) % pageCount)}
                      >
                        &lsaquo;
                      </button>
                      <span>
                        {safePage + 1} / {pageCount}
                      </span>
                      <button
                        type="button"
                        className="ar-ribbon-step"
                        aria-label="Halaman prestasi berikutnya"
                        onClick={() => setPage((prev) => (prev + 1) % pageCount)}
                      >
                        &rsaquo;
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <img
                src="/images/elements/char3d-glasses.png"
                alt=""
                aria-hidden="true"
                width={537}
                height={588}
                loading="lazy"
                className="ar-how-mascot"
              />
            </div>

            {showAllRoster && (
              <div className="kp-roster-grid kp-panel-animate">
                {filtered.map((item) => {
                  const badge = getRankBadge(item.title);
                  return (
                    <article key={item.id} className="kp-roster-card">
                      <div className="kp-roster-top">
                        <span className={`kp-rank-pill kp-rank-pill--${badge.tone}`}>
                          {badge.label}
                        </span>
                        {item.year && <span className="kp-roster-year num-tabular">{item.year}</span>}
                      </div>
                      <h3>{item.title}</h3>
                      <p>{item.organizer || 'Kegiatan Lomba PAUD'}</p>
                      <div className="kp-roster-foot">
                        <span>{item.category}</span>
                        <span>
                          {item.level && item.level !== 'Menyusul'
                            ? `Tingkat ${item.level}`
                            : item.recipient || 'KB Ar-Rahman'}
                        </span>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>

      {/* Playful layered organic rolling wave flowing smoothly into Indigo Galeri band */}
      <div className="ar-divider ar-divider--to-indigo" aria-hidden="true">
        <svg viewBox="0 0 1440 84" preserveAspectRatio="none">
          <path
            d="M0 84 L0 36 C240 0 460 72 740 34 C1020 -4 1240 58 1440 24 L1440 84 Z"
            fill="#5654b8"
            opacity="0.45"
          />
          <path
            d="M0 84 L0 48 C260 12 490 80 770 42 C1050 6 1260 64 1440 36 L1440 84 Z"
            fill="#3f3d96"
          />
        </svg>
      </div>

      {zoomPhoto && (
        <div
          className="modal-backdrop no-print"
          role="dialog"
          aria-modal="true"
          aria-labelledby="prestasi-zoom-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setZoomPhoto(null);
          }}
        >
          <div className="lightbox-dialog">
            <div className="lightbox-head">
              <strong id="prestasi-zoom-title">{zoomPhoto.title}</strong>
              <button
                ref={closeRef}
                type="button"
                className="icon-close-btn"
                aria-label="Tutup foto prestasi"
                onClick={() => setZoomPhoto(null)}
              >
                <span aria-hidden="true">✕</span>
              </button>
            </div>
            <div className="lightbox-media">
              <img src={zoomPhoto.src} alt={zoomPhoto.title} width={1440} height={1646} />
            </div>
            {zoomPhoto.caption && (
              <div className="lightbox-foot">
                <p style={{ color: 'var(--ink-700)', fontSize: '0.92rem' }}>{zoomPhoto.caption}</p>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
