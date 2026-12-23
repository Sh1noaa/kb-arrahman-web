import { decryptSecret, encryptSecret } from './auth.js';
import { db, syncDbToRemote } from './db.js';

export type WaProvider = 'off' | 'fonnte' | 'callmebot' | 'meta' | 'webhook';

export interface WaConfig {
  provider: WaProvider;
  target_phone: string;
  api_token: string;
  webhook_url: string;
  meta_phone_id: string;
}

export interface WaPublicSettings {
  provider: WaProvider;
  target_phone: string;
  has_token: boolean;
  token_preview: string;
  webhook_url: string;
  meta_phone_id: string;
  enabled: boolean;
  last_status: string;
  last_sent_at: string;
  last_error: string;
}

export interface SpmbWaPayload {
  kode_pendaftaran: string;
  nama_lengkap: string;
  nama_panggilan: string;
  tempat_lahir: string;
  tanggal_lahir: string;
  jenis_kelamin: string;
  agama: string;
  anak_ke: number;
  alamat_lengkap: string;
  kewarganegaraan: string;
  nama_ortu: string;
  tempat_lahir_ortu: string;
  tanggal_lahir_ortu: string;
  agama_ortu: string;
  no_hp_ortu: string;
  pekerjaan_ortu: string;
  pendidikan_ortu: string;
  created_at: string;
}

export const DEFAULT_WA_TARGET_PHONE = '6285223675634';

const VALID_PROVIDERS = new Set<WaProvider>(['off', 'fonnte', 'callmebot', 'meta', 'webhook']);

function getMeta(key: string): string {
  const row = db.prepare('SELECT value FROM meta WHERE key = ?').get(key) as
    | { value: string }
    | undefined;
  return row?.value ?? '';
}

function setMeta(key: string, value: string): void {
  db.prepare(
    'INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'
  ).run(key, value);
}

export function normalizeWaPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return DEFAULT_WA_TARGET_PHONE;
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  if (digits.startsWith('8')) return `62${digits}`;
  return digits;
}

function maskToken(token: string): string {
  if (!token) return '';
  if (token.length <= 6) return '••••••';
  return `${token.slice(0, 3)}••••${token.slice(-3)}`;
}

export function getWaConfig(): WaConfig {
  const dbProvider = getMeta('wa_provider');
  const envProvider = (process.env.WA_PROVIDER || '').trim().toLowerCase();
  const rawProvider = (dbProvider || envProvider || 'off') as WaProvider;
  const provider: WaProvider = VALID_PROVIDERS.has(rawProvider) ? rawProvider : 'off';

  const target_phone = normalizeWaPhone(
    getMeta('wa_target_phone') || process.env.WA_TARGET_PHONE || DEFAULT_WA_TARGET_PHONE
  );
  const rawDbToken = getMeta('wa_api_token');
  const api_token = decryptSecret(rawDbToken) || (process.env.WA_API_TOKEN || '').trim();
  const webhook_url = getMeta('wa_webhook_url') || (process.env.WA_WEBHOOK_URL || '').trim();
  const meta_phone_id = getMeta('wa_meta_phone_id') || (process.env.WA_META_PHONE_ID || '').trim();

  return { provider, target_phone, api_token, webhook_url, meta_phone_id };
}

export function isWaAutoNotifyConfigured(cfg: WaConfig = getWaConfig()): boolean {
  if (!cfg.target_phone || cfg.provider === 'off') return false;
  if (cfg.provider === 'fonnte' || cfg.provider === 'callmebot') {
    return cfg.api_token.length >= 4;
  }
  if (cfg.provider === 'meta') {
    return cfg.api_token.length >= 10 && cfg.meta_phone_id.length >= 5;
  }
  if (cfg.provider === 'webhook') {
    return isSafeWebhookUrl(cfg.webhook_url);
  }
  return false;
}

function isPrivateHost(host: string): boolean {
  const h = host.toLowerCase().replace(/^\[|\]$/g, '');
  if (
    h === 'localhost' ||
    h === '0.0.0.0' ||
    h === '::1' ||
    h.endsWith('.local') ||
    h.endsWith('.internal')
  ) {
    return true;
  }
  const m = h.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (m) {
    const a = Number(m[1]);
    const b = Number(m[2]);
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
  }
  if (/^(fc|fd|fe80)/i.test(h)) return true;
  return false;
}

