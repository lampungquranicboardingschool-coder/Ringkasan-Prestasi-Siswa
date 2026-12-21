import { useMemo, useState } from 'react';
import { Award, Save, SlidersHorizontal, Trophy } from 'lucide-react';
import { savePointSettings } from '../services/sipresData';
import {
  AWARD_TYPES,
  COMPETITION_LEVELS,
  type Achievement,
  type AwardType,
  type CompetitionLevel,
  type PointSettings,
  type Student,
  type UserProfile,
} from '../types/sipres';
import { formatNumber } from '../utils/formatters';

interface RankingsViewProps {
  effectiveRole: UserProfile['role'];
  achievements: Achievement[];
  students: Student[];
  pointSettings: PointSettings;
  activeYear: string;
  onRefresh: () => Promise<void>;
  onOpenPortfolio: (student: Student) => void;
}

type RankTab = 'siswa' | 'kelas' | 'smp' | 'smk' | 'tahunan';

export function RankingsView({
  effectiveRole,
  achievements,
  students,
  pointSettings,
  activeYear,
  onRefresh,
  onOpenPortfolio,
}: RankingsViewProps) {
  const [tab, setTab] = useState<RankTab>('siswa');
  const [showEditor, setShowEditor] = useState(false);
  const [draftPoints, setDraftPoints] = useState<PointSettings>(pointSettings);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  const isSuperAdmin = effectiveRole === 'super_admin';

  // Only verified/approved achievements count for rankings!
  const verified = useMemo(() => {
    return achievements.filter((a) => {
      if (a.status !== 'approved') return false;
      if (tab === 'tahunan' || activeYear === 'all') return true;
      return a.academicYear === activeYear;
    });
  }, [achievements, tab, activeYear]);

  const computePoints = (a: Achievement) => {
    const base = Number(pointSettings.awardPoints[a.award] ?? a.basePoints);
    const mult = Number(pointSettings.levelMultipliers[a.level] ?? a.levelMultiplier);
    return Math.round(base * mult * 10) / 10;
  };

  const studentRanking = useMemo(() => {
    const map = new Map<
      string,
      { id: string; name: string; kelas: string; level: string; count: number; points: number; gold: number }
    >();
    const studentById = new Map(students.map((s) => [s.id, s]));

    verified.forEach((a) => {
      if (tab === 'smp' && a.primaryStudentLevel !== 'SMP IT') return;
      if (tab === 'smk' && a.primaryStudentLevel !== 'SMK IT') return;
      const pts = computePoints(a);
      a.participantIds.forEach((pid, idx) => {
        const sObj = studentById.get(pid);
        const name = sObj?.fullName || a.participantsSummary[idx]?.split(' (')[0] || a.primaryStudentName;
        const kelas = sObj?.kelas || a.primaryStudentClass;
        const level = sObj?.level || a.primaryStudentLevel;
        if (tab === 'smp' && level !== 'SMP IT') return;
        if (tab === 'smk' && level !== 'SMK IT') return;
        const cur = map.get(pid) || { id: pid, name, kelas, level, count: 0, points: 0, gold: 0 };
        cur.count += 1;
        cur.points += pts;
        if (a.award === 'Juara 1') cur.gold += 1;
        map.set(pid, cur);
      });
    });

    return Array.from(map.values()).sort((a, b) => b.points - a.points || b.count - a.count);
  }, [verified, students, tab, pointSettings]);

  const classRanking = useMemo(() => {
    const map = new Map<string, { kelas: string; level: string; count: number; points: number; students: Set<string> }>();
    verified.forEach((a) => {
      const pts = computePoints(a);
      const cur = map.get(a.primaryStudentClass) || {
        kelas: a.primaryStudentClass,
        level: a.primaryStudentLevel,
        count: 0,
        points: 0,
        students: new Set<string>(),
      };
      cur.count += 1;
      cur.points += pts;
      a.participantIds.forEach((id) => cur.students.add(id));
      map.set(a.primaryStudentClass, cur);
    });
    return Array.from(map.values()).sort((a, b) => b.points - a.points || b.count - a.count);
  }, [verified, pointSettings]);

  const yearlyRanking = useMemo(() => {
    const map = new Map<string, { year: string; count: number; points: number; nasional: number; internasional: number }>();
    achievements
      .filter((a) => a.status === 'approved')
      .forEach((a) => {
        const cur = map.get(a.academicYear) || {
          year: a.academicYear,
          count: 0,
          points: 0,
          nasional: 0,
          internasional: 0,
        };
        cur.count += 1;
        cur.points += computePoints(a);
        if (a.level === 'Nasional') cur.nasional += 1;
        if (a.level === 'Internasional') cur.internasional += 1;
        map.set(a.academicYear, cur);
      });
    return Array.from(map.values()).sort((a, b) => b.points - a.points);
  }, [achievements, pointSettings]);

  const handleSaveSettings = async () => {
    setSaving(true);
    setMsg('');
    try {
      await savePointSettings(draftPoints);
      setMsg('Pengaturan bobot poin dan pengali tingkat berhasil disimpan.');
      setShowEditor(false);
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 animate-sipres-fade">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#0B2A4A]">
            Peringkat Prestasi Siswa
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Rumus otomatis: <span className="font-mono text-[#0B2A4A]">Poin Penghargaan × Pengali Tingkat</span> · Hanya menghitung prestasi yang disetujui.
          </p>
        </div>
        {isSuperAdmin && (
          <button
            type="button"
            onClick={() => {
              setDraftPoints(JSON.parse(JSON.stringify(pointSettings)) as PointSettings);
              setShowEditor((v) => !v);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#0B2A4A] bg-white border border-slate-200 hover:bg-slate-50 rounded-lg cursor-pointer self-start"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#0D7A7E]" />
            Atur Bobot Poin
          </button>
        )}
      </div>

      {msg && (
        <div className="px-4 py-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
          {msg}
        </div>
      )}

      {/* Admin Point Settings Editor */}
      {showEditor && isSuperAdmin && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <h2 className="text-base font-bold text-[#0B2A4A]">
            Konfigurasi Bobot Poin &amp; Pengali Kompetisi
          </h2>
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                Poin Dasar Penghargaan
              </h3>
              <div className="space-y-2">
                {AWARD_TYPES.map((award) => (
                  <div key={award} className="flex items-center justify-between gap-4">
                    <label className="text-xs font-medium text-slate-700">{award}</label>
                    <input
                      type="number"
                      min={0}
                      max={1000}
                      value={draftPoints.awardPoints[award] ?? 0}
                      onChange={(e) =>
                        setDraftPoints((prev) => ({
                          ...prev,
                          awardPoints: {
                            ...prev.awardPoints,
                            [award as AwardType]: Number(e.target.value) || 0,
                          },
                        }))
                      }
                      className="w-24 px-2.5 py-1.5 text-xs font-mono text-right border border-slate-300 rounded-md tabular-nums"
                    />
                  </div>
                ))}
              </div>
            </div>
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                Pengali Tingkat Kompetisi
              </h3>
              <div className="space-y-2">
                {COMPETITION_LEVELS.map((lvl) => (
                  <div key={lvl} className="flex items-center justify-between gap-4">
                    <label className="text-xs font-medium text-slate-700">{lvl}</label>
                    <input
                      type="number"
                      step={0.1}
                      min={0}
                      max={20}
                      value={draftPoints.levelMultipliers[lvl] ?? 1}
                      onChange={(e) =>
                        setDraftPoints((prev) => ({
                          ...prev,
                          levelMultipliers: {
                            ...prev.levelMultipliers,
                            [lvl as CompetitionLevel]: Number(e.target.value) || 0,
                          },
                        }))
                      }
                      className="w-24 px-2.5 py-1.5 text-xs font-mono text-right border border-slate-300 rounded-md tabular-nums"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setShowEditor(false)}
              className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 rounded-lg cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleSaveSettings}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0B2A4A] hover:bg-[#133E68] rounded-lg cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? 'Menyimpan...' : 'Simpan Konfigurasi'}
            </button>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg w-fit">
        {[
          { id: 'siswa' as RankTab, label: 'Ranking Siswa' },
          { id: 'kelas' as RankTab, label: 'Ranking Kelas' },
          { id: 'smp' as RankTab, label: 'SMP IT' },
          { id: 'smk' as RankTab, label: 'SMK IT' },
          { id: 'tahunan' as RankTab, label: 'Tahunan' },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
              tab === item.id ? 'bg-white text-[#0B2A4A] shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Top 3 Podium for Student Rankings */}
      {(tab === 'siswa' || tab === 'smp' || tab === 'smk') && studentRanking.length > 0 && (
        <div className="grid md:grid-cols-3 gap-4">
          {studentRanking.slice(0, 3).map((item, idx) => (
            <div
              key={item.id}
              className={`rounded-xl p-5 border ${
                idx === 0
                  ? 'bg-[#0B2A4A] text-white border-[#0B2A4A]'
                  : 'bg-white text-[#0B2A4A] border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <span className={`text-xs font-bold font-mono ${idx === 0 ? 'text-[#E2B84A]' : 'text-[#0D7A7E]'}`}>
                  Peringkat #{idx + 1}
                </span>
                <Trophy className={`w-5 h-5 ${idx === 0 ? 'text-[#E2B84A]' : idx === 1 ? 'text-slate-400' : 'text-[#C69214]'}`} />
              </div>
              <h3 className="text-base font-bold truncate">{item.name}</h3>
              <p className={`text-xs mt-0.5 ${idx === 0 ? 'text-slate-300' : 'text-slate-500'}`}>
                {item.kelas} · {item.level}
              </p>
              <div className="mt-4 pt-3 border-t border-current/10 flex items-center justify-between">
                <span className={`text-xs ${idx === 0 ? 'text-slate-200' : 'text-slate-600'}`}>
                  {item.count} prestasi · {item.gold} Juara 1
                </span>
                <span className={`font-mono text-lg font-extrabold tabular-nums ${idx === 0 ? 'text-[#E2B84A]' : 'text-[#8E6506]'}`}>
                  {formatNumber(item.points)}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          {(tab === 'siswa' || tab === 'smp' || tab === 'smk') && (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Peringkat</th>
                  <th className="py-3 px-4">Nama Siswa</th>
                  <th className="py-3 px-4">Kelas / Jenjang</th>
                  <th className="py-3 px-4 text-right">Prestasi</th>
                  <th className="py-3 px-4 text-right">Juara 1</th>
                  <th className="py-3 px-4 text-right">Total Poin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {studentRanking.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-slate-500">
                      Belum ada prestasi terverifikasi pada kategori peringkat ini.
                    </td>
                  </tr>
                ) : (
                  studentRanking.map((row, idx) => {
                    const stu = students.find((s) => s.id === row.id);
                    return (
                      <tr key={row.id} className="hover:bg-slate-50">
                        <td className="py-3 px-4 font-mono text-xs font-bold text-[#0B2A4A] tabular-nums">
                          #{idx + 1}
                        </td>
                        <td className="py-3 px-4">
                          {stu ? (
                            <button
                              type="button"
                              onClick={() => onOpenPortfolio(stu)}
                              className="font-semibold text-[#0B2A4A] hover:text-[#0D7A7E] cursor-pointer text-left"
                            >
                              {row.name}
                            </button>
                          ) : (
                            <span className="font-semibold text-[#0B2A4A]">{row.name}</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600">
                          {row.kelas} · {row.level}
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">{row.count}</td>
                        <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">{row.gold}</td>
                        <td className="py-3 px-4 text-right font-mono text-sm font-bold text-[#8E6506] tabular-nums">
                          {formatNumber(row.points)}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          )}

          {tab === 'kelas' && (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Peringkat</th>
                  <th className="py-3 px-4">Kelas</th>
                  <th className="py-3 px-4">Jenjang</th>
                  <th className="py-3 px-4 text-right">Siswa Berprestasi</th>
                  <th className="py-3 px-4 text-right">Total Prestasi</th>
                  <th className="py-3 px-4 text-right">Total Poin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {classRanking.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-slate-500">Belum ada data ranking kelas.</td>
                  </tr>
                ) : (
                  classRanking.map((row, idx) => (
                    <tr key={row.kelas} className="hover:bg-slate-50">
                      <td className="py-3 px-4 font-mono text-xs font-bold text-[#0B2A4A] tabular-nums">#{idx + 1}</td>
                      <td className="py-3 px-4 font-semibold text-[#0B2A4A]">{row.kelas}</td>
                      <td className="py-3 px-4 text-xs text-slate-600">{row.level}</td>
                      <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">{row.students.size}</td>
                      <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">{row.count}</td>
                      <td className="py-3 px-4 text-right font-mono text-sm font-bold text-[#8E6506] tabular-nums">{formatNumber(row.points)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}

          {tab === 'tahunan' && (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Tahun Ajaran</th>
                  <th className="py-3 px-4 text-right">Total Prestasi</th>
                  <th className="py-3 px-4 text-right">Nasional</th>
                  <th className="py-3 px-4 text-right">Internasional</th>
                  <th className="py-3 px-4 text-right">Total Poin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {yearlyRanking.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-slate-500">Belum ada data ranking tahunan.</td>
                  </tr>
                ) : (
                  yearlyRanking.map((row) => (
                    <tr key={row.year} className="hover:bg-slate-50">
                      <td className="py-3 px-4 font-semibold text-[#0B2A4A] inline-flex items-center gap-2">
                        <Award className="w-4 h-4 text-[#C69214]" />
                        {row.year}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">{row.count}</td>
                      <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">{row.nasional}</td>
                      <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">{row.internasional}</td>
                      <td className="py-3 px-4 text-right font-mono text-sm font-bold text-[#8E6506] tabular-nums">{formatNumber(row.points)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
