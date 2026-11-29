import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Atom,
  Award,
  Bell,
  BookOpen,
  Images,
  PlayCircle,
} from 'lucide-react';
import { usePortal } from '../context/PortalContext';
import { ResilientImage } from './ResilientImage';
import { StudentTutorialModal } from './StudentTutorialModal';

export type ShowcasePageId =
  | 'home'
  | 'instructor'
  | 'campus-gallery'
  | 'notices'
  | 'curriculum'
  | 'physics-lab';

interface LandingShowcaseProps {
  onOpenPortal: (preselectClassId?: string, role?: 'student' | 'admin') => void;
  onOpenPage: (page: ShowcasePageId, options?: { galleryItemId?: string }) => void;
}

const HERO_HIGHLIGHTS = [
  {
    id: 'achiever-tamimou',
    src: '/assets/aistudio/FB_IMG_1795660459435_661747cb.jpg',
    alt: 'এসএসসিতে চট্টগ্রাম বোর্ডে ৩য় স্থান (১২৬৮) অর্জনকারী শিক্ষার্থী HSC-28 ব্যাচ-০৪ এ ভর্তি ও ওয়াসিম স্যারের উপহার গ্রহণ',
    label: 'এসএসসি চট্টগ্রাম বোর্ড ৩য়',
    sub: 'বোর্ড ৩য় স্থান (১২৬৮) · HSC-28 ভর্তি',
  },
  {
    id: 'achiever-ayaaz',
    src: '/assets/aistudio/FB_IMG_1795659691353_e082aedd.jpg',
    alt: 'এসএসসিতে চট্টগ্রাম বোর্ডে ৪র্থ স্থান (১২৬৬) অর্জনকারী শিক্ষার্থী HSC-28 ব্যাচে ভর্তি ও ওয়াসিম স্যারের উপহার গ্রহণ',
    label: 'এসএসসি চট্টগ্রাম বোর্ড ৪র্থ',
    sub: 'বোর্ড ৪র্থ স্থান (১২৬৬) · সম্মাননা উপহার',
  },
  {
    id: 'achiever-sadman',
    src: '/assets/aistudio/FB_IMG_1795659565214_67bd55f0.jpg',
    alt: 'এসএসসিতে ১৩০০ এর মধ্যে ১২৭১ নম্বর অর্জনকারী শিক্ষার্থী HSC-28 ব্যাচে ভর্তি ও ওয়াসিম স্যারের উপহার গ্রহণ',
    label: 'এসএসসি স্কোর ১২৭১ / ১৩০০',
    sub: '১২৭১ / ১৩০০ · HSC-28 ভর্তি',
  },
];

