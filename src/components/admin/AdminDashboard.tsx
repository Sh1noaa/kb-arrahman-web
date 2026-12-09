import React, { useCallback, useEffect, useState } from 'react';
import { fetchAdminSummary, logoutAdmin } from '../../api';
import { formatDateTimeID, SCHOOL_INFO } from '../../data/schoolData';
import { BrandWordmark } from '../BrandIcons';
import { AdminAccountTab } from './AdminAccountTab';
import { AdminDocsTab } from './AdminDocsTab';
import { BellIcon, ExternalIcon, EyeIcon, LogoutIcon, RefreshIcon } from './AdminOptions';
import { AdminPrestasiTab } from './AdminPrestasiTab';
import { AdminSpmbTab } from './AdminSpmbTab';
import type { AdminSummary, AdminUser, SpmbStatus } from '../../types';

type AdminTab = 'overview' | 'spmb' | 'docs' | 'prestasi' | 'account';

interface AdminDashboardProps {
  admin: AdminUser;
  onAdminUpdated: (admin: AdminUser) => void;
  onLoggedOut: () => void;
  onBackPublic: () => void;
  onPublicDataChanged: () => void;
}

function statusClass(status: SpmbStatus): string {
  if (status === 'Diverifikasi') return 'status-chip status-diverifikasi';
  if (status === 'Diterima') return 'status-chip status-diterima';
  if (status === 'Ditolak') return 'status-chip status-ditolak';
  return 'status-chip status-menunggu';
}

const TAB_META: Record<AdminTab, { title: string; subtitle: string }> = {
  overview: {
    title: 'Ringkasan Panel Admin',
    subtitle: 'Pantau pendaftaran masuk, galeri dokumentasi, dan capaian sekolah.',
  },
  spmb: {
    title: 'Data Pendaftaran SPMB',
    subtitle: 'Tinjau biodata, periksa berkas KK & KTP, ubah status, dan ekspor Excel / CSV.',
  },
  docs: {
    title: 'Manajemen Dokumentasi',
    subtitle: 'Tambahkan foto kegiatan sekolah yang tampil otomatis di galeri publik.',
  },
  prestasi: {
    title: 'Manajemen Prestasi',
    subtitle: 'Kelola daftar penghargaan resmi siswa dan pendidik KB Ar-Rahman.',
  },
  account: {
    title: 'Akun & Notifikasi WA',
    subtitle: 'Atur notifikasi WhatsApp otomatis SPMB ke Ibu Susmiah serta keamanan akun.',
  },
};

function SidebarIcon({ tab }: { tab: AdminTab }) {
  switch (tab) {
    case 'overview':
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <rect x="3.5" y="3.5" width="7" height="7" rx="2" stroke="currentColor" strokeWidth="2" />
          <rect x="13.5" y="3.5" width="7" height="7" rx="2" stroke="currentColor" strokeWidth="2" />
          <rect x="3.5" y="13.5" width="7" height="7" rx="2" stroke="currentColor" strokeWidth="2" />
          <rect x="13.5" y="13.5" width="7" height="7" rx="2" stroke="currentColor" strokeWidth="2" />
        </svg>
      );
    case 'spmb':
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M7 4h10a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z" stroke="currentColor" strokeWidth="2" />
          <path d="M9 9h6M9 13h6M9 17h4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'docs':
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <rect x="3.5" y="5" width="17" height="14" rx="3" stroke="currentColor" strokeWidth="2" />
          <circle cx="9" cy="10" r="1.5" fill="currentColor" />
          <path d="M4.5 17l4.5-4.5 3.5 3 2.5-2.5 4.5 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'prestasi':
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M8 4h8v5a4 4 0 0 1-8 0V4ZM8 6H5a2 2 0 0 0 2 4h1M16 6h3a2 2 0 0 1-2 4h-1M12 13v5M8.5 20h7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'account':
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="8.5" r="3.5" stroke="currentColor" strokeWidth="2" />
          <path d="M5 19.5a7 7 0 0 1 14 0" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
  }
}

