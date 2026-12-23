import type {
  AchievementItem,
  AdminSummary,
  AdminUser,
  DocumentationItem,
  SecurityLogItem,
  SpmbReceipt,
  SpmbRequestItem,
  SpmbStatus,
  SpmbStatusCheck,
  WaPublicSettings,
} from './types';

async function parseJson<T>(res: Response): Promise<T> {
  if (res.status === 413) {
    throw new Error(
      'Total ukuran berkas KK dan KTP terlalu besar untuk sekali unggah (maks. gabungan 4 MB). Perkecil ukuran PDF atau foto lalu coba lagi.'
    );
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg =
      typeof (data as { error?: unknown }).error === 'string'
        ? (data as { error: string }).error
        : `Permintaan gagal (${res.status}).`;
    throw new Error(msg);
  }
  return data as T;
}

export async function fetchPublicDocumentation(category?: string): Promise<DocumentationItem[]> {
  const qs = category && category !== 'Semua' ? `?category=${encodeURIComponent(category)}` : '';
  const res = await fetch(`/api/documentation${qs}`);
  const data = await parseJson<{ items: DocumentationItem[] }>(res);
  return data.items;
}

export async function fetchPublicAchievements(): Promise<AchievementItem[]> {
  const res = await fetch('/api/achievements');
  const data = await parseJson<{ items: AchievementItem[] }>(res);
  return data.items;
}

export async function submitSpmb(formData: FormData): Promise<{ message: string; receipt: SpmbReceipt }> {
  const res = await fetch('/api/spmb', {
    method: 'POST',
    body: formData,
  });
  return parseJson<{ message: string; receipt: SpmbReceipt }>(res);
}

export async function checkSpmbStatus(kode: string): Promise<SpmbStatusCheck> {
  const res = await fetch(`/api/spmb/status?kode=${encodeURIComponent(kode.trim())}`);
  const data = await parseJson<{ result: SpmbStatusCheck }>(res);
  return data.result;
}

//  AUTH
export async function loginAdmin(username: string, password: string): Promise<AdminUser> {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ username, password }),
  });
  const data = await parseJson<{ admin: AdminUser }>(res);
  return data.admin;
}

export async function logoutAdmin(): Promise<void> {
  await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
}

export async function getAdminMe(): Promise<AdminUser | null> {
  const res = await fetch('/api/auth/session', { credentials: 'include' });
  const data = await parseJson<{ admin: AdminUser | null }>(res);
  return data.admin;
}

export async function updateAdminAccount(payload: {
  display_name: string;
  username: string;
  current_password: string;
  new_password?: string;
}): Promise<{ admin: AdminUser; message: string }> {
  const res = await fetch('/api/admin/account', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(payload),
  });
  return parseJson<{ admin: AdminUser; message: string }>(res);
}

export async function fetchAdminSecurityLogs(): Promise<SecurityLogItem[]> {
  const res = await fetch('/api/admin/security-logs', { credentials: 'include' });
  const data = await parseJson<{ logs: SecurityLogItem[] }>(res);
  return data.logs;
}

export async function fetchAdminWaSettings(): Promise<WaPublicSettings> {
  const res = await fetch('/api/admin/whatsapp-settings', { credentials: 'include' });
  const data = await parseJson<{ settings: WaPublicSettings }>(res);
  return data.settings;
}

export async function updateAdminWaSettings(payload: {
  provider: string;
  target_phone: string;
  api_token?: string;
  clear_token?: boolean;
  webhook_url?: string;
  meta_phone_id?: string;
}): Promise<{ settings: WaPublicSettings; message: string }> {
  const res = await fetch('/api/admin/whatsapp-settings', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(payload),
  });
  return parseJson<{ settings: WaPublicSettings; message: string }>(res);
}

export async function testAdminWaNotification(): Promise<{
  ok: boolean;
  message: string;
  settings: WaPublicSettings;
}> {
  const res = await fetch('/api/admin/whatsapp-test', {
    method: 'POST',
    credentials: 'include',
  });
  return parseJson<{ ok: boolean; message: string; settings: WaPublicSettings }>(res);
}

// ADMIN API 
export async function fetchAdminSummary(): Promise<AdminSummary> {
  const res = await fetch('/api/admin/summary', { credentials: 'include' });
  return parseJson<AdminSummary>(res);
}