const SECTION_PAGES: {
  id: Exclude<ShowcasePageId, 'home'>;
  title: string;
  kicker: string;
  summary: string;
  icon: typeof Award;
  cardClass: string;
  titleClass: string;
  kickerClass: string;
  ctaLabel: string;
}[] = [
  {
    id: 'instructor',
    title: 'ইন্সট্রাক্টর ও যোগাযোগ',
    kicker: 'আম্বার গোল্ড · পরিচিতি',
    summary: 'ওয়াসিম সারফারাজের একাডেমিক পরিচিতি, সরাসরি কল/WhatsApp ও হেল্পলাইন।',
    icon: Award,
    cardClass:
      'bg-[#1C1810] border-[#382E1B] hover:border-amber-400/80',
    titleClass: 'text-amber-50',
    kickerClass: 'text-amber-300',
    ctaLabel: 'ইন্সট্রাক্টর পেজ দেখো',
  },
  {
    id: 'campus-gallery',
    title: 'ক্যাম্পাস গ্যালারি (১২টি ছবি)',
    kicker: 'স্কাই সায়ান · আর্কাইভ',
    summary: 'চকবাজার ক্লাসরুম, ৪কে স্মার্টবোর্ড ও মেধাবী সংবর্ধনার পূর্ণ স্ক্রিন ফটো কনসোল।',
    icon: Images,
    cardClass:
      'bg-[#121B26] border-[#213145] hover:border-sky-400/80',
    titleClass: 'text-sky-50',
    kickerClass: 'text-sky-300',
    ctaLabel: 'গ্যালারি পেজ খোলো',
  },
  {
    id: 'notices',
    title: 'একাডেমিক নোটিশ বোর্ড',
    kicker: 'এমেরাল্ড মিন্ট · ঘোষণা',
    summary: 'সকল ব্যাচের রুটিন, পরীক্ষা, ক্লাস আপডেট ও গুরুত্বপূর্ণ নোটিশ আলাদা ফিল্টারে।',
    icon: Bell,
    cardClass:
      'bg-[#121F1A] border-[#1E362C] hover:border-emerald-400/80',
    titleClass: 'text-emerald-50',
    kickerClass: 'text-emerald-300',
    ctaLabel: 'নোটিশ পেজে যাও',
  },
  {
    id: 'curriculum',
    title: 'পাঠ্যক্রম ও ১০টি অধ্যায়',
    kicker: 'রয়্যাল ভায়োলেট · সিলেবাস',
    summary: 'এইচএসসি পদার্থবিজ্ঞান ১ম পত্রের ১০টি অধ্যায়ের লেজার ও প্রকাশিত ক্লাস।',
    icon: BookOpen,
    cardClass:
      'bg-[#181426] border-[#2E2547] hover:border-violet-400/80',
    titleClass: 'text-violet-50',
    kickerClass: 'text-violet-300',
    ctaLabel: 'পাঠ্যক্রম পেজ দেখো',
  },
  {
    id: 'physics-lab',
    title: 'ইন্টারঅ্যাক্টিভ ফিজিক্স ল্যাব',
    kicker: 'রোজ কোরাল · সিমুলেশন',
    summary: '১০টি অধ্যায়ের ভার্নিয়ার, ভেক্টর, প্রক্ষেপক, দোলক ও আদর্শ গ্যাস সিমুলেটর।',
    icon: Atom,
    cardClass:
      'bg-[#1F151C] border-[#3D2535] hover:border-rose-400/80',
    titleClass: 'text-rose-50',
    kickerClass: 'text-rose-300',
    ctaLabel: 'ফিজিক্স ল্যাব খোলো',
  },
];

