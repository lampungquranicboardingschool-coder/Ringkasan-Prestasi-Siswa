import { useState } from 'react';
import { ArrowLeft, Eye, EyeOff, KeyRound, Mail, ShieldCheck, UserPlus } from 'lucide-react';
import {
  registerWithEmail,
  signInWithEmail,
  signInWithGoogle,
} from '../lib/firebase';
import {
  CAMPUS_HERO_URL,
  SCHOOL_LOGO_URL,
  type SchoolSettings,
} from '../types/sipres';

interface LoginViewProps {
  settings: SchoolSettings;
  onViewPublicGallery: () => void;
}

export function LoginView({ settings, onViewPublicGallery }: LoginViewProps) {
  const [authMode, setAuthMode] = useState<'google' | 'email_login' | 'email_register'>('google');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  const handleGoogleSignIn = async () => {
    setErrorMsg('');
    setInfoMsg('');
    setLoading(true);
    try {
      await signInWithGoogle();
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user') {
        setErrorMsg('Jendela login Google ditutup sebelum selesai.');
      } else {
        setErrorMsg('Login Google gagal. Pastikan popup diizinkan dan coba kembali.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');
    if (!email.trim() || password.length < 6) {
      setErrorMsg('Masukkan email yang valid dan kata sandi minimal 6 karakter.');
      return;
    }
    setLoading(true);
    try {
      if (authMode === 'email_register') {
        if (!displayName.trim()) {
          setErrorMsg('Nama lengkap wajib diisi untuk pendaftaran akun.');
          setLoading(false);
          return;
        }
        await registerWithEmail(email.trim(), password, displayName.trim());
        setInfoMsg('Akun berhasil dibuat. Mengarahkan ke portal SIPRES LQBS...');
      } else {
        await signInWithEmail(email.trim(), password);
      }
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/operation-not-allowed') {
        setErrorMsg(
          'Metode Email & Password belum diaktifkan pada konsol Firebase proyek ini. Gunakan tombol "Masuk dengan Google", atau aktifkan provider Email/Password di Firebase Console → Authentication → Sign-in method.'
        );
      } else if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
        setErrorMsg('Email atau kata sandi tidak sesuai.');
      } else if (code === 'auth/email-already-in-use') {
        setErrorMsg('Email tersebut sudah terdaftar. Silakan pilih tab Masuk Email.');
      } else {
        setErrorMsg('Autentikasi gagal. Periksa kembali kredensial Anda atau gunakan Login Google.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F7FA] flex flex-col lg:flex-row">
      {/* Left Branded Panel */}
      <div className="relative lg:w-[54%] bg-[#0B2A4A] text-white flex flex-col justify-between p-8 lg:p-14 overflow-hidden">
        <img
          src={CAMPUS_HERO_URL}
          alt="Lingkungan kampus Lampung Qur'anic Bilingual School"
          className="absolute inset-0 w-full h-full object-cover opacity-30"
          referrerPolicy="no-referrer"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-[#071D34]/95 via-[#0B2A4A]/90 to-[#0D7A7E]/75" />
        <div className="absolute inset-0 islamic-pattern-bg opacity-60" />

        <div className="relative z-10 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onViewPublicGallery}
            className="inline-flex items-center gap-2 text-xs font-medium text-white/85 hover:text-[#E2B84A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Galeri Prestasi Publik
          </button>
          <span className="text-xs font-medium text-[#E2B84A] tracking-wide whitespace-nowrap shrink-0">
            SMP IT · SMK IT LQBS
          </span>
        </div>

        <div className="relative z-10 my-12 lg:my-0 max-w-xl">
          <div className="inline-block bg-white rounded-xl p-2.5 shadow-sm mb-7">
            <img
              src={SCHOOL_LOGO_URL}
              alt="Logo Resmi SMK IT Lampung Qur'anic Bilingual School"
              className="w-20 h-20 object-contain"
              referrerPolicy="no-referrer"
            />
          </div>
          <h1 className="text-3xl lg:text-4xl font-extrabold tracking-tight leading-tight text-white [text-wrap:balance]">
            SIPRES LQBS
          </h1>
          <p className="text-base lg:text-lg font-medium text-[#E2B84A] mt-2">
            Sistem Informasi Prestasi Siswa
          </p>
          <p className="text-sm lg:text-base text-slate-200 leading-relaxed mt-5 max-w-md">
            &ldquo;{settings.tagline}&rdquo;
          </p>
          <div className="mt-8 pt-6 border-t border-white/15 grid grid-cols-3 gap-6 max-w-md">
            <div>
              <p className="text-xl font-bold tabular-nums text-white">6</p>
              <p className="text-xs text-slate-300 mt-0.5">Kategori Utama</p>
            </div>
            <div>
              <p className="text-xl font-bold tabular-nums text-white">6</p>
              <p className="text-xs text-slate-300 mt-0.5">Tingkat Lomba</p>
            </div>
            <div>
              <p className="text-xl font-bold tabular-nums text-white">5</p>
              <p className="text-xs text-slate-300 mt-0.5">Hak Akses Peran</p>
            </div>
          </div>
        </div>

        <div className="relative z-10 text-xs text-slate-300 flex flex-wrap items-center gap-2">
          <span>{settings.institutionName}</span>
          <span aria-hidden="true">·</span>
          <span>Lampung Selatan</span>
        </div>
      </div>

      {/* Right Sign-In Form */}
      <div className="lg:w-[46%] flex items-center justify-center p-6 sm:p-10 lg:p-14">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl p-7 sm:p-9">
          <div className="mb-6">
            <h2 className="text-xl font-bold text-[#0B2A4A]">Masuk Portal SIPRES</h2>
            <p className="text-sm text-slate-600 mt-1">
              Akses terpadu untuk Super Admin, Operator, Pembimbing, Wali Kelas, dan Siswa.
            </p>
          </div>

          {/* Auth Mode Tabs */}
          <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg mb-6">
            <button
              type="button"
              onClick={() => {
                setAuthMode('google');
                setErrorMsg('');
                setInfoMsg('');
              }}
              className={`px-2 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                authMode === 'google'
                  ? 'bg-white text-[#0B2A4A] shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Akun Google
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode('email_login');
                setErrorMsg('');
                setInfoMsg('');
              }}
              className={`px-2 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                authMode === 'email_login'
                  ? 'bg-white text-[#0B2A4A] shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Masuk Email
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode('email_register');
                setErrorMsg('');
                setInfoMsg('');
              }}
              className={`px-2 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                authMode === 'email_register'
                  ? 'bg-white text-[#0B2A4A] shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Buat Akun
            </button>
          </div>

          {errorMsg && (
            <div className="mb-5 p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 leading-relaxed">
              {errorMsg}
            </div>
          )}
          {infoMsg && (
            <div className="mb-5 p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 leading-relaxed">
              {infoMsg}
            </div>
          )}

          {authMode === 'google' ? (
            <div className="space-y-4">
              <button
                type="button"
                disabled={loading}
                onClick={handleGoogleSignIn}
                className="w-full flex items-center justify-center gap-3 px-4 py-3 text-sm font-semibold text-white bg-[#0B2A4A] hover:bg-[#133E68] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4 text-[#E2B84A]" />
                {loading ? 'Menghubungkan...' : 'Masuk dengan Akun Google'}
              </button>
              <div className="pt-4 border-t border-slate-100 text-xs text-slate-600 space-y-2 leading-relaxed">
                <p>
                  Akun resmi sekolah <span className="font-mono text-[#0B2A4A]">lampungquranicboardingschool@gmail.com</span> otomatis memperoleh akses <strong>Super Admin</strong>.
                </p>
                <p>
                  Pengguna baru lainnya masuk sebagai <strong>Siswa</strong> dan perannya dapat disesuaikan oleh Super Admin pada menu <strong>Akun &amp; Pengguna</strong>.
                </p>
              </div>
            </div>
          ) : (
            <form onSubmit={handleEmailSubmit} className="space-y-4">
              {authMode === 'email_register' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Nama Lengkap
                  </label>
                  <input
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Contoh: Aulia Rahman Pratama"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0D7A7E]/30 focus:border-[#0D7A7E]"
                  />
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Alamat Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@lqbs.sch.id"
                    className="w-full pl-10 pr-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0D7A7E]/30 focus:border-[#0D7A7E]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Kata Sandi
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    className="w-full pl-10 pr-10 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0D7A7E]/30 focus:border-[#0D7A7E]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                    aria-label={showPassword ? 'Sembunyikan sandi' : 'Lihat sandi'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0B2A4A] hover:bg-[#133E68] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
              >
                {authMode === 'email_register' ? (
                  <>
                    <UserPlus className="w-4 h-4 text-[#E2B84A]" />
                    {loading ? 'Mendaftarkan...' : 'Buat Akun Baru'}
                  </>
                ) : (
                  <>
                    <KeyRound className="w-4 h-4 text-[#E2B84A]" />
                    {loading ? 'Memproses...' : 'Masuk dengan Email'}
                  </>
                )}
              </button>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                Catatan: Pendaftaran dan login kata sandi dikelola langsung oleh layanan autentikasi Firebase. Jika metode belum aktif, administrator dapat mengaktifkannya di Firebase Console (Authentication → Email/Password).
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
