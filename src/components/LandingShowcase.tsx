import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Atom,
  Award,
  Bell,
  BookOpen,
  Images,
  PlayCircle,
  RotateCcw,
  UserCheck,
} from 'lucide-react';
import { usePortal } from '../context/PortalContext';
import { CrimsonThreeScene } from './CrimsonThreeScene';
import { EmbeddedTutorialPlayer } from './EmbeddedTutorialPlayer';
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
    label: 'চট্টগ্রাম বোর্ড ৩য়',
    sub: 'স্কোর ১২৬৮ · HSC ’২৮',
  },
  {
    id: 'achiever-ayaaz',
    src: '/assets/aistudio/FB_IMG_1795659691353_e082aedd.jpg',
    alt: 'এসএসসিতে চট্টগ্রাম বোর্ডে ৪র্থ স্থান (১২৬৬) অর্জনকারী শিক্ষার্থী HSC-28 ব্যাচে ভর্তি ও ওয়াসিম স্যারের উপহার গ্রহণ',
    label: 'চট্টগ্রাম বোর্ড ৪র্থ',
    sub: 'স্কোর ১২৬৬ · সম্মাননা',
  },
  {
    id: 'achiever-sadman',
    src: '/assets/aistudio/FB_IMG_1795659565214_67bd55f0.jpg',
    alt: 'এসএসসিতে ১৩০০ এর মধ্যে ১২৭১ নম্বর অর্জনকারী শিক্ষার্থী HSC-28 ব্যাচে ভর্তি ও ওয়াসিম স্যারের উপহার গ্রহণ',
    label: 'স্কোর ১২৭১ / ১৩০০',
    sub: 'HSC ’২৮ ব্যাচে ভর্তি',
  },
];

const CHAPTER_SHORT_LIST = [
  { num: '০১', title: 'ভৌত জগৎ ও পরিমাপ' },
  { num: '০২', title: 'ভেক্টর' },
  { num: '০৩', title: 'গতিবিদ্যা' },
  { num: '০৪', title: 'নিউটনীয় বলবিদ্যা' },
  { num: '০৫', title: 'কাজ, শক্তি ও ক্ষমতা' },
  { num: '০৬', title: 'মহাকর্ষ ও অভিকর্ষ' },
  { num: '০৭', title: 'গাঠনিক ধর্ম' },
  { num: '০৮', title: 'পর্যাবৃত্ত গতি' },
  { num: '০৯', title: 'তরঙ্গ' },
  { num: '১০', title: 'আদর্শ গ্যাস ও গতিতত্ত্ব' },
];

const PORTAL_CARDS: {
  id: Exclude<ShowcasePageId, 'home'>;
  title: string;
  sub: string;
  icon: typeof Award;
}[] = [
  {
    id: 'instructor',
    title: 'ইন্সট্রাক্টর ও যোগাযোগ',
    sub: 'ওয়াসিম সারফারাজ · কল ও WhatsApp',
    icon: Award,
  },
  {
    id: 'campus-gallery',
    title: 'ক্যাম্পাস গ্যালারি',
    sub: '১২টি ক্লাসরুম ও সংবর্ধনার ছবি',
    icon: Images,
  },
  {
    id: 'notices',
    title: 'একাডেমিক নোটিশ বোর্ড',
    sub: 'সকল ব্যাচের রুটিন ও ঘোষণা',
    icon: Bell,
  },
  {
    id: 'curriculum',
    title: 'পাঠ্যক্রম ও ১০টি অধ্যায়',
    sub: '১০২+ ৪কে রেকর্ডেড লেকচার',
    icon: BookOpen,
  },
  {
    id: 'physics-lab',
    title: 'ইন্টারঅ্যাক্টিভ ফিজিক্স ল্যাব',
    sub: 'ভার্নিয়ার, ভেক্টর ও প্রক্ষেপক সিমুলেশন',
    icon: Atom,
  },
];

const STAGE_ANCHORS = [
  { id: 'stage-core', label: '00' },
  { id: 'stage-portal', label: '01' },
  { id: 'stage-dual', label: '02' },
  { id: 'stage-prep', label: '03' },
  { id: 'stage-matrix', label: '04' },
];

