import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  createAdminAchievement,
  deleteAdminAchievement,
  fetchAdminAchievements,
  updateAdminAchievement,
} from '../../api';
import { compressImageIfNeeded } from '../../utils/compressImage';
import { CustomSelect } from '../CustomSelect';
import {
  ACH_CATEGORY_OPTIONS,
  ACH_LEVEL_OPTIONS,
  CheckMiniIcon,
  EditIcon,
  PlusIcon,
  RefreshIcon,
  SaveIcon,
  TrashIcon,
  UploadImageIcon,
} from './AdminOptions';
import type { AchievementCategory, AchievementItem, AchievementLevel } from '../../types';

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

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
  const fileInputRef = useRef<HTMLInputElement>(null);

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

  async function handlePickFile(e: React.ChangeEvent<HTMLInputElement>) {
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
    const processed = await compressImageIfNeeded(picked);
    if (processed.size > 4.2 * 1024 * 1024) {
      setFormErr('Ukuran foto maksimal 4 MB agar cepat diunggah.');
      e.target.value = '';
      return;
    }
    setFormErr('');
    setRemoveImage(false);
    setFile(processed);
    setPreview(URL.createObjectURL(processed));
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
        <button type="button" className="btn admin-btn-sun btn-sm" onClick={openCreate}>
          <PlusIcon />
          <span>Tambah Prestasi</span>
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
          <button type="button" className="btn admin-btn-navy btn-sm" onClick={() => void loadItems()}>
            <RefreshIcon />
            <span>Coba Lagi</span>
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="state-box" role="status">
          <h3>Belum ada data prestasi</h3>
          <p>Klik Tambah Prestasi untuk mulai mencatat penghargaan KB Ar-Rahman.</p>
          <button type="button" className="btn admin-btn-sun btn-sm" onClick={openCreate}>
            <PlusIcon />
            <span>Tambah Prestasi</span>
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
                    src="/images/elements/sticker-star.png"
                    alt=""
                    aria-hidden="true"
                    width={84}
                    height={84}
                    style={{ width: 78, height: 'auto', objectFit: 'contain' }}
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
                    className="btn admin-btn-sky btn-sm"
                    onClick={() => openEdit(item)}
                  >
                    <EditIcon />
                    <span>Ubah / Lengkapi</span>
                  </button>
                  <button
                    type="button"
                    className="btn admin-btn-danger btn-sm"
                    onClick={() => setConfirmDelete(item)}
                  >
                    <TrashIcon />
                    <span>Hapus</span>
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
                  <span id="ach-cat-label" className="field-label-text">Kategori</span>
                  <CustomSelect
                    id="ach-cat"
                    labelId="ach-cat-label"
                    value={category}
                    options={ACH_CATEGORY_OPTIONS}
                    onChange={(val) => setCategory(val as AchievementCategory)}
                  />
                </div>
                <div className="field">
                  <span id="ach-level-label" className="field-label-text">Tingkat</span>
                  <CustomSelect
                    id="ach-level"
                    labelId="ach-level-label"
                    value={level}
                    options={ACH_LEVEL_OPTIONS}
                    onChange={(val) => setLevel(val as AchievementLevel)}
                  />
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
                <span className="field-label-text">Foto Piala / Dokumentasi (opsional)</span>
                <div className={`file-drop admin-upload-drop ${file || preview ? 'has-file' : ''}`}>
                  <input
                    ref={fileInputRef}
                    id="ach-file"
                    type="file"
                    className="sr-only"
                    accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                    onChange={(e) => void handlePickFile(e)}
                  />
                  <div className="file-drop-card file-drop-card--static">
                    <span className="file-drop-top">
                      <span className="file-drop-icon" aria-hidden="true">
                        {file ? <CheckMiniIcon /> : <UploadImageIcon />}
                      </span>
                      <span className="file-drop-info">
                        <strong className="file-drop-name">
                          {file
                            ? file.name
                            : preview
                              ? 'Foto prestasi terpasang'
                              : 'Unggah Foto Piala / Lomba'}
                        </strong>
                        <span className="field-hint">
                          {file
                            ? `${formatBytes(file.size)} · Siap disimpan`
                            : 'Opsional. Format JPG, PNG, atau WEBP.'}
                        </span>
                      </span>
                    </span>
                    <button
                      type="button"
                      className="file-drop-btn"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <UploadImageIcon />
                      <span>{file || preview ? 'Ganti Foto' : 'Pilih Foto dari Perangkat'}</span>
                    </button>
                  </div>
                  {preview && (
                    <div className="file-drop-foot admin-upload-preview">
                      <img
                        src={preview}
                        alt="Pratinjau foto prestasi"
                        width={180}
                        height={115}
                        className="admin-upload-preview-img"
                      />
                      <button
                        type="button"
                        className="file-clear-btn"
                        onClick={() => {
                          if (preview.startsWith('blob:')) URL.revokeObjectURL(preview);
                          setFile(null);
                          setPreview('');
                          setRemoveImage(true);
                          if (fileInputRef.current) fileInputRef.current.value = '';
                        }}
                      >
                        Hapus foto
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="admin-check-grid">
                <label className="consent-row admin-check-card" htmlFor="ach-ph">
                  <input
                    id="ach-ph"
                    type="checkbox"
                    checked={isPlaceholder}
                    onChange={(e) => setIsPlaceholder(e.target.checked)}
                  />
                  <span className="admin-check-copy">
                    <strong>Tandai sebagai slot sementara</strong>
                    <small>Hapus centang jika penghargaan sudah resmi</small>
                  </span>
                </label>
                <label className="consent-row admin-check-card" htmlFor="ach-vis">
                  <input
                    id="ach-vis"
                    type="checkbox"
                    checked={isVisible}
                    onChange={(e) => setIsVisible(e.target.checked)}
                  />
                  <span className="admin-check-copy">
                    <strong>Tampilkan di website</strong>
                    <small>Muncul pada bagian prestasi pengunjung</small>
                  </span>
                </label>
              </div>

              {formErr && (
                <div className="alert-banner alert-error" role="alert" style={{ marginBottom: 0 }}>
                  {formErr}
                </div>
              )}

              <div className="admin-dialog-actions">
                <button
                  type="button"
                  className="btn admin-btn-soft btn-sm"
                  onClick={() => setModalOpen(false)}
                >
                  Batal
                </button>
                <button type="submit" className="btn admin-btn-navy btn-sm" disabled={saving}>
                  <SaveIcon />
                  <span>{saving ? 'Menyimpan...' : 'Simpan Prestasi'}</span>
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
              <div className="admin-dialog-actions">
                <button
                  type="button"
                  className="btn admin-btn-soft btn-sm"
                  onClick={() => setConfirmDelete(null)}
                >
                  Batal
                </button>
                <button
                  type="button"
                  className="btn admin-btn-danger btn-sm"
                  disabled={deleting}
                  onClick={() => void handleDelete()}
                >
                  <TrashIcon />
                  <span>{deleting ? 'Menghapus...' : 'Ya, Hapus'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
