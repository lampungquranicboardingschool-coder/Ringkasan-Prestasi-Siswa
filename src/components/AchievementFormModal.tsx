import { useEffect, useMemo, useState } from 'react';
import { Check, FileUp, Image as ImageIcon, Search, Users, X } from 'lucide-react';
import { saveAchievement } from '../services/sipresData';
import {
  AWARD_TYPES,
  COMPETITION_LEVELS,
  type Achievement,
  type AchievementStatus,
  type AwardType,
  type Category,
  type CompetitionLevel,
  type PointSettings,
  type Student,
  type Teacher,
  type UserProfile,
} from '../types/sipres';
import {
  calculateAchievementPoints,
  compressImageToDataUrl,
  formatNumber,
} from '../utils/formatters';

interface AchievementFormModalProps {
  open: boolean;
  onClose: () => void;
  user: UserProfile;
  effectiveRole: UserProfile['role'];
  students: Student[];
  teachers: Teacher[];
  categories: Category[];
  pointSettings: PointSettings;
  activeYear: string;
  years: string[];
  editing: Achievement | null;
  onSaved: () => Promise<void>;
}

export function AchievementFormModal({
  open,
  onClose,
  user,
  effectiveRole,
  students,
  teachers,
  categories,
  pointSettings,
  activeYear,
  years,
  editing,
  onSaved,
}: AchievementFormModalProps) {
  const canApproveDirectly = effectiveRole === 'super_admin' || effectiveRole === 'operator';

  const [isTeam, setIsTeam] = useState(false);
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [studentQuery, setStudentQuery] = useState('');
  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [subcategory, setSubcategory] = useState('');
  const [organizer, setOrganizer] = useState('');
  const [level, setLevel] = useState<CompetitionLevel>('Kabupaten');
  const [award, setAward] = useState<AwardType>('Juara 1');
  const [eventDate, setEventDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [location, setLocation] = useState('');
  const [advisorName, setAdvisorName] = useState('');
  const [academicYear, setAcademicYear] = useState(activeYear === 'all' ? years[0] || '2026/2027' : activeYear);
  const [description, setDescription] = useState('');
  const [notes, setNotes] = useState('');
  const [certificateUrl, setCertificateUrl] = useState('');
  const [certificateName, setCertificateName] = useState('');
  const [certificateDataUrl, setCertificateDataUrl] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState('');
  const [isPublic, setIsPublic] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Fallback manual student entry if students collection is empty
  const [manualName, setManualName] = useState('');
  const [manualClass, setManualClass] = useState('XI RPL');
  const [manualLevel, setManualLevel] = useState<'SMP IT' | 'SMK IT'>('SMK IT');

  useEffect(() => {
    if (!open) return;
    setErrorMsg('');
    setCertificateDataUrl('');
    setPhotoDataUrl('');
    setStudentQuery('');

    if (editing) {
      setIsTeam(editing.isTeam);
      setSelectedStudentIds(editing.participantIds);
      setTitle(editing.title);
      setCategoryId(editing.categoryId);
      setSubcategory(editing.subcategory || '');
      setOrganizer(editing.organizer);
      setLevel(editing.level);
      setAward(editing.award);
      setEventDate(editing.eventDate);
      setLocation(editing.location || '');
      setAdvisorName(editing.advisorName || '');
      setAcademicYear(editing.academicYear);
      setDescription(editing.description || '');
      setNotes(editing.notes || '');
      setCertificateUrl(editing.certificateUrl || '');
      setCertificateName(editing.certificateName || '');
      setPhotoUrl(editing.photoUrl || '');
      setIsPublic(editing.isPublic);
      setManualName(editing.primaryStudentName);
      setManualClass(editing.primaryStudentClass);
      setManualLevel(editing.primaryStudentLevel);
    } else {
      setIsTeam(false);
      setSelectedStudentIds(students.length > 0 ? [students[0].id] : []);
      setTitle('');
      setCategoryId(categories[0]?.id || '');
      setSubcategory(categories[0]?.subcategories[0] || '');
      setOrganizer('');
      setLevel('Kabupaten');
      setAward('Juara 1');
      setEventDate(new Date().toISOString().slice(0, 10));
      setLocation('');
      setAdvisorName(teachers[0]?.fullName || '');
      setAcademicYear(activeYear === 'all' ? years[0] || '2026/2027' : activeYear);
      setDescription('');
      setNotes('');
      setCertificateUrl('');
      setCertificateName('');
      setPhotoUrl('');
      setIsPublic(canApproveDirectly);
      setManualName(user.displayName || '');
      setManualClass(user.kelasAssigned || 'XI RPL');
      setManualLevel('SMK IT');
    }
  }, [open, editing, students, categories, teachers, activeYear, years, user, canApproveDirectly]);

  const activeCategory = useMemo(
    () => categories.find((c) => c.id === categoryId) || categories[0],
    [categories, categoryId]
  );

  const scorePreview = useMemo(
    () => calculateAchievementPoints(award, level, pointSettings),
    [award, level, pointSettings]
  );

  const filteredStudents = useMemo(() => {
    const q = studentQuery.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) =>
        s.fullName.toLowerCase().includes(q) ||
        s.nis.toLowerCase().includes(q) ||
        s.kelas.toLowerCase().includes(q)
    );
  }, [students, studentQuery]);

  const primaryStudent = useMemo(() => {
    if (selectedStudentIds.length === 0) return null;
    return students.find((s) => s.id === selectedStudentIds[0]) || null;
  }, [students, selectedStudentIds]);

  const toggleStudent = (id: string) => {
    if (!isTeam) {
      setSelectedStudentIds([id]);
      return;
    }
    setSelectedStudentIds((prev) =>
      prev.includes(id)
        ? prev.filter((item) => item !== id)
        : prev.length < 20
          ? [...prev, id]
          : prev
    );
  };

  const handleUploadCert = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    try {
      const dataUrl = await compressImageToDataUrl(file);
      setCertificateDataUrl(dataUrl);
      setCertificateName(file.name.slice(0, 180));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal memproses file sertifikat.');
    }
  };

  const handleUploadPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    try {
      const dataUrl = await compressImageToDataUrl(file);
      setPhotoDataUrl(dataUrl);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal memproses foto dokumentasi.');
    }
  };

  const handleSave = async (targetStatus: AchievementStatus) => {
    setErrorMsg('');
    if (!title.trim() || !organizer.trim()) {
      setErrorMsg('Nama kegiatan/perlombaan dan nama penyelenggara wajib diisi.');
      return;
    }
    if (!activeCategory) {
      setErrorMsg('Kategori prestasi belum tersedia. Tambahkan kategori pada menu Master Kategori terlebih dahulu.');
      return;
    }

    let participantIds: string[] = [];
    let participantsSummary: string[] = [];
    let primaryId = '';
    let primaryName = '';
    let primaryClass = '';
    let primarySchoolLevel: 'SMP IT' | 'SMK IT' = 'SMK IT';

    if (students.length > 0 && selectedStudentIds.length > 0) {
      const chosen = selectedStudentIds
        .map((id) => students.find((s) => s.id === id))
        .filter((s): s is Student => Boolean(s));
      if (chosen.length === 0) {
        setErrorMsg('Pilih minimal satu siswa.');
        return;
      }
      participantIds = chosen.map((s) => s.id);
      participantsSummary = chosen.map((s) => `${s.fullName} (${s.kelas})`);
      primaryId = chosen[0].id;
      primaryName = chosen[0].fullName;
      primaryClass = chosen[0].kelas;
      primarySchoolLevel = chosen[0].level;
    } else if (manualName.trim()) {
      const manualId = `manual-${user.uid.slice(0, 12)}`;
      participantIds = [manualId];
      participantsSummary = [`${manualName.trim()} (${manualClass.trim() || '-'})`];
      primaryId = manualId;
      primaryName = manualName.trim();
      primaryClass = manualClass.trim() || '-';
      primarySchoolLevel = manualLevel;
    } else {
      setErrorMsg('Pilih minimal satu siswa atau isi nama siswa.');
      return;
    }

    setSaving(true);
    try {
      await saveAchievement(
        {
          title: title.trim(),
          categoryId: activeCategory.id,
          categoryName: activeCategory.name,
          categoryGroup: activeCategory.group,
          subcategory,
          organizer: organizer.trim(),
          level,
          award,
          basePoints: scorePreview.basePoints,
          levelMultiplier: scorePreview.levelMultiplier,
          totalPoints: scorePreview.totalPoints,
          eventDate,
          location: location.trim(),
          advisorName: advisorName.trim(),
          academicYear,
          description: description.trim(),
          notes: notes.trim(),
          homeroomNote: editing?.homeroomNote || '',
          isTeam: isTeam && participantIds.length > 1,
          participantIds,
          participantsSummary,
          primaryStudentId: primaryId,
          primaryStudentName: primaryName,
          primaryStudentClass: primaryClass,
          primaryStudentLevel: primarySchoolLevel,
          certificateUrl: certificateUrl.trim(),
          certificateName: certificateName.trim(),
          hasCertificateUpload: Boolean(editing?.hasCertificateUpload || certificateDataUrl),
          photoUrl: photoUrl.trim(),
          hasPhotoUpload: Boolean(editing?.hasPhotoUpload || photoDataUrl),
          status: targetStatus,
          isPublic: canApproveDirectly && targetStatus === 'approved' ? isPublic : false,
          submittedByUid: user.uid,
          submittedByName: user.displayName,
          submittedByRole: user.role,
        },
        user,
        editing?.id,
        certificateDataUrl || photoDataUrl
          ? {
              certificateDataUrl,
              certificateName,
              photoDataUrl,
            }
          : undefined
      );
      await onSaved();
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menyimpan data prestasi.');
    } finally {
      setSaving(false);
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#071D34]/65 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white border border-slate-200 rounded-xl w-full max-w-3xl max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-[#0B2A4A]">
              {editing ? 'Perbarui Data Prestasi' : 'Formulir Input Prestasi Siswa'}
            </h2>
            <p className="text-xs text-slate-500">
              Mendukung prestasi individu maupun tim dengan perhitungan poin otomatis.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {errorMsg && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
              {errorMsg}
            </div>
          )}

          {/* Mode Individu / Tim */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => {
                  setIsTeam(false);
                  setSelectedStudentIds((prev) => (prev.length > 0 ? [prev[0]] : []));
                }}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                  !isTeam ? 'bg-white text-[#0B2A4A] shadow-sm' : 'text-slate-600'
                }`}
              >
                Prestasi Individu
              </button>
              <button
                type="button"
                onClick={() => setIsTeam(true)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                  isTeam ? 'bg-white text-[#0B2A4A] shadow-sm' : 'text-slate-600'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                Prestasi Tim / Kelompok
              </button>
            </div>
            <div className="text-right">
              <p className="text-[11px] text-slate-500">Estimasi Poin Otomatis</p>
              <p className="font-mono text-sm font-bold text-[#8E6506] tabular-nums">
                {scorePreview.basePoints} × {scorePreview.levelMultiplier} = {formatNumber(scorePreview.totalPoints)} poin
              </p>
            </div>
          </div>

          {/* Student Selector */}
          {students.length > 0 ? (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-slate-700">
                  {isTeam ? `Pilih Anggota Tim (${selectedStudentIds.length} dipilih, maks. 20)` : 'Pilih Nama Siswa *'}
                </label>
                {primaryStudent && (
                  <span className="text-[11px] font-mono text-slate-500">
                    NIS: {primaryStudent.nis} · {primaryStudent.kelas} · {primaryStudent.level}
                  </span>
                )}
              </div>
              <div className="relative mb-2">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input
                  value={studentQuery}
                  onChange={(e) => setStudentQuery(e.target.value)}
                  placeholder="Filter nama siswa, NIS, atau kelas..."
                  className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg"
                />
              </div>
              <div className="max-h-36 overflow-y-auto border border-slate-200 rounded-lg divide-y divide-slate-100">
                {filteredStudents.map((s) => {
                  const checked = selectedStudentIds.includes(s.id);
                  return (
                    <button
                      type="button"
                      key={s.id}
                      onClick={() => toggleStudent(s.id)}
                      className={`w-full px-3 py-2 flex items-center justify-between text-left text-xs transition-colors cursor-pointer ${
                        checked ? 'bg-teal-50/70 text-[#0B2A4A]' : 'hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <span>
                        <strong className="font-semibold">{s.fullName}</strong>{' '}
                        <span className="text-slate-500 font-mono">
                          · {s.nis} · {s.kelas} · {s.level}
                        </span>
                      </span>
                      <span
                        className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                          checked
                            ? 'bg-[#0D7A7E] border-[#0D7A7E] text-white'
                            : 'border-slate-300'
                        }`}
                      >
                        {checked && <Check className="w-3 h-3" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="grid sm:grid-cols-3 gap-3 bg-slate-50 p-4 rounded-lg border border-slate-200">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Siswa *</label>
                <input
                  value={manualName}
                  onChange={(e) => setManualName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Kelas</label>
                <input
                  value={manualClass}
                  onChange={(e) => setManualClass(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Jenjang</label>
                <select
                  value={manualLevel}
                  onChange={(e) => setManualLevel(e.target.value as 'SMP IT' | 'SMK IT')}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="SMP IT">SMP IT</option>
                  <option value="SMK IT">SMK IT</option>
                </select>
              </div>
            </div>
          )}

          {/* Event Details */}
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nama Kegiatan / Perlombaan *
              </label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Musabaqah Hifzhil Qur'an (MHQ) 10 Juz Tingkat Provinsi"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Kategori Prestasi *</label>
              <select
                value={categoryId}
                onChange={(e) => {
                  const nextCat = categories.find((c) => c.id === e.target.value);
                  setCategoryId(e.target.value);
                  setSubcategory(nextCat?.subcategories[0] || '');
                }}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.group === 'akademik' ? 'Akademik' : 'Nonakademik'})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Cabang / Subkategori</label>
              <select
                value={subcategory}
                onChange={(e) => setSubcategory(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {(activeCategory?.subcategories || []).map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
                <option value="Lainnya">Lainnya</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Tingkat Perlombaan *</label>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value as CompetitionLevel)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {COMPETITION_LEVELS.map((l) => (
                  <option key={l} value={l}>
                    {l} (×{pointSettings.levelMultipliers[l]})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Jenis Penghargaan *</label>
              <select
                value={award}
                onChange={(e) => setAward(e.target.value as AwardType)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {AWARD_TYPES.map((a) => (
                  <option key={a} value={a}>
                    {a} ({pointSettings.awardPoints[a]} poin)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Penyelenggara *</label>
              <input
                value={organizer}
                onChange={(e) => setOrganizer(e.target.value)}
                placeholder="Contoh: Kemenag Provinsi Lampung"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Guru Pembimbing</label>
              <input
                list="teachers-datalist"
                value={advisorName}
                onChange={(e) => setAdvisorName(e.target.value)}
                placeholder="Pilih atau ketik nama pembimbing"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <datalist id="teachers-datalist">
                {teachers.map((t) => (
                  <option key={t.id} value={t.fullName} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Tanggal Pelaksanaan *</label>
              <input
                type="date"
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Tempat Pelaksanaan</label>
              <input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Kota / Gedung pelaksanaan"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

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
            <div className="flex items-end">
              {canApproveDirectly && (
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 pb-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isPublic}
                    onChange={(e) => setIsPublic(e.target.checked)}
                    className="rounded border-slate-300 text-[#0D7A7E]"
                  />
                  Tampilkan di Galeri Prestasi Publik setelah disetujui
                </label>
              )}
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Keterangan / Deskripsi Prestasi</label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Ceritakan singkat capaian, karya, atau catatan pembimbing..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          {/* Uploads */}
          <div className="grid sm:grid-cols-2 gap-4 pt-3 border-t border-slate-100">
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700">
                Upload Sertifikat (JPG/PNG/PDF ≤300KB) atau Tautan
              </label>
              <label className="flex items-center justify-center gap-2 px-3 py-2.5 border border-dashed border-slate-300 hover:border-[#0D7A7E] rounded-lg text-xs font-medium text-slate-600 cursor-pointer">
                <FileUp className="w-4 h-4 text-[#0D7A7E]" />
                {certificateName ? certificateName : 'Pilih File Sertifikat'}
                <input
                  type="file"
                  accept="image/*,application/pdf"
                  onChange={handleUploadCert}
                  className="hidden"
                />
              </label>
              <input
                type="url"
                value={certificateUrl}
                onChange={(e) => setCertificateUrl(e.target.value)}
                placeholder="Atau tautan sertifikat (https://...)"
                className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg"
              />
            </div>
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700">
                Upload Foto Dokumentasi atau Tautan
              </label>
              <label className="flex items-center justify-center gap-2 px-3 py-2.5 border border-dashed border-slate-300 hover:border-[#0D7A7E] rounded-lg text-xs font-medium text-slate-600 cursor-pointer">
                <ImageIcon className="w-4 h-4 text-[#0D7A7E]" />
                {photoDataUrl ? 'Foto siap disimpan' : 'Pilih Foto Dokumentasi'}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleUploadPhoto}
                  className="hidden"
                />
              </label>
              <input
                type="url"
                value={photoUrl}
                onChange={(e) => setPhotoUrl(e.target.value)}
                placeholder="Atau tautan foto (https://...)"
                className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg"
              />
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="sticky bottom-0 bg-slate-50 border-t border-slate-200 px-6 py-4 flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg cursor-pointer"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave('draft')}
            className="px-4 py-2 text-xs font-semibold text-[#0B2A4A] bg-white border border-slate-300 hover:bg-slate-100 disabled:opacity-60 rounded-lg cursor-pointer"
          >
            Simpan Draft
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave('pending')}
            className="px-4 py-2 text-xs font-semibold text-white bg-[#0D7A7E] hover:bg-[#0A6165] disabled:opacity-60 rounded-lg cursor-pointer"
          >
            {saving ? 'Menyimpan...' : 'Ajukan Verifikasi'}
          </button>
          {canApproveDirectly && (
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave('approved')}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#0B2A4A] hover:bg-[#133E68] disabled:opacity-60 rounded-lg cursor-pointer"
            >
              {saving ? 'Menyimpan...' : 'Simpan & Setujui'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