function easeInOutSine(t: number): number {
  return -(Math.cos(Math.PI * t) - 1) / 2;
}

let hasPlayedEntryTourThisLoad = false;

export function LandingShowcase({ onOpenPortal, onOpenPage }: LandingShowcaseProps) {
  const { isPaidStudent } = usePortal();
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const [activeStage, setActiveStage] = useState(0);
  const [autoTourActive, setAutoTourActive] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return false;
    if (window.scrollY > 80) return false;
    return !hasPlayedEntryTourThisLoad;
  });

  const scrollProgressRef = useRef(0);
  const autoTourActiveRef = useRef(autoTourActive);
  const autoTourRafRef = useRef<number>(0);

  useEffect(() => {
    autoTourActiveRef.current = autoTourActive;
  }, [autoTourActive]);

  const stopAutoTour = useCallback(() => {
    if (autoTourRafRef.current) {
      cancelAnimationFrame(autoTourRafRef.current);
      autoTourRafRef.current = 0;
    }
    hasPlayedEntryTourThisLoad = true;
    autoTourActiveRef.current = false;
    setAutoTourActive(false);

    const doc = document.documentElement;
    const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
    scrollProgressRef.current = Math.max(0, Math.min(1, window.scrollY / maxScroll));
  }, []);

  useEffect(() => {
    const updateScroll = () => {
      const doc = document.documentElement;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      const progress = Math.max(0, Math.min(1, window.scrollY / maxScroll));

      if (autoTourActiveRef.current) {
        if (window.scrollY > 25) {
          stopAutoTour();
        }
        return;
      }

      scrollProgressRef.current = progress;
      const stageIdx = Math.min(4, Math.floor(progress * 4.99));
      setActiveStage((prev) => (prev === stageIdx ? prev : stageIdx));
    };

    updateScroll();
    window.addEventListener('scroll', updateScroll, { passive: true });
    window.addEventListener('resize', updateScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateScroll);
      window.removeEventListener('resize', updateScroll);
    };
  }, [stopAutoTour]);

  // On entering the site: run 3D camera flythrough once in background WITHOUT scrolling the webpage
  useEffect(() => {
    if (!autoTourActive) return;

    const startMs = performance.now();
    const HOLD_START = 750;
    const FLY_FORWARD = 14000;
    const RETURN_CORE = 3200;
    const TOTAL_TOUR = HOLD_START + FLY_FORWARD + RETURN_CORE;

    const stepCameraFly = (now: number) => {
      const elapsed = now - startMs;

      if (elapsed < HOLD_START) {
        scrollProgressRef.current = 0;
      } else if (elapsed < HOLD_START + FLY_FORWARD) {
        const t = (elapsed - HOLD_START) / FLY_FORWARD;
        scrollProgressRef.current = easeInOutSine(t);
      } else if (elapsed < TOTAL_TOUR) {
        const t = (elapsed - (HOLD_START + FLY_FORWARD)) / RETURN_CORE;
        scrollProgressRef.current = 1 - easeInOutSine(t);
      } else {
        stopAutoTour();
        return;
      }

      const tourStage = Math.min(4, Math.floor(scrollProgressRef.current * 4.99));
      setActiveStage((prev) => (prev === tourStage ? prev : tourStage));

      autoTourRafRef.current = requestAnimationFrame(stepCameraFly);
    };

    autoTourRafRef.current = requestAnimationFrame(stepCameraFly);

    return () => {
      cancelAnimationFrame(autoTourRafRef.current);
    };
  }, [autoTourActive, stopAutoTour]);

  useEffect(() => {
    if (tutorialOpen && autoTourActiveRef.current) {
      stopAutoTour();
    }
  }, [tutorialOpen, stopAutoTour]);

  const scrollToStage = (id: string) => {
    if (autoTourActiveRef.current) stopAutoTour();
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const replayAutoTour = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    autoTourActiveRef.current = true;
    setAutoTourActive(true);
  };

  return (
    <main className="relative text-slate-100">
      {/* Persistent Real-Time 3D WebGL Crimson Corridor & Energy Core */}
      <CrimsonThreeScene scrollProgressRef={scrollProgressRef} />

      {/* Right-Edge Stage Navigation Rail */}
      <nav
        aria-label="৩ডি স্ক্রল ধাপসমূহ"
        className="fixed right-3 sm:right-5 top-1/2 -translate-y-1/2 z-30 hidden md:flex flex-col items-center gap-2.5"
      >
        {STAGE_ANCHORS.map((item, idx) => {
          const active = activeStage === idx;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => scrollToStage(item.id)}
              aria-label={`ধাপ ${item.label}`}
              className={`font-mono text-[11px] font-bold px-2 py-1 rounded border transition-colors cursor-pointer tabular-nums ${
                active
                  ? 'bg-red-600 text-white border-red-400'
                  : 'bg-black/60 text-slate-300 border-white/20 hover:text-white hover:border-red-400'
              }`}
            >
              {item.label}
            </button>
          );
        })}

        {!autoTourActive && (
          <button
            type="button"
            onClick={replayAutoTour}
            title="৩ডি ট্যুর আবার দেখো"
            aria-label="৩ডি ট্যুর আবার দেখো"
            className="mt-2 p-2 rounded border bg-black/60 text-red-300 border-white/20 hover:text-white hover:border-red-400 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        )}
      </nav>

      {/* STAGE 00: HERO — Center Fiery Particle Core Unobstructed + Pure Borderless Typography */}
      <section
        id="stage-core"
        className="relative z-10 min-h-[calc(100svh-100px)] flex flex-col justify-start sm:justify-end pb-12 pt-10 sm:pt-20"
      >
        <div className="max-w-[1200px] mx-auto w-full px-5 sm:px-8 [text-shadow:0_2px_4px_rgba(0,0,0,1),0_0_14px_rgba(0,0,0,0.95),0_0_28px_rgba(0,0,0,0.9)]">
          <div className="mt-12 sm:mt-56 md:mt-60 text-center">
            <p className="text-[11px] sm:text-xs font-mono font-bold tracking-[0.22em] text-cyan-200 mb-2">
              WASIM SIR PHYSICS · CHATTOGRAM
            </p>
            <h1 className="font-display text-4xl sm:text-6xl lg:text-7xl font-black tracking-tight text-white leading-[1.05] text-balance">
              WASIM SIR PHYSICS
            </h1>
            <p className="mt-2 font-display text-lg sm:text-2xl font-bold text-amber-200">
              যুক্তির আলোয় জয় করো পদার্থবিজ্ঞান · HSC ’২৮
            </p>
          </div>

          <div className="mt-7 pt-5 border-t border-white/25 grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
            <p className="md:col-span-5 text-xs sm:text-sm font-medium text-slate-50 leading-relaxed">
              চট্টগ্রামের পদার্থবিজ্ঞানের বৃহত্তম কম্পিটিটিভ প্ল্যাটফর্ম — অধ্যায়ভিত্তিক ৪কে স্মার্টবোর্ড ক্লাস, হ্যান্ড-রিটেন বোর্ড নোট এবং লাইভ ফিজিক্স ল্যাব।
            </p>

            <div className="md:col-span-7 flex flex-wrap items-center md:justify-end gap-3">
              <button
                type="button"
                onClick={() => onOpenPortal(undefined, 'student')}
                className="inline-flex items-center gap-2 min-h-[44px] px-6 py-3 text-sm font-bold text-white bg-red-600 hover:bg-red-500 rounded-lg transition-colors cursor-pointer whitespace-nowrap shadow-lg"
              >
                <span>
                  {isPaidStudent ? 'ক্লাসরুমে প্রবেশ করো' : 'স্টুডেন্ট রেজিস্ট্রেশন / লগইন'}
                </span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => setTutorialOpen(true)}
                className="inline-flex items-center gap-2 min-h-[44px] px-4 py-3 text-sm font-semibold text-white bg-transparent border border-cyan-300/70 hover:border-cyan-200 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                <PlayCircle className="w-4 h-4 text-cyan-200 shrink-0" />
                <span>বাংলা টিউটোরিয়াল ভিডিও</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* STAGE 01: 01 / 03 — Pure Borderless Right Typography Over Open 3D Monolith Flight */}
      <section
        id="stage-portal"
        className="relative z-10 min-h-[100svh] flex items-center py-16"
      >
        <div className="max-w-[1200px] mx-auto w-full px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="hidden lg:block lg:col-span-6" aria-hidden="true" />

          <div className="lg:col-span-6 space-y-5 [text-shadow:0_2px_4px_rgba(0,0,0,1),0_0_14px_rgba(0,0,0,0.95),0_0_28px_rgba(0,0,0,0.9)]">
            <div className="flex items-center justify-between border-b border-cyan-300/40 pb-3">
              <span className="font-mono text-xs text-cyan-200 font-bold">
                ডিজিটাল ক্লাসরুম ও বোর্ড PDF
              </span>
              <span className="font-mono text-3xl sm:text-4xl font-black text-white tabular-nums">
                01 <span className="text-amber-300">/ 03</span>
              </span>
            </div>

            <h2 className="font-display text-3xl sm:text-5xl font-black text-white leading-[1.12] text-balance">
              একটি আধুনিক ফিজিক্স পোর্টাল।
            </h2>

            <p className="text-sm sm:text-base font-medium text-slate-50 leading-relaxed max-w-lg">
              এইচএসসি পদার্থবিজ্ঞান ১ম পত্রের ১০টি অধ্যায়ের ১০২+ ৪কে রেকর্ডেড লেকচার ও স্যারের হ্যান্ড-রিটেন বোর্ড নোট PDF প্রতিটি শিক্ষার্থীর প্রোফাইলে সংরক্ষিত থাকে।
            </p>

            <div className="flex flex-wrap items-center gap-6 pt-1 text-sm">
              <div>
                <div className="font-display text-2xl sm:text-3xl font-bold text-white tabular-nums">
                  ১০টি অধ্যায়
                </div>
                <div className="text-xs font-medium text-cyan-200">পূর্ণ ১ম পত্র সিলেবাস</div>
              </div>
              <div className="h-8 w-[1px] bg-white/35" aria-hidden="true" />
              <div>
                <div className="font-display text-2xl sm:text-3xl font-bold text-amber-200 tabular-nums">
                  ১০২+ ক্লাস
                </div>
                <div className="text-xs font-medium text-cyan-200">সিকিউ ও অ্যাডমিশন</div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onOpenPage('curriculum')}
              className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 text-sm font-bold text-white bg-red-600 hover:bg-red-500 rounded-lg transition-colors cursor-pointer whitespace-nowrap shadow-lg"
            >
              <span>পাঠ্যক্রম ও অধ্যায় দেখো</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          </div>
        </div>
      </section>

      {/* STAGE 02: 02 / 03 — Twin 3D Spheres Framed in Center + Borderless Floating Typography */}
      <section
        id="stage-dual"
        className="relative z-10 min-h-[100svh] flex flex-col justify-between py-14 sm:py-16"
      >
        <div className="max-w-[1200px] mx-auto w-full px-5 sm:px-8 flex flex-col justify-between flex-1 [text-shadow:0_2px_4px_rgba(0,0,0,1),0_0_14px_rgba(0,0,0,0.95),0_0_28px_rgba(0,0,0,0.9)]">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="max-w-xl">
              <p className="font-mono text-xs text-cyan-200 font-bold mb-1">
                সিমুলেশন ল্যাব ও মেধাবী সংবর্ধনা
              </p>
              <h2 className="font-display text-2xl sm:text-4xl font-black text-white text-balance">
                তত্ত্বের সাথে লাইভ ফিজিক্স ল্যাব ও বোর্ড সেরা ফলাফল।
              </h2>
            </div>

            <div className="font-mono text-3xl sm:text-4xl font-black text-white tabular-nums shrink-0">
              02 <span className="text-amber-300">/ 03</span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end mt-32 sm:mt-44">
            {/* Left Floating Lab Summary */}
            <div className="lg:col-span-5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-mono text-cyan-200 font-bold">
                <Atom className="w-4 h-4 text-cyan-200" />
                <span>INTERACTIVE PHYSICS LAB</span>
              </div>
              <p className="text-sm sm:text-base font-medium text-slate-50 leading-relaxed">
                ভার্নিয়ার স্কেল, ভেক্টর লব্ধি, প্রক্ষেপকের গতি, সরল দোলক এবং আদর্শ গ্যাস—১০টি অধ্যায়ের ইন্টারঅ্যাক্টিভ ল্যাব সরাসরি ব্রাউজারে।
              </p>
              <button
                type="button"
                onClick={() => onOpenPage('physics-lab')}
                className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 text-xs sm:text-sm font-bold text-white bg-red-600 hover:bg-red-500 rounded-lg transition-colors cursor-pointer"
              >
                <span>ফিজিক্স ল্যাব ওপেন করো</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            {/* Right Real Board Achievers Strip */}
            <div className="lg:col-span-7">
              <div className="flex items-center justify-between mb-2.5 gap-2">
                <span className="font-display text-sm sm:text-base font-bold text-white">
                  চট্টগ্রাম বোর্ড সেরা মেধাবীদের আস্থা (HSC ’২৮)
                </span>
                <button
                  type="button"
                  onClick={() => onOpenPage('campus-gallery')}
                  className="text-xs font-bold text-amber-200 hover:text-white cursor-pointer whitespace-nowrap"
                >
                  ১২টি ছবি দেখো →
                </button>
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                {HERO_HIGHLIGHTS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() =>
                      onOpenPage('campus-gallery', { galleryItemId: item.id })
                    }
                    className="group relative text-left h-[115px] sm:h-[145px] rounded-xl overflow-hidden border border-white/30 hover:border-amber-300 transition-colors cursor-pointer"
                  >
                    <ResilientImage
                      src={item.src}
                      alt={item.alt}
                      className="w-full h-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.04]"
                      fallbackLabel={item.sub}
                    />
                    <div className="absolute inset-x-0 bottom-0 p-2 [text-shadow:0_2px_4px_rgba(0,0,0,1),0_0_10px_rgba(0,0,0,0.95)]">
                      <p className="text-[10px] sm:text-xs font-bold text-amber-200 tabular-nums truncate">
                        {item.label}
                      </p>
                      <p className="text-[10px] font-medium text-white truncate">{item.sub}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* STAGE 03: 03 / 03 — Deep Canyon Tutorial & Borderless Typography */}
      <section
        id="stage-prep"
        className="relative z-10 min-h-[100svh] flex items-center py-16"
      >
        <div className="max-w-[1200px] mx-auto w-full px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="hidden lg:block lg:col-span-5" aria-hidden="true" />

          <div className="lg:col-span-7 space-y-5 [text-shadow:0_2px_4px_rgba(0,0,0,1),0_0_14px_rgba(0,0,0,0.95),0_0_28px_rgba(0,0,0,0.9)]">
            <div className="flex items-center justify-between border-b border-cyan-300/40 pb-3">
              <span className="font-mono text-xs text-cyan-200 font-bold">
                চকবাজার ক্লাসরুম · ওয়াসিম সারফারাজ
              </span>
              <span className="font-mono text-3xl sm:text-4xl font-black text-white tabular-nums">
                03 <span className="text-amber-300">/ 03</span>
              </span>
            </div>

            <h2 className="font-display text-2xl sm:text-4xl font-black text-white leading-[1.14] text-balance">
              ক্লাসরুম, ব্যাচ নোটিশ ও পরীক্ষার রেজাল্ট—সম্পূর্ণ সুশৃঙ্খল।
            </h2>

            <EmbeddedTutorialPlayer
              suspended={tutorialOpen}
              onOpenModal={() => setTutorialOpen(true)}
              onOpenPortal={() => onOpenPortal(undefined, 'student')}
            />

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onOpenPage('instructor')}
                className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-transparent border border-cyan-300/70 hover:border-cyan-200 rounded-lg transition-colors cursor-pointer"
              >
                <span>ইন্সট্রাক্টর ও সরাসরি যোগাযোগ</span>
                <ArrowRight className="w-4 h-4 text-cyan-200" />
              </button>
              <button
                type="button"
                onClick={() => onOpenPage('notices')}
                className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 text-xs sm:text-sm font-bold text-amber-200 hover:text-white transition-colors cursor-pointer"
              >
                <span>সকল ব্যাচের নোটিশ দেখো →</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* STAGE 04: Pure Borderless Portal Matrix Over Zone 4 Observatory Nexus */}
      <section
        id="stage-matrix"
        className="relative z-10 min-h-[100svh] flex items-center py-16 sm:py-20 border-t border-white/15"
      >
        <div className="max-w-[1200px] mx-auto w-full px-5 sm:px-8 space-y-10 [text-shadow:0_2px_4px_rgba(0,0,0,1),0_0_14px_rgba(0,0,0,0.95),0_0_28px_rgba(0,0,0,0.9)]">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <p className="font-mono text-xs text-cyan-200 mb-1.5 font-bold">
                WASIM SIR PHYSICS · PORTAL MATRIX · 04
              </p>
              <h2 className="font-display text-3xl sm:text-5xl font-black tracking-tight text-white text-balance">
                হাতের মুঠোয় সম্পূর্ণ ফিজিক্স প্ল্যাটফর্ম।
              </h2>
            </div>

            <button
              type="button"
              onClick={() => onOpenPortal(undefined, 'student')}
              className="inline-flex items-center gap-2 min-h-[46px] px-6 py-3 text-sm font-bold text-white bg-red-600 hover:bg-red-500 rounded-lg transition-colors cursor-pointer self-start md:self-auto whitespace-nowrap shadow-lg"
            >
              <UserCheck className="w-4 h-4 shrink-0" />
              <span>
                {isPaidStudent ? 'ক্লাসরুমে প্রবেশ করো' : 'স্টুডেন্ট রেজিস্ট্রেশন / লগইন'}
              </span>
            </button>
          </div>

          {/* Dedicated Portal Modules Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {PORTAL_CARDS.map((card) => {
              const Icon = card.icon;
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => onOpenPage(card.id)}
                  className="group text-left p-5 rounded-xl bg-transparent border border-white/25 hover:border-cyan-300 transition-colors flex items-center justify-between gap-4 cursor-pointer"
                >
                  <div className="min-w-0">
                    <h3 className="font-display text-base sm:text-lg font-bold text-white truncate">
                      {card.title}
                    </h3>
                    <p className="text-xs font-medium text-slate-100 truncate mt-1">
                      {card.sub}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 text-cyan-200 group-hover:translate-x-0.5 transition-transform">
                    <Icon className="w-5 h-5" />
                    <ArrowRight className="w-4 h-4" />
                  </div>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => onOpenPortal(undefined, 'student')}
              className="group text-left p-5 rounded-xl bg-transparent border border-amber-300/75 hover:border-amber-200 transition-colors flex items-center justify-between gap-4 cursor-pointer"
            >
              <div className="min-w-0">
                <h3 className="font-display text-base sm:text-lg font-bold text-white truncate">
                  স্টুডেন্ট ক্লাসরুম প্যানেল
                </h3>
                <p className="text-xs font-medium text-amber-200 truncate mt-1">
                  নিবন্ধিত শিক্ষার্থীর লগইন ও ক্লাস
                </p>
              </div>
              <ArrowRight className="w-5 h-5 text-amber-200 shrink-0 group-hover:translate-x-0.5 transition-transform" />
            </button>
          </div>

          {/* Structured 10 Chapters Grid */}
          <div className="pt-5 border-t border-white/20">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <span className="font-mono text-xs text-cyan-200 font-bold">
                HSC PHYSICS 1ST PAPER · ১০টি অধ্যায়
              </span>
              <span className="text-xs font-medium text-slate-100">
                অধ্যায়ে ক্লিক করলে পাঠ্যক্রম খুলবে
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              {CHAPTER_SHORT_LIST.map((ch) => (
                <button
                  key={ch.num}
                  type="button"
                  onClick={() => onOpenPage('curriculum')}
                  className="text-left p-3 rounded-lg bg-transparent border border-white/20 hover:border-cyan-300 transition-colors cursor-pointer"
                >
                  <span className="font-mono text-[11px] font-bold text-amber-200 block tabular-nums">
                    অধ্যায় {ch.num}
                  </span>
                  <span className="font-display text-xs sm:text-sm font-semibold text-white truncate block mt-0.5">
                    {ch.title}
                  </span>
                </button>
              ))}
            </div>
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
