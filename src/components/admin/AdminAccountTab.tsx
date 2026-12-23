import React, { useEffect, useState } from 'react';
import {
  fetchAdminSecurityLogs,
  fetchAdminWaSettings,
  testAdminWaNotification,
  updateAdminAccount,
  updateAdminWaSettings,
} from '../../api';
import { formatDateTimeID, SCHOOL_INFO } from '../../data/schoolData';
import { WhatsAppIcon } from '../BrandIcons';
import { CustomSelect } from '../CustomSelect';
import { SaveIcon, SendIcon, WA_PROVIDER_OPTIONS } from './AdminOptions';
import type { AdminUser, SecurityLogItem, WaProvider, WaPublicSettings } from '../../types';

interface AdminAccountTabProps {
  admin: AdminUser;
  onUpdated: (admin: AdminUser) => void;
  onNotify: (msg: string, type?: 'ok' | 'err') => void;
}

const PROVIDER_INFO: Record<
  WaProvider,
  { label: string; guide: string; tokenLabel: string; tokenHint: string }
> = {
  fonnte: {
    label: 'Fonnte (Rekomendasi Indonesia)',
    guide:
      'Daftar gratis di fonnte.com, tautkan perangkat WhatsApp (scan QR), lalu salin Token perangkat ke kolom di bawah.',
    tokenLabel: 'Token Perangkat Fonnte',
    tokenHint: 'Diambil dari menu Device -> Token di dashboard fonnte.com',
  },
  callmebot: {
    label: 'CallMeBot (Gratis Notifikasi Pribadi)',
    guide:
      'Dari HP Ibu Susmiah, simpan nomor +34 644 71 81 99 lalu kirim chat WhatsApp: "I allow callmebot to send me messages". Masukkan API Key balasan ke kolom di bawah.',
    tokenLabel: 'API Key CallMeBot',
    tokenHint: 'Berupa angka 6-7 digit yang dikirim balasan bot CallMeBot.',
  },
  meta: {
    label: 'WhatsApp Business Cloud API (Meta)',
    guide:
      'Gunakan Phone Number ID dan Permanent Access Token dari Meta for Developers (WhatsApp Business Platform).',
    tokenLabel: 'Access Token Meta Cloud API',
    tokenHint: 'System User Permanent Token dari Meta Business Suite.',
  },
  webhook: {
    label: 'Webhook Custom (Wablas / WAHA / n8n)',
    guide:
      'Server akan mengirim POST JSON { event, target, message, data } ke URL webhook Anda setiap kali formulir SPMB masuk.',
    tokenLabel: 'Bearer Token Opsional (Authorization)',
    tokenHint: 'Kosongkan jika webhook Anda tidak memerlukan header Authorization.',
  },
  off: {
    label: 'Nonaktif (Hanya Tombol Manual di Bukti Daftar)',
    guide:
      'Server tidak mengirim pesan otomatis di latar belakang. Orang tua tetap mendapat tombol 1-klik "Kirim ke WhatsApp Ibu Susmiah" setelah mendaftar.',
    tokenLabel: 'API Token',
    tokenHint: '',
  },
};

