import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { SCHOOL_INFO } from '../data/schoolData';

type ProfileTab = 'sejarah' | 'visi' | 'profil';
const TAB_ITEMS: Array<{ id: ProfileTab; label: string }> = [
  { id: 'sejarah', label: 'Sejarah Singkat' },
  { id: 'visi', label: 'Visi & Tujuan' },
  { id: 'profil', label: 'Profil & Jadwal' },
];

const WING_FACTS = [
  {
    key: 'yayasan',
    title: 'YAYASAN SEJAK 2008',
    desc: `${SCHOOL_INFO.yayasan} · No. ${SCHOOL_INFO.noPendirianYayasan}`,
    icon: '/images/elements/sun-3d.png',
    iw: 385,
    ih: 381,
  },
  {
    key: 'legalitas',
    title: 'LEGALITAS RESMI 2021',
    desc: `SK ${SCHOOL_INFO.skPendirian} · Ditetapkan ${SCHOOL_INFO.tanggalPenetapan}`,
    icon: '/images/elements/cloud-sun-3d.png',
    iw: 603,
    ih: 418,
  },
  {
    key: 'jadwal',
    title: 'JADWAL BELAJAR',
    desc: `${SCHOOL_INFO.jadwalHari}, pukul ${SCHOOL_INFO.jadwalJam} · NPSN ${SCHOOL_INFO.npsn}`,
    icon: '/images/elements/bee-3d.png',
    iw: 420,
    ih: 274,
  },
];