export function LandingShowcase({ onOpenPortal, onOpenPage }: LandingShowcaseProps) {
  const { isPaidStudent } = usePortal();
  const [heroCrowdAlt, setHeroCrowdAlt] = useState(false);
  const [tutorialOpen, setTutorialOpen] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const timer = window.setInterval(() => {
      setHeroCrowdAlt((v) => !v);
    }, 5000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <main className="observatory-grid-bg min-h-[calc(100vh-140px)]">
      {/* Hero Section */}
      <section className="border-b border-[#262B36]">
        <div className="max-w-[1200px] mx-auto px-6 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-10 items-stretch">
            {/* Left Copy */}
            <div className="lg:col-span-6 flex flex-col justify-between py-2">
              <div>
                <p className="text-xs sm:text-sm font-medium text-sky-300 tracking-wide mb-3">
                  Wasim Sir Physics · চট্টগ্রামের পদার্থবিজ্ঞানের বৃহত্তম কম্পিটিটিভ প্ল্যাটফর্ম
                </p>

                <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.2rem] font-bold tracking-tight text-slate-50 leading-[1.14] text-balance mb-5">
                  কঠিন সূত্র নয়—যুক্তির আলোয় জয় করো পদার্থবিজ্ঞান।
                </h1>

                <p className="text-sm font-medium text-pink-300 mb-4">
                  এইচএসসি পদার্থবিজ্ঞান · সকল ব্যাচ (HSC &apos;২৮ দিয়ে যাত্রা শুরু)
                </p>

                <p className="text-base text-slate-300 leading-relaxed max-w-xl mb-8">
                  মুখস্থবিদ্যার বাইরে এসে প্রতিটি সমীকরণ অনুভব করো মূল তত্ত্ব থেকে। সকল এইচএসসি শিক্ষার্থীর (বর্তমানে ওয়াসিম স্যারের এইচএসসি &apos;২৮ ব্যাচ দিয়ে যাত্রা শুরু) জন্য অধ্যায়ভিত্তিক রেকর্ডেড ক্লাস, হ্যান্ড-রিটেন বোর্ড নোট এবং ব্যাচ নোটিশ এখন এক ক্লাসরুমে।
                </p>

                <div className="flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => onOpenPortal(undefined, 'student')}
                    className="inline-flex items-center gap-2.5 px-6 py-3.5 text-sm font-semibold text-[#111318] bg-[#CBD5E1] hover:bg-[#E2E8F0] rounded-lg transition-colors cursor-pointer whitespace-nowrap shadow-sm"
                  >
                    <span>
                      {isPaidStudent
                        ? 'ক্লাসরুমে প্রবেশ করো'
                        : 'স্টুডেন্ট রেজিস্ট্রেশন / লগইন'}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setTutorialOpen(true)}
                    className="inline-flex items-center gap-2 px-4 py-3 text-sm font-semibold text-pink-200 bg-[#181C24] border border-pink-500/40 hover:border-pink-400 hover:text-white rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <PlayCircle className="w-4 h-4 text-pink-300 shrink-0" />
                    <span>বাংলা টিউটোরিয়াল ভিডিও</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenPage('campus-gallery')}
                    className="inline-flex items-center gap-2 px-4 py-3 text-sm font-medium text-sky-300 hover:text-sky-200 hover:underline underline-offset-4 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <span>১২টি দৃশ্যপট দেখো</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="mt-10 pt-6 border-t border-[#262B36] flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-400">
                <span className="text-green-300 font-medium">অধ্যায়ভিত্তিক পূর্ণাঙ্গ রেকর্ডেড ক্লাস</span>
                <span aria-hidden="true">·</span>
                <span>বোর্ড সিকিউ ও অ্যাডমিশন গাণিতিক সমাধান</span>
                <span aria-hidden="true">·</span>
                <span className="text-purple-300 font-medium">চট্টগ্রামের সেরা প্রতিযোগিতামূলক প্রস্তুতি</span>
              </div>
            </div>

            {/* Right Architectural Visual Collage: Packed Hall + Integrated Trio */}
            <div className="lg:col-span-6 flex flex-col gap-3">
              <button
                type="button"
                onClick={() =>
                  onOpenPage('campus-gallery', {
                    galleryItemId: heroCrowdAlt ? 'sigma-hall' : 'auditorium-wide',
                  })
                }
                className="group relative text-left h-[225px] sm:h-[250px] rounded-xl overflow-hidden border border-[#2D3340] bg-[#181C24] hover:border-sky-400/80 transition-colors cursor-pointer"
              >
                <ResilientImage
                  src={
                    heroCrowdAlt
                      ? '/assets/aistudio/Screenshot_2026-11-26-08-18-39-665-edit_com.facebook.katana_b13b688f.jpg'
                      : '/assets/aistudio/Screenshot_2026-11-26-08-22-52-654-edit_com.facebook.katana_4c3ab565.jpg'
                  }
                  alt="চকবাজার ক্যাম্পাসে শত শত শিক্ষার্থীর উপস্থিতিতে ওয়াসিম স্যারের ক্লাস"
                  className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.02]"
                  fallbackLabel="ওয়াসিম স্যার ফিজিক্স · পূর্ণাঙ্গ ক্লাসরুম"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0C0E13] via-[#0C0E13]/75 to-transparent p-4 sm:p-5">
                  <p className="text-[11px] font-medium text-pink-300 mb-0.5">
                    মতি টাওয়ার (৫ম তলা), চকবাজার · পূর্ণাঙ্গ ক্লাসরুম
                  </p>
                  <p className="text-xs sm:text-sm font-medium text-slate-100">
                    একসাথে শত শত শিক্ষার্থীর প্রাণবন্ত উপস্থিতি ও ৪কে স্মার্টবোর্ড পাঠদান।
                  </p>
                </div>
              </button>

              <div className="grid grid-cols-3 gap-3 flex-1 min-h-[195px] sm:min-h-[210px]">
                {HERO_HIGHLIGHTS.map((item) => (
                  <button
                    key={item.src}
                    type="button"
                    onClick={() =>
                      onOpenPage('campus-gallery', { galleryItemId: item.id })
                    }
                    className="group relative text-left rounded-xl overflow-hidden border border-[#2D3340] bg-[#181C24] hover:border-pink-400 transition-colors cursor-pointer"
                  >
                    <ResilientImage
                      src={item.src}
                      alt={item.alt}
                      className="w-full h-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.03]"
                      fallbackLabel={item.sub}
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0C0E13] via-[#0C0E13]/80 to-transparent p-2.5 sm:p-3">
                      <p className="text-[11px] font-sans font-semibold text-pink-300 leading-tight tabular-nums">
                        {item.label}
                      </p>
                      <p className="text-xs font-semibold text-slate-50 leading-tight mt-0.5 truncate">
                        {item.sub}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 4-Column Proof Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 border border-[#262B36] rounded-xl bg-[#181C24]/95 mt-12 overflow-hidden">
            <div className="p-6 border-r border-b lg:border-b-0 border-[#262B36]">
              <div className="font-display text-2xl font-bold text-[#CBD5E1] mb-1">
                ১০টি অধ্যায়
              </div>
              <div className="text-xs text-slate-400">
                পদার্থবিজ্ঞান ১ম পত্র সম্পূর্ণ সিলেবাস
              </div>
            </div>
            <div className="p-6 lg:border-r border-b lg:border-b-0 border-[#262B36]">
              <div className="font-display text-2xl font-bold text-sky-300 mb-1">
                ১০২+ লেকচার
              </div>
              <div className="text-xs text-slate-400">
                বোর্ড সিকিউ ও গাণিতিক অনুশীলন
              </div>
            </div>
            <div className="p-6 border-r border-[#262B36]">
              <div className="font-display text-2xl font-bold text-green-300 mb-1">
                বোর্ড পিডিএফ
              </div>
              <div className="text-xs text-slate-400">
                প্রতিটি ক্লাসের হ্যান্ড-রিটেন নোট
              </div>
            </div>
            <div className="p-6">
              <div className="font-display text-2xl font-bold text-purple-300 mb-1">
                স্টুডেন্ট প্যানেল
              </div>
              <div className="text-xs text-slate-400">
                নিবন্ধিত ব্যাচ শিক্ষার্থীদের সুরক্ষিত ক্লাসরুম
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Dedicated Pages Explorer Grid */}
      <section className="py-12 sm:py-16">
        <div className="max-w-[1200px] mx-auto px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-7">
            <div>
              <p className="text-xs font-medium text-[#CBD5E1] tracking-wide mb-1.5">
                স্বতন্ত্র বিভাগসমূহ · প্রতিটি সেকশন আলাদা পেজে
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-50 text-balance">
                প্ল্যাটফর্মের সকল পেজ ঘুরে দেখো
              </h2>
            </div>
            <span className="text-xs text-slate-400">
              যেকোনো কার্ড বা উপরের ট্যাবে ক্লিক করলে নতুন পেজ খুলবে
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {SECTION_PAGES.map((page) => {
              const Icon = page.icon;
              return (
                <button
                  key={page.id}
                  type="button"
                  onClick={() => onOpenPage(page.id)}
                  className={`group text-left p-5 rounded-xl border transition-colors flex flex-col justify-between gap-5 cursor-pointer ${page.cardClass}`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className={`text-[11px] font-medium ${page.kickerClass}`}>
                        {page.kicker}
                      </span>
                      <Icon className={`w-4 h-4 shrink-0 ${page.kickerClass}`} />
                    </div>
                    <h3 className={`font-display text-lg font-bold mb-2 ${page.titleClass}`}>
                      {page.title}
                    </h3>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {page.summary}
                    </p>
                  </div>

                  <div className={`inline-flex items-center gap-1.5 text-xs font-semibold ${page.kickerClass} group-hover:underline underline-offset-4`}>
                    <span>{page.ctaLabel}</span>
                    <ArrowRight className="w-3.5 h-3.5 shrink-0 transition-transform group-hover:translate-x-0.5" />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <StudentTutorialModal
        open={tutorialOpen}
        onClose={() => setTutorialOpen(false)}
        onStartPortal={() => onOpenPortal(undefined, 'student')}
      />
    </main>
  );
}
