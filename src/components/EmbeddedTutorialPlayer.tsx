import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Atom,
  Award,
  Bell,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  FileText,
  KeyRound,
  Mail,
  Maximize2,
  MousePointerClick,
  Pause,
  Phone,
  Play,
  RotateCcw,
  Sparkles,
  UserCheck,
  Video,
} from 'lucide-react';
import { backgroundTune } from '../lib/backgroundTune';
import {
  TOTAL_DURATION_SEC,
  TUTORIAL_STEPS,
  formatTimestamp,
  type TutorialStep,
} from './StudentTutorialModal';

interface EmbeddedTutorialPlayerProps {
  onOpenModal: () => void;
  onOpenPortal: () => void;
}

export function EmbeddedTutorialPlayer({
  onOpenModal,
  onOpenPortal,
}: EmbeddedTutorialPlayerProps) {
  const [isPlaying, setIsPlaying] = useState(true);
  const [elapsedSec, setElapsedSec] = useState(0);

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
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      backgroundTune.setDucked(false);
    }
  }, []);

  const speakStep = useCallback((step: TutorialStep) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();

    // Duck the background tune slightly during speech so voice is crisp and clear
    backgroundTune.setDucked(true);

    const utterance = new SpeechSynthesisUtterance(step.narrationBn);
    const voices = window.speechSynthesis.getVoices();
    const bnVoice =
      voices.find((v) => v.lang.toLowerCase().startsWith('bn-bd')) ||
      voices.find((v) => v.lang.toLowerCase().startsWith('bn'));
    if (bnVoice) {
      utterance.voice = bnVoice;
      utterance.lang = bnVoice.lang;
    } else {
      utterance.lang = 'bn-BD';
    }
    utterance.rate = 0.94;

    utterance.onend = () => {
      backgroundTune.setDucked(false);
    };
    utterance.onerror = () => {
      backgroundTune.setDucked(false);
    };

    window.speechSynthesis.speak(utterance);
  }, []);

  // Synchronize audio & continuous playback
  useEffect(() => {
    if (!isPlaying) {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      lastFrameTimeRef.current = null;
      stopSpeech();
      backgroundTune.stop();
      return;
    }

    // When playing, start the inspirational background music
    backgroundTune.start();

    const tick = (now: number) => {
      if (lastFrameTimeRef.current === null) {
        lastFrameTimeRef.current = now;
      }
      const delta = (now - lastFrameTimeRef.current) / 1000;
      lastFrameTimeRef.current = now;

      setElapsedSec((prev) => {
        const next = prev + delta;
        // Loop continuously back to Step 0 (Intro) when completed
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
  }, [isPlaying, stopSpeech]);

  // Trigger Bangla voice explanation whenever step advances
  useEffect(() => {
    if (!isPlaying) return;
    if (lastSpokenStepRef.current !== currentStepIdx) {
      lastSpokenStepRef.current = currentStepIdx;
      speakStep(currentStep);
    }
  }, [isPlaying, currentStepIdx, currentStep, speakStep]);

  const jumpToStep = (idx: number) => {
    const safeIdx = Math.max(0, Math.min(TUTORIAL_STEPS.length - 1, idx));
    lastSpokenStepRef.current = -1;
    setElapsedSec(stepOffsets[safeIdx].start);
    setIsPlaying(true);
    backgroundTune.start();
  };

  const handleTogglePlay = () => {
    const next = !isPlaying;
    setIsPlaying(next);
    if (!next) {
      stopSpeech();
      backgroundTune.stop();
    } else {
      backgroundTune.start();
      lastSpokenStepRef.current = -1;
    }
  };

  return (
    <div className="relative rounded-2xl p-2 sm:p-2.5 bg-gradient-to-b from-[#1E1B4B] via-[#0F172A] to-[#020617] border-2 border-indigo-500/70 shadow-[0_12px_45px_rgba(99,102,241,0.28)] ring-1 ring-white/10 flex flex-col justify-between overflow-hidden">
      {/* Top Cinematic Video Player Bezel Header */}
      <div className="px-3 py-2 bg-[#090D16]/90 backdrop-blur-md rounded-xl border border-indigo-400/30 flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-red-600/90 text-white text-[10px] font-bold tracking-wider uppercase animate-pulse shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-white" />
            <span>HD VIDEO</span>
          </span>
          <span className="text-xs font-bold text-slate-100 truncate">
            ওয়াসিম স্যার ফিজিক্স · স্টুডেন্ট গাইডলাইন
          </span>
        </div>

        {/* Fullscreen Expand Button ("boro kore dekhar option") */}
        <button
          type="button"
          onClick={onOpenModal}
          className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-bold text-indigo-100 bg-indigo-600/80 hover:bg-indigo-500 border border-indigo-300/60 rounded-lg transition-all cursor-pointer whitespace-nowrap shadow-sm hover:scale-[1.02]"
        >
          <Maximize2 className="w-3.5 h-3.5" />
          <span>বড় পর্দায় দেখো</span>
        </button>
      </div>

      {/* Main 16:9 Video Player Screen */}
      <div className="relative aspect-[16/10] sm:aspect-video rounded-xl overflow-hidden border border-slate-700/80 bg-[#090D16] shadow-inner flex flex-col justify-between p-3 sm:p-4">
        {/* Top Video HUD Information */}
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/10 z-10">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="text-[11px] font-bold px-2 py-0.5 rounded-md text-slate-950 font-sans"
              style={{ backgroundColor: currentStep.accentHex }}
            >
              {currentStep.badgeText}
            </span>
            <span className="hidden sm:inline font-mono text-[10px] text-slate-300 bg-black/60 px-2 py-0.5 rounded border border-white/10 truncate">
              {currentStep.urlPath}
            </span>
          </div>

          <span className="font-mono text-xs font-semibold text-slate-200 tabular-nums bg-black/60 px-2 py-0.5 rounded border border-white/10 shrink-0">
            {formatTimestamp(elapsedSec)} / {formatTimestamp(TOTAL_DURATION_SEC)}
          </span>
        </div>

        {/* Central Play/Pause Watermark Overlay when user hovers or pauses */}
        {!isPlaying && (
          <div
            onClick={handleTogglePlay}
            className="absolute inset-0 z-30 bg-black/60 backdrop-blur-[2px] flex flex-col items-center justify-center gap-2 cursor-pointer"
          >
            <div className="w-16 h-16 rounded-full bg-purple-600 text-white flex items-center justify-center shadow-[0_0_30px_rgba(168,85,247,0.7)] transform transition-transform hover:scale-110">
              <Play className="w-8 h-8 fill-current ml-1" />
            </div>
            <span className="text-xs font-bold text-slate-100 bg-black/70 px-3 py-1 rounded-full border border-white/20">
              চালু করতে ক্লিক করো (Play)
            </span>
          </div>
        )}

        {/* SCENE 0: WELCOME & INTRO (User explicitly requested Welcome and Intro) */}
        {currentStepIdx === 0 && (
          <div className="my-auto text-center space-y-3 py-2 z-10">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-pink-500/20 border border-pink-400/50 text-pink-300 text-xs font-bold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>স্বাগতম! এইচএসসি পদার্থবিজ্ঞান ডিজিটাল ক্লাসরুম</span>
            </div>

            <div className="space-y-1">
              <h3 className="font-display text-xl sm:text-2xl font-extrabold text-white tracking-tight drop-shadow-md">
                ওয়াসিম স্যার ফিজিক্স
              </h3>
              <p className="text-xs sm:text-sm font-semibold text-sky-300">
                কঠিন সূত্র নয়—যুক্তির আলোয় জয় করো পদার্থবিজ্ঞান
              </p>
            </div>

            <div className="max-w-md mx-auto p-3 rounded-xl bg-slate-900/90 border border-slate-700/80 shadow-md text-[11px] sm:text-xs text-slate-200 leading-relaxed">
              ১ মিনিটের এই পূর্ণাঙ্গ ভিডিওতে দেখবে কীভাবে ওয়েবসাইটে নতুন রেজিস্ট্রেশন করবে, লগইন করবে এবং অধ্যায়ভিত্তিক ক্লাস, বোর্ড নোট ও রেজাল্ট দেখবে।
            </div>
          </div>
        )}

        {/* SCENE 1: ENTER PORTAL FROM HOMEPAGE */}
        {currentStepIdx === 1 && (
          <div className="my-auto space-y-3 z-10">
            <div className="flex items-center justify-between gap-2 p-2.5 bg-slate-900/95 border border-slate-700 rounded-xl shadow-lg">
              <span className="font-display text-xs sm:text-sm font-bold text-slate-100">ওয়াসিম স্যার ফিজিক্স</span>

              {/* Glowing Box on Student Panel */}
              <div className="relative rounded-lg border-2 border-purple-400 shadow-[0_0_20px_rgba(168,85,247,0.7)] p-1 bg-purple-950/40">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-purple-600 rounded-md">
                  <UserCheck className="w-3.5 h-3.5" />
                  <span>স্টুডেন্ট প্যানেল</span>
                </span>
                <span className="absolute -bottom-6 left-1/2 -translate-x-1/2 whitespace-nowrap px-2 py-0.5 text-[10px] font-bold rounded bg-purple-500 text-white shadow-md">
                  ১. এখানে ক্লিক করে ঢোকো
                </span>
                <MousePointerClick className="w-5 h-5 absolute -bottom-3 -right-2 text-purple-200 drop-shadow" />
              </div>
            </div>

            <div className="bg-slate-900/95 border border-slate-700 rounded-xl p-3.5 space-y-2 text-left">
              <div className="text-[10px] text-sky-300 font-semibold">চট্টগ্রামের পদার্থবিজ্ঞানের বৃহত্তম প্ল্যাটফর্ম</div>
              <div className="font-display text-sm font-bold text-slate-50">
                কঠিন সূত্র নয়—যুক্তির আলোয় জয় করো পদার্থবিজ্ঞান।
              </div>
              <div className="pt-1">
                <span className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-slate-900 bg-slate-200 rounded-md">
                  <span>স্টুডেন্ট রেজিস্ট্রেশন / লগইন</span>
                  <ArrowRight className="w-3 h-3" />
                </span>
              </div>
            </div>
          </div>
        )}

        {/* SCENE 2: NEW REGISTRATION */}
        {currentStepIdx === 2 && (
          <div className="my-auto bg-slate-900/95 border border-slate-700 rounded-xl p-3 space-y-2.5 z-10">
            {/* Boxed Registration Tab */}
            <div className="grid grid-cols-2 gap-1 p-1 bg-slate-950 border border-slate-800 rounded-lg text-xs font-semibold">
              <div className="py-1 text-center text-slate-400">স্টুডেন্ট লগইন</div>
              <div className="relative rounded-md border-2 border-pink-400 shadow-[0_0_15px_rgba(244,114,182,0.6)] bg-pink-950/40 p-0.5">
                <div className="py-1 text-center bg-purple-600 text-white rounded font-bold">
                  নতুন রেজিস্ট্রেশন ✓
                </div>
                <span className="absolute -bottom-5 left-1/2 -translate-x-1/2 whitespace-nowrap px-2 py-0.2 text-[9px] font-bold rounded bg-pink-500 text-white">
                  ১. এখানে চাপো
                </span>
              </div>
            </div>

            {/* Boxed Form Fields */}
            <div className="relative rounded-xl border-2 border-pink-400 shadow-[0_0_18px_rgba(244,114,182,0.5)] p-1.5 bg-slate-950/80">
              <div className="grid grid-cols-2 gap-1.5 text-[10px] text-left">
                <div className="p-1.5 rounded bg-slate-900 border border-slate-700">
                  <div className="text-slate-400">তোমার পুরো নাম *</div>
                  <div className="font-semibold text-white">নাফিস রহমান</div>
                </div>
                <div className="p-1.5 rounded bg-slate-900 border border-slate-700">
                  <div className="text-slate-400">অফিস মোবাইল নাম্বার *</div>
                  <div className="font-mono text-sky-300">01712345678</div>
                </div>
                <div className="p-1.5 rounded bg-slate-900 border border-slate-700">
                  <div className="text-slate-400">তোমার আসল Gmail *</div>
                  <div className="font-mono text-pink-300">nafis@gmail.com</div>
                </div>
                <div className="p-1.5 rounded bg-slate-900 border border-slate-700">
                  <div className="text-slate-400">পাসওয়ার্ড (৬+ অক্ষর) *</div>
                  <div className="font-mono text-purple-300">••••••••</div>
                </div>
              </div>
              <span className="absolute -bottom-5 left-1/2 -translate-x-1/2 whitespace-nowrap px-2 py-0.5 text-[9px] font-bold rounded bg-pink-500 text-white shadow">
                ২. নাম, নাম্বার, Gmail ও পাসওয়ার্ড দাও
              </span>
            </div>

            <div className="pt-2">
              <div className="py-1.5 text-center text-xs font-bold text-white bg-purple-600 rounded-lg shadow-sm">
                রেজিস্ট্রেশন সম্পন্ন করো
              </div>
            </div>
          </div>
        )}

        {/* SCENE 3: GMAIL VERIFICATION & APPROVAL */}
        {currentStepIdx === 3 && (
          <div className="my-auto bg-slate-900/95 border border-slate-700 rounded-xl p-3.5 space-y-3 z-10 text-left">
            <div className="text-xs font-bold text-sky-300">
              ১ম ধাপ · Gmail ইনবক্স ভেরিফিকেশন ও স্যারের অনুমোদন
            </div>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              রেজিস্ট্রেশনের পর Gmail ইনবক্স (বা Spam) থেকে লিংকে ক্লিক করে নিচের বাটনে চাপ দাও:
            </p>

            <div className="relative rounded-xl border-2 border-sky-400 shadow-[0_0_20px_rgba(56,189,248,0.6)] p-1 bg-sky-950/40">
              <div className="py-2 text-center text-xs font-bold text-white bg-purple-600 rounded-lg">
                আমি ভেরিফাই করেছি (এগিয়ে যাও)
              </div>
              <span className="absolute -bottom-5 left-1/2 -translate-x-1/2 whitespace-nowrap px-2 py-0.5 text-[10px] font-bold rounded bg-sky-400 text-slate-950 shadow">
                ভেরিফাই করে এখানে চাপ দাও
              </span>
              <MousePointerClick className="w-5 h-5 absolute -bottom-3 -right-2 text-sky-200 drop-shadow" />
            </div>

            <div className="pt-2">
              <div className="p-2.5 rounded-lg bg-green-950/70 border border-green-600/70 text-xs font-semibold text-green-300 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-green-400 shrink-0" />
                <span>স্যার অ্যাডমিন প্যানেল থেকে Approve করলেই ক্লাসরুম চালু!</span>
              </div>
            </div>
          </div>
        )}

        {/* SCENE 4: LOGIN WITH SEPARATE TABS */}
        {currentStepIdx === 4 && (
          <div className="my-auto bg-slate-900/95 border border-slate-700 rounded-xl p-3 space-y-3 z-10 text-left">
            <div className="text-xs font-bold text-slate-100">
              মোবাইল নাম্বার বা Gmail আলাদা ট্যাব দিয়ে লগইন
            </div>

            {/* Glowing Tabs Box */}
            <div className="relative rounded-xl border-2 border-indigo-400 shadow-[0_0_20px_rgba(129,140,248,0.6)] p-1 bg-slate-950">
              <div className="grid grid-cols-2 gap-1.5 text-xs font-bold">
                <div
                  className={`inline-flex items-center justify-center gap-1 py-1.5 rounded-lg ${
                    localStepProgress < 0.5
                      ? 'bg-slate-800 text-sky-300 border border-sky-400'
                      : 'text-slate-400'
                  }`}
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>মোবাইল নাম্বার</span>
                </div>
                <div
                  className={`inline-flex items-center justify-center gap-1 py-1.5 rounded-lg ${
                    localStepProgress >= 0.5
                      ? 'bg-slate-800 text-purple-300 border border-purple-400'
                      : 'text-slate-400'
                  }`}
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>Gmail ট্যাব</span>
                </div>
              </div>
              <span className="absolute -bottom-5 left-1/2 -translate-x-1/2 whitespace-nowrap px-2 py-0.5 text-[9px] font-bold rounded bg-indigo-500 text-white shadow">
                পছন্দমতো ট্যাব বেছে লগইন করো
              </span>
            </div>

            <div className="pt-2">
              <div className="p-2 rounded bg-slate-950 border border-slate-700 font-mono text-xs text-slate-100">
                {localStepProgress < 0.5 ? '01712345678 (মোবাইল)' : 'nafis.hsc28@gmail.com (Gmail)'}
              </div>
            </div>

            <div className="py-2 text-center text-xs font-bold text-white bg-purple-600 rounded-lg shadow-sm">
              স্টুডেন্ট প্যানেলে প্রবেশ করো →
            </div>
          </div>
        )}

        {/* SCENE 5: CLASSROOM LECTURE & BOARD PDF */}
        {currentStepIdx === 5 && (
          <div className="my-auto bg-slate-900/95 border border-slate-700 rounded-xl p-3 space-y-2.5 z-10 text-left">
            {/* Tabs */}
            <div className="flex items-center gap-1.5 text-xs font-bold">
              <span className="px-2.5 py-1 bg-sky-400 text-slate-950 rounded-lg">আমার ক্লাসরুম</span>
              <span className="px-2.5 py-1 text-slate-400">প্রোফাইল ও রেজাল্ট</span>
              <span className="px-2.5 py-1 text-slate-400">ব্যাচ নোটিশ</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
              {/* Left Video Box */}
              <div className="sm:col-span-7 bg-slate-950 border border-slate-800 rounded-xl p-3 text-center space-y-2">
                <div className="w-9 h-9 mx-auto rounded-full bg-sky-400 text-slate-950 flex items-center justify-center shadow">
                  <Play className="w-4 h-4 fill-current ml-0.5" />
                </div>
                <div className="text-xs font-bold text-white">অধ্যায় ০২ · ভেক্টর · লেকচার ০১</div>

                {/* Glowing PDF Button */}
                <div className="relative inline-block rounded-lg border-2 border-green-400 shadow-[0_0_15px_rgba(74,222,128,0.7)] p-0.5">
                  <span className="inline-flex items-center gap-1 px-3 py-1 text-[11px] font-bold text-slate-950 bg-sky-400 rounded-md">
                    <FileText className="w-3.5 h-3.5" />
                    <span>Board PDF Note</span>
                  </span>
                  <span className="absolute -bottom-5 left-1/2 -translate-x-1/2 whitespace-nowrap px-1.5 py-0.2 text-[9px] font-bold rounded bg-green-500 text-slate-950">
                    PDF ডাউনলোড করো
                  </span>
                </div>
              </div>

              {/* Right Playlist */}
              <div className="sm:col-span-5 space-y-1.5 text-xs">
                <div className="p-2 rounded-lg bg-slate-800 border border-pink-400 font-bold text-white">
                  লেকচার ০১: ভেক্টর বিভাজন
                </div>
                <div className="p-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-400">
                  লেকচার ০২: নদী ও নৌকা
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SCENE 6: RESULTS, NOTICES & PHYSICS LAB */}
        {currentStepIdx === 6 && (
          <div className="my-auto bg-slate-900/95 border border-slate-700 rounded-xl p-3 space-y-2.5 z-10 text-left">
            <div className="flex items-center gap-2 text-xs font-bold">
              <span className="px-2.5 py-1 bg-pink-500 text-white rounded-lg">প্রোফাইল ও রেজাল্ট</span>
              <span className="px-2.5 py-1 bg-green-400 text-slate-950 rounded-lg">ব্যাচ নোটিশ</span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-3 rounded-xl bg-slate-950 border border-pink-500/60 space-y-1">
                <div className="font-bold text-pink-300">ব্যক্তিগত রেজাল্ট</div>
                <div className="font-mono text-lg font-extrabold text-white">94 / 100 (Top 5)</div>
                <div className="text-[11px] text-slate-400">CQ: 69 · MCQ: 25</div>
              </div>

              <div className="p-3 rounded-xl bg-slate-950 border border-green-500/60 space-y-1">
                <div className="font-bold text-green-300">ব্যাচ নোটিশ ও সাপোর্ট</div>
                <div className="text-[11px] text-slate-200">পরীক্ষার রুটিন ও আপডেট</div>
                <div className="font-mono text-xs text-sky-300 font-bold">+880 1600-653568</div>
              </div>
            </div>
          </div>
        )}

        {/* Bottom Subtitle Caption Strip */}
        <div className="px-3 py-2 bg-black/85 backdrop-blur-md border border-white/15 rounded-xl text-center z-10">
          <p className="text-xs sm:text-sm font-semibold text-slate-100 leading-snug">
            {currentStep.subtitleBn}
          </p>
        </div>
      </div>

      {/* Video Player Scrubber & Transport Controls */}
      <div className="px-2.5 sm:px-3 pt-2 pb-1 space-y-2">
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
            aria-label="ভিডিও টাইমলাইন"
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
          {/* Play/Pause & Navigation */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleTogglePlay}
              aria-label={isPlaying ? 'ভিডিও বিরতি দাও' : 'ভিডিও প্লে করো'}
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
            <div className="hidden sm:flex items-center gap-1">
              {TUTORIAL_STEPS.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => jumpToStep(idx)}
                  className={`w-5 h-5 rounded-md text-[10px] font-mono font-bold flex items-center justify-center transition-colors cursor-pointer ${
                    idx === currentStepIdx
                      ? 'bg-purple-600 text-white ring-1 ring-white'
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
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-slate-950 bg-sky-400 hover:bg-sky-300 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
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
