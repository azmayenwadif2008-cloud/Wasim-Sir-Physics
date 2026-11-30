// Studio-mastered 400%-boosted cinematic background tune for Wasim Sir Physics
// Hybrid engine: Pre-rendered seamless PCM WAV <audio autoPlay loop> + Web Audio API chimes/fanfare
// Zero external dependencies, 100% offline-resilient, immediate autoplay attempt on page open

type TuneListener = (isPlaying: boolean) => void;
type BlockListener = (blocked: boolean) => void;

class BackgroundTuneEngine {
  private ctx: AudioContext | null = null;
  private sfxGain: GainNode | null = null;
  private audioEl: HTMLAudioElement | null = null;
  private wavUrl: string | null = null;
  private isPlaying = false;
  private isActuallyPlayingAudio = false;
  private autoplayBlocked = false;
  private listeners: Set<TuneListener> = new Set();
  private blockListeners: Set<BlockListener> = new Set();

  // Audio playback levels (WAV itself is pre-mastered at 400% loudness with soft limiter)
  private normalVolume = 1.0;
  private duckedVolume = 0.58;
  private isDucked = false;

  // Web Audio fallback loop if HTMLAudioElement is unavailable
  private fallbackMasterGain: GainNode | null = null;
  private fallbackLoopTimer: number | null = null;

  private ensureSfxContext(): boolean {
    if (typeof window === 'undefined') return false;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return false;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    if (!this.sfxGain && this.ctx) {
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.setValueAtTime(1.0, this.ctx.currentTime);

      const booster = this.ctx.createGain();
      booster.gain.setValueAtTime(3.2, this.ctx.currentTime);

      const limiter = this.ctx.createDynamicsCompressor();
      limiter.threshold.setValueAtTime(-2, this.ctx.currentTime);
      limiter.knee.setValueAtTime(6, this.ctx.currentTime);
      limiter.ratio.setValueAtTime(4, this.ctx.currentTime);

      this.sfxGain.connect(booster);
      booster.connect(limiter);
      limiter.connect(this.ctx.destination);
    }
    return true;
  }

