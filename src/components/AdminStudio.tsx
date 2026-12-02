import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Atom,
  Award,
  CheckCircle2,
  Crown,
  Eye,
  EyeOff,
  ImagePlus,
  KeyRound,
  Mail,
  Package,
  Pencil,
  Phone,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  UserCheck,
  UserX,
  Users,
  Video,
  X,
  XCircle,
} from 'lucide-react';
import {
  ADMIN_BOOTSTRAP_EMAIL,
  HSC28_PHYSICS_CHAPTERS,
} from '../data/hsc28Curriculum';
import { usePortal } from '../context/PortalContext';
import {
  extractPhoneFromAuthEmail,
  formatAuthError,
  isStudentPhoneEmail,
  normalizeBdPhone,
} from '../lib/phoneAuth';
import {
  compressNoticeImage,
  parseVideoUrl,
  sanitizeNoticeImageUrl,
  sanitizeNoticeVideoUrl,
} from '../lib/videoUtils';
import type {
  AdminRequest,
  AdminUser,
  Enrollment,
  EnrollmentRequest,
  Notice,
  NoticeAudience,
  NoticeCategory,
  RecordedClass,
  StudentResult,
} from '../types/portal';
import { NoticeMediaViewer } from './NoticeMediaViewer';

interface AdminWelcomeTheme {
  greeting: string;
  kicker: string;
  subline: string;
  roleLabel: string;
  surfaceClass: string;
  titleGradientClass: string;
  kickerColorClass: string;
  accentBorderClass: string;
  crestBgClass: string;
  kind: 'creator' | 'physics' | 'king' | 'luminary' | 'greatest' | 'package' | 'member';
}

function formatAdminStudioError(err: unknown, fallback: string): string {
  const raw = err instanceof Error ? err.message : String(err ?? '');
  if (!raw) return fallback;
  if (raw.startsWith('{') && raw.includes('"error"')) {
    try {
      const parsed = JSON.parse(raw) as { error?: unknown };
      if (typeof parsed.error === 'string' && parsed.error.trim()) {
        if (parsed.error.toLowerCase().includes('insufficient permissions')) {
          return 'পারমিশন এরর: দয়া করে অ্যাডমিন একাউন্ট ভেরিফাই বা রিলোড করে আবার চেষ্টা করুন।';
        }
        return parsed.error;
      }
    } catch {
      // Fallback to raw message
    }
  }
  return raw;
}

function getAdminWelcomeTheme(rawName?: string | null, rawEmail?: string | null): AdminWelcomeTheme {
  const email = (rawEmail ?? '').trim().toLowerCase();
  const displayName = (rawName ?? '').trim() || 'Admin';
  const normalizedName = displayName.toLowerCase();
  const emailLocal = email.split('@')[0] ?? '';

  if (
    email === ADMIN_BOOTSTRAP_EMAIL ||
    normalizedName.includes('azmayen') ||
    normalizedName.includes('wadif') ||
    displayName.includes('আজমায়েন') ||
    displayName.includes('আজমায়েন') ||
    displayName.includes('ওয়াদিফ') ||
    displayName.includes('ওয়াদিফ')
  ) {
    return {
      greeting: 'Welcome Greatest Creator',
      kicker: 'System Architect · Master Control',
      subline:
        'প্ল্যাটফর্মের মূল নির্মাতা ও সুপার অ্যাডমিন হিসেবে আপনার সম্পূর্ণ কমান্ড সেন্টার ও অ্যাডমিন অনুমোদন ডেস্ক প্রস্তুত।',
      roleLabel: 'Azmayen Wadif · Master Admin',
      surfaceClass:
        'bg-[radial-gradient(ellipse_at_top_right,rgba(168,85,247,0.22),transparent_55%),radial-gradient(ellipse_at_bottom_left,rgba(250,204,21,0.14),transparent_55%),#141122]',
      titleGradientClass:
        'bg-gradient-to-r from-amber-200 via-purple-200 to-sky-300 bg-clip-text text-transparent',
      kickerColorClass: 'text-amber-300',
      accentBorderClass: 'border-purple-500/45',
      crestBgClass: 'bg-purple-500/15 border-amber-400/40 text-amber-300',
      kind: 'creator',
    };
  }

  if (
    normalizedName.includes('wasim') ||
    normalizedName.includes('sharfaraz') ||
    normalizedName.includes('sarfaraz') ||
    displayName.includes('ওয়াসিম') ||
    displayName.includes('ওয়াসিম') ||
    displayName.includes('সারফারাজ') ||
    displayName.includes('শরফারাজ') ||
    emailLocal.includes('wasim') ||
    emailLocal.includes('sharfaraz') ||
    emailLocal.includes('sarfaraz')
  ) {
    return {
      greeting: 'Welcome Physics Boss',
      kicker: 'Chief Physics Mentor · HSC Academic Command',
      subline:
        'চট্টগ্রামের পদার্থবিজ্ঞানের প্রাণপুরুষ — আপনার লেকচার স্টুডিও, নোট ও রেজাল্ট ডেস্ক প্রস্তুত।',
      roleLabel: `${displayName} · Chief Mentor`,
      surfaceClass:
        'bg-[radial-gradient(ellipse_at_top_right,rgba(56,189,248,0.22),transparent_55%),radial-gradient(ellipse_at_bottom_left,rgba(245,158,11,0.14),transparent_55%),#0E1726]',
      titleGradientClass:
        'bg-gradient-to-r from-sky-200 via-cyan-100 to-amber-300 bg-clip-text text-transparent',
      kickerColorClass: 'text-sky-300',
      accentBorderClass: 'border-sky-500/45',
      crestBgClass: 'bg-sky-500/15 border-sky-400/40 text-sky-300',
      kind: 'physics',
    };
  }

  if (
    normalizedName.includes('ismail') ||
    normalizedName.includes('esmail') ||
    normalizedName.includes('ismayel') ||
    normalizedName.includes('hossain') ||
    normalizedName.includes('hussain') ||
    normalizedName.includes('husain') ||
    normalizedName.includes('sabbir') ||
    normalizedName.includes('shabbir') ||
    displayName.includes('ইসমাইল') ||
    displayName.includes('হোসেন') ||
    displayName.includes('হোসাইন') ||
    displayName.includes('সাব্বির') ||
    emailLocal.includes('ismail') ||
    emailLocal.includes('hossain') ||
    emailLocal.includes('sabbir')
  ) {
    return {
      greeting: 'Welcome King',
      kicker: 'Royal Sovereign Command · Crown Authority & Batch Lead',
      subline:
        'রাজকীয় মর্যাদা ও অপ্রতিদ্বন্দ্বী নেতৃত্বে আপনার সম্পূর্ণ ব্যাচ ম্যানেজমেন্ট, শিক্ষার্থী সহায়তা ও অ্যাডমিন কমান্ড ডেস্ক প্রস্তুত।',
      roleLabel: `${displayName} · The King`,
      surfaceClass:
        'bg-[radial-gradient(ellipse_at_top_right,rgba(251,191,36,0.28),transparent_52%),radial-gradient(ellipse_at_bottom_left,rgba(234,88,12,0.18),transparent_55%),radial-gradient(circle_at_25%_20%,rgba(168,85,247,0.14),transparent_48%),#191108]',
      titleGradientClass:
        'bg-gradient-to-r from-amber-100 via-yellow-300 to-amber-400 bg-clip-text text-transparent drop-shadow-[0_2px_12px_rgba(251,191,36,0.28)]',
      kickerColorClass: 'text-amber-300',
      accentBorderClass: 'border-amber-400/60 shadow-[0_0_45px_rgba(245,158,11,0.14)]',
      crestBgClass:
        'bg-gradient-to-br from-amber-400/25 via-yellow-500/15 to-orange-500/20 border-amber-300/65 text-amber-300 shadow-[0_0_24px_rgba(251,191,36,0.3)]',
      kind: 'king',
    };
  }

  if (
    normalizedName.includes('habiba') ||
    displayName.includes('হাবিবা') ||
    emailLocal.includes('habiba')
  ) {
    return {
      greeting: 'Welcome Luminary',
      kicker: 'Celestial Grace · Academic Coordination',
      subline:
        'সৌন্দর্য, শৃঙ্খলা ও সৃজনশীলতায় সাজানো আপনার অ্যাডমিন স্টুডিও, শিক্ষার্থী সমন্বয় ও একাডেমিক ডেস্ক প্রস্তুত।',
      roleLabel: `${displayName} · Luminary`,
      surfaceClass:
        'bg-[radial-gradient(ellipse_at_top_right,rgba(232,121,249,0.20),transparent_55%),radial-gradient(ellipse_at_bottom_left,rgba(129,140,248,0.16),transparent_55%),#14111E]',
      titleGradientClass:
        'bg-gradient-to-r from-rose-100 via-fuchsia-200 to-indigo-200 bg-clip-text text-transparent',
      kickerColorClass: 'text-fuchsia-300',
      accentBorderClass: 'border-fuchsia-400/40',
      crestBgClass: 'bg-fuchsia-500/15 border-fuchsia-300/40 text-fuchsia-200',
      kind: 'luminary',
    };
  }

  if (
    normalizedName.includes('imtiaz') ||
    normalizedName.includes('imtiyaz') ||
    displayName.includes('ইমতিয়াজ') ||
    displayName.includes('ইমতিয়াজ') ||
    emailLocal.includes('imtiaz') ||
    emailLocal.includes('imtiyaz')
  ) {
    return {
      greeting: 'Welcome The Greatest',
      kicker: 'Supreme Champion · Elite Command',
      subline:
        'অদম্য নেতৃত্বে আপনার এক্সক্লুসিভ অ্যাডমিন কমান্ড সেন্টার, রেজাল্ট ও ব্যাচ ম্যানেজমেন্ট ডেস্ক প্রস্তুত।',
      roleLabel: `${displayName} · The Greatest`,
      surfaceClass:
        'bg-[radial-gradient(ellipse_at_top_right,rgba(245,158,11,0.24),transparent_55%),radial-gradient(ellipse_at_bottom_left,rgba(244,63,94,0.14),transparent_55%),#1B1113]',
      titleGradientClass:
        'bg-gradient-to-r from-amber-100 via-rose-200 to-amber-300 bg-clip-text text-transparent',
      kickerColorClass: 'text-amber-300',
      accentBorderClass: 'border-rose-400/45',
      crestBgClass: 'bg-rose-500/15 border-amber-400/45 text-amber-300',
      kind: 'greatest',
    };
  }

  if (
    normalizedName.includes('abtahi') ||
    displayName.includes('আবতাহী') ||
    displayName.includes('আবতাহি') ||
    emailLocal.includes('abtahi')
  ) {
    return {
      greeting: 'Welcome Package',
      kicker: 'Full-Stack Team Energy · Special Squad Admin',
      subline:
        'একসাথে সব সমাধানের ফুল প্যাকেজ — আপনার অ্যাডমিন স্টুডিও, ক্লাস ও স্টুডেন্ট কন্ট্রোল ডেস্ক প্রস্তুত।',
      roleLabel: `${displayName} · Special Package`,
      surfaceClass:
        'bg-[radial-gradient(ellipse_at_top_right,rgba(163,230,53,0.20),transparent_55%),radial-gradient(ellipse_at_bottom_left,rgba(34,211,238,0.16),transparent_55%),#0E1A18]',
      titleGradientClass:
        'bg-gradient-to-r from-lime-200 via-emerald-200 to-cyan-200 bg-clip-text text-transparent',
      kickerColorClass: 'text-lime-300',
      accentBorderClass: 'border-lime-400/45',
      crestBgClass: 'bg-lime-500/15 border-lime-400/45 text-lime-300',
      kind: 'package',
    };
  }

  return {
    greeting: `Welcome, ${displayName}`,
    kicker: "Verified Admin Team · HSC '28 Academic Desk",
    subline:
      'অনুমোদিত অ্যাডমিন টিম সদস্য হিসেবে আপনার ক্লাসরুম, নোটিশ ও শিক্ষার্থী ম্যানেজমেন্ট প্যানেল প্রস্তুত।',
    roleLabel: `${displayName} · Verified Admin`,
    surfaceClass:
      'bg-[radial-gradient(ellipse_at_top_right,rgba(52,211,153,0.18),transparent_55%),radial-gradient(ellipse_at_bottom_left,rgba(56,189,248,0.12),transparent_55%),#0D1B1A]',
    titleGradientClass:
      'bg-gradient-to-r from-emerald-200 via-teal-100 to-sky-200 bg-clip-text text-transparent',
    kickerColorClass: 'text-emerald-300',
    accentBorderClass: 'border-emerald-500/40',
    crestBgClass: 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300',
    kind: 'member',
  };
}

