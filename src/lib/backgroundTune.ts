// Web Audio API based inspirational cinematic background tune for Wasim Sir Physics
// Uplifting, motivational chord progression with harmonious arpeggios
// Zero external dependencies, 100% offline-resilient, automatic ducking during voiceover

type TuneListener = (isPlaying: boolean) => void;

class BackgroundTuneEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private isPlaying = false;
  private loopTimer: number | null = null;
  private listeners: Set<TuneListener> = new Set();
  // Fuller, richer volume per user request ("arektu boro koro")
  private normalVolume = 0.34;
  private duckedVolume = 0.12;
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
      void this.ctx.resume();
    }
    if (!this.masterGain && this.ctx) {
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.normalVolume, this.ctx.currentTime);

      // Warm cinematic lowpass filter
      const masterFilter = this.ctx.createBiquadFilter();
      masterFilter.type = 'lowpass';
      masterFilter.frequency.setValueAtTime(2200, this.ctx.currentTime);
      masterFilter.Q.setValueAtTime(0.8, this.ctx.currentTime);

      this.masterGain.connect(masterFilter);
      masterFilter.connect(this.ctx.destination);
    }
    return true;
  }

  // Crisp transition chime when slide or step changes
  public playSlideChime() {
    if (!this.initContext() || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;

    // Tone 1: D5 (587.33 Hz)
    const osc1 = this.ctx.createOscillator();
    const gain1 = this.ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(587.33, now);
    gain1.gain.setValueAtTime(0.001, now);
    gain1.gain.linearRampToValueAtTime(0.09, now + 0.02);
    gain1.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
    osc1.connect(gain1);
    gain1.connect(this.masterGain);
    osc1.start(now);
    osc1.stop(now + 0.36);

    // Tone 2: A5 (880.00 Hz)
    const osc2 = this.ctx.createOscillator();
    const gain2 = this.ctx.createGain();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(880.0, now + 0.08);
    gain2.gain.setValueAtTime(0.001, now + 0.08);
    gain2.gain.linearRampToValueAtTime(0.08, now + 0.1);
    gain2.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
    osc2.connect(gain2);
    gain2.connect(this.masterGain);
    osc2.start(now + 0.08);
    osc2.stop(now + 0.46);
  }

  // Play an inspirational warm synth pad chord
  private playInspirationalChord(freqs: number[], startTime: number, duration: number) {
    if (!this.ctx || !this.masterGain) return;
    freqs.forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();

      // Blend sine for fundamental warmth and triangle for rich harmonic presence
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, startTime);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1100 + idx * 200, startTime);

      // Uplifting swell envelope
      const maxGain = (idx === 0 ? 0.08 : 0.06) / freqs.length;
      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(maxGain, startTime + 0.8);
      gain.gain.setValueAtTime(maxGain, startTime + duration - 0.9);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);

      osc.start(startTime);
      osc.stop(startTime + duration + 0.05);
    });
  }

  // Play an inspirational bright piano / bell arpeggio note
  private playArpeggioNote(freq: number, startTime: number, gainLevel = 0.08) {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(gainLevel, startTime + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 2.1);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(startTime);
    osc.stop(startTime + 2.2);
  }

  // Uplifting, motivational chord progression (16s cycle):
  // D Major -> A Major -> B Minor 7 -> G Major 9 (classic inspirational heroic anthem)
  private scheduleCycle(cycleStart: number) {
    if (!this.ctx) return;

    // D Major (uplifting root): D3 (146.8), A3 (220.0), D4 (293.6), F#4 (369.9), A4 (440.0)
    const chord1 = [146.83, 220.0, 293.66, 369.99, 440.0];
    // A Major (dominant lift): A2 (110.0), E3 (164.8), A3 (220.0), C#4 (277.2), E4 (329.6)
    const chord2 = [110.0, 164.81, 220.0, 277.18, 329.63];
    // B Minor 7 (soulful resolve): B2 (123.4), F#3 (185.0), D4 (293.6), F#4 (369.9), A4 (440.0)
    const chord3 = [123.47, 185.0, 293.66, 369.99, 440.0];
    // G Major 9 (aspirational launch): G2 (98.0), D3 (146.8), G3 (196.0), B3 (246.9), F#4 (369.9)
    const chord4 = [97.99, 146.83, 196.0, 246.94, 369.99];

    const chordDuration = 4.0;

    this.playInspirationalChord(chord1, cycleStart, chordDuration);
    this.playInspirationalChord(chord2, cycleStart + 4.0, chordDuration);
    this.playInspirationalChord(chord3, cycleStart + 8.0, chordDuration);
    this.playInspirationalChord(chord4, cycleStart + 12.0, chordDuration);

    // Rising motivational arpeggios across the measures
    const notes: [number, number][] = [
      // Bar 1: D Major arpeggio
      [cycleStart + 0.0, 293.66], // D4
      [cycleStart + 0.5, 369.99], // F#4
      [cycleStart + 1.0, 440.0],  // A4
      [cycleStart + 1.8, 587.33], // D5
      [cycleStart + 2.6, 554.37], // C#5
      [cycleStart + 3.2, 440.0],  // A4

      // Bar 2: A Major arpeggio
      [cycleStart + 4.0, 329.63], // E4
      [cycleStart + 4.6, 440.0],  // A4
      [cycleStart + 5.2, 554.37], // C#5
      [cycleStart + 6.0, 659.25], // E5
      [cycleStart + 6.8, 587.33], // D5
      [cycleStart + 7.4, 440.0],  // A4

      // Bar 3: B Minor arpeggio
      [cycleStart + 8.0, 293.66], // D4
      [cycleStart + 8.5, 369.99], // F#4
      [cycleStart + 9.2, 440.0],  // A4
      [cycleStart + 10.0, 587.33],// D5
      [cycleStart + 10.8, 739.99],// F#5
      [cycleStart + 11.4, 587.33],// D5

      // Bar 4: G Major 9 triumphant climb
      [cycleStart + 12.0, 369.99],// F#4
      [cycleStart + 12.5, 440.0], // A4
      [cycleStart + 13.0, 493.88],// B4
      [cycleStart + 13.8, 587.33],// D5
      [cycleStart + 14.5, 739.99],// F#5
      [cycleStart + 15.1, 880.0], // A5
    ];

    notes.forEach(([time, freq]) => {
      this.playArpeggioNote(freq, time, 0.07);
    });
  }

  public start(): boolean {
    if (!this.initContext()) return false;
    if (this.isPlaying) return true;

    this.isPlaying = true;
    this.notify();

    if (this.ctx && this.masterGain) {
      const targetVol = this.isDucked ? this.duckedVolume : this.normalVolume;
      this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
      this.masterGain.gain.setValueAtTime(0.001, this.ctx.currentTime);
      this.masterGain.gain.linearRampToValueAtTime(targetVol, this.ctx.currentTime + 1.2);
    }

    const runLoop = () => {
      if (!this.isPlaying || !this.ctx) return;
      const now = this.ctx.currentTime;
      this.scheduleCycle(now + 0.05);

      this.loopTimer = window.setTimeout(runLoop, 15900);
    };

    runLoop();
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
      this.masterGain.gain.linearRampToValueAtTime(0.0001, this.ctx.currentTime + 0.6);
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

  // Smoothly reduce music volume during voiceover so speech is 100% crystal clear
  public setDucked(ducked: boolean) {
    this.isDucked = ducked;
    if (this.ctx && this.masterGain && this.isPlaying) {
      const target = ducked ? this.duckedVolume : this.normalVolume;
      this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
      this.masterGain.gain.linearRampToValueAtTime(target, this.ctx.currentTime + 0.4);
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
