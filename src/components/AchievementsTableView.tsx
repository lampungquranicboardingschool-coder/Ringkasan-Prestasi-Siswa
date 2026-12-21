import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Download,
  Edit3,
  Eye,
  FileWarning,
  Plus,
  Printer,
  Search,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { SchoolLetterhead } from './SchoolLetterhead';
import {
  deleteAchievement,
  getAchievementLogs,
  getAchievementMedia,
  updateHomeroomNote,
  verifyAchievement,
} from '../services/sipresData';
import {
  AWARD_TYPES,
  COMPETITION_LEVELS,
  STATUS_COLORS,
  STATUS_LABELS,
  type Achievement,
  type AchievementLog,
  type AchievementMedia,
  type AchievementStatus,
  type Category,
  type SchoolSettings,
  type UserProfile,
} from '../types/sipres';
import {
  exportAchievementsToExcel,
  formatIndonesianDate,
  formatNumber,
  formatTimestamp,
  sanitizeUrl,
} from '../utils/formatters';

interface AchievementsTableViewProps {
  mode: 'all' | 'verification';
  user: UserProfile;
  effectiveRole: UserProfile['role'];
  achievements: Achievement[];
  categories: Category[];
  schoolSettings: SchoolSettings;
  activeYear: string;
  years: string[];
  onRefresh: () => Promise<void>;
  onOpenNew: () => void;
  onOpenEdit: (a: Achievement) => void;
}