export function AdminStudio() {
  const {
    adminUser: user,
    isBootstrapAdmin,
    adminRecord,
    allAdmins,
    allAdminRequests,
    adminClasses: classes,
    adminNotices: notices,
    allEnrollments,
    allRequests,
    allResults,
    fetchAdminClassStream: fetchClassStream,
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
    linkAdminPassword,
    sendAdminPasswordReset,
    resolveAdminRequest,
    removeAdminRequest,
    revokeAdminAccess,
  } = usePortal();

  const [tab, setTab] = useState<'classes' | 'pending' | 'students' | 'results' | 'notices' | 'admins'>(
    'classes',
  );
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Class form state
  const [editingClassId, setEditingClassId] = useState<string | null>(null);
  const [chapterNum, setChapterNum] = useState(2);
  const [lectureNum, setLectureNum] = useState(1);
  const [classTitle, setClassTitle] = useState('');
  const [duration, setDuration] = useState('55:00');
  const [videoUrl, setVideoUrl] = useState('');
  const [noteUrl, setNoteUrl] = useState('');
  const [classDesc, setClassDesc] = useState('');
  const [isFreePreview, setIsFreePreview] = useState(false);

  // Notice form state
  const [editingNoticeId, setEditingNoticeId] = useState<string | null>(null);
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeCategory, setNoticeCategory] = useState<NoticeCategory>('Routine');
  const [noticeAudience, setNoticeAudience] = useState<NoticeAudience>('paid');
  const [noticePinned, setNoticePinned] = useState(false);
  const [noticeBody, setNoticeBody] = useState('');
  const [noticeImageUrl, setNoticeImageUrl] = useState('');
  const [noticeVideoUrl, setNoticeVideoUrl] = useState('');
  const [uploadingNoticeImage, setUploadingNoticeImage] = useState(false);

  // Student form state
  const [studentAddMode, setStudentAddMode] = useState<'mobile' | 'gmail' | 'bulk'>('mobile');
  const [studentMobileInput, setStudentMobileInput] = useState('');
  const [studentGmailInput, setStudentGmailInput] = useState('');
  const [studentGmailPhoneInput, setStudentGmailPhoneInput] = useState('');
  const [studentName, setStudentName] = useState('');
  const [studentRoll, setStudentRoll] = useState('');
  const [studentCollege, setStudentCollege] = useState('');
  const [studentSectionTime, setStudentSectionTime] = useState('');
  const [studentGuardianPhone, setStudentGuardianPhone] = useState('');
  const [bulkIdentifiersText, setBulkIdentifiersText] = useState('');
  const [rosterSearch, setRosterSearch] = useState('');

  // Admin inline student profile edit state
  const [editingStudentEmail, setEditingStudentEmail] = useState<string | null>(null);
  const [editStudentName, setEditStudentName] = useState('');
  const [editStudentGmail, setEditStudentGmail] = useState('');
  const [editStudentRoll, setEditStudentRoll] = useState('');
  const [editStudentCollege, setEditStudentCollege] = useState('');
  const [editStudentPhone, setEditStudentPhone] = useState('');
  const [editStudentGuardianPhone, setEditStudentGuardianPhone] = useState('');
  const [editStudentSectionTime, setEditStudentSectionTime] = useState('');
  const [editStudentSscGpa, setEditStudentSscGpa] = useState('');
  const [editStudentAddress, setEditStudentAddress] = useState('');
  const [editStudentStatus, setEditStudentStatus] = useState<'active' | 'suspended'>('active');

  // Individual Student Results form state
  const [editingResultId, setEditingResultId] = useState<string | null>(null);
  const [resultStudentEmail, setResultStudentEmail] = useState('');
  const [resultExamTitle, setResultExamTitle] = useState('');
  const [resultChapterNumber, setResultChapterNumber] = useState(2);
  const [resultExamDate, setResultExamDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [resultCqMarks, setResultCqMarks] = useState('');
  const [resultMcqMarks, setResultMcqMarks] = useState('');
  const [resultObtainedMarks, setResultObtainedMarks] = useState('');
  const [resultTotalMarks, setResultTotalMarks] = useState('100');
  const [resultHighestMarks, setResultHighestMarks] = useState('');
  const [resultMeritRank, setResultMeritRank] = useState('');
  const [resultRemarks, setResultRemarks] = useState('');
  const [resultSearch, setResultSearch] = useState('');

  // Link / Change Admin Password state
  const [currentAdminPassword, setCurrentAdminPassword] = useState('');
  const [newAdminPassword, setNewAdminPassword] = useState('');
  const [showNewAdminPassword, setShowNewAdminPassword] = useState(false);
  const [showPasswordCard, setShowPasswordCard] = useState(false);

  const showToast = (msg: string) => {
    setErrorMsg(null);
    setStatusMessage(msg);
    setTimeout(() => setStatusMessage(null), 4500);
  };

  const resetClassForm = () => {
    setEditingClassId(null);
    setClassTitle('');
    setVideoUrl('');
    setNoteUrl('');
    setClassDesc('');
    setIsFreePreview(false);
  };

  const resetNoticeForm = () => {
    setEditingNoticeId(null);
    setNoticeTitle('');
    setNoticeBody('');
    setNoticeImageUrl('');
    setNoticeVideoUrl('');
    setNoticePinned(false);
    setNoticeCategory('Routine');
    setNoticeAudience('paid');
  };

  const liveVideoPreview = useMemo(() => {
    if (!videoUrl.trim()) return null;
    const parsed = parseVideoUrl(videoUrl);
    return parsed.kind === 'iframe' || parsed.kind === 'video' ? parsed : null;
  }, [videoUrl]);

  const handleEditClassClick = async (lec: RecordedClass) => {
    setBusy(true);
    try {
      const stream = await fetchClassStream(lec.id);
      setEditingClassId(lec.id);
      setChapterNum(lec.chapterNumber);
      setLectureNum(lec.lectureNumber);
      setClassTitle(lec.title);
      setDuration(lec.duration);
      setClassDesc(lec.description ?? '');
      setIsFreePreview(lec.isFreePreview);
      setVideoUrl(stream?.videoUrl ?? '');
      setNoteUrl(stream?.noteUrl ?? '');
      setTab('classes');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load lecture details.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!classTitle.trim() || !videoUrl.trim()) {
      setErrorMsg('Lecture title and video URL are required.');
      return;
    }
    const chMeta = HSC28_PHYSICS_CHAPTERS.find((c) => c.number === chapterNum);
    const chapterName = chMeta ? `${chMeta.titleEn} (${chMeta.titleBn})` : `Chapter ${chapterNum}`;

    setBusy(true);
    try {
      const payload = {
        title: classTitle,
        chapterNumber: chapterNum,
        chapterName,
        lectureNumber: lectureNum,
        duration: duration || '45:00',
        description: classDesc,
        isFreePreview,
        videoUrl,
        noteUrl,
      };
      if (editingClassId) {
        await updateRecordedClass(editingClassId, payload);
        showToast('Recorded lecture updated cleanly.');
      } else {
        await publishRecordedClass(payload);
        setLectureNum((n) => n + 1);
        showToast('Recorded lecture uploaded to Student Classroom.');
      }
      resetClassForm();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save lecture.');
    } finally {
      setBusy(false);
    }
  };

  const handleEditNoticeClick = (n: Notice) => {
    setEditingNoticeId(n.id);
    setNoticeTitle(n.title);
    setNoticeCategory(n.category);
    setNoticeAudience(n.audience);
    setNoticePinned(n.pinned);
    setNoticeBody(n.body);
    setNoticeImageUrl(n.imageUrl ?? '');
    setNoticeVideoUrl(n.videoUrl ?? '');
    setTab('notices');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNoticePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingNoticeImage(true);
    setErrorMsg(null);
    try {
      const compressed = await compressNoticeImage(file);
      setNoticeImageUrl(compressed);
      showToast('ছবি প্রস্তুত হয়েছে — এবার Publish Notice দিন।');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'ছবি আপলোড করা যায়নি।');
    } finally {
      setUploadingNoticeImage(false);
    }
  };

  const handleSaveNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    const hasMedia = Boolean(
      sanitizeNoticeImageUrl(noticeImageUrl) || sanitizeNoticeVideoUrl(noticeVideoUrl),
    );
    if (!noticeTitle.trim()) {
      setErrorMsg('Notice title is required.');
      return;
    }
    if (!noticeBody.trim() && !hasMedia) {
      setErrorMsg('নোটিশের বিবরণ লিখুন অথবা একটি ছবি/ভিডিও যুক্ত করুন।');
      return;
    }
    if (noticeImageUrl.trim() && !sanitizeNoticeImageUrl(noticeImageUrl)) {
      setErrorMsg('ছবির লিংকটি অবশ্যই https:// দিয়ে শুরু হতে হবে অথবা গ্যালারি থেকে আপলোড করুন।');
      return;
    }
    if (noticeVideoUrl.trim() && !sanitizeNoticeVideoUrl(noticeVideoUrl)) {
      setErrorMsg('ভিডিওর লিংকটি অবশ্যই https:// দিয়ে শুরু হতে হবে (YouTube, Shorts বা Google Drive)।');
      return;
    }
    setBusy(true);
    try {
      const payload = {
        title: noticeTitle,
        body: noticeBody,
        category: noticeCategory,
        audience: noticeAudience,
        pinned: noticePinned,
        imageUrl: noticeImageUrl,
        videoUrl: noticeVideoUrl,
      };
      if (editingNoticeId) {
        await updateNotice(editingNoticeId, payload);
        showToast('Notice updated cleanly.');
      } else {
        await publishNotice(payload);
        showToast('Notice published cleanly.');
      }
      resetNoticeForm();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save notice.');
    } finally {
      setBusy(false);
    }
  };

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!studentName.trim()) {
      setErrorMsg('Student full name is required.');
      return;
    }

    let resolvedIdentifier = '';
    let optionalPhone: string | undefined;

    if (studentAddMode === 'mobile') {
      const normalizedMobile = normalizeBdPhone(studentMobileInput);
      if (!normalizedMobile) {
        setErrorMsg('সঠিক ১১ ডিজিটের মোবাইল নাম্বার দিন (যেমন: 01712345678)।');
        return;
      }
      resolvedIdentifier = normalizedMobile;
    } else {
      const cleanGmail = studentGmailInput.trim().toLowerCase();
      if (
        !/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(cleanGmail) ||
        isStudentPhoneEmail(cleanGmail)
      ) {
        setErrorMsg('সঠিক Gmail ঠিকানা দিন (যেমন: student@gmail.com)।');
        return;
      }
      resolvedIdentifier = cleanGmail;
      if (studentGmailPhoneInput.trim()) {
        const normalizedOptionalPhone = normalizeBdPhone(studentGmailPhoneInput);
        if (!normalizedOptionalPhone) {
          setErrorMsg('অপশনাল মোবাইল নাম্বার দিলে ১১ ডিজিটের সঠিক নাম্বার দিন (01XXXXXXXXX)।');
          return;
        }
        optionalPhone = normalizedOptionalPhone;
      }
    }

    setBusy(true);
    try {
      await addOrUpdateEnrollment({
        identifier: resolvedIdentifier,
        studentName,
        rollNumber: studentRoll,
        college: studentCollege,
        phone: optionalPhone,
        sectionTime: studentSectionTime,
        guardianPhone: studentGuardianPhone,
        status: 'active',
      });
      const addedName = studentName.trim();
      setStudentMobileInput('');
      setStudentGmailInput('');
      setStudentGmailPhoneInput('');
      setStudentName('');
      setStudentRoll('');
      setStudentCollege('');
      setStudentSectionTime('');
      setStudentGuardianPhone('');
      showToast(`${addedName} approved and added to Batch Student Roster.`);
    } catch (err) {
      setErrorMsg(formatAdminStudioError(err, 'Failed to enroll student.'));
    } finally {
      setBusy(false);
    }
  };

  const openStudentProfileEditor = (en: Enrollment) => {
    setEditingStudentEmail(en.email);
    setEditStudentName(en.studentName);
    const initialGmail = isStudentPhoneEmail(en.email) ? '' : en.email;
    setEditStudentGmail(initialGmail);
    setEditStudentRoll(en.rollNumber ?? '');
    setEditStudentCollege(en.college ?? '');
    setEditStudentPhone(
      en.phone ?? (isStudentPhoneEmail(en.email) ? extractPhoneFromAuthEmail(en.email) : ''),
    );
    setEditStudentGuardianPhone(en.guardianPhone ?? '');
    setEditStudentSectionTime(en.sectionTime ?? '');
    setEditStudentSscGpa(en.sscGpa ?? '');
    setEditStudentAddress(en.address ?? '');
    setEditStudentStatus(en.status);
  };

  const handleSaveStudentProfileEdit = async (e: React.FormEvent, en: Enrollment) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!editStudentName.trim()) {
      setErrorMsg('Student name cannot be empty.');
      return;
    }
    setBusy(true);
    try {
      await addOrUpdateEnrollment({
        identifier: en.email,
        studentName: editStudentName,
        rollNumber: editStudentRoll,
        college: editStudentCollege,
        phone: editStudentPhone,
        guardianPhone: editStudentGuardianPhone,
        sectionTime: editStudentSectionTime,
        sscGpa: editStudentSscGpa,
        address: editStudentAddress,
        status: editStudentStatus,
        targetGmail: editStudentGmail.trim() || undefined,
      });
      setEditingStudentEmail(null);
      showToast(`${editStudentName} profile updated cleanly.`);
    } catch (err) {
      setErrorMsg(formatAdminStudioError(err, 'Failed to update student profile.'));
    } finally {
      setBusy(false);
    }
  };

  const handleToggleStudentStatus = async (en: Enrollment) => {
    const nextStatus: 'active' | 'suspended' = en.status === 'active' ? 'suspended' : 'active';
    setBusy(true);
    setErrorMsg(null);
    try {
      await setEnrollmentStatus(en, nextStatus);
      showToast(
        nextStatus === 'suspended'
          ? `${en.studentName} suspended.`
          : `${en.studentName} activated.`,
      );
    } catch (err) {
      setErrorMsg(formatAdminStudioError(err, 'Failed to update student status.'));
    } finally {
      setBusy(false);
    }
  };

  const handleResolveStudentRequest = async (
    req: EnrollmentRequest,
    decision: 'approved' | 'rejected',
  ) => {
    setBusy(true);
    setErrorMsg(null);
    try {
      await resolveEnrollmentRequest(req, decision);
      showToast(
        decision === 'approved'
          ? `${req.studentName} approved and added to Batch Student Roster.`
          : `${req.studentName} registration rejected.`,
      );
    } catch (err) {
      setErrorMsg(formatAdminStudioError(err, 'Failed to process student request.'));
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveStudentRequest = async (req: EnrollmentRequest) => {
    setBusy(true);
    setErrorMsg(null);
    try {
      await removeEnrollmentRequest(req.uid);
      showToast(`${req.studentName}-এর আবেদন তালিকা থেকে মুছে ফেলা হয়েছে।`);
    } catch (err) {
      setErrorMsg(formatAdminStudioError(err, 'Failed to delete student request.'));
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveEnrollment = async (en: Enrollment) => {
    setBusy(true);
    setErrorMsg(null);
    try {
      await removeEnrollment(en.email);
      showToast(`${en.studentName} removed from Batch Student Roster.`);
    } catch (err) {
      setErrorMsg(formatAdminStudioError(err, 'Failed to remove student.'));
    } finally {
      setBusy(false);
    }
  };

  const resetResultForm = () => {
    setEditingResultId(null);
    setResultExamTitle('');
    setResultCqMarks('');
    setResultMcqMarks('');
    setResultObtainedMarks('');
    setResultTotalMarks('100');
    setResultHighestMarks('');
    setResultMeritRank('');
    setResultRemarks('');
  };

  const handleEditResultClick = (res: StudentResult) => {
    setEditingResultId(res.id);
    setResultStudentEmail(res.studentEmail);
    setResultExamTitle(res.examTitle);
    setResultChapterNumber(res.chapterNumber ?? 0);
    setResultExamDate(res.examDate);
    setResultCqMarks(res.cqMarks !== undefined ? String(res.cqMarks) : '');
    setResultMcqMarks(res.mcqMarks !== undefined ? String(res.mcqMarks) : '');
    setResultObtainedMarks(String(res.obtainedMarks));
    setResultTotalMarks(String(res.totalMarks));
    setResultHighestMarks(res.highestMarks !== undefined ? String(res.highestMarks) : '');
    setResultMeritRank(res.meritRank ?? '');
    setResultRemarks(res.remarks ?? '');
    setTab('results');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenGiveResultForStudent = (en: Enrollment) => {
    resetResultForm();
    setResultStudentEmail(en.email);
    setTab('results');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const updateCqOrMcq = (nextCq: string, nextMcq: string) => {
    setResultCqMarks(nextCq);
    setResultMcqMarks(nextMcq);
    if (nextCq.trim() !== '' || nextMcq.trim() !== '') {
      const sum = (Number(nextCq) || 0) + (Number(nextMcq) || 0);
      if (!Number.isNaN(sum)) {
        setResultObtainedMarks(String(sum));
      }
    }
  };

  const handleSaveResult = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetStudent = allEnrollments.find(
      (en) => en.email.toLowerCase() === resultStudentEmail.trim().toLowerCase(),
    );
    if (!targetStudent) {
      setErrorMsg('প্রথমে তালিকা থেকে একজন অ্যাপ্রুভড শিক্ষার্থী নির্বাচন করুন।');
      return;
    }
    if (!resultExamTitle.trim() || resultExamTitle.trim().length < 2) {
      setErrorMsg('পরীক্ষার নাম লিখুন (কমপক্ষে ২ অক্ষর)।');
      return;
    }
    const totalNum = Number(resultTotalMarks);
    const obtainedNum = Number(resultObtainedMarks);
    if (Number.isNaN(totalNum) || totalNum < 1 || totalNum > 500) {
      setErrorMsg('মোট নম্বর (Total Marks) ১ থেকে ৫০০-এর মধ্যে হতে হবে।');
      return;
    }
    if (Number.isNaN(obtainedNum) || obtainedNum < 0 || obtainedNum > totalNum) {
      setErrorMsg('প্রাপ্ত নম্বর ০ থেকে মোট নম্বরের মধ্যে হতে হবে।');
      return;
    }

    setBusy(true);
    try {
      const payload = {
        studentEmail: targetStudent.email,
        studentName: targetStudent.studentName,
        rollNumber: targetStudent.rollNumber ?? '',
        examTitle: resultExamTitle,
        chapterNumber: resultChapterNumber,
        examDate: resultExamDate,
        cqMarks: resultCqMarks.trim() !== '' ? Number(resultCqMarks) : undefined,
        mcqMarks: resultMcqMarks.trim() !== '' ? Number(resultMcqMarks) : undefined,
        obtainedMarks: obtainedNum,
        totalMarks: totalNum,
        highestMarks:
          resultHighestMarks.trim() !== '' ? Number(resultHighestMarks) : undefined,
        meritRank: resultMeritRank,
        remarks: resultRemarks,
      };
      if (editingResultId) {
        await updateStudentResult(editingResultId, payload);
        showToast(`${targetStudent.studentName}-এর রেজাল্ট আপডেট হয়েছে।`);
      } else {
        await publishStudentResult(payload);
        showToast(`${targetStudent.studentName}-এর ব্যক্তিগত রেজাল্ট প্রকাশিত হয়েছে।`);
      }
      resetResultForm();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save student result.');
    } finally {
      setBusy(false);
    }
  };

  const handleBulkAddStudents = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const tokens = bulkIdentifiersText
      .split(/[\n,; ]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    if (tokens.length === 0) {
      setErrorMsg('Paste at least one 11-digit mobile number or Gmail address.');
      return;
    }

    setBusy(true);
    try {
      const count = await bulkAddEnrollments(tokens);
      if (count === 0) {
        setErrorMsg('No valid mobile numbers (01XXXXXXXXX) or Gmail addresses found.');
      } else {
        setBulkIdentifiersText('');
        showToast(`${count} student account(s) approved at once.`);
      }
    } catch (err) {
      setErrorMsg(formatAdminStudioError(err, 'Bulk enrollment failed.'));
    } finally {
      setBusy(false);
    }
  };

  const hasPasswordProvider = Boolean(
    user?.providerData?.some((p) => p.providerId === 'password'),
  );

  const handleLinkPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrorMsg(null);
    try {
      await linkAdminPassword(
        newAdminPassword,
        hasPasswordProvider ? currentAdminPassword || undefined : undefined,
      );
      setCurrentAdminPassword('');
      setNewAdminPassword('');
      setShowPasswordCard(false);
      showToast(
        hasPasswordProvider
          ? 'নতুন Admin Password সফলভাবে আপডেট হয়েছে! মোবাইল নাম্বার বা Gmail দিয়ে লগইন করতে পারবেন।'
          : 'Admin Password সেট হয়েছে! এখন Gmail বা মোবাইল নাম্বার + পাসওয়ার্ড দিয়ে লগইন করতে পারবেন।',
      );
    } catch (err) {
      setErrorMsg(formatAuthError(err).message);
    } finally {
      setBusy(false);
    }
  };

  const handleSendSelfAdminResetEmail = async () => {
    if (!user?.email) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      await sendAdminPasswordReset(user.email);
      showToast(`${user.email} ঠিকানায় নতুন পাসওয়ার্ড সেট/রিসেট লিংক পাঠানো হয়েছে।`);
    } catch (err) {
      setErrorMsg(formatAuthError(err).message);
    } finally {
      setBusy(false);
    }
  };

  const handleResolveAdminReq = async (req: AdminRequest, decision: 'approved' | 'rejected') => {
    setBusy(true);
    setErrorMsg(null);
    try {
      await resolveAdminRequest(req, decision);
      showToast(
        decision === 'approved'
          ? `${req.displayName} এখন অনুমোদিত Admin হিসেবে অ্যাডমিন প্যানেলে প্রবেশ করতে পারবেন।`
          : `${req.displayName}-এর অ্যাডমিন আবেদন বাতিল করা হয়েছে।`,
      );
    } catch (err) {
      setErrorMsg(formatAdminStudioError(err, 'অ্যাডমিন অনুমোদন আপডেট করা যায়নি।'));
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveAdminReq = async (req: AdminRequest) => {
    setBusy(true);
    setErrorMsg(null);
    try {
      await removeAdminRequest(req.uid);
      showToast(`${req.displayName}-এর অ্যাডমিন আবেদন মুছে ফেলা হয়েছে।`);
    } catch (err) {
      setErrorMsg(formatAdminStudioError(err, 'অ্যাডমিন আবেদন মুছে ফেলা যায়নি।'));
    } finally {
      setBusy(false);
    }
  };

  const handleRevokeAdmin = async (target: AdminUser) => {
    setBusy(true);
    setErrorMsg(null);
    try {
      await revokeAdminAccess(target);
      showToast(`${target.displayName}-এর অ্যাডমিন অ্যাক্সেস বাতিল করা হয়েছে।`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'অ্যাডমিন অ্যাক্সেস বাতিল করা যায়নি।');
    } finally {
      setBusy(false);
    }
  };

  const pendingRequests = allRequests.filter((r) => r.status === 'pending');
  const rejectedRequests = allRequests.filter((r) => r.status === 'rejected');
  const pendingAdminRequests = allAdminRequests.filter((r) => r.status === 'pending');
  const rejectedAdminRequests = allAdminRequests.filter((r) => r.status === 'rejected');
  const activeCount = allEnrollments.filter((e) => e.status === 'active').length;
  const welcomeTheme = useMemo(
    () => getAdminWelcomeTheme(adminRecord?.displayName ?? user?.displayName, user?.email),
    [adminRecord?.displayName, user?.displayName, user?.email],
  );

  const filteredEnrollments = allEnrollments.filter((en) => {
    const q = rosterSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      (en.email ?? '').toLowerCase().includes(q) ||
      (en.phone ?? '').toLowerCase().includes(q) ||
      (en.studentName ?? '').toLowerCase().includes(q) ||
      (en.rollNumber ?? '').toLowerCase().includes(q) ||
      (en.college ?? '').toLowerCase().includes(q)
    );
  });

  const filteredResults = allResults.filter((r) => {
    const q = resultSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      r.studentName.toLowerCase().includes(q) ||
      r.studentEmail.toLowerCase().includes(q) ||
      (r.rollNumber ?? '').toLowerCase().includes(q) ||
      r.examTitle.toLowerCase().includes(q)
    );
  });

  const inputClass =
    'w-full px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 bg-[#0C0E13] border border-[#2E3442] rounded-lg focus:outline-none focus:border-sky-400';

  return (
    <div className="space-y-8">
      {/* Celebratory Personalized Admin Welcome Stage */}
      <motion.div
        initial={{ opacity: 0, y: 12, scale: 0.988 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className={`relative overflow-hidden rounded-2xl border ${welcomeTheme.accentBorderClass} ${welcomeTheme.surfaceClass} p-6 sm:p-8`}
      >
        {welcomeTheme.kind === 'king' && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-amber-300/90 to-transparent"
          />
        )}

        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-12 w-56 h-56 opacity-20"
        >
          {welcomeTheme.kind === 'king' ? (
            <svg viewBox="0 0 200 200" className="w-full h-full text-amber-300">
              <circle
                cx="100"
                cy="100"
                r="82"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.2"
                strokeDasharray="4 6"
              />
              <circle
                cx="100"
                cy="100"
                r="62"
                fill="none"
                stroke="currentColor"
                strokeWidth="1"
              />
              <path
                d="M62 124 L56 80 L82 98 L100 66 L118 98 L144 80 L138 124 Z"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              <line
                x1="62"
                y1="133"
                x2="138"
                y2="133"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <circle cx="100" cy="59" r="3.5" fill="currentColor" />
              <circle cx="54" cy="74" r="2.8" fill="currentColor" />
              <circle cx="146" cy="74" r="2.8" fill="currentColor" />
            </svg>
          ) : (
            <svg viewBox="0 0 200 200" className="w-full h-full">
              <circle
                cx="100"
                cy="100"
                r="76"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.2"
                strokeDasharray="6 6"
                className={welcomeTheme.kickerColorClass}
              />
              <ellipse
                cx="100"
                cy="100"
                rx="92"
                ry="34"
                transform="rotate(-24 100 100)"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.2"
                className={welcomeTheme.kickerColorClass}
              />
              <ellipse
                cx="100"
                cy="100"
                rx="92"
                ry="34"
                transform="rotate(24 100 100)"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.2"
                className={welcomeTheme.kickerColorClass}
              />
            </svg>
          )}
        </div>

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-start gap-4 sm:gap-5">
            <motion.div
              initial={{ rotate: -10, scale: 0.85 }}
              animate={{ rotate: 0, scale: 1 }}
              transition={{ duration: 0.55, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
              className={`relative w-14 h-14 sm:w-16 sm:h-16 rounded-2xl border flex items-center justify-center shrink-0 ${welcomeTheme.crestBgClass}`}
            >
              {welcomeTheme.kind === 'king' && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -inset-1 rounded-2xl border border-amber-300/35 animate-pulse"
                />
              )}
              {welcomeTheme.kind === 'creator' && <Sparkles className="w-7 h-7 sm:w-8 sm:h-8" />}
              {welcomeTheme.kind === 'physics' && <Atom className="w-7 h-7 sm:w-8 sm:h-8" />}
              {welcomeTheme.kind === 'king' && <Crown className="w-7 h-7 sm:w-8 sm:h-8" />}
              {welcomeTheme.kind === 'luminary' && <Star className="w-7 h-7 sm:w-8 sm:h-8" />}
              {welcomeTheme.kind === 'greatest' && <Award className="w-7 h-7 sm:w-8 sm:h-8" />}
              {welcomeTheme.kind === 'package' && <Package className="w-7 h-7 sm:w-8 sm:h-8" />}
              {welcomeTheme.kind === 'member' && <ShieldCheck className="w-7 h-7 sm:w-8 sm:h-8" />}
            </motion.div>

            <div className="space-y-1.5 min-w-0">
              <div
                className={`text-[11px] sm:text-xs font-semibold tracking-wider uppercase ${welcomeTheme.kickerColorClass}`}
              >
                {welcomeTheme.kicker}
              </div>
              <h1
                className={`font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-balance ${welcomeTheme.titleGradientClass}`}
              >
                {welcomeTheme.greeting}
              </h1>
              <p className="text-xs sm:text-sm text-slate-200/90 max-w-2xl leading-relaxed">
                {welcomeTheme.subline}
              </p>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-xs text-slate-300">
                <span className="font-semibold text-white">{welcomeTheme.roleLabel}</span>
                {adminRecord?.phone && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono text-sky-300">{adminRecord.phone}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {isBootstrapAdmin && pendingAdminRequests.length > 0 && (
              <button
                type="button"
                onClick={() => setTab('admins')}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-950 bg-amber-300 hover:bg-amber-200 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
              >
                <Users className="w-4 h-4" />
                <span>অপেক্ষমাণ অ্যাডমিন ({pendingAdminRequests.length}) অনুমোদন করুন</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowPasswordCard((s) => !s)}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-100 bg-[#0C0E13]/85 border border-white/15 hover:border-sky-400/70 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
            >
              <KeyRound className="w-3.5 h-3.5 text-sky-300" />
              <span>
                {hasPasswordProvider ? 'নতুন পাসওয়ার্ড সেট / পরিবর্তন' : 'পাসওয়ার্ড সেট করুন'}
              </span>
            </button>
          </div>
        </div>
      </motion.div>

      {/* Alert strip when owner has pending admin registrations to review */}
      {isBootstrapAdmin && pendingAdminRequests.length > 0 && tab !== 'admins' && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-amber-950/35 border border-amber-500/40 text-xs text-amber-100">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-4 h-4 text-amber-300 shrink-0" />
            <span>
              <strong>{pendingAdminRequests.length} জন</strong> নতুন অ্যাডমিন রেজিস্ট্রেশন অনুমোদনের অপেক্ষায় আছে। যাচাই করে অনুমোদন দিলে তারা অ্যাডমিন প্যানেলে প্রবেশ করতে পারবেন।
            </span>
          </div>
          <button
            type="button"
            onClick={() => setTab('admins')}
            className="px-3.5 py-1.5 text-xs font-semibold text-slate-950 bg-amber-300 hover:bg-amber-200 rounded-lg transition-colors cursor-pointer self-start sm:self-auto shrink-0"
          >
            অনুমোদন দেখুন
          </button>
        </div>
      )}

      {/* Compact Admin-Only Panel Roster (Never visible to students) */}
      <div className="bg-[#151922] border border-[#262B36] rounded-xl p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
            <Users className="w-3.5 h-3.5 text-sky-300 shrink-0" />
            <span>
              অ্যাডমিন প্যানেলে আছেন ({allAdmins.length > 0 ? allAdmins.length : 1} জন)
            </span>
          </div>
          <span className="text-[11px] text-slate-400">
            শুধুমাত্র অনুমোদিত অ্যাডমিনদের জন্য দৃশ্যমান
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {(allAdmins.length > 0
            ? allAdmins
            : user
              ? [
                  {
                    uid: user.uid,
                    email: user.email ?? '',
                    displayName: adminRecord?.displayName || user.displayName || 'Admin',
                  } as AdminUser,
                ]
              : []
          ).map((adm) => {
            const admTheme = getAdminWelcomeTheme(adm.displayName, adm.email);
            const isSelf = adm.uid === user?.uid;
            return (
              <div
                key={adm.uid}
                className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg bg-[#0C0E13] border ${
                  isSelf ? 'border-sky-500/45' : 'border-[#232834]'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`w-7 h-7 rounded-md border flex items-center justify-center shrink-0 ${admTheme.crestBgClass}`}
                  >
                    {admTheme.kind === 'creator' && <Sparkles className="w-3.5 h-3.5" />}
                    {admTheme.kind === 'physics' && <Atom className="w-3.5 h-3.5" />}
                    {admTheme.kind === 'king' && <Crown className="w-3.5 h-3.5" />}
                    {admTheme.kind === 'luminary' && <Star className="w-3.5 h-3.5" />}
                    {admTheme.kind === 'greatest' && <Award className="w-3.5 h-3.5" />}
                    {admTheme.kind === 'package' && <Package className="w-3.5 h-3.5" />}
                    {admTheme.kind === 'member' && <ShieldCheck className="w-3.5 h-3.5" />}
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-100 truncate">
                      {adm.displayName}
                      {isSelf ? ' (আপনি)' : ''}
                    </div>
                  </div>
                </div>
                <span
                  className={`text-[11px] font-semibold whitespace-nowrap shrink-0 ${admTheme.kickerColorClass}`}
                >
                  {admTheme.greeting}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Quick Summary Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border border-[#262B36] rounded-xl bg-[#181C24] overflow-hidden">
        <div className="p-5 border-r border-b lg:border-b-0 border-[#262B36]">
          <div className="text-xs text-slate-400 mb-1">Recorded Lectures</div>
          <div className="font-mono text-2xl font-semibold tabular-nums text-purple-300">
            {classes.length}
          </div>
        </div>
        <div className="p-5 lg:border-r border-b lg:border-b-0 border-[#262B36]">
          <div className="text-xs text-slate-400 mb-1">Active Batch Students</div>
          <div className="font-mono text-2xl font-semibold tabular-nums text-green-400">
            {activeCount}
          </div>
        </div>
        <button
          type="button"
          onClick={() => setTab('pending')}
          className="p-5 border-r border-[#262B36] text-left hover:bg-pink-950/20 transition-colors cursor-pointer"
        >
          <div className="text-xs text-slate-400 mb-1">Pending Student Approvals</div>
          <div className="font-mono text-2xl font-semibold tabular-nums text-pink-300">
            {pendingRequests.length}
          </div>
        </button>
        <div className="p-5">
          <div className="text-xs text-slate-400 mb-1">Published Notices</div>
          <div className="font-mono text-2xl font-semibold tabular-nums text-sky-300">
            {notices.length}
          </div>
        </div>
      </div>

      {/* Studio Sub-navigation & Actions */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-[#262B36]">
        <div className="inline-flex items-center gap-1 p-1 bg-[#181C24] border border-[#262B36] rounded-lg self-start overflow-x-auto max-w-full">
          <button
            type="button"
            onClick={() => setTab('classes')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'classes'
                ? 'bg-sky-400 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Upload &amp; Edit Classes ({classes.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('notices')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'notices'
                ? 'bg-sky-400 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Notices ({notices.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('pending')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'pending'
                ? 'bg-pink-500 text-white'
                : pendingRequests.length > 0
                  ? 'text-pink-300 hover:text-pink-200'
                  : 'text-slate-300 hover:text-white'
            }`}
          >
            Pending Students ({pendingRequests.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('students')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'students'
                ? 'bg-sky-400 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Students &amp; Profiles ({allEnrollments.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('results')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'results'
                ? 'bg-sky-400 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Individual Results ({allResults.length})
          </button>
          {isBootstrapAdmin && (
            <button
              type="button"
              onClick={() => setTab('admins')}
              className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'admins'
                  ? 'bg-amber-300 text-slate-950'
                  : pendingAdminRequests.length > 0
                    ? 'text-amber-300 hover:text-amber-200'
                    : 'text-slate-300 hover:text-white'
              }`}
            >
              অ্যাডমিন টিম ({allAdmins.length})
              {pendingAdminRequests.length > 0 ? ` · ${pendingAdminRequests.length} Pending` : ''}
            </button>
          )}
        </div>
      </div>

      {showPasswordCard && (
        <form
          onSubmit={handleLinkPassword}
          className="bg-[#181C24] border border-sky-800 rounded-xl p-5 space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <div className="text-sm font-semibold text-slate-100">
                {hasPasswordProvider
                  ? `${user?.email}-এর পাসওয়ার্ড আপডেট করুন`
                  : `${user?.email}-এ নতুন পাসওয়ার্ড সেট করুন`}
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                নতুন পাসওয়ার্ড সেট করলে Gmail অথবা মোবাইল নাম্বার দিয়ে সরাসরি অ্যাডমিন লগইন করতে পারবেন।
              </p>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleSendSelfAdminResetEmail()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold text-sky-300 bg-sky-950/50 border border-sky-800 hover:bg-sky-900/50 rounded-lg transition-colors cursor-pointer self-start"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Gmail-এ রিসেট লিংক পাঠান</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-2xl">
            {hasPasswordProvider && (
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">
                  বর্তমান পাসওয়ার্ড (প্রয়োজনে দিন)
                </label>
                <input
                  type="password"
                  placeholder="আগের পাসওয়ার্ড থাকলে দিন"
                  value={currentAdminPassword}
                  onChange={(e) => setCurrentAdminPassword(e.target.value)}
                  className="w-full px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 bg-[#0C0E13] border border-[#2E3442] rounded-lg focus:outline-none focus:border-sky-400"
                />
              </div>
            )}
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">
                নতুন পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)
              </label>
              <div className="relative">
                <input
                  type={showNewAdminPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  placeholder="নতুন পাসওয়ার্ড লিখুন"
                  value={newAdminPassword}
                  onChange={(e) => setNewAdminPassword(e.target.value)}
                  className="w-full pl-3 pr-10 py-2 text-sm text-slate-100 placeholder:text-slate-500 bg-[#0C0E13] border border-[#2E3442] rounded-lg focus:outline-none focus:border-sky-400"
                />
                <button
                  type="button"
                  onClick={() => setShowNewAdminPassword((prev) => !prev)}
                  aria-label={showNewAdminPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-100 transition-colors cursor-pointer"
                >
                  {showNewAdminPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={busy}
              className="px-4 py-2 text-xs font-semibold text-slate-950 bg-sky-400 hover:bg-sky-300 disabled:opacity-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              {hasPasswordProvider ? 'নতুন পাসওয়ার্ড সেভ করুন' : 'Admin Password সেভ করুন'}
            </button>
            <button
              type="button"
              onClick={() => setShowPasswordCard(false)}
              className="px-3 py-2 text-xs text-slate-400 hover:text-slate-100 cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {statusMessage && (
        <div className="flex items-center gap-2.5 p-3.5 rounded-lg bg-green-950/60 border border-green-700 text-green-200 text-xs font-medium">
          <CheckCircle2 className="w-4 h-4 text-green-400 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {errorMsg && (
        <div className="flex items-center gap-2.5 p-3.5 rounded-lg bg-[#CBD5E1]/10 border border-[#CBD5E1]/30 text-[#E2E8F0] text-xs font-medium">
          <XCircle className="w-4 h-4 text-[#CBD5E1] shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Tab 1: Recorded Classes */}
      {tab === 'classes' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form
            onSubmit={handleSaveClass}
            className="lg:col-span-5 bg-[#181C24] border border-[#262B36] rounded-xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-slate-50">
                {editingClassId ? 'Edit Recorded Lecture' : 'Upload Recorded Lecture'}
              </h3>
              {editingClassId && (
                <button
                  type="button"
                  onClick={resetClassForm}
                  className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-slate-100 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Cancel Edit</span>
                </button>
              )}
            </div>
            <p className="text-xs text-slate-400">
              Upload your video to YouTube (Unlisted) or Google Drive and paste the link below—zero hosting cost.
            </p>

            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2">
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Chapter (1st Paper)
                </label>
                <select
                  value={chapterNum}
                  onChange={(e) => setChapterNum(Number(e.target.value))}
                  className="w-full px-3 py-2 text-xs text-slate-100 bg-[#0C0E13] border border-[#2E3442] rounded-lg focus:outline-none focus:border-sky-400"
                >
                  {HSC28_PHYSICS_CHAPTERS.map((ch) => (
                    <option key={ch.number} value={ch.number}>
                      Ch {ch.number}: {ch.titleEn}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Lecture #
                </label>
                <input
                  type="number"
                  min={1}
                  max={200}
                  value={lectureNum}
                  onChange={(e) => setLectureNum(Number(e.target.value))}
                  className="w-full px-3 py-2 text-xs font-mono text-slate-100 bg-[#0C0E13] border border-[#2E3442] rounded-lg focus:outline-none focus:border-sky-400"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Lecture Title
              </label>
              <input
                type="text"
                required
                maxLength={140}
                placeholder="e.g. River-Boat & Rain-Umbrella Vectors"
                value={classTitle}
                onChange={(e) => setClassTitle(e.target.value)}
                className={inputClass}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Duration
                </label>
                <input
                  type="text"
                  maxLength={24}
                  placeholder="55:20"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  className={`${inputClass} font-mono`}
                />
              </div>
              <div className="flex items-end pb-1.5">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isFreePreview}
                    onChange={(e) => setIsFreePreview(e.target.checked)}
                    className="rounded border-slate-600 accent-[#A855F7]"
                  />
                  <span>Allow Free Preview</span>
                </label>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Video URL (YouTube Unlisted / Google Drive / Vimeo)
              </label>
              <input
                type="url"
                required
                maxLength={400}
                placeholder="https://www.youtube.com/watch?v=..."
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono text-slate-100 placeholder:text-slate-500 bg-[#0C0E13] border border-[#2E3442] rounded-lg focus:outline-none focus:border-sky-400"
              />
            </div>

            {liveVideoPreview && (
              <div className="rounded-lg overflow-hidden border border-[#262B36] bg-black">
                <div className="px-3 py-1.5 text-[11px] font-mono text-slate-300 border-b border-[#262B36]">
                  Live Preview · {liveVideoPreview.providerLabel}
                </div>
                <div className="aspect-video">
                  {liveVideoPreview.kind === 'video' ? (
                    <video src={liveVideoPreview.src} controls className="w-full h-full" />
                  ) : (
                    <iframe
                      src={liveVideoPreview.src}
                      title="Admin stream preview"
                      className="w-full h-full border-0"
                    />
                  )}
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Handwritten Board Note PDF URL (Optional)
              </label>
              <input
                type="url"
                maxLength={400}
                placeholder="https://drive.google.com/file/d/..."
                value={noteUrl}
                onChange={(e) => setNoteUrl(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono text-slate-100 placeholder:text-slate-500 bg-[#0C0E13] border border-[#2E3442] rounded-lg focus:outline-none focus:border-sky-400"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Topic Summary
              </label>
              <textarea
                rows={3}
                maxLength={600}
                placeholder="Key derivations, CQ types, or homework sheet instructions..."
                value={classDesc}
                onChange={(e) => setClassDesc(e.target.value)}
                className={inputClass}
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-purple-600 hover:bg-purple-500 disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{editingClassId ? 'Save Lecture Changes' : 'Publish Recorded Class'}</span>
            </button>
          </form>

          <div className="lg:col-span-7 bg-[#181C24] border border-[#262B36] rounded-xl divide-y divide-[#262B36]">
            <div className="p-5 flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-slate-50">
                Published Lecture Library
              </h3>
              <span className="text-xs font-mono text-purple-300 tabular-nums">
                {classes.length} items
              </span>
            </div>
            {classes.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-400">
                No recorded classes published yet. Upload your first lecture using the form on the left.
              </div>
            ) : (
              classes.map((lec) => (
                <div key={lec.id} className="p-5 flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 mb-1">
                      <span className="font-mono font-semibold text-sky-300">
                        Ch {lec.chapterNumber} · Lec {String(lec.lectureNumber).padStart(2, '0')}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{lec.duration}</span>
                      <span aria-hidden="true">·</span>
                      <span className={lec.isFreePreview ? 'text-green-300' : 'text-pink-300'}>
                        {lec.isFreePreview ? 'Free Preview' : 'Batch Vault'}
                      </span>
                    </div>
                    <div className="font-semibold text-sm text-slate-100">{lec.title}</div>
                    {lec.description && (
                      <p className="text-xs text-slate-400 mt-1 line-clamp-2">{lec.description}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => void handleEditClassClick(lec)}
                      className="p-2 text-slate-400 hover:text-sky-300 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
                      title="Edit lecture"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void removeRecordedClass(lec.id)}
                      className="p-2 text-slate-400 hover:text-[#E2E8F0] rounded-lg hover:bg-[#CBD5E1]/15 transition-colors cursor-pointer"
                      title="Delete lecture"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Tab 2: Notice Board */}
      {tab === 'notices' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form
            onSubmit={handleSaveNotice}
            className="lg:col-span-5 bg-[#181C24] border border-[#262B36] rounded-xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-slate-50">
                {editingNoticeId ? 'Edit Notice' : 'Post Academic Notice'}
              </h3>
              {editingNoticeId && (
                <button
                  type="button"
                  onClick={resetNoticeForm}
                  className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-slate-100 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Cancel Edit</span>
                </button>
              )}
            </div>
            <p className="text-xs text-slate-400">
              Choose whether this notice appears on the public website or strictly inside the Student Panel.
            </p>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Notice Headline
              </label>
              <input
                type="text"
                required
                maxLength={140}
                placeholder="e.g. Chapter 2 Friday CQ Exam Routine"
                value={noticeTitle}
                onChange={(e) => setNoticeTitle(e.target.value)}
                className={inputClass}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Category</label>
                <select
                  value={noticeCategory}
                  onChange={(e) => setNoticeCategory(e.target.value as NoticeCategory)}
                  className="w-full px-3 py-2 text-xs text-slate-100 bg-[#0C0E13] border border-[#2E3442] rounded-lg focus:outline-none focus:border-sky-400"
                >
                  <option value="Routine">Routine</option>
                  <option value="Exam">Exam</option>
                  <option value="Class Update">Class Update</option>
                  <option value="General">General</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Audience</label>
                <select
                  value={noticeAudience}
                  onChange={(e) => setNoticeAudience(e.target.value as NoticeAudience)}
                  className="w-full px-3 py-2 text-xs text-slate-100 bg-[#0C0E13] border border-[#2E3442] rounded-lg focus:outline-none focus:border-sky-400"
                >
                  <option value="paid">Batch Students Only</option>
                  <option value="public">Public (Landing + Portal)</option>
                </select>
              </div>
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={noticePinned}
                onChange={(e) => setNoticePinned(e.target.checked)}
                className="rounded border-slate-600 accent-[#EC4899]"
              />
              <span>Pin notice to top of board</span>
            </label>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Notice Details (ঐচ্ছিক যদি ছবি/ভিডিও দেন)
              </label>
              <textarea
                rows={3}
                maxLength={1200}
                placeholder="Write clear instructions, exam time, or classroom notes..."
                value={noticeBody}
                onChange={(e) => setNoticeBody(e.target.value)}
                className={inputClass}
              />
            </div>

            {/* Photo Attachment (Gallery Upload or URL) */}
            <div className="p-3.5 rounded-lg border border-[#262B36] bg-[#0C0E13] space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-200">
                  <ImagePlus className="w-3.5 h-3.5 text-pink-300" />
                  <span>নোটিশের ছবি (Photo)</span>
                </span>
                {noticeImageUrl && (
                  <button
                    type="button"
                    onClick={() => setNoticeImageUrl('')}
                    className="text-[11px] text-[#CBD5E1] hover:text-[#E2E8F0] cursor-pointer"
                  >
                    ছবি সরাও
                  </button>
                )}
              </div>
              <label className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-purple-200 bg-purple-950/50 hover:bg-purple-900/50 border border-purple-700/70 rounded-lg cursor-pointer transition-colors">
                <ImagePlus className="w-3.5 h-3.5" />
                <span>
                  {uploadingNoticeImage
                    ? 'ছবি প্রস্তুত হচ্ছে...'
                    : 'ফোন / গ্যালারি থেকে ছবি আপলোড করো'}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  disabled={uploadingNoticeImage || busy}
                  onChange={handleNoticePhotoUpload}
                  className="hidden"
                />
              </label>
              <input
                type="url"
                placeholder="অথবা ছবির https:// লিংক দিন (Google Drive / Direct)"
                value={noticeImageUrl.startsWith('data:image/') ? '' : noticeImageUrl}
                onChange={(e) => setNoticeImageUrl(e.target.value)}
                className={inputClass}
              />
            </div>

            {/* Video Attachment (YouTube / Shorts / Google Drive / MP4 / Facebook) */}
            <div className="p-3.5 rounded-lg border border-[#262B36] bg-[#0C0E13] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-200">
                  <Video className="w-3.5 h-3.5 text-sky-400" />
                  <span>নোটিশের ভিডিও (Video Link)</span>
                </span>
                {noticeVideoUrl && (
                  <button
                    type="button"
                    onClick={() => setNoticeVideoUrl('')}
                    className="text-[11px] text-[#CBD5E1] hover:text-[#E2E8F0] cursor-pointer"
                  >
                    ভিডিও সরাও
                  </button>
                )}
              </div>
              <input
                type="url"
                maxLength={500}
                placeholder="https://youtube.com/... বা Shorts / Drive / Facebook ভিডিও লিংক"
                value={noticeVideoUrl}
                onChange={(e) => setNoticeVideoUrl(e.target.value)}
                className={inputClass}
              />
              <p className="text-[11px] text-slate-400">
                YouTube, Shorts, Google Drive বা MP4 লিংক দিলে নোটিশের ভেতরেই ভিডিও চলবে।
              </p>
            </div>

            {(sanitizeNoticeImageUrl(noticeImageUrl) || sanitizeNoticeVideoUrl(noticeVideoUrl)) && (
              <div className="p-3 rounded-lg border border-[#262B36] bg-[#0A0C10]">
                <div className="text-[11px] font-mono text-slate-400 mb-1">
                  মিডিয়া প্রিভিউ
                </div>
                <NoticeMediaViewer
                  title={noticeTitle || 'Notice Preview'}
                  imageUrl={noticeImageUrl}
                  videoUrl={noticeVideoUrl}
                  compact
                />
              </div>
            )}

            <button
              type="submit"
              disabled={busy || uploadingNoticeImage}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-purple-600 hover:bg-purple-500 disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{editingNoticeId ? 'Save Notice Changes' : 'Publish Notice'}</span>
            </button>
          </form>

          <div className="lg:col-span-7 bg-[#181C24] border border-[#262B36] rounded-xl divide-y divide-[#262B36]">
            <div className="p-5 flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-slate-50">
                Active Notices
              </h3>
              <span className="text-xs font-mono text-sky-300 tabular-nums">
                {notices.length} notices
              </span>
            </div>
            {notices.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-400">
                No notices posted yet.
              </div>
            ) : (
              notices.map((n) => (
                <div key={n.id} className="p-5 flex items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 mb-1">
                      <span className="font-semibold text-sky-300">{n.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{n.audience === 'paid' ? 'Batch Private' : 'Public'}</span>
                      {n.pinned && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#CBD5E1] font-semibold">Pinned</span>
                        </>
                      )}
                      {n.imageUrl && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-pink-300 font-medium">Photo</span>
                        </>
                      )}
                      {n.videoUrl && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-sky-300 font-medium">Video</span>
                        </>
                      )}
                    </div>
                    <div className="font-semibold text-sm text-slate-100">{n.title}</div>
                    {n.body && <p className="text-xs text-slate-400 mt-1">{n.body}</p>}
                    <NoticeMediaViewer
                      title={n.title}
                      imageUrl={n.imageUrl}
                      videoUrl={n.videoUrl}
                      compact
                    />
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleEditNoticeClick(n)}
                      className="p-2 text-slate-400 hover:text-sky-300 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
                      title="Edit notice"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void removeNotice(n.id)}
                      className="p-2 text-slate-400 hover:text-[#E2E8F0] rounded-lg hover:bg-[#CBD5E1]/15 transition-colors cursor-pointer"
                      title="Delete notice"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Dedicated Tab: Pending Student Registrations */}
      {tab === 'pending' && (
        <div className="space-y-6">
          {statusMessage && (
            <div className="flex items-center gap-2 p-3.5 rounded-xl bg-green-950/60 border border-green-700 text-green-200 text-xs font-medium">
              <CheckCircle2 className="w-4 h-4 text-green-400 shrink-0" />
              <span>{statusMessage}</span>
            </div>
          )}

          {errorMsg && (
            <div className="flex items-center gap-2 p-3.5 rounded-xl bg-rose-950/50 border border-rose-500/40 text-rose-200 text-xs font-medium">
              <XCircle className="w-4 h-4 text-rose-300 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="bg-[#181C24] border border-pink-700/60 rounded-xl overflow-hidden">
            <div className="px-6 py-4 bg-pink-950/25 border-b border-pink-800/50 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-pink-300" />
                <h3 className="font-display text-base font-bold text-slate-50">
                  Pending Student Registrations ({pendingRequests.length})
                </h3>
              </div>
              <span className="text-xs text-pink-300">
                Approve করলে শিক্ষার্থী সাথে সাথেই মোবাইল/Gmail + Password দিয়ে ঢুকতে পারবে
              </span>
            </div>

            {pendingRequests.length === 0 ? (
              <div className="p-10 text-center space-y-2">
                <p className="text-sm font-medium text-slate-200">
                  এখন কোনো Pending Student আবেদন নেই।
                </p>
                <p className="text-xs text-slate-400">
                  নতুন কোনো শিক্ষার্থী রেজিস্ট্রেশন করলে বা অনুমোদন চাইলে এখানে দেখতে পাবেন।
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#262B36]">
                {pendingRequests.map((req) => (
                  <div
                    key={req.uid}
                    className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="text-sm font-semibold text-slate-100">
                        {req.studentName}{' '}
                        {req.phone && (
                          <span className="font-mono text-xs font-semibold text-sky-300 ml-1">
                            {req.phone}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-400 flex flex-wrap items-center gap-2">
                        {!isStudentPhoneEmail(req.email) && (
                          <>
                            <span className="font-mono text-purple-300">{req.email}</span>
                            <span aria-hidden="true">·</span>
                          </>
                        )}
                        <span>{req.college || 'HSC Batch'}</span>
                        {req.transactionId && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-semibold text-purple-300">
                              {req.paymentMethod || 'Reference'}: {req.transactionId}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleResolveStudentRequest(req, 'approved')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-950 bg-green-400 hover:bg-green-300 disabled:opacity-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <UserCheck className="w-3.5 h-3.5" />
                        <span>Approve Student</span>
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleResolveStudentRequest(req, 'rejected')}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#D8DEE9] bg-[#CBD5E1]/10 border border-[#CBD5E1]/30 hover:bg-[#CBD5E1]/20 disabled:opacity-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <UserX className="w-3.5 h-3.5" />
                        <span>Reject</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {rejectedRequests.length > 0 && (
            <div className="bg-[#181C24] border border-[#262B36] rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-[#262B36] flex items-center justify-between gap-2">
                <h3 className="font-display text-sm font-bold text-slate-300">
                  Rejected Registrations ({rejectedRequests.length})
                </h3>
                <span className="text-[11px] text-slate-500">
                  প্রয়োজনে আবার Approve করতে পারবেন
                </span>
              </div>
              <div className="divide-y divide-[#262B36]">
                {rejectedRequests.map((req) => (
                  <div
                    key={req.uid}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-0.5 min-w-0">
                      <div className="text-sm font-medium text-slate-200">
                        {req.studentName}{' '}
                        {req.phone && (
                          <span className="font-mono text-xs text-slate-400 ml-1">
                            {req.phone}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
                        {!isStudentPhoneEmail(req.email) && (
                          <span className="font-mono">{req.email}</span>
                        )}
                        {req.college && <span>{req.college}</span>}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 self-start sm:self-auto">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleResolveStudentRequest(req, 'approved')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-950 bg-green-400 hover:bg-green-300 disabled:opacity-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <UserCheck className="w-3.5 h-3.5" />
                        <span>Re-Approve</span>
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleRemoveStudentRequest(req)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-rose-200 bg-rose-950/50 border border-rose-500/40 hover:bg-rose-900/60 disabled:opacity-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>মুছে ফেলুন</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Students & Profiles */}
      {tab === 'students' && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Pre-Approve Student (Mobile Number, Gmail, or Bulk List) */}
            <div className="lg:col-span-5 bg-[#181C24] border border-[#262B36] rounded-xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-lg font-bold text-slate-50">
                  Pre-Approve Student
                </h3>
                <div className="inline-flex items-center gap-1 p-0.5 bg-[#0C0E13] border border-[#262B36] rounded-md">
                  <button
                    type="button"
                    onClick={() => {
                      setErrorMsg(null);
                      setStudentAddMode('mobile');
                    }}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded transition-colors cursor-pointer ${
                      studentAddMode === 'mobile'
                        ? 'bg-sky-400 text-slate-950'
                        : 'text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    <Phone className="w-3 h-3" />
                    <span>Mobile Number</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setErrorMsg(null);
                      setStudentAddMode('gmail');
                    }}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded transition-colors cursor-pointer ${
                      studentAddMode === 'gmail'
                        ? 'bg-purple-500 text-white'
                        : 'text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    <Mail className="w-3 h-3" />
                    <span>Gmail</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setErrorMsg(null);
                      setStudentAddMode('bulk');
                    }}
                    className={`px-2.5 py-1 text-[11px] font-semibold rounded transition-colors cursor-pointer ${
                      studentAddMode === 'bulk'
                        ? 'bg-sky-400 text-slate-950'
                        : 'text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    Bulk List
                  </button>
                </div>
              </div>

              {statusMessage && (
                <div className="flex items-center gap-2 p-3 rounded-lg bg-green-950/60 border border-green-700 text-green-200 text-xs font-medium">
                  <CheckCircle2 className="w-4 h-4 text-green-400 shrink-0" />
                  <span>{statusMessage}</span>
                </div>
              )}

              {errorMsg && (
                <div className="flex items-center gap-2 p-3 rounded-lg bg-rose-950/50 border border-rose-500/40 text-rose-200 text-xs font-medium">
                  <XCircle className="w-4 h-4 text-rose-300 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {studentAddMode !== 'bulk' ? (
                <form onSubmit={handleAddStudent} className="space-y-4">
                  <p className="text-xs text-slate-400">
                    {studentAddMode === 'mobile'
                      ? "শিক্ষার্থীর ১১ ডিজিটের মোবাইল নাম্বার দিয়ে ব্যাচে যুক্ত করুন।"
                      : "শিক্ষার্থীর আসল Gmail ঠিকানা দিয়ে ব্যাচে যুক্ত করুন।"}
                  </p>

                  {studentAddMode === 'mobile' ? (
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1">
                        11-Digit Mobile Number <span className="text-pink-400">*</span>
                      </label>
                      <div className="relative">
                        <Phone className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="tel"
                          required
                          maxLength={24}
                          placeholder="01712345678"
                          value={studentMobileInput}
                          onChange={(e) => setStudentMobileInput(e.target.value)}
                          className={`${inputClass} pl-9 font-mono`}
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-300 mb-1">
                          Student Gmail Address <span className="text-pink-400">*</span>
                        </label>
                        <div className="relative">
                          <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="email"
                            required
                            maxLength={128}
                            placeholder="student@gmail.com"
                            value={studentGmailInput}
                            onChange={(e) => setStudentGmailInput(e.target.value)}
                            className={`${inputClass} pl-9 font-mono`}
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-300 mb-1">
                          Mobile Number (Optional)
                        </label>
                        <div className="relative">
                          <Phone className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="tel"
                            maxLength={24}
                            placeholder="01XXXXXXXXX"
                            value={studentGmailPhoneInput}
                            onChange={(e) => setStudentGmailPhoneInput(e.target.value)}
                            className={`${inputClass} pl-9 font-mono`}
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">
                      Student Full Name <span className="text-pink-400">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={100}
                      placeholder="e.g. Nafis Rahman"
                      value={studentName}
                      onChange={(e) => setStudentName(e.target.value)}
                      className={inputClass}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1">
                        Batch Roll (Optional)
                      </label>
                      <input
                        type="text"
                        maxLength={32}
                        placeholder="HSC28-042"
                        value={studentRoll}
                        onChange={(e) => setStudentRoll(e.target.value)}
                        className="w-full px-3 py-2 text-xs font-mono text-slate-100 placeholder:text-slate-500 bg-[#0C0E13] border border-[#2E3442] rounded-lg focus:outline-none focus:border-sky-400"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1">
                        College (Optional)
                      </label>
                      <input
                        type="text"
                        maxLength={120}
                        placeholder="Chattogram College"
                        value={studentCollege}
                        onChange={(e) => setStudentCollege(e.target.value)}
                        className="w-full px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 bg-[#0C0E13] border border-[#2E3442] rounded-lg focus:outline-none focus:border-sky-400"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1">
                        Batch Time / Section
                      </label>
                      <input
                        type="text"
                        maxLength={80}
                        placeholder="Sat-Mon-Wed 4:00 PM"
                        value={studentSectionTime}
                        onChange={(e) => setStudentSectionTime(e.target.value)}
                        className="w-full px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 bg-[#0C0E13] border border-[#2E3442] rounded-lg focus:outline-none focus:border-sky-400"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1">
                        Guardian Phone
                      </label>
                      <input
                        type="tel"
                        maxLength={24}
                        placeholder="01XXXXXXXXX"
                        value={studentGuardianPhone}
                        onChange={(e) => setStudentGuardianPhone(e.target.value)}
                        className="w-full px-3 py-2 text-xs font-mono text-slate-100 placeholder:text-slate-500 bg-[#0C0E13] border border-[#2E3442] rounded-lg focus:outline-none focus:border-sky-400"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-slate-950 bg-green-400 hover:bg-green-300 disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
                  >
                    <UserCheck className="w-4 h-4" />
                    <span>Approve &amp; Grant Access</span>
                  </button>
                </form>
              ) : (
                <form onSubmit={handleBulkAddStudents} className="space-y-4">
                  <p className="text-xs text-slate-400">
                    Paste multiple 11-digit mobile numbers or Gmail addresses (separated by commas or new lines) to approve everyone at once.
                  </p>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">
                      Mobile Numbers or Gmails
                    </label>
                    <textarea
                      rows={6}
                      required
                      placeholder={'01712345678\n01812345678\nstudent@gmail.com'}
                      value={bulkIdentifiersText}
                      onChange={(e) => setBulkIdentifiersText(e.target.value)}
                      className="w-full px-3 py-2 text-xs font-mono text-slate-100 placeholder:text-slate-500 bg-[#0C0E13] border border-[#2E3442] rounded-lg focus:outline-none focus:border-sky-400"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-slate-950 bg-green-400 hover:bg-green-300 disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
                  >
                    <Users className="w-4 h-4" />
                    <span>Approve All Students</span>
                  </button>
                </form>
              )}
            </div>

            {/* Enrolled Students Roster */}
            <div className="lg:col-span-7 bg-[#181C24] border border-[#262B36] rounded-xl overflow-hidden">
              <div className="p-5 border-b border-[#262B36] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h3 className="font-display text-lg font-bold text-slate-50">
                  Approved Batch Students ({filteredEnrollments.length})
                </h3>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search phone, roll, college or name..."
                    value={rosterSearch}
                    onChange={(e) => setRosterSearch(e.target.value)}
                    className="pl-8 pr-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 bg-[#0C0E13] border border-[#2E3442] rounded-lg focus:outline-none focus:border-sky-400"
                  />
                </div>
              </div>

              <div className="divide-y divide-[#262B36]">
                {filteredEnrollments.length === 0 ? (
                  <div className="p-10 text-center text-sm text-slate-400">
                    No approved students found.
                  </div>
                ) : (
                  filteredEnrollments.map((en) => {
                    const displayHandle = en.phone || extractPhoneFromAuthEmail(en.email);
                    const isEditingThis = editingStudentEmail === en.email;
                    return (
                      <div key={en.email} className="p-5 space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 mb-1">
                              <span
                                className={`inline-flex items-center gap-1 font-semibold ${
                                  en.status === 'active' ? 'text-green-400' : 'text-[#CBD5E1]'
                                }`}
                              >
                                {en.status === 'active' ? (
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                ) : (
                                  <Video className="w-3.5 h-3.5" />
                                )}
                                <span>{en.status === 'active' ? 'Active' : 'Suspended'}</span>
                              </span>
                              {en.rollNumber && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-mono text-purple-300">{en.rollNumber}</span>
                                </>
                              )}
                              {en.college && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span>{en.college}</span>
                                </>
                              )}
                              {en.sectionTime && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="text-sky-300">{en.sectionTime}</span>
                                </>
                              )}
                            </div>
                            <div className="text-sm font-semibold text-slate-100 truncate">
                              {en.studentName}
                            </div>
                            <div className="text-xs text-slate-400 flex flex-wrap items-center gap-x-2 gap-y-1 mt-1 font-mono">
                              <span>{displayHandle}</span>
                              <span aria-hidden="true">·</span>
                              {isStudentPhoneEmail(en.email) ? (
                                <span className="inline-flex items-center gap-1 text-[11px] font-sans text-pink-300 font-medium">
                                  <Mail className="w-3 h-3 shrink-0" />
                                  <span>Gmail যুক্ত নেই (Edit Profile চাপুন)</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-[11px] text-sky-300 font-medium">
                                  <Mail className="w-3 h-3 shrink-0" />
                                  <span>{en.email}</span>
                                </span>
                              )}
                              {en.guardianPhone ? ` · Guardian: ${en.guardianPhone}` : ''}
                              {en.sscGpa ? ` · SSC: ${en.sscGpa}` : ''}
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleOpenGiveResultForStudent(en)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-white bg-pink-500 hover:bg-pink-400 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                              title="Publish individual exam result"
                            >
                              <Award className="w-3.5 h-3.5" />
                              <span>Give Result</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                isEditingThis
                                  ? setEditingStudentEmail(null)
                                  : openStudentProfileEditor(en)
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium border border-[#2E3442] rounded-lg hover:border-sky-400 text-sky-300 bg-[#0C0E13] transition-colors cursor-pointer whitespace-nowrap"
                            >
                              <Pencil className="w-3 h-3" />
                              <span>{isEditingThis ? 'Close' : 'Edit Profile'}</span>
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleToggleStudentStatus(en)}
                              className="px-2.5 py-1.5 text-xs font-medium border border-[#2E3442] rounded-lg hover:border-purple-400/60 text-slate-200 bg-[#0C0E13] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
                            >
                              {en.status === 'active' ? 'Suspend' : 'Activate'}
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleRemoveEnrollment(en)}
                              className="p-1.5 text-slate-400 hover:text-[#E2E8F0] disabled:opacity-50 rounded-lg hover:bg-[#CBD5E1]/15 transition-colors cursor-pointer"
                              title="Remove student"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        {isEditingThis && (
                          <form
                            onSubmit={(e) => void handleSaveStudentProfileEdit(e, en)}
                            className="p-4 rounded-xl border border-[#2E3442] bg-[#0C0E13] space-y-3"
                          >
                            <div className="text-xs font-semibold text-sky-300">
                              Edit Complete Student Profile ({displayHandle})
                            </div>

                            <div className="p-3 bg-sky-950/25 border border-sky-800/60 rounded-xl space-y-1.5">
                              <label className="block text-[11px] font-semibold text-sky-300 flex items-center gap-1.5">
                                <Mail className="w-3.5 h-3.5 text-sky-400" />
                                <span>Student Gmail (শিক্ষার্থীর আসল Gmail)</span>
                              </label>
                              <input
                                type="email"
                                placeholder="student@gmail.com"
                                value={editStudentGmail}
                                onChange={(e) => setEditStudentGmail(e.target.value)}
                                className={`${inputClass} font-mono`}
                              />
                              <p className="text-[10px] text-sky-200/90 leading-relaxed">
                                যেসব শিক্ষার্থী ভেরিফিকেশন ইমেইল পাচ্ছে না, অ্যাডমিন হিসেবে এখানে তাদের আসল Gmail বসিয়ে সেভ করুন। শিক্ষার্থী কোনো ভেরিফিকেশন বাধা ছাড়াই সরাসরি ক্লাসরুমে প্রবেশ করতে পারবে।
                              </p>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <div>
                                <label className="block text-[11px] text-slate-400 mb-1">
                                  Full Name
                                </label>
                                <input
                                  type="text"
                                  required
                                  maxLength={100}
                                  value={editStudentName}
                                  onChange={(e) => setEditStudentName(e.target.value)}
                                  className={inputClass}
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] text-slate-400 mb-1">
                                  Student Phone
                                </label>
                                <input
                                  type="tel"
                                  maxLength={24}
                                  value={editStudentPhone}
                                  onChange={(e) => setEditStudentPhone(e.target.value)}
                                  className={`${inputClass} font-mono`}
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] text-slate-400 mb-1">
                                  Batch Roll
                                </label>
                                <input
                                  type="text"
                                  maxLength={32}
                                  placeholder="HSC28-042"
                                  value={editStudentRoll}
                                  onChange={(e) => setEditStudentRoll(e.target.value)}
                                  className={`${inputClass} font-mono`}
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] text-slate-400 mb-1">
                                  Batch Time / Section
                                </label>
                                <input
                                  type="text"
                                  maxLength={80}
                                  placeholder="Sat-Mon-Wed 4:00 PM"
                                  value={editStudentSectionTime}
                                  onChange={(e) => setEditStudentSectionTime(e.target.value)}
                                  className={inputClass}
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] text-slate-400 mb-1">
                                  College Name
                                </label>
                                <input
                                  type="text"
                                  maxLength={120}
                                  value={editStudentCollege}
                                  onChange={(e) => setEditStudentCollege(e.target.value)}
                                  className={inputClass}
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] text-slate-400 mb-1">
                                  Guardian Phone
                                </label>
                                <input
                                  type="tel"
                                  maxLength={24}
                                  value={editStudentGuardianPhone}
                                  onChange={(e) => setEditStudentGuardianPhone(e.target.value)}
                                  className={`${inputClass} font-mono`}
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] text-slate-400 mb-1">
                                  SSC GPA / Score
                                </label>
                                <input
                                  type="text"
                                  maxLength={40}
                                  placeholder="GPA 5.00"
                                  value={editStudentSscGpa}
                                  onChange={(e) => setEditStudentSscGpa(e.target.value)}
                                  className={inputClass}
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] text-slate-400 mb-1">
                                  Address
                                </label>
                                <input
                                  type="text"
                                  maxLength={200}
                                  value={editStudentAddress}
                                  onChange={(e) => setEditStudentAddress(e.target.value)}
                                  className={inputClass}
                                />
                              </div>
                            </div>
                            <div className="flex items-center justify-end gap-2 pt-1">
                              <button
                                type="button"
                                onClick={() => setEditingStudentEmail(null)}
                                className="px-3 py-1.5 text-xs text-slate-400 hover:text-slate-100 cursor-pointer"
                              >
                                Cancel
                              </button>
                              <button
                                type="submit"
                                disabled={busy}
                                className="px-4 py-1.5 text-xs font-semibold text-slate-950 bg-sky-400 hover:bg-sky-300 disabled:opacity-50 rounded-lg cursor-pointer"
                              >
                                Save Profile
                              </button>
                            </div>
                          </form>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: Individual Exam Results */}
      {tab === 'results' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form
            onSubmit={handleSaveResult}
            className="lg:col-span-5 bg-[#181C24] border border-[#262B36] rounded-xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-slate-50">
                {editingResultId ? 'Edit Student Result' : 'Publish Individual Exam Result'}
              </h3>
              {editingResultId && (
                <button
                  type="button"
                  onClick={resetResultForm}
                  className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-slate-100 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Cancel Edit</span>
                </button>
              )}
            </div>
            <p className="text-xs text-slate-400">
              প্রতিটি শিক্ষার্থীর রেজাল্ট সম্পূর্ণ প্রাইভেট—শুধুমাত্র ওই শিক্ষার্থী তার নিজের প্রোফাইল ট্যাবে দেখতে পাবে।
            </p>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Select Student (শিক্ষার্থী নির্বাচন করুন)
              </label>
              <select
                required
                disabled={Boolean(editingResultId)}
                value={resultStudentEmail}
                onChange={(e) => setResultStudentEmail(e.target.value)}
                className="w-full px-3 py-2 text-xs text-slate-100 bg-[#0C0E13] border border-[#2E3442] rounded-lg focus:outline-none focus:border-sky-400 disabled:opacity-60"
              >
                <option value="">-- Choose an enrolled student --</option>
                {allEnrollments.map((en) => {
                  const handle = en.phone || extractPhoneFromAuthEmail(en.email);
                  return (
                    <option key={en.email} value={en.email}>
                      {en.studentName}
                      {en.rollNumber ? ` (${en.rollNumber})` : ''} — {handle}
                    </option>
                  );
                })}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Exam Title (পরীক্ষার নাম)
              </label>
              <input
                type="text"
                required
                maxLength={140}
                placeholder="e.g. Chapter 2 Vector Weekly CQ + MCQ Exam"
                value={resultExamTitle}
                onChange={(e) => setResultExamTitle(e.target.value)}
                className={inputClass}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Chapter (অধ্যায়)
                </label>
                <select
                  value={resultChapterNumber}
                  onChange={(e) => setResultChapterNumber(Number(e.target.value))}
                  className="w-full px-3 py-2 text-xs text-slate-100 bg-[#0C0E13] border border-[#2E3442] rounded-lg focus:outline-none focus:border-sky-400"
                >
                  <option value={0}>Combined / Full Paper</option>
                  {HSC28_PHYSICS_CHAPTERS.map((ch) => (
                    <option key={ch.number} value={ch.number}>
                      Ch {ch.number}: {ch.titleEn}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Exam Date
                </label>
                <input
                  type="date"
                  required
                  value={resultExamDate}
                  onChange={(e) => setResultExamDate(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono text-slate-100 bg-[#0C0E13] border border-[#2E3442] rounded-lg focus:outline-none focus:border-sky-400"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  CQ Marks (ঐচ্ছিক)
                </label>
                <input
                  type="number"
                  step="any"
                  min={0}
                  max={500}
                  placeholder="e.g. 42"
                  value={resultCqMarks}
                  onChange={(e) => updateCqOrMcq(e.target.value, resultMcqMarks)}
                  className={`${inputClass} font-mono`}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  MCQ Marks (ঐচ্ছিক)
                </label>
                <input
                  type="number"
                  step="any"
                  min={0}
                  max={500}
                  placeholder="e.g. 23"
                  value={resultMcqMarks}
                  onChange={(e) => updateCqOrMcq(resultCqMarks, e.target.value)}
                  className={`${inputClass} font-mono`}
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Obtained Marks *
                </label>
                <input
                  type="number"
                  step="any"
                  required
                  min={0}
                  max={500}
                  placeholder="65"
                  value={resultObtainedMarks}
                  onChange={(e) => setResultObtainedMarks(e.target.value)}
                  className={`${inputClass} font-mono`}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Total Marks *
                </label>
                <input
                  type="number"
                  step="any"
                  required
                  min={1}
                  max={500}
                  placeholder="100"
                  value={resultTotalMarks}
                  onChange={(e) => setResultTotalMarks(e.target.value)}
                  className={`${inputClass} font-mono`}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Batch Highest
                </label>
                <input
                  type="number"
                  step="any"
                  min={0}
                  max={500}
                  placeholder="94"
                  value={resultHighestMarks}
                  onChange={(e) => setResultHighestMarks(e.target.value)}
                  className={`${inputClass} font-mono`}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Merit Rank / Position (ঐচ্ছিক)
              </label>
              <input
                type="text"
                maxLength={40}
                placeholder="e.g. 3rd (Top 5%) বা Merit #05"
                value={resultMeritRank}
                onChange={(e) => setResultMeritRank(e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Wasim Sir&apos;s Remarks (ব্যক্তিগত মন্তব্য)
              </label>
              <textarea
                rows={2}
                maxLength={500}
                placeholder="ভালো করেছে, তবে গ্রাফ ও একক নিয়ে আরও সতর্ক হতে হবে..."
                value={resultRemarks}
                onChange={(e) => setResultRemarks(e.target.value)}
                className={inputClass}
              />
            </div>

            <button
              type="submit"
              disabled={busy || allEnrollments.length === 0}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-purple-600 hover:bg-purple-500 disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
            >
              <Award className="w-4 h-4" />
              <span>{editingResultId ? 'Save Result Changes' : 'Publish Individual Result'}</span>
            </button>
          </form>

          <div className="lg:col-span-7 bg-[#181C24] border border-[#262B36] rounded-xl overflow-hidden">
            <div className="p-5 border-b border-[#262B36] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h3 className="font-display text-lg font-bold text-slate-50">
                Published Student Results ({filteredResults.length})
              </h3>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search student, roll or exam..."
                  value={resultSearch}
                  onChange={(e) => setResultSearch(e.target.value)}
                  className="pl-8 pr-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 bg-[#0C0E13] border border-[#2E3442] rounded-lg focus:outline-none focus:border-sky-400"
                />
              </div>
            </div>

            {filteredResults.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-400">
                No individual exam results published yet.
              </div>
            ) : (
              <div className="divide-y divide-[#262B36]">
                {filteredResults.map((res) => {
                  const pct =
                    res.totalMarks > 0
                      ? Math.round((res.obtainedMarks / res.totalMarks) * 100)
                      : 0;
                  return (
                    <div
                      key={res.id}
                      className="p-5 flex items-start justify-between gap-4"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                          <span className="font-mono text-sky-300">{res.examDate}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-slate-100">{res.studentName}</span>
                          {res.rollNumber && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono text-purple-300">{res.rollNumber}</span>
                            </>
                          )}
                          {res.meritRank && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-green-300 font-medium">{res.meritRank}</span>
                            </>
                          )}
                        </div>
                        <div className="font-semibold text-sm text-slate-100">{res.examTitle}</div>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300 font-mono">
                          <span className="text-pink-300 font-semibold">
                            Score: {res.obtainedMarks}/{res.totalMarks} ({pct}%)
                          </span>
                          {res.cqMarks !== undefined && <span>CQ: {res.cqMarks}</span>}
                          {res.mcqMarks !== undefined && <span>MCQ: {res.mcqMarks}</span>}
                          {res.highestMarks !== undefined && (
                            <span className="text-green-300">Highest: {res.highestMarks}</span>
                          )}
                        </div>
                        {res.remarks && (
                          <p className="text-xs text-slate-400">{res.remarks}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleEditResultClick(res)}
                          className="p-2 text-slate-400 hover:text-sky-300 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
                          title="Edit result"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void removeStudentResult(res.id)}
                          className="p-2 text-slate-400 hover:text-[#E2E8F0] rounded-lg hover:bg-[#CBD5E1]/15 transition-colors cursor-pointer"
                          title="Delete result"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 5: Admin Team & Approval Queue (Bootstrap Owner Only) */}
      {tab === 'admins' && isBootstrapAdmin && (
        <div className="space-y-8">
          {statusMessage && (
            <div className="flex items-center gap-2 p-3.5 rounded-xl bg-green-950/60 border border-green-700 text-green-200 text-xs font-medium">
              <CheckCircle2 className="w-4 h-4 text-green-400 shrink-0" />
              <span>{statusMessage}</span>
            </div>
          )}

          {errorMsg && (
            <div className="flex items-center gap-2 p-3.5 rounded-xl bg-rose-950/50 border border-rose-500/40 text-rose-200 text-xs font-medium">
              <XCircle className="w-4 h-4 text-rose-300 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="bg-[#181C24] border border-amber-500/40 rounded-xl overflow-hidden">
            <div className="px-6 py-4 bg-amber-950/25 border-b border-amber-500/30 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-amber-300" />
                <h3 className="font-display text-base font-bold text-slate-50">
                  অপেক্ষমাণ অ্যাডমিন আবেদন ({pendingAdminRequests.length})
                </h3>
              </div>
              <span className="text-xs text-amber-200">
                কেবল আপনি অনুমোদন দিলেই তারা Admin Panel ব্যবহার করতে পারবেন
              </span>
            </div>

            {pendingAdminRequests.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-400">
                বর্তমানে কোনো অ্যাডমিন অনুমোদনের অপেক্ষায় নেই।
              </div>
            ) : (
              <div className="divide-y divide-[#262B36]">
                {pendingAdminRequests.map((req) => {
                  const previewWelcome = getAdminWelcomeTheme(req.displayName, req.email);
                  return (
                    <div
                      key={req.uid}
                      className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
                    >
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-slate-100">
                            {req.displayName}
                          </span>
                          <span className="text-[11px] font-semibold text-amber-300">
                            → &ldquo;{previewWelcome.greeting}&rdquo;
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300 font-mono">
                          <span className="inline-flex items-center gap-1 text-sky-300">
                            <Phone className="w-3.5 h-3.5" />
                            <span>{req.phone}</span>
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1">
                            <Mail className="w-3.5 h-3.5 text-slate-400" />
                            <span>{req.email}</span>
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleResolveAdminReq(req, 'approved')}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-950 bg-green-400 hover:bg-green-300 disabled:opacity-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <UserCheck className="w-3.5 h-3.5" />
                          <span>Approve Admin</span>
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleResolveAdminReq(req, 'rejected')}
                          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#D8DEE9] bg-[#CBD5E1]/10 border border-[#CBD5E1]/30 hover:bg-[#CBD5E1]/20 disabled:opacity-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <UserX className="w-3.5 h-3.5" />
                          <span>Reject</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="bg-[#181C24] border border-[#262B36] rounded-xl overflow-hidden">
            <div className="p-5 border-b border-[#262B36] flex items-center justify-between gap-2">
              <h3 className="font-display text-lg font-bold text-slate-50">
                অনুমোদিত অ্যাডমিন টিম ({allAdmins.length})
              </h3>
              <span className="text-xs font-mono text-sky-300">Verified Admins</span>
            </div>

            <div className="divide-y divide-[#262B36]">
              {allAdmins.map((adm) => {
                const isOwner = adm.email.trim().toLowerCase() === ADMIN_BOOTSTRAP_EMAIL;
                const admWelcome = getAdminWelcomeTheme(adm.displayName, adm.email);
                return (
                  <div
                    key={adm.uid}
                    className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-slate-100">
                          {adm.displayName}
                        </span>
                        <span aria-hidden="true" className="text-slate-600">
                          ·
                        </span>
                        <span className={`text-xs font-semibold ${admWelcome.kickerColorClass}`}>
                          {admWelcome.greeting}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-400 font-mono">
                        <span>{adm.email}</span>
                        {adm.phone && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-sky-300">{adm.phone}</span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="shrink-0">
                      {isOwner ? (
                        <span className="text-xs font-semibold text-purple-300">
                          Master Creator (Protected)
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleRevokeAdmin(adm)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#2E3442] rounded-lg hover:border-pink-400/60 text-slate-200 bg-[#0C0E13] disabled:opacity-50 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5 text-pink-300" />
                          <span>অ্যাক্সেস বাতিল করুন</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {rejectedAdminRequests.length > 0 && (
            <div className="bg-[#181C24] border border-[#262B36] rounded-xl overflow-hidden">
              <div className="p-5 border-b border-[#262B36]">
                <h3 className="font-display text-base font-bold text-slate-200">
                  বাতিলকৃত আবেদন ({rejectedAdminRequests.length})
                </h3>
              </div>
              <div className="divide-y divide-[#262B36]">
                {rejectedAdminRequests.map((req) => (
                  <div
                    key={req.uid}
                    className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="text-sm font-semibold text-slate-200">{req.displayName}</div>
                      <div className="text-xs text-slate-400 font-mono">
                        {req.phone} · {req.email}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 self-start sm:self-auto">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleResolveAdminReq(req, 'approved')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-950 bg-green-400 hover:bg-green-300 disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
                      >
                        <UserCheck className="w-3.5 h-3.5" />
                        <span>পুনরায় Approve করুন</span>
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleRemoveAdminReq(req)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-rose-200 bg-rose-950/50 border border-rose-500/40 hover:bg-rose-900/60 disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>মুছে ফেলুন</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
