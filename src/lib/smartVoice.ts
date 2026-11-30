// Smart Bengali Voice Synthesis Engine with browser voice prioritization & auto-recovery
// Ensures crisp, natural narration synchronized with background tune ducking and slide changes

import { backgroundTune } from './backgroundTune';

type VoiceStateListener = (speaking: boolean, voiceName: string | null) => void;

class SmartVoiceEngine {
  private bestVoice: SpeechSynthesisVoice | null = null;
  private voicesLoaded = false;
  private isSpeaking = false;
  private currentUtterance: SpeechSynthesisUtterance | null = null;
  private keepAliveTimer: number | null = null;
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
  }

  private initVoices() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const voices = window.speechSynthesis.getVoices();
    if (!voices || voices.length === 0) return;

    this.voicesLoaded = true;

    // Prioritize natural Bengali voices:
    // 1. Google বাংলা (Google Bengali - very natural & smooth)
    // 2. Microsoft Bashir / Tanishaa (Natural Bengali)
    // 3. Bangladeshi locale bn-BD
    // 4. Any Bengali locale bn / bn-IN
    // 5. High-quality natural fallback if device lacks Bengali engine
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

  private startWatchdogTimer: number | null = null;

  // Pre-unlock speech and WebAudio on user interaction without canceling active narration
  public unlockAudio(initialText?: string) {
    backgroundTune.start();
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    this.initVoices();
    try {
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
      if (initialText && !this.isSpeaking) {
        // Clear any stale pre-gesture utterance queued before user interaction
        window.speechSynthesis.cancel();
        this.speak(initialText);
        return;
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

  public speak(
    text: string,
    options?: {
      onStart?: () => void;
      onEnd?: () => void;
    },
  ) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      options?.onEnd?.();
      return;
    }

    this.cancel();
    this.initVoices();

    // Duck background music cleanly so smart voice stands out at full power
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

    // Natural, clear pacing ("smart voice") at maximum TTS volume
    utterance.rate = 0.93;
    utterance.pitch = 1.02;
    utterance.volume = 1.0;

    // If browser blocks pre-gesture TTS without firing onstart/onerror, restore tune to 100% of 400%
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

      // Chrome speech timeout workaround: periodically call resume so long texts don't cut off
      if (this.keepAliveTimer !== null) clearInterval(this.keepAliveTimer);
      this.keepAliveTimer = window.setInterval(() => {
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          if (window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
            window.speechSynthesis.pause();
            window.speechSynthesis.resume();
          }
        }
      }, 8000);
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
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    this.cleanup();
  }

  private cleanup() {
    this.isSpeaking = false;
    this.currentUtterance = null;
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
    return this.bestVoice?.name || 'Smart Bengali Voice (Auto)';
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
