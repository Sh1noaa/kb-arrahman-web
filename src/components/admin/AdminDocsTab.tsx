import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  createAdminDocumentation,
  deleteAdminDocumentation,
  fetchAdminDocumentation,
  updateAdminDocumentation,
} from '../../api';
import { formatTanggalID } from '../../data/schoolData';
import { compressImageIfNeeded } from '../../utils/compressImage';
import { CustomSelect } from '../CustomSelect';
import {
  CheckMiniIcon,
  DOC_CATEGORY_OPTIONS,
  EditIcon,
  EyeIcon,
  EyeOffIcon,
  PlusIcon,
  RefreshIcon,
  SaveIcon,
  TrashIcon,
  UploadImageIcon,
} from './AdminOptions';
import type { DocCategory, DocumentationItem } from '../../types';

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

interface AdminDocsTabProps {
  onNotify: (msg: string, type?: 'ok' | 'err') => void;
  onDataChanged: () => void;
}

function describeAdaptiveLayout(visibleCount: number): string {
  if (visibleCount === 0) return 'Mode kosong: menampilkan pesan informasi ramah di landing page.';
  if (visibleCount === 1) return '1 foto aktif: tampil sebagai kartu sorotan horizontal penuh.';
  if (visibleCount === 2) return '2 foto aktif: tampil sebagai grid 2 kolom seimbang.';
  if (visibleCount === 3) return '3 foto aktif: 1 foto sorotan besar di kiri + 2 foto tersusun di kanan.';
  if (visibleCount === 4) return '4 foto aktif: mosaik asimetris 2x2 (lebar-ringkas, ringkas-lebar).';
  return `${visibleCount} foto aktif: grid 3 kolom adaptif dengan foto pertama diperbesar (sorotan).`;
}

