import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  confirmPasswordReset,
  createUserWithEmailAndPassword,
  deleteUser,
  EmailAuthProvider,
  linkWithCredential,
  onAuthStateChanged,
  reauthenticateWithCredential,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updatePassword,
  updateProfile,
  verifyBeforeUpdateEmail,
  verifyPasswordResetCode,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { ADMIN_BOOTSTRAP_EMAIL } from '../data/hsc28Curriculum';
import { adminAuth, adminDb, auth, db, googleProvider } from '../lib/firebase';
import { handleFirestoreError, OperationType } from '../lib/firestoreError';
import {
  decryptEmailFromPhoneAlias,
  derivePhoneAliasId,
  encryptEmailForPhoneAlias,
} from '../lib/phoneAliasCrypto';
import {
  extractPhoneFromAuthEmail,
  formatAuthError,
  isStudentPhoneEmail,
  normalizeBdPhone,
  phoneToAuthEmail,
} from '../lib/phoneAuth';
import {
  sanitizeNoticeImageUrl,
  sanitizeNoticeVideoUrl,
  sanitizeProfilePhotoUrl,
  slugifyId,
} from '../lib/videoUtils';
import type {
  AdminRequest,
  AdminUser,
  ClassStream,
  Enrollment,
  EnrollmentRequest,
  LectureProgress,
  Notice,
  NoticeAudience,
  NoticeCategory,
  PaymentMethod,
  RecordedClass,
  StudentResult,
} from '../types/portal';

const STUDENT_SESSION_MAX_AGE_MS = 12 * 60 * 60 * 1000;
const STUDENT_SESSION_STORAGE_KEY = 'wsp_student_session_started_at';
const STUDENT_FORCE_REAUTH_VERSION = '2026-11-27-gmail-req-v1';
const STUDENT_MIGRATION_VERSION_KEY = 'wsp_student_migration_version';
const PENDING_STUDENT_PROFILE_KEY = 'wsp_pending_student_profile';
const PENDING_ADMIN_PROFILE_KEY = 'wsp_pending_admin_profile';

interface PendingStudentProfile {
  uid: string;
  email: string;
  studentName: string;
  phone: string;
  college?: string;
}

interface PendingAdminProfile {
  uid: string;
  email: string;
  displayName: string;
  phone: string;
}

