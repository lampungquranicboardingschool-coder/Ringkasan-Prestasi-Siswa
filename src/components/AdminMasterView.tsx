import { useEffect, useState } from 'react';
import {
  Download,
  Plus,
  Save,
  Shield,
  Trash2,
  X,
} from 'lucide-react';
import {
  deleteCategory,
  deleteTeacher,
  listActivityLogs,
  listUsers,
  saveAcademicYears,
  saveCategory,
  saveSchoolSettings,
  saveTeacher,
  updateUserProfileAdmin,
} from '../services/sipresData';
import {
  ROLE_LABELS,
  type AcademicYearSettings,
  type Achievement,
  type ActivityLog,
  type Category,
  type CategoryGroup,
  type SchoolSettings,
  type Student,
  type Teacher,
  type UserProfile,
  type UserRole,
} from '../types/sipres';
import { formatTimestamp } from '../utils/formatters';

interface AdminMasterViewProps {
  section: 'teachers' | 'categories' | 'users' | 'settings';
  user: UserProfile;
  effectiveRole: UserProfile['role'];
  teachers: Teacher[];
  categories: Category[];
  students: Student[];
  achievements: Achievement[];
  schoolSettings: SchoolSettings;
  academicYears: AcademicYearSettings;
  onRefresh: () => Promise<void>;
}

