import { useMemo } from 'react';
import { ArrowLeft, Award, Printer, User } from 'lucide-react';
import { SchoolLetterhead } from './SchoolLetterhead';
import type {
  Achievement,
  SchoolSettings,
  Student,
} from '../types/sipres';
import {
  formatIndonesianDate,
  formatNumber,
  sanitizeUrl,
} from '../utils/formatters';

interface StudentPortfolioViewProps {
  student: Student;
  achievements: Achievement[];
  schoolSettings: SchoolSettings;
  onBack: () => void;
}

export function StudentPortfolioView({
  student,
  achievements,
  schoolSettings,
  onBack,
}: StudentPortfolioViewProps) {
  const studentAchievements = useMemo(() => {
    return achievements.filter(
      (a) =>
        a.status === 'approved' &&
        (a.participantIds.includes(student.id) || a.primaryStudentId === student.id)
    );
  }, [achievements, student.id]);

  const akademik = studentAchievements.filter((a) => a.categoryGroup === 'akademik');
  const nonakademik = studentAchievements.filter((a) => a.categoryGroup === 'nonakademik');
  const totalPoints = studentAchievements.reduce((acc, cur) => acc + cur.totalPoints, 0);

  return (
    <div className="space-y-6 animate-sipres-fade print-container">
      {/* Toolbar (hidden when printing) */}
      <div className="no-print flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#0B2A4A] hover:text-[#0D7A7E] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali ke Daftar Siswa
        </button>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0B2A4A] hover:bg-[#133E68] rounded-lg cursor-pointer"
        >
          <Printer className="w-4 h-4 text-[#E2B84A]" />
          Cetak Portofolio PDF
        </button>
      </div>

      {/* Official Letterhead for Print */}
      <SchoolLetterhead
        settings={schoolSettings}
        documentTitle="PORTOFOLIO PRESTASI DIGITAL SISWA"
        subtitle={`Dicetak pada ${formatIndonesianDate(new Date().toISOString())}`}
      />

      {/* Profile Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row items-start sm:items-center gap-6 print-break-inside-avoid">
        {sanitizeUrl(student.photoUrl) ? (
          <img
            src={sanitizeUrl(student.photoUrl)}
            alt={student.fullName}
            className="w-24 h-24 rounded-xl object-cover border border-slate-200 shrink-0"
            referrerPolicy="no-referrer"
          />
        ) : (
          <div className="w-24 h-24 rounded-xl bg-[#0B2A4A] text-[#E2B84A] flex items-center justify-center shrink-0">
            <User className="w-10 h-10" />
          </div>
        )}
        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold text-[#0D7A7E] uppercase tracking-wider">
            {student.level} · Kelas {student.kelas} · TA {student.academicYear}
          </p>
          <h1 className="text-2xl font-extrabold text-[#0B2A4A] mt-1">
            {student.fullName}
          </h1>
          <p className="text-xs text-slate-600 mt-1.5 font-mono">
            NIS: {student.nis} · NISN: {student.nisn} · Wali Kelas: {student.homeroomTeacher}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-6 pt-4 sm:pt-0 sm:pl-6 sm:border-l border-slate-100 shrink-0">
          <div>
            <p className="text-xs text-slate-500">Total Prestasi</p>
            <p className="text-2xl font-extrabold tabular-nums text-[#0B2A4A] mt-0.5">
              {studentAchievements.length}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Akumulasi Poin</p>
            <p className="text-2xl font-extrabold tabular-nums text-[#8E6506] mt-0.5">
              {formatNumber(totalPoints)}
            </p>
          </div>
        </div>
      </div>

      {/* Lists */}
      <div className="grid lg:grid-cols-2 gap-6">
        <AchievementSection title="Prestasi Akademik" items={akademik} />
        <AchievementSection title="Prestasi Nonakademik" items={nonakademik} />
      </div>

      {/* Documentation Gallery */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 print-break-inside-avoid">
        <h2 className="text-base font-bold text-[#0B2A4A] mb-4">
          Galeri Sertifikat &amp; Dokumentasi Kegiatan
        </h2>
        {studentAchievements.filter((a) => a.photoUrl || a.certificateUrl || a.certificateName).length === 0 ? (
          <p className="text-sm text-slate-500">Belum ada lampiran dokumentasi atau sertifikat terarsip.</p>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {studentAchievements
              .filter((a) => a.photoUrl || a.certificateUrl || a.certificateName)
              .map((a) => (
                <div key={a.id} className="border border-slate-200 rounded-lg overflow-hidden">
                  {sanitizeUrl(a.photoUrl) ? (
                    <img
                      src={sanitizeUrl(a.photoUrl)}
                      alt={a.title}
                      className="w-full h-36 object-cover"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="h-36 bg-slate-50 flex flex-col items-center justify-center text-slate-400">
                      <Award className="w-8 h-8 mb-1 text-[#C69214]" />
                      <span className="text-xs">{a.certificateName || 'Sertifikat Terverifikasi'}</span>
                    </div>
                  )}
                  <div className="p-3">
                    <p className="text-xs font-bold text-[#0B2A4A] line-clamp-1">{a.title}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {a.award} · {a.level} · {formatIndonesianDate(a.eventDate)}
                    </p>
                  </div>
                </div>
              ))}
          </div>
        )}
      </div>

      {/* Print signature footer */}
      <div className="print-only mt-10 flex justify-end">
        <div className="text-center w-64">
          <p className="text-xs text-slate-700">
            Mengetahui, Kepala {schoolSettings.schoolName}
          </p>
          <div className="h-16" />
          <p className="text-xs font-bold text-[#0B2A4A] underline">
            {schoolSettings.principalName}
          </p>
          <p className="text-[11px] text-slate-600 font-mono">NIP. {schoolSettings.principalNip}</p>
        </div>
      </div>
    </div>
  );
}

function AchievementSection({ title, items }: { title: string; items: Achievement[] }) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6 print-break-inside-avoid">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-base font-bold text-[#0B2A4A]">{title}</h2>
        <span className="text-xs font-mono font-semibold text-[#0D7A7E] tabular-nums">
          {items.length} capaian
        </span>
      </div>
      {items.length === 0 ? (
        <p className="text-sm text-slate-500">Belum ada prestasi tercatat pada kelompok ini.</p>
      ) : (
        <div className="divide-y divide-slate-100">
          {items.map((a) => (
            <div key={a.id} className="py-3 first:pt-0 last:pb-0">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-[#0B2A4A]">{a.title}</p>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {a.award} · Tingkat {a.level} · {a.organizer}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {formatIndonesianDate(a.eventDate)} · Pembimbing: {a.advisorName || '-'}
                  </p>
                </div>
                <span className="font-mono text-xs font-semibold text-[#8E6506] tabular-nums shrink-0">
                  +{formatNumber(a.totalPoints)} poin
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
