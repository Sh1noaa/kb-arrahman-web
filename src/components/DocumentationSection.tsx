import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { DOC_CATEGORIES, formatTanggalID } from '../data/schoolData';
import type { DocumentationItem } from '../types';

interface DocumentationSectionProps {
  items: DocumentationItem[];
  loading: boolean;
  error: string;
  onRetry: () => void;
}

const ALL_FILTERS = ['Semua', ...DOC_CATEGORIES];
const INITIAL_LIMIT = 6;

function getAdaptiveGridClass(count: number): string {
  if (count === 1) return 'ar-doc-grid ar-doc-grid--1';
  if (count === 2) return 'ar-doc-grid ar-doc-grid--2';
  if (count === 3) return 'ar-doc-grid ar-doc-grid--3';
  if (count === 4) return 'ar-doc-grid ar-doc-grid--4';
  return 'ar-doc-grid ar-doc-grid--many';
}

export function DocumentationSection({
  items,
  loading,
  error,
  onRetry,
}: DocumentationSectionProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('Semua');
  const [showAll, setShowAll] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  const filterWrapRef = useRef<HTMLDivElement>(null);
  const chipRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [chipGlider, setChipGlider] = useState({ x: 0, y: 0, w: 0, h: 0, ready: false });

  const syncChipGlider = useCallback(() => {
    const btn = chipRefs.current[selectedCategory];
    if (!btn) return;
    setChipGlider({
      x: btn.offsetLeft,
      y: btn.offsetTop,
      w: btn.offsetWidth,
      h: btn.offsetHeight,
      ready: true,
    });
  }, [selectedCategory]);

  useLayoutEffect(() => {
    syncChipGlider();
  }, [syncChipGlider]);

  useEffect(() => {
    const wrap = filterWrapRef.current;
    if (!wrap) return;
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(syncChipGlider) : null;
    ro?.observe(wrap);
    window.addEventListener('resize', syncChipGlider, { passive: true });
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', syncChipGlider);
    };
  }, [syncChipGlider]);

  const filtered =
    selectedCategory === 'Semua'
      ? items
      : items.filter((item) => item.category === selectedCategory);

  const displayed = showAll ? filtered : filtered.slice(0, INITIAL_LIMIT);
  const hasMore = filtered.length > INITIAL_LIMIT;

  useEffect(() => {
    if (lightboxIndex === null) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxIndex(null);
      } else if (e.key === 'ArrowRight' && filtered.length > 1) {
        setLightboxIndex((prev) => (prev === null ? null : (prev + 1) % filtered.length));
      } else if (e.key === 'ArrowLeft' && filtered.length > 1) {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev - 1 + filtered.length) % filtered.length
        );
      }
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [lightboxIndex, filtered.length]);

  const activePhoto = lightboxIndex !== null ? filtered[lightboxIndex] : null;

  return (
    <section id="dokumentasi" className="ar-gallery-band on-dark" aria-labelledby="dok-heading">
      <img
        src="/images/elements/cloud-3d.png"
        alt=""
        aria-hidden="true"
        width={496}
        height={294}
        loading="lazy"
        className="ar-gallery-cloud ar-gallery-cloud--l"
      />
      <img
        src="/images/elements/bee-3d.png"
        alt=""
        aria-hidden="true"
        width={420}
        height={274}
        loading="lazy"
        className="ar-gallery-bee"
      />

      <div className="container ar-gallery-inner">
        <div className="ar-gallery-head reveal-item">
          <div>
            <span className="ar-how-kicker">GALERI DOKUMENTASI</span>
            <h2 id="dok-heading" className="ar-how-title">
              Momen Ceria &amp; Lingkungan Sekolah
            </h2>
            <p className="ar-gallery-sub">
              Tata letak galeri menyesuaikan otomatis setiap kali ada foto baru dari panel sekolah.
            </p>
          </div>
          {!loading && !error && (
            <span className="ar-gallery-count num-tabular" role="status">
              {displayed.length} dari {filtered.length} foto
            </span>
          )}
        </div>

        <div
          ref={filterWrapRef}
          className="ar-gallery-filters reveal-item"
          role="group"
          aria-label="Filter kategori dokumentasi"
        >
          <span
            className={`ar-chip-glider ${chipGlider.ready ? 'is-ready' : ''}`}
            style={{
              transform: `translate3d(${chipGlider.x}px, ${chipGlider.y}px, 0)`,
              width: chipGlider.w,
              height: chipGlider.h,
            }}
            aria-hidden="true"
          />
          {ALL_FILTERS.map((cat) => (
            <button
              key={cat}
              ref={(el) => {
                chipRefs.current[cat] = el;
              }}
              type="button"
              className={`kp-cosmic-chip ${selectedCategory === cat ? 'is-active' : ''}`}
              aria-pressed={selectedCategory === cat}
              onClick={() => {
                setSelectedCategory(cat);
                setShowAll(false);
                setLightboxIndex(null);
              }}
            >
              {cat}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="ar-doc-grid ar-doc-grid--2" role="status" aria-busy="true">
            <div className="skeleton" style={{ height: 320 }} />
            <div className="skeleton" style={{ height: 320 }} />
          </div>
        ) : error ? (
          <div className="state-box state-box--error" role="alert">
            <h3>Gagal memuat dokumentasi</h3>
            <p>{error}</p>
            <button type="button" className="btn btn-sun btn-sm" onClick={onRetry}>
              Coba Muat Ulang
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="state-box kp-panel-animate" role="status">
            <h3>
              {selectedCategory === 'Semua'
                ? 'Belum ada dokumentasi yang ditampilkan'
                : `Belum ada foto pada kategori "${selectedCategory}"`}
            </h3>
            <p>
              {selectedCategory === 'Semua'
                ? 'Foto kegiatan dan fasilitas sekolah akan muncul di sini.'
                : 'Pilih kategori lain atau lihat seluruh dokumentasi yang tersedia.'}
            </p>
            {selectedCategory !== 'Semua' && (
              <button
                type="button"
                className="btn btn-sun btn-sm"
                onClick={() => setSelectedCategory('Semua')}
              >
                Tampilkan Semua Kategori
              </button>
            )}
          </div>
        ) : (
          <>
            <div
              key={selectedCategory}
              className={`${getAdaptiveGridClass(displayed.length)} kp-panel-animate`}
            >
              {displayed.map((doc, idx) => (
                <button
                  key={doc.id}
                  type="button"
                  className="ar-doc-card"
                  onClick={() => setLightboxIndex(idx)}
                  aria-label={`Perbesar foto ${doc.title}`}
                >
                  <div className="ar-doc-media">
                    <img
                      src={doc.image_url}
                      alt={doc.title}
                      width={1024}
                      height={680}
                      loading="lazy"
                    />
                    <span className="ar-doc-sheen" aria-hidden="true" />
                    <span className="ar-doc-view-tag" aria-hidden="true">
                      Buka Foto &rarr;
                    </span>
                  </div>
                  <div className="ar-doc-body">
                    <div className="ar-doc-meta">
                      <span className="doc-cat-tag">{doc.category}</span>
                      {doc.activity_date && (
                        <span className="doc-date num-tabular">
                          {formatTanggalID(doc.activity_date)}
                        </span>
                      )}
                    </div>
                    <h3>{doc.title}</h3>
                    {doc.description && <p>{doc.description}</p>}
                  </div>
                </button>
              ))}
            </div>

            {hasMore && (
              <div className="ar-gallery-more">
                <button
                  type="button"
                  className="btn btn-sun btn-sm"
                  onClick={() => setShowAll((prev) => !prev)}
                >
                  {showAll
                    ? 'Tampilkan Lebih Ringkas'
                    : `Lihat Semua (${filtered.length} Foto)`}
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Playful fluffy cloud bank rising softly into snow-sky SPMB band */}
      <div className="ar-divider ar-divider--to-spmb" aria-hidden="true">
        <svg viewBox="0 0 1440 106" preserveAspectRatio="none">
          <path
            d="M-10 106 L-10 64 C38 30 98 34 140 62 C182 22 256 18 310 52 C358 24 430 28 474 60 C526 20 612 18 666 54 C720 26 798 28 848 60 C902 20 990 16 1048 52 C1102 24 1182 28 1232 60 C1282 28 1364 26 1416 54 L1450 66 L1450 106 Z"
            fill="#d5e9fb"
            opacity="0.34"
          />
          <path
            d="M-10 106 L-10 76 C44 46 108 50 154 76 C198 38 274 34 330 66 C382 38 456 42 504 72 C558 36 644 34 700 68 C754 40 834 42 886 72 C942 36 1030 32 1088 66 C1142 38 1224 42 1276 72 C1326 42 1396 42 1450 64 L1450 106 Z"
            fill="#f2f8ff"
          />
        </svg>
      </div>

      {activePhoto && lightboxIndex !== null && (
        <div
          className="modal-backdrop no-print"
          role="dialog"
          aria-modal="true"
          aria-labelledby="lightbox-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setLightboxIndex(null);
          }}
        >
          <div className="lightbox-dialog">
            <div className="lightbox-head">
              <div>
                <span className="doc-cat-tag">{activePhoto.category}</span>{' '}
                <span className="doc-date num-tabular">
                  ({lightboxIndex + 1} / {filtered.length})
                </span>
              </div>
              <button
                ref={closeRef}
                type="button"
                className="icon-close-btn"
                aria-label="Tutup pratinjau foto"
                onClick={() => setLightboxIndex(null)}
              >
                <span aria-hidden="true">✕</span>
              </button>
            </div>
            <div className="lightbox-media">
              {filtered.length > 1 && (
                <button
                  type="button"
                  className="lightbox-nav-btn lightbox-nav-btn--prev"
                  aria-label="Foto sebelumnya"
                  onClick={() =>
                    setLightboxIndex((lightboxIndex - 1 + filtered.length) % filtered.length)
                  }
                >
                  <span aria-hidden="true">‹</span>
                </button>
              )}
              <img
                src={activePhoto.image_url}
                alt={activePhoto.title}
                width={1024}
                height={680}
              />
              {filtered.length > 1 && (
                <button
                  type="button"
                  className="lightbox-nav-btn lightbox-nav-btn--next"
                  aria-label="Foto berikutnya"
                  onClick={() => setLightboxIndex((lightboxIndex + 1) % filtered.length)}
                >
                  <span aria-hidden="true">›</span>
                </button>
              )}
            </div>
            <div className="lightbox-foot">
              <h3 id="lightbox-title">{activePhoto.title}</h3>
              {activePhoto.activity_date && (
                <p className="doc-date">{formatTanggalID(activePhoto.activity_date)}</p>
              )}
              {activePhoto.description && (
                <p style={{ color: 'var(--ink-700)', fontSize: '0.94rem' }}>
                  {activePhoto.description}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