export async function fetchAdminSpmb(params?: {
  status?: string;
  q?: string;
  year?: string;
}): Promise<SpmbRequestItem[]> {
  const search = new URLSearchParams();
  if (params?.status && params.status !== 'Semua') search.set('status', params.status);
  if (params?.year && params.year !== 'Semua') search.set('year', params.year);
  if (params?.q) search.set('q', params.q);
  const qs = search.toString() ? `?${search.toString()}` : '';
  const res = await fetch(`/api/admin/spmb${qs}`, { credentials: 'include' });
  const data = await parseJson<{ items: SpmbRequestItem[] }>(res);
  return data.items;
}

export interface UpdateAdminSpmbPayload {
  status: SpmbStatus;
  catatan_admin: string;
  nama_lengkap?: string;
  nama_panggilan?: string;
  tempat_lahir?: string;
  tanggal_lahir?: string;
  jenis_kelamin?: string;
  agama?: string;
  anak_ke?: number;
  kewarganegaraan?: string;
  alamat_lengkap?: string;
  nama_ortu?: string;
  tempat_lahir_ortu?: string;
  tanggal_lahir_ortu?: string;
  agama_ortu?: string;
  no_hp_ortu?: string;
  pekerjaan_ortu?: string;
  pendidikan_ortu?: string;
}

export async function updateAdminSpmb(
  id: number,
  payload: UpdateAdminSpmbPayload
): Promise<{ item: SpmbRequestItem; message: string }> {
  const res = await fetch(`/api/admin/spmb/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(payload),
  });
  return parseJson<{ item: SpmbRequestItem; message: string }>(res);
}

export async function deleteAdminSpmb(id: number): Promise<void> {
  const res = await fetch(`/api/admin/spmb/${id}`, {
    method: 'DELETE',
    credentials: 'include',
  });
  await parseJson<{ ok: boolean }>(res);
}

export async function fetchAdminDocumentation(): Promise<DocumentationItem[]> {
  const res = await fetch('/api/admin/documentation', { credentials: 'include' });
  const data = await parseJson<{ items: DocumentationItem[] }>(res);
  return data.items;
}

export async function createAdminDocumentation(
  formData: FormData
): Promise<{ item: DocumentationItem; message: string }> {
  const res = await fetch('/api/admin/documentation', {
    method: 'POST',
    credentials: 'include',
    body: formData,
  });
  return parseJson<{ item: DocumentationItem; message: string }>(res);
}

export async function updateAdminDocumentation(
  id: number,
  formData: FormData
): Promise<{ item: DocumentationItem; message: string }> {
  const res = await fetch(`/api/admin/documentation/${id}`, {
    method: 'PATCH',
    credentials: 'include',
    body: formData,
  });
  return parseJson<{ item: DocumentationItem; message: string }>(res);
}

export async function deleteAdminDocumentation(id: number): Promise<void> {
  const res = await fetch(`/api/admin/documentation/${id}`, {
    method: 'DELETE',
    credentials: 'include',
  });
  await parseJson<{ ok: boolean }>(res);
}

export async function fetchAdminAchievements(): Promise<AchievementItem[]> {
  const res = await fetch('/api/admin/achievements', { credentials: 'include' });
  const data = await parseJson<{ items: AchievementItem[] }>(res);
  return data.items;
}

export async function createAdminAchievement(
  formData: FormData
): Promise<{ item: AchievementItem; message: string }> {
  const res = await fetch('/api/admin/achievements', {
    method: 'POST',
    credentials: 'include',
    body: formData,
  });
  return parseJson<{ item: AchievementItem; message: string }>(res);
}

export async function updateAdminAchievement(
  id: number,
  formData: FormData
): Promise<{ item: AchievementItem; message: string }> {
  const res = await fetch(`/api/admin/achievements/${id}`, {
    method: 'PATCH',
    credentials: 'include',
    body: formData,
  });
  return parseJson<{ item: AchievementItem; message: string }>(res);
}

export async function deleteAdminAchievement(id: number): Promise<void> {
  const res = await fetch(`/api/admin/achievements/${id}`, {
    method: 'DELETE',
    credentials: 'include',
  });
  await parseJson<{ ok: boolean }>(res);
}
