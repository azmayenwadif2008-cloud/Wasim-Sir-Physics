import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Plus, Volume2, VolumeX } from 'lucide-react';
import { backgroundTune } from '../lib/backgroundTune';

interface GameSplashIntroProps {
  onFinish: () => void;
}

type IntroAct = 1 | 2 | 3 | 4 | 5;

const TOTAL_INTRO_MS = 20000;

const FEATURE_SQUIRCLES = [
  { label: '4K', sub: 'স্মার্টবোর্ড', bg: 'bg-sky-500' },
  { label: 'PDF', sub: 'বোর্ড নোট', bg: 'bg-rose-500' },
  { label: 'Lab', sub: 'সিমুলেশন', bg: 'bg-emerald-500' },
  { label: 'HSC ’২৮', sub: 'ভর্তি চলছে', bg: 'bg-amber-500' },
];

const ACHIEVER_CARDS = [
  {
    src: '/assets/aistudio/FB_IMG_1795659565214_67bd55f0.jpg',
    badge: '১২৭১ / ১৩০০',
    caption: 'মেধাবী সংবর্ধনা ও উপহার',
  },
  {
    src: '/assets/aistudio/FB_IMG_1795660459435_661747cb.jpg',
    badge: 'বোর্ড ৩য় স্থান',
    caption: 'চট্টগ্রাম বোর্ড · HSC ’২৮',
  },
  {
    src: '/assets/aistudio/FB_IMG_1795659691353_e082aedd.jpg',
    badge: 'বোর্ড ৪র্থ স্থান',
    caption: 'HSC ’২৮ ব্যাচ সম্মাননা',
  },
];