export function AchievementsTableView({
  mode,
  user,
  effectiveRole,
  achievements,
  categories,
  schoolSettings,
  activeYear,
  years,
  onRefresh,
  onOpenNew,
  onOpenEdit,
}: AchievementsTableViewProps) {
  const [search, setSearch] = useState('');
  const [yearFilter, setYearFilter] = useState(activeYear);
  const [classFilter, setClassFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [levelFilter, setLevelFilter] = useState('all');
  const [awardFilter, setAwardFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<string>(
    mode === 'verification' ? 'pending' : 'all'
  );

  // Review modal state
  const [selected, setSelected] = useState<Achievement | null>(null);
  const [reviewLogs, setReviewLogs] = useState<AchievementLog[]>([]);
  const [reviewMedia, setReviewMedia] = useState<AchievementMedia | null>(null);
  const [verifyNote, setVerifyNote] = useState('');
  const [publishPublic, setPublishPublic] = useState(true);
  const [homeroomNoteInput, setHomeroomNoteInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState('');

  const canVerify = effectiveRole === 'super_admin' || effectiveRole === 'operator';
  const canDelete = effectiveRole === 'super_admin';
  const isWaliKelas = effectiveRole === 'wali_kelas';

  const classes = useMemo(() => {
    const s = new Set<string>(achievements.map((a) => a.primaryStudentClass).filter(Boolean));
    return Array.from(s).sort();
  }, [achievements]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return achievements.filter((a) => {
      if (yearFilter !== 'all' && a.academicYear !== yearFilter) return false;
      if (classFilter !== 'all' && a.primaryStudentClass !== classFilter) return false;
      if (categoryFilter !== 'all' && a.categoryId !== categoryFilter) return false;
      if (levelFilter !== 'all' && a.level !== levelFilter) return false;
      if (awardFilter !== 'all' && a.award !== awardFilter) return false;
      if (statusFilter !== 'all' && a.status !== statusFilter) return false;
      if (!q) return true;
      return (
        a.title.toLowerCase().includes(q) ||
        a.primaryStudentName.toLowerCase().includes(q) ||
        a.participantsSummary.some((p) => p.toLowerCase().includes(q)) ||
        a.organizer.toLowerCase().includes(q)
      );
    });
  }, [achievements, yearFilter, classFilter, categoryFilter, levelFilter, awardFilter, statusFilter, search]);

  const openReview = async (a: Achievement) => {
    setSelected(a);
    setVerifyNote(a.verificationNote || '');
    setPublishPublic(a.status === 'approved' ? a.isPublic : true);
    setHomeroomNoteInput(a.homeroomNote || '');
    setReviewLogs([]);
    setReviewMedia(null);
    const [logs, media] = await Promise.all([
      getAchievementLogs(a.id),
      a.hasCertificateUpload || a.hasPhotoUpload ? getAchievementMedia(a.id) : Promise.resolve(null),
    ]);
    setReviewLogs(logs);
    setReviewMedia(media);
  };

  const handleVerify = async (nextStatus: AchievementStatus) => {
    if (!selected) return;
    setSubmitting(true);
    try {
      await verifyAchievement(selected, nextStatus, publishPublic, verifyNote, user);
      setFeedback(`Status "${selected.title}" diperbarui menjadi ${STATUS_LABELS[nextStatus]}.`);
      setSelected(null);
      await onRefresh();
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveHomeroomNote = async () => {
    if (!selected) return;
    setSubmitting(true);
    try {
      await updateHomeroomNote(selected.id, homeroomNoteInput, user);
      setFeedback('Catatan wali kelas berhasil disimpan.');
      setSelected(null);
      await onRefresh();
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (a: Achievement) => {
    if (!confirm(`Hapus prestasi "${a.title}"?`)) return;
    await deleteAchievement(a.id, user);
    setFeedback('Prestasi berhasil dihapus.');
    await onRefresh();
  };

  const pendingCount = achievements.filter((a) => a.status === 'pending').length;

  return (
    <div className="space-y-6 animate-sipres-fade print-container">
      {/* Header */}
      <div className="no-print flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#0B2A4A]">
            {mode === 'verification'
              ? 'Verifikasi Prestasi Siswa'
              : 'Rekapitulasi Prestasi Siswa'}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {mode === 'verification'
              ? `${pendingCount} pengajuan menunggu pemeriksaan kelengkapan dokumen dan sertifikat.`
              : `Menampilkan ${filtered.length} catatan prestasi dari total ${achievements.length}.`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => exportAchievementsToExcel(filtered)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0B2A4A] bg-white border border-slate-200 hover:bg-slate-50 rounded-lg cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export Excel
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0B2A4A] bg-white border border-slate-200 hover:bg-slate-50 rounded-lg cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Cetak PDF
          </button>
          <button
            type="button"
            onClick={onOpenNew}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0B2A4A] hover:bg-[#133E68] rounded-lg cursor-pointer"
          >
            <Plus className="w-4 h-4 text-[#E2B84A]" />
            Input Prestasi
          </button>
        </div>
      </div>

      {/* Print letterhead */}
      <SchoolLetterhead
        settings={schoolSettings}
        documentTitle="REKAPITULASI PRESTASI SISWA"
        subtitle={`Tahun Ajaran: ${yearFilter === 'all' ? 'Seluruh Periode' : yearFilter} · Dicetak ${formatIndonesianDate(new Date().toISOString())}`}
      />

      {feedback && (
        <div className="no-print px-4 py-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center justify-between">
          <span>{feedback}</span>
          <button type="button" onClick={() => setFeedback('')} className="cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Status Segmented Control for Verification mode */}
      {mode === 'verification' && (
        <div className="no-print flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg w-fit">
          {[
            { id: 'pending', label: 'Menunggu' },
            { id: 'revision', label: 'Perlu Perbaikan' },
            { id: 'approved', label: 'Disetujui' },
            { id: 'rejected', label: 'Ditolak' },
            { id: 'all', label: 'Semua' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                statusFilter === tab.id
                  ? 'bg-white text-[#0B2A4A] shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      {/* Multi-Filter Bar */}
      <div className="no-print bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
        <div className="lg:col-span-2 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari siswa, perlombaan..."
            className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg"
          />
        </div>
        <select value={yearFilter} onChange={(e) => setYearFilter(e.target.value)} className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white">
          <option value="all">Semua Tahun</option>
          {years.map((y) => <option key={y} value={y}>{y}</option>)}
        </select>
        <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white">
          <option value="all">Semua Kategori</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select value={levelFilter} onChange={(e) => setLevelFilter(e.target.value)} className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white">
          <option value="all">Semua Tingkat</option>
          {COMPETITION_LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
        </select>
        <select value={classFilter} onChange={(e) => setClassFilter(e.target.value)} className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white">
          <option value="all">Semua Kelas</option>
          {classes.map((k) => <option key={k} value={k}>{k}</option>)}
        </select>
        {mode === 'all' && (
          <>
            <select value={awardFilter} onChange={(e) => setAwardFilter(e.target.value)} className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white">
              <option value="all">Semua Peringkat</option>
              {AWARD_TYPES.map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white">
              <option value="all">Semua Status</option>
              {Object.entries(STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </>
        )}
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-3">No</th>
                <th className="py-3 px-3">Siswa &amp; Kelas</th>
                <th className="py-3 px-3">Nama Perlombaan</th>
                <th className="py-3 px-3">Kategori</th>
                <th className="py-3 px-3">Tingkat &amp; Peringkat</th>
                <th className="py-3 px-3 text-right">Poin</th>
                <th className="py-3 px-3">Tanggal</th>
                <th className="py-3 px-3">Status</th>
                <th className="no-print py-3 px-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-slate-500 text-sm">
                    Tidak ada data prestasi yang sesuai kriteria.
                  </td>
                </tr>
              ) : (
                filtered.map((a, idx) => (
                  <tr key={a.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-3 text-slate-500 tabular-nums">{idx + 1}</td>
                    <td className="py-3 px-3">
                      <div className="font-semibold text-[#0B2A4A]">
                        {a.primaryStudentName}
                        {a.isTeam && a.participantsSummary.length > 1 && (
                          <span className="text-slate-500 font-normal">
                            {' '}
                            +{a.participantsSummary.length - 1} tim
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {a.primaryStudentClass} · {a.primaryStudentLevel}
                      </div>
                    </td>
                    <td className="py-3 px-3 max-w-[230px]">
                      <div className="font-semibold text-slate-800 line-clamp-2">{a.title}</div>
                      <div className="text-[11px] text-slate-500 truncate">{a.organizer}</div>
                    </td>
                    <td className="py-3 px-3 text-slate-700">
                      <div>{a.categoryName.replace('Prestasi ', '')}</div>
                      <div className="text-[11px] text-slate-400">
                        {a.categoryGroup === 'akademik' ? 'Akademik' : 'Nonakademik'}
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-semibold text-[#0B2A4A]">{a.award}</div>
                      <div className="text-[11px] text-slate-500">Tingkat {a.level}</div>
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-semibold text-[#8E6506] tabular-nums">
                      {formatNumber(a.totalPoints)}
                    </td>
                    <td className="py-3 px-3 text-slate-600 whitespace-nowrap">
                      <div>{formatIndonesianDate(a.eventDate)}</div>
                      <div className="text-[11px] text-slate-400">{a.advisorName || '-'}</div>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <div className={`font-semibold ${STATUS_COLORS[a.status]}`}>
                        {STATUS_LABELS[a.status]}
                      </div>
                      {a.isPublic && (
                        <div className="text-[10px] text-[#0D7A7E]">Publik</div>
                      )}
                    </td>
                    <td className="no-print py-3 px-3">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => openReview(a)}
                          title="Detail & Verifikasi"
                          className="p-1.5 text-[#0D7A7E] hover:bg-teal-50 rounded-md cursor-pointer"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {(canVerify ||
                          (a.submittedByUid === user.uid &&
                            ['draft', 'pending', 'revision'].includes(a.status))) && (
                          <button
                            type="button"
                            onClick={() => onOpenEdit(a)}
                            title="Edit Prestasi"
                            className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-md cursor-pointer"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                        )}
                        {(canDelete ||
                          (a.submittedByUid === user.uid && a.status === 'draft')) && (
                          <button
                            type="button"
                            onClick={() => handleDelete(a)}
                            title="Hapus"
                            className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-md cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Verification / Detail Drawer Modal */}
      {selected && (
        <div
          className="no-print fixed inset-0 z-50 bg-[#071D34]/65 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSelected(null)}
        >
          <div
            className="bg-white border border-slate-200 rounded-xl w-full max-w-2xl max-h-[92vh] overflow-y-auto p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100">
              <div>
                <p className={`text-xs font-semibold ${STATUS_COLORS[selected.status]}`}>
                  {STATUS_LABELS[selected.status]}
                  {selected.isPublic ? ' · Tampil di Galeri Publik' : ''}
                </p>
                <h2 className="text-lg font-bold text-[#0B2A4A] mt-1">{selected.title}</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {selected.award} · Tingkat {selected.level} · {formatNumber(selected.totalPoints)} poin · TA {selected.academicYear}
                </p>
              </div>
              <button type="button" onClick={() => setSelected(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-3 text-xs bg-slate-50 rounded-lg p-4 border border-slate-100">
              <div>
                <span className="text-slate-500">Peserta / Tim</span>
                <p className="font-semibold text-[#0B2A4A] mt-0.5">{selected.participantsSummary.join(', ')}</p>
              </div>
              <div>
                <span className="text-slate-500">Penyelenggara</span>
                <p className="font-semibold text-[#0B2A4A] mt-0.5">{selected.organizer}</p>
              </div>
              <div>
                <span className="text-slate-500">Kategori</span>
                <p className="font-medium text-slate-800 mt-0.5">{selected.categoryName} · {selected.subcategory || '-'}</p>
              </div>
              <div>
                <span className="text-slate-500">Tanggal &amp; Tempat</span>
                <p className="font-medium text-slate-800 mt-0.5">{formatIndonesianDate(selected.eventDate)} · {selected.location || '-'}</p>
              </div>
              <div>
                <span className="text-slate-500">Guru Pembimbing</span>
                <p className="font-medium text-slate-800 mt-0.5">{selected.advisorName || '-'}</p>
              </div>
              <div>
                <span className="text-slate-500">Diajukan oleh</span>
                <p className="font-medium text-slate-800 mt-0.5">{selected.submittedByName}</p>
              </div>
            </div>

            {selected.description && (
              <p className="text-sm text-slate-700 leading-relaxed">{selected.description}</p>
            )}

            {/* Proof previews */}
            {(reviewMedia?.certificateDataUrl || selected.certificateUrl || reviewMedia?.photoDataUrl || selected.photoUrl) && (
              <div className="grid sm:grid-cols-2 gap-4">
                {(reviewMedia?.photoDataUrl || selected.photoUrl) && (
                  <div>
                    <p className="text-xs font-semibold text-slate-600 mb-1.5">Foto Dokumentasi</p>
                    <img
                      src={sanitizeUrl(reviewMedia?.photoDataUrl || selected.photoUrl)}
                      alt="Dokumentasi"
                      className="w-full h-40 object-cover rounded-lg border border-slate-200"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                )}
                {(reviewMedia?.certificateDataUrl || selected.certificateUrl) && (
                  <div>
                    <p className="text-xs font-semibold text-slate-600 mb-1.5">Bukti Sertifikat</p>
                    {reviewMedia?.certificateDataUrl?.startsWith('data:image/') ? (
                      <img
                        src={reviewMedia.certificateDataUrl}
                        alt="Sertifikat"
                        className="w-full h-40 object-contain rounded-lg border border-slate-200 bg-slate-50"
                      />
                    ) : (
                      <a
                        href={sanitizeUrl(selected.certificateUrl || reviewMedia?.certificateDataUrl)}
                        target="_blank"
                        rel="noreferrer"
                        className="flex h-40 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold text-[#0D7A7E] hover:underline px-4 text-center"
                      >
                        Buka Dokumen Sertifikat ({selected.certificateName || 'Tautan'})
                      </a>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Wali Kelas Note Editor */}
            {isWaliKelas && (
              <div className="pt-4 border-t border-slate-100 space-y-2.5">
                <label className="block text-xs font-bold text-[#0B2A4A]">Catatan Wali Kelas</label>
                <textarea
                  rows={2}
                  value={homeroomNoteInput}
                  onChange={(e) => setHomeroomNoteInput(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  placeholder="Berikan apresiasi atau catatan perkembangan siswa..."
                />
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleSaveHomeroomNote}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#0B2A4A] rounded-lg hover:bg-[#133E68] cursor-pointer"
                >
                  Simpan Catatan Wali Kelas
                </button>
              </div>
            )}

            {/* Admin / Operator Verification Controls */}
            {canVerify && (
              <div className="pt-4 border-t border-slate-100 space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#0B2A4A]">
                  Tindakan Verifikasi Administrator
                </h3>
                <textarea
                  rows={2}
                  value={verifyNote}
                  onChange={(e) => setVerifyNote(e.target.value)}
                  placeholder="Tambahkan catatan verifikasi atau alasan perbaikan/penolakan..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={publishPublic}
                    onChange={(e) => setPublishPublic(e.target.checked)}
                    className="rounded border-slate-300"
                  />
                  Izinkan tampil di Galeri Prestasi Publik setelah disetujui
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleVerify('approved')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    Setujui
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleVerify('revision')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-sky-900 bg-sky-100 hover:bg-sky-200 rounded-lg cursor-pointer"
                  >
                    <FileWarning className="w-4 h-4" />
                    Perlu Perbaikan
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleVerify('rejected')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-rose-700 hover:bg-rose-800 rounded-lg cursor-pointer"
                  >
                    <XCircle className="w-4 h-4" />
                    Tolak
                  </button>
                </div>
              </div>
            )}

            {/* Verification History */}
            <div className="pt-4 border-t border-slate-100">
              <h3 className="text-xs font-bold text-[#0B2A4A] mb-2.5 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                Riwayat Perubahan &amp; Verifikasi
              </h3>
              {reviewLogs.length === 0 ? (
                <p className="text-xs text-slate-500">Belum ada riwayat perubahan tambahan.</p>
              ) : (
                <div className="space-y-2">
                  {reviewLogs.map((l) => (
                    <div key={l.id} className="text-xs pb-2 border-b border-slate-100 last:border-0">
                      <span className="font-semibold text-[#0B2A4A]">{l.action}</span>{' '}
                      <span className="text-slate-500">oleh {l.actorName} · {formatTimestamp(l.createdAt)}</span>
                      {l.note && <p className="text-slate-600 mt-0.5">{l.note}</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
