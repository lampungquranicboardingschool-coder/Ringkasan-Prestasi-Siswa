import * as XLSX from 'xlsx';
import type {
  Achievement,
  AwardType,
  CompetitionLevel,
  PointSettings,
  SchoolLevel,
  Student,
} from '../types/sipres';

export function calculateAchievementPoints(
  award: AwardType,
  level: CompetitionLevel,
  settings: PointSettings
): { basePoints: number; levelMultiplier: number; totalPoints: number } {
  const basePoints = Number(settings.awardPoints[award] ?? 0);
  const levelMultiplier = Number(settings.levelMultipliers[level] ?? 1);
  const totalPoints = Math.round(basePoints * levelMultiplier * 10) / 10;
  return { basePoints, levelMultiplier, totalPoints };
}

export function sanitizeUrl(url?: string): string {
  if (!url) return '';
  const trimmed = url.trim();
  if (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('/') ||
    trimmed.startsWith('data:image/') ||
    trimmed.startsWith('data:application/pdf')
  ) {
    return trimmed;
  }
  return '';
}

export function sanitizeExternalHttpsUrl(url?: string): string {
  if (!url) return '';
  const trimmed = url.trim();
  if (trimmed.startsWith('https://') || trimmed.startsWith('/')) {
    return trimmed.slice(0, 580);
  }
  return '';
}

export function formatIndonesianDate(isoDate?: string): string {
  if (!isoDate) return '-';
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(parsed);
}

export function formatTimestamp(ts: unknown): string {
  if (!ts) return '-';
  let d: Date | null = null;
  if (typeof ts === 'object' && ts !== null && 'toDate' in ts && typeof (ts as { toDate: () => Date }).toDate === 'function') {
    d = (ts as { toDate: () => Date }).toDate();
  } else if (ts instanceof Date) {
    d = ts;
  } else if (typeof ts === 'string' || typeof ts === 'number') {
    const parsed = new Date(ts);
    if (!Number.isNaN(parsed.getTime())) d = parsed;
  }
  if (!d) return '-';
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

export function formatMonthShort(isoDate?: string): string {
  if (!isoDate) return '-';
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return '-';
  return new Intl.DateTimeFormat('id-ID', { month: 'short', year: '2-digit' }).format(parsed);
}

export function formatNumber(n: number): string {
  return new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 }).format(n);
}

/**
 * Compress an uploaded image file to a compact JPEG data URL (<= ~200KB)
 * so it can be safely persisted in a dedicated Firestore media doc.
 */
export function compressImageToDataUrl(
  file: File,
  maxDimension = 1100,
  quality = 0.72
): Promise<string> {
  return new Promise((resolve, reject) => {
    if (file.type === 'application/pdf') {
      if (file.size > 320 * 1024) {
        reject(
          new Error(
            'Ukuran file PDF terlalu besar (maks. 300 KB). Gunakan tautan Google Drive atau unggah foto/scan JPG.'
          )
        );
        return;
      }
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Gagal membaca file PDF.'));
      reader.readAsDataURL(file);
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          if (width >= height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas tidak tersedia.'));
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        if (dataUrl.length > 430000) {
          const smaller = canvas.toDataURL('image/jpeg', 0.52);
          resolve(smaller);
          return;
        }
        resolve(dataUrl);
      };
      img.onerror = () => reject(new Error('File gambar tidak valid.'));
      img.src = String(e.target?.result || '');
    };
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.readAsDataURL(file);
  });
}

export function exportStudentsToExcel(students: Student[], filename = 'data-siswa-lqbs.xlsx') {
  const rows = students.map((s, idx) => ({
    No: idx + 1,
    NIS: s.nis,
    NISN: s.nisn,
    'Nama Lengkap': s.fullName,
    'Jenis Kelamin': s.gender === 'L' ? 'Laki-laki' : 'Perempuan',
    Jenjang: s.level,
    Kelas: s.kelas,
    'Tahun Ajaran': s.academicYear,
    'Wali Kelas': s.homeroomTeacher,
    Status: s.status,
  }));
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Data Siswa');
  XLSX.writeFile(wb, filename);
}