  // Synthesize a seamless 16-second 16-bit PCM WAV loop pre-mastered at 400% mobile speaker loudness
  private getOrCreateWavUrl(): string | null {
    if (typeof window === 'undefined' || typeof Blob === 'undefined') return null;
    if (this.wavUrl) return this.wavUrl;

    const sampleRate = 22050;
    const cycleSec = 16.0;
    const totalSamples = Math.floor(sampleRate * cycleSec);
    const mix = new Float32Array(totalSamples);

    const addTone = (
      freq: number,
      startSec: number,
      durationSec: number,
      peakAmp: number,
      attackSec: number,
      wave: 'triangle' | 'sine' | 'warm-saw',
      octaveShimmer = 0,
    ) => {
      const startSample = Math.floor(startSec * sampleRate);
      const lenSamples = Math.floor(durationSec * sampleRate);
      const attackSamples = Math.max(1, Math.floor(attackSec * sampleRate));
      const releaseSamples = Math.max(1, Math.floor(Math.min(0.45, durationSec * 0.45) * sampleRate));

      for (let i = 0; i < lenSamples; i++) {
        // Wrap cleanly across 16s boundary for seamless loop
        const idx = (startSample + i) % totalSamples;
        const t = i / sampleRate;
        const phase = freq * t;
        const frac = phase - Math.floor(phase);

        let sample = 0;
        if (wave === 'sine') {
          sample = Math.sin(2 * Math.PI * phase);
        } else if (wave === 'triangle') {
          sample = 4 * Math.abs(frac - 0.5) - 1;
        } else {
          // Warm filtered sawtooth approximation (fundamental + 2nd + 3rd harmonics)
          sample =
            0.62 * Math.sin(2 * Math.PI * phase) +
            0.26 * Math.sin(4 * Math.PI * phase) +
            0.12 * Math.sin(6 * Math.PI * phase);
        }

        if (octaveShimmer > 0) {
          sample += octaveShimmer * Math.sin(4 * Math.PI * phase);
        }

        let env = 1.0;
        if (i < attackSamples) {
          env = i / attackSamples;
        } else if (i > lenSamples - releaseSamples) {
          const rem = lenSamples - i;
          env = Math.max(0, rem / releaseSamples);
          env = env * env;
        }

        mix[idx] += sample * peakAmp * env;
      }
    };

    // 4-bar uplifting motivational chord progression (D -> A -> Bm7 -> Gmaj9)
    const chords: [number[], number][] = [
      [[220.0, 293.66, 369.99, 440.0, 587.33], 0.0],
      [[220.0, 277.18, 329.63, 440.0, 554.37], 4.0],
      [[246.94, 293.66, 369.99, 440.0, 587.33], 8.0],
      [[196.0, 293.66, 369.99, 493.88, 587.33], 12.0],
    ];

    chords.forEach(([freqs, barStart]) => {
      freqs.forEach((f, voiceIdx) => {
        const amp = (voiceIdx === 0 ? 0.14 : 0.095) / freqs.length;
        addTone(f, barStart, 4.1, amp * 3.2, 0.22, voiceIdx % 2 === 0 ? 'triangle' : 'warm-saw');
      });
    });

    // Bright mobile-clear bell/lead arpeggio across all 16 seconds
    const arpeggio: [number, number][] = [
      [0.0, 587.33], [0.45, 739.99], [0.9, 880.0], [1.35, 739.99],
      [1.8, 587.33], [2.25, 880.0], [2.7, 739.99], [3.2, 587.33], [3.6, 440.0],

      [4.0, 659.25], [4.45, 554.37], [4.9, 880.0], [5.35, 659.25],
      [5.8, 554.37], [6.25, 659.25], [6.7, 880.0], [7.2, 587.33], [7.6, 554.37],

      [8.0, 587.33], [8.45, 739.99], [8.9, 987.77], [9.35, 739.99],
      [9.8, 587.33], [10.25, 880.0], [10.7, 739.99], [11.2, 587.33], [11.6, 493.88],

      [12.0, 739.99], [12.45, 783.99], [12.9, 987.77], [13.35, 783.99],
      [13.8, 587.33], [14.25, 739.99], [14.7, 880.0], [15.15, 987.77], [15.6, 880.0],
    ];

    arpeggio.forEach(([timeSec, freq]) => {
      addTone(freq, timeSec, 1.25, 0.22, 0.015, 'triangle', 0.35);
    });

    // Encode 16-bit PCM WAV with 400% (4.0x) gain boost & smooth tanh broadcast limiter
    const dataBytes = totalSamples * 2;
    const buffer = new ArrayBuffer(44 + dataBytes);
    const view = new DataView(buffer);

    const writeStr = (offset: number, str: string) => {
      for (let i = 0; i < str.length; i++) {
        view.setUint8(offset + i, str.charCodeAt(i));
      }
    };

    writeStr(0, 'RIFF');
    view.setUint32(4, 36 + dataBytes, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    view.setUint32(16, 16, true); // PCM chunk size
    view.setUint16(20, 1, true); // PCM format
    view.setUint16(22, 1, true); // Mono
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeStr(36, 'data');
    view.setUint32(40, dataBytes, true);

    const boost400 = 4.0;
    for (let i = 0; i < totalSamples; i++) {
      const boosted = mix[i] * boost400;
      const limited = Math.tanh(boosted) * 0.96;
      const pcm = Math.max(-32767, Math.min(32767, Math.round(limited * 32767)));
      view.setInt16(44 + i * 2, pcm, true);
    }

    const blob = new Blob([buffer], { type: 'audio/wav' });
    this.wavUrl = URL.createObjectURL(blob);
    return this.wavUrl;
  }

  private ensureAudioElement(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (this.audioEl) return this.audioEl;

    const url = this.getOrCreateWavUrl();
    if (!url) return null;

    const el = document.createElement('audio');
    el.src = url;
    el.loop = true;
    el.preload = 'auto';
    el.autoplay = true;
    el.muted = false;
    el.setAttribute('autoplay', '');
    el.setAttribute('playsinline', '');
    el.setAttribute('webkit-playsinline', '');
    el.setAttribute('aria-hidden', 'true');
    el.style.display = 'none';
    el.volume = this.isDucked ? this.duckedVolume : this.normalVolume;

    el.addEventListener('playing', () => {
      this.isActuallyPlayingAudio = true;
      if (this.autoplayBlocked) {
        this.autoplayBlocked = false;
        this.notifyBlock();
      }
    });

    el.addEventListener('pause', () => {
      this.isActuallyPlayingAudio = false;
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
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(587.33, now);
    gain1.gain.setValueAtTime(0.001, now);
    gain1.gain.linearRampToValueAtTime(0.32, now + 0.02);
    gain1.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);
    osc1.connect(gain1);
    gain1.connect(this.sfxGain);
    osc1.start(now);
    osc1.stop(now + 0.38);

    const osc2 = this.ctx.createOscillator();
    const gain2 = this.ctx.createGain();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(880.0, now + 0.08);
    gain2.gain.setValueAtTime(0.001, now + 0.08);
    gain2.gain.linearRampToValueAtTime(0.28, now + 0.1);
    gain2.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
    osc2.connect(gain2);
    gain2.connect(this.sfxGain);
    osc2.start(now + 0.08);
    osc2.stop(now + 0.46);
  }

  public playRoyalFanfare() {
    if (!this.ensureSfxContext() || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const fanfareNotes: [number, number, number][] = [
      [293.66, now + 0.0, 0.22],
      [369.99, now + 0.16, 0.22],
      [440.0, now + 0.32, 0.26],
      [587.33, now + 0.52, 0.9],
      [739.99, now + 0.52, 0.9],
    ];

    fanfareNotes.forEach(([freq, t, dur]) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.45, t + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + dur + 0.05);
    });
  }

  public start(): boolean {
    this.isPlaying = true;
    this.notify();

    this.ensureSfxContext();
    const el = this.ensureAudioElement();

    if (el) {
      el.volume = this.isDucked ? this.duckedVolume : this.normalVolume;
      if (el.paused) {
        const playPromise = el.play();
        if (playPromise && typeof playPromise.then === 'function') {
          playPromise
            .then(() => {
              this.isActuallyPlayingAudio = true;
              if (this.autoplayBlocked) {
                this.autoplayBlocked = false;
                this.notifyBlock();
              }
            })
            .catch(() => {
              // Browser prevented unmuted autoplay prior to user interaction
              if (this.isPlaying && !this.autoplayBlocked) {
                this.autoplayBlocked = true;
                this.notifyBlock();
              }
            });
        }
      } else {
        this.isActuallyPlayingAudio = true;
        if (this.autoplayBlocked) {
          this.autoplayBlocked = false;
          this.notifyBlock();
        }
      }
      return true;
    }

    return this.startWebAudioFallback();
  }

  private startWebAudioFallback(): boolean {
    if (!this.ensureSfxContext() || !this.ctx) return false;
    if (!this.fallbackMasterGain) {
      this.fallbackMasterGain = this.ctx.createGain();
      this.fallbackMasterGain.gain.setValueAtTime(4.0, this.ctx.currentTime);
      this.fallbackMasterGain.connect(this.ctx.destination);
    }
    if (this.fallbackLoopTimer !== null) return true;
    const playBar = () => {
      if (!this.isPlaying || !this.ctx || !this.fallbackMasterGain) return;
      const now = this.ctx.currentTime;
      [293.66, 440.0, 587.33].forEach((freq, i) => {
        if (!this.ctx || !this.fallbackMasterGain) return;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + i * 0.45);
        g.gain.setValueAtTime(0.001, now + i * 0.45);
        g.gain.linearRampToValueAtTime(0.18, now + i * 0.45 + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.45 + 1.2);
        osc.connect(g);
        g.connect(this.fallbackMasterGain);
        osc.start(now + i * 0.45);
        osc.stop(now + i * 0.45 + 1.25);
      });
      this.fallbackLoopTimer = window.setTimeout(playBar, 2000);
    };
    playBar();
    return true;
  }

  public stop() {
    this.isPlaying = false;
    this.notify();

    if (this.autoplayBlocked) {
      this.autoplayBlocked = false;
      this.notifyBlock();
    }

    if (this.audioEl && !this.audioEl.paused) {
      this.audioEl.pause();
    }
    this.isActuallyPlayingAudio = false;

    if (this.fallbackLoopTimer !== null) {
      clearTimeout(this.fallbackLoopTimer);
      this.fallbackLoopTimer = null;
    }
  }

  public toggle(): boolean {
    if (this.isPlaying) {
      this.stop();
      return false;
    }
    return this.start();
  }

  public setDucked(ducked: boolean) {
    this.isDucked = ducked;
    if (this.audioEl) {
      this.audioEl.volume = ducked ? this.duckedVolume : this.normalVolume;
    }
  }

  public getIsPlaying(): boolean {
    return this.isPlaying;
  }

  public subscribe(listener: TuneListener): () => void {
    this.listeners.add(listener);
    listener(this.isPlaying);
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
    this.listeners.forEach((l) => l(this.isPlaying));
  }

  private notifyBlock() {
    this.blockListeners.forEach((l) => l(this.autoplayBlocked));
  }
}

export const backgroundTune = new BackgroundTuneEngine();