export function AdminDocsTab({ onNotify, onDataChanged }: AdminDocsTabProps) {
  const [items, setItems] = useState<DocumentationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<DocumentationItem | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<DocCategory>('Kegiatan Belajar');
  const [activityDate, setActivityDate] = useState('');
  const [isFeatured, setIsFeatured] = useState(false);
  const [isVisible, setIsVisible] = useState(true);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState('');
  const [saving, setSaving] = useState(false);
  const [formErr, setFormErr] = useState('');

  const [confirmDelete, setConfirmDelete] = useState<DocumentationItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadDocs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const list = await fetchAdminDocumentation();
      setItems(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat dokumentasi.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDocs();
  }, [loadDocs]);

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
    setDescription('');
    setCategory('Kegiatan Belajar');
    setActivityDate('');
    setIsFeatured(false);
    setIsVisible(true);
    setFile(null);
    setPreview('');
    setFormErr('');
    setModalOpen(true);
  }

  function openEdit(item: DocumentationItem) {
    setEditing(item);
    setTitle(item.title);
    setDescription(item.description);
    setCategory(item.category);
    setActivityDate(item.activity_date || '');
    setIsFeatured(Boolean(item.is_featured));
    setIsVisible(item.is_visible !== 0);
    setFile(null);
    setPreview(item.image_url);
    setFormErr('');
    setModalOpen(true);
  }

  async function handlePickFile(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = e.target.files?.[0] || null;
    if (preview.startsWith('blob:')) URL.revokeObjectURL(preview);
    if (!picked) {
      setFile(null);
      setPreview(editing?.image_url || '');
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
    setFile(processed);
    setPreview(URL.createObjectURL(processed));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormErr('');
    if (title.trim().length < 3) {
      setFormErr('Judul dokumentasi minimal 3 karakter.');
      return;
    }
    if (!editing && !file) {
      setFormErr('Pilih foto dokumentasi yang ingin diunggah.');
      return;
    }

    const fd = new FormData();
    fd.append('title', title.trim());
    fd.append('description', description.trim());
    fd.append('category', category);
    fd.append('activity_date', activityDate);
    fd.append('is_featured', isFeatured ? '1' : '0');
    fd.append('is_visible', isVisible ? '1' : '0');
    if (file) fd.append('image', file);

    setSaving(true);
    try {
      const res = editing
        ? await updateAdminDocumentation(editing.id, fd)
        : await createAdminDocumentation(fd);
      setModalOpen(false);
      onNotify(res.message, 'ok');
      await loadDocs();
      onDataChanged();
    } catch (err) {
      setFormErr(err instanceof Error ? err.message : 'Gagal menyimpan dokumentasi.');
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleVisible(item: DocumentationItem) {
    const fd = new FormData();
    fd.append('is_visible', item.is_visible === 0 ? '1' : '0');
    try {
      await updateAdminDocumentation(item.id, fd);
      onNotify(
        item.is_visible === 0
          ? 'Foto kembali ditampilkan di halaman utama.'
          : 'Foto disembunyikan dari halaman utama.',
        'ok'
      );
      await loadDocs();
      onDataChanged();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal mengubah status tampil.', 'err');
    }
  }

  async function handleDelete() {
    if (!confirmDelete) return;
    setDeleting(true);
    try {
      await deleteAdminDocumentation(confirmDelete.id);
      setConfirmDelete(null);
      onNotify('Dokumentasi berhasil dihapus.', 'ok');
      await loadDocs();
      onDataChanged();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal menghapus dokumentasi.', 'err');
    } finally {
      setDeleting(false);
    }
  }

  const visibleCount = items.filter((i) => i.is_visible !== 0).length;

  return (
    <div className="panel-card">
      <div className="panel-card-head">
        <div>
          <h2>Kelola Dokumentasi Galeri</h2>
          <p style={{ fontSize: '0.88rem', color: 'var(--ink-500)' }}>
            Tambahkan foto kegiatan baru. Desain galeri di halaman pengunjung otomatis menyesuaikan
            jumlah foto aktif.
          </p>
        </div>
        <button type="button" className="btn admin-btn-sun btn-sm" onClick={openCreate}>
          <PlusIcon />
          <span>Tambah Dokumentasi</span>
        </button>
      </div>

      <div className="layout-hint-banner" style={{ marginBottom: 18 }}>
        <span>
          <strong>Pratinjau Tata Letak Adaptif:</strong> {describeAdaptiveLayout(visibleCount)}
        </span>
        <span style={{ fontSize: '0.82rem', fontWeight: 800, color: 'var(--sky-600)' }}>
          {visibleCount} tampil / {items.length} total
        </span>
      </div>

      {loading ? (
        <div className="admin-media-grid" role="status" aria-busy="true">
          <div className="skeleton" style={{ height: 280 }} />
          <div className="skeleton" style={{ height: 280 }} />
        </div>
      ) : error ? (
        <div className="state-box state-box--error" role="alert">
          <h3>Gagal memuat dokumentasi</h3>
          <p>{error}</p>
          <button type="button" className="btn admin-btn-navy btn-sm" onClick={() => void loadDocs()}>
            <RefreshIcon />
            <span>Coba Lagi</span>
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="state-box" role="status">
          <h3>Belum ada dokumentasi</h3>
          <p>Klik tombol Tambah Dokumentasi untuk mengunggah foto kegiatan pertama.</p>
          <button type="button" className="btn admin-btn-sun btn-sm" onClick={openCreate}>
            <PlusIcon />
            <span>Tambah Dokumentasi</span>
          </button>
        </div>
      ) : (
        <div className="admin-media-grid">
          {items.map((doc) => (
            <article
              key={doc.id}
              className={`admin-media-card ${doc.is_visible === 0 ? 'is-hidden' : ''}`}
            >
              <div className="admin-media-thumb">
                <img src={doc.image_url} alt={doc.title} width={480} height={300} />
              </div>
              <div className="admin-media-body">
                <div className="doc-card-meta">
                  <span className="doc-cat-tag">{doc.category}</span>
                  {Boolean(doc.is_featured) && <span className="doc-featured-tag">Sorotan</span>}
                  {doc.is_visible === 0 && (
                    <span className="prestasi-badge-draft">Disembunyikan</span>
                  )}
                </div>
                <h3>{doc.title}</h3>
                {doc.activity_date && (
                  <span className="doc-date" style={{ fontSize: '0.78rem' }}>
                    {formatTanggalID(doc.activity_date)}
                  </span>
                )}
                {doc.description && <p>{doc.description}</p>}
                <div className="admin-media-foot">
                  <button
                    type="button"
                    className="btn admin-btn-sky btn-sm"
                    onClick={() => openEdit(doc)}
                  >
                    <EditIcon />
                    <span>Ubah</span>
                  </button>
                  <button
                    type="button"
                    className="btn admin-btn-soft btn-sm"
                    onClick={() => void handleToggleVisible(doc)}
                  >
                    {doc.is_visible === 0 ? <EyeIcon /> : <EyeOffIcon />}
                    <span>{doc.is_visible === 0 ? 'Tampilkan' : 'Sembunyikan'}</span>
                  </button>
                  <button
                    type="button"
                    className="btn admin-btn-danger btn-sm"
                    onClick={() => setConfirmDelete(doc)}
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
          aria-labelledby="doc-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalOpen(false);
          }}
        >
          <div className="admin-dialog" style={{ width: 'min(580px, 100%)' }}>
            <div className="admin-dialog-head">
              <h3 id="doc-modal-title">
                {editing ? 'Ubah Dokumentasi' : 'Tambah Dokumentasi Baru'}
              </h3>
              <button
                type="button"
                className="icon-close-btn"
                aria-label="Tutup formulir dokumentasi"
                onClick={() => setModalOpen(false)}
              >
                <span aria-hidden="true">✕</span>
              </button>
            </div>
            <form className="admin-dialog-body" onSubmit={handleSubmit} noValidate>
              <div className="field">
                <label htmlFor="doc-title">Judul Foto<span className="req-star">*</span></label>
                <input
                  id="doc-title"
                  type="text"
                  required
                  className="input"
                  placeholder="Contoh: Kegiatan Mewarnai Tema Alam"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>

              <div className="form-grid form-grid--2">
                <div className="field">
                  <span id="doc-cat-label" className="field-label-text">
                    Kategori<span className="req-star">*</span>
                  </span>
                  <CustomSelect
                    id="doc-cat"
                    labelId="doc-cat-label"
                    value={category}
                    options={DOC_CATEGORY_OPTIONS}
                    onChange={(val) => setCategory(val as DocCategory)}
                  />
                </div>
                <div className="field">
                  <label htmlFor="doc-date">Tanggal Kegiatan (opsional)</label>
                  <input
                    id="doc-date"
                    type="date"
                    className="input"
                    value={activityDate}
                    onChange={(e) => setActivityDate(e.target.value)}
                  />
                </div>
              </div>

              <div className="field">
                <label htmlFor="doc-desc">Deskripsi Singkat</label>
                <textarea
                  id="doc-desc"
                  className="textarea"
                  placeholder="Ceritakan momen kegiatan secara singkat..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <div className="field">
                <span className="field-label-text">
                  {editing ? 'Ganti Foto (opsional)' : 'Unggah Foto'}
                  {!editing && <span className="req-star">*</span>}
                </span>
                <div className={`file-drop admin-upload-drop ${file || preview ? 'has-file' : ''}`}>
                  <input
                    ref={fileInputRef}
                    id="doc-file"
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
                              ? 'Foto saat ini terpasang'
                              : 'Pilih Foto Dokumentasi'}
                        </strong>
                        <span className="field-hint">
                          {file
                            ? `${formatBytes(file.size)} · Siap diunggah ke galeri`
                            : 'Format JPG, PNG, atau WEBP (dikompres otomatis jika besar)'}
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
                        alt="Pratinjau foto dokumentasi"
                        width={220}
                        height={138}
                        className="admin-upload-preview-img"
                      />
                      {file && (
                        <button
                          type="button"
                          className="file-clear-btn"
                          onClick={() => {
                            if (preview.startsWith('blob:')) URL.revokeObjectURL(preview);
                            setFile(null);
                            setPreview(editing?.image_url || '');
                            if (fileInputRef.current) fileInputRef.current.value = '';
                          }}
                        >
                          Batalkan foto baru
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className="admin-check-grid">
                <label className="consent-row admin-check-card" htmlFor="doc-feat">
                  <input
                    id="doc-feat"
                    type="checkbox"
                    checked={isFeatured}
                    onChange={(e) => setIsFeatured(e.target.checked)}
                  />
                  <span className="admin-check-copy">
                    <strong>Jadikan sorotan utama</strong>
                    <small>Tampil di posisi awal galeri publik</small>
                  </span>
                </label>
                <label className="consent-row admin-check-card" htmlFor="doc-vis">
                  <input
                    id="doc-vis"
                    type="checkbox"
                    checked={isVisible}
                    onChange={(e) => setIsVisible(e.target.checked)}
                  />
                  <span className="admin-check-copy">
                    <strong>Tampilkan di website</strong>
                    <small>Nonaktifkan jika ingin disimpan sebagai arsip</small>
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
                  <span>{saving ? 'Menyimpan...' : editing ? 'Simpan Perubahan' : 'Unggah & Tampilkan'}</span>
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
          aria-labelledby="del-doc-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setConfirmDelete(null);
          }}
        >
          <div className="admin-dialog admin-dialog--sm">
            <div className="admin-dialog-head">
              <h3 id="del-doc-title">Hapus Dokumentasi</h3>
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
              <p>
                Hapus foto <strong>{confirmDelete.title}</strong> dari galeri?
              </p>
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
