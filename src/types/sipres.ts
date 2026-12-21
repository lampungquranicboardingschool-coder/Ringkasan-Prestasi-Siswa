export type UserRole =
  | 'super_admin'
  | 'operator'
  | 'pembimbing'
  | 'wali_kelas'
  | 'siswa';

export type SchoolLevel = 'SMP IT' | 'SMK IT';

export type CompetitionLevel =
  | 'Sekolah'
  | 'Kecamatan'
  | 'Kabupaten'
  | 'Provinsi'
  | 'Nasional'
  | 'Internasional';

export type AwardType =
  | 'Juara 1'
  | 'Juara 2'
  | 'Juara 3'
  | 'Harapan 1'
  | 'Harapan 2'
  | 'Harapan 3'
  | 'Finalis'
  | 'Peserta'
  | 'Penghargaan Khusus';

export type AchievementStatus =
  | 'draft'
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'revision';

export type CategoryGroup = 'akademik' | 'nonakademik';

export type AppView =
  | 'dashboard'
  | 'students'
  | 'portfolio'
  | 'achievements'
  | 'verification'
  | 'rankings'
  | 'gallery'
  | 'reports'
  | 'teachers'
  | 'categories'
  | 'users'
  | 'settings';

export interface UserProfile {
  id: string;
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  status: 'active' | 'inactive';
  kelasAssigned?: string;
  studentNis?: string;
  photoUrl?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Student {
  id: string;
  nis: string;
  nisn: string;
  fullName: string;
  gender: 'L' | 'P';
  level: SchoolLevel;
  kelas: string;
  academicYear: string;
  photoUrl?: string;
  homeroomTeacher: string;
  status: 'Aktif' | 'Lulus' | 'Pindah' | 'Nonaktif';
  ownerUid?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Teacher {
  id: string;
  nip: string;
  fullName: string;
  roleTitle: string;
  subject?: string;
  homeroomClass?: string;
  level: SchoolLevel | 'Umum';
  status: 'Aktif' | 'Nonaktif';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Category {
  id: string;
  code: string;
  name: string;
  group: CategoryGroup;
  subcategories: string[];
  description?: string;
  active: boolean;
  createdAt?: unknown;
}

export interface Achievement {
  id: string;
  title: string;
  categoryId: string;
  categoryName: string;
  categoryGroup: CategoryGroup;
  subcategory?: string;
  organizer: string;
  level: CompetitionLevel;
  award: AwardType;
  basePoints: number;
  levelMultiplier: number;
  totalPoints: number;
  eventDate: string;
  location?: string;
  advisorName?: string;
  academicYear: string;
  description?: string;
  notes?: string;
  homeroomNote?: string;
  isTeam: boolean;
  participantIds: string[];
  participantsSummary: string[];
  primaryStudentId: string;
  primaryStudentName: string;
  primaryStudentClass: string;
  primaryStudentLevel: SchoolLevel;
  certificateUrl?: string;
  certificateName?: string;
  hasCertificateUpload?: boolean;
  photoUrl?: string;
  hasPhotoUpload?: boolean;
  status: AchievementStatus;
  isPublic: boolean;
  verificationNote?: string;
  verifiedBy?: string;
  verifiedByName?: string;
  verifiedAt?: unknown;
  submittedByUid: string;
  submittedByName: string;
  submittedByRole: UserRole;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AchievementMedia {
  achievementId: string;
  certificateDataUrl?: string;
  certificateName?: string;
  photoDataUrl?: string;
  uploadedByUid: string;
  isPublic: boolean;
  updatedAt?: unknown;
}

export interface AchievementLog {
  id: string;
  achievementId: string;
  action: string;
  fromStatus?: string;
  toStatus: string;
  note?: string;
  actorUid: string;
  actorName: string;
  createdAt?: unknown;
}

export interface AppNotification {
  id: string;
  recipientRole?: string;
  recipientUid?: string;
  title: string;
  message: string;
  type: 'submission' | 'approved' | 'rejected' | 'revision' | 'reminder' | 'info';
  achievementId?: string;
  isRead: boolean;
  createdByUid: string;
  createdAt?: unknown;
}

export interface ActivityLog {
  id: string;
  actorUid: string;
  actorName: string;
  actorRole: string;
  action: string;
  targetType: string;
  targetId?: string;
  details?: string;
  createdAt?: unknown;
}

export interface PointSettings {
  type: 'points';
  awardPoints: Record<AwardType, number>;
  levelMultipliers: Record<CompetitionLevel, number>;
  updatedAt?: unknown;
}

export interface AcademicYearSettings {
  type: 'academic_years';
  activeYear: string;
  years: string[];
  updatedAt?: unknown;
}

export interface SchoolSettings {
  type: 'school';
  appName: string;
  schoolName: string;
  institutionName: string;
  tagline: string;
  address: string;
  email: string;
  principalName: string;
  principalNip: string;
  demoSeeded?: boolean;
  updatedAt?: unknown;
}

export const SCHOOL_LOGO_URL =
  '/assets/aistudio/WhatsApp_Image_2026-12-21_at_09.19.10_53e92aa4.jpeg';

export const CAMPUS_HERO_URL =
  '/src/assets/images/hero_lqbs_campus_1797840195473.jpg';

export const ROBOTICS_IMAGE_URL =
  '/src/assets/images/achievement_robotics_lab_1797840197038.jpg';

export const QURAN_IMAGE_URL =
  '/src/assets/images/achievement_quran_hall_1797840196688.jpg';

export const ROLE_LABELS: Record<UserRole, string> = {
  super_admin: 'Super Admin',
  operator: 'Admin / Operator',
  pembimbing: 'Guru Pembimbing',
  wali_kelas: 'Wali Kelas',
  siswa: 'Siswa',
};

export const STATUS_LABELS: Record<AchievementStatus, string> = {
  draft: 'Draft',
  pending: 'Menunggu Verifikasi',
  approved: 'Disetujui',
  rejected: 'Ditolak',
  revision: 'Perlu Perbaikan',
};

export const STATUS_COLORS: Record<AchievementStatus, string> = {
  draft: 'text-slate-600',
  pending: 'text-amber-700',
  approved: 'text-emerald-700',
  rejected: 'text-rose-700',
  revision: 'text-sky-700',
};

export const COMPETITION_LEVELS: CompetitionLevel[] = [
  'Sekolah',
  'Kecamatan',
  'Kabupaten',
  'Provinsi',
  'Nasional',
  'Internasional',
];

export const AWARD_TYPES: AwardType[] = [
  'Juara 1',
  'Juara 2',
  'Juara 3',
  'Harapan 1',
  'Harapan 2',
  'Harapan 3',
  'Finalis',
  'Peserta',
  'Penghargaan Khusus',
];

export const DEFAULT_POINT_SETTINGS: PointSettings = {
  type: 'points',
  awardPoints: {
    'Juara 1': 100,
    'Juara 2': 80,
    'Juara 3': 60,
    'Harapan 1': 40,
    'Harapan 2': 30,
    'Harapan 3': 20,
    Finalis: 15,
    Peserta: 5,
    'Penghargaan Khusus': 50,
  },
  levelMultipliers: {
    Sekolah: 1,
    Kecamatan: 1.2,
    Kabupaten: 1.5,
    Provinsi: 2,
    Nasional: 3,
    Internasional: 4,
  },
};

export const DEFAULT_ACADEMIC_YEARS: AcademicYearSettings = {
  type: 'academic_years',
  activeYear: '2026/2027',
  years: ['2025/2026', '2026/2027', '2027/2028', '2028/2029'],
};

export const DEFAULT_SCHOOL_SETTINGS: SchoolSettings = {
  type: 'school',
  appName: 'SIPRES LQBS',
  schoolName: 'SMK IT LQBS',
  institutionName: "LAMPUNG QUR'ANIC BILINGUAL SCHOOL",
  tagline: 'Setiap Prestasi Berarti, Setiap Potensi Menginspirasi.',
  address: 'Jl. Raya Natar, Lampung Selatan, Provinsi Lampung',
  email: 'lampungquranicboardingschool@gmail.com',
  principalName: 'Ustadz Ahmad Fauzi, S.Pd.I., M.Pd.',
  principalNip: '19860412 201501 1 004',
  demoSeeded: false,
};

export const DEFAULT_CATEGORIES: Omit<Category, 'id' | 'createdAt'>[] = [
  {
    code: 'AKD',
    name: 'Prestasi Akademik',
    group: 'akademik',
    description: 'Olimpiade sains, bahasa, karya ilmiah, dan kompetisi akademik resmi.',
    active: true,
    subcategories: [
      'Olimpiade Sains Nasional (OSN)',
      'Olimpiade Matematika',
      'Olimpiade IPA',
      'Olimpiade IPS',
      'Lomba Bahasa Inggris',
      'Lomba Bahasa Arab',
      'Lomba Karya Ilmiah',
      'Lomba Cerdas Cermat',
      'Lomba Akademik Lainnya',
    ],
  },
  {
    code: 'ISL',
    name: 'Prestasi Keislaman',
    group: 'nonakademik',
    description: 'Musabaqah Al-Qur’an, tahfidz, dakwah, seni Islam, dan Pentas PAI.',
    active: true,
    subcategories: [
      "Musabaqah Tilawatil Qur'an (MTQ)",
      "Musabaqah Hifzhil Qur'an (MHQ)",
      "Tahfidz Al-Qur'an",
      'Lomba Adzan',
      'Lomba Pidato Islami',
      'Lomba Kaligrafi',
      'Pentas PAI',
      'Olimpiade PAI',
    ],
  },
  {
    code: 'TEK',
    name: 'Teknologi dan Robotika',
    group: 'akademik',
    description: 'Kompetisi coding, robotika, IoT, Micro:bit, dan inovasi digital.',
    active: true,
    subcategories: [
      'Kompetisi Coding',
      'Kompetisi Robotika',
      'Kompetisi IoT',
      'Kompetisi Micro:bit',
      'Kompetisi Lego Robotics',
      'Kompetisi Scratch',
      'Kompetisi Desain 3D',
      'Inovasi Teknologi',
    ],
  },
  {
    code: 'OLR',
    name: 'Prestasi Olahraga',
    group: 'nonakademik',
    description: 'Kejuaraan olahraga beregu maupun perorangan.',
    active: true,
    subcategories: [
      'Futsal',
      'Sepak Bola',
      'Badminton',
      'Tenis Meja',
      'Atletik',
      'Pencak Silat',
      'Cabang Olahraga Lainnya',
    ],
  },
  {
    code: 'SNI',
    name: 'Seni dan Kreativitas',
    group: 'nonakademik',
    description: 'Kompetisi desain, fotografi, videografi, kepenulisan, dan seni.',
    active: true,
    subcategories: [
      'Lomba Kaligrafi',
      'Lomba Poster',
      'Lomba Desain Grafis',
      'Lomba Fotografi',
      'Lomba Video Kreatif',
      'Lomba Menulis',
      'Lomba Seni Lainnya',
    ],
  },
  {
    code: 'ORG',
    name: 'Organisasi dan Karakter',
    group: 'nonakademik',
    description: 'Apresiasi keteladanan santri, kepemimpinan, dan pengabdian.',
    active: true,
    subcategories: [
      'Santri Teladan',
      'Santri Terdisiplin',
      'Santri Terajin Ubudiyah',
      'Santri Mandiri',
      'Santri Berprestasi',
      'Kepemimpinan',
      'Pengabdian Masyarakat',
    ],
  },
];

export const CLASS_LIST_OPTIONS: { level: SchoolLevel; kelas: string }[] = [
  { level: 'SMP IT', kelas: 'VII A' },
  { level: 'SMP IT', kelas: 'VII B' },
  { level: 'SMP IT', kelas: 'VIII A' },
  { level: 'SMP IT', kelas: 'VIII B' },
  { level: 'SMP IT', kelas: 'IX A' },
  { level: 'SMP IT', kelas: 'IX B' },
  { level: 'SMK IT', kelas: 'X RPL' },
  { level: 'SMK IT', kelas: 'X TKJ' },
  { level: 'SMK IT', kelas: 'XI RPL' },
  { level: 'SMK IT', kelas: 'XI TKJ' },
  { level: 'SMK IT', kelas: 'XII RPL' },
  { level: 'SMK IT', kelas: 'XII TKJ' },
];