export function AdminAccountTab({ admin, onUpdated, onNotify }: AdminAccountTabProps) {
  const [displayName, setDisplayName] = useState(admin.display_name);
  const [username, setUsername] = useState(admin.username);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // WhatsApp notification settings state
  const [waLoading, setWaLoading] = useState(true);
  const [waSettings, setWaSettings] = useState<WaPublicSettings | null>(null);
  const [provider, setProvider] = useState<WaProvider>('off');
  const [targetPhone, setTargetPhone] = useState('6285223675634');
  const [apiToken, setApiToken] = useState('');
  const [webhookUrl, setWebhookUrl] = useState('');
  const [metaPhoneId, setMetaPhoneId] = useState('');
  const [waSaving, setWaSaving] = useState(false);
  const [waTesting, setWaTesting] = useState(false);
  const [waError, setWaError] = useState('');
  const [secLogs, setSecLogs] = useState<SecurityLogItem[]>([]);

  useEffect(() => {
    let alive = true;
    fetchAdminSecurityLogs()
      .then((logs) => {
        if (alive) setSecLogs(logs);
      })
      .catch(() => {});
    fetchAdminWaSettings()
      .then((s) => {
        if (!alive) return;
        setWaSettings(s);
        setProvider(s.provider);
        setTargetPhone(s.target_phone || '6285223675634');
        setWebhookUrl(s.webhook_url || '');
        setMetaPhoneId(s.meta_phone_id || '');
      })
      .catch(() => {
        // Keep defaults
      })
      .finally(() => {
        if (alive) setWaLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  async function handleAccountSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!currentPassword) {
      setError('Masukkan kata sandi saat ini untuk konfirmasi.');
      return;
    }
    if (newPassword) {
      if (newPassword.length < 8) {
        setError('Kata sandi baru minimal 8 karakter.');
        return;
      }
      if (!/[A-Z]/.test(newPassword) || !/[a-z]/.test(newPassword) || !/[0-9]/.test(newPassword)) {
        setError('Kata sandi baru wajib mengandung huruf besar, huruf kecil, dan angka.');
        return;
      }
    }
    if (newPassword !== confirmPassword) {
      setError('Konfirmasi kata sandi baru tidak cocok.');
      return;
    }

    setSaving(true);
    try {
      const res = await updateAdminAccount({
        display_name: displayName.trim(),
        username: username.trim(),
        current_password: currentPassword,
        new_password: newPassword || undefined,
      });
      onUpdated(res.admin);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      onNotify(res.message, 'ok');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memperbarui akun.');
    } finally {
      setSaving(false);
    }
  }

  async function handleWaSave(e: React.FormEvent) {
    e.preventDefault();
    setWaError('');
    setWaSaving(true);
    try {
      const res = await updateAdminWaSettings({
        provider,
        target_phone: targetPhone.trim(),
        api_token: apiToken.trim() || undefined,
        webhook_url: webhookUrl.trim(),
        meta_phone_id: metaPhoneId.trim(),
      });
      setWaSettings(res.settings);
      setTargetPhone(res.settings.target_phone);
      setApiToken('');
      onNotify(res.message, 'ok');
    } catch (err) {
      setWaError(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan WhatsApp.');
    } finally {
      setWaSaving(false);
    }
  }

  async function handleWaTest() {
    setWaError('');
    setWaTesting(true);
    try {
      const res = await testAdminWaNotification();
      setWaSettings(res.settings);
      onNotify(res.message, 'ok');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal mengirim pesan tes WhatsApp.';
      setWaError(msg);
      onNotify(msg, 'err');
      void fetchAdminWaSettings().then(setWaSettings).catch(() => {});
    } finally {
      setWaTesting(false);
    }
  }

  const info = PROVIDER_INFO[provider];

  return (
    <div className="admin-settings-grid">
      <div className="panel-card">
        <div className="panel-card-head">
          <div>
            <h2 style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <span className="admin-wa-badge-ico" aria-hidden="true">
                <WhatsAppIcon size={17} />
              </span>
              Notifikasi WhatsApp Otomatis (SPMB)
            </h2>
            <p className="panel-card-sub">
              Kirim notifikasi otomatis ke WhatsApp Ibu {SCHOOL_INFO.kontakNama} setiap kali orang
              tua menekan tombol Kirim Pendaftaran SPMB.
            </p>
          </div>
          {waSettings && (
            <span className={`status-chip ${waSettings.enabled ? 'status-diterima' : 'status-menunggu'}`}>
              {waSettings.enabled ? 'Aktif Otomatis' : 'Belum Aktif'}
            </span>
          )}
        </div>

        {waLoading ? (
          <div className="skeleton" style={{ height: 220 }} />
        ) : (
          <form onSubmit={handleWaSave} style={{ display: 'flex', flexDirection: 'column', gap: 14 }} noValidate>
            <div className="field">
              <span id="wa-provider-label" className="field-label-text">
                Layanan WhatsApp Gateway
              </span>
              <CustomSelect
                id="wa-provider"
                labelId="wa-provider-label"
                value={provider}
                options={WA_PROVIDER_OPTIONS}
                onChange={(val) => setProvider(val as WaProvider)}
              />
            </div>

            <div className="admin-wa-guide-box">
              <strong>Cara Pengaturan:</strong> {info.guide}
            </div>

            <div className="field">
              <label htmlFor="wa-target">Nomor WhatsApp Penerima (Ibu {SCHOOL_INFO.kontakNama})</label>
              <input
                id="wa-target"
                type="tel"
                className="input num-tabular"
                placeholder="6285223675634"
                value={targetPhone}
                onChange={(e) => setTargetPhone(e.target.value)}
              />
              <span className="field-hint">
                Bawaan: 6285223675634 ({SCHOOL_INFO.kontakTelepon} · {SCHOOL_INFO.kontakNama}).
              </span>
            </div>

            {provider === 'webhook' && (
              <div className="field">
                <label htmlFor="wa-webhook">URL Webhook (HTTPS)</label>
                <input
                  id="wa-webhook"
                  type="url"
                  className="input"
                  placeholder="https://domain-anda.com/webhook/whatsapp"
                  value={webhookUrl}
                  onChange={(e) => setWebhookUrl(e.target.value)}
                />
              </div>
            )}

            {provider === 'meta' && (
              <div className="field">
                <label htmlFor="wa-meta-id">Meta Phone Number ID</label>
                <input
                  id="wa-meta-id"
                  type="text"
                  className="input num-tabular"
                  placeholder="Contoh: 109876543210987"
                  value={metaPhoneId}
                  onChange={(e) => setMetaPhoneId(e.target.value)}
                />
              </div>
            )}

            {provider !== 'off' && (
              <div className="field">
                <label htmlFor="wa-token">{info.tokenLabel}</label>
                <input
                  id="wa-token"
                  type="password"
                  autoComplete="off"
                  className="input"
                  placeholder={
                    waSettings?.has_token
                      ? `Tersimpan (${waSettings.token_preview}) - isi jika ingin mengganti`
                      : 'Tempel token / API key di sini'
                  }
                  value={apiToken}
                  onChange={(e) => setApiToken(e.target.value)}
                />
                {info.tokenHint && <span className="field-hint">{info.tokenHint}</span>}
              </div>
            )}

            {waError && (
              <div className="alert-banner alert-error" role="alert" style={{ marginBottom: 0 }}>
                {waError}
              </div>
            )}

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, paddingTop: 4 }}>
              <button type="submit" className="btn admin-btn-navy btn-sm" disabled={waSaving}>
                <SaveIcon />
                <span>{waSaving ? 'Menyimpan...' : 'Simpan Pengaturan WA'}</span>
              </button>
              <button
                type="button"
                className="btn admin-btn-emerald btn-sm"
                disabled={waTesting || !waSettings?.enabled}
                onClick={() => void handleWaTest()}
              >
                <SendIcon />
                <span>{waTesting ? 'Mengirim Tes...' : 'Kirim Pesan Tes ke WA'}</span>
              </button>
            </div>

            {waSettings?.last_sent_at && (
              <div className="admin-wa-log num-tabular">
                <span>
                  Pengiriman terakhir ({formatDateTimeID(waSettings.last_sent_at)}):{' '}
                  <strong>{waSettings.last_status === 'ok' ? 'Berhasil' : 'Gagal'}</strong>
                </span>
                {waSettings.last_error && (
                  <span style={{ color: '#991b1b' }}>{waSettings.last_error}</span>
                )}
              </div>
            )}
          </form>
        )}
      </div>

      <div className="panel-card">
        <div className="panel-card-head">
          <div>
            <h2>Pengaturan Akun Admin</h2>
            <p className="panel-card-sub">
              Disarankan mengganti kata sandi bawaan segera setelah pertama kali masuk.
            </p>
          </div>
        </div>

        <form onSubmit={handleAccountSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }} noValidate>
          <div className="field">
            <label htmlFor="acc-name">Nama Tampilan</label>
            <input
              id="acc-name"
              type="text"
              required
              className="input"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="acc-user">Username</label>
            <input
              id="acc-user"
              type="text"
              autoComplete="username"
              required
              className="input"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="acc-curr">
              Kata Sandi Saat Ini<span className="req-star">*</span>
            </label>
            <input
              id="acc-curr"
              type="password"
              autoComplete="current-password"
              required
              className="input"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="acc-new">Kata Sandi Baru (kosongkan jika tidak diganti)</label>
            <input
              id="acc-new"
              type="password"
              autoComplete="new-password"
              className="input"
              placeholder="Min. 8 karakter (huruf besar, kecil & angka)"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="acc-conf">Ulangi Kata Sandi Baru</label>
            <input
              id="acc-conf"
              type="password"
              autoComplete="new-password"
              className="input"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </div>

          {error && (
            <div className="alert-banner alert-error" role="alert" style={{ marginBottom: 0 }}>
              {error}
            </div>
          )}

          <div style={{ paddingTop: 4 }}>
            <button type="submit" className="btn admin-btn-sky btn-sm" disabled={saving}>
              <SaveIcon />
              <span>{saving ? 'Menyimpan...' : 'Simpan Pengaturan Akun'}</span>
            </button>
          </div>
        </form>
      </div>

      <div className="panel-card" style={{ gridColumn: '1 / -1' }}>
        <div className="panel-card-head">
          <div>
            <h2>Log Aktivitas Keamanan</h2>
            <p className="panel-card-sub">
              Catatan login berhasil, percobaan gagal, penguncian akun, dan perubahan penting terbaru.
            </p>
          </div>
          <span className="admin-npsn-chip num-tabular">{secLogs.length} catatan terbaru</span>
        </div>
        {secLogs.length === 0 ? (
          <p style={{ fontSize: '0.85rem', color: 'var(--ink-500)' }}>
            Belum ada catatan aktivitas keamanan.
          </p>
        ) : (
          <div className="table-scroll">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Waktu</th>
                  <th>Aktivitas</th>
                  <th>Aktor</th>
                  <th>Keterangan</th>
                </tr>
              </thead>
              <tbody>
                {secLogs.slice(0, 12).map((log) => (
                  <tr key={log.id}>
                    <td className="num-tabular" style={{ fontSize: '0.8rem', whiteSpace: 'nowrap' }}>
                      {formatDateTimeID(log.created_at)}
                    </td>
                    <td>
                      <span
                        className={`status-chip ${
                          log.event.includes('failed') || log.event.includes('locked') || log.event.includes('blocked')
                            ? 'status-ditolak'
                            : log.event === 'login_success'
                              ? 'status-diterima'
                              : 'status-diverifikasi'
                        }`}
                      >
                        {log.event}
                      </span>
                    </td>
                    <td>{log.actor || '-'}</td>
                    <td style={{ fontSize: '0.83rem', color: 'var(--ink-700)' }}>{log.detail}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
