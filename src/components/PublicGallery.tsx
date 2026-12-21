import { useEffect, useMemo, useState } from 'react';
import {
  Award,
  ChevronRight,
  FileText,
  LogIn,
  Search,
  Trophy,
  X,
} from 'lucide-react';
import {
  getAchievementMedia,
  listCategories,
  listPublicGallery,
} from '../services/sipresData';
import {
  CAMPUS_HERO_URL,
  QURAN_IMAGE_URL,
  ROBOTICS_IMAGE_URL,
  SCHOOL_LOGO_URL,
  type Achievement,
  type AchievementMedia,
  type Category,
  type SchoolSettings,
} from '../types/sipres';
import { formatIndonesianDate, sanitizeUrl } from '../utils/formatters';

interface PublicGalleryProps {
  settings: SchoolSettings;
  isAuthenticated: boolean;
  onGoToPortal: () => void;
  embedded?: boolean;
}

export function PublicGallery({
  settings,
  isAuthenticated,
  onGoToPortal,
  embedded = false,
}: PublicGalleryProps) {
  const [items, setItems] = useState<Achievement[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [yearFilter, setYearFilter] = useState('all');
  const [mediaTab, setMediaTab] = useState<'foto' | 'sertifikat'>('foto');
  const [selected, setSelected] = useState<Achievement | null>(null);
  const [selectedMedia, setSelectedMedia] = useState<AchievementMedia | null>(null);
  const [loadingMedia, setLoadingMedia] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([listPublicGallery(), listCategories(false)])
      .then(([achData, catData]) => {
        if (!active) return;
        setItems(achData);
        setCategories(catData);
      })
      .catch(() => {
        if (!active) return;
        setItems([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleOpenDetail = async (item: Achievement) => {
    setSelected(item);
    setSelectedMedia(null);
    if (item.hasCertificateUpload || item.hasPhotoUpload) {
      setLoadingMedia(true);
      const media = await getAchievementMedia(item.id);
      setSelectedMedia(media);
      setLoadingMedia(false);
    }
  };

  const years = useMemo(() => {
    const set = new Set<string>(items.map((i) => i.academicYear).filter(Boolean));
    return Array.from(set).sort().reverse();
  }, [items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((a) => {
      if (categoryFilter !== 'all' && a.categoryId !== categoryFilter && a.categoryName !== categoryFilter) {
        return false;
      }
      if (yearFilter !== 'all' && a.academicYear !== yearFilter) return false;
      if (mediaTab === 'sertifikat' && !a.certificateUrl && !a.certificateName && !a.hasCertificateUpload) {
        return false;
      }
      if (!q) return true;
      return (
        a.title.toLowerCase().includes(q) ||
        a.primaryStudentName.toLowerCase().includes(q) ||
        a.participantsSummary.some((p) => p.toLowerCase().includes(q)) ||
        a.organizer.toLowerCase().includes(q)
      );
    });
  }, [items, categoryFilter, yearFilter, mediaTab, search]);

  const stats = useMemo(() => {
    return {
      total: items.length,
      nasional: items.filter((i) => i.level === 'Nasional' || i.level === 'Internasional').length,
      provinsi: items.filter((i) => i.level === 'Provinsi').length,
      juara1: items.filter((i) => i.award === 'Juara 1').length,
    };
  }, [items]);

  const getFallbackImage = (item: Achievement) => {
    const cat = item.categoryName.toLowerCase();
    if (cat.includes('islam') || cat.includes('quran') || cat.includes('tahfidz')) {
      return QURAN_IMAGE_URL;
    }
    if (cat.includes('teknologi') || cat.includes('robot')) {
      return ROBOTICS_IMAGE_URL;
    }
    return CAMPUS_HERO_URL;
  };

  return (
    <div className={embedded ? '' : 'min-h-screen bg-[#F4F7FA] flex flex-col'}>
      {/* Clean 3-Zone Top Bar Contract (only when standalone public page) */}
      {!embedded && (
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
            <a
              href="#top"
              className="text-lg font-extrabold tracking-tight text-[#0B2A4A] whitespace-nowrap shrink-0 flex items-center gap-2.5"
            >
              <img
                src={SCHOOL_LOGO_URL}
                alt="Logo LQBS"
                className="w-8 h-8 object-contain"
                referrerPolicy="no-referrer"
              />
              SIPRES LQBS
            </a>
            <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
              <a href="#sorotan" className="hover:text-[#0B2A4A] transition-colors whitespace-nowrap shrink-0">
                Sorotan
              </a>
              <a href="#galeri" className="hover:text-[#0B2A4A] transition-colors whitespace-nowrap shrink-0">
                Galeri Prestasi
              </a>
              <a href="#bidang" className="hover:text-[#0B2A4A] transition-colors whitespace-nowrap shrink-0">
                Bidang Lomba
              </a>
            </nav>
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={onGoToPortal}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0B2A4A] hover:bg-[#133E68] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5 text-[#E2B84A]" />
                {isAuthenticated ? 'Buka Dashboard' : 'Masuk Portal'}
              </button>
            </div>
          </div>
        </header>
      )}

      {/* Hero Showcase (standalone) */}
      {!embedded && (
        <section id="top" className="relative bg-[#0B2A4A] text-white overflow-hidden">
          <img
            src={CAMPUS_HERO_URL}
            alt="Kampus Lampung Qur'anic Bilingual School"
            className="absolute inset-0 w-full h-full object-cover opacity-35"
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#071D34]/95 via-[#0B2A4A]/85 to-[#0B2A4A]/45" />
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 grid lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7">
              <p className="text-xs font-semibold tracking-wider uppercase text-[#E2B84A] mb-3">
                {settings.institutionName}
              </p>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight text-white [text-wrap:balance]">
                Pusat Dokumentasi &amp; Galeri Prestasi Siswa
              </h1>
              <p className="mt-4 text-base text-slate-200 max-w-xl leading-relaxed">
                &ldquo;{settings.tagline}&rdquo; Menampilkan capaian terverifikasi santri SMP IT dan SMK IT dari tingkat sekolah hingga internasional.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-4">
                <a
                  href="#galeri"
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-[#0B2A4A] bg-[#E2B84A] hover:bg-[#d8ad3e] rounded-lg transition-colors whitespace-nowrap"
                >
                  Jelajahi Prestasi
                  <ChevronRight className="w-4 h-4" />
                </a>
                <button
                  type="button"
                  onClick={onGoToPortal}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white border border-white/30 hover:bg-white/10 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  {isAuthenticated ? 'Masuk ke Dashboard' : 'Login Pengurus & Siswa'}
                </button>
              </div>
            </div>
            <div className="lg:col-span-5 grid grid-cols-2 gap-4">
              <div className="bg-white/10 backdrop-blur-sm border border-white/15 rounded-xl p-5">
                <p className="text-3xl font-extrabold tabular-nums text-[#E2B84A]">{stats.total}</p>
                <p className="text-xs text-slate-200 mt-1">Prestasi Dipublikasikan</p>
              </div>
              <div className="bg-white/10 backdrop-blur-sm border border-white/15 rounded-xl p-5">
                <p className="text-3xl font-extrabold tabular-nums text-white">{stats.nasional}</p>
                <p className="text-xs text-slate-200 mt-1">Nasional &amp; Internasional</p>
              </div>
              <div className="bg-white/10 backdrop-blur-sm border border-white/15 rounded-xl p-5">
                <p className="text-3xl font-extrabold tabular-nums text-white">{stats.provinsi}</p>
                <p className="text-xs text-slate-200 mt-1">Tingkat Provinsi</p>
              </div>
              <div className="bg-white/10 backdrop-blur-sm border border-white/15 rounded-xl p-5">
                <p className="text-3xl font-extrabold tabular-nums text-white">{stats.juara1}</p>
                <p className="text-xs text-slate-200 mt-1">Peraih Juara 1</p>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Spotlight Cards (standalone) */}
      {!embedded && (
        <section id="sorotan" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 w-full">
          <div className="grid md:grid-cols-2 gap-6 items-stretch">
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col sm:flex-row">
              <img
                src={ROBOTICS_IMAGE_URL}
                alt="Inovasi Teknologi dan Robotika SMK IT LQBS"
                className="sm:w-48 h-48 sm:h-auto object-cover shrink-0"
                referrerPolicy="no-referrer"
              />
              <div className="p-6 flex flex-col justify-center">
                <p className="text-xs font-semibold text-[#0D7A7E] mb-1">SMK IT · Rekayasa &amp; Digital</p>
                <h2 className="text-lg font-bold text-[#0B2A4A]">Keunggulan Teknologi &amp; Robotika</h2>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                  Pembinaan coding, IoT, Micro:bit, dan inovasi digital berstandar kompetisi nasional dan regional.
                </p>
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col sm:flex-row">
              <img
                src={QURAN_IMAGE_URL}
                alt="Pembinaan Tahfidz dan Musabaqah Al-Qur'an LQBS"
                className="sm:w-48 h-48 sm:h-auto object-cover shrink-0"
                referrerPolicy="no-referrer"
              />
              <div className="p-6 flex flex-col justify-center">
                <p className="text-xs font-semibold text-[#8E6506] mb-1">SMP IT &amp; SMK IT · Qur&apos;anic</p>
                <h2 className="text-lg font-bold text-[#0B2A4A]">Prestasi Keislaman &amp; Tahfidz</h2>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                  Kaderisasi juara MTQ, MHQ, kaligrafi, dakwah bilingual, dan santri teladan berkarakter Qur&apos;ani.
                </p>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Main Filterable Gallery */}
      <section
        id="galeri"
        className={`${embedded ? 'space-y-6' : 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 w-full space-y-6'}`}
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-[#0B2A4A] tracking-tight">
              Galeri Prestasi Terverifikasi
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Hanya prestasi yang telah disetujui administrator dengan izin publikasi yang tampil pada halaman ini.
            </p>
          </div>
          <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start">
            <button
              type="button"
              onClick={() => setMediaTab('foto')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                mediaTab === 'foto' ? 'bg-white text-[#0B2A4A] shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Galeri Prestasi
            </button>
            <button
              type="button"
              onClick={() => setMediaTab('sertifikat')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                mediaTab === 'sertifikat' ? 'bg-white text-[#0B2A4A] shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Galeri Sertifikat
            </button>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama siswa, kejuaraan, atau penyelenggara..."
              className="w-full pl-10 pr-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0D7A7E]/25 focus:border-[#0D7A7E]"
            />
          </div>
          <div className="md:col-span-4">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#0D7A7E]/25"
            >
              <option value="all">Semua Kategori Prestasi</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-3">
            <select
              value={yearFilter}
              onChange={(e) => setYearFilter(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#0D7A7E]/25"
            >
              <option value="all">Semua Tahun Ajaran</option>
              {years.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Gallery Grid */}
        {loading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((k) => (
              <div key={k} className="bg-white border border-slate-200 rounded-xl overflow-hidden animate-pulse">
                <div className="h-48 bg-slate-200" />
                <div className="p-5 space-y-3">
                  <div className="h-3 w-2/3 bg-slate-200 rounded" />
                  <div className="h-4 w-full bg-slate-200 rounded" />
                  <div className="h-3 w-1/2 bg-slate-100 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
            <Trophy className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <h3 className="text-base font-bold text-[#0B2A4A]">
              Belum Ada Prestasi Publik yang Sesuai
            </h3>
            <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
              Prestasi yang disetujui oleh admin dengan izin publikasi akan tampil di galeri ini.
            </p>
            {!isAuthenticated && (
              <button
                type="button"
                onClick={onGoToPortal}
                className="mt-5 px-4 py-2 text-xs font-semibold text-white bg-[#0B2A4A] rounded-lg hover:bg-[#133E68] cursor-pointer"
              >
                Masuk untuk Mengelola Data
              </button>
            )}
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((item) => {
              const imgSrc = sanitizeUrl(item.photoUrl) || getFallbackImage(item);
              return (
                <article
                  key={item.id}
                  onClick={() => handleOpenDetail(item)}
                  className="bg-white border border-slate-200 rounded-xl overflow-hidden hover:border-[#0D7A7E]/60 transition-colors cursor-pointer group flex flex-col"
                >
                  <div className="relative h-48 overflow-hidden bg-slate-100">
                    <img
                      src={imgSrc}
                      alt={item.title}
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#071D34]/80 via-[#071D34]/15 to-transparent" />
                    <div className="absolute bottom-3 left-4 right-4 text-white">
                      <p className="text-xs font-semibold text-[#E2B84A]">
                        {item.award} · Tingkat {item.level}
                      </p>
                    </div>
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <p className="text-xs text-slate-500 mb-1.5">
                        {item.categoryName} · {item.academicYear}
                      </p>
                      <h3 className="text-base font-bold text-[#0B2A4A] leading-snug line-clamp-2">
                        {item.title}
                      </h3>
                      <p className="text-sm text-slate-700 mt-2 font-medium">
                        {item.primaryStudentName}
                        {item.isTeam && item.participantsSummary.length > 1
                          ? ` +${item.participantsSummary.length - 1} anggota`
                          : ''}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {item.primaryStudentClass} · {item.primaryStudentLevel}
                      </p>
                    </div>
                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                      <span>{formatIndonesianDate(item.eventDate)}</span>
                      <span className="font-semibold text-[#0D7A7E]">Lihat Detail</span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Categories Overview (standalone) */}
      {!embedded && categories.length > 0 && (
        <section id="bidang" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 w-full">
          <div className="bg-white border border-slate-200 rounded-xl p-8">
            <h2 className="text-xl font-bold text-[#0B2A4A] mb-6">
              Bidang Prestasi SMP IT &amp; SMK IT LQBS
            </h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {categories.map((cat) => (
                <div key={cat.id} className="pb-4 border-b border-slate-100">
                  <p className="text-xs font-semibold text-[#0D7A7E] mb-1">
                    {cat.group === 'akademik' ? 'Akademik' : 'Nonakademik'} · {cat.code}
                  </p>
                  <h3 className="text-sm font-bold text-[#0B2A4A]">{cat.name}</h3>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    {cat.subcategories.slice(0, 4).join(', ')}
                    {cat.subcategories.length > 4 ? `, dan lainnya` : ''}.
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Footer (standalone) */}
      {!embedded && (
        <footer className="mt-auto bg-[#0B2A4A] text-slate-300 border-t border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
            <p>
              &copy; {new Date().getFullYear()} SIPRES LQBS — {settings.institutionName} ({settings.schoolName})
            </p>
            <p>{settings.address}</p>
          </div>
        </footer>
      )}

      {/* Lightbox Detail Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 bg-[#071D34]/65 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSelected(null)}
        >
          <div
            className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative h-60 bg-slate-100">
              <img
                src={
                  sanitizeUrl(selectedMedia?.photoDataUrl) ||
                  sanitizeUrl(selected.photoUrl) ||
                  getFallbackImage(selected)
                }
                alt={selected.title}
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="absolute top-3 right-3 w-9 h-9 rounded-lg bg-[#071D34]/75 text-white flex items-center justify-center hover:bg-[#071D34] cursor-pointer"
                aria-label="Tutup detail"
              >
                <X className="w-4 h-4" />
              </button>
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#071D34]/90 to-transparent p-5 text-white">
                <p className="text-xs font-semibold text-[#E2B84A]">
                  {selected.award} · Tingkat {selected.level} · {selected.academicYear}
                </p>
                <h3 className="text-xl font-bold leading-tight mt-1">{selected.title}</h3>
              </div>
            </div>

            <div className="p-6 space-y-5">
              <div className="grid sm:grid-cols-2 gap-4 text-sm pb-5 border-b border-slate-100">
                <div>
                  <p className="text-xs text-slate-500">Peserta / Tim</p>
                  <p className="font-semibold text-[#0B2A4A] mt-0.5">
                    {selected.participantsSummary.join(', ')}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Penyelenggara</p>
                  <p className="font-semibold text-[#0B2A4A] mt-0.5">{selected.organizer}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Kategori</p>
                  <p className="font-medium text-slate-800 mt-0.5">
                    {selected.categoryName}
                    {selected.subcategory ? ` · ${selected.subcategory}` : ''}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Tanggal &amp; Tempat</p>
                  <p className="font-medium text-slate-800 mt-0.5">
                    {formatIndonesianDate(selected.eventDate)}
                    {selected.location ? ` · ${selected.location}` : ''}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Pembimbing</p>
                  <p className="font-medium text-slate-800 mt-0.5">{selected.advisorName || '-'}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Poin Prestasi</p>
                  <p className="font-mono font-semibold text-[#0D7A7E] mt-0.5 tabular-nums">
                    {selected.totalPoints} poin
                  </p>
                </div>
              </div>

              {selected.description && (
                <div>
                  <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                    Ringkasan Capaian
                  </h4>
                  <p className="text-sm text-slate-700 leading-relaxed">{selected.description}</p>
                </div>
              )}

              {loadingMedia && (
                <p className="text-xs text-slate-500">Memuat lampiran sertifikat &amp; foto...</p>
              )}

              {(selectedMedia?.certificateDataUrl || selected.certificateUrl) && (
                <div className="pt-4 border-t border-slate-100">
                  <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                    Bukti Sertifikat
                  </h4>
                  {selectedMedia?.certificateDataUrl?.startsWith('data:image/') ? (
                    <img
                      src={selectedMedia.certificateDataUrl}
                      alt="Sertifikat prestasi"
                      className="w-full max-h-80 object-contain rounded-lg border border-slate-200 bg-slate-50"
                    />
                  ) : (
                    <a
                      href={sanitizeUrl(selected.certificateUrl || selectedMedia?.certificateDataUrl)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 text-sm font-semibold text-[#0D7A7E] hover:underline"
                    >
                      <FileText className="w-4 h-4" />
                      Buka Sertifikat ({selected.certificateName || 'Dokumen'})
                    </a>
                  )}
                </div>
              )}

              <div className="flex items-center justify-between pt-3 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <Award className="w-3.5 h-3.5 text-[#C69214]" />
                  Diverifikasi oleh {selected.verifiedByName || 'Admin Sekolah'}
                </span>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
