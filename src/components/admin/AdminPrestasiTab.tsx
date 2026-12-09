import React, { useCallback, useEffect, useState } from 'react';
import {
  createAdminAchievement,
  deleteAdminAchievement,
  fetchAdminAchievements,
  updateAdminAchievement,
} from '../../api';
import { ACH_CATEGORIES, ACH_LEVELS } from '../../data/schoolData';
import type { AchievementCategory, AchievementItem, AchievementLevel } from '../../types';

interface AdminPrestasiTabProps {
  onNotify: (msg: string, type?: 'ok' | 'err') => void;
  onDataChanged: () => void;
}

export function AdminPrestasiTab({ onNotify, onDataChanged }: AdminPrestasiTabProps) {
  const [items, setItems] = useState<AchievementItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AchievementItem | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<AchievementCategory>('Seni & Kreativitas');
  const [level, setLevel] = useState<AchievementLevel>('Kecamatan');
  const [year, setYear] = useState('');
  const [recipient, setRecipient] = useState('');
  const [organizer, setOrganizer] = useState('');
  const [description, setDescription] = useState('');
  const [isPlaceholder, setIsPlaceholder] = useState(false);
  const [isVisible, setIsVisible] = useState(true);
  const [removeImage, setRemoveImage] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState('');
  const [saving, setSaving] = useState(false);
  const [formErr, setFormErr] = useState('');

  const [confirmDelete, setConfirmDelete] = useState<AchievementItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadItems = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const list = await fetchAdminAchievements();
      setItems(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data prestasi.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadItems();
  }, [loadItems]);

  useEffect(() => {
    return () => {
      if (preview && preview.startsWith('blob:')) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  useEffect(() => {
    if (!modalOpen && !confirmDelete) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (confirmDelete) setConfirmDelete(null);
        else setModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modalOpen, confirmDelete]);

  function openCreate() {
    setEditing(null);
    setTitle('');
    setCategory('Seni & Kreativitas');
    setLevel('Kecamatan');
    setYear(String(new Date().getFullYear()));
    setRecipient('');
    setOrganizer('');
    setDescription('');
    setIsPlaceholder(false);
    setIsVisible(true);
    setRemoveImage(false);
    setFile(null);
    setPreview('');
    setFormErr('');
    setModalOpen(true);
  }

  function openEdit(item: AchievementItem) {
    setEditing(item);
    setTitle(item.title);
    setCategory(item.category);
    setLevel(item.level);
    setYear(item.year || '');
    setRecipient(item.recipient || '');
    setOrganizer(item.organizer || '');
    setDescription(item.description || '');
    setIsPlaceholder(Boolean(item.is_placeholder));
    setIsVisible(item.is_visible !== 0);
    setRemoveImage(false);
    setFile(null);
    setPreview(item.image_url || '');
    setFormErr('');
    setModalOpen(true);
  }

  function handlePickFile(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = e.target.files?.[0] || null;
    if (preview.startsWith('blob:')) URL.revokeObjectURL(preview);
    if (!picked) {
      setFile(null);
      setPreview(removeImage ? '' : editing?.image_url || '');
      return;
    }
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(picked.type)) {
      setFormErr('Format foto harus JPG, PNG, atau WEBP.');
      e.target.value = '';
      return;
    }
    if (picked.size > 5 * 1024 * 1024) {
      setFormErr('Ukuran foto maksimal 5 MB.');
      e.target.value = '';
      return;
    }
    setFormErr('');
    setRemoveImage(false);
    setFile(picked);
    setPreview(URL.createObjectURL(picked));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormErr('');
    if (title.trim().length < 3) {
      setFormErr('Judul prestasi minimal 3 karakter.');
      return;
    }

    const fd = new FormData();
    fd.append('title', title.trim());
    fd.append('category', category);
    fd.append('level', level);
    fd.append('year', year.trim());
    fd.append('recipient', recipient.trim());
    fd.append('organizer', organizer.trim());
    fd.append('description', description.trim());
    fd.append('is_placeholder', isPlaceholder ? '1' : '0');
    fd.append('is_visible', isVisible ? '1' : '0');
    if (removeImage) fd.append('remove_image', '1');
    if (file) fd.append('image', file);

    setSaving(true);
    try {
      const res = editing
        ? await updateAdminAchievement(editing.id, fd)
        : await createAdminAchievement(fd);
      setModalOpen(false);
      onNotify(res.message, 'ok');
      await loadItems();
      onDataChanged();
    } catch (err) {
      setFormErr(err instanceof Error ? err.message : 'Gagal menyimpan prestasi.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!confirmDelete) return;
    setDeleting(true);
    try {
      await deleteAdminAchievement(confirmDelete.id);
      setConfirmDelete(null);
      onNotify('Data prestasi berhasil dihapus.', 'ok');
      await loadItems();
      onDataChanged();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal menghapus prestasi.', 'err');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="panel-card">
      <div className="panel-card-head">
        <div>
          <h2>Kelola Prestasi Sekolah</h2>
          <p style={{ fontSize: '0.88rem', color: 'var(--ink-500)' }}>
            Tambahkan prestasi resmi peserta didik atau lembaga, atau perbarui slot sementara yang
            sudah disiapkan.
          </p>
        </div>
        <button type="button" className="btn btn-primary btn-sm" onClick={openCreate}>
          + Tambah Prestasi
        </button>
      </div>

      {loading ? (
        <div className="admin-media-grid" role="status" aria-busy="true">
          <div className="skeleton" style={{ height: 240 }} />
          <div className="skeleton" style={{ height: 240 }} />
        </div>
      ) : error ? (
        <div className="state-box state-box--error" role="alert">
          <h3>Gagal memuat data prestasi</h3>
          <p>{error}</p>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => void loadItems()}>
            Coba Lagi
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="state-box" role="status">
          <h3>Belum ada data prestasi</h3>
          <p>Klik Tambah Prestasi untuk mulai mencatat penghargaan KB Ar-Rahman.</p>
          <button type="button" className="btn btn-primary btn-sm" onClick={openCreate}>
            + Tambah Prestasi
          </button>
        </div>
      ) : (
        <div className="admin-media-grid">
          {items.map((item) => (
            <article
              key={item.id}
              className={`admin-media-card ${item.is_visible === 0 ? 'is-hidden' : ''}`}
            >
              <div className="admin-media-thumb" style={{ background: 'var(--sun-100)' }}>
                {item.image_url ? (
                  <img src={item.image_url} alt={item.title} width={480} height={300} />
                ) : (
                  <img
                    src="/images/stickers/clay-stars.png"
                    alt=""
                    aria-hidden="true"
                    width={84}
                    height={96}
                    style={{ width: 76, height: 'auto', objectFit: 'contain' }}
                  />
                )}
              </div>
              <div className="admin-media-body">
                <div className="prestasi-badges">
                  <span className="prestasi-badge-cat">{item.category}</span>
                  {item.level !== 'Menyusul' && (
                    <span className="prestasi-badge-level">{item.level}</span>
                  )}
                  {Boolean(item.is_placeholder) && (
                    <span className="prestasi-badge-draft">Slot Sementara</span>
                  )}
                  {item.is_visible === 0 && (
                    <span className="prestasi-badge-draft">Disembunyikan</span>
                  )}
                </div>
                <h3>{item.title}</h3>
                {item.description && <p>{item.description}</p>}
                <div style={{ fontSize: '0.8rem', color: 'var(--ink-700)', fontWeight: 700 }}>
                  {item.recipient && <div>Peraih: {item.recipient}</div>}
                  {item.organizer && <div>Penyelenggara: {item.organizer}</div>}
                  {item.year && <div>Tahun: {item.year}</div>}
                </div>
                <div className="admin-media-foot">
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => openEdit(item)}
                  >
                    Ubah / Lengkapi
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => setConfirmDelete(item)}
                  >
                    Hapus
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {modalOpen && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ach-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalOpen(false);
          }}
        >
          <div className="admin-dialog" style={{ width: 'min(620px, 100%)' }}>
            <div className="admin-dialog-head">
              <h3 id="ach-modal-title">
                {editing ? 'Ubah Data Prestasi' : 'Tambah Prestasi Baru'}
              </h3>
              <button
                type="button"
                className="icon-close-btn"
                aria-label="Tutup formulir prestasi"
                onClick={() => setModalOpen(false)}
              >
                <span aria-hidden="true">✕</span>
              </button>
            </div>
            <form className="admin-dialog-body" onSubmit={handleSubmit} noValidate>
              {formErr && (
                <div className="alert-banner alert-error" role="alert" style={{ marginBottom: 0 }}>
                  {formErr}
                </div>
              )}

              <div className="field">
                <label htmlFor="ach-title">Judul Prestasi<span className="req-star">*</span></label>
                <input
                  id="ach-title"
                  type="text"
                  required
                  className="input"
                  placeholder="Contoh: Juara 1 Lomba Mewarnai Gebyar HIMPAUDI"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>

              <div className="form-grid form-grid--2">
                <div className="field">
                  <label htmlFor="ach-cat">Kategori</label>
                  <select
                    id="ach-cat"
                    className="select"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as AchievementCategory)}
                  >
                    {ACH_CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="ach-level">Tingkat</label>
                  <select
                    id="ach-level"
                    className="select"
                    value={level}
                    onChange={(e) => setLevel(e.target.value as AchievementLevel)}
                  >
                    {ACH_LEVELS.map((lv) => (
                      <option key={lv} value={lv}>{lv}</option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="ach-year">Tahun (opsional)</label>
                  <input
                    id="ach-year"
                    type="text"
                    maxLength={10}
                    className="input"
                    placeholder="Contoh: 2025"
                    value={year}
                    onChange={(e) => setYear(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label htmlFor="ach-rec">Peraih / Peserta</label>
                  <input
                    id="ach-rec"
                    type="text"
                    className="input"
                    placeholder="Nama anak / tim / lembaga"
                    value={recipient}
                    onChange={(e) => setRecipient(e.target.value)}
                  />
                </div>
                <div className="field field--full">
                  <label htmlFor="ach-org">Penyelenggara</label>
                  <input
                    id="ach-org"
                    type="text"
                    className="input"
                    placeholder="Contoh: HIMPAUDI Kecamatan Purwakarta"
                    value={organizer}
                    onChange={(e) => setOrganizer(e.target.value)}
                  />
                </div>
              </div>

              <div className="field">
                <label htmlFor="ach-desc">Keterangan Singkat</label>
                <textarea
                  id="ach-desc"
                  className="textarea"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <div className="field">
                <label htmlFor="ach-file">Foto Piala / Dokumentasi (opsional)</label>
                <div className={`file-drop ${file ? 'has-file' : ''}`}>
                  <input
                    id="ach-file"
                    type="file"
                    accept=".jpg,.jpeg,.png,.webp"
                    onChange={handlePickFile}
                  />
                  {preview && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                      <img
                        src={preview}
                        alt="Pratinjau foto prestasi"
                        width={180}
                        height={115}
                        style={{ width: 180, height: 115, objectFit: 'cover', borderRadius: 8 }}
                      />
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => {
                          setFile(null);
                          setPreview('');
                          setRemoveImage(true);
                        }}
                      >
                        Hapus Foto
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 18 }}>
                <label className="consent-row" htmlFor="ach-ph" style={{ marginBottom: 0 }}>
                  <input
                    id="ach-ph"
                    type="checkbox"
                    checked={isPlaceholder}
                    onChange={(e) => setIsPlaceholder(e.target.checked)}
                  />
                  <span>Tandai sebagai slot sementara (hapus centang jika data sudah resmi)</span>
                </label>
                <label className="consent-row" htmlFor="ach-vis" style={{ marginBottom: 0 }}>
                  <input
                    id="ach-vis"
                    type="checkbox"
                    checked={isVisible}
                    onChange={(e) => setIsVisible(e.target.checked)}
                  />
                  <span>Tampilkan di landing page</span>
                </label>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setModalOpen(false)}
                >
                  Batal
                </button>
                <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
                  {saving ? 'Menyimpan...' : 'Simpan Prestasi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {confirmDelete && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="del-ach-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setConfirmDelete(null);
          }}
        >
          <div className="admin-dialog admin-dialog--sm">
            <div className="admin-dialog-head">
              <h3 id="del-ach-title">Hapus Data Prestasi</h3>
              <button
                type="button"
                className="icon-close-btn"
                aria-label="Batal hapus"
                onClick={() => setConfirmDelete(null)}
              >
                <span aria-hidden="true">✕</span>
              </button>
            </div>
            <div className="admin-dialog-body">
              <p>Hapus <strong>{confirmDelete.title}</strong>?</p>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setConfirmDelete(null)}
                >
                  Batal
                </button>
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  disabled={deleting}
                  onClick={() => void handleDelete()}
                >
                  {deleting ? 'Menghapus...' : 'Ya, Hapus'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
