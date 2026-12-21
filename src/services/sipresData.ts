import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type { User as FirebaseUser } from 'firebase/auth';
import {
  BOOTSTRAP_ADMIN_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import {
  DEFAULT_ACADEMIC_YEARS,
  DEFAULT_CATEGORIES,
  DEFAULT_POINT_SETTINGS,
  DEFAULT_SCHOOL_SETTINGS,
  QURAN_IMAGE_URL,
  ROBOTICS_IMAGE_URL,
  type AcademicYearSettings,
  type Achievement,
  type AchievementLog,
  type AchievementMedia,
  type AchievementStatus,
  type ActivityLog,
  type AppNotification,
  type Category,
  type PointSettings,
  type SchoolSettings,
  type Student,
  type Teacher,
  type UserProfile,
  type UserRole,
} from '../types/sipres';
import { sanitizeExternalHttpsUrl } from '../utils/formatters';

function generateSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

export async function ensureUserProfile(user: FirebaseUser): Promise<UserProfile> {
  const ref = doc(db, 'users', user.uid);
  const isBootstrap =
    Boolean(user.emailVerified) &&
    (user.email || '').toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase();

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data() as Omit<UserProfile, 'id'>;
      // Ensure bootstrap admin always has super_admin role
      if (isBootstrap && data.role !== 'super_admin') {
        await updateDoc(ref, {
          role: 'super_admin',
          status: 'active',
          updatedAt: serverTimestamp(),
        });
        return { ...data, id: snap.id, role: 'super_admin', status: 'active' };
      }
      return { ...data, id: snap.id };
    }

    const payload = {
      uid: user.uid,
      email: (user.email || 'user@lqbs.sch.id').slice(0, 200),
      displayName: (user.displayName || user.email?.split('@')[0] || 'Pengguna LQBS').slice(0, 120),
      role: (isBootstrap ? 'super_admin' : 'siswa') as UserRole,
      status: 'active' as const,
      photoUrl: sanitizeExternalHttpsUrl(user.photoURL || ''),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(ref, payload);
    return {
      id: user.uid,
      uid: payload.uid,
      email: payload.email,
      displayName: payload.displayName,
      role: payload.role,
      status: payload.status,
      photoUrl: payload.photoUrl,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`);
  }
}

export async function listUsers(): Promise<UserProfile[]> {
  try {
    const snap = await getDocs(query(collection(db, 'users'), limit(100)));
    return snap.docs.map((d) => ({ ...(d.data() as Omit<UserProfile, 'id'>), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'users');
  }
}

export async function updateUserProfileAdmin(
  userId: string,
  updates: Partial<Pick<UserProfile, 'displayName' | 'role' | 'status' | 'kelasAssigned' | 'studentNis'>>
): Promise<void> {
  const ref = doc(db, 'users', userId);
  try {
    await updateDoc(ref, {
      ...(updates.displayName !== undefined ? { displayName: updates.displayName.trim().slice(0, 120) } : {}),
      ...(updates.role !== undefined ? { role: updates.role } : {}),
      ...(updates.status !== undefined ? { status: updates.status } : {}),
      ...(updates.kelasAssigned !== undefined ? { kelasAssigned: updates.kelasAssigned.trim().slice(0, 60) } : {}),
      ...(updates.studentNis !== undefined ? { studentNis: updates.studentNis.trim().slice(0, 40) } : {}),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${userId}`);
  }
}

export async function loadSettings(): Promise<{
  points: PointSettings;
  academicYears: AcademicYearSettings;
  school: SchoolSettings;
}> {
  try {
    const [pointsSnap, yearsSnap, schoolSnap] = await Promise.all([
      getDoc(doc(db, 'settings', 'points')),
      getDoc(doc(db, 'settings', 'academic_years')),
      getDoc(doc(db, 'settings', 'school')),
    ]);
    return {
      points: pointsSnap.exists()
        ? (pointsSnap.data() as PointSettings)
        : DEFAULT_POINT_SETTINGS,
      academicYears: yearsSnap.exists()
        ? (yearsSnap.data() as AcademicYearSettings)
        : DEFAULT_ACADEMIC_YEARS,
      school: schoolSnap.exists()
        ? (schoolSnap.data() as SchoolSettings)
        : DEFAULT_SCHOOL_SETTINGS,
    };
  } catch {
    return {
      points: DEFAULT_POINT_SETTINGS,
      academicYears: DEFAULT_ACADEMIC_YEARS,
      school: DEFAULT_SCHOOL_SETTINGS,
    };
  }
}