export function isSafeWebhookUrl(raw: string): boolean {
  try {
    const u = new URL(raw);
    const host = u.hostname.toLowerCase();
    if (u.protocol === 'https:') {
      return !isPrivateHost(host);
    }
    if (
      process.env.NODE_ENV !== 'production' &&
      u.protocol === 'http:' &&
      (host === 'localhost' || host === '127.0.0.1')
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function getWaPublicSettings(): WaPublicSettings {
  const cfg = getWaConfig();
  return {
    provider: cfg.provider,
    target_phone: cfg.target_phone,
    has_token: Boolean(cfg.api_token),
    token_preview: maskToken(cfg.api_token),
    webhook_url: cfg.webhook_url,
    meta_phone_id: cfg.meta_phone_id,
    enabled: isWaAutoNotifyConfigured(cfg),
    last_status: getMeta('wa_last_status'),
    last_sent_at: getMeta('wa_last_sent_at'),
    last_error: getMeta('wa_last_error'),
  };
}

export function saveWaSettings(input: {
  provider: string;
  target_phone: string;
  api_token?: string;
  clear_token?: boolean;
  webhook_url?: string;
  meta_phone_id?: string;
}): WaPublicSettings {
  const prov = input.provider.trim().toLowerCase() as WaProvider;
  if (!VALID_PROVIDERS.has(prov)) {
    throw new Error('Provider WhatsApp tidak valid.');
  }

  const normalizedPhone = normalizeWaPhone(input.target_phone || DEFAULT_WA_TARGET_PHONE);
  if (normalizedPhone.length < 10 || normalizedPhone.length > 16) {
    throw new Error('Nomor WhatsApp tujuan tidak valid. Gunakan format 628xxxxxxxxxx.');
  }

  const webhook = (input.webhook_url || '').trim();
  if (prov === 'webhook' && !isSafeWebhookUrl(webhook)) {
    throw new Error('URL Webhook harus menggunakan https:// (atau http://localhost untuk uji lokal).');
  }

  const metaId = (input.meta_phone_id || '').trim();
  if (prov === 'meta' && metaId.length < 5) {
    throw new Error('Phone Number ID Meta WhatsApp Cloud API wajib diisi.');
  }

  setMeta('wa_provider', prov);
  setMeta('wa_target_phone', normalizedPhone);
  setMeta('wa_webhook_url', webhook);
  setMeta('wa_meta_phone_id', metaId);

  if (input.clear_token) {
    setMeta('wa_api_token', '');
  } else if (typeof input.api_token === 'string' && input.api_token.trim().length > 0) {
    setMeta('wa_api_token', encryptSecret(input.api_token.trim()));
  }

  return getWaPublicSettings();
}

function formatDateId(isoDate: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate;
  const months = [
    'Januari',
    'Februari',
    'Maret',
    'April',
    'Mei',
    'Juni',
    'Juli',
    'Agustus',
    'September',
    'Oktober',
    'November',
    'Desember',
  ];
  const [y, m, d] = isoDate.split('-').map(Number);
  return `${d} ${months[(m || 1) - 1] || ''} ${y}`;
}

export function formatSpmbWhatsAppMessage(p: SpmbWaPayload): string {
  return [
    '*PENDAFTARAN SPMB BARU - KB AR-RAHMAN*',
    `Kode: *${p.kode_pendaftaran}*`,
    '',
    '*A. Identitas Peserta Didik*',
    `• Nama: ${p.nama_lengkap} (${p.nama_panggilan})`,
    `• TTL: ${p.tempat_lahir}, ${formatDateId(p.tanggal_lahir)}`,
    `• Jenis Kelamin: ${p.jenis_kelamin}`,
    `• Agama: ${p.agama}`,
    `• Anak ke-: ${p.anak_ke}`,
    `• Kewarganegaraan: ${p.kewarganegaraan}`,
    `• Alamat: ${p.alamat_lengkap}`,
    '',
    '*B. Identitas Orang Tua / Wali*',
    `• Nama: ${p.nama_ortu}`,
    `• TTL: ${p.tempat_lahir_ortu}, ${formatDateId(p.tanggal_lahir_ortu)}`,
    `• Agama: ${p.agama_ortu}`,
    `• No. HP / WA: ${p.no_hp_ortu}`,
    `• Pekerjaan: ${p.pekerjaan_ortu}`,
    `• Pendidikan: ${p.pendidikan_ortu}`,
    '',
    '*C. Berkas*: Fotocopy KK & Fotocopy KTP sudah diunggah.',
    'Silakan buka Panel Admin KB Ar-Rahman untuk meninjau berkas dan verifikasi status.',
  ].join('\n');
}

function recordDeliveryStatus(ok: boolean, detail: string): void {
  setMeta('wa_last_status', ok ? 'ok' : 'error');
  setMeta('wa_last_sent_at', new Date().toISOString());
  setMeta('wa_last_error', ok ? '' : detail.slice(0, 260));
}

export async function sendWhatsAppNotification(
  message: string,
  metaPayload?: Record<string, unknown>
): Promise<{ ok: boolean; detail: string }> {
  const cfg = getWaConfig();
  if (!isWaAutoNotifyConfigured(cfg)) {
    return {
      ok: false,
      detail: 'Notifikasi otomatis WhatsApp belum dikonfigurasi (provider masih nonaktif atau token belum diisi).',
    };
  }

  const signal = AbortSignal.timeout(10000);

  try {
    if (cfg.provider === 'fonnte') {
      const body = new URLSearchParams({
        target: cfg.target_phone,
        message,
        countryCode: '62',
      });
      const res = await fetch('https://api.fonnte.com/send', {
        method: 'POST',
        headers: { Authorization: cfg.api_token },
        body,
        signal,
      });
      const data = (await res.json().catch(() => ({}))) as { status?: boolean; reason?: string; detail?: string };
      if (!res.ok || data.status === false) {
        const err = data.reason || data.detail || `Fonnte mengembalikan HTTP ${res.status}`;
        recordDeliveryStatus(false, err);
        return { ok: false, detail: err };
      }
      recordDeliveryStatus(true, 'Terkirim via Fonnte');
      return { ok: true, detail: 'Notifikasi terkirim ke WhatsApp melalui Fonnte.' };
    }

    if (cfg.provider === 'callmebot') {
      const qs = new URLSearchParams({
        phone: cfg.target_phone,
        text: message,
        apikey: cfg.api_token,
      });
      const res = await fetch(`https://api.callmebot.com/whatsapp.php?${qs.toString()}`, {
        method: 'GET',
        signal,
      });
      const txt = await res.text().catch(() => '');
      if (!res.ok || /invalid|error|not authorized/i.test(txt)) {
        const err = txt.replace(/<[^>]+>/g, ' ').trim().slice(0, 180) || `CallMeBot HTTP ${res.status}`;
        recordDeliveryStatus(false, err);
        return { ok: false, detail: err };
      }
      recordDeliveryStatus(true, 'Terkirim via CallMeBot');
      return { ok: true, detail: 'Notifikasi terkirim ke WhatsApp melalui CallMeBot.' };
    }

    if (cfg.provider === 'meta') {
      const res = await fetch(
        `https://graph.facebook.com/v21.0/${encodeURIComponent(cfg.meta_phone_id)}/messages`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${cfg.api_token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            messaging_product: 'whatsapp',
            to: cfg.target_phone,
            type: 'text',
            text: { body: message },
          }),
          signal,
        }
      );
      const data = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
      if (!res.ok) {
        const err = data.error?.message || `Meta Cloud API HTTP ${res.status}`;
        recordDeliveryStatus(false, err);
        return { ok: false, detail: err };
      }
      recordDeliveryStatus(true, 'Terkirim via WhatsApp Cloud API');
      return { ok: true, detail: 'Notifikasi terkirim melalui WhatsApp Business Cloud API.' };
    }

    if (cfg.provider === 'webhook') {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (cfg.api_token) {
        headers.Authorization = `Bearer ${cfg.api_token}`;
      }
      const res = await fetch(cfg.webhook_url, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          event: metaPayload?.event || 'spmb.created',
          target: cfg.target_phone,
          message,
          data: metaPayload || null,
        }),
        signal,
      });
      if (!res.ok) {
        const err = `Webhook mengembalikan HTTP ${res.status}`;
        recordDeliveryStatus(false, err);
        return { ok: false, detail: err };
      }
      recordDeliveryStatus(true, 'Terkirim via Webhook');
      return { ok: true, detail: 'Notifikasi berhasil dikirim ke Webhook WhatsApp.' };
    }

    return { ok: false, detail: 'Provider WhatsApp belum aktif.' };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Gagal menghubungi server WhatsApp gateway.';
    recordDeliveryStatus(false, msg);
    return { ok: false, detail: msg };
  }
}

export function notifySpmbToAdminWhatsApp(payload: SpmbWaPayload): void {
  if (!isWaAutoNotifyConfigured()) return;
  const text = formatSpmbWhatsAppMessage(payload);
  void sendWhatsAppNotification(text, {
    event: 'spmb.created',
    kode_pendaftaran: payload.kode_pendaftaran,
    nama_lengkap: payload.nama_lengkap,
    nama_ortu: payload.nama_ortu,
    no_hp_ortu: payload.no_hp_ortu,
  }).then((result) => {
    void syncDbToRemote().catch(() => {});
    if (!result.ok) {
      console.warn(`[WA-SPMB] Gagal kirim notifikasi ${payload.kode_pendaftaran}: ${result.detail}`);
    }
  });
}
