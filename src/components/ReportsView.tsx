import { useMemo, useState } from 'react';
import { Download, FileText, Printer } from 'lucide-react';
import { SchoolLetterhead } from './SchoolLetterhead';
import type {
  Achievement,
  Category,
  SchoolSettings,
  Student,
} from '../types/sipres';
import {
  exportAchievementsToExcel,
  formatIndonesianDate,
  formatNumber,
} from '../utils/formatters';

interface ReportsViewProps {
  achievements: Achievement[];
  students: Student[];
  categories: Category[];
  schoolSettings: SchoolSettings;
  activeYear: string;
  years: string[];
}

type ReportKind =
  | 'per_siswa'
  | 'per_kelas'
  | 'per_jenjang'
  | 'per_kategori'
  | 'per_tahun'
  | 'akreditasi'
  | 'yayasan'
  | 'rapor_pendidikan';

const REPORT_OPTIONS: { id: ReportKind; label: string; description: string }[] = [
  { id: 'per_siswa', label: 'Laporan Prestasi per Siswa', description: 'Rekap capaian terverifikasi untuk satu siswa.' },
  { id: 'per_kelas', label: 'Laporan Prestasi per Kelas', description: 'Daftar prestasi seluruh siswa pada kelas terpilih.' },
  { id: 'per_jenjang', label: 'Laporan Prestasi per Jenjang', description: 'Pemisahan capaian SMP IT atau SMK IT.' },
  { id: 'per_kategori', label: 'Laporan Prestasi per Kategori', description: 'Akademik, Keislaman, Teknologi, Olahraga, Seni, Organisasi.' },
  { id: 'per_tahun', label: 'Laporan per Tahun Ajaran', description: 'Arsip capaian satu periode tahun ajaran.' },
  { id: 'akreditasi', label: 'Laporan Akreditasi Sekolah', description: 'Ringkasan resmi bukti prestasi untuk instrumen akreditasi.' },
  { id: 'yayasan', label: 'Rekap Laporan Yayasan', description: 'Laporan manajerial bagi pengurus Yayasan LQBS.' },
  { id: 'rapor_pendidikan', label: 'Rapor Pendidikan & Evaluasi', description: 'Data evaluasi mutu dan distribusi capaian siswa.' },
];

