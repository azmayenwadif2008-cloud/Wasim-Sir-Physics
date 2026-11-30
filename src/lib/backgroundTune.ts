// Web Audio API based inspirational cinematic background tune for Wasim Sir Physics
// Uplifting, motivational chord progression with mobile-clear melody & 400% boost
// Zero external dependencies, 100% offline-resilient, automatic smart ducking during voiceover

type TuneListener = (isPlaying: boolean) => void;

class BackgroundTuneEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private isPlaying = false;
  private loopTimer: number | null = null;
  private lastScheduledCycleAt = 0;
  private listeners: Set<TuneListener> = new Set();

  // 400% boosted loudness for mobile 100% speaker playback
  private normalVolume = 1.0;
  private duckedVolume = 0.55;
  private boosterMultiplier = 4.0;
  private isDucked = false;

  public initContext(): boolean {
    if (typeof window === 'undefined') return false;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return false;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx
        .resume()
        .then(() => {
          if (this.isPlaying && this.ctx && this.masterGain) {
            const targetVol = this.isDucked ? this.duckedVolume : this.normalVolume;
            this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
            this.masterGain.gain.setValueAtTime(targetVol, this.ctx.currentTime);
            // If loop hadn't scheduled an active cycle since resume, kick one off immediately
            if (this.ctx.currentTime - this.lastScheduledCycleAt > 2 || this.lastScheduledCycleAt === 0) {
              this.restartLoopFromNow();
            }
          }
        })
        .catch(() => {});
    }
    if (!this.masterGain && this.ctx) {
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.normalVolume, this.ctx.currentTime);

      // Mobile speaker clarity: slight presence boost around 1.4 kHz + open 5 kHz top
      const presenceBoost = this.ctx.createBiquadFilter();
      presenceBoost.type = 'peaking';
      presenceBoost.frequency.setValueAtTime(1400, this.ctx.currentTime);
      presenceBoost.Q.setValueAtTime(0.9, this.ctx.currentTime);
      presenceBoost.gain.setValueAtTime(4.5, this.ctx.currentTime);

      const masterFilter = this.ctx.createBiquadFilter();
      masterFilter.type = 'lowpass';
      masterFilter.frequency.setValueAtTime(5200, this.ctx.currentTime);
      masterFilter.Q.setValueAtTime(0.6, this.ctx.currentTime);

      // 400% volume booster stage
      const boosterGain = this.ctx.createGain();
      boosterGain.gain.setValueAtTime(this.boosterMultiplier, this.ctx.currentTime);

      // Gentle broadcast limiter so 400% loudness stays clean without crackling
      const limiter = this.ctx.createDynamicsCompressor();
      limiter.threshold.setValueAtTime(-2, this.ctx.currentTime);
      limiter.knee.setValueAtTime(6, this.ctx.currentTime);
      limiter.ratio.setValueAtTime(4, this.ctx.currentTime);
      limiter.attack.setValueAtTime(0.002, this.ctx.currentTime);
      limiter.release.setValueAtTime(0.1, this.ctx.currentTime);

      this.masterGain.connect(presenceBoost);
      presenceBoost.connect(masterFilter);
      masterFilter.connect(boosterGain);
      boosterGain.connect(limiter);
      limiter.connect(this.ctx.destination);
    }
    return true;
  }

  public isContextRunning(): boolean {
    return Boolean(this.ctx && this.ctx.state === 'running');
  }

  // Crisp transition chime when slide or step changes
  public playSlideChime() {
    if (!this.initContext() || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;

    // Tone 1: D5 (587.33 Hz)
    const osc1 = this.ctx.createOscillator();
    const gain1 = this.ctx.createGain();
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(587.33, now);
    gain1.gain.setValueAtTime(0.001, now);
    gain1.gain.linearRampToValueAtTime(0.36, now + 0.02);
    gain1.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);
    osc1.connect(gain1);
    gain1.connect(this.masterGain);
    osc1.start(now);
    osc1.stop(now + 0.39);

    // Tone 2: A5 (880.00 Hz)
    const osc2 = this.ctx.createOscillator();
    const gain2 = this.ctx.createGain();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(880.0, now + 0.08);
    gain2.gain.setValueAtTime(0.001, now + 0.08);
    gain2.gain.linearRampToValueAtTime(0.32, now + 0.1);
    gain2.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);
    osc2.connect(gain2);
    gain2.connect(this.masterGain);
    osc2.start(now + 0.08);
    osc2.stop(now + 0.49);
  }

  // Majestic coronation fanfare flourish for Ismail Hossain (The King 👑)
  public playRoyalFanfare() {
    if (!this.initContext() || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const fanfareNotes: [number, number, number][] = [
      [293.66, now + 0.0, 0.22],
      [369.99, now + 0.16, 0.22],
      [440.0, now + 0.32, 0.26],
      [587.33, now + 0.52, 0.9],
      [739.99, now + 0.52, 0.9],
    ];

    fanfareNotes.forEach(([freq, t, dur]) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.45, t + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + dur + 0.05);
    });
  }

  // Play an inspirational warm synth pad chord with clear mid-range presence for mobile speakers
  private playInspirationalChord(freqs: number[], startTime: number, duration: number) {
    if (!this.ctx || !this.masterGain) return;
    freqs.forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();

      osc.type = idx % 2 === 0 ? 'triangle' : 'sawtooth';
      osc.frequency.setValueAtTime(freq, startTime);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2200 + idx * 250, startTime);

      const maxGain = (idx === 0 ? 0.36 : 0.24) / freqs.length;
      gain.gain.setValueAtTime(0.001, startTime);
      gain.gain.linearRampToValueAtTime(maxGain, startTime + 0.25);
      gain.gain.setValueAtTime(maxGain, startTime + duration - 0.5);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);

      osc.start(startTime);
      osc.stop(startTime + duration + 0.05);
    });
  }

  // Play an inspirational bright lead / bell arpeggio note clearly audible on mobile
  private playArpeggioNote(freq: number, startTime: number, gainLevel = 0.38) {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const oscOver = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const gainOver = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, startTime);

    // Subtle octave shimmer so small mobile speakers project the melody effortlessly
    oscOver.type = 'sine';
    oscOver.frequency.setValueAtTime(freq * 2, startTime);

    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.linearRampToValueAtTime(gainLevel, startTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 1.4);

    gainOver.gain.setValueAtTime(0.001, startTime);
    gainOver.gain.linearRampToValueAtTime(gainLevel * 0.35, startTime + 0.02);
    gainOver.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.9);

    osc.connect(gain);
    oscOver.connect(gainOver);
    gain.connect(this.masterGain);
    gainOver.connect(this.masterGain);

    osc.start(startTime);
    oscOver.start(startTime);
    osc.stop(startTime + 1.45);
    oscOver.stop(startTime + 0.95);
  }

  // Uplifting, motivational chord progression (16s cycle):
  // D Major -> A Major -> B Minor 7 -> G Major 9 (higher register so mobile speakers reproduce cleanly)
  private scheduleCycle(cycleStart: number) {
    if (!this.ctx) return;
    this.lastScheduledCycleAt = cycleStart;

    const chord1 = [220.0, 293.66, 369.99, 440.0, 587.33]; // D Major
    const chord2 = [220.0, 277.18, 329.63, 440.0, 554.37]; // A Major
    const chord3 = [246.94, 293.66, 369.99, 440.0, 587.33]; // B Minor 7
    const chord4 = [196.0, 293.66, 369.99, 493.88, 587.33]; // G Major 7/9

    const chordDuration = 4.0;

    this.playInspirationalChord(chord1, cycleStart, chordDuration);
    this.playInspirationalChord(chord2, cycleStart + 4.0, chordDuration);
    this.playInspirationalChord(chord3, cycleStart + 8.0, chordDuration);
    this.playInspirationalChord(chord4, cycleStart + 12.0, chordDuration);

    // Continuous rhythmic motivational arpeggio notes across every half-second
    const notes: [number, number][] = [
      // Bar 1: D Major
      [cycleStart + 0.0, 587.33],
      [cycleStart + 0.45, 739.99],
      [cycleStart + 0.9, 880.0],
      [cycleStart + 1.35, 739.99],
      [cycleStart + 1.8, 587.33],
      [cycleStart + 2.25, 880.0],
      [cycleStart + 2.7, 739.99],
      [cycleStart + 3.2, 587.33],
      [cycleStart + 3.6, 440.0],

      // Bar 2: A Major
      [cycleStart + 4.0, 659.25],
      [cycleStart + 4.45, 554.37],
      [cycleStart + 4.9, 880.0],
      [cycleStart + 5.35, 659.25],
      [cycleStart + 5.8, 554.37],
      [cycleStart + 6.25, 659.25],
      [cycleStart + 6.7, 880.0],
      [cycleStart + 7.2, 587.33],
      [cycleStart + 7.6, 554.37],

      // Bar 3: B Minor
      [cycleStart + 8.0, 587.33],
      [cycleStart + 8.45, 739.99],
      [cycleStart + 8.9, 987.77],
      [cycleStart + 9.35, 739.99],
      [cycleStart + 9.8, 587.33],
      [cycleStart + 10.25, 880.0],
      [cycleStart + 10.7, 739.99],
      [cycleStart + 11.2, 587.33],
      [cycleStart + 11.6, 493.88],

      // Bar 4: G Major triumphant climb
      [cycleStart + 12.0, 739.99],
      [cycleStart + 12.45, 783.99],
      [cycleStart + 12.9, 987.77],
      [cycleStart + 13.35, 783.99],
      [cycleStart + 13.8, 587.33],
      [cycleStart + 14.25, 739.99],
      [cycleStart + 14.7, 880.0],
      [cycleStart + 15.15, 987.77],
      [cycleStart + 15.6, 880.0],
    ];

    notes.forEach(([time, freq]) => {
      this.playArpeggioNote(freq, time, 0.36);
    });
  }

  private restartLoopFromNow() {
    if (this.loopTimer !== null) {
      clearTimeout(this.loopTimer);
      this.loopTimer = null;
    }
    const runLoop = () => {
      if (!this.isPlaying || !this.ctx) return;
      const now = this.ctx.currentTime;
      this.scheduleCycle(now + 0.03);
      this.loopTimer = window.setTimeout(runLoop, 15900);
    };
    runLoop();
  }

  public start(): boolean {
    if (!this.initContext()) return false;

    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }

    if (this.isPlaying) {
      if (this.ctx && this.masterGain) {
        const targetVol = this.isDucked ? this.duckedVolume : this.normalVolume;
        this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
        this.masterGain.gain.setTargetAtTime(targetVol, this.ctx.currentTime, 0.08);
      }
      return true;
    }

    this.isPlaying = true;
    this.notify();

    if (this.ctx && this.masterGain) {
      const targetVol = this.isDucked ? this.duckedVolume : this.normalVolume;
      this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
      this.masterGain.gain.setValueAtTime(0.05, this.ctx.currentTime);
      this.masterGain.gain.linearRampToValueAtTime(targetVol, this.ctx.currentTime + 0.18);
    }

    this.restartLoopFromNow();
    return true;
  }

  public stop() {
    if (!this.isPlaying) return;
    this.isPlaying = false;
    this.notify();

    if (this.loopTimer !== null) {
      clearTimeout(this.loopTimer);
      this.loopTimer = null;
    }

    if (this.ctx && this.masterGain) {
      this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
      this.masterGain.gain.linearRampToValueAtTime(0.0001, this.ctx.currentTime + 0.35);
    }
  }

  public toggle(): boolean {
    if (this.isPlaying) {
      this.stop();
      return false;
    } else {
      return this.start();
    }
  }

  // Balanced ducking during voiceover so BOTH smart voice and 400%-boosted background tune stay clearly audible
  public setDucked(ducked: boolean) {
    this.isDucked = ducked;
    if (this.ctx && this.masterGain && this.isPlaying) {
      const target = ducked ? this.duckedVolume : this.normalVolume;
      this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
      this.masterGain.gain.linearRampToValueAtTime(target, this.ctx.currentTime + 0.25);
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

  private notify() {
    this.listeners.forEach((l) => l(this.isPlaying));
  }
}

export const backgroundTune = new BackgroundTuneEngine();
