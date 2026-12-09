import React, { useEffect, useRef, useState } from 'react';
import { BrandWordmark, WhatsAppIcon } from './BrandIcons';
import { SCHOOL_INFO } from '../data/schoolData';

interface LandingHeaderProps {
  activeSection: string;
}

const NAV_ITEMS = [
  { id: 'beranda', label: 'Beranda', sub: 'Halaman utama', tone: 'sky' },
  { id: 'profil', label: 'Profil', sub: 'Sejarah & jadwal', tone: 'navy' },
  { id: 'visi-misi', label: 'Visi & Misi', sub: 'Arah & tujuan PAUD', tone: 'sun' },
  { id: 'prestasi', label: 'Prestasi', sub: '9 capaian resmi', tone: 'violet' },
  { id: 'dokumentasi', label: 'Galeri', sub: 'Foto kegiatan', tone: 'indigo' },
  { id: 'spmb', label: 'SPMB', sub: 'Daftar online', tone: 'leaf' },
] as const;

function MobileNavIcon({ id }: { id: (typeof NAV_ITEMS)[number]['id'] }) {
  switch (id) {
    case 'beranda':
      return (
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M4 10.5L12 4l8 6.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1v-9.5Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
        </svg>
      );
    case 'profil':
      return (
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M5 19V7.5L12 4l7 3.5V19M3 19h18M9 11h.01M15 11h.01M10 19v-4h4v4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'visi-misi':
      return (
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M12 3l2.6 5.3 5.9.9-4.2 4.1 1 5.8-5.3-2.8-5.3 2.8 1-5.8-4.2-4.1 5.9-.9L12 3Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
        </svg>
      );
    case 'prestasi':
      return (
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M8 4h8v5a4 4 0 0 1-8 0V4ZM8 6H5a2 2 0 0 0 2 4h1M16 6h3a2 2 0 0 1-2 4h-1M12 13v5M8.5 20h7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'dokumentasi':
      return (
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <rect x="3.5" y="5" width="17" height="14" rx="3" stroke="currentColor" strokeWidth="2" />
          <circle cx="9" cy="10" r="1.5" fill="currentColor" />
          <path d="M4.5 17l4.5-4.5 3.5 3 2.5-2.5 4.5 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'spmb':
      return (
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M7 4h10a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z" stroke="currentColor" strokeWidth="2" />
          <path d="M9 9h6M9 13h6M9 17h4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
  }
}

export function LandingHeader({ activeSection }: LandingHeaderProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const toggleBtnRef = useRef<HTMLButtonElement>(null);
  const headerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = headerRef.current;
    if (el && window.Alpine) {
      window.Alpine.initTree(el);
    }
  }, []);

  useEffect(() => {
    if (!drawerOpen) return;
    const focusTimer = window.setTimeout(() => closeBtnRef.current?.focus(), 120);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDrawerOpen(false);
        toggleBtnRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [drawerOpen]);

  const alpineProps = {
    'x-data': '{ scrolled: false }',
    'x-init': 'scrolled = window.scrollY > 20',
    'x-on:scroll.window': 'scrolled = window.scrollY > 20',
    'x-bind:class': "scrolled ? 'is-scrolled' : ''",
  };

  return (
    <>
      <header
        ref={headerRef}
        className="site-header no-print"
        {...alpineProps}
      >
        <div className="container header-bar">
          <a href="#beranda" className="header-logo-link" aria-label="KB Ar-Rahman, kembali ke beranda">
            <BrandWordmark variant="light" scrollText />
          </a>

          <nav className="nav-center" aria-label="Navigasi utama">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                className={`nav-link ${activeSection === item.id ? 'is-active' : ''}`}
                aria-current={activeSection === item.id ? 'true' : undefined}
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="header-actions">
            <a href="#spmb" className="hdr-pill hdr-pill--sky">
              Daftar SPMB
            </a>
          </div>

          <button
            ref={toggleBtnRef}
            type="button"
            className={`menu-toggle ${drawerOpen ? 'is-open' : ''}`}
            aria-label={drawerOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
            aria-expanded={drawerOpen}
            aria-controls="mobile-nav-drawer"
            onClick={() => setDrawerOpen((prev) => !prev)}
          >
            <span className="ar-burger" aria-hidden="true">
              <span className="ar-burger-line ar-burger-line--top" />
              <span className="ar-burger-line ar-burger-line--mid" />
              <span className="ar-burger-line ar-burger-line--bot" />
            </span>
          </button>
        </div>
      </header>

      <div
        id="mobile-nav-drawer"
        className={`mobile-drawer-backdrop no-print ${drawerOpen ? 'is-open' : ''}`}
        role="dialog"
        aria-modal={drawerOpen}
        aria-hidden={!drawerOpen}
        aria-label="Menu navigasi seluler"
        onClick={(e) => {
          if (e.target === e.currentTarget) setDrawerOpen(false);
        }}
      >
        <div className="mobile-drawer">
          <div className="mobile-drawer-sky">
            <img
              src="/images/elements/cloud-3d.png"
              alt=""
              aria-hidden="true"
              width={496}
              height={294}
              className="mobile-drawer-cloud"
            />
            <div className="mobile-drawer-head">
              <div className="mobile-drawer-brand">
                <BrandWordmark compact showText />
                <span className="mobile-drawer-tag num-tabular">NPSN {SCHOOL_INFO.npsn}</span>
              </div>
              <button
                ref={closeBtnRef}
                type="button"
                className="mobile-close-btn"
                aria-label="Tutup menu navigasi"
                tabIndex={drawerOpen ? 0 : -1}
                onClick={() => {
                  setDrawerOpen(false);
                  toggleBtnRef.current?.focus();
                }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path
                    d="M6 6L18 18M18 6L6 18"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
            </div>
            <svg
              className="mobile-drawer-wave"
              viewBox="0 0 360 34"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path
                d="M0 34 L0 16 C32 4 68 6 96 18 C126 4 174 2 208 16 C238 4 282 4 312 16 C332 8 348 8 360 14 L360 34 Z"
                fill="#ffffff"
              />
            </svg>
          </div>

          <div className="mobile-drawer-body">
            <nav className="mobile-drawer-nav" aria-label="Menu seluler">
              {NAV_ITEMS.map((item, idx) => {
                const isActive = activeSection === item.id;
                return (
                  <a
                    key={item.id}
                    href={`#${item.id}`}
                    className={`mobile-nav-pill ${isActive ? 'is-active' : ''}`}
                    style={{ '--nav-i': idx } as React.CSSProperties}
                    tabIndex={drawerOpen ? 0 : -1}
                    aria-current={isActive ? 'true' : undefined}
                    onClick={() => setDrawerOpen(false)}
                  >
                    <span className={`mobile-nav-ico mobile-nav-ico--${item.tone}`}>
                      <MobileNavIcon id={item.id} />
                    </span>
                    <span className="mobile-nav-copy">
                      <strong>{item.label}</strong>
                      <small>{item.sub}</small>
                    </span>
                    <span className="mobile-nav-arrow" aria-hidden="true">
                      &rsaquo;
                    </span>
                  </a>
                );
              })}
            </nav>

            <div className="mobile-drawer-cta">
              <a
                href="#spmb"
                className="btn btn-sun"
                style={{ width: '100%' }}
                tabIndex={drawerOpen ? 0 : -1}
                onClick={() => setDrawerOpen(false)}
              >
                Daftar SPMB Online
              </a>
              <div className="mobile-drawer-sub-actions">
                <a
                  href="#cek-status-spmb"
                  className="mobile-sub-chip"
                  tabIndex={drawerOpen ? 0 : -1}
                  onClick={() => setDrawerOpen(false)}
                >
                  Cek Status
                </a>
                <a
                  href={SCHOOL_INFO.kontakWaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mobile-sub-chip mobile-sub-chip--wa"
                  tabIndex={drawerOpen ? 0 : -1}
                >
                  <WhatsAppIcon size={15} />
                  <span>Chat Admin</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