export function AdminDashboard({
  admin,
  onAdminUpdated,
  onLoggedOut,
  onBackPublic,
  onPublicDataChanged,
}: AdminDashboardProps) {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [summary, setSummary] = useState<AdminSummary | null>(null);
  const [sumLoading, setSumLoading] = useState(true);
  const [sumError, setSumError] = useState('');
  const [openSpmbId, setOpenSpmbId] = useState<number | null>(null);
  const [spmbInitialStatus, setSpmbInitialStatus] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);
  const [toast, setToast] = useState<{ msg: string; type: 'ok' | 'err' } | null>(null);

  const notify = useCallback((msg: string, type: 'ok' | 'err' = 'ok') => {
    setToast({ msg, type });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  const loadSummary = useCallback(async (silent = false) => {
    if (!silent) {
      setSumLoading(true);
      setSumError('');
    }
    try {
      const data = await fetchAdminSummary();
      setSummary(data);
      if (silent) setSumError('');
    } catch (err) {
      if (!silent) {
        setSumError(err instanceof Error ? err.message : 'Gagal memuat ringkasan.');
      }
    } finally {
      if (!silent) setSumLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSummary(false);
    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void loadSummary(true);
      }
    }, 30000);
    const onFocus = () => {
      void loadSummary(true);
    };
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        void loadSummary(true);
      }
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [loadSummary]);

  function handleManualRefresh() {
    void loadSummary(false);
    setRefreshTick((n) => n + 1);
  }

  function handleOpenPendingSpmb() {
    setSpmbInitialStatus('Menunggu');
    setTab('spmb');
    setSidebarOpen(false);
  }

  useEffect(() => {
    if (!sidebarOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSidebarOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [sidebarOpen]);

  async function handleLogout() {
    await logoutAdmin();
    onLoggedOut();
  }

  function handleSelectTab(next: AdminTab) {
    setTab(next);
    setSidebarOpen(false);
  }

  const handleDataChanged = useCallback(() => {
    void loadSummary();
    onPublicDataChanged();
  }, [loadSummary, onPublicDataChanged]);

  const initials = (admin.display_name || admin.username || 'A')
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  return (
    <div className="admin-shell">
      <div
        className={`admin-sidebar-backdrop ${sidebarOpen ? 'is-open' : ''}`}
        aria-hidden="true"
        onClick={() => setSidebarOpen(false)}
      />

      <aside
        className={`admin-sidebar on-dark ${sidebarOpen ? 'is-open-mobile' : ''}`}
        aria-label="Navigasi Panel Admin"
      >
        <div className="admin-sidebar-brand">
          <div className="admin-brand-pill">
            <span className="admin-brand-logo-wrap">
              <BrandWordmark compact />
            </span>
            <div className="admin-brand-copy">
              <strong>{SCHOOL_INFO.nama}</strong>
              <span className="num-tabular">Panel Pengelola</span>
            </div>
          </div>
          {sidebarOpen && (
            <button
              type="button"
              className="admin-sidebar-close"
              aria-label="Tutup menu admin"
              onClick={() => setSidebarOpen(false)}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M6 6L18 18M18 6L6 18"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          )}
        </div>

        <span className="admin-nav-section-label">Menu Utama</span>
        <nav className="admin-nav-list">
          <button
            type="button"
            className={`admin-nav-item ${tab === 'overview' ? 'is-active' : ''}`}
            onClick={() => handleSelectTab('overview')}
          >
            <span className="admin-nav-left">
              <SidebarIcon tab="overview" />
              <span>Ringkasan</span>
            </span>
          </button>
          <button
            type="button"
            className={`admin-nav-item ${tab === 'spmb' ? 'is-active' : ''}`}
            onClick={() => handleSelectTab('spmb')}
          >
            <span className="admin-nav-left">
              <SidebarIcon tab="spmb" />
              <span>Request SPMB</span>
            </span>
            {summary && (
              <span
                className={`admin-nav-count num-tabular ${summary.counts.menunggu > 0 ? 'has-pending' : ''}`}
                title={
                  summary.counts.menunggu > 0
                    ? `${summary.counts.menunggu} pendaftaran menunggu verifikasi`
                    : `${summary.counts.totalSpmb} total pendaftaran`
                }
              >
                {summary.counts.menunggu > 0
                  ? `${summary.counts.menunggu} baru`
                  : summary.counts.totalSpmb}
              </span>
            )}
          </button>
          <button
            type="button"
            className={`admin-nav-item ${tab === 'docs' ? 'is-active' : ''}`}
            onClick={() => handleSelectTab('docs')}
          >
            <span className="admin-nav-left">
              <SidebarIcon tab="docs" />
              <span>Dokumentasi</span>
            </span>
            {summary && (
              <span className="admin-nav-count num-tabular">{summary.counts.totalDocs}</span>
            )}
          </button>
          <button
            type="button"
            className={`admin-nav-item ${tab === 'prestasi' ? 'is-active' : ''}`}
            onClick={() => handleSelectTab('prestasi')}
          >
            <span className="admin-nav-left">
              <SidebarIcon tab="prestasi" />
              <span>Prestasi</span>
            </span>
            {summary && (
              <span className="admin-nav-count num-tabular">{summary.counts.totalAch}</span>
            )}
          </button>
          <button
            type="button"
            className={`admin-nav-item ${tab === 'account' ? 'is-active' : ''}`}
            onClick={() => handleSelectTab('account')}
          >
            <span className="admin-nav-left">
              <SidebarIcon tab="account" />
              <span>Notifikasi WA &amp; Akun</span>
            </span>
          </button>
        </nav>

        <div className="admin-sidebar-foot">
          <div className="admin-user-tile">
            <span className="admin-user-avatar" aria-hidden="true">
              {initials}
            </span>
            <div className="admin-user-meta">
              <strong>{admin.display_name}</strong>
              <span>@{admin.username}</span>
            </div>
          </div>
          <div className="admin-foot-actions">
            <button type="button" className="btn admin-btn-sun btn-sm" onClick={onBackPublic}>
              <ExternalIcon />
              <span>Website</span>
            </button>
            <button
              type="button"
              className="btn admin-btn-ghost-dark btn-sm"
              onClick={() => void handleLogout()}
            >
              <LogoutIcon />
              <span>Keluar</span>
            </button>
          </div>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <div className="admin-topbar-left">
            <button
              type="button"
              className={`admin-mobile-btn ${sidebarOpen ? 'is-open' : ''}`}
              aria-label={sidebarOpen ? 'Tutup menu sidebar admin' : 'Buka menu sidebar admin'}
              aria-expanded={sidebarOpen}
              onClick={() => setSidebarOpen((prev) => !prev)}
            >
              <span className="ar-burger" aria-hidden="true">
                <span className="ar-burger-line ar-burger-line--top" />
                <span className="ar-burger-line ar-burger-line--mid" />
                <span className="ar-burger-line ar-burger-line--bot" />
              </span>
            </button>
            <div className="admin-topbar-titles">
              <h1>{TAB_META[tab].title}</h1>
              <p>{TAB_META[tab].subtitle}</p>
            </div>
          </div>
          <div className="admin-topbar-actions">
            {summary && summary.counts.menunggu > 0 && (
              <button
                type="button"
                className="admin-pending-pill num-tabular"
                onClick={handleOpenPendingSpmb}
              >
                <BellIcon />
                <span>{summary.counts.menunggu} SPMB Baru</span>
              </button>
            )}
            <span className="admin-npsn-chip num-tabular">NPSN {SCHOOL_INFO.npsn}</span>
            <button
              type="button"
              className="btn admin-btn-soft btn-sm admin-topbar-refresh"
              onClick={handleManualRefresh}
            >
              <RefreshIcon />
              <span>Segarkan</span>
            </button>
            <button type="button" className="btn admin-btn-navy btn-sm" onClick={onBackPublic}>
              <ExternalIcon />
              <span>Ke Website</span>
            </button>
          </div>
        </header>

        <main className="admin-content">
          {tab === 'overview' && (
            <>
              <div className="admin-welcome-banner">
                <div>
                  <span className="admin-welcome-kicker">
                    {SCHOOL_INFO.yayasan} · {SCHOOL_INFO.kabupaten}
                  </span>
                  <h2>Halo, {admin.display_name}</h2>
                  <p>
                    Kelola pendaftaran SPMB masuk, tambahkan foto dokumentasi, dan perbarui data
                    prestasi secara langsung dari satu ruang kerja.
                  </p>
                </div>
                <div className="admin-welcome-btns">
                  <button
                    type="button"
                    className="btn admin-btn-sun btn-sm"
                    onClick={() => setTab('spmb')}
                  >
                    <EyeIcon />
                    <span>Tinjau SPMB</span>
                  </button>
                  <button
                    type="button"
                    className="btn admin-btn-soft btn-sm"
                    onClick={() => setTab('docs')}
                  >
                    <span>Kelola Galeri</span>
                  </button>
                </div>
              </div>

              {sumLoading ? (
                <div className="stat-grid" role="status" aria-busy="true">
                  <div className="skeleton" style={{ height: 126 }} />
                  <div className="skeleton" style={{ height: 126 }} />
                  <div className="skeleton" style={{ height: 126 }} />
                  <div className="skeleton" style={{ height: 126 }} />
                </div>
              ) : sumError ? (
                <div className="state-box state-box--error" role="alert">
                  <h3>Gagal memuat ringkasan</h3>
                  <p>{sumError}</p>
                  <button
                    type="button"
                    className="btn admin-btn-navy btn-sm"
                    onClick={() => void loadSummary()}
                  >
                    Muat Ulang
                  </button>
                </div>
              ) : summary ? (
                <>
                  <div className="stat-grid">
                    <div className="stat-card stat-card--sky">
                      <div className="stat-card-top">
                        <span>Total Request SPMB</span>
                        <span className="stat-icon stat-icon--sky" aria-hidden="true">
                          <SidebarIcon tab="spmb" />
                        </span>
                      </div>
                      <strong className="num-tabular">{summary.counts.totalSpmb}</strong>
                      <small className="num-tabular">
                        {summary.counts.diverifikasi} sudah diverifikasi
                      </small>
                    </div>

                    <div className="stat-card stat-card--sun">
                      <div className="stat-card-top">
                        <span>Menunggu Verifikasi</span>
                        <span className="stat-icon stat-icon--sun" aria-hidden="true">
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                            <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="2" />
                            <path d="M12 7.5V12l3 2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        </span>
                      </div>
                      <strong className="num-tabular">{summary.counts.menunggu}</strong>
                      <small>Perlu ditinjau Admin</small>
                    </div>

                    <div className="stat-card stat-card--leaf">
                      <div className="stat-card-top">
                        <span>Diterima</span>
                        <span className="stat-icon stat-icon--leaf" aria-hidden="true">
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                            <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="2" />
                            <path d="M8.5 12.2l2.3 2.3 4.8-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        </span>
                      </div>
                      <strong className="num-tabular">{summary.counts.diterima}</strong>
                      <small className="num-tabular">{summary.counts.ditolak} ditolak</small>
                    </div>

                    <div className="stat-card stat-card--violet">
                      <div className="stat-card-top">
                        <span>Galeri &amp; Prestasi</span>
                        <span className="stat-icon stat-icon--violet" aria-hidden="true">
                          <SidebarIcon tab="prestasi" />
                        </span>
                      </div>
                      <strong className="num-tabular">
                        {summary.counts.visibleDocs} / {summary.counts.totalAch}
                      </strong>
                      <small>
                        {summary.counts.placeholderAch > 0
                          ? `${summary.counts.placeholderAch} slot prestasi sementara`
                          : 'Foto aktif & prestasi resmi'}
                      </small>
                    </div>
                  </div>

                  <div className="panel-card">
                    <div className="panel-card-head">
                      <div>
                        <h2>Pendaftar SPMB Terbaru</h2>
                        <p className="panel-card-sub">
                          Daftar calon peserta didik terbaru yang dikirim melalui formulir online.
                        </p>
                      </div>
                      <button
                        type="button"
                        className="btn admin-btn-soft btn-sm"
                        onClick={() => setTab('spmb')}
                      >
                        Lihat Semua SPMB
                      </button>
                    </div>

                    {summary.recentSpmb.length === 0 ? (
                      <div className="state-box" role="status">
                        <h3>Belum ada pendaftaran masuk</h3>
                        <p>
                          Calon wali murid dapat langsung mengisi formulir SPMB di halaman utama
                          tanpa login.
                        </p>
                      </div>
                    ) : (
                      <div className="table-scroll">
                        <table className="admin-table">
                          <thead>
                            <tr>
                              <th>Kode</th>
                              <th>Nama Anak</th>
                              <th>Umur</th>
                              <th>Orang Tua / HP</th>
                              <th>Status</th>
                              <th>Dikirim</th>
                              <th>Aksi</th>
                            </tr>
                          </thead>
                          <tbody>
                            {summary.recentSpmb.map((r) => (
                              <tr key={r.id}>
                                <td>
                                  <strong className="num-tabular">{r.kode_pendaftaran}</strong>
                                </td>
                                <td>{r.nama_lengkap}</td>
                                <td className="num-tabular">
                                  {r.umur_tahun} thn {r.umur_bulan} bln
                                </td>
                                <td className="num-tabular">
                                  {r.nama_ortu || r.nama_ibu || '-'} ({r.no_hp_ortu})
                                </td>
                                <td>
                                  <span className={statusClass(r.status)}>{r.status}</span>
                                </td>
                                <td
                                  className="num-tabular"
                                  style={{ fontSize: '0.82rem', color: 'var(--ink-500)' }}
                                >
                                  {formatDateTimeID(r.created_at)}
                                </td>
                                <td>
                                  <button
                                    type="button"
                                    className="btn admin-btn-sky btn-sm"
                                    onClick={() => {
                                      setOpenSpmbId(r.id);
                                      setTab('spmb');
                                    }}
                                  >
                                    <EyeIcon />
                                    <span>Tinjau</span>
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </>
              ) : null}
            </>
          )}

          {tab === 'spmb' && (
            <AdminSpmbTab
              onNotify={notify}
              onDataChanged={handleDataChanged}
              initialOpenId={openSpmbId}
              onClearInitialOpen={() => setOpenSpmbId(null)}
              initialStatusFilter={spmbInitialStatus}
              onClearInitialFilter={() => setSpmbInitialStatus(null)}
              refreshTick={refreshTick}
            />
          )}

          {tab === 'docs' && (
            <AdminDocsTab onNotify={notify} onDataChanged={handleDataChanged} />
          )}

          {tab === 'prestasi' && (
            <AdminPrestasiTab onNotify={notify} onDataChanged={handleDataChanged} />
          )}

          {tab === 'account' && (
            <AdminAccountTab
              admin={admin}
              onUpdated={onAdminUpdated}
              onNotify={notify}
            />
          )}
        </main>
      </div>

      {toast && (
        <div
          className={`toast-bar ${toast.type === 'ok' ? 'toast-bar--ok' : 'toast-bar--err'}`}
          role="status"
          aria-live="polite"
        >
          <span>{toast.msg}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Tutup notifikasi"
            className="toast-close-btn"
          >
            ✕
          </button>
        </div>
      )}
    </div>
  );
}
