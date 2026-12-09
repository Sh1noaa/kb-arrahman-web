import React, { useState } from 'react';
import { loginAdmin } from '../../api';
import { BrandWordmark } from '../BrandIcons';
import { SCHOOL_INFO } from '../../data/schoolData';
import type { AdminUser } from '../../types';

interface AdminLoginProps {
  onLoggedIn: (admin: AdminUser) => void;
  onBackPublic: () => void;
}

export function AdminLogin({ onLoggedIn, onBackPublic }: AdminLoginProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!username.trim() || !password) {
      setError('Masukkan username dan kata sandi admin.');
      return;
    }
    setLoading(true);
    try {
      const admin = await loginAdmin(username.trim(), password);
      onLoggedIn(admin);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal masuk ke Panel Admin.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="admin-login-page">
      <img
        src="/images/elements/cloud-3d.png"
        alt=""
        aria-hidden="true"
        width={496}
        height={294}
        className="admin-login-cloud admin-login-cloud--tl"
      />
      <img
        src="/images/elements/cloud-3d.png"
        alt=""
        aria-hidden="true"
        width={496}
        height={294}
        className="admin-login-cloud admin-login-cloud--br"
      />

      <div className="admin-login-card">
        <div className="admin-login-head">
          <div className="admin-login-brand">
            <span className="admin-login-logo-pill">
              <BrandWordmark compact />
            </span>
            <div>
              <span className="admin-login-kicker num-tabular">
                NPSN {SCHOOL_INFO.npsn} · PURWAKARTA
              </span>
              <h1>Panel Pengelola</h1>
            </div>
          </div>
          <p className="admin-login-desc">
            Masuk untuk meninjau pendaftaran SPMB, mengelola galeri dokumentasi, dan memperbarui
            daftar prestasi {SCHOOL_INFO.nama}.
          </p>
        </div>

        <div className="admin-login-body">
          {error && (
            <div className="alert-banner alert-error" role="alert" style={{ marginBottom: 0 }}>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="admin-login-form" noValidate>
            <div className="field">
              <label htmlFor="admin-user">Username Admin</label>
              <input
                id="admin-user"
                type="text"
                autoComplete="username"
                required
                className="input admin-input"
                placeholder="Masukkan username admin"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="admin-pass">Kata Sandi</label>
              <div className="admin-pass-wrap">
                <input
                  id="admin-pass"
                  type={showPass ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  className="input admin-input"
                  placeholder="Masukkan kata sandi"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  className="admin-pass-toggle"
                  onClick={() => setShowPass((prev) => !prev)}
                  aria-pressed={showPass}
                  aria-label={showPass ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                >
                  {showPass ? (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                      <path
                        d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 5.2A10.4 10.4 0 0 1 12 5c5.5 0 9.5 4.2 10.5 7-.4 1.2-1.4 2.8-2.9 4.2M6.4 6.5C4.5 7.9 3.2 10 2.5 12c1 2.8 5 7 9.5 7 1.7 0 3.3-.5 4.7-1.3"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  ) : (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                      <path
                        d="M2.5 12C3.5 9.2 7.5 5 12 5s8.5 4.2 9.5 7c-1 2.8-5 7-9.5 7s-8.5-4.2-9.5-7Z"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinejoin="round"
                      />
                      <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="2" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            <button type="submit" className="btn admin-btn-navy" disabled={loading}>
              {loading ? 'Memeriksa akun...' : 'Masuk ke Panel Admin'}
            </button>
          </form>

          <p className="admin-login-note">
            Orang tua dan calon pendaftar tidak memerlukan akun login untuk mengisi formulir SPMB.
          </p>

          <button type="button" className="admin-back-link" onClick={onBackPublic}>
            <span aria-hidden="true">&larr;</span>
            <span>Kembali ke Halaman Utama</span>
          </button>
        </div>
      </div>
    </main>
  );
}