export async function savePointSettings(settings: PointSettings): Promise<void> {
  try {
    await setDoc(doc(db, 'settings', 'points'), {
      type: 'points',
      awardPoints: settings.awardPoints,
      levelMultipliers: settings.levelMultipliers,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'settings/points');
  }
}

export async function saveAcademicYears(settings: AcademicYearSettings): Promise<void> {
  try {
    await setDoc(doc(db, 'settings', 'academic_years'), {
      type: 'academic_years',
      activeYear: settings.activeYear.slice(0, 20),
      years: settings.years.slice(0, 20),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'settings/academic_years');
  }
}

export async function saveSchoolSettings(settings: SchoolSettings): Promise<void> {
  try {
    await setDoc(doc(db, 'settings', 'school'), {
      type: 'school',
      appName: settings.appName.slice(0, 80),
      schoolName: settings.schoolName.slice(0, 120),
      institutionName: settings.institutionName.slice(0, 160),
      tagline: settings.tagline.slice(0, 240),
      address: settings.address.slice(0, 240),
      email: settings.email.slice(0, 160),
      principalName: settings.principalName.slice(0, 120),
      principalNip: settings.principalNip.slice(0, 60),
      demoSeeded: Boolean(settings.demoSeeded),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'settings/school');
  }
}

export async function listCategories(includeInactive = false): Promise<Category[]> {
  try {
    const q = includeInactive
      ? query(collection(db, 'categories'), limit(50))
      : query(collection(db, 'categories'), where('active', '==', true), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as Omit<Category, 'id'>), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'categories');
  }
}

export async function saveCategory(
  data: Omit<Category, 'id' | 'createdAt'>,
  existingId?: string
): Promise<string> {
  const id = existingId || generateSafeId('cat');
  const ref = doc(db, 'categories', id);
  try {
    if (existingId) {
      await updateDoc(ref, {
        code: data.code.trim().toUpperCase().slice(0, 30),
        name: data.name.trim().slice(0, 120),
        group: data.group,
        subcategories: data.subcategories.slice(0, 30),
        description: (data.description || '').trim().slice(0, 400),
        active: Boolean(data.active),
      });
    } else {
      await setDoc(ref, {
        code: data.code.trim().toUpperCase().slice(0, 30),
        name: data.name.trim().slice(0, 120),
        group: data.group,
        subcategories: data.subcategories.slice(0, 30),
        description: (data.description || '').trim().slice(0, 400),
        active: Boolean(data.active),
        createdAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `categories/${id}`);
  }
}

export async function deleteCategory(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'categories', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `categories/${id}`);
  }
}

export async function listStudents(): Promise<Student[]> {
  try {
    const snap = await getDocs(query(collection(db, 'students'), limit(250)));
    return snap.docs
      .map((d) => ({ ...(d.data() as Omit<Student, 'id'>), id: d.id }))
      .sort((a, b) => a.fullName.localeCompare(b.fullName, 'id'));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'students');
  }
}

export async function saveStudent(
  data: Omit<Student, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  const id = existingId || generateSafeId('stu');
  const ref = doc(db, 'students', id);
  const clean = {
    nis: data.nis.trim().slice(0, 40),
    nisn: data.nisn.trim().slice(0, 40),
    fullName: data.fullName.trim().slice(0, 140),
    gender: data.gender,
    level: data.level,
    kelas: data.kelas.trim().slice(0, 60),
    academicYear: data.academicYear.trim().slice(0, 20),
    photoUrl: sanitizeExternalHttpsUrl(data.photoUrl),
    homeroomTeacher: data.homeroomTeacher.trim().slice(0, 120),
    status: data.status,
    ...(data.ownerUid ? { ownerUid: data.ownerUid.slice(0, 128) } : {}),
  };
  try {
    if (existingId) {
      await updateDoc(ref, { ...clean, updatedAt: serverTimestamp() });
    } else {
      await setDoc(ref, { ...clean, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `students/${id}`);
  }
}

export async function deleteStudent(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'students', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `students/${id}`);
  }
}

export async function batchImportStudents(
  items: Omit<Student, 'id' | 'createdAt' | 'updatedAt'>[]
): Promise<number> {
  const batch = writeBatch(db);
  const capped = items.slice(0, 100);
  for (const s of capped) {
    const id = generateSafeId('stu');
    batch.set(doc(db, 'students', id), {
      nis: s.nis.trim().slice(0, 40),
      nisn: s.nisn.trim().slice(0, 40),
      fullName: s.fullName.trim().slice(0, 140),
      gender: s.gender,
      level: s.level,
      kelas: s.kelas.trim().slice(0, 60),
      academicYear: s.academicYear.trim().slice(0, 20),
      homeroomTeacher: s.homeroomTeacher.trim().slice(0, 120),
      status: s.status,
      photoUrl: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
  try {
    await batch.commit();
    return capped.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'students');
  }
}

export async function listTeachers(): Promise<Teacher[]> {
  try {
    const snap = await getDocs(query(collection(db, 'teachers'), limit(100)));
    return snap.docs
      .map((d) => ({ ...(d.data() as Omit<Teacher, 'id'>), id: d.id }))
      .sort((a, b) => a.fullName.localeCompare(b.fullName, 'id'));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'teachers');
  }
}

export async function saveTeacher(
  data: Omit<Teacher, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  const id = existingId || generateSafeId('tch');
  const ref = doc(db, 'teachers', id);
  const clean = {
    nip: data.nip.trim().slice(0, 40),
    fullName: data.fullName.trim().slice(0, 140),
    roleTitle: data.roleTitle.trim().slice(0, 100),
    subject: (data.subject || '').trim().slice(0, 100),
    homeroomClass: (data.homeroomClass || '').trim().slice(0, 60),
    level: data.level,
    status: data.status,
  };
  try {
    if (existingId) {
      await updateDoc(ref, { ...clean, updatedAt: serverTimestamp() });
    } else {
      await setDoc(ref, { ...clean, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `teachers/${id}`);
  }
}

export async function deleteTeacher(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'teachers', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `teachers/${id}`);
  }
}

export async function listPublicGallery(): Promise<Achievement[]> {
  try {
    const q = query(
      collection(db, 'achievements'),
      where('status', '==', 'approved'),
      where('isPublic', '==', true),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ ...(d.data() as Omit<Achievement, 'id'>), id: d.id }))
      .sort((a, b) => b.eventDate.localeCompare(a.eventDate));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'achievements');
  }
}

