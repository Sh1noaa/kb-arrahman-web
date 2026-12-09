import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { deleteAdminSpmb, fetchAdminSpmb, updateAdminSpmb } from '../../api';
import { formatDateTimeID, formatTanggalID, SPMB_STATUSES } from '../../data/schoolData';
import { CustomSelect, type CustomSelectOption } from '../CustomSelect';
import {
  DownloadIcon,
  EditIcon,
  ExternalIcon,
  EyeIcon,
  RefreshIcon,
  SaveIcon,
  SearchIcon,
  SPMB_STATUS_OPTIONS,
  TrashIcon,
} from './AdminOptions';
import type { SpmbRequestItem, SpmbStatus } from '../../types';

interface AdminSpmbTabProps {
  onNotify: (msg: string, type?: 'ok' | 'err') => void;
  onDataChanged: () => void;
  initialOpenId?: number | null;
  onClearInitialOpen?: () => void;
  initialStatusFilter?: string | null;
  onClearInitialFilter?: () => void;
  refreshTick?: number;
}

function statusClass(status: SpmbStatus): string {
  if (status === 'Diverifikasi') return 'status-chip status-diverifikasi';
  if (status === 'Diterima') return 'status-chip status-diterima';
  if (status === 'Ditolak') return 'status-chip status-ditolak';
  return 'status-chip status-menunggu';
}

function chipDotClass(status: string): string {
  if (status === 'Menunggu') return 'chip-dot chip-dot--wait';
  if (status === 'Diverifikasi') return 'chip-dot chip-dot--verify';
  if (status === 'Diterima') return 'chip-dot chip-dot--ok';
  if (status === 'Ditolak') return 'chip-dot chip-dot--no';
  return 'chip-dot chip-dot--all';
}

const FILE_FIELDS: Array<{ key: 'file_kk' | 'file_ktp_ortu'; label: string }> = [
  { key: 'file_kk', label: 'Fotocopy KK' },
  { key: 'file_ktp_ortu', label: 'Fotocopy KTP Orang Tua / Wali' },
];

interface EditBiodataDraft {
  nama_lengkap: string;
  nama_panggilan: string;
  tempat_lahir: string;
  tanggal_lahir: string;
  jenis_kelamin: string;
  agama: string;
  anak_ke: string;
  kewarganegaraan: string;
  alamat_lengkap: string;
  nama_ortu: string;
  tempat_lahir_ortu: string;
  tanggal_lahir_ortu: string;
  agama_ortu: string;
  no_hp_ortu: string;
  pekerjaan_ortu: string;
  pendidikan_ortu: string;
}

const GENDER_SELECT_OPTIONS: CustomSelectOption[] = [
  {
    value: 'Laki-laki',
    label: 'Laki-laki',
    accentBg: '#ddf1ff',
    accentColor: '#0d63ad',
    icon: <span style={{ fontWeight: 800, fontSize: '0.78rem' }}>L</span>,
  },
  {
    value: 'Perempuan',
    label: 'Perempuan',
    accentBg: '#ffe6ee',
    accentColor: '#b0244e',
    icon: <span style={{ fontWeight: 800, fontSize: '0.78rem' }}>P</span>,
  },
];

function draftFromItem(item: SpmbRequestItem): EditBiodataDraft {
  return {
    nama_lengkap: item.nama_lengkap || '',
    nama_panggilan: item.nama_panggilan || '',
    tempat_lahir: item.tempat_lahir || '',
    tanggal_lahir: item.tanggal_lahir || '',
    jenis_kelamin: item.jenis_kelamin || 'Laki-laki',
    agama: item.agama || 'Islam',
    anak_ke: String(item.anak_ke || 1),
    kewarganegaraan: item.kewarganegaraan || 'Indonesia',
    alamat_lengkap: item.alamat_lengkap || '',
    nama_ortu: item.nama_ortu || item.nama_ibu || item.nama_ayah || '',
    tempat_lahir_ortu: item.tempat_lahir_ortu || '',
    tanggal_lahir_ortu: item.tanggal_lahir_ortu || '',
    agama_ortu: item.agama_ortu || 'Islam',
    no_hp_ortu: item.no_hp_ortu || '',
    pekerjaan_ortu: item.pekerjaan_ortu || item.pekerjaan_ibu || item.pekerjaan_ayah || '',
    pendidikan_ortu: item.pendidikan_ortu || 'SMA / SMK / Sederajat',
  };
}

