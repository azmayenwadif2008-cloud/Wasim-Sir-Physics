// Uploaded study & education background audio for Wasim Sir Physics
// Uses the user's uploaded MP3 audio file directly
// Zero external dependencies, 100% offline-resilient, immediate autoplay attempt on page open

type TuneListener = (isPlaying: boolean) => void;
type BlockListener = (blocked: boolean) => void;

class BackgroundTuneEngine {
  private ctx: AudioContext | null = null;
  private sfxGain: GainNode | null = null;
  private audioEl: HTMLAudioElement | null = null;
  private isPlaying = false;
  private isActuallyPlayingAudio = false;
  private isPlayPending = false;
  private autoplayBlocked = false;
  private userMuted = false;
  private listeners: Set<TuneListener> = new Set();
  private blockListeners: Set<BlockListener> = new Set();

  private normalVolume = 0.85;
  private duckedVolume = 0.85;
  private isDucked = false;

  private fallbackMasterGain: GainNode | null = null;
  private fallbackLoopTimer: number | null = null;

  constructor() {
    if (typeof document !== 'undefined' && typeof window !== 'undefined') {
      this.ensureAudioElement();
      const stopIfHidden = () => {
        if (document.hidden) {
          this.stop();
        }
      };
      const forceStop = () => {
        this.stop();
      };
      document.addEventListener('visibilitychange', stopIfHidden);
      window.addEventListener('pagehide', forceStop);
      window.addEventListener('beforeunload', forceStop);
    }
  }