export async function listAchievementsForRole(user: UserProfile): Promise<Achievement[]> {
  try {
    if (user.role === 'siswa') {
      const [approvedSnap, ownSnap] = await Promise.all([
        getDocs(
          query(
            collection(db, 'achievements'),
            where('status', '==', 'approved'),
            limit(150)
          )
        ),
        getDocs(
          query(
            collection(db, 'achievements'),
            where('submittedByUid', '==', user.uid),
            limit(100)
          )
        ),
      ]);
      const map = new Map<string, Achievement>();
      for (const d of [...approvedSnap.docs, ...ownSnap.docs]) {
        map.set(d.id, { ...(d.data() as Omit<Achievement, 'id'>), id: d.id });
      }
      return Array.from(map.values()).sort((a, b) => b.eventDate.localeCompare(a.eventDate));
    }

    const snap = await getDocs(query(collection(db, 'achievements'), limit(250)));
    return snap.docs
      .map((d) => ({ ...(d.data() as Omit<Achievement, 'id'>), id: d.id }))
      .sort((a, b) => b.eventDate.localeCompare(a.eventDate));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'achievements');
  }
}

export async function saveAchievement(
  payload: Omit<Achievement, 'id' | 'createdAt' | 'updatedAt'>,
  actor: UserProfile,
  existingId?: string,
  mediaPayload?: {
    certificateDataUrl?: string;
    certificateName?: string;
    photoDataUrl?: string;
  }
): Promise<string> {
  const id = existingId || generateSafeId('ach');
  const ref = doc(db, 'achievements', id);

  const canApproveDirectly = actor.role === 'super_admin' || actor.role === 'operator';
  const cleanStatus: AchievementStatus = canApproveDirectly
    ? payload.status
    : payload.status === 'draft'
      ? 'draft'
      : 'pending';
  const cleanPublic = canApproveDirectly ? Boolean(payload.isPublic && cleanStatus === 'approved') : false;

  const docData: Record<string, unknown> = {
    title: payload.title.trim().slice(0, 200),
    categoryId: payload.categoryId.slice(0, 128),
    categoryName: payload.categoryName.slice(0, 120),
    categoryGroup: payload.categoryGroup,
    subcategory: (payload.subcategory || '').slice(0, 120),
    organizer: payload.organizer.trim().slice(0, 180),
    level: payload.level,
    award: payload.award,
    basePoints: Number(payload.basePoints) || 0,
    levelMultiplier: Number(payload.levelMultiplier) || 1,
    totalPoints: Number(payload.totalPoints) || 0,
    eventDate: payload.eventDate.slice(0, 20),
    location: (payload.location || '').trim().slice(0, 180),
    advisorName: (payload.advisorName || '').trim().slice(0, 140),
    academicYear: payload.academicYear.slice(0, 20),
    description: (payload.description || '').trim().slice(0, 1000),
    notes: (payload.notes || '').trim().slice(0, 600),
    homeroomNote: (payload.homeroomNote || '').trim().slice(0, 600),
    isTeam: Boolean(payload.isTeam),
    participantIds: payload.participantIds.slice(0, 20),
    participantsSummary: payload.participantsSummary.slice(0, 20),
    primaryStudentId: payload.primaryStudentId.slice(0, 128),
    primaryStudentName: payload.primaryStudentName.slice(0, 140),
    primaryStudentClass: payload.primaryStudentClass.slice(0, 60),
    primaryStudentLevel: payload.primaryStudentLevel,
    certificateUrl: sanitizeExternalHttpsUrl(payload.certificateUrl),
    certificateName: (payload.certificateName || '').slice(0, 180),
    hasCertificateUpload: Boolean(payload.hasCertificateUpload || mediaPayload?.certificateDataUrl),
    photoUrl: sanitizeExternalHttpsUrl(payload.photoUrl),
    hasPhotoUpload: Boolean(payload.hasPhotoUpload || mediaPayload?.photoDataUrl),
    status: cleanStatus,
    isPublic: cleanPublic,
    updatedAt: serverTimestamp(),
  };

  try {
    if (existingId) {
      await updateDoc(ref, docData);
      await addAchievementLog(id, 'Memperbarui data prestasi', payload.status, cleanStatus, 'Data diperbarui', actor);
    } else {
      await setDoc(ref, {
        ...docData,
        verificationNote: '',
        verifiedBy: canApproveDirectly && cleanStatus === 'approved' ? actor.uid : '',
        verifiedByName: canApproveDirectly && cleanStatus === 'approved' ? actor.displayName : '',
        submittedByUid: actor.uid,
        submittedByName: actor.displayName.slice(0, 120),
        submittedByRole: actor.role,
        createdAt: serverTimestamp(),
      });
      await addAchievementLog(
        id,
        cleanStatus === 'approved' ? 'Input & verifikasi langsung' : cleanStatus === 'draft' ? 'Menyimpan draft prestasi' : 'Mengajukan prestasi baru',
        '',
        cleanStatus,
        payload.notes || 'Pengajuan prestasi baru',
        actor
      );
      if (cleanStatus === 'pending') {
        await createNotification({
          recipientRole: 'staff',
          title: 'Pengajuan Prestasi Baru',
          message: `${actor.displayName} mengajukan prestasi "${payload.title}" (${payload.primaryStudentName}).`,
          type: 'submission',
          achievementId: id,
          createdByUid: actor.uid,
        });
      }
      await logActivity(actor, 'Input Prestasi', 'achievement', id, `${payload.title} (${payload.primaryStudentName})`);
    }

    if (mediaPayload && (mediaPayload.certificateDataUrl || mediaPayload.photoDataUrl)) {
      await setDoc(
        doc(db, 'achievementMedia', id),
        {
          achievementId: id,
          certificateDataUrl: mediaPayload.certificateDataUrl || '',
          certificateName: (mediaPayload.certificateName || '').slice(0, 180),
          photoDataUrl: mediaPayload.photoDataUrl || '',
          uploadedByUid: actor.uid,
          isPublic: cleanPublic,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    }

    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `achievements/${id}`);
  }
}

export async function verifyAchievement(
  achievement: Achievement,
  nextStatus: AchievementStatus,
  isPublic: boolean,
  note: string,
  actor: UserProfile
): Promise<void> {
  const ref = doc(db, 'achievements', achievement.id);
  const allowPublic = nextStatus === 'approved' && isPublic;
  try {
    await updateDoc(ref, {
      status: nextStatus,
      isPublic: allowPublic,
      verificationNote: note.trim().slice(0, 600),
      verifiedBy: actor.uid,
      verifiedByName: actor.displayName.slice(0, 120),
      verifiedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    if (achievement.hasCertificateUpload || achievement.hasPhotoUpload) {
      const mediaRef = doc(db, 'achievementMedia', achievement.id);
      const mediaSnap = await getDoc(mediaRef);
      if (mediaSnap.exists()) {
        await updateDoc(mediaRef, {
          isPublic: allowPublic,
          updatedAt: serverTimestamp(),
        });
      }
    }

    const actionLabels: Record<AchievementStatus, string> = {
      approved: allowPublic ? 'Menyetujui & mempublikasikan' : 'Menyetujui prestasi',
      rejected: 'Menolak pengajuan',
      revision: 'Meminta perbaikan dokumen',
      pending: 'Mengembalikan ke antrian verifikasi',
      draft: 'Mengubah menjadi draft',
    };

    await addAchievementLog(
      achievement.id,
      actionLabels[nextStatus],
      achievement.status,
      nextStatus,
      note || actionLabels[nextStatus],
      actor
    );

    const notifType: AppNotification['type'] =
      nextStatus === 'approved'
        ? 'approved'
        : nextStatus === 'rejected'
          ? 'rejected'
          : nextStatus === 'revision'
            ? 'revision'
            : 'info';

    await createNotification({
      recipientUid: achievement.submittedByUid,
      recipientRole: nextStatus === 'approved' && allowPublic ? 'all' : 'siswa',
      title: actionLabels[nextStatus],
      message: `${achievement.title} (${achievement.primaryStudentName})${note ? ` — ${note}` : ''}`,
      type: notifType,
      achievementId: achievement.id,
      createdByUid: actor.uid,
    });

    await logActivity(actor, actionLabels[nextStatus], 'achievement', achievement.id, achievement.title);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `achievements/${achievement.id}`);
  }
}

export async function updateHomeroomNote(
  achievementId: string,
  note: string,
  actor: UserProfile
): Promise<void> {
  try {
    await updateDoc(doc(db, 'achievements', achievementId), {
      homeroomNote: note.trim().slice(0, 600),
      updatedAt: serverTimestamp(),
    });
    await logActivity(actor, 'Catatan Wali Kelas', 'achievement', achievementId, note.slice(0, 120));
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `achievements/${achievementId}`);
  }
}

export async function deleteAchievement(id: string, actor: UserProfile): Promise<void> {
  try {
    await deleteDoc(doc(db, 'achievements', id));
    try {
      await deleteDoc(doc(db, 'achievementMedia', id));
    } catch {
      // Optional companion media doc
    }
    await logActivity(actor, 'Hapus Prestasi', 'achievement', id, 'Menghapus data prestasi');
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `achievements/${id}`);
  }
}

