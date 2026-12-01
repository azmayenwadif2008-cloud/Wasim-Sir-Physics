// Voice narration disabled; background tune controller handles tutorial audio cleanly.

import { backgroundTune } from './backgroundTune';

type VoiceStateListener = (speaking: boolean, voiceName: string | null) => void;

class SmartVoiceEngine {
  private listeners: Set<VoiceStateListener> = new Set();

  public unlockAudio(_initialText?: string, _stepNumber?: number) {
    backgroundTune.start();
  }

  public speak(
    _text: string,
    options?: {
      stepNumber?: number;
      durationSec?: number;
      onStart?: () => void;
      onEnd?: () => void;
    },
  ) {
    this.cancel();
    options?.onEnd?.();
  }

  public cancel() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
    backgroundTune.setDucked(false);
    this.notify();
  }

  public getIsSpeaking(): boolean {
    return false;
  }

  public getVoiceName(): string {
    return 'Off';
  }

  public subscribe(listener: VoiceStateListener): () => void {
    this.listeners.add(listener);
    listener(false, this.getVoiceName());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify() {
    const name = this.getVoiceName();
    this.listeners.forEach((l) => l(false, name));
  }
}

export const smartVoice = new SmartVoiceEngine();