export function ReportsView({
  achievements,
  students,
  categories,
  schoolSettings,
  activeYear,
  years,
}: ReportsViewProps) {
  const [kind, setKind] = useState<ReportKind>('akreditasi');
  const [yearFilter, setYearFilter] = useState(activeYear);
  const [studentId, setStudentId] = useState(students[0]?.id || '');
  const [classFilter, setClassFilter] = useState('');
  const [levelFilter, setLevelFilter] = useState<'SMP IT' | 'SMK IT'>('SMK IT');
  const [categoryId, setCategoryId] = useState(categories[0]?.id || '');

  const classes = useMemo(() => {
    const s = new Set<string>(achievements.map((a) => a.primaryStudentClass).filter(Boolean));
    students.forEach((st) => s.add(st.kelas));
    return Array.from(s).sort();
  }, [achievements, students]);

  const rows = useMemo(() => {
    return achievements.filter((a) => {
      if (a.status !== 'approved') return false;
      if (yearFilter !== 'all' && a.academicYear !== yearFilter) return false;
      if (kind === 'per_siswa' && studentId) {
        return a.participantIds.includes(studentId) || a.primaryStudentId === studentId;
      }
      if (kind === 'per_kelas' && classFilter) {
        return a.primaryStudentClass === classFilter;
      }
      if (kind === 'per_jenjang') {
        return a.primaryStudentLevel === levelFilter;
      }
      if (kind === 'per_kategori' && categoryId) {
        return a.categoryId === categoryId;
      }
      return true;
    });
  }, [achievements, yearFilter, kind, studentId, classFilter, levelFilter, categoryId]);

  const activeOption = REPORT_OPTIONS.find((o) => o.id === kind)!;
  const totalPoints = rows.reduce((sum, r) => sum + r.totalPoints, 0);

  return (
    <div className="space-y-6 animate-sipres-fade">
      {/* Controls */}
      <div className="no-print space-y-5">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-[#0B2A4A]">
              Laporan &amp; Dokumen Resmi
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Otomatis menggunakan kop resmi Lampung Qur&apos;anic Bilingual School — SMK IT LQBS.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => exportAchievementsToExcel(rows, `laporan-${kind}-${yearFilter}.xlsx`)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0B2A4A] bg-white border border-slate-200 hover:bg-slate-50 rounded-lg cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export Excel
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0B2A4A] hover:bg-[#133E68] rounded-lg cursor-pointer"
            >
              <Printer className="w-4 h-4 text-[#E2B84A]" />
              Cetak / Simpan PDF
            </button>
          </div>
        </div>

        {/* Report Selector Grid */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {REPORT_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setKind(opt.id)}
              className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                kind === opt.id
                  ? 'bg-[#0B2A4A] text-white border-[#0B2A4A]'
                  : 'bg-white text-[#0B2A4A] border-slate-200 hover:border-[#0D7A7E]'
              }`}
            >
              <FileText className={`w-4 h-4 mb-2 ${kind === opt.id ? 'text-[#E2B84A]' : 'text-[#0D7A7E]'}`} />
              <p className="text-xs font-bold leading-snug">{opt.label}</p>
              <p className={`text-[11px] mt-1 leading-relaxed ${kind === opt.id ? 'text-slate-300' : 'text-slate-500'}`}>
                {opt.description}
              </p>
            </button>
          ))}
        </div>

        {/* Contextual Parameters */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">Tahun Ajaran</label>
            <select value={yearFilter} onChange={(e) => setYearFilter(e.target.value)} className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-white">
              <option value="all">Seluruh Tahun Ajaran</option>
              {years.map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>
          {kind === 'per_siswa' && (
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">Pilih Siswa</label>
              <select value={studentId} onChange={(e) => setStudentId(e.target.value)} className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-white">
                {students.map((s) => <option key={s.id} value={s.id}>{s.fullName} ({s.kelas})</option>)}
              </select>
            </div>
          )}
          {kind === 'per_kelas' && (
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">Pilih Kelas</label>
              <select value={classFilter} onChange={(e) => setClassFilter(e.target.value)} className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-white">
                <option value="">Semua Kelas</option>
                {classes.map((k) => <option key={k} value={k}>{k}</option>)}
              </select>
            </div>
          )}
          {kind === 'per_jenjang' && (
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">Jenjang</label>
              <select value={levelFilter} onChange={(e) => setLevelFilter(e.target.value as 'SMP IT' | 'SMK IT')} className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-white">
                <option value="SMK IT">SMK IT</option>
                <option value="SMP IT">SMP IT</option>
              </select>
            </div>
          )}
          {kind === 'per_kategori' && (
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">Kategori</label>
              <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-white">
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
          )}
        </div>
      </div>

      {/* Printable Official Document Sheet */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-10 print-container">
        <SchoolLetterhead
          alwaysVisible
          settings={schoolSettings}
          documentTitle={activeOption.label.toUpperCase()}
          subtitle={`Tahun Ajaran: ${yearFilter === 'all' ? 'Seluruh Periode' : yearFilter} · Tanggal Cetak: ${formatIndonesianDate(new Date().toISOString())}`}
        />

        {/* Summary Metrics Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6 pb-5 border-b border-slate-200 text-xs">
          <div>
            <p className="text-slate-500">Total Prestasi</p>
            <p className="text-lg font-extrabold text-[#0B2A4A] tabular-nums">{rows.length}</p>
          </div>
          <div>
            <p className="text-slate-500">Nasional / Internasional</p>
            <p className="text-lg font-extrabold text-[#0D7A7E] tabular-nums">
              {rows.filter((r) => r.level === 'Nasional' || r.level === 'Internasional').length}
            </p>
          </div>
          <div>
            <p className="text-slate-500">Peraih Juara 1</p>
            <p className="text-lg font-extrabold text-[#0B2A4A] tabular-nums">
              {rows.filter((r) => r.award === 'Juara 1').length}
            </p>
          </div>
          <div>
            <p className="text-slate-500">Total Poin</p>
            <p className="text-lg font-extrabold text-[#8E6506] tabular-nums">
              {formatNumber(totalPoints)}
            </p>
          </div>
        </div>

        {/* Report Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse border border-slate-200 text-xs">
            <thead>
              <tr className="bg-[#0B2A4A] text-white">
                <th className="py-2.5 px-3 border border-slate-300">No</th>
                <th className="py-2.5 px-3 border border-slate-300">Nama Siswa</th>
                <th className="py-2.5 px-3 border border-slate-300">Kelas / Jenjang</th>
                <th className="py-2.5 px-3 border border-slate-300">Nama Perlombaan &amp; Penyelenggara</th>
                <th className="py-2.5 px-3 border border-slate-300">Kategori</th>
                <th className="py-2.5 px-3 border border-slate-300">Tingkat / Peringkat</th>
                <th className="py-2.5 px-3 border border-slate-300 text-right">Poin</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500">
                    Tidak ada prestasi terverifikasi untuk parameter laporan ini.
                  </td>
                </tr>
              ) : (
                rows.map((r, idx) => (
                  <tr key={r.id} className={idx % 2 === 1 ? 'bg-slate-50/70' : 'bg-white'}>
                    <td className="py-2 px-3 border border-slate-200 tabular-nums">{idx + 1}</td>
                    <td className="py-2 px-3 border border-slate-200 font-medium">{r.participantsSummary.join(', ')}</td>
                    <td className="py-2 px-3 border border-slate-200">{r.primaryStudentClass} · {r.primaryStudentLevel}</td>
                    <td className="py-2 px-3 border border-slate-200">
                      <div className="font-semibold text-[#0B2A4A]">{r.title}</div>
                      <div className="text-[10px] text-slate-500">{r.organizer} · {formatIndonesianDate(r.eventDate)}</div>
                    </td>
                    <td className="py-2 px-3 border border-slate-200">{r.categoryName.replace('Prestasi ', '')}</td>
                    <td className="py-2 px-3 border border-slate-200">{r.level} · {r.award}</td>
                    <td className="py-2 px-3 border border-slate-200 text-right font-mono tabular-nums">{formatNumber(r.totalPoints)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Official Signature Block */}
        <div className="mt-10 flex justify-between items-end gap-8 text-xs print-break-inside-avoid">
          <div className="text-slate-500">
            <p>Dokumen ini dihasilkan secara otomatis oleh SIPRES LQBS.</p>
          </div>
          <div className="text-center w-64">
            <p className="text-slate-700">Lampung Selatan, {formatIndonesianDate(new Date().toISOString())}</p>
            <p className="text-slate-700 mt-0.5">Kepala {schoolSettings.schoolName},</p>
            <div className="h-16" />
            <p className="font-bold text-[#0B2A4A] underline">{schoolSettings.principalName}</p>
            <p className="font-mono text-[11px] text-slate-600">NIP. {schoolSettings.principalNip}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