export function AdminSpmbTab({
  onNotify,
  onDataChanged,
  initialOpenId,
  onClearInitialOpen,
  initialStatusFilter,
  onClearInitialFilter,
  refreshTick = 0,
}: AdminSpmbTabProps) {
  const [items, setItems] = useState<SpmbRequestItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('Semua');
  const [yearFilter, setYearFilter] = useState<string>('Semua');
  const [search, setSearch] = useState('');

  const [selected, setSelected] = useState<SpmbRequestItem | null>(null);
  const [editingBio, setEditingBio] = useState(false);
  const [bioDraft, setBioDraft] = useState<EditBiodataDraft | null>(null);
  const [editStatus, setEditStatus] = useState<SpmbStatus>('Menunggu');
  const [editNote, setEditNote] = useState('');
  const [saving, setSaving] = useState(false);

  const [confirmDelete, setConfirmDelete] = useState<SpmbRequestItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const closeDetailRef = useRef<HTMLButtonElement>(null);

  const yearOptions = useMemo<CustomSelectOption[]>(() => {
    const currentYear = String(new Date().getFullYear());
    const years = new Set<string>([currentYear]);
    for (const it of items) {
      const y = String(it.created_at || '').slice(0, 4);
      if (/^\d{4}$/.test(y)) years.add(y);
    }
    const sorted = Array.from(years).sort((a, b) => b.localeCompare(a));
    return [
      {
        value: 'Semua',
        label: 'Semua Tahun',
        accentBg: '#eef3f8',
        accentColor: '#3f5368',
        icon: <span style={{ fontWeight: 800, fontSize: '0.72rem' }}>All</span>,
      },
      ...sorted.map((y) => ({
        value: y,
        label: `Tahun ${y}`,
        accentBg: '#ddf1ff',
        accentColor: '#0d63ad',
        icon: <span style={{ fontWeight: 800, fontSize: '0.7rem' }}>{y.slice(2)}</span>,
      })),
    ];
  }, [items]);

  const exportQueryString = useMemo(() => {
    const p = new URLSearchParams();
    if (statusFilter !== 'Semua') p.set('status', statusFilter);
    if (yearFilter !== 'Semua') p.set('year', yearFilter);
    if (search.trim()) p.set('q', search.trim());
    const qs = p.toString();
    return qs ? `?${qs}` : '';
  }, [statusFilter, yearFilter, search]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const list = await fetchAdminSpmb({
        status: statusFilter,
        year: yearFilter,
        q: search.trim(),
      });
      setItems(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data SPMB.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, yearFilter, search]);

  useEffect(() => {
    if (initialStatusFilter) {
      setStatusFilter(initialStatusFilter);
      onClearInitialFilter?.();
    }
  }, [initialStatusFilter, onClearInitialFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadData();
    }, 180);
    return () => clearTimeout(timer);
  }, [loadData, refreshTick]);

  useEffect(() => {
    if (initialOpenId && items.length > 0) {
      const found = items.find((i) => i.id === initialOpenId);
      if (found) {
        setSelected(found);
        setEditStatus(found.status);
        setEditNote(found.catatan_admin);
        onClearInitialOpen?.();
      }
    }
  }, [initialOpenId, items, onClearInitialOpen]);

  useEffect(() => {
    if (!selected && !confirmDelete) return;
    if (selected) closeDetailRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (confirmDelete) setConfirmDelete(null);
        else setSelected(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selected, confirmDelete]);

  function openDetail(item: SpmbRequestItem) {
    setSelected(item);
    setEditingBio(false);
    setBioDraft(draftFromItem(item));
    setEditStatus(item.status);
    setEditNote(item.catatan_admin);
  }

  async function handleSaveStatus(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    try {
      const payload =
        editingBio && bioDraft
          ? {
              status: editStatus,
              catatan_admin: editNote.trim(),
              ...bioDraft,
              anak_ke: Number(bioDraft.anak_ke) || 1,
            }
          : {
              status: editStatus,
              catatan_admin: editNote.trim(),
            };
      const res = await updateAdminSpmb(selected.id, payload);
      setSelected(res.item);
      setBioDraft(draftFromItem(res.item));
      setEditingBio(false);
      setItems((prev) => prev.map((it) => (it.id === res.item.id ? res.item : it)));
      onNotify(res.message, 'ok');
      onDataChanged();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal memperbarui data.', 'err');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!confirmDelete) return;
    setDeleting(true);
    try {
      await deleteAdminSpmb(confirmDelete.id);
      if (selected?.id === confirmDelete.id) setSelected(null);
      setConfirmDelete(null);
      onNotify('Data pendaftar SPMB berhasil dihapus.', 'ok');
      await loadData();
      onDataChanged();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal menghapus data.', 'err');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="panel-card">
      <div className="panel-card-head">
        <div>
          <h2>Permintaan Pendaftaran SPMB</h2>
          <p style={{ fontSize: '0.88rem', color: 'var(--ink-500)' }}>
            Tinjau biodata anak, periksa berkas KK &amp; KTP orang tua, dan ubah status verifikasi.
          </p>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <a
            href={`/api/admin/spmb/export/xlsx${exportQueryString}`}
            className="btn admin-btn-emerald btn-sm"
            download="Data-SPMB-KB-ArRahman.xlsx"
          >
            <DownloadIcon />
            <span>Unduh Excel</span>
          </a>
          <a
            href={`/api/admin/spmb/export/csv${exportQueryString}`}
            className="btn admin-btn-soft btn-sm"
            download="Data-SPMB-KB-ArRahman.csv"
          >
            <DownloadIcon />
            <span>CSV</span>
          </a>
        </div>
      </div>

      <div className="admin-filters-row">
        <label htmlFor="spmb-search" className="sr-only">
          Cari pendaftar SPMB
        </label>
        <div className="admin-search-wrap">
          <span className="admin-search-ico" aria-hidden="true">
            <SearchIcon />
          </span>
          <input
            id="spmb-search"
            type="search"
            className="input"
            placeholder="Cari kode, nama anak, ortu, atau HP..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="admin-year-filter">
          <span id="spmb-year-label" className="sr-only">
            Filter tahun pendaftaran
          </span>
          <CustomSelect
            id="spmb-year"
            labelId="spmb-year-label"
            value={yearFilter}
            options={yearOptions}
            onChange={setYearFilter}
          />
        </div>
        <div className="filter-chips" role="group" aria-label="Filter status SPMB">
          {['Semua', ...SPMB_STATUSES].map((st) => (
            <button
              key={st}
              type="button"
              className={`filter-chip ${statusFilter === st ? 'is-active' : ''}`}
              aria-pressed={statusFilter === st}
              onClick={() => setStatusFilter(st)}
            >
              <span className={chipDotClass(st)} aria-hidden="true" />
              <span>{st}</span>
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }} role="status" aria-busy="true">
          <div className="skeleton" style={{ height: 48 }} />
          <div className="skeleton" style={{ height: 48 }} />
          <div className="skeleton" style={{ height: 48 }} />
        </div>
      ) : error ? (
        <div className="state-box state-box--error" role="alert">
          <h3>Gagal memuat data SPMB</h3>
          <p>{error}</p>
          <button type="button" className="btn admin-btn-navy btn-sm" onClick={() => void loadData()}>
            <RefreshIcon />
            <span>Coba Lagi</span>
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="state-box" role="status">
          <h3>Belum ada pendaftar SPMB</h3>
          <p>
            {statusFilter !== 'Semua' || search.trim()
              ? 'Tidak ditemukan pendaftar yang cocok dengan filter pencarian.'
              : 'Data pendaftaran baru yang dikirim orang tua dari halaman utama akan muncul di sini.'}
          </p>
        </div>
      ) : (
        <div className="table-scroll">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Kode</th>
                <th>Calon Peserta Didik</th>
                <th>Umur</th>
                <th>Orang Tua &amp; HP</th>
                <th>Status</th>
                <th>Tanggal Kirim</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td><strong>{item.kode_pendaftaran}</strong></td>
                  <td>
                    <strong>{item.nama_lengkap}</strong>
                    <div style={{ fontSize: '0.8rem', color: 'var(--ink-500)' }}>
                      {item.jenis_kelamin} | Panggilan: {item.nama_panggilan}
                    </div>
                  </td>
                  <td>{item.umur_tahun} thn {item.umur_bulan} bln</td>
                  <td>
                    <div>{item.nama_ortu || [item.nama_ibu, item.nama_ayah].filter(Boolean).join(' / ') || '-'}</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--ink-500)' }}>{item.no_hp_ortu}</div>
                  </td>
                  <td>
                    <span className={statusClass(item.status)}>{item.status}</span>
                  </td>
                  <td style={{ fontSize: '0.82rem', color: 'var(--ink-500)' }}>
                    {formatDateTimeID(item.created_at)}
                  </td>
                  <td>
                    <div className="table-actions">
                      <button
                        type="button"
                        className="btn admin-btn-sky btn-sm"
                        onClick={() => openDetail(item)}
                      >
                        <EyeIcon />
                        <span>Detail</span>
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
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Detail & Verification Dialog */}
      {selected && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="spmb-detail-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelected(null);
          }}
        >
          <div className="admin-dialog">
            <div className="admin-dialog-head">
              <div>
                <h3 id="spmb-detail-title">
                  Detail Pendaftar: {selected.nama_lengkap}
                </h3>
                <span style={{ fontSize: '0.84rem', color: 'var(--ink-500)', fontWeight: 700 }}>
                  {selected.kode_pendaftaran} | Dikirim {formatDateTimeID(selected.created_at)}
                </span>
              </div>
              <button
                ref={closeDetailRef}
                type="button"
                className="icon-close-btn"
                aria-label="Tutup detail pendaftar"
                onClick={() => setSelected(null)}
              >
                <span aria-hidden="true">✕</span>
              </button>
            </div>

            <div className="admin-dialog-body">
              <div className="admin-detail-toolbar">
                <span className={statusClass(selected.status)}>{selected.status}</span>
                <button
                  type="button"
                  className={`btn btn-sm ${editingBio ? 'admin-btn-soft' : 'admin-btn-sky'}`}
                  onClick={() => {
                    if (!editingBio) setBioDraft(draftFromItem(selected));
                    setEditingBio((prev) => !prev);
                  }}
                >
                  <EditIcon />
                  <span>{editingBio ? 'Batal Edit Biodata' : 'Edit Biodata'}</span>
                </button>
              </div>

              {editingBio && bioDraft ? (
                <div className="admin-bio-edit-box">
                  <section>
                    <h4 style={{ marginBottom: 10 }}>A. Ubah Identitas Peserta Didik</h4>
                    <div className="form-grid form-grid--2">
                      <div className="field">
                        <label htmlFor="eb-nama">Nama Lengkap</label>
                        <input
                          id="eb-nama"
                          type="text"
                          className="input"
                          value={bioDraft.nama_lengkap}
                          onChange={(e) => setBioDraft({ ...bioDraft, nama_lengkap: e.target.value })}
                        />
                      </div>
                      <div className="field">
                        <label htmlFor="eb-panggil">Nama Panggilan</label>
                        <input
                          id="eb-panggil"
                          type="text"
                          className="input"
                          value={bioDraft.nama_panggilan}
                          onChange={(e) => setBioDraft({ ...bioDraft, nama_panggilan: e.target.value })}
                        />
                      </div>
                      <div className="field">
                        <label htmlFor="eb-tmpl">Tempat Lahir</label>
                        <input
                          id="eb-tmpl"
                          type="text"
                          className="input"
                          value={bioDraft.tempat_lahir}
                          onChange={(e) => setBioDraft({ ...bioDraft, tempat_lahir: e.target.value })}
                        />
                      </div>
                      <div className="field">
                        <label htmlFor="eb-tgll">Tanggal Lahir</label>
                        <input
                          id="eb-tgll"
                          type="date"
                          className="input"
                          value={bioDraft.tanggal_lahir}
                          onChange={(e) => setBioDraft({ ...bioDraft, tanggal_lahir: e.target.value })}
                        />
                      </div>
                      <div className="field">
                        <span id="eb-jk-lbl" className="field-label-text">Jenis Kelamin</span>
                        <CustomSelect
                          id="eb-jk"
                          labelId="eb-jk-lbl"
                          value={bioDraft.jenis_kelamin}
                          options={GENDER_SELECT_OPTIONS}
                          onChange={(val) => setBioDraft({ ...bioDraft, jenis_kelamin: val })}
                        />
                      </div>
                      <div className="field">
                        <label htmlFor="eb-agama">Agama</label>
                        <input
                          id="eb-agama"
                          type="text"
                          className="input"
                          value={bioDraft.agama}
                          onChange={(e) => setBioDraft({ ...bioDraft, agama: e.target.value })}
                        />
                      </div>
                      <div className="field">
                        <label htmlFor="eb-anakke">Anak Ke-</label>
                        <input
                          id="eb-anakke"
                          type="number"
                          min={1}
                          max={20}
                          className="input"
                          value={bioDraft.anak_ke}
                          onChange={(e) => setBioDraft({ ...bioDraft, anak_ke: e.target.value })}
                        />
                      </div>
                      <div className="field">
                        <label htmlFor="eb-wni">Kewarganegaraan</label>
                        <input
                          id="eb-wni"
                          type="text"
                          className="input"
                          value={bioDraft.kewarganegaraan}
                          onChange={(e) => setBioDraft({ ...bioDraft, kewarganegaraan: e.target.value })}
                        />
                      </div>
                      <div className="field field--full">
                        <label htmlFor="eb-alamat">Alamat Rumah</label>
                        <textarea
                          id="eb-alamat"
                          className="textarea"
                          value={bioDraft.alamat_lengkap}
                          onChange={(e) => setBioDraft({ ...bioDraft, alamat_lengkap: e.target.value })}
                        />
                      </div>
                    </div>
                  </section>

                  <section>
                    <h4 style={{ marginBottom: 10 }}>B. Ubah Identitas Orang Tua / Wali</h4>
                    <div className="form-grid form-grid--2">
                      <div className="field">
                        <label htmlFor="eb-ortu">Nama Orang Tua / Wali</label>
                        <input
                          id="eb-ortu"
                          type="text"
                          className="input"
                          value={bioDraft.nama_ortu}
                          onChange={(e) => setBioDraft({ ...bioDraft, nama_ortu: e.target.value })}
                        />
                      </div>
                      <div className="field">
                        <label htmlFor="eb-hp">Nomor Telepon / WA</label>
                        <input
                          id="eb-hp"
                          type="tel"
                          className="input num-tabular"
                          value={bioDraft.no_hp_ortu}
                          onChange={(e) => setBioDraft({ ...bioDraft, no_hp_ortu: e.target.value })}
                        />
                      </div>
                      <div className="field">
                        <label htmlFor="eb-tmpo">Tempat Lahir Ortu</label>
                        <input
                          id="eb-tmpo"
                          type="text"
                          className="input"
                          value={bioDraft.tempat_lahir_ortu}
                          onChange={(e) => setBioDraft({ ...bioDraft, tempat_lahir_ortu: e.target.value })}
                        />
                      </div>
                      <div className="field">
                        <label htmlFor="eb-tglo">Tanggal Lahir Ortu</label>
                        <input
                          id="eb-tglo"
                          type="date"
                          className="input"
                          value={bioDraft.tanggal_lahir_ortu}
                          onChange={(e) => setBioDraft({ ...bioDraft, tanggal_lahir_ortu: e.target.value })}
                        />
                      </div>
                      <div className="field">
                        <label htmlFor="eb-pekerjaan">Pekerjaan</label>
                        <input
                          id="eb-pekerjaan"
                          type="text"
                          className="input"
                          value={bioDraft.pekerjaan_ortu}
                          onChange={(e) => setBioDraft({ ...bioDraft, pekerjaan_ortu: e.target.value })}
                        />
                      </div>
                      <div className="field">
                        <label htmlFor="eb-pendidikan">Pendidikan Terakhir</label>
                        <input
                          id="eb-pendidikan"
                          type="text"
                          className="input"
                          value={bioDraft.pendidikan_ortu}
                          onChange={(e) => setBioDraft({ ...bioDraft, pendidikan_ortu: e.target.value })}
                        />
                      </div>
                    </div>
                  </section>
                  <p className="field-hint">
                    Klik <strong>Simpan Perubahan</strong> di bagian bawah untuk menyimpan perbaikan biodata ini.
                  </p>
                </div>
              ) : (
                <>
                  <section>
                    <h4 style={{ marginBottom: 10 }}>A. Identitas Peserta Didik</h4>
                    <div className="detail-grid">
                      <div className="detail-item"><span>Nama Lengkap</span><strong>{selected.nama_lengkap}</strong></div>
                      <div className="detail-item"><span>Nama Panggilan</span><strong>{selected.nama_panggilan}</strong></div>
                      <div className="detail-item"><span>Tempat, Tgl Lahir</span><strong>{selected.tempat_lahir}, {formatTanggalID(selected.tanggal_lahir)}</strong></div>
                      <div className="detail-item"><span>Jenis Kelamin</span><strong>{selected.jenis_kelamin}</strong></div>
                      <div className="detail-item"><span>Agama</span><strong>{selected.agama}</strong></div>
                      <div className="detail-item"><span>Anak Ke-</span><strong>Anak ke-{selected.anak_ke}</strong></div>
                      <div className="detail-item"><span>Kewarganegaraan</span><strong>{selected.kewarganegaraan || 'Indonesia'}</strong></div>
                      <div className="detail-item" style={{ gridColumn: '1 / -1' }}>
                        <span>Alamat Rumah</span>
                        <strong>{selected.alamat_lengkap}</strong>
                      </div>
                    </div>
                  </section>

                  <section>
                    <h4 style={{ marginBottom: 10 }}>B. Identitas Orang Tua / Wali</h4>
                    <div className="detail-grid">
                      <div className="detail-item"><span>Nama Lengkap</span><strong>{selected.nama_ortu || selected.nama_ibu || selected.nama_ayah || '-'}</strong></div>
                      <div className="detail-item">
                        <span>Tempat, Tgl Lahir</span>
                        <strong>
                          {selected.tempat_lahir_ortu || selected.tanggal_lahir_ortu
                            ? `${selected.tempat_lahir_ortu || '-'}, ${formatTanggalID(selected.tanggal_lahir_ortu)}`
                            : '-'}
                        </strong>
                      </div>
                      <div className="detail-item"><span>Agama</span><strong>{selected.agama_ortu || '-'}</strong></div>
                      <div className="detail-item"><span>Nomor Telepon</span><strong>{selected.no_hp_ortu}</strong></div>
                      <div className="detail-item"><span>Pekerjaan</span><strong>{selected.pekerjaan_ortu || selected.pekerjaan_ibu || selected.pekerjaan_ayah || '-'}</strong></div>
                      <div className="detail-item"><span>Pendidikan Terakhir</span><strong>{selected.pendidikan_ortu || '-'}</strong></div>
                    </div>
                  </section>
                </>
              )}

              <section>
                <h4 style={{ marginBottom: 10 }}>Berkas Unggahan (Privat Admin)</h4>
                <div className="spmb-docs-grid">
                  {FILE_FIELDS.map(({ key, label }) => {
                    const fname = selected[key];
                    const isPdf = fname.toLowerCase().endsWith('.pdf');
                    const url = `/api/admin/spmb/${selected.id}/file/${key}`;
                    return (
                      <div key={key} className="spmb-doc-tile">
                        <strong style={{ fontSize: '0.84rem' }}>{label}</strong>
                        {fname ? (
                          <>
                            <div className="spmb-doc-preview">
                              {isPdf ? (
                                <span>Dokumen PDF</span>
                              ) : (
                                <img src={url} alt={label} width={240} height={180} />
                              )}
                            </div>
                            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                              <a
                                href={url}
                                target="_blank"
                                rel="noreferrer"
                                className="btn admin-btn-soft btn-sm"
                                style={{ flex: 1 }}
                              >
                                <ExternalIcon />
                                <span>Buka</span>
                              </a>
                              <a
                                href={`${url}?download=1`}
                                className="btn admin-btn-sky btn-sm"
                                style={{ flex: 1 }}
                              >
                                <DownloadIcon />
                                <span>Unduh</span>
                              </a>
                            </div>
                          </>
                        ) : (
                          <div className="spmb-doc-preview" style={{ color: 'var(--ink-500)' }}>
                            Tidak diunggah
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>

              <form onSubmit={handleSaveStatus} className="admin-status-panel">
                <h4>Perbarui Status Verifikasi</h4>
                <div className="form-grid form-grid--2">
                  <div className="field">
                    <span id="detail-status-label" className="field-label-text">
                      Status Pendaftaran
                    </span>
                    <CustomSelect
                      id="detail-status"
                      labelId="detail-status-label"
                      value={editStatus}
                      options={SPMB_STATUS_OPTIONS}
                      direction="up"
                      onChange={(val) => setEditStatus(val as SpmbStatus)}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="detail-note">Catatan untuk Orang Tua (terlihat saat cek kode)</label>
                    <input
                      id="detail-note"
                      type="text"
                      className="input"
                      placeholder="Contoh: Berkas lengkap, silakan daftar ulang hari Senin"
                      value={editNote}
                      onChange={(e) => setEditNote(e.target.value)}
                    />
                  </div>
                </div>
                <div className="admin-dialog-actions admin-dialog-actions--split">
                  <button
                    type="button"
                    className="btn admin-btn-danger btn-sm"
                    onClick={() => setConfirmDelete(selected)}
                  >
                    <TrashIcon />
                    <span>Hapus Pendaftar</span>
                  </button>
                  <button type="submit" className="btn admin-btn-navy btn-sm" disabled={saving}>
                    <SaveIcon />
                    <span>{saving ? 'Menyimpan...' : 'Simpan Perubahan'}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {confirmDelete && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="del-spmb-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setConfirmDelete(null);
          }}
        >
          <div className="admin-dialog admin-dialog--sm">
            <div className="admin-dialog-head">
              <h3 id="del-spmb-title">Konfirmasi Hapus</h3>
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
                Hapus permanen data SPMB <strong>{confirmDelete.nama_lengkap}</strong> (
                {confirmDelete.kode_pendaftaran}) beserta seluruh berkas KK/KTP yang diunggah?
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
