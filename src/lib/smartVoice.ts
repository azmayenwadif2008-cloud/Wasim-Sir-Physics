// Smart Bengali Voice Engine backed by pre-rendered natural Bengali narration MP3s
// with Web Speech API fallback, slide-synced background tune ducking, and auto-stop on tab exit

import { backgroundTune } from './backgroundTune';

type VoiceStateListener = (speaking: boolean, voiceName: string | null) => void;

const STEP_VOICE_URL = (stepNumber: number) =>
  `/assets/tutorial-voice/step-${stepNumber}.mp3?v=m30y`;

class SmartVoiceEngine {
  private bestVoice: SpeechSynthesisVoice | null = null;
  private isSpeaking = false;
  private currentUtterance: SpeechSynthesisUtterance | null = null;
  private keepAliveTimer: number | null = null;
  private startWatchdogTimer: number | null = null;
  private voiceAudio: HTMLAudioElement | null = null;
  private listeners: Set<VoiceStateListener> = new Set();

  constructor() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.initVoices();
      if (window.speechSynthesis.onvoiceschanged !== undefined) {
        window.speechSynthesis.onvoiceschanged = () => {
          this.initVoices();
        };
      }
    }
    if (typeof document !== 'undefined' && typeof window !== 'undefined') {
      const stopOnBackground = () => {
        if (document.hidden) {
          this.cancel();
        }
      };
      const forceStop = () => {
        this.cancel();
      };
      document.addEventListener('visibilitychange', stopOnBackground);
      window.addEventListener('pagehide', forceStop);
      window.addEventListener('beforeunload', forceStop);
    }
  }

  private initVoices() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const voices = window.speechSynthesis.getVoices();
    if (!voices || voices.length === 0) return;

    const googleBn = voices.find(
      (v) =>
        v.lang.toLowerCase().startsWith('bn') &&
        (v.name.toLowerCase().includes('google') || v.name.toLowerCase().includes('natural')),
    );
    const msBn = voices.find(
      (v) =>
        v.lang.toLowerCase().startsWith('bn') &&
        (v.name.toLowerCase().includes('bashir') || v.name.toLowerCase().includes('tanishaa')),
    );
    const bdVoice = voices.find((v) => v.lang.toLowerCase() === 'bn-bd');
    const anyBn = voices.find((v) => v.lang.toLowerCase().startsWith('bn'));

    this.bestVoice = googleBn || msBn || bdVoice || anyBn || null;
  }

  public unlockAudio(initialText?: string, stepNumber?: number) {
    backgroundTune.start();
    if (typeof window === 'undefined') return;

    this.initVoices();

    if (initialText && !this.isSpeaking) {
      this.speak(initialText, { stepNumber });
      return;
    }

    if ('speechSynthesis' in window) {
      try {
        if (window.speechSynthesis.paused) {
          window.speechSynthesis.resume();
        }
        if (!this.isSpeaking && !window.speechSynthesis.speaking) {
          const dummy = new SpeechSynthesisUtterance(' ');
          dummy.volume = 0.01;
          dummy.rate = 2.0;
          window.speechSynthesis.speak(dummy);
        }
      } catch {
        // Ignore warmup errors
      }
    }
  }

  public speak(
    text: string,
    options?: {
      stepNumber?: number;
      durationSec?: number;
      onStart?: () => void;
      onEnd?: () => void;
    },
  ) {
    if (typeof window === 'undefined') {
      options?.onEnd?.();
      return;
    }

    this.cancel();

    // Prefer studio-rendered Bengali MP3 narration for reliable cross-browser & mobile playback
    if (typeof options?.stepNumber === 'number' && typeof Audio !== 'undefined') {
      this.playStepAudioFile(options.stepNumber, text, options);
      return;
    }

    this.speakWithSpeechSynthesis(text, options);
  }

  private playStepAudioFile(
    stepNumber: number,
    fallbackText: string,
    options?: {
      stepNumber?: number;
      durationSec?: number;
      onStart?: () => void;
      onEnd?: () => void;
    },
  ) {
    const audio = new Audio(STEP_VOICE_URL(stepNumber));
    audio.preload = 'auto';
    audio.volume = 1.0;
    audio.setAttribute('playsinline', '');
    this.voiceAudio = audio;

    let finished = false;

    audio.onplay = () => {
      if (this.voiceAudio !== audio || finished) return;
      backgroundTune.setDucked(true);
      this.isSpeaking = true;
      this.notify();
      options?.onStart?.();
    };

    audio.onended = () => {
      if (this.voiceAudio !== audio || finished) return;
      finished = true;
      this.cleanup();
      options?.onEnd?.();
    };

    audio.onerror = () => {
      if (this.voiceAudio !== audio || finished) return;
      finished = true;
      this.cleanup();
      this.speakWithSpeechSynthesis(fallbackText, options);
    };

    try {
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          if (this.voiceAudio !== audio || finished) return;
          finished = true;
          this.cleanup();
          // If autoplay blocked before user interaction, leave background tune unducked until gesture unlock
          backgroundTune.setDucked(false);
        });
      }
    } catch {
      this.cleanup();
      this.speakWithSpeechSynthesis(fallbackText, options);
    }
  }

  private speakWithSpeechSynthesis(
    text: string,
    options?: {
      durationSec?: number;
      onStart?: () => void;
      onEnd?: () => void;
    },
  ) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      options?.onEnd?.();
      return;
    }

    this.initVoices();
    backgroundTune.setDucked(true);

    const utterance = new SpeechSynthesisUtterance(text);
    this.currentUtterance = utterance;
    let started = false;

    if (this.bestVoice) {
      utterance.voice = this.bestVoice;
      utterance.lang = this.bestVoice.lang;
    } else {
      utterance.lang = 'bn-BD';
    }

    utterance.rate = 1.35;
    utterance.pitch = 0.92;
    utterance.volume = 1.0;

    this.startWatchdogTimer = window.setTimeout(() => {
      if (!started && this.currentUtterance === utterance) {
        backgroundTune.setDucked(false);
      }
    }, 700);

    utterance.onstart = () => {
      started = true;
      if (this.startWatchdogTimer !== null) {
        clearTimeout(this.startWatchdogTimer);
        this.startWatchdogTimer = null;
      }
      backgroundTune.setDucked(true);
      this.isSpeaking = true;
      this.notify();
      options?.onStart?.();

      if (this.keepAliveTimer !== null) clearInterval(this.keepAliveTimer);
      this.keepAliveTimer = window.setInterval(() => {
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          if (window.speechSynthesis.speaking) {
            window.speechSynthesis.resume();
          }
        }
      }, 4000);
    };

    utterance.onend = () => {
      this.cleanup();
      options?.onEnd?.();
    };

    utterance.onerror = () => {
      this.cleanup();
      options?.onEnd?.();
    };

    try {
      window.speechSynthesis.speak(utterance);
    } catch {
      this.cleanup();
      options?.onEnd?.();
    }
  }

  public cancel() {
    if (this.voiceAudio) {
      try {
        this.voiceAudio.pause();
        this.voiceAudio.currentTime = 0;
        this.voiceAudio.src = '';
      } catch {
        // Ignore teardown errors
      }
      this.voiceAudio = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    this.cleanup();
  }

  private cleanup() {
    this.isSpeaking = false;
    this.currentUtterance = null;
    if (this.voiceAudio) {
      try {
        this.voiceAudio.pause();
      } catch {
        // Ignore
      }
      this.voiceAudio = null;
    }
    if (this.startWatchdogTimer !== null) {
      clearTimeout(this.startWatchdogTimer);
      this.startWatchdogTimer = null;
    }
    if (this.keepAliveTimer !== null) {
      clearInterval(this.keepAliveTimer);
      this.keepAliveTimer = null;
    }
    backgroundTune.setDucked(false);
    this.notify();
  }

  public getIsSpeaking(): boolean {
    return this.isSpeaking;
  }

  public getVoiceName(): string {
    return this.bestVoice?.name || 'Smart Bengali Voice (HD)';
  }

  public subscribe(listener: VoiceStateListener): () => void {
    this.listeners.add(listener);
    listener(this.isSpeaking, this.getVoiceName());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify() {
    const name = this.getVoiceName();
    this.listeners.forEach((l) => l(this.isSpeaking, name));
  }
}

export const smartVoice = new SmartVoiceEngine();