  private ensureSfxContext(): boolean {
    if (typeof window === 'undefined') return false;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof window.AudioContext }).webkitAudioContext;
      if (!AudioCtx) return false;
      this.ctx = new AudioCtx();
    }
    const currentCtx = this.ctx;
    if (currentCtx && currentCtx.state === 'suspended') {
      void currentCtx.resume().catch(() => {});
    }
    if (!this.sfxGain && this.ctx) {
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.setValueAtTime(1.0, this.ctx.currentTime);

      const booster = this.ctx.createGain();
      booster.gain.setValueAtTime(3.0, this.ctx.currentTime);

      const limiter = this.ctx.createDynamicsCompressor();
      limiter.threshold.setValueAtTime(-2.5, this.ctx.currentTime);
      limiter.knee.setValueAtTime(6, this.ctx.currentTime);
      limiter.ratio.setValueAtTime(3.5, this.ctx.currentTime);

      this.sfxGain.connect(booster);
      booster.connect(limiter);
      limiter.connect(this.ctx.destination);
    }
    return true;
  }

  private ensureAudioElement(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (this.audioEl) return this.audioEl;

    const audioPath =
      '/assets/aistudio/Education_Background_Music_No_Copyright_Study_Royalty_Free_Music_MP3_160K__11228aeb.mp3';

    const el = document.createElement('audio');
    el.src = audioPath;
    el.loop = true;
    el.preload = 'auto';
    el.muted = false;
    el.setAttribute('playsinline', '');
    el.setAttribute('webkit-playsinline', '');
    el.setAttribute('aria-hidden', 'true');
    el.style.display = 'none';
    el.volume = this.isDucked ? this.duckedVolume : this.normalVolume;
    el.load();

    el.addEventListener('playing', () => {
      this.isActuallyPlayingAudio = true;
      this.isPlaying = true;
      if (this.autoplayBlocked) {
        this.autoplayBlocked = false;
        this.notifyBlock();
      }
      this.notify();
    });

    el.addEventListener('pause', () => {
      this.isActuallyPlayingAudio = false;
      this.notify();
    });

    el.addEventListener('canplay', () => {
      if (this.isPlaying && !this.userMuted && !this.autoplayBlocked && el.paused && !this.isPlayPending) {
        void el.play().catch(() => {});
      }
    });

    if (document.body) {
      document.body.appendChild(el);
    } else {
      document.addEventListener(
        'DOMContentLoaded',
        () => {
          if (!el.isConnected && document.body) {
            document.body.appendChild(el);
          }
        },
        { once: true },
      );
    }

    this.audioEl = el;
    return el;
  }

  public initContext(): boolean {
    this.ensureAudioElement();
    return this.ensureSfxContext();
  }

  public isContextRunning(): boolean {
    const audioPlaying = Boolean(this.audioEl && !this.audioEl.paused && this.isActuallyPlayingAudio);
    const sfxRunning = Boolean(this.ctx && this.ctx.state === 'running');
    return audioPlaying || (this.isPlaying && !this.autoplayBlocked && sfxRunning);
  }

  public isAudioAudibleNow(): boolean {
    return Boolean(this.audioEl && !this.audioEl.paused);
  }

  public getIsAutoplayBlocked(): boolean {
    return this.autoplayBlocked;
  }

  public playSlideChime() {
    if (!this.ensureSfxContext() || !this.ctx || !this.sfxGain) return;
    if (this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    const osc1 = this.ctx.createOscillator();
    const gain1 = this.ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(587.33, now);
    gain1.gain.setValueAtTime(0.001, now);
    gain1.gain.linearRampToValueAtTime(0.04, now + 0.02);
    gain1.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    osc1.connect(gain1);
    gain1.connect(this.sfxGain);
    osc1.start(now);
    osc1.stop(now + 0.25);
  }

  public playRoyalFanfare() {
    if (!this.ensureSfxContext() || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const fanfareNotes: [number, number, number][] = [
      [293.66, now + 0.0, 0.22],
      [369.99, now + 0.16, 0.22],
      [440.0, now + 0.32, 0.26],
      [587.33, now + 0.52, 0.9],
    ];

    fanfareNotes.forEach(([freq, t, dur]) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.4, t + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + dur + 0.05);
    });
  }

  public start(forceUnmute = false): boolean {
    if (forceUnmute) {
      this.userMuted = false;
    }
    if (this.userMuted) {
      return false;
    }

    this.isPlaying = true;
    this.ensureSfxContext();
    const el = this.ensureAudioElement();

    if (el) {
      el.muted = false;
      el.volume = this.isDucked ? this.duckedVolume : this.normalVolume;
      if (!el.paused) {
        this.isActuallyPlayingAudio = true;
        if (this.autoplayBlocked) {
          this.autoplayBlocked = false;
          this.notifyBlock();
        }
        this.notify();
        return true;
      }

      if (this.isPlayPending) {
        return true;
      }

      this.isPlayPending = true;
      const playPromise = el.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => {
            this.isPlayPending = false;
            if (!this.isPlaying || this.userMuted) {
              el.pause();
              return;
            }
            this.isActuallyPlayingAudio = true;
            if (this.autoplayBlocked) {
              this.autoplayBlocked = false;
              this.notifyBlock();
            }
            this.notify();
          })
          .catch(() => {
            this.isPlayPending = false;
            this.isActuallyPlayingAudio = false;
            if (this.isPlaying && !this.userMuted) {
              if (!this.autoplayBlocked) {
                this.autoplayBlocked = true;
                this.notifyBlock();
              }
              this.notify();
            }
          });
      } else {
        this.isPlayPending = false;
      }
      return true;
    }

    this.notify();
    return this.startWebAudioFallback();
  }

  private startWebAudioFallback(): boolean {
    if (!this.ensureSfxContext() || !this.ctx) return false;
    if (!this.fallbackMasterGain) {
      this.fallbackMasterGain = this.ctx.createGain();
      this.fallbackMasterGain.gain.setValueAtTime(3.5, this.ctx.currentTime);
      this.fallbackMasterGain.connect(this.ctx.destination);
    }
    if (this.fallbackLoopTimer !== null) return true;
    const playBar = () => {
      if (!this.isPlaying || !this.ctx || !this.fallbackMasterGain) return;
      const now = this.ctx.currentTime;
      [392.0, 493.88, 587.33].forEach((freq, i) => {
        if (!this.ctx || !this.fallbackMasterGain) return;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + i * 0.4);
        g.gain.setValueAtTime(0.001, now + i * 0.4);
        g.gain.linearRampToValueAtTime(0.15, now + i * 0.4 + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.4 + 1.2);
        osc.connect(g);
        g.connect(this.fallbackMasterGain);
        osc.start(now + i * 0.4);
        osc.stop(now + i * 0.4 + 1.25);
      });
      this.fallbackLoopTimer = window.setTimeout(playBar, 2000);
    };
    playBar();
    return true;
  }

  public stop() {
    this.isPlaying = false;
    this.isPlayPending = false;

    if (this.autoplayBlocked) {
      this.autoplayBlocked = false;
      this.notifyBlock();
    }

    if (this.audioEl && !this.audioEl.paused) {
      this.audioEl.pause();
    }
    this.isActuallyPlayingAudio = false;
    this.notify();

    if (this.fallbackLoopTimer !== null) {
      clearTimeout(this.fallbackLoopTimer);
      this.fallbackLoopTimer = null;
    }
  }

  public toggle(): boolean {
    if (this.getIsPlaying()) {
      this.userMuted = true;
      this.stop();
      return false;
    }
    return this.start(true);
  }

  public getIsUserMuted(): boolean {
    return this.userMuted;
  }

  public setDucked(ducked: boolean) {
    this.isDucked = ducked;
    if (this.audioEl) {
      this.audioEl.volume = this.normalVolume;
    }
  }

  public getIsPlaying(): boolean {
    return this.isPlaying && !this.autoplayBlocked && !this.userMuted;
  }

  public subscribe(listener: TuneListener): () => void {
    this.listeners.add(listener);
    listener(this.getIsPlaying());
    return () => {
      this.listeners.delete(listener);
    };
  }

  public subscribeBlockState(listener: BlockListener): () => void {
    this.blockListeners.add(listener);
    listener(this.autoplayBlocked);
    return () => {
      this.blockListeners.delete(listener);
    };
  }

  private notify() {
    const audible = this.getIsPlaying();
    this.listeners.forEach((l) => l(audible));
  }

  private notifyBlock() {
    this.blockListeners.forEach((l) => l(this.autoplayBlocked));
  }
}

export const backgroundTune = new BackgroundTuneEngine();