export async function getAchievementMedia(achievementId: string): Promise<AchievementMedia | null> {
  try {
    const snap = await getDoc(doc(db, 'achievementMedia', achievementId));
    return snap.exists() ? (snap.data() as AchievementMedia) : null;
  } catch {
    return null;
  }
}

export async function addAchievementLog(
  achievementId: string,
  action: string,
  fromStatus: string,
  toStatus: string,
  note: string,
  actor: UserProfile
): Promise<void> {
  const id = generateSafeId('alog');
  try {
    await setDoc(doc(db, 'achievementLogs', id), {
      achievementId,
      action: action.slice(0, 120),
      fromStatus: fromStatus.slice(0, 40),
      toStatus: toStatus.slice(0, 40),
      note: note.slice(0, 600),
      actorUid: actor.uid,
      actorName: actor.displayName.slice(0, 120),
      createdAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking audit log
  }
}

export async function getAchievementLogs(achievementId: string): Promise<AchievementLog[]> {
  try {
    const q = query(
      collection(db, 'achievementLogs'),
      where('achievementId', '==', achievementId),
      limit(40)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as Omit<AchievementLog, 'id'>), id: d.id }));
  } catch {
    return [];
  }
}

export async function listNotifications(user: UserProfile): Promise<AppNotification[]> {
  try {
    if (user.role === 'siswa') {
      const [ownSnap, allSnap] = await Promise.all([
        getDocs(
          query(collection(db, 'notifications'), where('recipientUid', '==', user.uid), limit(30))
        ),
        getDocs(
          query(collection(db, 'notifications'), where('recipientRole', '==', 'all'), limit(20))
        ),
      ]);
      const map = new Map<string, AppNotification>();
      for (const d of [...ownSnap.docs, ...allSnap.docs]) {
        map.set(d.id, { ...(d.data() as Omit<AppNotification, 'id'>), id: d.id });
      }
      return Array.from(map.values()).slice(0, 40);
    }
    const snap = await getDocs(query(collection(db, 'notifications'), limit(50)));
    return snap.docs.map((d) => ({ ...(d.data() as Omit<AppNotification, 'id'>), id: d.id }));
  } catch {
    return [];
  }
}

