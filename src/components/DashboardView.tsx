import { useMemo } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowUpRight,
  Clock,
  Database,
  Plus,
  UserPlus,
} from 'lucide-react';
import {
  COMPETITION_LEVELS,
  STATUS_COLORS,
  STATUS_LABELS,
  type Achievement,
  type AppView,
  type Category,
  type Student,
  type UserProfile,
} from '../types/sipres';
import { formatIndonesianDate, formatMonthShort } from '../utils/formatters';

interface DashboardViewProps {
  user: UserProfile;
  effectiveRole: UserProfile['role'];
  achievements: Achievement[];
  students: Student[];
  categories: Category[];
  activeYear: string;
  onNavigate: (view: AppView) => void;
  onOpenNewAchievement: () => void;
  onSeedDemo: () => void;
  seeding: boolean;
}

const CHART_PALETTE = ['#0B2A4A', '#0D7A7E', '#C69214', '#2A5C8A', '#3B9B9E', '#8E6506'];

export function DashboardView({
  effectiveRole,
  achievements,
  students,
  categories,
  activeYear,
  onNavigate,
  onOpenNewAchievement,
  onSeedDemo,
  seeding,
}: DashboardViewProps) {
  const yearFiltered = useMemo(() => {
    if (activeYear === 'all') return achievements;
    return achievements.filter((a) => a.academicYear === activeYear);
  }, [achievements, activeYear]);

  const approved = useMemo(
    () => yearFiltered.filter((a) => a.status === 'approved'),
    [yearFiltered]
  );

  const stats = useMemo(() => {
    const uniqueStudents = new Set<string>();
    approved.forEach((a) => a.participantIds.forEach((id) => uniqueStudents.add(id)));

    return {
      total: yearFiltered.length,
      approved: approved.length,
      akademik: approved.filter((a) => a.categoryGroup === 'akademik').length,
      nonakademik: approved.filter((a) => a.categoryGroup === 'nonakademik').length,
      siswaBerprestasi: uniqueStudents.size,
      pending: yearFiltered.filter((a) => a.status === 'pending' || a.status === 'revision').length,
      kecamatan: approved.filter((a) => a.level === 'Kecamatan').length,
      kabupaten: approved.filter((a) => a.level === 'Kabupaten').length,
      provinsi: approved.filter((a) => a.level === 'Provinsi').length,
      nasional: approved.filter((a) => a.level === 'Nasional').length,
      internasional: approved.filter((a) => a.level === 'Internasional').length,
    };
  }, [yearFiltered, approved]);

  // Chart 1: Perkembangan prestasi per bulan
  const monthlyData = useMemo(() => {
    const map = new Map<string, { label: string; sortKey: string; total: number; akademik: number; nonakademik: number }>();
    yearFiltered.forEach((a) => {
      if (!a.eventDate) return;
      const sortKey = a.eventDate.slice(0, 7);
      const label = formatMonthShort(a.eventDate);
      const cur = map.get(sortKey) || { label, sortKey, total: 0, akademik: 0, nonakademik: 0 };
      cur.total += 1;
      if (a.categoryGroup === 'akademik') cur.akademik += 1;
      else cur.nonakademik += 1;
      map.set(sortKey, cur);
    });
    return Array.from(map.values()).sort((a, b) => a.sortKey.localeCompare(b.sortKey));
  }, [yearFiltered]);

  // Chart 2: Prestasi berdasarkan kategori
  const categoryData = useMemo(() => {
    const map = new Map<string, number>();
    categories.forEach((c) => map.set(c.name, 0));
    approved.forEach((a) => {
      map.set(a.categoryName, (map.get(a.categoryName) || 0) + 1);
    });
    return Array.from(map.entries())
      .map(([name, jumlah]) => ({
        name: name.replace('Prestasi ', ''),
        jumlah,
      }))
      .sort((a, b) => b.jumlah - a.jumlah);
  }, [approved, categories]);

  // Chart 3: Prestasi berdasarkan tingkat kejuaraan
  const levelData = useMemo(() => {
    return COMPETITION_LEVELS.map((level) => ({
      tingkat: level,
      jumlah: approved.filter((a) => a.level === level).length,
    }));
  }, [approved]);

  // Chart 4: Prestasi SMK IT berdasarkan kategori
  const smkData = useMemo(() => {
    const map = new Map<string, number>();
    approved
      .filter((a) => a.primaryStudentLevel === 'SMK IT')
      .forEach((a) => {
        const key = a.categoryName.replace('Prestasi ', '');
        map.set(key, (map.get(key) || 0) + 1);
      });
    return Array.from(map.entries()).map(([name, value]) => ({ name, value }));
  }, [approved]);

  // Chart 5: Perbandingan prestasi antarkelas
  const classData = useMemo(() => {
    const map = new Map<string, { kelas: string; jumlah: number; poin: number }>();
    approved.forEach((a) => {
      const cur = map.get(a.primaryStudentClass) || { kelas: a.primaryStudentClass, jumlah: 0, poin: 0 };
      cur.jumlah += 1;
      cur.poin += a.totalPoints;
      map.set(a.primaryStudentClass, cur);
    });
    return Array.from(map.values())
      .sort((a, b) => b.poin - a.poin)
      .slice(0, 8);
  }, [approved]);

  const pendingList = useMemo(
    () => yearFiltered.filter((a) => a.status === 'pending' || a.status === 'revision').slice(0, 5),
    [yearFiltered]
  );

  const isEmpty = achievements.length === 0 && students.length === 0;

  return (
    <div className="space-y-6 animate-sipres-fade">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#0B2A4A]">
            Ringkasan Prestasi Siswa
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Tahun ajaran {activeYear === 'all' ? 'seluruh periode' : activeYear} · {students.length} siswa terdaftar
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {effectiveRole === 'super_admin' && (
            <button
              type="button"
              onClick={() => onNavigate('users')}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-[#0B2A4A] bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" />
              Kelola Akun &amp; Password
            </button>
          )}
          <button
            type="button"
            onClick={onOpenNewAchievement}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0B2A4A] hover:bg-[#133E68] rounded-lg transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4 text-[#E2B84A]" />
            Catat Prestasi Baru
          </button>
        </div>
      </div>

      {/* Empty State with One-Time Seed Button for Super Admin */}
      {isEmpty && (
        <div className="bg-white border border-slate-200 rounded-xl p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="max-w-xl">
            <h2 className="text-lg font-bold text-[#0B2A4A]">
              Database SIPRES LQBS Siap Digunakan
            </h2>
            <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
              Belum ada data siswa atau prestasi yang tersimpan. Anda dapat mulai menambahkan data secara manual, mengimpor file Excel siswa, atau memuat data demonstrasi awal SMP IT &amp; SMK IT LQBS.
            </p>
          </div>
          {effectiveRole === 'super_admin' && (
            <button
              type="button"
              disabled={seeding}
              onClick={onSeedDemo}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#0B2A4A] bg-[#E2B84A] hover:bg-[#d6ab3b] disabled:opacity-60 rounded-lg transition-colors shrink-0 cursor-pointer"
            >
              <Database className="w-4 h-4" />
              {seeding ? 'Memuat Data...' : 'Muat Data Demonstrasi LQBS'}
            </button>
          )}
        </div>
      )}

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <KpiTile label="Total Prestasi" value={stats.total} note={`${stats.approved} terverifikasi`} />
        <KpiTile label="Prestasi Akademik" value={stats.akademik} note="Disetujui" accent="navy" />
        <KpiTile label="Nonakademik" value={stats.nonakademik} note="Disetujui" accent="teal" />
        <KpiTile label="Siswa Berprestasi" value={stats.siswaBerprestasi} note="Individu unik" accent="gold" />
        <KpiTile
          label="Menunggu Verifikasi"
          value={stats.pending}
          note="Perlu ditinjau"
          accent={stats.pending > 0 ? 'amber' : 'default'}
          onClick={() => onNavigate(effectiveRole === 'siswa' ? 'achievements' : 'verification')}
        />
      </div>

      {/* Tier Breakdown Strip (Kecamatan -> Internasional) */}
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-bold text-[#0B2A4A]">
            Sebaran Prestasi Terverifikasi Berdasarkan Tingkat
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('achievements')}
            className="text-xs font-semibold text-[#0D7A7E] hover:underline inline-flex items-center gap-1 cursor-pointer"
          >
            Lihat Rekapitulasi
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-100">
          <LevelCounter label="Kecamatan" value={stats.kecamatan} />
          <LevelCounter label="Kabupaten" value={stats.kabupaten} />
          <LevelCounter label="Provinsi" value={stats.provinsi} />
          <LevelCounter label="Nasional" value={stats.nasional} highlight />
          <LevelCounter label="Internasional" value={stats.internasional} highlightGold />
        </div>
      </div>

      {/* Charts Row 1 */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-sm font-bold text-[#0B2A4A] mb-1">
            Perkembangan Prestasi per Bulan
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            Perbandingan capaian akademik dan nonakademik sepanjang tahun ajaran.
          </p>
          <div className="h-64 w-full">
            {monthlyData.length === 0 ? (
              <EmptyChartState />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthlyData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="lqbsNavyGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0B2A4A" stopOpacity={0.22} />
                      <stop offset="95%" stopColor="#0B2A4A" stopOpacity={0.02} />
                    </linearGradient>
                    <linearGradient id="lqbsTealGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0D7A7E" stopOpacity={0.22} />
                      <stop offset="95%" stopColor="#0D7A7E" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: 8,
                      border: '1px solid #E2E8F0',
                      fontSize: 12,
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Area
                    type="monotone"
                    dataKey="akademik"
                    name="Akademik"
                    stroke="#0B2A4A"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#lqbsNavyGrad)"
                  />
                  <Area
                    type="monotone"
                    dataKey="nonakademik"
                    name="Nonakademik"
                    stroke="#0D7A7E"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#lqbsTealGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-sm font-bold text-[#0B2A4A] mb-1">
            Prestasi Berdasarkan Tingkat
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            Distribusi jenjang kompetisi prestasi yang telah disetujui.
          </p>
          <div className="h-64 w-full">
            {approved.length === 0 ? (
              <EmptyChartState />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={levelData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="tingkat" tick={{ fontSize: 10, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{ borderRadius: 8, border: '1px solid #E2E8F0', fontSize: 12 }}
                  />
                  <Bar dataKey="jumlah" name="Jumlah" fill="#0B2A4A" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-sm font-bold text-[#0B2A4A] mb-1">
            Prestasi Berdasarkan Kategori
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            Seluruh jenjang SMP IT &amp; SMK IT.
          </p>
          <div className="h-60 w-full">
            {approved.length === 0 ? (
              <EmptyChartState />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={categoryData}
                  layout="vertical"
                  margin={{ top: 0, right: 16, left: 10, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={105}
                    tick={{ fontSize: 10, fill: '#334155' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #E2E8F0', fontSize: 12 }} />
                  <Bar dataKey="jumlah" name="Jumlah" fill="#0D7A7E" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-sm font-bold text-[#0B2A4A] mb-1">
            Grafik Prestasi SMK IT
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            Proporsi bidang lomba jenjang SMK IT.
          </p>
          <div className="h-60 w-full">
            {smkData.length === 0 ? (
              <EmptyChartState />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={smkData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={75}
                    paddingAngle={2}
                  >
                    {smkData.map((entry, idx) => (
                      <Cell key={entry.name} fill={CHART_PALETTE[idx % CHART_PALETTE.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #E2E8F0', fontSize: 12 }} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-sm font-bold text-[#0B2A4A] mb-1">
            Perbandingan Antarkelas
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            Berdasarkan total poin prestasi terverifikasi.
          </p>
          <div className="h-60 w-full">
            {classData.length === 0 ? (
              <EmptyChartState />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={classData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="kelas" tick={{ fontSize: 10, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #E2E8F0', fontSize: 12 }} />
                  <Bar dataKey="poin" name="Total Poin" fill="#C69214" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Pending Verification Queue */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-[#0B2A4A]">
              Antrian Verifikasi Terbaru
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Pengajuan prestasi yang menunggu pemeriksaan atau perbaikan dokumen.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate(effectiveRole === 'siswa' ? 'achievements' : 'verification')}
            className="text-xs font-semibold text-[#0D7A7E] hover:underline cursor-pointer"
          >
            Kelola Semua
          </button>
        </div>
        {pendingList.length === 0 ? (
          <div className="px-5 py-8 text-center text-sm text-slate-500 flex items-center justify-center gap-2">
            <Clock className="w-4 h-4 text-slate-300" />
            Seluruh pengajuan prestasi sudah diverifikasi.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {pendingList.map((a) => (
              <div
                key={a.id}
                className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-slate-50/70 transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#0B2A4A] truncate">{a.title}</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {a.primaryStudentName} · {a.primaryStudentClass} · {a.award} · Tingkat {a.level} · {formatIndonesianDate(a.eventDate)}
                  </p>
                </div>
                <span className={`text-xs font-semibold whitespace-nowrap shrink-0 ${STATUS_COLORS[a.status]}`}>
                  {STATUS_LABELS[a.status]}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function KpiTile({
  label,
  value,
  note,
  accent = 'default',
  onClick,
}: {
  label: string;
  value: number;
  note: string;
  accent?: 'default' | 'navy' | 'teal' | 'gold' | 'amber';
  onClick?: () => void;
}) {
  const numColor =
    accent === 'navy'
      ? 'text-[#0B2A4A]'
      : accent === 'teal'
        ? 'text-[#0D7A7E]'
        : accent === 'gold'
          ? 'text-[#8E6506]'
          : accent === 'amber'
            ? 'text-amber-700'
            : 'text-[#0B2A4A]';

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!onClick}
      className={`text-left bg-white border border-slate-200 rounded-xl p-5 transition-colors ${
        onClick ? 'hover:border-[#0D7A7E] cursor-pointer' : 'cursor-default'
      }`}
    >
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className={`text-3xl font-extrabold tabular-nums tracking-tight mt-2 ${numColor}`}>
        {value}
      </p>
      <p className="text-xs text-slate-400 mt-1">{note}</p>
    </button>
  );
}

function LevelCounter({
  label,
  value,
  highlight = false,
  highlightGold = false,
}: {
  label: string;
  value: number;
  highlight?: boolean;
  highlightGold?: boolean;
}) {
  return (
    <div className="pt-3 sm:pt-0 sm:pl-4 first:pl-0 first:pt-0">
      <p className="text-xs text-slate-500">{label}</p>
      <p
        className={`text-2xl font-bold tabular-nums mt-1 ${
          highlightGold
            ? 'text-[#8E6506]'
            : highlight
              ? 'text-[#0D7A7E]'
              : 'text-[#0B2A4A]'
        }`}
      >
        {value}
      </p>
    </div>
  );
}

function EmptyChartState() {
  return (
    <div className="h-full flex items-center justify-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-lg">
      Data grafik akan muncul setelah ada prestasi tersimpan.
    </div>
  );
}