export function downloadStudentImportTemplate() {
  const sample = [
    {
      NIS: '2627001',
      NISN: '0091234501',
      'Nama Lengkap': 'Contoh Nama Siswa',
      'Jenis Kelamin': 'L',
      Jenjang: 'SMK IT',
      Kelas: 'XI RPL',
      'Tahun Ajaran': '2026/2027',
      'Wali Kelas': 'Ustadz Muhammad Rizki, S.Kom.',
      Status: 'Aktif',
    },
  ];
  const ws = XLSX.utils.json_to_sheet(sample);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Template Import');
  XLSX.writeFile(wb, 'template-import-siswa-lqbs.xlsx');
}

export async function parseStudentsExcel(
  file: File,
  fallbackAcademicYear: string
): Promise<Omit<Student, 'id' | 'createdAt' | 'updatedAt'>[]> {
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: 'array' });
  const sheetName = wb.SheetNames[0];
  const ws = wb.Sheets[sheetName];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, { defval: '' });

  return rows
    .map((r) => {
      const fullName = String(r['Nama Lengkap'] || r['nama'] || r['fullName'] || '').trim();
      const nis = String(r['NIS'] || r['nis'] || '').trim();
      const nisn = String(r['NISN'] || r['nisn'] || nis).trim();
      if (!fullName || !nis) return null;
      const genderRaw = String(r['Jenis Kelamin'] || r['JK'] || r['gender'] || 'L').toUpperCase();
      const gender: 'L' | 'P' = genderRaw.startsWith('P') ? 'P' : 'L';
      const levelRaw = String(r['Jenjang'] || r['level'] || 'SMK IT').toUpperCase();
      const level: SchoolLevel = levelRaw.includes('SMP') ? 'SMP IT' : 'SMK IT';
      const kelas = String(r['Kelas'] || r['kelas'] || (level === 'SMP IT' ? 'VII A' : 'X RPL')).trim();
      const academicYear = String(r['Tahun Ajaran'] || r['academicYear'] || fallbackAcademicYear).trim();
      const homeroomTeacher = String(r['Wali Kelas'] || r['homeroomTeacher'] || '-').trim();
      const statusRaw = String(r['Status'] || r['status'] || 'Aktif').trim();
      const status: Student['status'] =
        statusRaw === 'Lulus' || statusRaw === 'Pindah' || statusRaw === 'Nonaktif'
          ? statusRaw
          : 'Aktif';
      return {
        nis: nis.slice(0, 40),
        nisn: nisn.slice(0, 40),
        fullName: fullName.slice(0, 140),
        gender,
        level,
        kelas: kelas.slice(0, 60),
        academicYear: academicYear.slice(0, 20),
        homeroomTeacher: homeroomTeacher.slice(0, 120),
        status,
      };
    })
    .filter((item): item is Omit<Student, 'id' | 'createdAt' | 'updatedAt'> => item !== null);
}

export function exportAchievementsToExcel(
  achievements: Achievement[],
  filename = 'rekap-prestasi-sipres-lqbs.xlsx'
) {
  const statusLabel: Record<string, string> = {
    draft: 'Draft',
    pending: 'Menunggu Verifikasi',
    approved: 'Disetujui',
    rejected: 'Ditolak',
    revision: 'Perlu Perbaikan',
  };
  const rows = achievements.map((a, idx) => ({
    No: idx + 1,
    'Nama Siswa': a.participantsSummary.join('; '),
    Kelas: a.primaryStudentClass,
    Jenjang: a.primaryStudentLevel,
    'Nama Perlombaan': a.title,
    Kategori: a.categoryName,
    Subkategori: a.subcategory || '-',
    Kelompok: a.categoryGroup === 'akademik' ? 'Akademik' : 'Nonakademik',
    Penyelenggara: a.organizer,
    Tingkat: a.level,
    Peringkat: a.award,
    Poin: a.totalPoints,
    Tanggal: a.eventDate,
    'Tahun Ajaran': a.academicYear,
    Pembimbing: a.advisorName || '-',
    'Status Verifikasi': statusLabel[a.status] || a.status,
    Publikasi: a.isPublic ? 'Ya' : 'Tidak',
  }));
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Rekap Prestasi');
  XLSX.writeFile(wb, filename);
}
