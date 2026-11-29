import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  BookOpen,
  ExternalLink,
  Lock,
  MessageCircle,
  Phone,
  Play,
} from 'lucide-react';
import { HSC28_PHYSICS_CHAPTERS } from '../data/hsc28Curriculum';
import { usePortal } from '../context/PortalContext';
import { NoticeMediaViewer } from './NoticeMediaViewer';
import { ResilientImage } from './ResilientImage';

interface InstructorPageProps {
  onBackHome: () => void;
  onOpenPortal: (preselectClassId?: string, role?: 'student' | 'admin') => void;
}

export function InstructorPage({ onBackHome, onOpenPortal }: InstructorPageProps) {
  const { isPaidStudent } = usePortal();

  return (
    <main className="min-h-[calc(100vh-140px)] bg-[#14110C] bg-[radial-gradient(ellipse_75%_40%_at_50%_0%,rgba(251,191,36,0.085),transparent_72%)]">
      <section className="py-10 sm:py-16">
        <div className="max-w-[1200px] mx-auto px-6">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-medium text-amber-300 tracking-wide mb-1.5">
                কোর্স ইন্সট্রাক্টর · ওয়াসিম সারফারাজ (Wasim Sharfaraz)
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-amber-50 text-balance">
                ইন্সট্রাক্টর পরিচিতি ও সরাসরি যোগাযোগ
              </h1>
            </div>

            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-amber-100 bg-[#1C1810] border border-[#382E1B] hover:border-amber-400/70 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>হোমপেজে ফিরুন</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch bg-[#1C1810] border border-[#382E1B] rounded-xl overflow-hidden">
            <div className="lg:col-span-5 relative min-h-[320px] sm:min-h-[380px] bg-[#0F0D09] border-b lg:border-b-0 lg:border-r border-[#382E1B]">
              <ResilientImage
                src="/assets/aistudio/FB_IMG_1795659673722_bfb9af38.jpg"
                alt="পদার্থবিজ্ঞান শিক্ষক ওয়াসিম সারফারাজ ও ব্যাচের শিক্ষার্থীবৃন্দ"
                className="w-full h-full object-cover object-top"
                fallbackLabel="Wasim Sharfaraz · Instructor"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0F0D09] via-[#0F0D09]/85 to-transparent p-5 sm:p-7">
                <p className="text-[11px] font-mono tracking-wider text-amber-300 mb-1">
                  INSTRUCTOR · পদার্থবিজ্ঞান
                </p>
                <div className="font-display text-2xl font-bold text-slate-50 leading-tight">
                  Wasim Sharfaraz
                </div>
                <p className="text-xs text-amber-100/80 mt-1">
                  ওয়াসিম সারফারাজ · ক্যাম্পাস ডেস্কে শিক্ষার্থীদের সাথে
                </p>
              </div>
            </div>

            <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-between">
              <div>
                <p className="text-xs font-medium text-amber-300 tracking-wide mb-2">
                  AimX প্ল্যাটফর্ম · Wasim Sir Physics · মতি টাওয়ার (৫ম তলা), চকবাজার
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-50 mb-4 text-balance">
                  ওয়াসিম সারফারাজের এইচএসসি ফিজিক্স প্ল্যাটফর্ম (HSC &apos;২৮ দিয়ে শুরু)
                </h2>
                <p className="text-sm sm:text-base text-slate-200 leading-relaxed mb-6">
                  AimX প্ল্যাটফর্মে{' '}
                  <span className="text-amber-300 font-medium">Wasim Sir Physics</span> ও{' '}
                  <span className="text-amber-200 font-medium">Abdullah Sir Biology</span> এক জায়গায়। বাংলা ভার্সনের সকল HSC শিক্ষার্থীর (আপাতত HSC &apos;২৮ ব্যাচ দিয়ে যাত্রা শুরু) জন্য পদার্থবিজ্ঞানের প্রতিটি কঠিন টপিক সহজ বাংলায়, বাস্তব উদাহরণ ও চিত্রসহ ধাপে ধাপে বোঝানো হয়েছে—যাতে কলেজের শুরু থেকেই বোর্ড ও অ্যাডমিশন প্রস্তুতি শক্তিশালী হয়।
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
                  <div className="p-3.5 rounded-lg bg-[#14110C] border border-[#382E1B]">
                    <div className="font-display text-base font-bold text-amber-300">বোর্ড ও অ্যাডমিশন</div>
                    <div className="text-xs text-slate-300 mt-0.5">সিকিউ ও গাণিতিক সমাধান</div>
                  </div>
                  <div className="p-3.5 rounded-lg bg-[#14110C] border border-[#382E1B]">
                    <div className="font-display text-base font-bold text-amber-300">হ্যান্ড-রিটেন নোট</div>
                    <div className="text-xs text-slate-300 mt-0.5">প্রতিটি লেকচারের পিডিএফ</div>
                  </div>
                  <div className="p-3.5 rounded-lg bg-[#14110C] border border-[#382E1B]">
                    <div className="font-display text-base font-bold text-amber-300">৪কে স্মার্টবোর্ড</div>
                    <div className="text-xs text-slate-300 mt-0.5">স্টুডিও ও লাইভ ক্লাসরুম</div>
                  </div>
                </div>
              </div>

              <div className="pt-5 border-t border-[#382E1B] space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 rounded-lg bg-[#14110C] border border-[#382E1B]">
                    <span className="text-xs font-medium text-amber-100 whitespace-nowrap">
                      ওয়াসিম স্যার · <span className="font-mono text-white">01883-600827</span>
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <a
                        href="tel:+8801883600827"
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-amber-200 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-400/40 rounded-md transition-colors whitespace-nowrap"
                      >
                        <Phone className="w-3 h-3 shrink-0" />
                        <span>কল</span>
                      </a>
                      <a
                        href="https://wa.me/8801883600827"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-emerald-300 bg-emerald-950/50 hover:bg-emerald-900/60 border border-emerald-700/80 rounded-md transition-colors whitespace-nowrap"
                      >
                        <MessageCircle className="w-3 h-3 shrink-0" />
                        <span>WhatsApp</span>
                      </a>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 rounded-lg bg-[#14110C] border border-[#382E1B]">
                    <span className="text-xs font-medium text-amber-100 whitespace-nowrap">
                      হেল্পলাইন · <span className="font-mono text-white">01600-653568</span>
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <a
                        href="tel:+8801600653568"
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-amber-200 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-400/40 rounded-md transition-colors whitespace-nowrap"
                      >
                        <Phone className="w-3 h-3 shrink-0" />
                        <span>কল</span>
                      </a>
                      <a
                        href="https://wa.me/8801600653568"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-emerald-300 bg-emerald-950/50 hover:bg-emerald-900/60 border border-emerald-700/80 rounded-md transition-colors whitespace-nowrap"
                      >
                        <MessageCircle className="w-3 h-3 shrink-0" />
                        <span>WhatsApp</span>
                      </a>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <a
                    href="https://www.facebook.com/share/151mRVatzWN/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-amber-200 bg-[#14110C] hover:border-amber-400 border border-[#382E1B] rounded-lg transition-colors whitespace-nowrap"
                  >
                    <span>Facebook Page</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                  </a>
                  <button
                    type="button"
                    onClick={() => onOpenPortal(undefined, 'student')}
                    className="inline-flex items-center gap-2 px-5 py-2.5 sm:py-3 text-sm font-semibold text-[#14110C] bg-amber-400 hover:bg-amber-300 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <span>
                      {isPaidStudent ? 'ক্লাসরুমে প্রবেশ করো' : 'স্টুডেন্ট রেজিস্ট্রেশন / লগইন'}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

interface NoticesPageProps {
  onBackHome: () => void;
  onOpenPortal: (preselectClassId?: string, role?: 'student' | 'admin') => void;
}

export function NoticesPage({ onBackHome, onOpenPortal }: NoticesPageProps) {
  const { notices } = usePortal();
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'Routine' | 'Exam' | 'Class Update' | 'General'>('all');

  const filteredNotices = notices.filter((n) =>
    categoryFilter === 'all' ? true : n.category === categoryFilter,
  );

  const formatDate = (ts?: { toDate?: () => Date }) => {
    if (!ts?.toDate) return 'সাম্প্রতিক';
    return ts.toDate().toLocaleDateString('bn-BD', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  const categoryLabel = (cat: string) => {
    if (cat === 'Routine') return 'রুটিন';
    if (cat === 'Exam') return 'পরীক্ষা';
    if (cat === 'Class Update') return 'ক্লাস আপডেট';
    return 'সাধারণ নোটিশ';
  };

  return (
    <main className="min-h-[calc(100vh-140px)] bg-[#0B1411] bg-[radial-gradient(ellipse_75%_40%_at_50%_0%,rgba(16,185,129,0.09),transparent_72%)]">
      <section className="py-10 sm:py-16">
        <div className="max-w-[1200px] mx-auto px-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 mb-8">
            <div>
              <p className="text-xs font-medium text-emerald-300 tracking-wide mb-1.5">
                একাডেমিক নোটিশ বোর্ড · সকল ব্যাচ আপডেট
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-emerald-50 text-balance">
                ব্যাচের রুটিন ও পরীক্ষার জরুরি ঘোষণা
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onBackHome}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-emerald-100 bg-[#121F1A] border border-[#1E362C] hover:border-emerald-400/70 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>হোমপেজ</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenPortal(undefined, 'student')}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#08120E] bg-emerald-400 hover:bg-emerald-300 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>স্টুডেন্ট পোর্টালে দেখো</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Category Filter Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#121F1A] border border-[#1E362C] rounded-lg">
              {(
                [
                  { id: 'all', label: 'সকল নোটিশ' },
                  { id: 'Routine', label: 'রুটিন' },
                  { id: 'Exam', label: 'পরীক্ষা' },
                  { id: 'Class Update', label: 'ক্লাস আপডেট' },
                  { id: 'General', label: 'সাধারণ' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCategoryFilter(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    categoryFilter === tab.id
                      ? 'bg-emerald-400 text-[#08120E] font-semibold'
                      : 'text-emerald-100/80 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <span className="text-xs text-emerald-200/75 tabular-nums">
              মোট {filteredNotices.length}টি নোটিশ প্রদর্শিত হচ্ছে
            </span>
          </div>

          <div className="border border-[#1E362C] rounded-xl divide-y divide-[#1E362C] bg-[#121F1A]">
            {filteredNotices.length === 0 ? (
              <div className="p-10 sm:p-14 text-center">
                <Bell className="w-7 h-7 text-emerald-400/70 mx-auto mb-3" />
                <p className="text-sm font-medium text-emerald-50 mb-1">
                  এই ক্যাটাগরিতে এখনো কোনো নোটিশ প্রকাশিত হয়নি
                </p>
                <p className="text-xs text-emerald-200/70">
                  নতুন রুটিন, পরীক্ষার সিডিউল বা ক্লাস আপডেট প্রকাশ হলেই এখানে দেখা যাবে।
                </p>
              </div>
            ) : (
              filteredNotices.map((notice) => (
                <article key={notice.id} className="p-5 sm:p-7 hover:bg-[#162720] transition-colors">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-emerald-200/70 mb-2">
                    <span className="font-semibold text-emerald-300">
                      {categoryLabel(notice.category)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{formatDate(notice.createdAt)}</span>
                    {notice.pinned && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-amber-300">গুরুত্বপূর্ণ পিন করা</span>
                      </>
                    )}
                  </div>
                  <h2 className="font-display text-lg sm:text-xl font-semibold text-slate-50 mb-2">
                    {notice.title}
                  </h2>
                  {notice.body && (
                    <p className="text-sm text-slate-200 leading-relaxed max-w-3xl">
                      {notice.body}
                    </p>
                  )}
                  <NoticeMediaViewer
                    title={notice.title}
                    imageUrl={notice.imageUrl}
                    videoUrl={notice.videoUrl}
                  />
                </article>
              ))
            )}
          </div>
        </div>
      </section>
    </main>
  );
}

interface CurriculumPageProps {
  onBackHome: () => void;
  onOpenPortal: (preselectClassId?: string, role?: 'student' | 'admin') => void;
  onOpenLab: (chapter: number, preset?: 'default' | 'neymar') => void;
}

export function CurriculumPage({
  onBackHome,
  onOpenPortal,
  onOpenLab,
}: CurriculumPageProps) {
  const { isAdmin, isPaidStudent, classes } = usePortal();
  const [chapterFilter, setChapterFilter] = useState<'all' | 'Mechanics' | 'Waves & Matter'>('all');

  const visibleChapters = HSC28_PHYSICS_CHAPTERS.filter((ch) =>
    chapterFilter === 'all' ? true : ch.group === chapterFilter,
  );
  const previewClasses = classes.slice(0, 6);

  return (
    <main className="min-h-[calc(100vh-140px)] bg-[#110E19] bg-[radial-gradient(ellipse_75%_40%_at_50%_0%,rgba(167,139,250,0.095),transparent_72%)]">
      <section className="py-10 sm:py-16">
        <div className="max-w-[1200px] mx-auto px-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 mb-9">
            <div>
              <p className="text-xs font-medium text-violet-300 tracking-wide mb-1.5">
                এইচএসসি পদার্থবিজ্ঞান · ১ম পত্র সম্পূর্ণ পাঠ্যক্রম
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-violet-50 text-balance">
                পদার্থবিজ্ঞান প্রথম পত্রের ১০টি অধ্যায়
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center gap-1 p-1 bg-[#181426] border border-[#2E2547] rounded-lg">
                {(
                  [
                    { id: 'all', label: 'সকল অধ্যায় (১০)' },
                    { id: 'Mechanics', label: 'বলবিদ্যা ও মহাকর্ষ' },
                    { id: 'Waves & Matter', label: 'তরঙ্গ ও পদার্থ' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setChapterFilter(tab.id)}
                    className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                      chapterFilter === tab.id
                        ? 'bg-violet-500 text-white font-semibold'
                        : 'text-violet-100/80 hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={onBackHome}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-violet-100 bg-[#181426] border border-[#2E2547] hover:border-violet-400/70 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>হোমপেজ</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Featured Spotlight */}
            <div className="lg:col-span-4 bg-[#181426] border border-[#2E2547] rounded-xl overflow-hidden">
              <div className="aspect-[4/5] bg-[#0D0A14] overflow-hidden">
                <ResilientImage
                  src="/assets/aistudio/FB_IMG_1795659589316_15e101e1.jpg"
                  alt="৪কে স্মার্টবোর্ডে কৌণিক গতির ভেক্টর সম্পর্ক পড়াচ্ছেন ওয়াসিম স্যার"
                  className="w-full h-full object-cover object-center"
                  fallbackLabel="স্মার্টবোর্ড ক্লাস · ওয়াসিম স্যার"
                />
              </div>
              <div className="p-6">
                <p className="text-xs font-medium text-violet-300 mb-2">
                  পড়ানোর পদ্ধতি · সকল এইচএসসি ব্যাচ
                </p>
                <h2 className="font-display text-xl font-bold text-slate-50 mb-3">
                  বেসিক কনসেপ্ট থেকে সৃজনশীল দক্ষতা
                </h2>
                <p className="text-sm text-slate-300 leading-relaxed mb-5">
                  প্রতিটি অধ্যায় শুরু হয় মূল ধারণা ও চিত্রভিত্তিক বিশ্লেষণ দিয়ে, এরপর ধাপে ধাপে বোর্ড সৃজনশীল ও গাণিতিক সমস্যা সমাধান করানো হয়।
                </p>

                {previewClasses.length > 0 && (
                  <div className="pt-4 border-t border-[#2E2547] space-y-2.5">
                    <div className="text-xs font-semibold text-violet-100">
                      প্রকাশিত লেকচারসমূহ ({previewClasses.length})
                    </div>
                    {previewClasses.map((lec) => (
                      <button
                        key={lec.id}
                        type="button"
                        onClick={() => onOpenPortal(lec.id)}
                        className="w-full text-left flex items-center justify-between gap-3 p-2.5 rounded-lg border border-[#2E2547] bg-[#110E19] hover:border-violet-400 transition-colors cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-medium text-slate-100 truncate">
                            অধ্যায় {lec.chapterNumber} · {lec.title}
                          </div>
                          <div className="text-[11px] font-mono text-violet-200/70">
                            {lec.duration} · {lec.isFreePreview ? 'ফ্রি প্রিভিউ' : 'ব্যাচ লেকচার'}
                          </div>
                        </div>
                        {lec.isFreePreview || isPaidStudent || isAdmin ? (
                          <Play className="w-4 h-4 text-violet-400 shrink-0" />
                        ) : (
                          <Lock className="w-4 h-4 text-slate-500 shrink-0" />
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Right Clean Chapter Ledger */}
            <div className="lg:col-span-8 bg-[#181426] border border-[#2E2547] rounded-xl divide-y divide-[#2E2547]">
              {visibleChapters.map((ch) => (
                <div
                  key={ch.number}
                  className="p-4 sm:px-6 sm:py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 hover:bg-[#1F1A31] transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs text-violet-200/70 mb-1">
                      <span className="font-semibold text-violet-300 tabular-nums">
                        {ch.titleBn}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{ch.plannedLectures}টি লেকচার</span>
                    </div>
                    <h3 className="font-display text-lg font-semibold text-slate-50">
                      {ch.titleEn}
                    </h3>
                    <p className="text-sm text-slate-300 mt-1">{ch.keyTopics}</p>
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    <button
                      type="button"
                      onClick={() => onOpenLab(ch.number)}
                      className="text-xs font-semibold text-rose-300 hover:text-rose-200 hover:underline underline-offset-4 whitespace-nowrap cursor-pointer"
                    >
                      ল্যাব দেখো
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const chapterLecture = classes.find((c) => c.chapterNumber === ch.number);
                        onOpenPortal(chapterLecture?.id);
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-violet-300 hover:text-white shrink-0 whitespace-nowrap cursor-pointer"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>ক্লাস দেখো</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