export function AdminMasterView({
  section,
  effectiveRole,
  teachers,
  categories,
  students,
  achievements,
  schoolSettings,
  academicYears,
  onRefresh,
}: AdminMasterViewProps) {
  const isSuperAdmin = effectiveRole === 'super_admin';
  const [msg, setMsg] = useState('');

  // ---- TEACHERS ----
  const [tOpen, setTOpen] = useState(false);
  const [tEdit, setTEdit] = useState<Teacher | null>(null);
  const [tNip, setTNip] = useState('');
  const [tName, setTName] = useState('');
  const [tRole, setTRole] = useState('');
  const [tSubj, setTSubj] = useState('');
  const [tClass, setTClass] = useState('');
  const [tLevel, setTLevel] = useState<Teacher['level']>('SMK IT');

  const handleSaveTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveTeacher(
      {
        nip: tNip,
        fullName: tName,
        roleTitle: tRole,
        subject: tSubj,
        homeroomClass: tClass,
        level: tLevel,
        status: 'Aktif',
      },
      tEdit?.id
    );
    setTOpen(false);
    setMsg('Data guru pembimbing berhasil disimpan.');
    await onRefresh();
  };

  // ---- CATEGORIES ----
  const [cOpen, setCOpen] = useState(false);
  const [cEdit, setCEdit] = useState<Category | null>(null);
  const [cCode, setCCode] = useState('');
  const [cName, setCName] = useState('');
  const [cGroup, setCGroup] = useState<CategoryGroup>('akademik');
  const [cSubs, setCSubs] = useState('');
  const [cDesc, setCDesc] = useState('');

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveCategory(
      {
        code: cCode,
        name: cName,
        group: cGroup,
        subcategories: cSubs
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 30),
        description: cDesc,
        active: true,
      },
      cEdit?.id
    );
    setCOpen(false);
    setMsg('Kategori prestasi berhasil disimpan.');
    await onRefresh();
  };

  // ---- USERS ----
  const [usersList, setUsersList] = useState<UserProfile[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  useEffect(() => {
    if (section !== 'users' || !isSuperAdmin) return;
    setLoadingUsers(true);
    listUsers()
      .then(setUsersList)
      .finally(() => setLoadingUsers(false));
  }, [section, isSuperAdmin]);

  const handleRoleChange = async (u: UserProfile, role: UserRole) => {
    await updateUserProfileAdmin(u.id, { role });
    setUsersList((prev) => prev.map((item) => (item.id === u.id ? { ...item, role } : item)));
    setMsg(`Peran ${u.displayName} diperbarui menjadi ${ROLE_LABELS[role]}.`);
  };

  const handleStatusChange = async (u: UserProfile, status: 'active' | 'inactive') => {
    await updateUserProfileAdmin(u.id, { status });
    setUsersList((prev) => prev.map((item) => (item.id === u.id ? { ...item, status } : item)));
    setMsg(`Status akun ${u.displayName} diperbarui.`);
  };

  // ---- SETTINGS & YEARS ----
  const [draftSchool, setDraftSchool] = useState<SchoolSettings>(schoolSettings);
  const [draftYears, setDraftYears] = useState<AcademicYearSettings>(academicYears);
  const [newYearInput, setNewYearInput] = useState('');
  const [logs, setLogs] = useState<ActivityLog[]>([]);

  useEffect(() => {
    setDraftSchool(schoolSettings);
    setDraftYears(academicYears);
  }, [schoolSettings, academicYears]);

  useEffect(() => {
    if (section !== 'settings' || !isSuperAdmin) return;
    listActivityLogs().then(setLogs);
  }, [section, isSuperAdmin]);

  const handleAddYear = () => {
    const clean = newYearInput.trim();
    if (!clean || draftYears.years.includes(clean)) return;
    setDraftYears((prev) => ({
      ...prev,
      years: [...prev.years, clean].sort(),
    }));
    setNewYearInput('');
  };

  const handleSaveSettings = async () => {
    await Promise.all([
      saveSchoolSettings(draftSchool),
      saveAcademicYears(draftYears),
    ]);
    setMsg('Pengaturan sekolah dan tahun ajaran aktif berhasil disimpan.');
    await onRefresh();
  };

  const handleBackupJson = () => {
    const dump = {
      exportedAt: new Date().toISOString(),
      schoolSettings,
      academicYears,
      categories,
      teachers,
      students,
      achievements,
    };
    const blob = new Blob([JSON.stringify(dump, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `backup-sipres-lqbs-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 animate-sipres-fade">
      {msg && (
        <div className="px-4 py-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center justify-between">
          <span>{msg}</span>
          <button type="button" onClick={() => setMsg('')} className="cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* TEACHERS SECTION */}
      {section === 'teachers' && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-[#0B2A4A]">
                Data Guru Pembimbing &amp; Wali Kelas
              </h1>
              <p className="text-sm text-slate-600 mt-1">
                {teachers.length} pendidik terdaftar pada SIPRES LQBS.
              </p>
            </div>
            {isSuperAdmin && (
              <button
                type="button"
                onClick={() => {
                  setTEdit(null);
                  setTNip('');
                  setTName('');
                  setTRole('Guru Pembimbing');
                  setTSubj('');
                  setTClass('');
                  setTLevel('SMK IT');
                  setTOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0B2A4A] hover:bg-[#133E68] rounded-lg cursor-pointer"
              >
                <Plus className="w-4 h-4 text-[#E2B84A]" />
                Tambah Guru
              </button>
            )}
          </div>
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
                    <th className="py-3 px-4">NIP</th>
                    <th className="py-3 px-4">Nama Lengkap</th>
                    <th className="py-3 px-4">Peran / Jabatan</th>
                    <th className="py-3 px-4">Wali Kelas</th>
                    <th className="py-3 px-4">Jenjang</th>
                    {isSuperAdmin && <th className="py-3 px-4 text-right">Aksi</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {teachers.map((t) => (
                    <tr key={t.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4 font-mono text-xs text-slate-600 tabular-nums">{t.nip}</td>
                      <td className="py-3 px-4 font-semibold text-[#0B2A4A]">{t.fullName}</td>
                      <td className="py-3 px-4 text-xs text-slate-700">{t.roleTitle}{t.subject ? ` · ${t.subject}` : ''}</td>
                      <td className="py-3 px-4 text-xs text-slate-600">{t.homeroomClass || '-'}</td>
                      <td className="py-3 px-4 text-xs text-slate-600">{t.level}</td>
                      {isSuperAdmin && (
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={async () => {
                              if (!confirm(`Hapus ${t.fullName}?`)) return;
                              await deleteTeacher(t.id);
                              await onRefresh();
                            }}
                            className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-md cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                  {teachers.length === 0 && (
                    <tr><td colSpan={6} className="py-8 text-center text-slate-500 text-xs">Belum ada data guru.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {tOpen && (
            <div className="fixed inset-0 z-50 bg-[#071D34]/60 flex items-center justify-center p-4" onClick={() => setTOpen(false)}>
              <form onSubmit={handleSaveTeacher} onClick={(e) => e.stopPropagation()} className="bg-white rounded-xl border border-slate-200 max-w-md w-full p-6 space-y-4">
                <h2 className="text-lg font-bold text-[#0B2A4A]">Tambah Guru Pembimbing</h2>
                <input required value={tNip} onChange={(e) => setTNip(e.target.value)} placeholder="NIP / NIY" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono" />
                <input required value={tName} onChange={(e) => setTName(e.target.value)} placeholder="Nama lengkap dan gelar" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
                <input required value={tRole} onChange={(e) => setTRole(e.target.value)} placeholder="Jabatan / Pembimbing" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
                <input value={tSubj} onChange={(e) => setTSubj(e.target.value)} placeholder="Mata pelajaran / bidang" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
                <div className="grid grid-cols-2 gap-3">
                  <input value={tClass} onChange={(e) => setTClass(e.target.value)} placeholder="Wali kelas (opsional)" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
                  <select value={tLevel} onChange={(e) => setTLevel(e.target.value as Teacher['level'])} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
                    <option value="SMK IT">SMK IT</option>
                    <option value="SMP IT">SMP IT</option>
                    <option value="Umum">Umum</option>
                  </select>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setTOpen(false)} className="px-4 py-2 text-xs font-semibold bg-slate-100 rounded-lg cursor-pointer">Batal</button>
                  <button type="submit" className="px-4 py-2 text-xs font-semibold text-white bg-[#0B2A4A] rounded-lg cursor-pointer">Simpan</button>
                </div>
              </form>
            </div>
          )}
        </div>
      )}

      {/* CATEGORIES SECTION */}
      {section === 'categories' && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-[#0B2A4A]">
                Kategori Prestasi Siswa
              </h1>
              <p className="text-sm text-slate-600 mt-1">
                Pengaturan bidang dan subkategori lomba akademik maupun nonakademik.
              </p>
            </div>
            {isSuperAdmin && (
              <button
                type="button"
                onClick={() => {
                  setCEdit(null);
                  setCCode('');
                  setCName('');
                  setCGroup('akademik');
                  setCSubs('');
                  setCDesc('');
                  setCOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0B2A4A] hover:bg-[#133E68] rounded-lg cursor-pointer"
              >
                <Plus className="w-4 h-4 text-[#E2B84A]" />
                Tambah Kategori
              </button>
            )}
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {categories.map((c) => (
              <div key={c.id} className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-[#0D7A7E]">
                      {c.code} · {c.group === 'akademik' ? 'Akademik' : 'Nonakademik'}
                    </span>
                    {isSuperAdmin && (
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setCEdit(c);
                            setCCode(c.code);
                            setCName(c.name);
                            setCGroup(c.group);
                            setCSubs(c.subcategories.join(', '));
                            setCDesc(c.description || '');
                            setCOpen(true);
                          }}
                          className="text-xs text-slate-600 hover:text-[#0B2A4A] cursor-pointer px-1.5"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            if (!confirm(`Hapus kategori ${c.name}?`)) return;
                            await deleteCategory(c.id);
                            await onRefresh();
                          }}
                          className="text-xs text-rose-600 hover:text-rose-800 cursor-pointer px-1"
                        >
                          Hapus
                        </button>
                      </div>
                    )}
                  </div>
                  <h3 className="text-base font-bold text-[#0B2A4A]">{c.name}</h3>
                  {c.description && <p className="text-xs text-slate-500 mt-1">{c.description}</p>}
                  <p className="text-xs text-slate-700 mt-3 leading-relaxed">
                    {c.subcategories.join(' · ')}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {cOpen && (
            <div className="fixed inset-0 z-50 bg-[#071D34]/60 flex items-center justify-center p-4" onClick={() => setCOpen(false)}>
              <form onSubmit={handleSaveCategory} onClick={(e) => e.stopPropagation()} className="bg-white rounded-xl border border-slate-200 max-w-md w-full p-6 space-y-4">
                <h2 className="text-lg font-bold text-[#0B2A4A]">{cEdit ? 'Edit Kategori' : 'Tambah Kategori'}</h2>
                <div className="grid grid-cols-2 gap-3">
                  <input required value={cCode} onChange={(e) => setCCode(e.target.value)} placeholder="Kode (mis: AKD)" className="px-3 py-2 text-sm border border-slate-300 rounded-lg uppercase font-mono" />
                  <select value={cGroup} onChange={(e) => setCGroup(e.target.value as CategoryGroup)} className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
                    <option value="akademik">Akademik</option>
                    <option value="nonakademik">Nonakademik</option>
                  </select>
                </div>
                <input required value={cName} onChange={(e) => setCName(e.target.value)} placeholder="Nama Kategori" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
                <textarea rows={2} value={cDesc} onChange={(e) => setCDesc(e.target.value)} placeholder="Deskripsi singkat" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
                <textarea rows={3} required value={cSubs} onChange={(e) => setCSubs(e.target.value)} placeholder="Subkategori dipisahkan koma (mis: OSN, Matematika, IPA)" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setCOpen(false)} className="px-4 py-2 text-xs font-semibold bg-slate-100 rounded-lg cursor-pointer">Batal</button>
                  <button type="submit" className="px-4 py-2 text-xs font-semibold text-white bg-[#0B2A4A] rounded-lg cursor-pointer">Simpan</button>
                </div>
              </form>
            </div>
          )}
        </div>
      )}

      {/* USERS SECTION */}
      {section === 'users' && (
        <div className="space-y-5">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-[#0B2A4A]">
              Manajemen Akun &amp; Hak Akses Pengguna
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Kelola peran Super Admin, Admin/Operator, Guru Pembimbing, Wali Kelas, dan Siswa.
            </p>
          </div>
          {!isSuperAdmin ? (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-600">
              Menu ini khusus untuk Super Admin.
            </div>
          ) : (
            <>
              <div className="bg-white border border-slate-200 rounded-xl p-5 text-xs text-slate-700 leading-relaxed flex items-start gap-3">
                <Shield className="w-5 h-5 text-[#0D7A7E] shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-[#0B2A4A]">Cara Membuat Akun &amp; Kata Sandi Pengguna Baru</p>
                  <p className="mt-1">
                    Siswa, guru pembimbing, dan wali kelas dapat mendaftar langsung pada halaman Login melalui <strong>Masuk dengan Google</strong> atau tab <strong>Buat Akun (Email &amp; Kata Sandi)</strong>. Setelah mereka masuk pertama kali, Super Admin menetapkan peran resminya di tabel berikut. Untuk mengaktifkan opsi Email &amp; Password pada autentikasi Firebase, buka Firebase Console → Authentication → Sign-in method → aktifkan Email/Password.
                  </p>
                </div>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
                        <th className="py-3 px-4">Nama &amp; Email</th>
                        <th className="py-3 px-4">Peran Akses</th>
                        <th className="py-3 px-4">Status Akun</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {loadingUsers ? (
                        <tr><td colSpan={3} className="py-8 text-center text-xs text-slate-500">Memuat pengguna...</td></tr>
                      ) : usersList.length === 0 ? (
                        <tr><td colSpan={3} className="py-8 text-center text-xs text-slate-500">Belum ada pengguna terdaftar.</td></tr>
                      ) : (
                        usersList.map((u) => (
                          <tr key={u.id} className="hover:bg-slate-50">
                            <td className="py-3 px-4">
                              <div className="font-semibold text-[#0B2A4A]">{u.displayName}</div>
                              <div className="text-xs font-mono text-slate-500">{u.email}</div>
                            </td>
                            <td className="py-3 px-4">
                              <select
                                value={u.role}
                                onChange={(e) => handleRoleChange(u, e.target.value as UserRole)}
                                className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
                              >
                                {Object.entries(ROLE_LABELS).map(([k, v]) => (
                                  <option key={k} value={k}>{v}</option>
                                ))}
                              </select>
                            </td>
                            <td className="py-3 px-4">
                              <select
                                value={u.status}
                                onChange={(e) => handleStatusChange(u, e.target.value as 'active' | 'inactive')}
                                className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
                              >
                                <option value="active">Aktif</option>
                                <option value="inactive">Nonaktif</option>
                              </select>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* SETTINGS & ACADEMIC YEARS SECTION */}
      {section === 'settings' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-[#0B2A4A]">
                Pengaturan Sekolah &amp; Tahun Ajaran
              </h1>
              <p className="text-sm text-slate-600 mt-1">
                Kelola tahun ajaran aktif tanpa menghapus arsip tahun sebelumnya, identitas kop surat, dan cadangan data.
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleBackupJson}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0B2A4A] bg-white border border-slate-200 hover:bg-slate-50 rounded-lg cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Cadangkan JSON
              </button>
              {isSuperAdmin && (
                <button
                  type="button"
                  onClick={handleSaveSettings}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0B2A4A] hover:bg-[#133E68] rounded-lg cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5 text-[#E2B84A]" />
                  Simpan Pengaturan
                </button>
              )}
            </div>
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            {/* Academic Years */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h2 className="text-base font-bold text-[#0B2A4A]">Tahun Ajaran Dinamis</h2>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Tahun Ajaran Aktif</label>
                <select
                  value={draftYears.activeYear}
                  disabled={!isSuperAdmin}
                  onChange={(e) => setDraftYears((p) => ({ ...p, activeYear: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {draftYears.years.map((y) => <option key={y} value={y}>{y}</option>)}
                </select>
              </div>
              {isSuperAdmin && (
                <div className="flex gap-2">
                  <input
                    value={newYearInput}
                    onChange={(e) => setNewYearInput(e.target.value)}
                    placeholder="Tambah tahun (mis: 2029/2030)"
                    className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                  <button
                    type="button"
                    onClick={handleAddYear}
                    className="px-4 py-2 text-xs font-semibold text-white bg-[#0D7A7E] hover:bg-[#0A6165] rounded-lg cursor-pointer"
                  >
                    Tambah
                  </button>
                </div>
              )}
              <div className="flex flex-wrap gap-2 pt-2 text-xs">
                {draftYears.years.map((y) => (
                  <span
                    key={y}
                    className={`font-mono ${
                      y === draftYears.activeYear
                        ? 'font-bold text-[#0B2A4A] underline decoration-[#C69214] decoration-2 underline-offset-4'
                        : 'text-slate-500'
                    }`}
                  >
                    {y}
                  </span>
                ))}
              </div>
            </div>

            {/* School Identity */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
              <h2 className="text-base font-bold text-[#0B2A4A]">Identitas &amp; Kop Resmi</h2>
              <input
                disabled={!isSuperAdmin}
                value={draftSchool.institutionName}
                onChange={(e) => setDraftSchool((p) => ({ ...p, institutionName: e.target.value }))}
                placeholder="Nama Yayasan / Lembaga"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <input
                disabled={!isSuperAdmin}
                value={draftSchool.schoolName}
                onChange={(e) => setDraftSchool((p) => ({ ...p, schoolName: e.target.value }))}
                placeholder="Nama Sekolah"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <input
                disabled={!isSuperAdmin}
                value={draftSchool.tagline}
                onChange={(e) => setDraftSchool((p) => ({ ...p, tagline: e.target.value }))}
                placeholder="Tagline"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <input
                disabled={!isSuperAdmin}
                value={draftSchool.address}
                onChange={(e) => setDraftSchool((p) => ({ ...p, address: e.target.value }))}
                placeholder="Alamat Sekolah"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  disabled={!isSuperAdmin}
                  value={draftSchool.principalName}
                  onChange={(e) => setDraftSchool((p) => ({ ...p, principalName: e.target.value }))}
                  placeholder="Nama Kepala Sekolah"
                  className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                <input
                  disabled={!isSuperAdmin}
                  value={draftSchool.principalNip}
                  onChange={(e) => setDraftSchool((p) => ({ ...p, principalNip: e.target.value }))}
                  placeholder="NIP Kepala Sekolah"
                  className="px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono"
                />
              </div>
            </div>
          </div>

          {/* Activity Log */}
          {isSuperAdmin && (
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <h2 className="text-base font-bold text-[#0B2A4A] mb-4">Log Aktivitas Pengguna</h2>
              {logs.length === 0 ? (
                <p className="text-xs text-slate-500">Belum ada catatan aktivitas.</p>
              ) : (
                <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
                  {logs.map((l) => (
                    <div key={l.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs">
                      <div>
                        <span className="font-semibold text-[#0B2A4A]">{l.actorName}</span>{' '}
                        <span className="text-slate-500">({l.actorRole})</span> — {l.action}
                        {l.details ? <span className="text-slate-500"> · {l.details}</span> : ''}
                      </div>
                      <span className="font-mono text-[11px] text-slate-400 whitespace-nowrap">
                        {formatTimestamp(l.createdAt)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
