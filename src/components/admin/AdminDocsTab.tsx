import React, { useCallback, useEffect, useState } from 'react';
import {
  createAdminDocumentation,
  deleteAdminDocumentation,
  fetchAdminDocumentation,
  updateAdminDocumentation,
} from '../../api';
import { DOC_CATEGORIES, formatTanggalID } from '../../data/schoolData';
import type { DocCategory, DocumentationItem } from '../../types';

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

  function handlePickFile(e: React.ChangeEvent<HTMLInputElement>) {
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
    if (picked.size > 5 * 1024 * 1024) {
      setFormErr('Ukuran foto maksimal 5 MB.');
      e.target.value = '';
      return;
    }
    setFormErr('');
    setFile(picked);
    setPreview(URL.createObjectURL(picked));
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
        <button type="button" className="btn btn-primary btn-sm" onClick={openCreate}>
          + Tambah Dokumentasi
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
          <button type="button" className="btn btn-primary btn-sm" onClick={() => void loadDocs()}>
            Coba Lagi
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="state-box" role="status">
          <h3>Belum ada dokumentasi</h3>
          <p>Klik tombol Tambah Dokumentasi untuk mengunggah foto kegiatan pertama.</p>
          <button type="button" className="btn btn-primary btn-sm" onClick={openCreate}>
            + Tambah Dokumentasi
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
                    className="btn btn-outline btn-sm"
                    onClick={() => openEdit(doc)}
                  >
                    Ubah
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => void handleToggleVisible(doc)}
                  >
                    {doc.is_visible === 0 ? 'Tampilkan' : 'Sembunyikan'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => setConfirmDelete(doc)}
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
              {formErr && (
                <div className="alert-banner alert-error" role="alert" style={{ marginBottom: 0 }}>
                  {formErr}
                </div>
              )}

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
                  <label htmlFor="doc-cat">Kategori<span className="req-star">*</span></label>
                  <select
                    id="doc-cat"
                    className="select"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as DocCategory)}
                  >
                    {DOC_CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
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
                <label htmlFor="doc-file">
                  {editing ? 'Ganti Foto (opsional)' : 'Unggah Foto'}
                  {!editing && <span className="req-star">*</span>}
                </label>
                <div className={`file-drop ${file ? 'has-file' : ''}`}>
                  <input
                    id="doc-file"
                    type="file"
                    accept=".jpg,.jpeg,.png,.webp"
                    onChange={handlePickFile}
                  />
                  {preview && (
                    <img
                      src={preview}
                      alt="Pratinjau foto dokumentasi"
                      width={240}
                      height={150}
                      style={{ width: 220, height: 138, objectFit: 'cover', borderRadius: 8 }}
                    />
                  )}
                  <span className="field-hint">Format JPG, PNG, atau WEBP (maks. 5 MB).</span>
                </div>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 18 }}>
                <label className="consent-row" htmlFor="doc-feat" style={{ marginBottom: 0 }}>
                  <input
                    id="doc-feat"
                    type="checkbox"
                    checked={isFeatured}
                    onChange={(e) => setIsFeatured(e.target.checked)}
                  />
                  <span>Jadikan sorotan utama (tampil di awal)</span>
                </label>
                <label className="consent-row" htmlFor="doc-vis" style={{ marginBottom: 0 }}>
                  <input
                    id="doc-vis"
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
                  {saving ? 'Menyimpan...' : editing ? 'Simpan Perubahan' : 'Unggah & Tampilkan'}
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
