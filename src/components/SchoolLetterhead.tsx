import { SCHOOL_LOGO_URL, type SchoolSettings } from '../types/sipres';

interface SchoolLetterheadProps {
  settings: SchoolSettings;
  documentTitle?: string;
  subtitle?: string;
  alwaysVisible?: boolean;
}

export function SchoolLetterhead({
  settings,
  documentTitle,
  subtitle,
  alwaysVisible = false,
}: SchoolLetterheadProps) {
  return (
    <div className={`${alwaysVisible ? 'block' : 'print-only'} mb-6`}>
      <div className="flex items-center gap-5 pb-4 border-b-2 border-[#0B2A4A]">
        <img
          src={SCHOOL_LOGO_URL}
          alt="Logo Resmi SMK IT Lampung Qur'anic Bilingual School"
          className="w-20 h-20 object-contain shrink-0 bg-white rounded-md p-1"
          referrerPolicy="no-referrer"
        />
        <div className="flex-1 text-center pr-12">
          <p className="text-[11px] font-semibold tracking-wider text-[#0D7A7E] uppercase">
            Yayasan Lampung Qur&apos;anic Boarding School
          </p>
          <h1 className="text-lg font-extrabold tracking-tight text-[#0B2A4A] leading-tight">
            {settings.institutionName}
          </h1>
          <h2 className="text-sm font-bold text-[#8E6506]">
            {settings.schoolName} · SMP IT LQBS
          </h2>
          <p className="text-[11px] text-slate-600 mt-1">
            {settings.address} · Email: {settings.email}
          </p>
        </div>
      </div>
      <div className="h-[1px] bg-[#C69214] mt-0.5 mb-5" />
      {documentTitle && (
        <div className="text-center mb-5">
          <h3 className="text-sm font-bold uppercase tracking-wide text-[#0B2A4A]">
            {documentTitle}
          </h3>
          {subtitle && <p className="text-xs text-slate-600 mt-0.5">{subtitle}</p>}
        </div>
      )}
    </div>
  );
}