export function GameSplashIntro({ onFinish }: GameSplashIntroProps) {
  const [act, setAct] = useState<IntroAct>(1);
  const [pillStage, setPillStage] = useState<'ask' | 'brand' | 'tagline'>('ask');
  const [secondsLeft, setSecondsLeft] = useState<number>(20);
  const [exiting, setExiting] = useState(false);
  const [audioActive, setAudioActive] = useState<boolean>(() => backgroundTune.getIsPlaying());
  const finishedRef = useRef(false);

  const dismissIntro = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setExiting(true);
    window.setTimeout(() => {
      onFinish();
    }, 420);
  }, [onFinish]);

  useEffect(() => {
    const startTime = Date.now();

    const timers: number[] = [
      window.setTimeout(() => setPillStage('brand'), 1350),
      window.setTimeout(() => setPillStage('tagline'), 2600),
      window.setTimeout(() => setAct(2), 4000),
      window.setTimeout(() => setAct(3), 8200),
      window.setTimeout(() => setAct(4), 12600),
      window.setTimeout(() => setAct(5), 16600),
      window.setTimeout(dismissIntro, TOTAL_INTRO_MS),
    ];

    const countdownInterval = window.setInterval(() => {
      const elapsed = Date.now() - startTime;
      const remaining = Math.max(0, Math.ceil((TOTAL_INTRO_MS - elapsed) / 1000));
      setSecondsLeft(remaining);
    }, 250);

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
      window.clearInterval(countdownInterval);
    };
  }, [dismissIntro]);

  useEffect(() => {
    const unsubscribe = backgroundTune.subscribe((playing) => {
      setAudioActive(playing);
    });
    return unsubscribe;
  }, []);

  const handleToggleSound = (e: React.MouseEvent) => {
    e.stopPropagation();
    backgroundTune.initContext();
    const started = backgroundTune.toggle();
    setAudioActive(started);
    if (started) {
      backgroundTune.playSlideChime();
    }
  };

  const handleStageTap = () => {
    backgroundTune.initContext();
    backgroundTune.playSlideChime();
  };

  const isLightScene = act === 2;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="ওয়াসিম স্যার ফিজিক্স অ্যানিমেটেড ইন্ট্রো"
      onClick={handleStageTap}
      className={`fixed inset-0 z-[9999] flex flex-col justify-between overflow-hidden select-none transition-colors duration-500 ease-out ${
        isLightScene ? 'bg-[#F8FAFC] text-[#0F172A]' : 'bg-[#05070C] text-white'
      } ${exiting ? 'opacity-0 scale-105 pointer-events-none transition-all duration-400' : 'opacity-100 scale-100'}`}
    >
      {/* Ambient Chromatic Aura Backdrop */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {!isLightScene ? (
          <>
            <motion.div
              animate={{
                scale: [0.95, 1.15, 0.98],
                opacity: act === 5 ? 0.52 : 0.36,
              }}
              transition={{ duration: 4, ease: 'easeInOut', repeat: Infinity }}
              className="absolute left-1/2 top-1/2 h-[480px] w-[480px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-tr from-sky-500/35 via-emerald-400/25 to-rose-500/30 blur-3xl"
            />
            <motion.div
              animate={{
                scale: [1.05, 0.9, 1.1],
                opacity: 0.24,
              }}
              transition={{ duration: 5.5, ease: 'easeInOut', repeat: Infinity }}
              className="absolute left-1/2 top-1/2 h-[300px] w-[580px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-indigo-500/30 blur-3xl"
            />
          </>
        ) : (
          <motion.div
            initial={{ scale: 0.25, opacity: 0.85 }}
            animate={{ scale: 3, opacity: 0 }}
            transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
            className="absolute left-1/2 top-1/2 h-[380px] w-[380px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-tr from-emerald-400 via-sky-400 to-amber-300"
          />
        )}
      </div>

      {/* Top Controls Bar */}
      <div className="relative z-10 flex items-center justify-between gap-3 px-4 sm:px-8 pt-4 sm:pt-7">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] sm:text-xs font-mono font-semibold border transition-colors ${
              isLightScene
                ? 'bg-slate-900/5 border-slate-300 text-slate-700'
                : 'bg-white/10 border-white/15 text-sky-300'
            }`}
          >
            <span>0{act} / 05</span>
            <span aria-hidden="true">·</span>
            <span>{secondsLeft}s</span>
          </span>
          <span
            className={`hidden sm:inline text-xs font-mono tracking-wide truncate ${
              isLightScene ? 'text-slate-500' : 'text-slate-400'
            }`}
          >
            wasimsirphysics.dpdns.org
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleToggleSound}
            aria-label={audioActive ? 'মিউজিক বন্ধ করুন' : 'মিউজিক চালু করুন'}
            className={`inline-flex items-center gap-1.5 min-h-[42px] px-3.5 py-2 text-xs font-semibold rounded-full border transition-colors cursor-pointer whitespace-nowrap ${
              isLightScene
                ? 'text-slate-800 bg-slate-900/5 hover:bg-slate-900/10 border-slate-300'
                : 'text-slate-100 bg-white/10 hover:bg-white/20 border-white/15 backdrop-blur-md'
            }`}
          >
            {audioActive ? (
              <Volume2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            ) : (
              <VolumeX className="w-3.5 h-3.5 shrink-0" />
            )}
            <span className="hidden sm:inline">{audioActive ? 'সাউন্ড চালু' : 'সাউন্ড'}</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              dismissIntro();
            }}
            className={`inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 text-xs font-semibold rounded-full border transition-colors cursor-pointer whitespace-nowrap ${
              isLightScene
                ? 'text-slate-900 bg-slate-900/10 hover:bg-slate-900/15 border-slate-300'
                : 'text-white bg-white/15 hover:bg-white/25 border-white/25 backdrop-blur-md'
            }`}
          >
            <span>স্কিপ করো</span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0" />
          </button>
        </div>
      </div>

      {/* Choreographed 5-Act Center Stage */}
      <div className="relative z-10 flex flex-1 items-center justify-center px-5 sm:px-8 py-4">
        <AnimatePresence mode="wait">
          {/* ACT 1 (0s - 4.0s): Obsidian Light Search Pill */}
          {act === 1 && (
            <motion.div
              key="act-1"
              initial={{ opacity: 0.92, scale: 0.92, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 1.06 }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col items-center text-center w-full max-w-lg"
            >
              <div className="relative w-full rounded-full p-[2px] bg-gradient-to-r from-sky-400 via-emerald-400 to-rose-400 shadow-2xl shadow-sky-500/20">
                <div className="flex items-center gap-3.5 rounded-full bg-[#0C101A] px-4 py-3.5 sm:px-6 sm:py-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-sky-400 to-blue-600 text-white shadow-md">
                    <Plus className="h-5 w-5" />
                  </div>
                  <div className="flex-1 text-left overflow-hidden">
                    <AnimatePresence mode="wait">
                      {pillStage === 'ask' ? (
                        <motion.span
                          key="q-ask"
                          initial={{ opacity: 0.8, y: 4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -8 }}
                          transition={{ duration: 0.3 }}
                          className="block font-display text-lg sm:text-2xl font-semibold text-slate-200"
                        >
                          HSC Physics নিয়ে ভয়?
                        </motion.span>
                      ) : (
                        <motion.span
                          key="q-brand"
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
                          className="block font-display text-lg sm:text-2xl font-bold text-sky-300"
                        >
                          Wasim Sir Physics
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              </div>

              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{
                  opacity: pillStage === 'ask' ? 0 : 1,
                  y: pillStage === 'ask' ? 12 : 0,
                }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                className="mt-6 space-y-2"
              >
                <p className="font-display text-xl sm:text-2xl font-bold text-white">
                  যুক্তির আলোয় জয় করো পদার্থবিজ্ঞান
                </p>
                {pillStage === 'tagline' && (
                  <motion.p
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4 }}
                    className="text-sm sm:text-base text-emerald-300 font-medium"
                  >
                    চট্টগ্রামের প্রিমিয়ার HSC ফিজিক্স ডিজিটাল প্ল্যাটফর্ম
                  </motion.p>
                )}
              </motion.div>
            </motion.div>
          )}

          {/* ACT 2 (4.0s - 8.2s): Studio White Flash + Logo Halo + 4 Squircles */}
          {act === 2 && (
            <motion.div
              key="act-2"
              initial={{ opacity: 0, scale: 0.88 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.06 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col items-center text-center max-w-lg w-full"
            >
              <div className="relative mb-6 flex items-center justify-center">
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 7, ease: 'linear', repeat: Infinity }}
                  className="h-36 w-36 sm:h-44 sm:w-44 rounded-full p-[4px] bg-gradient-to-tr from-sky-400 via-amber-400 to-rose-500 shadow-xl shadow-sky-500/20"
                >
                  <div className="h-full w-full rounded-full bg-white p-3.5 flex items-center justify-center">
                    <img
                      src="/logo.png"
                      alt="Wasim Sir Physics"
                      className="h-full w-full object-contain rounded-full"
                    />
                  </div>
                </motion.div>
              </div>

              <motion.h1
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.12, duration: 0.4 }}
                className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-[#0F172A] text-balance"
              >
                Wasim Sir Physics
              </motion.h1>
              <motion.p
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.24, duration: 0.4 }}
                className="mt-1.5 font-display text-xl sm:text-2xl font-bold text-red-600"
              >
                ওয়াসিম স্যার ফিজিক্স
              </motion.p>

              <div className="mt-7 grid grid-cols-4 gap-3 sm:gap-4 max-w-md w-full">
                {FEATURE_SQUIRCLES.map((tile, idx) => (
                  <motion.div
                    key={tile.label}
                    initial={{ opacity: 0, scale: 0.72, y: 16 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    transition={{
                      delay: 0.25 + idx * 0.12,
                      duration: 0.42,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className="flex flex-col items-center gap-2"
                  >
                    <div
                      className={`h-14 w-14 sm:h-16 sm:w-16 rounded-2xl ${tile.bg} flex items-center justify-center text-white font-display text-xs sm:text-sm font-extrabold shadow-lg`}
                    >
                      {tile.label}
                    </div>
                    <span className="text-[11px] sm:text-xs font-semibold text-slate-700 whitespace-nowrap">
                      {tile.sub}
                    </span>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}

          {/* ACT 3 (8.2s - 12.6s): Kinetic Vector & Projectile Simulation Stage */}
          {act === 3 && (
            <motion.div
              key="act-3"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col items-center text-center w-full max-w-xl"
            >
              <div className="w-full rounded-3xl border border-white/15 bg-[#0C1220]/90 p-5 sm:p-7 shadow-2xl shadow-sky-500/10 backdrop-blur-md">
                <div className="flex items-center justify-between text-xs font-mono text-sky-300 mb-3">
                  <span>INTERACTIVE PHYSICS LAB</span>
                  <span>v₀ = 28 m/s · θ = 45°</span>
                </div>

                {/* Live Animated SVG Projectile Trajectory */}
                <svg
                  viewBox="0 0 420 150"
                  className="w-full h-36 sm:h-44 overflow-visible"
                  aria-hidden="true"
                >
                  {/* Axes */}
                  <line x1="20" y1="130" x2="400" y2="130" stroke="#334155" strokeWidth="1.5" />
                  <line x1="20" y1="18" x2="20" y2="130" stroke="#334155" strokeWidth="1.5" />

                  {/* Dashed Reference Peak */}
                  <line
                    x1="210"
                    y1="28"
                    x2="210"
                    y2="130"
                    stroke="#38BDF8"
                    strokeWidth="1"
                    strokeDasharray="4 4"
                    opacity="0.45"
                  />

                  {/* Parabolic Arc */}
                  <motion.path
                    d="M 20 130 Q 210 -70 390 130"
                    fill="none"
                    stroke="url(#trajGrad)"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 2.2, ease: [0.16, 1, 0.3, 1] }}
                  />

                  {/* Launch Velocity Arrow */}
                  <motion.line
                    x1="20"
                    y1="130"
                    x2="82"
                    y2="72"
                    stroke="#FBBF24"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    initial={{ pathLength: 0, opacity: 0 }}
                    animate={{ pathLength: 1, opacity: 1 }}
                    transition={{ delay: 0.2, duration: 0.7 }}
                  />

                  {/* Glowing Photon Peak Dot */}
                  <motion.circle
                    cx="210"
                    cy="30"
                    r="6"
                    fill="#34D399"
                    initial={{ scale: 0, opacity: 0 }}
                    animate={{ scale: [0, 1.35, 1], opacity: 1 }}
                    transition={{ delay: 1.05, duration: 0.55 }}
                  />
                  <motion.circle
                    cx="390"
                    cy="130"
                    r="6"
                    fill="#F43F5E"
                    initial={{ scale: 0, opacity: 0 }}
                    animate={{ scale: [0, 1.35, 1], opacity: 1 }}
                    transition={{ delay: 2.05, duration: 0.45 }}
                  />

                  <defs>
                    <linearGradient id="trajGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#38BDF8" />
                      <stop offset="50%" stopColor="#34D399" />
                      <stop offset="100%" stopColor="#F43F5E" />
                    </linearGradient>
                  </defs>
                </svg>

                <div className="mt-2 flex flex-wrap items-center justify-center gap-2 text-xs font-mono text-slate-300">
                  <span className="rounded-lg bg-white/5 border border-white/10 px-2.5 py-1 text-amber-300">
                    R = v₀² sin(2θ) / g
                  </span>
                  <span className="rounded-lg bg-white/5 border border-white/10 px-2.5 py-1 text-sky-300">
                    H = v₀² sin²(θ) / 2g
                  </span>
                </div>
              </div>

              <motion.h2
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.35, duration: 0.45 }}
                className="mt-6 font-display text-2xl sm:text-3xl font-bold text-white text-balance"
              >
                মুখস্থ নয় — প্রতিটি সূত্র দেখো লাইভ সিমুলেশনে
              </motion.h2>
              <motion.p
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.55, duration: 0.45 }}
                className="mt-2 text-sm sm:text-base text-sky-300 font-medium"
              >
                ভেক্টর · গতিবিদ্যা · নিউটনীয় বলবিদ্যা · ১০টি পূর্ণ অধ্যায় (১০২+ ৪কে ক্লাস)
              </motion.p>
            </motion.div>
          )}

          {/* ACT 4 (12.6s - 16.6s): Top Board Achievers & Academic Pride */}
          {act === 4 && (
            <motion.div
              key="act-4"
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.04 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col items-center text-center w-full max-w-2xl"
            >
              <motion.p
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35 }}
                className="text-xs font-mono uppercase tracking-widest text-amber-300 mb-2"
              >
                CHATTOGRAM BOARD TOPPERS · HSC ’28
              </motion.p>
              <motion.h2
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1, duration: 0.4 }}
                className="font-display text-2xl sm:text-4xl font-bold text-white mb-6 text-balance"
              >
                সেরা মেধাবীদের প্রথম পছন্দ ওয়াসিম স্যার
              </motion.h2>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 w-full">
                {ACHIEVER_CARDS.map((card, idx) => (
                  <motion.div
                    key={card.badge}
                    initial={{ opacity: 0, y: 20, scale: 0.92 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{
                      delay: 0.16 + idx * 0.16,
                      duration: 0.45,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className="overflow-hidden rounded-2xl border border-amber-400/30 bg-[#10141E] shadow-xl"
                  >
                    <div className="h-32 sm:h-40 w-full overflow-hidden bg-slate-900">
                      <img
                        src={card.src}
                        alt={card.caption}
                        className="h-full w-full object-cover object-top"
                      />
                    </div>
                    <div className="p-3 text-left">
                      <p className="font-display text-sm font-bold text-amber-300">{card.badge}</p>
                      <p className="text-xs text-slate-300 mt-0.5">{card.caption}</p>
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}

          {/* ACT 5 (16.6s - 20.0s): Equalizer Finale & Portal Launch */}
          {act === 5 && (
            <motion.div
              key="act-5"
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1.02 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col items-center text-center max-w-lg w-full"
            >
              {/* GPU-Compositor Animated Equalizer Bars */}
              <div className="mb-7 flex items-center justify-center gap-2.5 h-16">
                {[0, 1, 2, 3, 4].map((bar) => (
                  <motion.span
                    key={bar}
                    animate={{
                      scaleY: [0.35, 1 - (bar % 2) * 0.2, 0.45, 0.95 - bar * 0.08, 0.4],
                    }}
                    transition={{
                      duration: 0.85,
                      repeat: Infinity,
                      repeatType: 'mirror',
                      delay: bar * 0.1,
                      ease: 'easeInOut',
                    }}
                    className="h-14 w-2.5 origin-center rounded-full bg-gradient-to-b from-sky-300 via-teal-400 to-emerald-400"
                  />
                ))}
              </div>

              <h2 className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-white text-balance">
                স্বাগতম ওয়াসিম স্যার ফিজিক্স পোর্টালে
              </h2>
              <p className="mt-3 text-sm sm:text-base text-sky-300 font-medium">
                রেকর্ডেড ক্লাস · বোর্ড PDF নোট · রেজাল্ট ও লাইভ ল্যাব
              </p>
              <p className="mt-2 text-xs sm:text-sm text-slate-400">
                মতিটাওয়ার ৫ম তলা, চকবাজার, চট্টগ্রাম · HSC ’২৮ ভর্তি চলছে
              </p>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  dismissIntro();
                }}
                className="mt-7 inline-flex items-center gap-2 min-h-[46px] px-6 py-3 rounded-full bg-gradient-to-r from-sky-500 to-emerald-500 text-slate-950 font-display text-sm font-bold shadow-lg shadow-sky-500/25 hover:brightness-110 transition-all cursor-pointer"
              >
                <span>এখনই পোর্টালে প্রবেশ করো</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom 20s Progress Hairline */}
      <div className="relative z-10 mx-auto w-full max-w-sm px-6 pb-6 sm:pb-9">
        <div
          className={`h-1.5 w-full overflow-hidden rounded-full ${
            isLightScene ? 'bg-slate-200' : 'bg-white/15'
          }`}
        >
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: TOTAL_INTRO_MS / 1000, ease: 'linear' }}
            className="h-full w-full origin-left rounded-full bg-gradient-to-r from-sky-400 via-emerald-400 to-rose-400"
          />
        </div>
      </div>
    </div>
  );
}
