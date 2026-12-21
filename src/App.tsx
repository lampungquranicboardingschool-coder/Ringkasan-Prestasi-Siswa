import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import {
  Award,
  Bell,
  CheckSquare,
  FileBarChart2,
  FolderKanban,
  GraduationCap,
  Image,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  ShieldCheck,
  Trophy,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { AchievementFormModal } from './components/AchievementFormModal';
import { AchievementsTableView } from './components/AchievementsTableView';
import { AdminMasterView } from './components/AdminMasterView';
import { DashboardView } from './components/DashboardView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoginView } from './components/LoginView';
import { PublicGallery } from './components/PublicGallery';
import { RankingsView } from './components/RankingsView';
import { ReportsView } from './components/ReportsView';
import { StudentPortfolioView } from './components/StudentPortfolioView';
import { StudentsView } from './components/StudentsView';
import { auth, logOut, testConnection } from './lib/firebase';
import {
  ensureUserProfile,
  listAchievementsForRole,
  listCategories,
  listNotifications,
  listStudents,
  listTeachers,
  loadSettings,
  markNotificationRead,
  seedDemoData,
} from './services/sipresData';
import {
  DEFAULT_ACADEMIC_YEARS,
  DEFAULT_POINT_SETTINGS,
  DEFAULT_SCHOOL_SETTINGS,
  ROLE_LABELS,
  SCHOOL_LOGO_URL,
  type AcademicYearSettings,
  type Achievement,
  type AppNotification,
  type AppView,
  type Category,
  type PointSettings,
  type SchoolSettings,
  type Student,
  type Teacher,
  type UserProfile,
  type UserRole,
} from './types/sipres';
import { formatTimestamp } from './utils/formatters';

function SipresApp() {
  const [authReady, setAuthReady] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [screen, setScreen] = useState<'public' | 'login' | 'app'>('public');
  const [activeView, setActiveView] = useState<AppView>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Role preview toggle for Super Admin (UI-only view filter)
  const [previewRole, setPreviewRole] = useState<UserRole | null>(null);
  const effectiveRole: UserRole = previewRole || userProfile?.role || 'siswa';

  // Data state
  const [schoolSettings, setSchoolSettings] = useState<SchoolSettings>(DEFAULT_SCHOOL_SETTINGS);
  const [pointSettings, setPointSettings] = useState<PointSettings>(DEFAULT_POINT_SETTINGS);
  const [academicYears, setAcademicYears] = useState<AcademicYearSettings>(DEFAULT_ACADEMIC_YEARS);
  const [selectedYear, setSelectedYear] = useState<string>('2026/2027');
  const [categories, setCategories] = useState<Category[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [seeding, setSeeding] = useState(false);

  // Modals & Popovers
  const [achModalOpen, setAchModalOpen] = useState(false);
  const [editingAch, setEditingAch] = useState<Achievement | null>(null);
  const [portfolioStudent, setPortfolioStudent] = useState<Student | null>(null);
  const [notifOpen, setNotifOpen] = useState(false);

  // Startup connectivity check + public settings load
  useEffect(() => {
    testConnection();
    loadSettings().then((s) => {
      setSchoolSettings(s.school);
      setPointSettings(s.points);
      setAcademicYears(s.academicYears);
      setSelectedYear(s.academicYears.activeYear);
    });
  }, []);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        try {
          const profile = await ensureUserProfile(fbUser);
          setUserProfile(profile);
          setPreviewRole(null);
          setScreen('app');
        } catch (err) {
          console.error('Failed ensuring profile:', err);
          setUserProfile(null);
        }
      } else {
        setUserProfile(null);
        setPreviewRole(null);
        setScreen((prev) => (prev === 'app' ? 'public' : prev));
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const refreshAllData = useCallback(async () => {
    if (!userProfile) return;
    setDataLoading(true);
    try {
      const [settings, catData, stuData, tchData, achData, ntfData] = await Promise.all([
        loadSettings(),
        listCategories(userProfile.role !== 'siswa'),
        listStudents(),
        listTeachers(),
        listAchievementsForRole(userProfile),
        listNotifications(userProfile),
      ]);
      setSchoolSettings(settings.school);
      setPointSettings(settings.points);
      setAcademicYears(settings.academicYears);
      setCategories(catData);
      setStudents(stuData);
      setTeachers(tchData);
      setAchievements(achData);
      setNotifications(ntfData);
    } finally {
      setDataLoading(false);
    }
  }, [userProfile]);

  useEffect(() => {
    if (userProfile) {
      refreshAllData();
    }
  }, [userProfile, refreshAllData]);

  const handleSeedDemo = async () => {
    if (!userProfile || userProfile.role !== 'super_admin') return;
    setSeeding(true);
    try {
      await seedDemoData(userProfile);
      await refreshAllData();
    } finally {
      setSeeding(false);
    }
  };

  const handleLogout = async () => {
    await logOut();
    setScreen('public');
    setActiveView('dashboard');
  };

  const handleMarkRead = async (n: AppNotification) => {
    if (n.isRead) return;
    await markNotificationRead(n.id);
    setNotifications((prev) =>
      prev.map((item) => (item.id === n.id ? { ...item, isRead: true } : item))
    );
  };

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
  );

  const pendingCount = useMemo(
    () => achievements.filter((a) => a.status === 'pending').length,
    [achievements]
  );

  const navItems = useMemo(() => {
    const isStaff = ['super_admin', 'operator', 'pembimbing', 'wali_kelas'].includes(effectiveRole);
    const canVerify = ['super_admin', 'operator'].includes(effectiveRole);
    const isAdmin = effectiveRole === 'super_admin';

    return [
      { id: 'dashboard' as AppView, label: 'Dashboard', icon: LayoutDashboard, show: true },
      { id: 'students' as AppView, label: 'Data Siswa', icon: GraduationCap, show: isStaff },
      { id: 'achievements' as AppView, label: effectiveRole === 'siswa' ? 'Prestasi Saya' : 'Rekap Prestasi', icon: Award, show: true },
      { id: 'verification' as AppView, label: 'Verifikasi', icon: CheckSquare, show: canVerify, count: pendingCount },
      { id: 'rankings' as AppView, label: 'Peringkat', icon: Trophy, show: true },
      { id: 'gallery' as AppView, label: 'Galeri Publik', icon: Image, show: true },
      { id: 'reports' as AppView, label: 'Laporan Resmi', icon: FileBarChart2, show: isStaff },
      { id: 'teachers' as AppView, label: 'Guru Pembimbing', icon: UserCheck, show: isStaff },
      { id: 'categories' as AppView, label: 'Kategori Lomba', icon: FolderKanban, show: isAdmin },
      { id: 'users' as AppView, label: 'Akun & Pengguna', icon: Users, show: isAdmin },
      { id: 'settings' as AppView, label: 'Pengaturan', icon: Settings, show: isAdmin },
    ].filter((item) => item.show);
  }, [effectiveRole, pendingCount]);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#0B2A4A] flex flex-col items-center justify-center text-white">
        <div className="bg-white rounded-xl p-2.5 mb-4">
          <img src={SCHOOL_LOGO_URL} alt="Logo LQBS" className="w-16 h-16 object-contain" />
        </div>
        <p className="text-sm font-semibold tracking-wide text-[#E2B84A]">Memuat SIPRES LQBS...</p>
      </div>
    );
  }

  if (screen === 'public') {
    return (
      <PublicGallery
        settings={schoolSettings}
        isAuthenticated={Boolean(userProfile)}
        onGoToPortal={() => setScreen(userProfile ? 'app' : 'login')}
      />
    );
  }

  if (screen === 'login' || !userProfile) {
    return (
      <LoginView
        settings={schoolSettings}
        onViewPublicGallery={() => setScreen('public')}
      />
    );
  }

  const activeNavLabel =
    activeView === 'portfolio'
      ? 'Portofolio Siswa'
      : navItems.find((n) => n.id === activeView)?.label || 'Dashboard';

  return (
    <div className="min-h-screen bg-[#F4F7FA] flex">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="no-print fixed inset-0 z-40 bg-[#071D34]/60 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Navy Sidebar */}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-50 w-64 bg-[#071D34] text-slate-200 flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand */}
        <div className="h-16 px-5 border-b border-white/10 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="bg-white rounded-lg p-1 shrink-0">
              <img
                src={SCHOOL_LOGO_URL}
                alt="Logo LQBS"
                className="w-8 h-8 object-contain"
                referrerPolicy="no-referrer"
              />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-extrabold tracking-tight text-white truncate">
                SIPRES LQBS
              </p>
              <p className="text-[10px] text-[#E2B84A] truncate">SMK IT · SMP IT</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Nav List */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              activeView === item.id ||
              (activeView === 'portfolio' && item.id === 'students');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveView(item.id);
                  setSidebarOpen(false);
                }}
                className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0D7A7E] text-white'
                    : 'text-slate-300 hover:bg-white/8 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#E2B84A]' : 'text-slate-400'}`} />
                  <span className="truncate">{item.label}</span>
                </span>
                {typeof item.count === 'number' && item.count > 0 && (
                  <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#E2B84A] text-[#071D34] tabular-nums">
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom Role Info & Super Admin View Preview */}
        <div className="p-4 border-t border-white/10 space-y-3 shrink-0">
          {userProfile.role === 'super_admin' && (
            <div>
              <label className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                <ShieldCheck className="w-3 h-3 text-[#E2B84A]" />
                Pratinjau Peran
              </label>
              <select
                value={effectiveRole}
                onChange={(e) => {
                  const val = e.target.value as UserRole;
                  setPreviewRole(val === 'super_admin' ? null : val);
                  setActiveView('dashboard');
                }}
                className="w-full px-2.5 py-1.5 text-xs bg-white/10 border border-white/15 rounded-md text-white focus:outline-none"
              >
                {Object.entries(ROLE_LABELS).map(([k, v]) => (
                  <option key={k} value={k} className="text-slate-900">
                    {v}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex items-center justify-between gap-2 pt-1">
            <div className="min-w-0">
              <p className="text-xs font-bold text-white truncate">{userProfile.displayName}</p>
              <p className="text-[10px] text-[#E2B84A] truncate">{ROLE_LABELS[userProfile.role]}</p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Keluar"
              className="p-2 text-slate-300 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="no-print sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
              aria-label="Buka navigasi"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0 flex items-center gap-2 text-sm">
              <span className="hidden sm:inline text-slate-400">SIPRES LQBS</span>
              <span className="hidden sm:inline text-slate-300">/</span>
              <span className="font-bold text-[#0B2A4A] truncate">{activeNavLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              aria-label="Pilih Tahun Ajaran"
              className="px-2.5 py-1.5 text-xs font-semibold text-[#0B2A4A] bg-slate-50 border border-slate-200 rounded-lg cursor-pointer"
            >
              <option value="all">Semua TA</option>
              {academicYears.years.map((y) => (
                <option key={y} value={y}>
                  TA {y}
                </option>
              ))}
            </select>

            {/* Notifications Popover */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                className="relative p-2 text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
                aria-label="Notifikasi"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 bg-rose-600 text-white text-[9px] font-bold rounded-full flex items-center justify-center tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white border border-slate-200 rounded-xl shadow-lg z-40 overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                    <span className="text-xs font-bold text-[#0B2A4A]">Notifikasi</span>
                    <button type="button" onClick={() => setNotifOpen(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                    {notifications.length === 0 ? (
                      <p className="p-4 text-xs text-slate-500 text-center">Belum ada notifikasi.</p>
                    ) : (
                      notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => handleMarkRead(n)}
                          className={`w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors cursor-pointer ${
                            n.isRead ? 'opacity-70' : 'bg-teal-50/40'
                          }`}
                        >
                          <p className="text-xs font-bold text-[#0B2A4A]">{n.title}</p>
                          <p className="text-[11px] text-slate-600 mt-0.5 leading-snug">{n.message}</p>
                          <p className="text-[10px] text-slate-400 mt-1 font-mono">{formatTimestamp(n.createdAt)}</p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setScreen('public')}
              className="hidden sm:inline-flex items-center px-3 py-1.5 text-xs font-semibold text-[#0D7A7E] hover:bg-teal-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              Lihat Publik
            </button>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {dataLoading && achievements.length === 0 ? (
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 animate-pulse">
              {[1, 2, 3, 4, 5].map((k) => (
                <div key={k} className="h-28 bg-white border border-slate-200 rounded-xl" />
              ))}
            </div>
          ) : (
            <>
              {activeView === 'dashboard' && (
                <DashboardView
                  user={userProfile}
                  effectiveRole={effectiveRole}
                  achievements={achievements}
                  students={students}
                  categories={categories}
                  activeYear={selectedYear}
                  onNavigate={setActiveView}
                  onOpenNewAchievement={() => {
                    setEditingAch(null);
                    setAchModalOpen(true);
                  }}
                  onSeedDemo={handleSeedDemo}
                  seeding={seeding}
                />
              )}

              {activeView === 'students' && (
                <StudentsView
                  user={userProfile}
                  effectiveRole={effectiveRole}
                  students={students}
                  achievements={achievements}
                  activeYear={selectedYear}
                  years={academicYears.years}
                  onRefresh={refreshAllData}
                  onOpenPortfolio={(student) => {
                    setPortfolioStudent(student);
                    setActiveView('portfolio');
                  }}
                />
              )}

              {activeView === 'portfolio' && portfolioStudent && (
                <StudentPortfolioView
                  student={portfolioStudent}
                  achievements={achievements}
                  schoolSettings={schoolSettings}
                  onBack={() => setActiveView('students')}
                />
              )}

              {(activeView === 'achievements' || activeView === 'verification') && (
                <AchievementsTableView
                  key={activeView}
                  mode={activeView === 'verification' ? 'verification' : 'all'}
                  user={userProfile}
                  effectiveRole={effectiveRole}
                  achievements={achievements}
                  categories={categories}
                  schoolSettings={schoolSettings}
                  activeYear={selectedYear}
                  years={academicYears.years}
                  onRefresh={refreshAllData}
                  onOpenNew={() => {
                    setEditingAch(null);
                    setAchModalOpen(true);
                  }}
                  onOpenEdit={(a) => {
                    setEditingAch(a);
                    setAchModalOpen(true);
                  }}
                />
              )}

              {activeView === 'rankings' && (
                <RankingsView
                  effectiveRole={effectiveRole}
                  achievements={achievements}
                  students={students}
                  pointSettings={pointSettings}
                  activeYear={selectedYear}
                  onRefresh={refreshAllData}
                  onOpenPortfolio={(student) => {
                    setPortfolioStudent(student);
                    setActiveView('portfolio');
                  }}
                />
              )}

              {activeView === 'gallery' && (
                <PublicGallery
                  embedded
                  settings={schoolSettings}
                  isAuthenticated
                  onGoToPortal={() => setActiveView('dashboard')}
                />
              )}

              {activeView === 'reports' && (
                <ReportsView
                  achievements={achievements}
                  students={students}
                  categories={categories}
                  schoolSettings={schoolSettings}
                  activeYear={selectedYear}
                  years={academicYears.years}
                />
              )}

              {(activeView === 'teachers' ||
                activeView === 'categories' ||
                activeView === 'users' ||
                activeView === 'settings') && (
                <AdminMasterView
                  section={activeView}
                  user={userProfile}
                  effectiveRole={effectiveRole}
                  teachers={teachers}
                  categories={categories}
                  students={students}
                  achievements={achievements}
                  schoolSettings={schoolSettings}
                  academicYears={academicYears}
                  onRefresh={refreshAllData}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Achievement Form Modal */}
      <AchievementFormModal
        open={achModalOpen}
        onClose={() => {
          setAchModalOpen(false);
          setEditingAch(null);
        }}
        user={userProfile}
        effectiveRole={effectiveRole}
        students={students}
        teachers={teachers}
        categories={categories}
        pointSettings={pointSettings}
        activeYear={selectedYear}
        years={academicYears.years}
        editing={editingAch}
        onSaved={refreshAllData}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <SipresApp />
    </ErrorBoundary>
  );
}