export async function createNotification(data: {
  recipientRole?: string;
  recipientUid?: string;
  title: string;
  message: string;
  type: AppNotification['type'];
  achievementId?: string;
  createdByUid: string;
}): Promise<void> {
  const id = generateSafeId('ntf');
  try {
    await setDoc(doc(db, 'notifications', id), {
      ...(data.recipientRole ? { recipientRole: data.recipientRole.slice(0, 40) } : {}),
      ...(data.recipientUid ? { recipientUid: data.recipientUid.slice(0, 128) } : {}),
      title: data.title.slice(0, 160),
      message: data.message.slice(0, 400),
      type: data.type,
      ...(data.achievementId ? { achievementId: data.achievementId.slice(0, 128) } : {}),
      isRead: false,
      createdByUid: data.createdByUid,
      createdAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking notification
  }
}

export async function markNotificationRead(id: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'notifications', id), { isRead: true });
  } catch {
    // ignore
  }
}

export async function logActivity(
  actor: UserProfile,
  action: string,
  targetType: string,
  targetId = '',
  details = ''
): Promise<void> {
  const id = generateSafeId('act');
  try {
    await setDoc(doc(db, 'activityLogs', id), {
      actorUid: actor.uid,
      actorName: actor.displayName.slice(0, 120),
      actorRole: actor.role,
      action: action.slice(0, 120),
      targetType: targetType.slice(0, 60),
      targetId: targetId.slice(0, 128),
      details: details.slice(0, 400),
      createdAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking
  }
}

export async function listActivityLogs(): Promise<ActivityLog[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'activityLogs'), orderBy('createdAt', 'desc'), limit(60))
    );
    return snap.docs.map((d) => ({ ...(d.data() as Omit<ActivityLog, 'id'>), id: d.id }));
  } catch {
    return [];
  }
}

/**
 * Explicit one-time demo seed triggered by Super Admin so the app launches with
 * authentic SMP IT & SMK IT Lampung Qur'anic Bilingual School demonstration data.
 */
