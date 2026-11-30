import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Atom,
  Award,
  Bell,
  CheckCircle2,
  ChevronRight,
  Download,
  ExternalLink,
  FileText,
  KeyRound,
  Lock,
  Mail,
  Maximize2,
  MousePointerClick,
  Pause,
  Phone,
  Play,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  UserCheck,
  Video,
  Wifi,
} from 'lucide-react';
import { backgroundTune } from '../lib/backgroundTune';
import { smartVoice } from '../lib/smartVoice';
import {
  TOTAL_DURATION_SEC,
  TUTORIAL_STEPS,
  formatTimestamp,
  type TutorialStep,
} from './StudentTutorialModal';

interface EmbeddedTutorialPlayerProps {
  suspended?: boolean;
  onOpenModal: () => void;
  onOpenPortal: () => void;
}

export function EmbeddedTutorialPlayer({
  suspended = false,
  onOpenModal,
  onOpenPortal,
}: EmbeddedTutorialPlayerProps) {
  const [isPlaying, setIsPlaying] = useState(true);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [autoplayBlocked, setAutoplayBlocked] = useState(() => backgroundTune.getIsAutoplayBlocked());

  const effectivePlaying = isPlaying && !suspended;
  const lastSpokenStepRef = useRef<number>(-1);
  const rafRef = useRef<number | null>(null);
  const lastFrameTimeRef = useRef<number | null>(null);

  const stepOffsets = useMemo(() => {
    let acc = 0;
    return TUTORIAL_STEPS.map((s) => {
      const start = acc;
      acc += s.durationSec;
      return { start, end: acc, step: s };
    });
  }, []);

  const currentStepIdx = useMemo(() => {
    const idx = stepOffsets.findIndex((item) => elapsedSec < item.end);
    return idx === -1 ? TUTORIAL_STEPS.length - 1 : idx;
  }, [elapsedSec, stepOffsets]);

  const currentOffset = stepOffsets[currentStepIdx];
  const currentStep = currentOffset.step;
  const localStepProgress = Math.min(
    1,
    Math.max(0, (elapsedSec - currentOffset.start) / currentStep.durationSec),
  );

  const stopSpeech = useCallback(() => {
    smartVoice.cancel();
  }, []);

  const speakCurrentStep = useCallback((step: TutorialStep) => {
    backgroundTune.playSlideChime();
    smartVoice.speak(step.narrationBn);
  }, []);

  const unlockAudio = useCallback(() => {
    backgroundTune.initContext();
    if (effectivePlaying) {
      backgroundTune.start();
    }
    if (!smartVoice.getIsSpeaking() && effectivePlaying) {
      backgroundTune.playSlideChime();
      smartVoice.unlockAudio(currentStep.narrationBn);
    } else {
      smartVoice.unlockAudio();
    }
  }, [currentStep.narrationBn, effectivePlaying]);

  useEffect(() => {
    return backgroundTune.subscribeBlockState(setAutoplayBlocked);
  }, []);

  // Keep sound ON by default: attempt immediate start + attach capture-phase listeners until browser audio is audibly playing
  useEffect(() => {
    if (!effectivePlaying) return;

    backgroundTune.start();

    const tryResumeAudio = () => {
      unlockAudio();
      window.setTimeout(() => {
        if (backgroundTune.isAudioAudibleNow() && backgroundTune.isContextRunning()) {
          detach();
        }
      }, 180);
    };

    const onVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible' && !backgroundTune.isAudioAudibleNow()) {
        backgroundTune.start();
      }
    };

    const events = ['click', 'touchend', 'pointerup', 'mouseup', 'keydown', 'pointerdown', 'touchstart'] as const;

    const detach = () => {
      events.forEach((ev) => {
        document.removeEventListener(ev, tryResumeAudio, true);
      });
      window.removeEventListener('focus', onVisibilityOrFocus);
      document.removeEventListener('visibilitychange', onVisibilityOrFocus);
    };

    if (!backgroundTune.isAudioAudibleNow() || !backgroundTune.isContextRunning()) {
      events.forEach((ev) => {
        document.addEventListener(ev, tryResumeAudio, { capture: true, passive: true });
      });
      window.addEventListener('focus', onVisibilityOrFocus);
      document.addEventListener('visibilitychange', onVisibilityOrFocus);
    }

    return detach;
  }, [effectivePlaying, unlockAudio]);

  // Stop audio cleanly if EmbeddedTutorialPlayer unmounts (e.g., user navigates away from home)
  useEffect(() => {
    return () => {
      smartVoice.cancel();
      backgroundTune.stop();
    };
  }, []);

  // Main playback loop (runs continuously)
  useEffect(() => {
    if (!effectivePlaying) {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      lastFrameTimeRef.current = null;
      stopSpeech();
      backgroundTune.stop();
      return;
    }

    backgroundTune.start();

    const tick = (now: number) => {
      if (lastFrameTimeRef.current === null) {
        lastFrameTimeRef.current = now;
      }
      const delta = (now - lastFrameTimeRef.current) / 1000;
      lastFrameTimeRef.current = now;

      setElapsedSec((prev) => {
        const next = prev + delta;
        // Loop back to Step 0 when whole tutorial finishes
        if (next >= TOTAL_DURATION_SEC) {
          lastSpokenStepRef.current = -1;
          return 0;
        }
        return next;
      });

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      lastFrameTimeRef.current = null;
    };
  }, [effectivePlaying, stopSpeech]);

  // Synchronize audio chime & smart voiceover whenever step advances
  useEffect(() => {
    if (!effectivePlaying) return;
    if (lastSpokenStepRef.current !== currentStepIdx) {
      lastSpokenStepRef.current = currentStepIdx;
      speakCurrentStep(currentStep);
    }
  }, [effectivePlaying, currentStepIdx, currentStep, speakCurrentStep]);

  const handleTogglePlay = () => {
    const next = !isPlaying;
    setIsPlaying(next);
    if (!next) {
      stopSpeech();
      backgroundTune.stop();
    } else {
      backgroundTune.initContext();
      backgroundTune.start();
      smartVoice.unlockAudio(currentStep.narrationBn);
      lastSpokenStepRef.current = -1;
    }
  };

  const jumpToStep = (idx: number) => {
    const safeIdx = Math.max(0, Math.min(TUTORIAL_STEPS.length - 1, idx));
    lastSpokenStepRef.current = -1;
    setElapsedSec(stepOffsets[safeIdx].start);
    if (!isPlaying) {
      setIsPlaying(true);
    }
    unlockAudio();
  };

  return (
    <div
      onClick={() => {
        if (effectivePlaying && (!backgroundTune.isAudioAudibleNow() || autoplayBlocked)) {
          unlockAudio();
        }
      }}
      className="relative rounded-2xl p-2.5 sm:p-4 bg-gradient-to-b from-[#16192E] via-[#0E1220] to-[#080B14] border-2 border-indigo-500/60 shadow-[0_16px_50px_rgba(99,102,241,0.22)] ring-1 ring-white/10 flex flex-col justify-between overflow-hidden"
    >
      {/* Top Video Chassis Bar */}
      <div className="px-3 py-2.5 bg-[#0A0D18]/90 backdrop-blur-md rounded-xl border border-indigo-400/25 flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-bold tracking-wider uppercase shrink-0 shadow-sm">
            <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
            <span>HD VIDEO</span>
          </span>
          <span className="text-xs sm:text-sm font-bold text-slate-100 truncate flex items-center gap-1.5">
            <span>ওয়াসিম স্যার ফিজিক্স</span>
            <span className="text-slate-400 hidden sm:inline">·</span>
            <span className="text-sky-300 hidden sm:inline font-normal">মোবাইল স্ক্রিন ভিডিও গাইড</span>
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Fullscreen Expand Button ("boro kore dekhar option") */}
          <button
            type="button"
            onClick={onOpenModal}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-indigo-50 bg-indigo-600 hover:bg-indigo-500 border border-indigo-400/60 rounded-lg transition-all cursor-pointer whitespace-nowrap shadow-md hover:scale-[1.02]"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span>বড় পর্দায় দেখো</span>
          </button>
        </div>
      </div>

      {/* Main Video Stage: Displays High-Fidelity Mobile Screen View without clutter */}
      <div className="relative rounded-xl overflow-hidden border border-slate-800 bg-[#060810] shadow-2xl p-2 sm:p-4 flex flex-col justify-between min-h-[380px] sm:min-h-[460px]">
        {/* Top HUD Row */}
        <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-white/10 z-10">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="text-[11px] font-bold px-2.5 py-0.5 rounded-md text-slate-950 font-sans shadow-sm"
              style={{ backgroundColor: currentStep.accentHex }}
            >
              {currentStep.badgeText}
            </span>
            <span className="hidden sm:inline font-mono text-[11px] text-slate-300 bg-black/60 px-2 py-0.5 rounded border border-white/10 truncate">
              {currentStep.urlPath}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="font-mono text-xs font-semibold text-slate-200 tabular-nums bg-black/70 px-2.5 py-0.5 rounded border border-white/10">
              {formatTimestamp(elapsedSec)} / {formatTimestamp(TOTAL_DURATION_SEC)}
            </span>
          </div>
        </div>

        {/* Non-blocking Tap-to-Unblock hint ONLY if browser strictly blocked initial autoplay before first gesture */}
        {effectivePlaying && autoplayBlocked && (
          <div className="mt-2 mx-auto z-20 px-3 py-1 rounded-full bg-amber-500/95 text-slate-950 text-[11px] font-bold shadow-lg animate-pulse cursor-pointer">
            🔊 টিউন ও ভয়েস শুনতে স্ক্রিনে একবার ট্যাপ করো
          </div>
        )}

        {/* Paused Overlay */}
        {!isPlaying && (
          <div
            onClick={handleTogglePlay}
            className="absolute inset-0 z-30 bg-black/60 backdrop-blur-[2px] flex flex-col items-center justify-center gap-2 cursor-pointer"
          >
            <div className="w-16 h-16 rounded-full bg-purple-600 text-white flex items-center justify-center shadow-[0_0_30px_rgba(168,85,247,0.8)] transform transition-transform hover:scale-110">
              <Play className="w-8 h-8 fill-current ml-1" />
            </div>
            <span className="text-xs font-bold text-slate-100 bg-black/80 px-3 py-1 rounded-full border border-white/20">
              চালু করতে ক্লিক করো (Resume)
            </span>
          </div>
        )}

        {/* =========================================================================
            REAL MOBILE SCREEN DEVICE MOCKUP (Clean, legible, zero clutter / hijibiji)
           ========================================================================= */}
        <div className="my-auto py-2 flex items-center justify-center z-10">
          <div className="w-full max-w-[340px] sm:max-w-[360px] rounded-[2.2rem] p-2 bg-gradient-to-b from-slate-700 via-slate-800 to-slate-900 border-2 border-slate-600/70 shadow-[0_20px_60px_rgba(0,0,0,0.8)] ring-1 ring-white/10">
            {/* Phone Screen Glass */}
            <div className="relative rounded-[1.8rem] bg-[#0A0D16] border border-slate-700/80 overflow-hidden flex flex-col h-[350px] sm:h-[370px] select-none shadow-inner">
              {/* Smartphone Status Bar */}
              <div className="px-4 py-1.5 bg-[#090C14] flex items-center justify-between text-[10px] font-semibold text-slate-300 border-b border-white/5 shrink-0">
                <span>10:30</span>
                {/* Dynamic Island / Notch */}
                <div className="w-16 h-3 rounded-full bg-black border border-slate-800 flex items-center justify-center gap-1">
                  <span className="w-1 h-1 rounded-full bg-indigo-500/60" />
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-400" />
                </div>
                <div className="flex items-center gap-1 font-mono text-[9px]">
                  <span>5G</span>
                  <Wifi className="w-2.5 h-2.5 text-slate-300" />
                  <span className="text-[10px]">100%</span>
                </div>
              </div>

              {/* Mobile Browser Address Bar */}
              <div className="px-3 py-1 bg-[#101422] border-b border-white/5 flex items-center justify-between gap-1 text-[10px] text-slate-400 shrink-0">
                <div className="flex items-center gap-1 min-w-0">
                  <Lock className="w-2.5 h-2.5 text-green-400" />
                  <span className="font-mono text-[10px] text-slate-200 truncate">wasimsirphysics.web.app</span>
                </div>
                <span className="text-[9px] px-1.5 py-0.2 rounded bg-indigo-950/80 text-indigo-300 border border-indigo-500/30 font-semibold">
                  SSL ✓
                </span>
              </div>

              {/* Mobile Viewport Content Area */}
              <div className="flex-1 overflow-hidden p-2.5 flex flex-col justify-between bg-gradient-to-b from-[#0D111E] to-[#070912]">
                {/* SCENE 0: STUDENT WELCOME & INTRO */}
                {currentStepIdx === 0 && (
                  <div className="my-auto text-center space-y-2.5 py-1">
                    <div className="w-12 h-12 mx-auto rounded-2xl bg-gradient-to-tr from-purple-600 via-indigo-500 to-sky-400 flex items-center justify-center shadow-[0_0_24px_rgba(99,102,241,0.55)]">
                      <Atom className="w-7 h-7 text-white" />
                    </div>

                    <div className="space-y-0.5">
                      <div className="text-[10px] font-bold text-pink-300 uppercase tracking-wider">
                        স্বাগতম · এইচএসসি পদার্থবিজ্ঞান
                      </div>
                      <h4 className="font-display text-sm font-extrabold text-white tracking-tight">
                        ওয়াসিম স্যার ফিজিক্স
                      </h4>
                      <p className="text-[10px] font-semibold text-sky-300">
                        কঠিন সূত্র নয়—যুক্তির আলোয় জয় করো পদার্থবিজ্ঞান
                      </p>
                    </div>

                    <div className="p-2.5 rounded-xl bg-slate-900/95 border border-indigo-500/40 text-[10px] text-slate-200 leading-snug space-y-1 text-left shadow-md">
                      <div className="font-bold text-sky-300 flex items-center gap-1">
                        <Sparkles className="w-3 h-3 text-pink-400" />
                        <span>ডিজিটাল ক্লাসরুম গাইড</span>
                      </div>
                      <p className="text-slate-300">
                        মোবাইল স্ক্রিনে কীভাবে নতুন রেজিস্ট্রেশন, লগইন, রেকর্ডেড ক্লাস ও বোর্ড নোট পাবে তা দেখানো হচ্ছে।
                      </p>
                    </div>
                  </div>
                )}

                {/* SCENE 1: MOBILE HOMEPAGE & STUDENT PANEL ENTRY */}
                {currentStepIdx === 1 && (
                  <div className="my-auto space-y-2 text-left">
                    {/* Mobile Site Header */}
                    <div className="flex items-center justify-between p-2 rounded-lg bg-slate-900/90 border border-slate-700/80">
                      <div className="font-display text-xs font-bold text-white flex items-center gap-1">
                        <Atom className="w-3.5 h-3.5 text-indigo-400" />
                        <span>ওয়াসিম স্যার ফিজিক্স</span>
                      </div>

                      {/* Glowing Target Box: Student Panel */}
                      <div className="relative rounded-md border-2 border-purple-400 shadow-[0_0_15px_rgba(168,85,247,0.8)] bg-purple-950/60 p-0.5 animate-pulse">
                        <span className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-bold text-white bg-purple-600 rounded">
                          <UserCheck className="w-3 h-3" />
                          <span>স্টুডেন্ট প্যানেল</span>
                        </span>
                        <span className="absolute -bottom-5 right-0 whitespace-nowrap px-1.5 py-0.2 text-[8px] font-bold rounded bg-purple-500 text-white shadow">
                          ১. এখানে ট্যাপ করো
                        </span>
                        <MousePointerClick className="w-4 h-4 absolute -bottom-2 -left-2 text-purple-200 drop-shadow" />
                      </div>
                    </div>

                    {/* Mobile Hero Card */}
                    <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-700/80 space-y-1.5">
                      <div className="text-[9px] font-bold text-sky-300 uppercase tracking-wider">
                        চট্টগ্রামের বৃহত্তম ক্লাসরুম
                      </div>
                      <div className="font-display text-xs font-bold text-slate-100 leading-snug">
                        কঠিন সূত্র নয়—যুক্তির আলোয় জয় করো পদার্থবিজ্ঞান।
                      </div>
                      <div className="pt-1">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 text-[10px] font-semibold text-slate-950 bg-slate-200 rounded-md shadow-sm">
                          <span>স্টুডেন্ট রেজিস্ট্রেশন / লগইন</span>
                          <ArrowRight className="w-2.5 h-2.5" />
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* SCENE 2: MOBILE REGISTRATION FORM */}
                {currentStepIdx === 2 && (
                  <div className="my-auto space-y-1.5 text-left">
                    {/* Tabs */}
                    <div className="grid grid-cols-2 gap-1 p-0.5 bg-slate-950 border border-slate-800 rounded-lg text-[10px] font-bold">
                      <div className="py-1 text-center text-slate-400">লগইন</div>
                      <div className="relative rounded bg-purple-600 text-white py-1 text-center border-2 border-pink-400 shadow-[0_0_12px_rgba(244,114,182,0.7)]">
                        <span>নতুন রেজিস্ট্রেশন ✓</span>
                        <span className="absolute -bottom-4 left-1/2 -translate-x-1/2 whitespace-nowrap px-1 text-[8px] font-bold rounded bg-pink-500 text-white">
                          ১. এখানে চাপো
                        </span>
                      </div>
                    </div>

                    {/* Inputs */}
                    <div className="relative rounded-xl border-2 border-pink-400/90 shadow-[0_0_16px_rgba(244,114,182,0.4)] p-1.5 bg-slate-950 space-y-1 text-[9px]">
                      <div className="p-1 rounded bg-slate-900 border border-slate-700 flex justify-between">
                        <span className="text-slate-400">নাম:</span>
                        <span className="font-bold text-white">নাফিস রহমান</span>
                      </div>
                      <div className="p-1 rounded bg-slate-900 border border-slate-700 flex justify-between font-mono">
                        <span className="text-slate-400">মোবাইল:</span>
                        <span className="text-sky-300 font-bold">01712345678</span>
                      </div>
                      <div className="p-1 rounded bg-slate-900 border border-slate-700 flex justify-between font-mono">
                        <span className="text-slate-400">Gmail:</span>
                        <span className="text-pink-300 font-bold">nafis@gmail.com</span>
                      </div>
                      <div className="p-1 rounded bg-slate-900 border border-slate-700 flex justify-between">
                        <span className="text-slate-400">পাসওয়ার্ড:</span>
                        <span className="text-purple-300 font-bold">••••••••</span>
                      </div>
                      <span className="absolute -bottom-4 left-1/2 -translate-x-1/2 whitespace-nowrap px-1 text-[8px] font-bold rounded bg-pink-500 text-white">
                        ২. তথ্য দিয়ে সাবমিট করো
                      </span>
                    </div>

                    <div className="pt-2">
                      <div className="py-1.5 text-center text-[10px] font-bold text-white bg-purple-600 rounded-lg shadow">
                        রেজিস্ট্রেশন সম্পন্ন করো
                      </div>
                    </div>
                  </div>
                )}

                {/* SCENE 3: MOBILE GMAIL VERIFICATION & APPROVAL */}
                {currentStepIdx === 3 && (
                  <div className="my-auto space-y-2 text-left">
                    {/* Simulated Mobile Notification */}
                    <div className="p-1.5 rounded-lg bg-sky-950/80 border border-sky-500/50 flex items-center gap-1.5 text-[9px] text-sky-200">
                      <Mail className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                      <div className="min-w-0 truncate">
                        <span className="font-bold">Gmail ইনবক্স:</span> ভেরিফিকেশন লিংক পাঠানো হয়েছে
                      </div>
                    </div>

                    <div className="p-2 rounded-xl bg-slate-900 border border-slate-700 space-y-1.5 text-[10px]">
                      <div className="text-slate-300 text-[9px]">
                        ইনবক্সের লিংকে ক্লিক করার পর নিচের বাটনে চাপ দাও:
                      </div>

                      {/* Glowing Button */}
                      <div className="relative rounded-lg border-2 border-sky-400 shadow-[0_0_15px_rgba(56,189,248,0.7)] p-0.5">
                        <div className="py-1.5 text-center font-bold text-white bg-purple-600 rounded">
                          আমি ভেরিফাই করেছি (এগিয়ে যাও)
                        </div>
                        <span className="absolute -bottom-4 left-1/2 -translate-x-1/2 whitespace-nowrap px-1.5 text-[8px] font-bold rounded bg-sky-400 text-slate-950">
                          ভেরিফাই করে এখানে চাপ দাও
                        </span>
                        <MousePointerClick className="w-4 h-4 absolute -bottom-2 -right-1 text-sky-200 drop-shadow" />
                      </div>
                    </div>

                    <div className="pt-1">
                      <div className="p-1.5 rounded-lg bg-green-950/70 border border-green-500/60 text-[9px] font-semibold text-green-300 flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-green-400 shrink-0" />
                        <span>অ্যাডমিন অনুমোদন করলেই ক্লাসরুম চালু!</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* SCENE 4: MOBILE UNIFIED LOGIN (MOBILE OR GMAIL IN ONE FIELD) */}
                {currentStepIdx === 4 && (
                  <div className="my-auto space-y-2 text-left">
                    <div className="text-[10px] font-bold text-slate-200 text-center">
                      একই ঘরে মোবাইল নাম্বার অথবা Gmail দিয়ে লগইন
                    </div>

                    {/* Glowing Single Unified Input Box */}
                    <div className="relative rounded-xl border-2 border-indigo-400 shadow-[0_0_16px_rgba(129,140,248,0.6)] p-2 bg-slate-950 space-y-1">
                      <div className="flex items-center justify-between text-[9px] font-semibold">
                        <span className="text-slate-300">মোবাইল নাম্বার অথবা Gmail</span>
                        <span className="text-sky-300 font-mono">Mobile / Gmail</span>
                      </div>
                      <div className="flex items-center gap-1.5 font-mono text-[10px] text-slate-100">
                        {localStepProgress < 0.5 ? (
                          <Phone className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                        ) : (
                          <Mail className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                        )}
                        <span className="truncate">
                          {localStepProgress < 0.5 ? '01712345678' : 'nafis.hsc28@gmail.com'}
                        </span>
                      </div>
                      <span className="absolute -bottom-4 left-1/2 -translate-x-1/2 whitespace-nowrap px-1.5 text-[8px] font-bold rounded bg-indigo-500 text-white">
                        {localStepProgress < 0.5 ? 'মোবাইল নাম্বার লেখো' : 'অথবা Gmail লেখো'}
                      </span>
                    </div>

                    <div className="p-1.5 rounded bg-slate-950 border border-slate-700 font-mono text-[10px] text-slate-300 flex items-center gap-1.5">
                      <KeyRound className="w-3 h-3 text-slate-400" />
                      <span>পাসওয়ার্ড: ••••••••</span>
                    </div>

                    <div className="py-1.5 text-center text-[10px] font-bold text-white bg-purple-600 rounded-lg shadow">
                      স্টুডেন্ট প্যানেলে প্রবেশ করো →
                    </div>
                  </div>
                )}

                {/* SCENE 5: MOBILE CLASSROOM & BOARD PDF */}
                {currentStepIdx === 5 && (
                  <div className="my-auto space-y-2 text-left">
                    {/* Video Card */}
                    <div className="p-2 rounded-xl bg-slate-950 border border-slate-700 space-y-1.5">
                      <div className="flex items-center justify-between text-[9px] text-slate-300">
                        <span className="font-bold text-white truncate">অধ্যায় ০২ · লেকচার ০১</span>
                        <span className="font-mono text-sky-400">42:15</span>
                      </div>

                      <div className="relative aspect-video rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-center">
                        <div className="w-8 h-8 rounded-full bg-sky-400 text-slate-950 flex items-center justify-center shadow">
                          <Play className="w-4 h-4 fill-current ml-0.5" />
                        </div>
                      </div>

                      {/* Glowing PDF Button directly under video */}
                      <div className="relative rounded-lg border-2 border-green-400 shadow-[0_0_16px_rgba(74,222,128,0.7)] p-0.5">
                        <div className="inline-flex w-full items-center justify-center gap-1 py-1 text-[10px] font-bold text-slate-950 bg-sky-400 rounded">
                          <FileText className="w-3 h-3" />
                          <span>Board PDF Note</span>
                        </div>
                        <span className="absolute -bottom-4 left-1/2 -translate-x-1/2 whitespace-nowrap px-1 text-[8px] font-bold rounded bg-green-500 text-slate-950">
                          PDF ডাউনলোড করো
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* SCENE 6: MOBILE RESULTS & HELPLINE */}
                {currentStepIdx === 6 && (
                  <div className="my-auto space-y-2 text-left">
                    <div className="p-2 rounded-xl bg-slate-950 border border-pink-500/60 space-y-0.5">
                      <div className="text-[9px] font-bold text-pink-300">ব্যক্তিগত পরীক্ষার রেজাল্ট</div>
                      <div className="font-mono text-base font-extrabold text-white">94 / 100 (Top 5)</div>
                      <div className="text-[9px] text-slate-400">CQ: 69 · MCQ: 25 · Merit #3</div>
                    </div>

                    <div className="p-2 rounded-xl bg-slate-950 border border-green-500/60 space-y-1">
                      <div className="text-[9px] font-bold text-green-300">ব্যাচ নোটিশ ও সাপোর্ট</div>
                      <div className="font-mono text-[10px] text-sky-300 font-bold">
                        📞 +880 1600-653568
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Bottom Smartphone Indicator Bar */}
              <div className="py-1 bg-[#070912] flex justify-center shrink-0">
                <div className="w-24 h-1 rounded-full bg-slate-600/70" />
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Subtitle Caption Strip */}
        <div className="px-3.5 py-2.5 bg-black/85 backdrop-blur-md border border-white/15 rounded-xl text-center z-10 shadow-lg">
          <p className="text-xs sm:text-sm font-semibold text-slate-100 leading-snug">
            {currentStep.subtitleBn}
          </p>
        </div>
      </div>

      {/* Video Player Scrubber & Transport Controls */}
      <div className="px-2 sm:px-3 pt-3 pb-1 space-y-2">
        {/* Scrubber timeline */}
        <div className="flex items-center gap-2">
          <span className="font-mono text-[11px] text-slate-300 tabular-nums w-8">
            {formatTimestamp(elapsedSec)}
          </span>
          <input
            type="range"
            min={0}
            max={TOTAL_DURATION_SEC}
            step={0.1}
            value={elapsedSec}
            aria-label="ভিডিও টাইমলাইন স্ক্রাবার"
            onChange={(e) => {
              lastSpokenStepRef.current = -1;
              setElapsedSec(Number(e.target.value));
            }}
            className="flex-1 accent-indigo-400 cursor-pointer h-1.5 bg-slate-800 rounded-lg"
          />
          <span className="font-mono text-[11px] text-slate-400 tabular-nums w-8 text-right">
            {formatTimestamp(TOTAL_DURATION_SEC)}
          </span>
        </div>

        {/* Bottom Control Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Play/Pause & Step Buttons */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleTogglePlay}
              aria-label={isPlaying ? 'ভিডিও বিরতি দিন' : 'ভিডিও চালু করুন'}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-500 rounded-lg transition-colors cursor-pointer whitespace-nowrap shadow-sm"
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
              <span>{isPlaying ? 'পজ' : 'প্লে'}</span>
            </button>

            <button
              type="button"
              onClick={() => jumpToStep(0)}
              title="শুরু থেকে আবার দেখো"
              className="p-1.5 text-slate-300 hover:text-white bg-slate-800/80 border border-slate-700 rounded-lg transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>

            {/* Step jump buttons */}
            <div className="flex items-center gap-1">
              {TUTORIAL_STEPS.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => jumpToStep(idx)}
                  title={s.titleBn}
                  className={`w-6 h-6 rounded-md text-[10px] font-mono font-bold flex items-center justify-center transition-colors cursor-pointer ${
                    idx === currentStepIdx
                      ? 'bg-purple-600 text-white ring-2 ring-purple-400 shadow-sm'
                      : 'bg-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {idx}
                </button>
              ))}
            </div>
          </div>

          {/* Action CTAs */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onOpenModal}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-pink-200 bg-pink-950/60 hover:bg-pink-900 border border-pink-500/50 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              <Maximize2 className="w-3 h-3" />
              <span>বড় করে দেখো</span>
            </button>

            <button
              type="button"
              onClick={onOpenPortal}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-slate-950 bg-sky-400 hover:bg-sky-300 rounded-lg transition-colors cursor-pointer whitespace-nowrap shadow-sm"
            >
              <span>পোর্টালে যাও</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
