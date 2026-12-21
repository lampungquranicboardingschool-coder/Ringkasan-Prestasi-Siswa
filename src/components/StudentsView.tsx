import { useMemo, useRef, useState } from 'react';
import {
  Download,
  Edit3,
  FileSpreadsheet,
  FolderOpen,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  batchImportStudents,
  deleteStudent,
  saveStudent,
} from '../services/sipresData';
import {
  CLASS_LIST_OPTIONS,
  type Achievement,
  type SchoolLevel,
  type Student,
  type UserProfile,
} from '../types/sipres';
import {
  downloadStudentImportTemplate,
  exportStudentsToExcel,
  parseStudentsExcel,
} from '../utils/formatters';

interface StudentsViewProps {
  user: UserProfile;
  effectiveRole: UserProfile['role'];
  students: Student[];
  achievements: Achievement[];
  activeYear: string;
  years: string[];
  onRefresh: () => Promise<void>;
  onOpenPortfolio: (student: Student) => void;
}

export function StudentsView({
  effectiveRole,
  students,
  achievements,
  activeYear,
  years,
  onRefresh,
  onOpenPortfolio,
}: StudentsViewProps) {
  const [search, setSearch] = useState('');
  const [levelFilter, setLevelFilter] = useState<'all' | SchoolLevel>('all');
  const [classFilter, setClassFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Student | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const canWrite = effectiveRole === 'super_admin' || effectiveRole === 'operator';
  const canDelete = effectiveRole === 'super_admin';

  // Form state
  const [nis, setNis] = useState('');
  const [nisn, setNisn] = useState('');
  const [fullName, setFullName] = useState('');
  const [gender, setGender] = useState<'L' | 'P'>('L');
  const [level, setLevel] = useState<SchoolLevel>('SMK IT');
  const [kelas, setKelas] = useState('X RPL');
  const [academicYear, setAcademicYear] = useState(activeYear === 'all' ? years[0] || '2026/2027' : activeYear);
  const [homeroomTeacher, setHomeroomTeacher] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [status, setStatus] = useState<Student['status']>('Aktif');

  const classesAvailable = useMemo(() => {
    const s = new Set<string>(students.map((item) => item.kelas));
    CLASS_LIST_OPTIONS.forEach((c) => s.add(c.kelas));
    return Array.from(s).sort();
  }, [students]);

  const achievementCountByStudent = useMemo(() => {
    const map = new Map<string, number>();
    achievements
      .filter((a) => a.status === 'approved')
      .forEach((a) => {
        a.participantIds.forEach((pid) => {
          map.set(pid, (map.get(pid) || 0) + 1);
        });
      });
    return map;
  }, [achievements]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      if (levelFilter !== 'all' && s.level !== levelFilter) return false;
      if (classFilter !== 'all' && s.kelas !== classFilter) return false;
      if (!q) return true;
      return (
        s.fullName.toLowerCase().includes(q) ||
        s.nis.toLowerCase().includes(q) ||
        s.nisn.toLowerCase().includes(q) ||
        s.kelas.toLowerCase().includes(q)
      );
    });
  }, [students, levelFilter, classFilter, search]);

  const openCreate = () => {
    setEditing(null);
    setNis('');
    setNisn('');
    setFullName('');
    setGender('L');
    setLevel('SMK IT');
    setKelas('X RPL');
    setAcademicYear(activeYear === 'all' ? years[0] || '2026/2027' : activeYear);
    setHomeroomTeacher('');
    setPhotoUrl('');
    setStatus('Aktif');
    setModalOpen(true);
  };

  const openEdit = (s: Student) => {
    setEditing(s);
    setNis(s.nis);
    setNisn(s.nisn);
    setFullName(s.fullName);
    setGender(s.gender);
    setLevel(s.level);
    setKelas(s.kelas);
    setAcademicYear(s.academicYear);
    setHomeroomTeacher(s.homeroomTeacher);
    setPhotoUrl(s.photoUrl || '');
    setStatus(s.status);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nis.trim() || !nisn.trim() || !fullName.trim()) return;
    setSaving(true);
    try {
      await saveStudent(
        {
          nis,
          nisn,
          fullName,
          gender,
          level,
          kelas,
          academicYear,
          homeroomTeacher: homeroomTeacher || '-',
          photoUrl,
          status,
        },
        editing?.id
      );
      setMessage(editing ? 'Data siswa berhasil diperbarui.' : 'Siswa baru berhasil ditambahkan.');
      setModalOpen(false);
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (s: Student) => {
    if (!confirm(`Hapus data siswa "${s.fullName}"?`)) return;
    await deleteStudent(s.id);
    setMessage('Data siswa berhasil dihapus.');
    await onRefresh();
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = await parseStudentsExcel(
        file,
        activeYear === 'all' ? years[0] || '2026/2027' : activeYear
      );
      if (parsed.length === 0) {
        setMessage('Tidak ditemukan baris siswa valid pada file Excel. Gunakan template yang tersedia.');
        return;
      }
      const count = await batchImportStudents(parsed);
      setMessage(`${count} data siswa berhasil diimpor dari file Excel.`);
      await onRefresh();
    } catch {
      setMessage('Gagal membaca file Excel. Pastikan format .xlsx atau .xls valid.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-6 animate-sipres-fade">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#0B2A4A]">
            Manajemen Data Siswa
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Database induk siswa SMP IT &amp; SMK IT LQBS · {filtered.length} siswa ditampilkan
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => exportStudentsToExcel(filtered)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0B2A4A] bg-white border border-slate-200 hover:bg-slate-50 rounded-lg cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export Excel
          </button>
          {canWrite && (
            <>
              <button
                type="button"
                onClick={downloadStudentImportTemplate}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-[#0D7A7E]" />
                Template
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0D7A7E] bg-white border border-[#0D7A7E]/40 hover:bg-teal-50 rounded-lg cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                Import Excel
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleImportFile}
                className="hidden"
              />
              <button
                type="button"
                onClick={openCreate}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0B2A4A] hover:bg-[#133E68] rounded-lg cursor-pointer"
              >
                <Plus className="w-4 h-4 text-[#E2B84A]" />
                Tambah Siswa
              </button>
            </>
          )}
        </div>
      </div>

      {message && (
        <div className="px-4 py-3 rounded-lg bg-teal-50 border border-teal-200 text-xs text-teal-900 flex items-center justify-between">
          <span>{message}</span>
          <button type="button" onClick={() => setMessage('')} className="text-teal-700 hover:text-teal-950 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Search & Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-6 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama lengkap, NIS, NISN, atau kelas..."
            className="w-full pl-10 pr-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0D7A7E]/25"
          />
        </div>
        <div className="md:col-span-3">
          <select
            value={levelFilter}
            onChange={(e) => setLevelFilter(e.target.value as 'all' | SchoolLevel)}
            className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg bg-white"
          >
            <option value="all">Semua Jenjang</option>
            <option value="SMP IT">SMP IT</option>
            <option value="SMK IT">SMK IT</option>
          </select>
        </div>
        <div className="md:col-span-3">
          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg bg-white"
          >
            <option value="all">Semua Kelas</option>
            {classesAvailable.map((k) => (
              <option key={k} value={k}>
                {k}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4">No</th>
                <th className="py-3 px-4">NIS / NISN</th>
                <th className="py-3 px-4">Nama Lengkap</th>
                <th className="py-3 px-4">Jenjang / Kelas</th>
                <th className="py-3 px-4">Wali Kelas</th>
                <th className="py-3 px-4 text-right">Prestasi</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-500 text-sm">
                    Belum ada data siswa yang sesuai filter.
                  </td>
                </tr>
              ) : (
                filtered.map((s, idx) => (
                  <tr key={s.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 text-xs text-slate-500 tabular-nums">{idx + 1}</td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-700 tabular-nums">
                      <div>{s.nis}</div>
                      <div className="text-slate-400">{s.nisn}</div>
                    </td>
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => onOpenPortfolio(s)}
                        className="font-semibold text-[#0B2A4A] hover:text-[#0D7A7E] text-left cursor-pointer"
                      >
                        {s.fullName}
                      </button>
                      <div className="text-xs text-slate-500">
                        {s.gender === 'L' ? 'Laki-laki' : 'Perempuan'} · TA {s.academicYear}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700">
                      <div className="font-semibold text-[#0B2A4A]">{s.kelas}</div>
                      <div className="text-slate-500">{s.level}</div>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">{s.homeroomTeacher}</td>
                    <td className="py-3 px-4 text-right font-mono text-xs font-semibold text-[#0D7A7E] tabular-nums">
                      {achievementCountByStudent.get(s.id) || 0}
                    </td>
                    <td className="py-3 px-4 text-xs font-semibold text-emerald-700">
                      {s.status}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => onOpenPortfolio(s)}
                          title="Portofolio Prestasi Siswa"
                          className="p-1.5 text-[#0D7A7E] hover:bg-teal-50 rounded-md cursor-pointer"
                        >
                          <FolderOpen className="w-4 h-4" />
                        </button>
                        {canWrite && (
                          <button
                            type="button"
                            onClick={() => openEdit(s)}
                            title="Edit Siswa"
                            className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-md cursor-pointer"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                        )}
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => handleDelete(s)}
                            title="Hapus Siswa"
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

      {/* Add/Edit Student Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#071D34]/60 flex items-center justify-center p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="bg-white border border-slate-200 rounded-xl w-full max-w-xl max-h-[90vh] overflow-y-auto p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-[#0B2A4A]">
                {editing ? 'Edit Data Siswa' : 'Tambah Siswa Baru'}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">NIS *</label>
                  <input
                    required
                    value={nis}
                    onChange={(e) => setNis(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">NISN *</label>
                  <input
                    required
                    value={nisn}
                    onChange={(e) => setNisn(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Lengkap Siswa *</label>
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div className="grid sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Jenis Kelamin</label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value as 'L' | 'P')}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="L">Laki-laki</option>
                    <option value="P">Perempuan</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Jenjang</label>
                  <select
                    value={level}
                    onChange={(e) => setLevel(e.target.value as SchoolLevel)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="SMP IT">SMP IT</option>
                    <option value="SMK IT">SMK IT</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Kelas *</label>
                  <input
                    required
                    value={kelas}
                    onChange={(e) => setKelas(e.target.value)}
                    placeholder="Contoh: XI RPL"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Tahun Ajaran</label>
                  <select
                    value={academicYear}
                    onChange={(e) => setAcademicYear(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    {years.map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Status Siswa</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as Student['status'])}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="Aktif">Aktif</option>
                    <option value="Lulus">Lulus</option>
                    <option value="Pindah">Pindah</option>
                    <option value="Nonaktif">Nonaktif</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Wali Kelas</label>
                <input
                  value={homeroomTeacher}
                  onChange={(e) => setHomeroomTeacher(e.target.value)}
                  placeholder="Contoh: Ustadz Muhammad Rizki, S.Kom."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">URL Foto Siswa (opsional, HTTPS)</label>
                <input
                  type="url"
                  value={photoUrl}
                  onChange={(e) => setPhotoUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div className="pt-4 border-t border-slate-100 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-xs font-semibold text-white bg-[#0B2A4A] hover:bg-[#133E68] disabled:opacity-60 rounded-lg cursor-pointer"
                >
                  {saving ? 'Menyimpan...' : 'Simpan Data Siswa'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