export async function seedDemoData(actor: UserProfile): Promise<void> {
  const batch = writeBatch(db);

  // Settings
  batch.set(doc(db, 'settings', 'points'), {
    ...DEFAULT_POINT_SETTINGS,
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(db, 'settings', 'academic_years'), {
    ...DEFAULT_ACADEMIC_YEARS,
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(db, 'settings', 'school'), {
    ...DEFAULT_SCHOOL_SETTINGS,
    demoSeeded: true,
    updatedAt: serverTimestamp(),
  });

  // Categories (6 official)
  const catIds = ['cat-akademik', 'cat-keislaman', 'cat-teknologi', 'cat-olahraga', 'cat-seni', 'cat-organisasi'];
  DEFAULT_CATEGORIES.forEach((cat, idx) => {
    batch.set(doc(db, 'categories', catIds[idx]), {
      ...cat,
      createdAt: serverTimestamp(),
    });
  });

  // Teachers
  const teachers = [
    { id: 'tch-1', nip: '198604122015011004', fullName: 'Ustadz Ahmad Fauzi, M.Pd.', roleTitle: 'Kepala Sekolah', subject: 'Manajemen Pendidikan', homeroomClass: '-', level: 'SMK IT' as const },
    { id: 'tch-2', nip: '199108222019031008', fullName: 'Ustadz Muhammad Rizki, S.Kom.', roleTitle: 'Pembimbing Robotika & Coding', subject: 'Pemrograman Web & IoT', homeroomClass: 'XI RPL', level: 'SMK IT' as const },
    { id: 'tch-3', nip: '199305102020122003', fullName: 'Ustadzah Nur Hidayah, S.Pd.I.', roleTitle: 'Pembimbing Tahfidz & MTQ', subject: 'Tahfidzul Qur’an', homeroomClass: 'IX A', level: 'SMP IT' as const },
    { id: 'tch-4', nip: '198911032018021006', fullName: 'Bpk. Hendra Pratama, S.Pd.', roleTitle: 'Pembimbing Olahraga', subject: 'PJOK', homeroomClass: 'X TKJ', level: 'SMK IT' as const },
  ];
  for (const t of teachers) {
    batch.set(doc(db, 'teachers', t.id), {
      nip: t.nip,
      fullName: t.fullName,
      roleTitle: t.roleTitle,
      subject: t.subject,
      homeroomClass: t.homeroomClass,
      level: t.level,
      status: 'Aktif',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  // Students
  const students = [
    { id: 'stu-1', nis: '2627001', nisn: '0091200011', fullName: 'Aulia Rahman Pratama', gender: 'L' as const, level: 'SMK IT' as const, kelas: 'XI RPL', homeroomTeacher: 'Ustadz Muhammad Rizki, S.Kom.' },
    { id: 'stu-2', nis: '2627002', nisn: '0091200012', fullName: 'Fatimah Az-Zahra', gender: 'P' as const, level: 'SMK IT' as const, kelas: 'XI RPL', homeroomTeacher: 'Ustadz Muhammad Rizki, S.Kom.' },
    { id: 'stu-3', nis: '2627003', nisn: '0091200013', fullName: 'Muhammad Farhan Hakim', gender: 'L' as const, level: 'SMK IT' as const, kelas: 'X TKJ', homeroomTeacher: 'Bpk. Hendra Pratama, S.Pd.' },
    { id: 'stu-4', nis: '2627004', nisn: '0091200014', fullName: 'Nabila Khairunnisa', gender: 'P' as const, level: 'SMP IT' as const, kelas: 'IX A', homeroomTeacher: 'Ustadzah Nur Hidayah, S.Pd.I.' },
    { id: 'stu-5', nis: '2627005', nisn: '0091200015', fullName: 'Zaidan Al-Farisi', gender: 'L' as const, level: 'SMP IT' as const, kelas: 'VIII A', homeroomTeacher: 'Ustadzah Nur Hidayah, S.Pd.I.' },
    { id: 'stu-6', nis: '2627006', nisn: '0091200016', fullName: 'Salma Salsabila', gender: 'P' as const, level: 'SMK IT' as const, kelas: 'XII RPL', homeroomTeacher: 'Ustadz Muhammad Rizki, S.Kom.' },
  ];
  for (const s of students) {
    batch.set(doc(db, 'students', s.id), {
      ...s,
      academicYear: '2026/2027',
      photoUrl: '',
      status: 'Aktif',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  // Sample Achievements across levels & categories (including team & pending verification!)
  const sampleAchievements = [
    {
      id: 'ach-demo-1',
      title: 'Kompetisi Robotika & IoT Smart Farming Nusantara',
      categoryId: 'cat-teknologi',
      categoryName: 'Teknologi dan Robotika',
      categoryGroup: 'akademik',
      subcategory: 'Kompetisi IoT',
      organizer: 'Institut Teknologi Sumatera (ITERA)',
      level: 'Nasional',
      award: 'Juara 1',
      basePoints: 100,
      levelMultiplier: 3,
      totalPoints: 300,
      eventDate: '2026-10-18',
      location: 'Bandar Lampung',
      advisorName: 'Ustadz Muhammad Rizki, S.Kom.',
      academicYear: '2026/2027',
      description: 'Tim SMK IT LQBS merancang sistem penyiraman hidroponik otomatis berbasis ESP32 dan dashboard pemantauan jarak jauh.',
      isTeam: true,
      participantIds: ['stu-1', 'stu-2'],
      participantsSummary: ['Aulia Rahman Pratama (XI RPL)', 'Fatimah Az-Zahra (XI RPL)'],
      primaryStudentId: 'stu-1',
      primaryStudentName: 'Aulia Rahman Pratama',
      primaryStudentClass: 'XI RPL',
      primaryStudentLevel: 'SMK IT',
      photoUrl: ROBOTICS_IMAGE_URL,
      status: 'approved',
      isPublic: true,
      verificationNote: 'Sertifikat dan dokumentasi lengkap, layak dipublikasikan.',
    },
    {
      id: 'ach-demo-2',
      title: 'Musabaqah Hifzhil Qur’an (MHQ) 10 Juz Tingkat Provinsi',
      categoryId: 'cat-keislaman',
      categoryName: 'Prestasi Keislaman',
      categoryGroup: 'nonakademik',
      subcategory: "Musabaqah Hifzhil Qur'an (MHQ)",
      organizer: 'Kementerian Agama Provinsi Lampung',
      level: 'Provinsi',
      award: 'Juara 1',
      basePoints: 100,
      levelMultiplier: 2,
      totalPoints: 200,
      eventDate: '2026-09-12',
      location: 'Asrama Haji Rajabasa, Bandar Lampung',
      advisorName: 'Ustadzah Nur Hidayah, S.Pd.I.',
      academicYear: '2026/2027',
      description: 'Meraih nilai tertinggi bidang tahfidz dan tajwid kategori 10 Juz pelajar tingkat provinsi.',
      isTeam: false,
      participantIds: ['stu-4'],
      participantsSummary: ['Nabila Khairunnisa (IX A)'],
      primaryStudentId: 'stu-4',
      primaryStudentName: 'Nabila Khairunnisa',
      primaryStudentClass: 'IX A',
      primaryStudentLevel: 'SMP IT',
      photoUrl: QURAN_IMAGE_URL,
      status: 'approved',
      isPublic: true,
      verificationNote: 'Piagam asli telah diverifikasi oleh admin sekolah.',
    },
    {
      id: 'ach-demo-3',
      title: 'ASEAN Youth Coding & Scratch Innovation Challenge',
      categoryId: 'cat-teknologi',
      categoryName: 'Teknologi dan Robotika',
      categoryGroup: 'akademik',
      subcategory: 'Kompetisi Coding',
      organizer: 'Southeast Asia STEM Foundation',
      level: 'Internasional',
      award: 'Juara 2',
      basePoints: 80,
      levelMultiplier: 4,
      totalPoints: 320,
      eventDate: '2026-11-05',
      location: 'Daring (Regional Asia Tenggara)',
      advisorName: 'Ustadz Muhammad Rizki, S.Kom.',
      academicYear: '2026/2027',
      description: 'Aplikasi edukasi bilingual pembelajaran tajwid interaktif untuk anak usia sekolah dasar.',
      isTeam: false,
      participantIds: ['stu-6'],
      participantsSummary: ['Salma Salsabila (XII RPL)'],
      primaryStudentId: 'stu-6',
      primaryStudentName: 'Salma Salsabila',
      primaryStudentClass: 'XII RPL',
      primaryStudentLevel: 'SMK IT',
      photoUrl: ROBOTICS_IMAGE_URL,
      status: 'approved',
      isPublic: true,
      verificationNote: 'Sertifikat internasional terverifikasi.',
    },
    {
      id: 'ach-demo-4',
      title: 'Olimpiade Sains Nasional (OSN) Matematika Kabupaten',
      categoryId: 'cat-akademik',
      categoryName: 'Prestasi Akademik',
      categoryGroup: 'akademik',
      subcategory: 'Olimpiade Matematika',
      organizer: 'Dinas Pendidikan Lampung Selatan',
      level: 'Kabupaten',
      award: 'Juara 1',
      basePoints: 100,
      levelMultiplier: 1.5,
      totalPoints: 150,
      eventDate: '2026-08-21',
      location: 'Kalianda, Lampung Selatan',
      advisorName: 'Ustadz Ahmad Fauzi, M.Pd.',
      academicYear: '2026/2027',
      description: 'Peringkat pertama seleksi OSN bidang Matematika tingkat Kabupaten Lampung Selatan.',
      isTeam: false,
      participantIds: ['stu-5'],
      participantsSummary: ['Zaidan Al-Farisi (VIII A)'],
      primaryStudentId: 'stu-5',
      primaryStudentName: 'Zaidan Al-Farisi',
      primaryStudentClass: 'VIII A',
      primaryStudentLevel: 'SMP IT',
      status: 'approved',
      isPublic: true,
      verificationNote: 'SK pemenang terlampir.',
    },
    {
      id: 'ach-demo-5',
      title: 'Turnamen Futsal Pelajar Se-Kecamatan Natar',
      categoryId: 'cat-olahraga',
      categoryName: 'Prestasi Olahraga',
      categoryGroup: 'nonakademik',
      subcategory: 'Futsal',
      organizer: 'MGMP PJOK Kecamatan Natar',
      level: 'Kecamatan',
      award: 'Juara 2',
      basePoints: 80,
      levelMultiplier: 1.2,
      totalPoints: 96,
      eventDate: '2026-11-19',
      location: 'GOR Natar',
      advisorName: 'Bpk. Hendra Pratama, S.Pd.',
      academicYear: '2026/2027',
      description: 'Tim Futsal SMK IT LQBS melaju hingga partai final.',
      isTeam: true,
      participantIds: ['stu-3', 'stu-1'],
      participantsSummary: ['Muhammad Farhan Hakim (X TKJ)', 'Aulia Rahman Pratama (XI RPL)'],
      primaryStudentId: 'stu-3',
      primaryStudentName: 'Muhammad Farhan Hakim',
      primaryStudentClass: 'X TKJ',
      primaryStudentLevel: 'SMK IT',
      status: 'approved',
      isPublic: true,
      verificationNote: 'Disetujui untuk rekapitulasi sekolah.',
    },
    {
      id: 'ach-demo-6',
      title: 'Lomba Desain Poster Dakwah Digital',
      categoryId: 'cat-seni',
      categoryName: 'Seni dan Kreativitas',
      categoryGroup: 'nonakademik',
      subcategory: 'Lomba Desain Grafis',
      organizer: 'Forum Rohis Lampung',
      level: 'Provinsi',
      award: 'Juara 3',
      basePoints: 60,
      levelMultiplier: 2,
      totalPoints: 120,
      eventDate: '2026-12-03',
      location: 'Bandar Lampung',
      advisorName: 'Ustadz Muhammad Rizki, S.Kom.',
      academicYear: '2026/2027',
      description: 'Karya poster bertema adab digital dan literasi Qur’ani bagi generasi muda.',
      isTeam: false,
      participantIds: ['stu-2'],
      participantsSummary: ['Fatimah Az-Zahra (XI RPL)'],
      primaryStudentId: 'stu-2',
      primaryStudentName: 'Fatimah Az-Zahra',
      primaryStudentClass: 'XI RPL',
      primaryStudentLevel: 'SMK IT',
      status: 'pending',
      isPublic: false,
      verificationNote: '',
    },
  ];

  for (const a of sampleAchievements) {
    batch.set(doc(db, 'achievements', a.id), {
      title: a.title,
      categoryId: a.categoryId,
      categoryName: a.categoryName,
      categoryGroup: a.categoryGroup,
      subcategory: a.subcategory,
      organizer: a.organizer,
      level: a.level,
      award: a.award,
      basePoints: a.basePoints,
      levelMultiplier: a.levelMultiplier,
      totalPoints: a.totalPoints,
      eventDate: a.eventDate,
      location: a.location,
      advisorName: a.advisorName,
      academicYear: a.academicYear,
      description: a.description,
      notes: '',
      homeroomNote: a.status === 'approved' ? 'Prestasi membanggakan, terus pertahankan semangat belajar.' : '',
      isTeam: a.isTeam,
      participantIds: a.participantIds,
      participantsSummary: a.participantsSummary,
      primaryStudentId: a.primaryStudentId,
      primaryStudentName: a.primaryStudentName,
      primaryStudentClass: a.primaryStudentClass,
      primaryStudentLevel: a.primaryStudentLevel,
      certificateUrl: '',
      certificateName: a.status === 'approved' ? `Sertifikat-${a.id}.pdf` : '',
      hasCertificateUpload: false,
      photoUrl: a.photoUrl || '',
      hasPhotoUpload: false,
      status: a.status,
      isPublic: a.isPublic,
      verificationNote: a.verificationNote,
      verifiedBy: a.status === 'approved' ? actor.uid : '',
      verifiedByName: a.status === 'approved' ? actor.displayName : '',
      submittedByUid: actor.uid,
      submittedByName: actor.displayName,
      submittedByRole: actor.role,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  // Notification
  batch.set(doc(db, 'notifications', 'ntf-demo-1'), {
    recipientRole: 'staff',
    title: 'Menunggu Verifikasi',
    message: 'Lomba Desain Poster Dakwah Digital (Fatimah Az-Zahra) menunggu verifikasi admin.',
    type: 'submission',
    achievementId: 'ach-demo-6',
    isRead: false,
    createdByUid: actor.uid,
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    await logActivity(actor, 'Inisialisasi Data Demonstrasi', 'system', 'seed', 'Memuat data awal SMP IT & SMK IT LQBS');
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'batch-seed');
  }
}