export function ProfilSection() {
  const [activeTab, setActiveTab] = useState<ProfileTab>('sejarah');
  const [glider, setGlider] = useState<{ x: number; y: number; w: number; h: number; ready: boolean }>({
    x: 0,
    y: 0,
    w: 0,
    h: 0,
    ready: false,
  });
  const barRef = useRef<HTMLDivElement>(null);
  const btnRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const syncGlider = useCallback(() => {
    const activeBtn = btnRefs.current[activeTab];
    if (!activeBtn) return;
    setGlider({
      x: activeBtn.offsetLeft,
      y: activeBtn.offsetTop,
      w: activeBtn.offsetWidth,
      h: activeBtn.offsetHeight,
      ready: true,
    });
  }, [activeTab]);

  useLayoutEffect(() => {
    syncGlider();
  }, [syncGlider]);

  useEffect(() => {
    const bar = barRef.current;
    if (!bar) return;
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(syncGlider) : null;
    ro?.observe(bar);
    window.addEventListener('resize', syncGlider, { passive: true });
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', syncGlider);
    };
  }, [syncGlider]);

  useEffect(() => {
    const onTabEvent = (e: Event) => {
      const detail = (e as CustomEvent<ProfileTab>).detail;
      if (detail === 'sejarah' || detail === 'visi' || detail === 'profil') {
        setActiveTab(detail);
      }
    };
    window.addEventListener('kb-open-tab', onTabEvent);
    return () => window.removeEventListener('kb-open-tab', onTabEvent);
  }, []);

  const currentIdx = TAB_ITEMS.findIndex((t) => t.id === activeTab);

  function stepTab(delta: number) {
    const nextIdx = (currentIdx + delta + TAB_ITEMS.length) % TAB_ITEMS.length;
    setActiveTab(TAB_ITEMS[nextIdx].id);
  }

  return (
    <section id="profil" className="ar-overlap-section" aria-labelledby="profil-heading">
      <div className="container">
        {/* Signature overlapping white rounded card + attached deep-navy wing panel */}
        <div className="ar-overlap-composite reveal-item">
          <div className="ar-overlap-main">
            <img
              src="/images/elements/cloud-3d.png"
              alt=""
              aria-hidden="true"
              width={496}
              height={294}
              loading="lazy"
              className="ar-card-bg-cloud"
            />

            <div className="ar-overlap-head">
              <div
                ref={barRef}
                className="kp-tab-bar"
                role="tablist"
                aria-label="Pilih informasi resmi sekolah"
              >
                <span
                  className={`kp-tab-glider ${glider.ready ? 'is-ready' : ''}`}
                  style={{
                    transform: `translate3d(${glider.x}px, ${glider.y}px, 0)`,
                    width: glider.w,
                    height: glider.h,
                  }}
                  aria-hidden="true"
                />
                {TAB_ITEMS.map((tab) => (
                  <button
                    key={tab.id}
                    ref={(el) => {
                      btnRefs.current[tab.id] = el;
                    }}
                    type="button"
                    role="tab"
                    id={`tab-${tab.id}`}
                    aria-selected={activeTab === tab.id}
                    aria-controls={`panel-${tab.id}`}
                    className={`kp-tab-btn ${activeTab === tab.id ? 'is-active' : ''}`}
                    onClick={() => setActiveTab(tab.id)}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {activeTab === 'sejarah' && (
              <div
                key="sejarah"
                id="panel-sejarah"
                role="tabpanel"
                aria-labelledby="tab-sejarah"
                className="ar-slide-grid kp-panel-animate"
              >
                <div className="ar-slide-media">
                  <div className="ar-school-photo-frame">
                    <img
                      src="/images/gedung-kb-arrahman.jpg"
                      alt="Foto tampak depan gedung KB Ar-Rahman di Perum Citalang Indah, Purwakarta"
                      width={2048}
                      height={920}
                      loading="lazy"
                    />
                  </div>
                  <p className="ar-media-cap">
                    {SCHOOL_INFO.alamatPapan}, Kec. {SCHOOL_INFO.kecamatan}, Kab.{' '}
                    {SCHOOL_INFO.kabupaten}.
                  </p>
                </div>

                <div className="ar-slide-copy">
                  <span className="ar-star-tag num-tabular">
                    <span aria-hidden="true">★</span> NPSN {SCHOOL_INFO.npsn}
                  </span>
                  <h2 id="profil-heading" className="ar-card-title">
                    Mengenal Lebih Dekat <span className="kp-accent-blue nowrap">{SCHOOL_INFO.nama}</span>
                  </h2>
                  <p>
                    KB Arrahman merupakan satuan pendidikan anak usia dini jenjang Kelompok Bermain
                    yang berada di bawah naungan <strong>{SCHOOL_INFO.yayasan}</strong>. Yayasan
                    tersebut didirikan pada tanggal {SCHOOL_INFO.tanggalYayasan} dengan nomor
                    pendirian <strong className="num-tabular">{SCHOOL_INFO.noPendirianYayasan}</strong>.
                  </p>
                  <p>
                    Memiliki SK Pendirian Nomor{' '}
                    <strong className="num-tabular">{SCHOOL_INFO.skPendirian}</strong> dan Izin
                    Operasional Nomor{' '}
                    <strong className="num-tabular">{SCHOOL_INFO.izinOperasional}</strong> yang
                    keduanya ditetapkan pada tanggal {SCHOOL_INFO.tanggalPenetapan}. Legalitas
                    tersebut menjadi dasar bagi KB Arrahman dalam menyelenggarakan program
                    pendidikan secara resmi sesuai ketentuan yang berlaku.
                  </p>
                  <div className="ar-slide-actions">
                    <button
                      type="button"
                      className="btn btn-sun btn-sm"
                      onClick={() => setActiveTab('profil')}
                    >
                      Lihat Profil Lengkap
                    </button>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'visi' && (
              <div
                key="visi"
                id="panel-visi"
                role="tabpanel"
                aria-labelledby="tab-visi"
                className="ar-slide-grid ar-slide-grid--char kp-panel-animate"
              >
                <div className="ar-slide-char-wrap">
                  <img
                    src="/images/elements/char3d-teacher.png"
                    alt="Ilustrasi 3D pendidik membawa buku dan tongkat penunjuk"
                    width={474}
                    height={570}
                    loading="lazy"
                    className="ar-slide-char"
                  />
                </div>

                <div className="ar-slide-copy">
                  <span className="ar-star-tag">
                    <span aria-hidden="true">★</span> VISI SEKOLAH
                  </span>
                  <h2 id="profil-heading" className="ar-card-title">
                    Arah Pendidikan <span className="kp-accent-blue nowrap">{SCHOOL_INFO.nama}</span>
                  </h2>
                  <blockquote className="ar-visi-quote">
                    &ldquo;{SCHOOL_INFO.visi}&rdquo;
                  </blockquote>
                  <ul className="ar-mini-goals">
                    {SCHOOL_INFO.tujuan.map((t) => (
                      <li key={t.nomor}>
                        <span className="ar-mini-num num-tabular">{t.nomor}</span>
                        <span>
                          <strong>{t.judul}:</strong> {t.deskripsi}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {activeTab === 'profil' && (
              <div
                key="profil"
                id="panel-profil"
                role="tabpanel"
                aria-labelledby="tab-profil"
                className="kp-panel-animate"
              >
                <span className="ar-star-tag num-tabular" style={{ marginBottom: 6 }}>
                  <span aria-hidden="true">★</span> DATA POKOK SEKOLAH
                </span>
                <h2 id="profil-heading" className="ar-card-title" style={{ marginBottom: 14 }}>
                  Profil &amp; Jadwal <span className="kp-accent-blue nowrap">{SCHOOL_INFO.nama}</span>
                </h2>
                <dl className="kp-profil-dl num-tabular">
                  {SCHOOL_INFO.profilRows.map((row) => (
                    <div key={row.label} className="kp-profil-row">
                      <dt>{row.label}</dt>
                      <dd>{row.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}

            <div className="ar-card-pager">
              <button
                type="button"
                className="ar-pager-tri"
                aria-label="Tab informasi sebelumnya"
                onClick={() => stepTab(-1)}
              >
                &#9664;
              </button>
              <div className="ar-pager-dots-light" aria-hidden="true">
                {TAB_ITEMS.map((tab) => (
                  <span key={tab.id} className={activeTab === tab.id ? 'is-active' : ''} />
                ))}
              </div>
              <button
                type="button"
                className="ar-pager-tri"
                aria-label="Tab informasi berikutnya"
                onClick={() => stepTab(1)}
              >
                &#9654;
              </button>
            </div>
          </div>

          {/* Attached deep cobalt-navy right wing panel matching Things sky-blue + navy contrast */}
          <aside className="ar-overlap-wing on-dark" aria-label="Ringkasan legalitas dan jadwal">
            <ul className="ar-wing-list">
              {WING_FACTS.map((item) => (
                <li key={item.key} className="ar-wing-item">
                  <span className="ar-wing-badge" aria-hidden="true">
                    <img
                      src={item.icon}
                      alt=""
                      width={item.iw}
                      height={item.ih}
                      loading="lazy"
                    />
                  </span>
                  <div className="ar-wing-text">
                    <h3>{item.title}</h3>
                    <p className="num-tabular">{item.desc}</p>
                  </div>
                </li>
              ))}
            </ul>

            <button
              type="button"
              className="ar-wing-btn"
              onClick={() => setActiveTab('profil')}
            >
              <span className="ar-wing-plus" aria-hidden="true">+</span>
              <span>Profil Lengkap</span>
            </button>
          </aside>
        </div>
      </div>
    </section>
  );
}