function readPendingAdminProfile(uid: string): PendingAdminProfile | null {
  try {
    const raw = window.localStorage.getItem(PENDING_ADMIN_PROFILE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PendingAdminProfile>;
    if (
      parsed.uid === uid &&
      typeof parsed.email === 'string' &&
      typeof parsed.displayName === 'string' &&
      typeof parsed.phone === 'string'
    ) {
      return {
        uid: parsed.uid,
        email: parsed.email,
        displayName: parsed.displayName,
        phone: parsed.phone,
      };
    }
    return null;
  } catch {
    return null;
  }
}

function writePendingAdminProfile(profile: PendingAdminProfile) {
  try {
    window.localStorage.setItem(PENDING_ADMIN_PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage unavailability
  }
}

function clearPendingAdminProfile() {
  try {
    window.localStorage.removeItem(PENDING_ADMIN_PROFILE_KEY);
  } catch {
    // Ignore storage unavailability
  }
}

function readPendingStudentProfile(uid: string): PendingStudentProfile | null {
  try {
    const raw = window.localStorage.getItem(PENDING_STUDENT_PROFILE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PendingStudentProfile>;
    if (
      parsed.uid === uid &&
      typeof parsed.email === 'string' &&
      typeof parsed.studentName === 'string' &&
      typeof parsed.phone === 'string'
    ) {
      return {
        uid: parsed.uid,
        email: parsed.email,
        studentName: parsed.studentName,
        phone: parsed.phone,
        college: typeof parsed.college === 'string' ? parsed.college : undefined,
      };
    }
    return null;
  } catch {
    return null;
  }
}

function writePendingStudentProfile(profile: PendingStudentProfile) {
  try {
    window.localStorage.setItem(PENDING_STUDENT_PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage unavailability
  }
}

function clearPendingStudentProfile() {
  try {
    window.localStorage.removeItem(PENDING_STUDENT_PROFILE_KEY);
  } catch {
    // Ignore storage unavailability
  }
}

function readStudentLoginTimestamp(uid: string): number | null {
  try {
    const raw = window.localStorage.getItem(STUDENT_SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { uid?: unknown; startedAt?: unknown };
    if (parsed.uid === uid && typeof parsed.startedAt === 'number' && Number.isFinite(parsed.startedAt)) {
      return parsed.startedAt;
    }
    return null;
  } catch {
    return null;
  }
}

function writeStudentLoginTimestamp(uid: string, timestampMs = Date.now()) {
  try {
    window.localStorage.setItem(
      STUDENT_SESSION_STORAGE_KEY,
      JSON.stringify({ uid, startedAt: timestampMs }),
    );
  } catch {
    // Ignore storage unavailability
  }
}

function clearStudentLoginTimestamp() {
  try {
    window.localStorage.removeItem(STUDENT_SESSION_STORAGE_KEY);
  } catch {
    // Ignore storage unavailability
  }
}

function getStudentSessionStartMs(targetUser: User): number {
  const serverSignInMs = targetUser.metadata?.lastSignInTime
    ? Date.parse(targetUser.metadata.lastSignInTime)
    : NaN;
  const storedSignInMs = readStudentLoginTimestamp(targetUser.uid);
  if (Number.isFinite(serverSignInMs)) {
    if (storedSignInMs === null || serverSignInMs > storedSignInMs + 5000) {
      writeStudentLoginTimestamp(targetUser.uid, serverSignInMs);
    }
    return serverSignInMs;
  }
  if (storedSignInMs !== null) {
    return storedSignInMs;
  }
  const now = Date.now();
  writeStudentLoginTimestamp(targetUser.uid, now);
  return now;
}

export interface ClassInput {
  title: string;
  chapterNumber: number;
  chapterName: string;
  lectureNumber: number;
  duration: string;
  description: string;
  isFreePreview: boolean;
  videoUrl: string;
  noteUrl: string;
}

export interface NoticeInput {
  title: string;
  body: string;
  category: NoticeCategory;
  audience: NoticeAudience;
  pinned: boolean;
  imageUrl?: string;
  videoUrl?: string;
}

export interface StudentResultInput {
  studentEmail: string;
  studentName: string;
  rollNumber?: string;
  examTitle: string;
  chapterNumber?: number;
  examDate: string;
  cqMarks?: number;
  mcqMarks?: number;
  obtainedMarks: number;
  totalMarks: number;
  highestMarks?: number;
  meritRank?: string;
  remarks?: string;
}

interface PortalContextValue {
  // Student & public track (primary auth/db)
  user: User | null;
  authReady: boolean;
  studentIsAdminAccount: boolean;
  studentAdminName: string | null;
  isPaidStudent: boolean;
  needsLegacyGmailLink: boolean;
  legacyMigrationClaimEmail: string | null;
  legacyVerifiedSuccessEmail: string | null;
  forcedReauthNotice: boolean;
  needsStudentEmailVerification: boolean;
  myEnrollment: Enrollment | null;
  myRequest: EnrollmentRequest | null;
  myResults: StudentResult[];
  classes: RecordedClass[];
  notices: Notice[];
  completedClassIds: Set<string>;
  loadingData: boolean;
  enrollmentChecked: boolean;
  authError: string | null;
  needsEmailProviderEnable: boolean;
  clearAuthFeedback: () => void;
  signInWithGoogle: () => Promise<void>;
  registerStudentAccount: (input: {
    studentName: string;
    phone: string;
    email: string;
    password: string;
    college?: string;
  }) => Promise<void>;
  loginStudentWithIdentifier: (identifier: string, password: string) => Promise<void>;
  linkLegacyStudentGmail: (newGmail: string, currentPassword: string) => Promise<void>;
  sendStudentPasswordReset: (email: string) => Promise<void>;
  verifyStudentPasswordResetCode: (oobCode: string) => Promise<string>;
  confirmStudentPasswordReset: (oobCode: string, newPassword: string) => Promise<void>;
  resendStudentVerification: () => Promise<void>;
  refreshStudentVerifiedSession: () => Promise<boolean>;
  logout: () => Promise<void>;
  fetchClassStream: (classId: string) => Promise<ClassStream | null>;
  toggleLectureCompleted: (classId: string, completed: boolean) => Promise<void>;
  submitEnrollmentRequest: (input: {
    studentName: string;
    college?: string;
    phone: string;
    paymentMethod?: PaymentMethod;
    transactionId?: string;
  }) => Promise<void>;
  updateMyProfile: (input: {
    studentName: string;
    college?: string;
    phone?: string;
    guardianPhone?: string;
    sscGpa?: string;
    address?: string;
    photoUrl?: string;
  }) => Promise<void>;

  // Admin track (isolated secondary adminAuth/adminDb)
  adminUser: User | null;
  adminAuthReady: boolean;
  isAdmin: boolean;
  isBootstrapAdmin: boolean;
  adminRecord: AdminUser | null;
  myAdminRequest: AdminRequest | null;
  allAdmins: AdminUser[];
  allAdminRequests: AdminRequest[];
  needsAdminEmailVerification: boolean;
  adminAuthError: string | null;
  adminNeedsEmailProviderEnable: boolean;
  adminExistingEmailConflict: string | null;
  clearAdminAuthFeedback: () => void;
  signInAdminWithGoogle: () => Promise<void>;
  loginAdminWithIdentifier: (identifier: string, password: string) => Promise<void>;
  registerAdminAccount: (input: {
    displayName: string;
    phone: string;
    email: string;
    password: string;
  }) => Promise<void>;
  submitAdminAccessRequest: (input: { displayName: string; phone: string }) => Promise<void>;
  sendAdminPasswordReset: (email: string) => Promise<void>;
  linkAdminPassword: (password: string, currentPassword?: string) => Promise<void>;
  resolveAdminRequest: (
    request: AdminRequest,
    decision: 'approved' | 'rejected',
  ) => Promise<void>;
  removeAdminRequest: (requestUid: string) => Promise<void>;
  revokeAdminAccess: (admin: AdminUser) => Promise<void>;
  resendAdminVerification: () => Promise<void>;
  refreshVerifiedSession: () => Promise<boolean>;
  logoutAdmin: () => Promise<void>;
  adminClasses: RecordedClass[];
  adminNotices: Notice[];
  allEnrollments: Enrollment[];
  allRequests: EnrollmentRequest[];
  allResults: StudentResult[];
  fetchAdminClassStream: (classId: string) => Promise<ClassStream | null>;
  publishRecordedClass: (input: ClassInput) => Promise<void>;
  updateRecordedClass: (classId: string, input: ClassInput) => Promise<void>;
  removeRecordedClass: (classId: string) => Promise<void>;
  publishNotice: (input: NoticeInput) => Promise<void>;
  updateNotice: (noticeId: string, input: NoticeInput) => Promise<void>;
  removeNotice: (noticeId: string) => Promise<void>;
  addOrUpdateEnrollment: (input: {
    identifier: string;
    studentName: string;
    rollNumber?: string;
    college?: string;
    phone?: string;
    guardianPhone?: string;
    sectionTime?: string;
    sscGpa?: string;
    address?: string;
    photoUrl?: string;
    status: 'active' | 'suspended';
    targetGmail?: string;
  }) => Promise<void>;
  setEnrollmentStatus: (
    enrollment: Enrollment,
    nextStatus: 'active' | 'suspended',
  ) => Promise<void>;
  bulkAddEnrollments: (identifiers: string[]) => Promise<number>;
  removeEnrollment: (emailKey: string) => Promise<void>;
  resolveEnrollmentRequest: (
    request: EnrollmentRequest,
    decision: 'approved' | 'rejected',
  ) => Promise<void>;
  removeEnrollmentRequest: (requestUid: string) => Promise<void>;
  publishStudentResult: (input: StudentResultInput) => Promise<void>;
  updateStudentResult: (resultId: string, input: StudentResultInput) => Promise<void>;
  removeStudentResult: (resultId: string) => Promise<void>;
}

const PortalContext = createContext<PortalContextValue | null>(null);

export function PortalProvider({ children }: { children: React.ReactNode }) {
  // --- Track 1: Student & Public Session ---
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [tokenEmailVerified, setTokenEmailVerified] = useState(false);
  const [studentIsAdminAccount, setStudentIsAdminAccount] = useState(false);
  const [studentAdminName, setStudentAdminName] = useState<string | null>(null);
  const [legacyMigrationClaimEmail, setLegacyMigrationClaimEmail] = useState<string | null>(null);
  const [legacyVerifiedSuccessEmail, setLegacyVerifiedSuccessEmail] = useState<string | null>(null);
  const [forcedReauthNotice, setForcedReauthNotice] = useState(false);
  const [migratedLegacyPhoneEmail, setMigratedLegacyPhoneEmail] = useState<string | null>(null);
  const [myEnrollment, setMyEnrollment] = useState<Enrollment | null>(null);
  const [myRequest, setMyRequest] = useState<EnrollmentRequest | null>(null);
  const [myResults, setMyResults] = useState<StudentResult[]>([]);
  const [enrollmentChecked, setEnrollmentChecked] = useState(false);

  const [classes, setClasses] = useState<RecordedClass[]>([]);
  const [notices, setNotices] = useState<Notice[]>([]);
  const [completedClassIds, setCompletedClassIds] = useState<Set<string>>(new Set());
  const [loadingData, setLoadingData] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [needsEmailProviderEnable, setNeedsEmailProviderEnable] = useState(false);

  // --- Track 2: Isolated Admin Session ---
  const [adminUser, setAdminUser] = useState<User | null>(null);
  const [adminAuthReady, setAdminAuthReady] = useState(false);
  const [adminTokenVerified, setAdminTokenVerified] = useState(false);
  const [isAdminDoc, setIsAdminDoc] = useState(false);
  const [adminRecord, setAdminRecord] = useState<AdminUser | null>(null);
  const [myAdminRequest, setMyAdminRequest] = useState<AdminRequest | null>(null);
  const [allAdmins, setAllAdmins] = useState<AdminUser[]>([]);
  const [allAdminRequests, setAllAdminRequests] = useState<AdminRequest[]>([]);
  const [adminClasses, setAdminClasses] = useState<RecordedClass[]>([]);
  const [adminNotices, setAdminNotices] = useState<Notice[]>([]);
  const [allEnrollments, setAllEnrollments] = useState<Enrollment[]>([]);
  const [allRequests, setAllRequests] = useState<EnrollmentRequest[]>([]);
  const [allResults, setAllResults] = useState<StudentResult[]>([]);
  const [adminAuthError, setAdminAuthError] = useState<string | null>(null);
  const [adminNeedsEmailProviderEnable, setAdminNeedsEmailProviderEnable] = useState(false);
  const [adminExistingEmailConflict, setAdminExistingEmailConflict] = useState<string | null>(null);

  const normalizedEmail = user?.email?.trim().toLowerCase() ?? '';
  const isPhoneStudent = isStudentPhoneEmail(normalizedEmail);
  const needsLegacyGmailLink = Boolean(user) && isPhoneStudent;
  const hasVerifiedEmail = Boolean(user?.emailVerified) && tokenEmailVerified;
  const isEnrolledActive = myEnrollment?.status === 'active';
  const isVerifiedAccount = hasVerifiedEmail || isPhoneStudent || isEnrolledActive;
  const isPaidStudent =
    (Boolean(user) && isEnrolledActive) || studentIsAdminAccount;
  const needsStudentEmailVerification =
    Boolean(user) &&
    !isPhoneStudent &&
    !hasVerifiedEmail &&
    !isEnrolledActive &&
    !studentIsAdminAccount;

  const adminNormalizedEmail = adminUser?.email?.trim().toLowerCase() ?? '';
  const adminHasVerifiedEmail = Boolean(adminUser?.emailVerified) && adminTokenVerified;
  const isBootstrapAdmin =
    adminHasVerifiedEmail && adminNormalizedEmail === ADMIN_BOOTSTRAP_EMAIL;
  const isAdmin = isBootstrapAdmin || (adminHasVerifiedEmail && isAdminDoc);
  const needsAdminEmailVerification = Boolean(adminUser) && !adminHasVerifiedEmail;

  const upsertPhoneLoginAlias = async (
    uid: string,
    rawPhone: string,
    realEmail: string,
    password: string,
    targetDb = db,
  ) => {
    const normalizedPhone = normalizeBdPhone(rawPhone);
    const cleanEmail = realEmail.trim().toLowerCase();
    if (!normalizedPhone || !cleanEmail || isStudentPhoneEmail(cleanEmail) || !password) return;
    const aliasId = await derivePhoneAliasId(normalizedPhone);
    const { ciphertext, iv } = await encryptEmailForPhoneAlias(
      normalizedPhone,
      password,
      cleanEmail,
    );
    await setDoc(doc(targetDb, 'phoneLoginAliases', aliasId), {
      uid,
      ciphertext,
      iv,
      updatedAt: serverTimestamp(),
    });
  };

  const syncStudentSession = async (targetUser: User | null) => {
    setStudentIsAdminAccount(false);
    setStudentAdminName(null);
    setLegacyMigrationClaimEmail(null);
    setMigratedLegacyPhoneEmail(null);
    setTokenEmailVerified(false);
    setMyEnrollment(null);
    setMyRequest(null);
    setCompletedClassIds(new Set());
    setEnrollmentChecked(false);

    let storedMigrationVersion: string | null = null;
    try {
      storedMigrationVersion = window.localStorage.getItem(STUDENT_MIGRATION_VERSION_KEY);
    } catch {
      // Ignore storage errors
    }
    if (storedMigrationVersion !== STUDENT_FORCE_REAUTH_VERSION) {
      try {
        window.localStorage.setItem(STUDENT_MIGRATION_VERSION_KEY, STUDENT_FORCE_REAUTH_VERSION);
      } catch {
        // Ignore storage errors
      }
      if (targetUser) {
        clearStudentLoginTimestamp();
        clearPendingStudentProfile();
        setUser(null);
        setForcedReauthNotice(true);
        setAuthError(
          'গুরুত্বপূর্ণ আপডেট: পাসওয়ার্ড ভুলে গেলে রিসেট সুবিধা চালু করতে সবার স্টুডেন্ট সেশন রিসেট করা হয়েছে। অনুগ্রহ করে আবার লগইন করো এবং পাসওয়ার্ড রিসেটের জন্য আসল Gmail যুক্ত করো।',
        );
        try {
          await signOut(auth);
        } catch {
          // Ignore transient signOut errors
        }
        return false;
      }
    }

    if (!targetUser) {
      clearStudentLoginTimestamp();
      setUser(null);
      return false;
    }

    const sessionStartedAt = getStudentSessionStartMs(targetUser);
    if (Date.now() - sessionStartedAt >= STUDENT_SESSION_MAX_AGE_MS) {
      clearStudentLoginTimestamp();
      setUser(null);
      setAuthError('১২ ঘণ্টা পূর্ণ হওয়ায় নিরাপত্তার জন্য আপনার স্টুডেন্ট সেশন লগআউট করা হয়েছে। অনুগ্রহ করে আবার লগইন করুন।');
      try {
        await signOut(auth);
      } catch {
        // Ignore transient signOut errors
      }
      return false;
    }

    if (readStudentLoginTimestamp(targetUser.uid) === null) {
      writeStudentLoginTimestamp(targetUser.uid, sessionStartedAt);
    }

    const targetEmail = targetUser.email?.trim().toLowerCase() ?? '';
    if (!targetUser.emailVerified || isStudentPhoneEmail(targetEmail)) {
      try {
        await targetUser.reload();
      } catch (err) {
        const code =
          typeof err === 'object' && err !== null && 'code' in err
            ? String((err as { code?: unknown }).code)
            : '';
        if (
          isStudentPhoneEmail(targetEmail) &&
          (code === 'auth/user-token-expired' || code === 'auth/invalid-user-token')
        ) {
          try {
            const claimSnap = await getDoc(doc(db, 'phoneMigrationClaims', targetUser.uid));
            if (claimSnap.exists()) {
              const target = (claimSnap.data() as { targetEmail?: unknown }).targetEmail;
              if (typeof target === 'string') {
                setLegacyVerifiedSuccessEmail(target);
              }
            }
          } catch {
            // Ignore claim fetch errors
          }
          clearStudentLoginTimestamp();
          setUser(null);
          try {
            await signOut(auth);
          } catch {
            // Ignore signOut error
          }
          return false;
        }
      }
    }

    const current = auth.currentUser ?? targetUser;
    const currentEmail = current.email?.trim().toLowerCase() ?? '';
    let claimVerified = false;
    try {
      let tokenResult = await current.getIdTokenResult();
      if (current.emailVerified && tokenResult.claims.email_verified !== true) {
        await current.getIdToken(true);
        tokenResult = await current.getIdTokenResult();
      }
      claimVerified = tokenResult.claims.email_verified === true;
    } catch {
      claimVerified = Boolean(current.emailVerified);
    }

    setTokenEmailVerified(claimVerified);
    setUser(current);

    if (isStudentPhoneEmail(currentEmail)) {
      try {
        const claimSnap = await getDoc(doc(db, 'phoneMigrationClaims', current.uid));
        if (claimSnap.exists()) {
          const data = claimSnap.data() as { targetEmail?: unknown };
          if (typeof data.targetEmail === 'string') {
            setLegacyMigrationClaimEmail(data.targetEmail);
          }
        }
      } catch {
        // Ignore transient read error
      }
    } else if (claimVerified) {
      const pendingProfile = readPendingStudentProfile(current.uid);
      if (pendingProfile) {
        try {
          const [reqSnap, existingEnrollSnap] = await Promise.all([
            getDoc(doc(db, 'enrollmentRequests', current.uid)),
            currentEmail ? getDoc(doc(db, 'enrollments', currentEmail)) : Promise.resolve(null),
          ]);
          if (!reqSnap.exists() && !existingEnrollSnap?.exists()) {
            const payload: Record<string, unknown> = {
              uid: current.uid,
              email: currentEmail || pendingProfile.email,
              studentName: pendingProfile.studentName.trim().slice(0, 100),
              phone: pendingProfile.phone.trim().slice(0, 24),
              paymentMethod: 'Registration',
              status: 'pending',
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            };
            if (pendingProfile.college?.trim()) {
              payload.college = pendingProfile.college.trim().slice(0, 120);
            }
            await setDoc(doc(db, 'enrollmentRequests', current.uid), payload);
          }
          clearPendingStudentProfile();
        } catch {
          // Will retry on next verified session sync
        }
      }

      // Complete seamless enrollment migration for legacy phone-only accounts
      try {
        const claimSnap = await getDoc(doc(db, 'phoneMigrationClaims', current.uid));
        if (claimSnap.exists()) {
          const claimData = claimSnap.data() as {
            phoneEmail?: unknown;
            targetEmail?: unknown;
          };
          if (
            claimData.targetEmail === currentEmail &&
            typeof claimData.phoneEmail === 'string' &&
            isStudentPhoneEmail(claimData.phoneEmail)
          ) {
            const sourcePhoneEmail = claimData.phoneEmail.toLowerCase();
            setMigratedLegacyPhoneEmail(sourcePhoneEmail);

            const targetEnrollRef = doc(db, 'enrollments', currentEmail);
            const targetEnrollSnap = await getDoc(targetEnrollRef);
            if (!targetEnrollSnap.exists()) {
              const oldEnrollSnap = await getDoc(doc(db, 'enrollments', sourcePhoneEmail));
              if (oldEnrollSnap.exists()) {
                const oldData = oldEnrollSnap.data() as Enrollment;
                if (oldData.status === 'active') {
                  const migratedDoc: Record<string, unknown> = {
                    email: currentEmail,
                    studentName: oldData.studentName,
                    batch: oldData.batch,
                    status: 'active',
                    addedByUid: oldData.addedByUid,
                    createdAt: serverTimestamp(),
                    updatedAt: serverTimestamp(),
                  };
                  if (oldData.rollNumber !== undefined) migratedDoc.rollNumber = oldData.rollNumber;
                  if (oldData.college !== undefined) migratedDoc.college = oldData.college;
                  if (oldData.phone !== undefined) migratedDoc.phone = oldData.phone;
                  if (oldData.guardianPhone !== undefined) {
                    migratedDoc.guardianPhone = oldData.guardianPhone;
                  }
                  if (oldData.sectionTime !== undefined) migratedDoc.sectionTime = oldData.sectionTime;
                  if (oldData.sscGpa !== undefined) migratedDoc.sscGpa = oldData.sscGpa;
                  if (oldData.address !== undefined) migratedDoc.address = oldData.address;
                  if (oldData.photoUrl !== undefined) migratedDoc.photoUrl = oldData.photoUrl;
                  await setDoc(targetEnrollRef, migratedDoc);
                  try {
                    await deleteDoc(doc(db, 'enrollments', sourcePhoneEmail));
                  } catch {}
                }
              }
            }

            const reqRef = doc(db, 'enrollmentRequests', current.uid);
            const reqSnap = await getDoc(reqRef);
            if (reqSnap.exists()) {
              const reqData = reqSnap.data() as EnrollmentRequest;
              if (reqData.email === sourcePhoneEmail) {
                await updateDoc(reqRef, {
                  email: currentEmail,
                  updatedAt: serverTimestamp(),
                });
              }
            }
          }
        }
      } catch {
        // Non-fatal: will retry on next verified session sync
      }

      if (currentEmail === ADMIN_BOOTSTRAP_EMAIL) {
        setStudentIsAdminAccount(true);
        try {
          const adminSnap = await getDoc(doc(db, 'admins', current.uid));
          if (adminSnap.exists()) {
            setStudentAdminName((adminSnap.data() as AdminUser).displayName ?? null);
          }
        } catch {
          // Non-fatal
        }
      } else {
        try {
          const adminSnap = await getDoc(doc(db, 'admins', current.uid));
          if (adminSnap.exists()) {
            setStudentIsAdminAccount(true);
            setStudentAdminName((adminSnap.data() as AdminUser).displayName ?? null);
          } else {
            setStudentIsAdminAccount(false);
            setStudentAdminName(null);
          }
        } catch {
          setStudentIsAdminAccount(false);
          setStudentAdminName(null);
        }
      }
    } else if (currentEmail === ADMIN_BOOTSTRAP_EMAIL) {
      setStudentIsAdminAccount(true);
    }

    return claimVerified;
  };

  const syncAdminSession = async (targetUser: User | null) => {
    setIsAdminDoc(false);
    setAdminRecord(null);
    setMyAdminRequest(null);
    setAdminTokenVerified(false);

    if (!targetUser) {
      setAdminUser(null);
      return false;
    }

    if (!targetUser.emailVerified) {
      try {
        await targetUser.reload();
      } catch {
        // Ignore transient network errors
      }
    }

    const current = adminAuth.currentUser ?? targetUser;
    let claimVerified = false;
    try {
      let tokenResult = await current.getIdTokenResult();
      if (current.emailVerified && tokenResult.claims.email_verified !== true) {
        await current.getIdToken(true);
        tokenResult = await current.getIdTokenResult();
      }
      claimVerified = tokenResult.claims.email_verified === true;
    } catch {
      claimVerified = Boolean(current.emailVerified);
    }

    setAdminTokenVerified(claimVerified);
    setAdminUser(current);

    const currentEmail = current.email?.trim().toLowerCase() ?? '';
    const pendingProfile = readPendingAdminProfile(current.uid);
    if (
      pendingProfile &&
      currentEmail &&
      currentEmail !== ADMIN_BOOTSTRAP_EMAIL &&
      !isStudentPhoneEmail(currentEmail)
    ) {
      try {
        const reqRef = doc(adminDb, 'adminRequests', current.uid);
        const reqSnap = await getDoc(reqRef);
        if (!reqSnap.exists()) {
          await setDoc(reqRef, {
            uid: current.uid,
            email: currentEmail,
            displayName: pendingProfile.displayName.trim().slice(0, 100),
            phone: pendingProfile.phone,
            status: 'pending',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        clearPendingAdminProfile();
      } catch {
        // Retry on next session sync
      }
    }

    if (claimVerified) {
      try {
        const adminSnap = await getDoc(doc(adminDb, 'admins', current.uid));
        if (adminSnap.exists()) {
          setIsAdminDoc(true);
          setAdminRecord(adminSnap.data() as AdminUser);
        } else if (currentEmail === ADMIN_BOOTSTRAP_EMAIL) {
          const bootName =
            pendingProfile?.displayName?.trim() ||
            current.displayName?.trim() ||
            'Azmayen Wadif';
          const bootPayload: Record<string, unknown> = {
            uid: current.uid,
            email: currentEmail,
            displayName: bootName.slice(0, 100),
            approvedByUid: current.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          if (pendingProfile?.phone) {
            bootPayload.phone = pendingProfile.phone;
          }
          try {
            await setDoc(doc(adminDb, 'admins', current.uid), bootPayload);
            clearPendingAdminProfile();
            const createdSnap = await getDoc(doc(adminDb, 'admins', current.uid));
            if (createdSnap.exists()) {
              setAdminRecord(createdSnap.data() as AdminUser);
            }
          } catch {
            // Non-fatal bootstrap doc sync
          }
        }
      } catch {
        setIsAdminDoc(false);
        setAdminRecord(null);
      }
    }

    return claimVerified;
  };

  // 1A. Student Auth Listener
  useEffect(() => {
    let mounted = true;
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      if (!mounted) return;
      setAuthReady(false);
      await syncStudentSession(nextUser);
      if (mounted) {
        setAuthReady(true);
      }
    });
    return () => {
      mounted = false;
      unsub();
    };
  }, []);

  // 1A-2. Enforce 12-hour automatic logout for Student Panel (Admin Panel unaffected)
  useEffect(() => {
    if (!authReady || !user) return;

    const enforceExpiry = () => {
      const startedAt = getStudentSessionStartMs(user);
      const elapsed = Date.now() - startedAt;
      if (elapsed >= STUDENT_SESSION_MAX_AGE_MS) {
        clearStudentLoginTimestamp();
        setAuthError(
          '১২ ঘণ্টা পূর্ণ হওয়ায় নিরাপত্তার জন্য আপনার স্টুডেন্ট সেশন লগআউট করা হয়েছে। অনুগ্রহ করে আবার লগইন করুন।',
        );
        void signOut(auth);
        return true;
      }
      return false;
    };

    if (enforceExpiry()) return;

    const startedAt = getStudentSessionStartMs(user);
    const remainingMs = Math.max(0, STUDENT_SESSION_MAX_AGE_MS - (Date.now() - startedAt));
    const timeoutId = window.setTimeout(() => {
      enforceExpiry();
    }, remainingMs);

    const intervalId = window.setInterval(() => {
      enforceExpiry();
    }, 60 * 1000);

    const handleResumeCheck = () => {
      if (document.visibilityState === 'visible') {
        enforceExpiry();
      }
    };

    window.addEventListener('focus', handleResumeCheck);
    document.addEventListener('visibilitychange', handleResumeCheck);

    return () => {
      window.clearTimeout(timeoutId);
      window.clearInterval(intervalId);
      window.removeEventListener('focus', handleResumeCheck);
      document.removeEventListener('visibilitychange', handleResumeCheck);
    };
  }, [authReady, user]);

  // 1B. Admin Auth Listener (isolated)
  useEffect(() => {
    let mounted = true;
    const unsub = onAuthStateChanged(adminAuth, async (nextUser) => {
      if (!mounted) return;
      setAdminAuthReady(false);
      await syncAdminSession(nextUser);
      if (mounted) {
        setAdminAuthReady(true);
      }
    });
    return () => {
      mounted = false;
      unsub();
    };
  }, []);

  // 2. Personal Enrollment, Request, Progress & Private Results Listeners (Student track)
  useEffect(() => {
    if (!authReady) return;
    if (!user || !normalizedEmail) {
      setMyEnrollment(null);
      setMyRequest(null);
      setMyResults([]);
      setCompletedClassIds(new Set());
      setEnrollmentChecked(true);
      return;
    }

    const enrollmentPath = `enrollments/${normalizedEmail}`;
    const unsubEnrollment = onSnapshot(
      doc(db, 'enrollments', normalizedEmail),
      (snap) => {
        setMyEnrollment(snap.exists() ? (snap.data() as Enrollment) : null);
        setEnrollmentChecked(true);
      },
      (error) => {
        setEnrollmentChecked(true);
        handleFirestoreError(error, OperationType.GET, enrollmentPath, auth.currentUser);
      },
    );

    const reqPath = `enrollmentRequests/${user.uid}`;
    const unsubRequest = onSnapshot(
      doc(db, 'enrollmentRequests', user.uid),
      (snap) => {
        setMyRequest(snap.exists() ? (snap.data() as EnrollmentRequest) : null);
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, reqPath, auth.currentUser);
      },
    );

    const progressPath = `studentProgress/${user.uid}/lectures`;
    const unsubProgress = onSnapshot(
      collection(db, 'studentProgress', user.uid, 'lectures'),
      (snap) => {
        const nextSet = new Set<string>();
        snap.docs.forEach((d) => {
          const data = d.data() as LectureProgress;
          if (data.completed) nextSet.add(data.classId);
        });
        setCompletedClassIds(nextSet);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, progressPath, auth.currentUser);
      },
    );

    const myResultsPath = `studentResults/${normalizedEmail}`;
    let primaryResults: StudentResult[] = [];
    let legacyResults: StudentResult[] = [];
    const syncMergedResults = () => {
      const mergedMap = new Map<string, StudentResult>();
      for (const item of legacyResults) mergedMap.set(item.id, item);
      for (const item of primaryResults) mergedMap.set(item.id, item);
      const items = Array.from(mergedMap.values()).sort((a, b) => {
        if (a.examDate !== b.examDate) {
          return b.examDate.localeCompare(a.examDate);
        }
        const tA = a.createdAt?.toMillis?.() ?? 0;
        const tB = b.createdAt?.toMillis?.() ?? 0;
        return tB - tA;
      });
      setMyResults(items);
    };

    const unsubMyResults = onSnapshot(
      query(collection(db, 'studentResults'), where('studentEmail', '==', normalizedEmail)),
      (snap) => {
        primaryResults = snap.docs.map((d) => d.data() as StudentResult);
        syncMergedResults();
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, myResultsPath, auth.currentUser);
      },
    );

    const unsubLegacyResults =
      migratedLegacyPhoneEmail && migratedLegacyPhoneEmail !== normalizedEmail
        ? onSnapshot(
            query(
              collection(db, 'studentResults'),
              where('studentEmail', '==', migratedLegacyPhoneEmail),
            ),
            (snap) => {
              legacyResults = snap.docs.map((d) => d.data() as StudentResult);
              syncMergedResults();
            },
            (error) => {
              handleFirestoreError(
                error,
                OperationType.LIST,
                `studentResults/${migratedLegacyPhoneEmail}`,
                auth.currentUser,
              );
            },
          )
        : () => {};

    return () => {
      unsubEnrollment();
      unsubRequest();
      unsubProgress();
      unsubMyResults();
      unsubLegacyResults();
    };
  }, [authReady, user, isVerifiedAccount, normalizedEmail, migratedLegacyPhoneEmail]);

  // 3. Classes & Notices Listeners (Student + Public Landing)
  useEffect(() => {
    if (!authReady || !enrollmentChecked) return;

    const classesQuery = isPaidStudent
      ? query(collection(db, 'classes'))
      : query(collection(db, 'classes'), where('isFreePreview', '==', true));

    const noticesQuery = isPaidStudent
      ? query(collection(db, 'notices'), orderBy('createdAt', 'desc'))
      : query(collection(db, 'notices'), where('audience', '==', 'public'));

    setLoadingData(true);

    const unsubClasses = onSnapshot(
      classesQuery,
      (snap) => {
        const items = snap.docs
          .map((d) => d.data() as RecordedClass)
          .sort((a, b) =>
            a.chapterNumber !== b.chapterNumber
              ? a.chapterNumber - b.chapterNumber
              : a.lectureNumber - b.lectureNumber,
          );
        setClasses(items);
        setLoadingData(false);
      },
      (error) => {
        setLoadingData(false);
        handleFirestoreError(error, OperationType.LIST, 'classes', auth.currentUser);
      },
    );

    const unsubNotices = onSnapshot(
      noticesQuery,
      (snap) => {
        const items = snap.docs
          .map((d) => d.data() as Notice)
          .sort((a, b) => {
            if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
            const tA = a.createdAt?.toMillis?.() ?? 0;
            const tB = b.createdAt?.toMillis?.() ?? 0;
            return tB - tA;
          });
        setNotices(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'notices', auth.currentUser);
      },
    );

    return () => {
      unsubClasses();
      unsubNotices();
    };
  }, [authReady, enrollmentChecked, isPaidStudent]);

  // 3B. Personal Admin Status Listeners (live approval sync for registered admins)
  useEffect(() => {
    if (!adminAuthReady || !adminUser) {
      setMyAdminRequest(null);
      setAdminRecord(null);
      setIsAdminDoc(false);
      return;
    }

    const unsubMyReq = onSnapshot(
      doc(adminDb, 'adminRequests', adminUser.uid),
      (snap) => {
        setMyAdminRequest(snap.exists() ? (snap.data() as AdminRequest) : null);
      },
      () => {
        // Ignore transient permission errors before verification
      },
    );

    const unsubMyAdmin = onSnapshot(
      doc(adminDb, 'admins', adminUser.uid),
      (snap) => {
        if (snap.exists()) {
          setAdminRecord(snap.data() as AdminUser);
          if (adminHasVerifiedEmail) {
            setIsAdminDoc(true);
          }
        } else {
          setAdminRecord(null);
          setIsAdminDoc(false);
        }
      },
      () => {
        // Ignore transient errors
      },
    );

    return () => {
      unsubMyReq();
      unsubMyAdmin();
    };
  }, [adminAuthReady, adminUser, adminHasVerifiedEmail]);

  // 4. Admin Studio Listeners (on isolated adminDb)
  useEffect(() => {
    if (!adminAuthReady || !isAdmin) {
      setAllEnrollments([]);
      setAllRequests([]);
      setAllResults([]);
      setAdminClasses([]);
      setAdminNotices([]);
      setAllAdmins([]);
      setAllAdminRequests([]);
      return;
    }

    const unsubEnrollments = onSnapshot(
      query(collection(adminDb, 'enrollments'), orderBy('createdAt', 'desc')),
      (snap) => {
        setAllEnrollments(snap.docs.map((d) => d.data() as Enrollment));
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'enrollments', adminAuth.currentUser);
      },
    );

    const unsubRequests = onSnapshot(
      query(collection(adminDb, 'enrollmentRequests'), orderBy('createdAt', 'desc')),
      (snap) => {
        setAllRequests(
          snap.docs.map((d) => ({
            ...(d.data() as EnrollmentRequest),
            uid: d.id,
          })),
        );
      },
      (error) => {
        handleFirestoreError(
          error,
          OperationType.LIST,
          'enrollmentRequests',
          adminAuth.currentUser,
        );
      },
    );

    const unsubResults = onSnapshot(
      query(collection(adminDb, 'studentResults'), orderBy('createdAt', 'desc')),
      (snap) => {
        setAllResults(snap.docs.map((d) => d.data() as StudentResult));
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'studentResults', adminAuth.currentUser);
      },
    );

    const unsubAdminClasses = onSnapshot(
      query(collection(adminDb, 'classes')),
      (snap) => {
        const items = snap.docs
          .map((d) => d.data() as RecordedClass)
          .sort((a, b) =>
            a.chapterNumber !== b.chapterNumber
              ? a.chapterNumber - b.chapterNumber
              : a.lectureNumber - b.lectureNumber,
          );
        setAdminClasses(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'classes', adminAuth.currentUser);
      },
    );

    const unsubAdminNotices = onSnapshot(
      query(collection(adminDb, 'notices'), orderBy('createdAt', 'desc')),
      (snap) => {
        const items = snap.docs
          .map((d) => d.data() as Notice)
          .sort((a, b) => {
            if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
            const tA = a.createdAt?.toMillis?.() ?? 0;
            const tB = b.createdAt?.toMillis?.() ?? 0;
            return tB - tA;
          });
        setAdminNotices(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'notices', adminAuth.currentUser);
      },
    );

    const unsubAllAdmins = onSnapshot(
      query(collection(adminDb, 'admins'), orderBy('createdAt', 'asc')),
      (snap) => {
        setAllAdmins(snap.docs.map((d) => d.data() as AdminUser));
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'admins', adminAuth.currentUser);
      },
    );

    const unsubAllAdminRequests = isBootstrapAdmin
      ? onSnapshot(
          query(collection(adminDb, 'adminRequests'), orderBy('createdAt', 'desc')),
          (snap) => {
            setAllAdminRequests(
              snap.docs.map((d) => ({
                ...(d.data() as AdminRequest),
                uid: d.id,
              })),
            );
          },
          (error) => {
            handleFirestoreError(
              error,
              OperationType.LIST,
              'adminRequests',
              adminAuth.currentUser,
            );
          },
        )
      : () => {};

    return () => {
      unsubEnrollments();
      unsubRequests();
      unsubResults();
      unsubAdminClasses();
      unsubAdminNotices();
      unsubAllAdmins();
      unsubAllAdminRequests();
    };
  }, [adminAuthReady, isAdmin, isBootstrapAdmin]);

  const clearAuthFeedback = useCallback(() => {
    setAuthError(null);
    setForcedReauthNotice(false);
    setLegacyVerifiedSuccessEmail(null);
    setNeedsEmailProviderEnable(false);
  }, []);

  const clearAdminAuthFeedback = useCallback(() => {
    setAdminAuthError(null);
    setAdminNeedsEmailProviderEnable(false);
    setAdminExistingEmailConflict(null);
  }, []);

  const signInWithGoogle = async () => {
    clearAuthFeedback();
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      writeStudentLoginTimestamp(cred.user.uid, Date.now());
    } catch (error) {
      const formatted = formatAuthError(error);
      setAuthError(formatted.message);
      setNeedsEmailProviderEnable(formatted.needsProviderEnable);
    }
  };

  const signInAdminWithGoogle = async () => {
    clearAdminAuthFeedback();
    try {
      await signInWithPopup(adminAuth, googleProvider);
    } catch (error) {
      const formatted = formatAuthError(error);
      setAdminAuthError(formatted.message);
      setAdminNeedsEmailProviderEnable(formatted.needsProviderEnable);
    }
  };

  const registerStudentAccount = async (input: {
    studentName: string;
    phone: string;
    email: string;
    password: string;
    college?: string;
  }) => {
    clearAuthFeedback();
    const cleanName = input.studentName?.trim() ?? '';
    if (cleanName.length < 2) {
      setAuthError('তোমার পুরো নাম কমপক্ষে ২ অক্ষরের হতে হবে।');
      throw new Error('Invalid name');
    }
    const normalizedPhone = normalizeBdPhone(input.phone);
    if (!normalizedPhone) {
      setAuthError('সঠিক ১১ ডিজিটের মোবাইল নাম্বার দিন (যেমন: 01712345678)।');
      throw new Error('Invalid mobile number');
    }
    const cleanEmail = input.email.trim().toLowerCase();
    if (
      !/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(cleanEmail) ||
      isStudentPhoneEmail(cleanEmail)
    ) {
      setAuthError('সঠিক ও সচল Gmail ঠিকানা দিন (পাসওয়ার্ড রিসেটের জন্য এটি প্রয়োজন)।');
      throw new Error('Invalid Gmail');
    }
    if (input.password.length < 6) {
      setAuthError('পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।');
      throw new Error('Weak password');
    }

    try {
      const cred = await createUserWithEmailAndPassword(auth, cleanEmail, input.password);
      writeStudentLoginTimestamp(cred.user.uid, Date.now());
      writePendingStudentProfile({
        uid: cred.user.uid,
        email: cleanEmail,
        studentName: cleanName.slice(0, 100),
        phone: normalizedPhone,
        college: input.college?.trim().slice(0, 120),
      });
      try {
        await upsertPhoneLoginAlias(cred.user.uid, normalizedPhone, cleanEmail, input.password);
      } catch {
        // Best-effort encrypted alias write; refreshed on login
      }
      await updateProfile(cred.user, {
        displayName: cleanName.slice(0, 100),
      });
      await sendEmailVerification(cred.user);
    } catch (error) {
      const formatted = formatAuthError(error);
      setAuthError(formatted.message);
      setNeedsEmailProviderEnable(formatted.needsProviderEnable);
      throw error;
    }
  };

  const loginStudentWithIdentifier = async (identifier: string, password: string) => {
    clearAuthFeedback();
    const trimmed = identifier.trim();
    let targetEmail = '';
    let loginPhone: string | null = null;

    let hasPhoneAlias = false;
    if (trimmed.includes('@')) {
      const lowered = trimmed.toLowerCase();
      if (!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(lowered)) {
        setAuthError('সঠিক Gmail ঠিকানা অথবা ১১ ডিজিটের মোবাইল নাম্বার দিন।');
        throw new Error('Invalid identifier');
      }
      targetEmail = lowered;
    } else {
      const normalizedPhone = normalizeBdPhone(trimmed);
      if (!normalizedPhone) {
        setAuthError('সঠিক Gmail অথবা ১১ ডিজিটের মোবাইল নাম্বার দিন (যেমন: 01712345678)।');
        throw new Error('Invalid mobile number');
      }
      loginPhone = normalizedPhone;
      try {
        const aliasId = await derivePhoneAliasId(normalizedPhone);
        const aliasSnap = await getDoc(doc(db, 'phoneLoginAliases', aliasId));
        if (aliasSnap.exists()) {
          hasPhoneAlias = true;
          const aliasData = aliasSnap.data() as { ciphertext?: unknown; iv?: unknown };
          if (typeof aliasData.ciphertext === 'string' && typeof aliasData.iv === 'string') {
            const decrypted = await decryptEmailFromPhoneAlias(
              normalizedPhone,
              password,
              aliasData.ciphertext,
              aliasData.iv,
            );
            if (!decrypted) {
              setAuthError(
                'পাসওয়ার্ড সঠিক নয়। সম্প্রতি Gmail দিয়ে পাসওয়ার্ড রিসেট করে থাকলে প্রথমে তোমার আসল Gmail ও নতুন পাসওয়ার্ড দিয়ে লগইন করো — এরপর মোবাইল নাম্বার দিয়েও লগইন করা যাবে।',
              );
              throw new Error('Phone alias decryption failed');
            }
            targetEmail = decrypted;
          }
        }
      } catch (err) {
        if (err instanceof Error && err.message === 'Phone alias decryption failed') {
          throw err;
        }
        // Fallback to legacy phone email if alias lookup isn't available
      }
      if (!targetEmail) {
        targetEmail = phoneToAuthEmail(normalizedPhone);
      }
    }

    try {
      const cred = await signInWithEmailAndPassword(auth, targetEmail, password);
      writeStudentLoginTimestamp(cred.user.uid, Date.now());
      if (!isStudentPhoneEmail(targetEmail)) {
        // Keep encrypted mobile login alias synchronized with the latest working password
        try {
          let knownPhone = loginPhone ?? readPendingStudentProfile(cred.user.uid)?.phone ?? '';
          if (!knownPhone && cred.user.emailVerified) {
            const [enrollSnap, reqSnap, admSnap, admReqSnap] = await Promise.all([
              getDoc(doc(db, 'enrollments', targetEmail)).catch(() => null),
              getDoc(doc(db, 'enrollmentRequests', cred.user.uid)).catch(() => null),
              getDoc(doc(db, 'admins', cred.user.uid)).catch(() => null),
              getDoc(doc(db, 'adminRequests', cred.user.uid)).catch(() => null),
            ]);
            if (enrollSnap?.exists()) {
              knownPhone = (enrollSnap.data() as Enrollment).phone ?? '';
            }
            if (!knownPhone && reqSnap?.exists()) {
              knownPhone = (reqSnap.data() as EnrollmentRequest).phone ?? '';
            }
            if (!knownPhone && admSnap?.exists()) {
              knownPhone = (admSnap.data() as AdminUser).phone ?? '';
            }
            if (!knownPhone && admReqSnap?.exists()) {
              knownPhone = (admReqSnap.data() as AdminRequest).phone ?? '';
            }
          }
          if (knownPhone) {
            await upsertPhoneLoginAlias(cred.user.uid, knownPhone, targetEmail, password);
          }
        } catch {
          // Non-fatal alias sync
        }
        if (!cred.user.emailVerified) {
          try {
            await sendEmailVerification(cred.user);
          } catch {
            // Ignore rate limit
          }
        }
      }
    } catch (error) {
      const errorCode =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code: unknown }).code)
          : '';
      const isFirstTimePreRegCandidate =
        Boolean(loginPhone) &&
        !hasPhoneAlias &&
        isStudentPhoneEmail(targetEmail) &&
        (errorCode === 'auth/user-not-found' ||
          errorCode === 'auth/invalid-credential' ||
          errorCode === 'auth/invalid-login-credentials');

      if (isFirstTimePreRegCandidate) {
        if (password.length < 6) {
          setAuthError('প্রথমবার লগইন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।');
          throw new Error('Weak password');
        }
        try {
          const createdCred = await createUserWithEmailAndPassword(auth, targetEmail, password);
          try {
            const enrollSnap = await getDoc(doc(db, 'enrollments', targetEmail));
            if (!enrollSnap.exists()) {
              try {
                await deleteUser(createdCred.user);
              } catch {
                await signOut(auth);
              }
              setAuthError(
                'এই মোবাইল নাম্বারটি এখনো প্রি-রেজিস্টার্ড নয়। প্রথমবার হলে "নতুন রেজিস্ট্রেশন" ট্যাব থেকে রেজিস্ট্রেশন করো।',
              );
              throw new Error('Phone not pre-registered');
            }
            const enrollData = enrollSnap.data() as Enrollment;
            if (enrollData.status === 'suspended') {
              try {
                await deleteUser(createdCred.user);
              } catch {
                await signOut(auth);
              }
              setAuthError(
                'তোমার ব্যাচ অ্যাক্সেস সাময়িকভাবে স্থগিত (Suspended) করা হয়েছে। স্যারের সাথে যোগাযোগ করো।',
              );
              throw new Error('Pre-registered account suspended');
            }

            writeStudentLoginTimestamp(createdCred.user.uid, Date.now());
            if (enrollData.studentName) {
              try {
                await updateProfile(createdCred.user, {
                  displayName: enrollData.studentName.trim().slice(0, 100),
                });
              } catch {
                // Non-fatal display name update
              }
            }
            return;
          } catch (verifyErr) {
            const verifyMsg = verifyErr instanceof Error ? verifyErr.message : '';
            if (
              verifyMsg === 'Phone not pre-registered' ||
              verifyMsg === 'Pre-registered account suspended'
            ) {
              throw verifyErr;
            }
            try {
              await deleteUser(createdCred.user);
            } catch {
              await signOut(auth);
            }
            throw verifyErr;
          }
        } catch (createErr) {
          const createCode =
            typeof createErr === 'object' && createErr !== null && 'code' in createErr
              ? String((createErr as { code: unknown }).code)
              : '';
          if (createCode === 'auth/email-already-in-use') {
            setAuthError('মোবাইল নাম্বার অথবা পাসওয়ার্ড সঠিক নয়।');
            throw createErr;
          }
          const createMsg = createErr instanceof Error ? createErr.message : '';
          if (
            createMsg === 'Phone not pre-registered' ||
            createMsg === 'Pre-registered account suspended'
          ) {
            throw createErr;
          }
          const formatted = formatAuthError(createErr);
          setAuthError(formatted.message);
          setNeedsEmailProviderEnable(formatted.needsProviderEnable);
          throw createErr;
        }
      }

      const formatted = formatAuthError(error);
      setAuthError(formatted.message);
      setNeedsEmailProviderEnable(formatted.needsProviderEnable);
      throw error;
    }
  };

  const linkLegacyStudentGmail = async (newGmail: string, currentPassword: string) => {
    clearAuthFeedback();
    const current = auth.currentUser;
    const currentEmail = current?.email?.trim().toLowerCase() ?? '';
    if (!current || !isStudentPhoneEmail(currentEmail)) {
      setAuthError('শুধুমাত্র পুরোনো মোবাইল-ভিত্তিক একাউন্টে নতুন Gmail যুক্ত করা যাবে।');
      throw new Error('Not a legacy phone account');
    }
    const cleanGmail = newGmail.trim().toLowerCase();
    if (
      !/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(cleanGmail) ||
      isStudentPhoneEmail(cleanGmail)
    ) {
      setAuthError('পাসওয়ার্ড রিসেটের জন্য আপনার সঠিক আসল Gmail ঠিকানা দিন।');
      throw new Error('Invalid Gmail');
    }
    if (!currentPassword) {
      setAuthError('নিশ্চিত করতে আপনার বর্তমান পাসওয়ার্ড দিন।');
      throw new Error('Password required');
    }

    try {
      const credential = EmailAuthProvider.credential(currentEmail, currentPassword);
      await reauthenticateWithCredential(current, credential);

      const claimRef = doc(db, 'phoneMigrationClaims', current.uid);
      const claimSnap = await getDoc(claimRef);
      if (claimSnap.exists()) {
        await updateDoc(claimRef, {
          targetEmail: cleanGmail,
        });
      } else {
        await setDoc(claimRef, {
          uid: current.uid,
          phoneEmail: currentEmail,
          targetEmail: cleanGmail,
          createdAt: serverTimestamp(),
        });
      }

      const phoneNum = extractPhoneFromAuthEmail(currentEmail);
      await upsertPhoneLoginAlias(current.uid, phoneNum, cleanGmail, currentPassword);
      await verifyBeforeUpdateEmail(current, cleanGmail);
      setLegacyMigrationClaimEmail(cleanGmail);
    } catch (error) {
      const formatted = formatAuthError(error);
      setAuthError(formatted.message);
      setNeedsEmailProviderEnable(formatted.needsProviderEnable);
      throw error;
    }
  };

  const sendStudentPasswordReset = async (email: string) => {
    clearAuthFeedback();
    const cleanEmail = email.trim().toLowerCase();
    if (
      !/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(cleanEmail) ||
      isStudentPhoneEmail(cleanEmail)
    ) {
      setAuthError('পাসওয়ার্ড রিসেটের জন্য আপনার আসল Gmail ঠিকানা লিখুন।');
      throw new Error('Invalid reset email');
    }
    try {
      await sendPasswordResetEmail(auth, cleanEmail);
    } catch (error) {
      const formatted = formatAuthError(error);
      setAuthError(formatted.message);
      setNeedsEmailProviderEnable(formatted.needsProviderEnable);
      throw error;
    }
  };

  const verifyStudentPasswordResetCode = useCallback(async (oobCode: string): Promise<string> => {
    return verifyPasswordResetCode(auth, oobCode);
  }, []);

  const confirmStudentPasswordReset = async (oobCode: string, newPassword: string) => {
    clearAuthFeedback();
    if (newPassword.length < 6) {
      setAuthError('নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।');
      throw new Error('Weak password');
    }
    try {
      await confirmPasswordReset(auth, oobCode, newPassword);
    } catch (error) {
      const formatted = formatAuthError(error);
      setAuthError(formatted.message);
      throw error;
    }
  };

  const resendStudentVerification = async () => {
    if (!auth.currentUser) return;
    clearAuthFeedback();
    try {
      await sendEmailVerification(auth.currentUser);
    } catch (error) {
      const formatted = formatAuthError(error);
      setAuthError(formatted.message);
      throw error;
    }
  };

  const refreshStudentVerifiedSession = async (): Promise<boolean> => {
    const current = auth.currentUser;
    if (!current) return false;
    const pendingClaimTarget = legacyMigrationClaimEmail;
    const wasPhoneAccount = isStudentPhoneEmail(current.email);
    setAuthReady(false);
    try {
      await current.reload();
      await current.getIdToken(true);
      return await syncStudentSession(auth.currentUser ?? current);
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      if (
        wasPhoneAccount &&
        pendingClaimTarget &&
        (code === 'auth/user-token-expired' ||
          code === 'auth/invalid-user-token' ||
          code === 'auth/user-mismatch')
      ) {
        setLegacyVerifiedSuccessEmail(pendingClaimTarget);
        clearStudentLoginTimestamp();
        try {
          await signOut(auth);
        } catch {
          // Ignore signOut failure
        }
        return false;
      }
      throw err;
    } finally {
      setAuthReady(true);
    }
  };

  const loginAdminWithIdentifier = async (identifier: string, password: string) => {
    clearAdminAuthFeedback();
    const trimmed = identifier.trim();
    let targetEmail = '';
    let loginPhone: string | null = null;

    if (trimmed.includes('@')) {
      const lowered = trimmed.toLowerCase();
      if (!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(lowered) || isStudentPhoneEmail(lowered)) {
        setAdminAuthError('সঠিক Admin Gmail অথবা ১১ ডিজিটের মোবাইল নাম্বার দিন।');
        throw new Error('Invalid admin identifier');
      }
      targetEmail = lowered;
    } else {
      const normalizedPhone = normalizeBdPhone(trimmed);
      if (!normalizedPhone) {
        setAdminAuthError('সঠিক Admin Gmail অথবা ১১ ডিজিটের মোবাইল নাম্বার দিন (যেমন: 01712345678)।');
        throw new Error('Invalid admin phone');
      }
      loginPhone = normalizedPhone;
      try {
        const aliasId = await derivePhoneAliasId(normalizedPhone);
        const aliasSnap = await getDoc(doc(adminDb, 'phoneLoginAliases', aliasId));
        if (!aliasSnap.exists()) {
          setAdminAuthError(
            'এই মোবাইল নাম্বারের কোনো অ্যাডমিন একাউন্ট পাওয়া যায়নি। নতুন অ্যাডমিন হলে "অ্যাডমিন রেজিস্ট্রেশন" ট্যাব থেকে রেজিস্ট্রেশন করুন অথবা Gmail দিয়ে লগইন করুন।',
          );
          throw new Error('Admin phone alias not found');
        }
        const aliasData = aliasSnap.data() as { ciphertext?: unknown; iv?: unknown };
        if (typeof aliasData.ciphertext === 'string' && typeof aliasData.iv === 'string') {
          const decrypted = await decryptEmailFromPhoneAlias(
            normalizedPhone,
            password,
            aliasData.ciphertext,
            aliasData.iv,
          );
          if (!decrypted) {
            setAdminAuthError(
              'পাসওয়ার্ড সঠিক নয়। সম্প্রতি Gmail দিয়ে নতুন পাসওয়ার্ড সেট করলে প্রথমে Gmail + পাসওয়ার্ড দিয়ে লগইন করুন।',
            );
            throw new Error('Admin phone alias decryption failed');
          }
          targetEmail = decrypted;
        }
      } catch (err) {
        if (
          err instanceof Error &&
          (err.message === 'Admin phone alias not found' ||
            err.message === 'Admin phone alias decryption failed')
        ) {
          throw err;
        }
        setAdminAuthError('মোবাইল নাম্বার যাচাই করা যায়নি। Gmail দিয়ে লগইন করুন।');
        throw err;
      }
    }

    try {
      const cred = await signInWithEmailAndPassword(adminAuth, targetEmail, password);
      try {
        let knownPhone = loginPhone ?? '';
        if (!knownPhone) {
          const [reqSnap, admSnap] = await Promise.all([
            getDoc(doc(adminDb, 'adminRequests', cred.user.uid)),
            getDoc(doc(adminDb, 'admins', cred.user.uid)),
          ]);
          if (admSnap.exists()) {
            knownPhone = (admSnap.data() as AdminUser).phone ?? '';
          }
          if (!knownPhone && reqSnap.exists()) {
            knownPhone = (reqSnap.data() as AdminRequest).phone ?? '';
          }
        }
        if (knownPhone) {
          await upsertPhoneLoginAlias(cred.user.uid, knownPhone, targetEmail, password, adminDb);
        }
      } catch {
        // Non-fatal alias sync
      }
      if (!cred.user.emailVerified) {
        try {
          await sendEmailVerification(cred.user);
        } catch {
          // Ignore rate limits
        }
      }
    } catch (error) {
      const formatted = formatAuthError(error);
      setAdminAuthError(formatted.message);
      setAdminNeedsEmailProviderEnable(formatted.needsProviderEnable);
      throw error;
    }
  };

  const registerAdminAccount = async (input: {
    displayName: string;
    phone: string;
    email: string;
    password: string;
  }) => {
    clearAdminAuthFeedback();
    const cleanName = input.displayName?.trim() ?? '';
    if (cleanName.length < 2) {
      setAdminAuthError('আপনার পুরো নাম কমপক্ষে ২ অক্ষরের হতে হবে।');
      throw new Error('Invalid admin name');
    }
    const normalizedPhone = normalizeBdPhone(input.phone);
    if (!normalizedPhone) {
      setAdminAuthError('সঠিক ১১ ডিজিটের মোবাইল নাম্বার দিন (যেমন: 01712345678)।');
      throw new Error('Invalid admin phone');
    }
    const cleanEmail = input.email.trim().toLowerCase();
    if (
      !/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(cleanEmail) ||
      isStudentPhoneEmail(cleanEmail)
    ) {
      setAdminAuthError('সঠিক ও সচল Gmail ঠিকানা দিন।');
      throw new Error('Invalid admin Gmail');
    }
    if (input.password.length < 6) {
      setAdminAuthError('পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।');
      throw new Error('Weak password');
    }

    try {
      const cred = await createUserWithEmailAndPassword(adminAuth, cleanEmail, input.password);
      writePendingAdminProfile({
        uid: cred.user.uid,
        email: cleanEmail,
        displayName: cleanName.slice(0, 100),
        phone: normalizedPhone,
      });
      await updateProfile(cred.user, {
        displayName: cleanName.slice(0, 100),
      });
      try {
        await upsertPhoneLoginAlias(
          cred.user.uid,
          normalizedPhone,
          cleanEmail,
          input.password,
          adminDb,
        );
      } catch {
        // Best-effort encrypted alias write
      }
      if (cleanEmail !== ADMIN_BOOTSTRAP_EMAIL) {
        try {
          await setDoc(doc(adminDb, 'adminRequests', cred.user.uid), {
            uid: cred.user.uid,
            email: cleanEmail,
            displayName: cleanName.slice(0, 100),
            phone: normalizedPhone,
            status: 'pending',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          clearPendingAdminProfile();
        } catch {
          // Will retry in syncAdminSession
        }
      }
      await sendEmailVerification(cred.user);
    } catch (error) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code?: unknown }).code)
          : '';
      if (code === 'auth/email-already-in-use') {
        setAdminExistingEmailConflict(cleanEmail);
        setAdminAuthError(
          'এই Gmail দিয়ে আগেই Firebase একাউন্ট তৈরি আছে (যেমন আগে Google দিয়ে লগইন করেছিলেন)। নিচের বাটন থেকে নতুন পাসওয়ার্ড সেট করার লিংক পাঠান অথবা Google দিয়ে লগইন করে ভেতরে থেকে পাসওয়ার্ড সেট করুন।',
        );
        throw error;
      }
      const formatted = formatAuthError(error);
      setAdminAuthError(formatted.message);
      setAdminNeedsEmailProviderEnable(formatted.needsProviderEnable);
      throw error;
    }
  };

  const submitAdminAccessRequest = async (input: { displayName: string; phone: string }) => {
    clearAdminAuthFeedback();
    const current = adminAuth.currentUser;
    const cleanEmail = current?.email?.trim().toLowerCase() ?? '';
    if (!current || !cleanEmail || isStudentPhoneEmail(cleanEmail)) {
      setAdminAuthError('প্রথমে আপনার আসল Gmail দিয়ে অ্যাডমিন প্যানেলে সাইন-ইন করুন।');
      throw new Error('Admin auth required');
    }
    const cleanName = input.displayName.trim().slice(0, 100);
    if (cleanName.length < 2) {
      setAdminAuthError('আপনার পুরো নাম কমপক্ষে ২ অক্ষরের হতে হবে।');
      throw new Error('Invalid name');
    }
    const normalizedPhone = normalizeBdPhone(input.phone);
    if (!normalizedPhone) {
      setAdminAuthError('সঠিক ১১ ডিজিটের মোবাইল নাম্বার দিন (যেমন: 01712345678)।');
      throw new Error('Invalid phone');
    }
    try {
      await updateProfile(current, { displayName: cleanName });
    } catch {
      // Non-fatal profile name update
    }
    const path = `adminRequests/${current.uid}`;
    try {
      const reqRef = doc(adminDb, 'adminRequests', current.uid);
      const snap = await getDoc(reqRef);
      if (snap.exists()) {
        await updateDoc(reqRef, {
          displayName: cleanName,
          phone: normalizedPhone,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(reqRef, {
          uid: current.uid,
          email: cleanEmail,
          displayName: cleanName,
          phone: normalizedPhone,
          status: 'pending',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path, adminAuth.currentUser);
    }
  };

  const sendAdminPasswordReset = async (email: string) => {
    clearAdminAuthFeedback();
    const cleanEmail = email.trim().toLowerCase();
    if (
      !/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(cleanEmail) ||
      isStudentPhoneEmail(cleanEmail)
    ) {
      setAdminAuthError('পাসওয়ার্ড সেট বা রিসেট করার জন্য আপনার আসল Admin Gmail লিখুন।');
      throw new Error('Invalid admin reset email');
    }
    try {
      await sendPasswordResetEmail(adminAuth, cleanEmail);
    } catch (error) {
      const formatted = formatAuthError(error);
      setAdminAuthError(formatted.message);
      setAdminNeedsEmailProviderEnable(formatted.needsProviderEnable);
      throw error;
    }
  };

  const linkAdminPassword = async (password: string, currentPassword?: string) => {
    clearAdminAuthFeedback();
    const current = adminAuth.currentUser ?? adminUser;
    if (!current || !current.email) {
      throw new Error('প্রথমে আপনার Admin একাউন্টে লগইন করুন।');
    }
    if (password.length < 6) {
      throw new Error('নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।');
    }
    const hasPassProvider = current.providerData?.some((p) => p.providerId === 'password');
    try {
      if (hasPassProvider) {
        if (currentPassword) {
          const cred = EmailAuthProvider.credential(current.email, currentPassword);
          await reauthenticateWithCredential(current, cred);
        }
        await updatePassword(current, password);
      } else {
        const credential = EmailAuthProvider.credential(current.email, password);
        await linkWithCredential(current, credential);
      }
      const phoneForAlias = adminRecord?.phone ?? myAdminRequest?.phone ?? '';
      if (phoneForAlias) {
        try {
          await upsertPhoneLoginAlias(
            current.uid,
            phoneForAlias,
            current.email,
            password,
            adminDb,
          );
        } catch {
          // Non-fatal alias update
        }
      }
    } catch (error) {
      const formatted = formatAuthError(error);
      setAdminAuthError(formatted.message);
      setAdminNeedsEmailProviderEnable(formatted.needsProviderEnable);
      throw error;
    }
  };

  const resolveAdminRequest = async (
    request: AdminRequest,
    decision: 'approved' | 'rejected',
  ) => {
    if (!adminUser || !isBootstrapAdmin) {
      throw new Error('কেবল প্রধান অ্যাডমিন (Azmayen Wadif) অন্য অ্যাডমিনদের অনুমোদন দিতে পারবেন।');
    }
    const adminRef = doc(adminDb, 'admins', request.uid);
    const existingAdminSnap = await getDoc(adminRef);
    const batch = writeBatch(adminDb);
    const now = serverTimestamp();

    batch.update(doc(adminDb, 'adminRequests', request.uid), {
      status: decision,
      reviewedByUid: adminUser.uid,
      updatedAt: now,
    });

    if (decision === 'approved') {
      if (existingAdminSnap.exists()) {
        batch.update(adminRef, {
          email: request.email.trim().toLowerCase(),
          displayName: request.displayName.trim().slice(0, 100),
          phone: request.phone.trim().slice(0, 24),
          approvedByUid: adminUser.uid,
          updatedAt: now,
        });
      } else {
        batch.set(adminRef, {
          uid: request.uid,
          email: request.email.trim().toLowerCase(),
          displayName: request.displayName.trim().slice(0, 100),
          phone: request.phone.trim().slice(0, 24),
          approvedByUid: adminUser.uid,
          createdAt: now,
          updatedAt: now,
        });
      }
    } else if (existingAdminSnap.exists()) {
      batch.delete(adminRef);
    }

    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.WRITE,
        `adminRequests/${request.uid}`,
        adminAuth.currentUser,
      );
    }
  };

  const removeAdminRequest = async (requestUid: string) => {
    if (!adminUser || !isBootstrapAdmin) {
      throw new Error('কেবল প্রধান অ্যাডমিন (Azmayen Wadif) আবেদন মুছে ফেলতে পারবেন।');
    }
    try {
      await deleteDoc(doc(adminDb, 'adminRequests', requestUid));
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.DELETE,
        `adminRequests/${requestUid}`,
        adminAuth.currentUser,
      );
    }
  };

  const revokeAdminAccess = async (targetAdmin: AdminUser) => {
    if (!adminUser || !isBootstrapAdmin) {
      throw new Error('কেবল প্রধান অ্যাডমিন (Azmayen Wadif) অ্যাডমিন অ্যাক্সেস বাতিল করতে পারবেন।');
    }
    if (targetAdmin.email.trim().toLowerCase() === ADMIN_BOOTSTRAP_EMAIL) {
      throw new Error('প্রধান অ্যাডমিনের অ্যাক্সেস বাতিল করা যাবে না।');
    }
    try {
      const batch = writeBatch(adminDb);
      batch.delete(doc(adminDb, 'admins', targetAdmin.uid));
      const reqSnap = await getDoc(doc(adminDb, 'adminRequests', targetAdmin.uid));
      if (reqSnap.exists()) {
        batch.update(doc(adminDb, 'adminRequests', targetAdmin.uid), {
          status: 'rejected',
          reviewedByUid: adminUser.uid,
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.DELETE,
        `admins/${targetAdmin.uid}`,
        adminAuth.currentUser,
      );
    }
  };

  const resendAdminVerification = async () => {
    if (!adminUser) return;
    await sendEmailVerification(adminUser);
  };

  const refreshVerifiedSession = async (): Promise<boolean> => {
    const current = adminAuth.currentUser;
    if (!current) return false;
    setAdminAuthReady(false);
    try {
      await current.reload();
      await current.getIdToken(true);
      return await syncAdminSession(adminAuth.currentUser ?? current);
    } finally {
      setAdminAuthReady(true);
    }
  };

  const logout = async () => {
    clearAuthFeedback();
    clearStudentLoginTimestamp();
    await signOut(auth);
  };

  const logoutAdmin = async () => {
    clearAdminAuthFeedback();
    await signOut(adminAuth);
  };

  const fetchClassStream = useCallback(async (classId: string): Promise<ClassStream | null> => {
    const path = `classStreams/${classId}`;
    try {
      const snap = await getDoc(doc(db, 'classStreams', classId));
      return snap.exists() ? (snap.data() as ClassStream) : null;
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path, auth.currentUser);
    }
  }, []);

  const fetchAdminClassStream = async (classId: string): Promise<ClassStream | null> => {
    const path = `classStreams/${classId}`;
    try {
      const snap = await getDoc(doc(adminDb, 'classStreams', classId));
      return snap.exists() ? (snap.data() as ClassStream) : null;
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path, adminAuth.currentUser);
    }
  };

  const toggleLectureCompleted = async (classId: string, completed: boolean) => {
    if (!user || !isVerifiedAccount) return;
    const path = `studentProgress/${user.uid}/lectures/${classId}`;
    try {
      const ref = doc(db, 'studentProgress', user.uid, 'lectures', classId);
      const snap = await getDoc(ref);
      if (snap.exists()) {
        await updateDoc(ref, {
          completed,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          uid: user.uid,
          classId,
          completed,
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path, auth.currentUser);
    }
  };

  const submitEnrollmentRequest = async (input: {
    studentName: string;
    college?: string;
    phone: string;
    paymentMethod?: PaymentMethod;
    transactionId?: string;
  }) => {
    if (!user || !normalizedEmail) throw new Error('Please sign in first.');
    const cleanName = input.studentName.trim().slice(0, 100);
    const normalizedPhone = normalizeBdPhone(input.phone) ?? input.phone.trim();
    const cleanPhone = normalizedPhone.slice(0, 24);
    if (cleanName.length < 2) {
      throw new Error('তোমার পুরো নাম কমপক্ষে ২ অক্ষরের হতে হবে।');
    }
    if (cleanPhone.length < 6) {
      throw new Error('সঠিক মোবাইল নাম্বার দাও (যেমন: 01712345678)।');
    }

    const path = `enrollmentRequests/${user.uid}`;
    try {
      const existingSnap = await getDoc(doc(db, 'enrollmentRequests', user.uid));
      const mutableFields: Record<string, unknown> = {
        studentName: cleanName,
        phone: cleanPhone,
        paymentMethod: input.paymentMethod ?? 'Registration',
        updatedAt: serverTimestamp(),
      };
      if (input.college?.trim()) {
        mutableFields.college = input.college.trim().slice(0, 120);
      }
      if (input.transactionId?.trim()) {
        mutableFields.transactionId = input.transactionId.trim().slice(0, 64);
      }
      if (existingSnap.exists()) {
        await updateDoc(doc(db, 'enrollmentRequests', user.uid), mutableFields);
      } else {
        await setDoc(doc(db, 'enrollmentRequests', user.uid), {
          uid: user.uid,
          email: normalizedEmail,
          ...mutableFields,
          status: 'pending',
          createdAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path, auth.currentUser);
    }
  };

  const publishRecordedClass = async (input: ClassInput) => {
    if (!adminUser || !isAdmin) throw new Error('Admin access required.');
    const classId = `${slugifyId(`ch${input.chapterNumber}-lec${input.lectureNumber}-${input.title}`).slice(0, 60)}-${Date.now().toString(36)}`;
    const batch = writeBatch(adminDb);
    const now = serverTimestamp();

    batch.set(doc(adminDb, 'classes', classId), {
      id: classId,
      title: input.title.trim().slice(0, 140),
      chapterNumber: input.chapterNumber,
      chapterName: input.chapterName.trim().slice(0, 100),
      lectureNumber: input.lectureNumber,
      duration: input.duration.trim().slice(0, 24),
      description: input.description.trim().slice(0, 600),
      isFreePreview: input.isFreePreview,
      authorUid: adminUser.uid,
      createdAt: now,
      updatedAt: now,
    });

    batch.set(doc(adminDb, 'classStreams', classId), {
      classId,
      videoUrl: input.videoUrl.trim().slice(0, 400),
      noteUrl: input.noteUrl.trim().slice(0, 400),
      isFreePreview: input.isFreePreview,
      authorUid: adminUser.uid,
      createdAt: now,
      updatedAt: now,
    });

    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `classes/${classId}`, adminAuth.currentUser);
    }
  };

  const updateRecordedClass = async (classId: string, input: ClassInput) => {
    if (!adminUser || !isAdmin) throw new Error('Admin access required.');
    const batch = writeBatch(adminDb);
    const now = serverTimestamp();

    batch.update(doc(adminDb, 'classes', classId), {
      title: input.title.trim().slice(0, 140),
      chapterNumber: input.chapterNumber,
      chapterName: input.chapterName.trim().slice(0, 100),
      lectureNumber: input.lectureNumber,
      duration: input.duration.trim().slice(0, 24),
      description: input.description.trim().slice(0, 600),
      isFreePreview: input.isFreePreview,
      updatedAt: now,
    });

    batch.update(doc(adminDb, 'classStreams', classId), {
      videoUrl: input.videoUrl.trim().slice(0, 400),
      noteUrl: input.noteUrl.trim().slice(0, 400),
      isFreePreview: input.isFreePreview,
      updatedAt: now,
    });

    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.UPDATE,
        `classes/${classId}`,
        adminAuth.currentUser,
      );
    }
  };

  const removeRecordedClass = async (classId: string) => {
    if (!isAdmin) throw new Error('Admin access required.');
    const batch = writeBatch(adminDb);
    batch.delete(doc(adminDb, 'classes', classId));
    batch.delete(doc(adminDb, 'classStreams', classId));
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.DELETE,
        `classes/${classId}`,
        adminAuth.currentUser,
      );
    }
  };

  const publishNotice = async (input: NoticeInput) => {
    if (!adminUser || !isAdmin) throw new Error('Admin access required.');
    const noticeId = `${slugifyId(input.title).slice(0, 50)}-${Date.now().toString(36)}`;
    const safeImageUrl = sanitizeNoticeImageUrl(input.imageUrl ?? '');
    const safeVideoUrl = sanitizeNoticeVideoUrl(input.videoUrl ?? '');
    try {
      await setDoc(doc(adminDb, 'notices', noticeId), {
        id: noticeId,
        title: input.title.trim().slice(0, 140),
        body: input.body.trim().slice(0, 1200),
        category: input.category,
        audience: input.audience,
        pinned: input.pinned,
        imageUrl: safeImageUrl,
        videoUrl: safeVideoUrl,
        authorUid: adminUser.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.CREATE,
        `notices/${noticeId}`,
        adminAuth.currentUser,
      );
    }
  };

  const updateNotice = async (noticeId: string, input: NoticeInput) => {
    if (!adminUser || !isAdmin) throw new Error('Admin access required.');
    const safeImageUrl = sanitizeNoticeImageUrl(input.imageUrl ?? '');
    const safeVideoUrl = sanitizeNoticeVideoUrl(input.videoUrl ?? '');
    try {
      await updateDoc(doc(adminDb, 'notices', noticeId), {
        title: input.title.trim().slice(0, 140),
        body: input.body.trim().slice(0, 1200),
        category: input.category,
        audience: input.audience,
        pinned: input.pinned,
        imageUrl: safeImageUrl,
        videoUrl: safeVideoUrl,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.UPDATE,
        `notices/${noticeId}`,
        adminAuth.currentUser,
      );
    }
  };

  const removeNotice = async (noticeId: string) => {
    if (!isAdmin) throw new Error('Admin access required.');
    try {
      await deleteDoc(doc(adminDb, 'notices', noticeId));
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.DELETE,
        `notices/${noticeId}`,
        adminAuth.currentUser,
      );
    }
  };

  const resolveIdentifierToEmailAndPhone = (
    identifier: string,
    explicitPhone?: string,
  ): { emailKey: string; phone: string } | null => {
    const trimmed = identifier.trim().toLowerCase();
    const asPhone = normalizeBdPhone(trimmed);
    if (asPhone) {
      return { emailKey: phoneToAuthEmail(asPhone), phone: asPhone };
    }
    if (/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(trimmed) && trimmed.length <= 128) {
      const phoneFromEmail = isStudentPhoneEmail(trimmed) ? trimmed.split('@')[0] : '';
      return { emailKey: trimmed, phone: explicitPhone?.trim() || phoneFromEmail };
    }
    return null;
  };

  const updateMyProfile = async (input: {
    studentName: string;
    college?: string;
    phone?: string;
    guardianPhone?: string;
    sscGpa?: string;
    address?: string;
    photoUrl?: string;
  }) => {
    if (!user || !isVerifiedAccount || !normalizedEmail || !myEnrollment) {
      throw new Error('প্রোফাইল আপডেট করতে ভেরিফায়েড শিক্ষার্থী অ্যাকাউন্ট প্রয়োজন।');
    }
    const path = `enrollments/${normalizedEmail}`;
    const safePhoto =
      input.photoUrl !== undefined
        ? sanitizeProfilePhotoUrl(input.photoUrl)
        : (myEnrollment.photoUrl ?? '');
    try {
      await updateDoc(doc(db, 'enrollments', normalizedEmail), {
        studentName: input.studentName.trim().slice(0, 100) || myEnrollment.studentName,
        college: (input.college ?? '').trim().slice(0, 120),
        phone: (input.phone ?? '').trim().slice(0, 24),
        guardianPhone: (input.guardianPhone ?? '').trim().slice(0, 24),
        sscGpa: (input.sscGpa ?? '').trim().slice(0, 40),
        address: (input.address ?? '').trim().slice(0, 200),
        photoUrl: safePhoto,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path, auth.currentUser);
    }
  };

  const addOrUpdateEnrollment = async (input: {
    identifier: string;
    studentName: string;
    rollNumber?: string;
    college?: string;
    phone?: string;
    guardianPhone?: string;
    sectionTime?: string;
    sscGpa?: string;
    address?: string;
    photoUrl?: string;
    status: 'active' | 'suspended';
    targetGmail?: string;
  }) => {
    if (!adminUser || !isAdmin) throw new Error('Admin access required.');
    const resolved = resolveIdentifierToEmailAndPhone(input.identifier, input.phone);
    if (!resolved) {
      throw new Error('Enter a valid 11-digit mobile number (01XXXXXXXXX) or Gmail.');
    }

    const sourceEmailKey = resolved.emailKey.toLowerCase();
    const sourcePhone = resolved.phone;
    let targetGmailKey: string | null = null;

    if (input.targetGmail?.trim()) {
      const cleanTarget = input.targetGmail.trim().toLowerCase();
      if (
        !/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(cleanTarget) ||
        isStudentPhoneEmail(cleanTarget)
      ) {
        throw new Error('সঠিক Gmail ঠিকানা লিখুন (যেমন: student@gmail.com)।');
      }
      targetGmailKey = cleanTarget;
    }

    let primaryKey = targetGmailKey || sourceEmailKey;
    const finalPhone = (input.phone ?? sourcePhone ?? '').trim().slice(0, 24);
    const normalizedFinalPhone = normalizeBdPhone(finalPhone) ?? '';

    const path = `enrollments/${primaryKey}`;
    try {
      // If editing/adding by mobile number without an explicit targetGmail, reuse existing real-Gmail enrollment for that phone
      if (!targetGmailKey && isStudentPhoneEmail(primaryKey) && normalizedFinalPhone) {
        const phoneMatchedSnap = await getDocs(
          query(collection(adminDb, 'enrollments'), where('phone', '==', normalizedFinalPhone)),
        );
        const existingRealGmailDoc = phoneMatchedSnap.docs.find(
          (d) => !isStudentPhoneEmail(d.id),
        );
        if (existingRealGmailDoc) {
          primaryKey = existingRealGmailDoc.id.toLowerCase();
        }
      }

      const existingSnap = await getDoc(doc(adminDb, 'enrollments', primaryKey));
      const sourceSnap =
        primaryKey !== sourceEmailKey
          ? await getDoc(doc(adminDb, 'enrollments', sourceEmailKey))
          : existingSnap;

      const prev = existingSnap.exists()
        ? (existingSnap.data() as Enrollment)
        : sourceSnap.exists()
          ? (sourceSnap.data() as Enrollment)
          : null;

      const effectiveAddedByUid =
        prev?.addedByUid && /^[a-zA-Z0-9_\-]+$/.test(prev.addedByUid)
          ? prev.addedByUid
          : adminUser.uid;

      const mutableEnrollmentFields: Record<string, unknown> = {
        studentName: input.studentName.trim().slice(0, 100),
        rollNumber: (input.rollNumber ?? prev?.rollNumber ?? '').trim().slice(0, 32),
        college: (input.college ?? prev?.college ?? '').trim().slice(0, 120),
        phone: finalPhone,
        guardianPhone: (input.guardianPhone ?? prev?.guardianPhone ?? '').trim().slice(0, 24),
        sectionTime: (input.sectionTime ?? prev?.sectionTime ?? '').trim().slice(0, 80),
        sscGpa: (input.sscGpa ?? prev?.sscGpa ?? '').trim().slice(0, 40),
        address: (input.address ?? prev?.address ?? '').trim().slice(0, 200),
        photoUrl:
          input.photoUrl !== undefined
            ? sanitizeProfilePhotoUrl(input.photoUrl)
            : (prev?.photoUrl ?? ''),
        status: input.status,
        addedByUid: effectiveAddedByUid,
        updatedAt: serverTimestamp(),
      };

      if (existingSnap.exists()) {
        await updateDoc(doc(adminDb, 'enrollments', primaryKey), mutableEnrollmentFields);
      } else {
        await setDoc(doc(adminDb, 'enrollments', primaryKey), {
          email: primaryKey,
          batch: 'HSC-28',
          ...mutableEnrollmentFields,
          createdAt: serverTimestamp(),
        });
      }

      // If enrollment was moved from a legacy or old email, clean up old doc
      if (primaryKey !== sourceEmailKey && sourceSnap.exists()) {
        try {
          await deleteDoc(doc(adminDb, 'enrollments', sourceEmailKey));
        } catch {
          // Non-fatal cleanup
        }
      }

      // Ensure no duplicate phone-only enrollment record exists when primaryKey is a real Gmail
      if (normalizedFinalPhone && !isStudentPhoneEmail(primaryKey)) {
        const phoneAuthEmailKey = phoneToAuthEmail(normalizedFinalPhone);
        if (phoneAuthEmailKey !== primaryKey && isStudentPhoneEmail(phoneAuthEmailKey)) {
          try {
            const strayResultsSnap = await getDocs(
              query(
                collection(adminDb, 'studentResults'),
                where('studentEmail', '==', phoneAuthEmailKey),
              ),
            );
            if (!strayResultsSnap.empty) {
              const resBatch = writeBatch(adminDb);
              strayResultsSnap.docs.forEach((d) => {
                resBatch.update(d.ref, {
                  studentEmail: primaryKey,
                  updatedAt: serverTimestamp(),
                });
              });
              await resBatch.commit();
            }
          } catch {
            // Non-fatal result sync
          }
          try {
            await deleteDoc(doc(adminDb, 'enrollments', phoneAuthEmailKey));
          } catch {
            // Non-fatal cleanup
          }
        }
      }

      // Migrate any previously recorded results from the old email to the new primaryKey
      if (primaryKey !== sourceEmailKey) {
        try {
          const resultsSnap = await getDocs(
            query(
              collection(adminDb, 'studentResults'),
              where('studentEmail', '==', sourceEmailKey),
            ),
          );
          if (!resultsSnap.empty) {
            const batch = writeBatch(adminDb);
            resultsSnap.docs.forEach((d) => {
              batch.update(d.ref, {
                studentEmail: primaryKey,
                updatedAt: serverTimestamp(),
              });
            });
            await batch.commit();
          }
        } catch {
          // Non-fatal result sync
        }
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path, adminAuth.currentUser);
    }
  };

  const setEnrollmentStatus = async (
    enrollment: Enrollment,
    nextStatus: 'active' | 'suspended',
  ) => {
    if (!adminUser || !isAdmin) throw new Error('Admin access required.');
    const sourceKey = enrollment.email.trim().toLowerCase();
    const cleanPhone =
      normalizeBdPhone(enrollment.phone ?? '') ??
      (isStudentPhoneEmail(sourceKey) ? extractPhoneFromAuthEmail(sourceKey) : null);

    let canonicalKey = sourceKey;
    const duplicateKeysToDelete = new Set<string>();
    const otherRealGmailKeysToSync = new Set<string>();

    try {
      if (cleanPhone) {
        const phoneDocsSnap = await getDocs(
          query(collection(adminDb, 'enrollments'), where('phone', '==', cleanPhone)),
        );
        const matchingDocs = phoneDocsSnap.docs.map((d) => ({
          key: d.id.toLowerCase(),
          data: d.data() as Enrollment,
        }));

        const phoneOnlyKey = phoneToAuthEmail(cleanPhone);
        const existingRealGmail = matchingDocs.find((d) => !isStudentPhoneEmail(d.key));

        if (isStudentPhoneEmail(sourceKey) && existingRealGmail) {
          canonicalKey = existingRealGmail.key;
          duplicateKeysToDelete.add(sourceKey);
        } else if (!isStudentPhoneEmail(sourceKey)) {
          duplicateKeysToDelete.add(phoneOnlyKey);
        }

        for (const item of matchingDocs) {
          if (item.key === canonicalKey) continue;
          if (isStudentPhoneEmail(item.key) && !isStudentPhoneEmail(canonicalKey)) {
            duplicateKeysToDelete.add(item.key);
          } else if (!isStudentPhoneEmail(item.key)) {
            otherRealGmailKeysToSync.add(item.key);
          }
        }
      }

      const canonicalRef = doc(adminDb, 'enrollments', canonicalKey);
      const canonicalSnap = await getDoc(canonicalRef);
      if (canonicalSnap.exists()) {
        await updateDoc(canonicalRef, {
          status: nextStatus,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(canonicalRef, {
          email: canonicalKey,
          studentName: enrollment.studentName,
          batch: 'HSC-28',
          rollNumber: enrollment.rollNumber ?? '',
          college: enrollment.college ?? '',
          phone: cleanPhone ?? enrollment.phone ?? '',
          guardianPhone: enrollment.guardianPhone ?? '',
          sectionTime: enrollment.sectionTime ?? '',
          sscGpa: enrollment.sscGpa ?? '',
          address: enrollment.address ?? '',
          photoUrl: enrollment.photoUrl ?? '',
          status: nextStatus,
          addedByUid:
            enrollment.addedByUid && /^[a-zA-Z0-9_\-]+$/.test(enrollment.addedByUid)
              ? enrollment.addedByUid
              : adminUser.uid,
          createdAt: enrollment.createdAt ?? serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      for (const extraKey of otherRealGmailKeysToSync) {
        try {
          await updateDoc(doc(adminDb, 'enrollments', extraKey), {
            status: nextStatus,
            updatedAt: serverTimestamp(),
          });
        } catch {
          // Non-fatal sync
        }
      }

      for (const dupKey of duplicateKeysToDelete) {
        if (!dupKey || dupKey === canonicalKey) continue;
        try {
          const dupSnap = await getDoc(doc(adminDb, 'enrollments', dupKey));
          if (!dupSnap.exists()) continue;

          try {
            const dupResultsSnap = await getDocs(
              query(collection(adminDb, 'studentResults'), where('studentEmail', '==', dupKey)),
            );
            if (!dupResultsSnap.empty) {
              const resBatch = writeBatch(adminDb);
              dupResultsSnap.docs.forEach((d) => {
                resBatch.update(d.ref, {
                  studentEmail: canonicalKey,
                  updatedAt: serverTimestamp(),
                });
              });
              await resBatch.commit();
            }
          } catch {
            // Non-fatal result migration
          }

          await deleteDoc(doc(adminDb, 'enrollments', dupKey));
        } catch {
          // Non-fatal duplicate cleanup
        }
      }
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.UPDATE,
        `enrollments/${canonicalKey}`,
        adminAuth.currentUser,
      );
    }
  };

  const bulkAddEnrollments = async (identifiers: string[]): Promise<number> => {
    if (!adminUser || !isAdmin) throw new Error('Admin access required.');
    const mapped = new Map<string, { emailKey: string; phone: string }>();
    const phoneToRealGmail = new Map<string, Enrollment>();
    for (const en of allEnrollments) {
      const p = normalizeBdPhone(en.phone ?? '');
      if (p && !isStudentPhoneEmail(en.email)) {
        phoneToRealGmail.set(p, en);
      }
    }

    for (const raw of identifiers) {
      const res = resolveIdentifierToEmailAndPhone(raw);
      if (!res) continue;
      const existingReal =
        res.phone && isStudentPhoneEmail(res.emailKey) ? phoneToRealGmail.get(res.phone) : undefined;
      if (existingReal) {
        mapped.set(existingReal.email.toLowerCase(), {
          emailKey: existingReal.email.toLowerCase(),
          phone: res.phone,
        });
      } else {
        mapped.set(res.emailKey, res);
      }
    }
    if (mapped.size === 0) return 0;

    const existingByKey = new Map<string, Enrollment>();
    for (const en of allEnrollments) {
      existingByKey.set(en.email.toLowerCase(), en);
    }

    const entries = Array.from(mapped.values());
    const missingFromLocal = entries.filter(({ emailKey }) => !existingByKey.has(emailKey));
    const serverExistingSet = new Set<string>();
    if (missingFromLocal.length > 0) {
      const snaps = await Promise.all(
        missingFromLocal.map(({ emailKey }) =>
          getDoc(doc(adminDb, 'enrollments', emailKey)).catch(() => null),
        ),
      );
      snaps.forEach((snap, idx) => {
        if (snap?.exists()) {
          serverExistingSet.add(missingFromLocal[idx].emailKey);
        }
      });
    }

    const CHUNK_SIZE = 400;
    try {
      for (let i = 0; i < entries.length; i += CHUNK_SIZE) {
        const chunk = entries.slice(i, i + CHUNK_SIZE);
        const batch = writeBatch(adminDb);
        const now = serverTimestamp();

        for (const { emailKey, phone } of chunk) {
          const ref = doc(adminDb, 'enrollments', emailKey);
          if (existingByKey.has(emailKey) || serverExistingSet.has(emailKey)) {
            batch.update(ref, {
              status: 'active',
              updatedAt: now,
            });
          } else {
            const fallbackName = phone
              ? `Student ${phone.slice(-4)}`
              : emailKey.split('@')[0]?.replace(/[._-]+/g, ' ') || 'HSC Student';
            batch.set(ref, {
              email: emailKey,
              studentName: fallbackName.slice(0, 100),
              batch: 'HSC-28',
              rollNumber: '',
              college: '',
              phone,
              status: 'active',
              addedByUid: adminUser.uid,
              createdAt: now,
              updatedAt: now,
            });
          }
        }

        await batch.commit();
      }
      return mapped.size;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'enrollments/bulk', adminAuth.currentUser);
    }
  };

  const removeEnrollment = async (emailKey: string) => {
    if (!isAdmin) throw new Error('Admin access required.');
    try {
      await deleteDoc(doc(adminDb, 'enrollments', emailKey));
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.DELETE,
        `enrollments/${emailKey}`,
        adminAuth.currentUser,
      );
    }
  };

  const resolveEnrollmentRequest = async (
    request: EnrollmentRequest,
    decision: 'approved' | 'rejected',
  ) => {
    if (!adminUser || !isAdmin) throw new Error('Admin access required.');
    if (decision === 'rejected') {
      try {
        await updateDoc(doc(adminDb, 'enrollmentRequests', request.uid), {
          status: 'rejected',
          updatedAt: serverTimestamp(),
        });
        return;
      } catch (error) {
        handleFirestoreError(
          error,
          OperationType.UPDATE,
          `enrollmentRequests/${request.uid}`,
          adminAuth.currentUser,
        );
      }
    }

    const batch = writeBatch(adminDb);
    const now = serverTimestamp();

    batch.update(doc(adminDb, 'enrollmentRequests', request.uid), {
      status: 'approved',
      updatedAt: now,
    });

    const emailKey = request.email.trim().toLowerCase();
    const enrollRef = doc(adminDb, 'enrollments', emailKey);
    const existingSnap = await getDoc(enrollRef);
    if (existingSnap.exists()) {
      const prev = existingSnap.data() as Enrollment;
      batch.update(enrollRef, {
        studentName: request.studentName.trim().slice(0, 100),
        college: (request.college ?? prev.college ?? '').trim().slice(0, 120),
        phone: (request.phone || prev.phone || '').trim().slice(0, 24),
        rollNumber: prev.rollNumber || `HSC28-${request.uid.slice(0, 4).toUpperCase()}`,
        status: 'active',
        addedByUid:
          prev.addedByUid && /^[a-zA-Z0-9_\-]+$/.test(prev.addedByUid)
            ? prev.addedByUid
            : adminUser.uid,
        updatedAt: now,
      });
    } else {
      batch.set(enrollRef, {
        email: emailKey,
        studentName: request.studentName.trim().slice(0, 100),
        batch: 'HSC-28',
        college: (request.college ?? '').trim().slice(0, 120),
        phone: (request.phone ?? '').trim().slice(0, 24),
        rollNumber: `HSC28-${request.uid.slice(0, 4).toUpperCase()}`,
        status: 'active',
        addedByUid: adminUser.uid,
        createdAt: now,
        updatedAt: now,
      });
    }

    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.WRITE,
        `enrollmentRequests/${request.uid}`,
        adminAuth.currentUser,
      );
    }
  };

  const removeEnrollmentRequest = async (requestUid: string) => {
    if (!adminUser || !isAdmin) throw new Error('Admin access required.');
    try {
      await deleteDoc(doc(adminDb, 'enrollmentRequests', requestUid));
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.DELETE,
        `enrollmentRequests/${requestUid}`,
        adminAuth.currentUser,
      );
    }
  };

  const publishStudentResult = async (input: StudentResultInput) => {
    if (!adminUser || !isAdmin) throw new Error('Admin access required.');
    const studentEmail = input.studentEmail.trim().toLowerCase();
    const resultId = `${slugifyId(input.examTitle).slice(0, 40)}-${Date.now().toString(36)}`;
    const totalMarks = Math.max(1, Math.min(500, Number(input.totalMarks) || 1));
    const obtainedMarks = Math.max(0, Math.min(totalMarks, Number(input.obtainedMarks) || 0));
    const payload: Record<string, unknown> = {
      id: resultId,
      studentEmail,
      studentName: input.studentName.trim().slice(0, 100),
      rollNumber: (input.rollNumber ?? '').trim().slice(0, 32),
      examTitle: input.examTitle.trim().slice(0, 140),
      chapterNumber: Math.max(0, Math.min(20, Math.round(Number(input.chapterNumber) || 0))),
      examDate: input.examDate.trim().slice(0, 32) || new Date().toISOString().slice(0, 10),
      obtainedMarks,
      totalMarks,
      meritRank: (input.meritRank ?? '').trim().slice(0, 40),
      remarks: (input.remarks ?? '').trim().slice(0, 500),
      authorUid: adminUser.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (input.cqMarks !== undefined && !Number.isNaN(Number(input.cqMarks))) {
      payload.cqMarks = Math.max(0, Math.min(500, Number(input.cqMarks)));
    }
    if (input.mcqMarks !== undefined && !Number.isNaN(Number(input.mcqMarks))) {
      payload.mcqMarks = Math.max(0, Math.min(500, Number(input.mcqMarks)));
    }
    if (input.highestMarks !== undefined && !Number.isNaN(Number(input.highestMarks))) {
      payload.highestMarks = Math.max(0, Math.min(500, Number(input.highestMarks)));
    }

    try {
      await setDoc(doc(adminDb, 'studentResults', resultId), payload);
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.CREATE,
        `studentResults/${resultId}`,
        adminAuth.currentUser,
      );
    }
  };

  const updateStudentResult = async (resultId: string, input: StudentResultInput) => {
    if (!adminUser || !isAdmin) throw new Error('Admin access required.');
    const totalMarks = Math.max(1, Math.min(500, Number(input.totalMarks) || 1));
    const obtainedMarks = Math.max(0, Math.min(totalMarks, Number(input.obtainedMarks) || 0));
    const payload: Record<string, unknown> = {
      studentName: input.studentName.trim().slice(0, 100),
      rollNumber: (input.rollNumber ?? '').trim().slice(0, 32),
      examTitle: input.examTitle.trim().slice(0, 140),
      chapterNumber: Math.max(0, Math.min(20, Math.round(Number(input.chapterNumber) || 0))),
      examDate: input.examDate.trim().slice(0, 32) || new Date().toISOString().slice(0, 10),
      obtainedMarks,
      totalMarks,
      meritRank: (input.meritRank ?? '').trim().slice(0, 40),
      remarks: (input.remarks ?? '').trim().slice(0, 500),
      updatedAt: serverTimestamp(),
    };
    if (input.cqMarks !== undefined && !Number.isNaN(Number(input.cqMarks))) {
      payload.cqMarks = Math.max(0, Math.min(500, Number(input.cqMarks)));
    }
    if (input.mcqMarks !== undefined && !Number.isNaN(Number(input.mcqMarks))) {
      payload.mcqMarks = Math.max(0, Math.min(500, Number(input.mcqMarks)));
    }
    if (input.highestMarks !== undefined && !Number.isNaN(Number(input.highestMarks))) {
      payload.highestMarks = Math.max(0, Math.min(500, Number(input.highestMarks)));
    }

    try {
      await updateDoc(doc(adminDb, 'studentResults', resultId), payload);
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.UPDATE,
        `studentResults/${resultId}`,
        adminAuth.currentUser,
      );
    }
  };

  const removeStudentResult = async (resultId: string) => {
    if (!isAdmin) throw new Error('Admin access required.');
    try {
      await deleteDoc(doc(adminDb, 'studentResults', resultId));
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.DELETE,
        `studentResults/${resultId}`,
        adminAuth.currentUser,
      );
    }
  };

  const value = useMemo<PortalContextValue>(
    () => ({
      user,
      authReady,
      studentIsAdminAccount,
      studentAdminName,
      isPaidStudent,
      needsLegacyGmailLink,
      legacyMigrationClaimEmail,
      legacyVerifiedSuccessEmail,
      forcedReauthNotice,
      needsStudentEmailVerification,
      myEnrollment,
      myRequest,
      myResults,
      classes,
      notices,
      completedClassIds,
      loadingData,
      enrollmentChecked,
      authError,
      needsEmailProviderEnable,
      clearAuthFeedback,
      signInWithGoogle,
      registerStudentAccount,
      loginStudentWithIdentifier,
      linkLegacyStudentGmail,
      sendStudentPasswordReset,
      verifyStudentPasswordResetCode,
      confirmStudentPasswordReset,
      resendStudentVerification,
      refreshStudentVerifiedSession,
      logout,
      fetchClassStream,
      toggleLectureCompleted,
      submitEnrollmentRequest,
      updateMyProfile,
      adminUser,
      adminAuthReady,
      isAdmin,
      isBootstrapAdmin,
      adminRecord,
      myAdminRequest,
      allAdmins,
      allAdminRequests,
      needsAdminEmailVerification,
      adminAuthError,
      adminNeedsEmailProviderEnable,
      adminExistingEmailConflict,
      clearAdminAuthFeedback,
      signInAdminWithGoogle,
      loginAdminWithIdentifier,
      registerAdminAccount,
      submitAdminAccessRequest,
      sendAdminPasswordReset,
      linkAdminPassword,
      resolveAdminRequest,
      removeAdminRequest,
      revokeAdminAccess,
      resendAdminVerification,
      refreshVerifiedSession,
      logoutAdmin,
      adminClasses,
      adminNotices,
      allEnrollments,
      allRequests,
      allResults,
      fetchAdminClassStream,
      publishRecordedClass,
      updateRecordedClass,
      removeRecordedClass,
      publishNotice,
      updateNotice,
      removeNotice,
      addOrUpdateEnrollment,
      setEnrollmentStatus,
      bulkAddEnrollments,
      removeEnrollment,
      resolveEnrollmentRequest,
      removeEnrollmentRequest,
      publishStudentResult,
      updateStudentResult,
      removeStudentResult,
    }),
    [
      user,
      authReady,
      tokenEmailVerified,
      studentIsAdminAccount,
      studentAdminName,
      isPaidStudent,
      needsLegacyGmailLink,
      legacyMigrationClaimEmail,
      legacyVerifiedSuccessEmail,
      forcedReauthNotice,
      needsStudentEmailVerification,
      myEnrollment,
      myRequest,
      myResults,
      classes,
      notices,
      completedClassIds,
      loadingData,
      enrollmentChecked,
      authError,
      needsEmailProviderEnable,
      adminUser,
      adminAuthReady,
      adminTokenVerified,
      isAdmin,
      isBootstrapAdmin,
      adminRecord,
      myAdminRequest,
      allAdmins,
      allAdminRequests,
      needsAdminEmailVerification,
      adminAuthError,
      adminNeedsEmailProviderEnable,
      adminExistingEmailConflict,
      adminClasses,
      adminNotices,
      allEnrollments,
      allRequests,
      allResults,
    ],
  );

  return <PortalContext.Provider value={value}>{children}</PortalContext.Provider>;
}

export function usePortal() {
  const ctx = useContext(PortalContext);
  if (!ctx) throw new Error('usePortal must be used inside PortalProvider');
  return ctx;
}
