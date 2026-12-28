import type { AudioSettings } from '../core/persistence.ts';

export type SoundEffect =
  | 'jump'
  | 'climb'
  | 'collect'
  | 'inspect'
  | 'damage'
  | 'extraLife'
  | 'powerUp'
  | 'snagSizzle'
  | 'sadTrombone'
  | 'daveFurious'
  | 'holdPointStamp'
  | 'timerWarning'
  | 'levelComplete'
  | 'gameOver'
  | 'highScore'
  | 'uiClick';

// 64-step (4-bar) upbeat arcade rock/synthwave progression (Am - F - C - G)
const LEAD_PATTERN: readonly (number | null)[] = [
  // Bar 1 (Am)
  440, null, 523.25, null, 659.25, null, 587.33, 523.25,
  440, null, 523.25, 587.33, 659.25, null, 783.99, null,
  // Bar 2 (F)
  698.46, null, 659.25, null, 587.33, null, 523.25, null,
  440, null, 523.25, null, 587.33, null, 523.25, null,
  // Bar 3 (C)
  523.25, null, 659.25, null, 783.99, null, 659.25, null,
  880, null, 783.99, 659.25, 587.33, null, 523.25, null,
  // Bar 4 (G)
  587.33, null, 659.25, null, 783.99, null, 659.25, 587.33,
  493.88, null, 587.33, null, 783.99, null, 659.25, null,
];

const BASS_ROOTS = [
  // Bar 1 (A2), Bar 2 (F2), Bar 3 (C3), Bar 4 (G2)
  110, 87.31, 130.81, 98.0,
] as const;

const CHORD_VOICINGS: readonly (readonly [number, number, number])[] = [
  [220, 261.63, 329.63], // Am
  [174.61, 220, 261.63], // F
  [261.63, 329.63, 392.0], // C
  [196.0, 246.94, 293.66], // G
];

const BASE_STEP_DURATION_SEC = 60 / 132 / 4; // 132 BPM, 16th notes

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private settings: AudioSettings;
  private schedulerTimer: number | null = null;
  private nextNoteTime = 0;
  private currentStep = 0;
  private musicPlaying = false;
  private musicTempoMultiplier = 1;
  private lastClimbSoundAt = 0;

  constructor(initialSettings: AudioSettings) {
    this.settings = { ...initialSettings };
  }

  public unlock(): void {
    const ctx = this.ensureContext();
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
  }

  public updateSettings(next: AudioSettings): void {
    this.settings = { ...next };
    if (this.settings.muted || this.settings.musicVolume <= 0) {
      this.stopMusic();
    }
  }

  public getSettings(): AudioSettings {
    return { ...this.settings };
  }

  public startMusic(): void {
    if (this.musicPlaying || this.settings.muted || this.settings.musicVolume <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.musicPlaying = true;
    this.nextNoteTime = ctx.currentTime + 0.05;
    this.schedulerTimer = window.setInterval(() => {
      this.scheduleMusicAhead();
    }, 35);
  }

  public setMusicTempoMultiplier(multiplier: number): void {
    this.musicTempoMultiplier = Math.max(0.5, Math.min(2.0, multiplier));
  }

  public stopMusic(): void {
    this.musicPlaying = false;
    if (this.schedulerTimer !== null) {
      window.clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
  }

  public playSfx(effect: SoundEffect): void {
    if (this.settings.muted || this.settings.sfxVolume <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }

    const vol = this.settings.sfxVolume * 0.18;
    const now = ctx.currentTime;

    switch (effect) {
      case 'jump':
        this.playSweepAt(now, 230, 560, 0.12, 'triangle', vol);
        this.playSweepAt(now, 460, 820, 0.09, 'sine', vol * 0.5);
        break;
      case 'climb': {
        const ms = performance.now();
        if (ms - this.lastClimbSoundAt < 170) return;
        this.lastClimbSoundAt = ms;
        this.playNoteAt(
          now,
          240 + (Math.floor(ms / 170) % 2) * 60,
          0.045,
          'triangle',
          vol * 0.65,
          this.masterGain!,
        );
        break;
      }
      case 'collect':
        this.playNoteAt(now, 659.25, 0.07, 'triangle', vol, this.masterGain!);
        this.playNoteAt(now + 0.05, 987.77, 0.12, 'triangle', vol, this.masterGain!);
        break;
      case 'inspect':
        this.playNoteAt(now, 523.25, 0.07, 'triangle', vol, this.masterGain!);
        this.playNoteAt(now + 0.06, 659.25, 0.07, 'triangle', vol, this.masterGain!);
        this.playNoteAt(now + 0.12, 783.99, 0.13, 'sine', vol * 1.1, this.masterGain!);
        break;
      case 'damage':
        this.playSweepAt(now, 290, 75, 0.25, 'sawtooth', vol * 0.9);
        this.playHiHatAt(now, 0.14, vol * 0.7);
        break;
      case 'extraLife':
        [523.25, 659.25, 783.99, 1046.5].forEach((n, idx) =>
          this.playNoteAt(now + idx * 0.07, n, 0.11, 'triangle', vol, this.masterGain!),
        );
        break;
      case 'powerUp':
        [392, 523.25, 659.25, 783.99, 1046.5].forEach((n, idx) =>
          this.playNoteAt(now + idx * 0.05, n, 0.09, 'sawtooth', vol * 0.65, this.masterGain!),
        );
        break;
      case 'snagSizzle':
        [0, 0.05, 0.1, 0.16, 0.22].forEach((offset) =>
          this.playHiHatAt(now + offset, 0.045, vol * 0.65),
        );
        [523.25, 659.25, 783.99].forEach((n, idx) =>
          this.playNoteAt(now + 0.04 + idx * 0.06, n, 0.09, 'triangle', vol * 0.85, this.masterGain!),
        );
        break;
      case 'sadTrombone':
        this.playSweepAt(now, 311.13, 293.66, 0.18, 'sawtooth', vol * 0.65);
        this.playSweepAt(now + 0.2, 293.66, 277.18, 0.18, 'sawtooth', vol * 0.65);
        this.playSweepAt(now + 0.4, 277.18, 261.63, 0.18, 'sawtooth', vol * 0.65);
        this.playSweepAt(now + 0.6, 261.63, 196.0, 0.42, 'sawtooth', vol * 0.7);
        break;
      case 'daveFurious':
        this.playSweepAt(now, 580, 1240, 0.26, 'sawtooth', vol * 0.6);
        this.playSweepAt(now + 0.22, 1240, 1480, 0.2, 'square', vol * 0.45);
        break;
      case 'holdPointStamp':
        this.playSweepAt(now, 150, 48, 0.14, 'triangle', vol * 1.35);
        this.playHiHatAt(now, 0.08, vol * 0.9);
        this.playNoteAt(now + 0.06, 523.25, 0.12, 'square', vol * 0.5, this.masterGain!);
        break;
      case 'timerWarning':
        this.playNoteAt(now, 880, 0.06, 'sine', vol * 0.85, this.masterGain!);
        break;
      case 'levelComplete':
        [523.25, 587.33, 659.25, 783.99, 1046.5].forEach((n, idx) =>
          this.playNoteAt(now + idx * 0.09, n, 0.15, 'triangle', vol, this.masterGain!),
        );
        break;
      case 'gameOver':
        [392, 349.23, 311.13, 261.63].forEach((n, idx) =>
          this.playNoteAt(now + idx * 0.16, n, 0.2, 'sawtooth', vol * 0.7, this.masterGain!),
        );
        break;
      case 'highScore':
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((n, idx) =>
          this.playNoteAt(now + idx * 0.08, n, 0.14, 'triangle', vol, this.masterGain!),
        );
        break;
      case 'uiClick':
        this.playNoteAt(now, 540, 0.035, 'sine', vol * 0.65, this.masterGain!);
        break;
    }
  }

  private scheduleMusicAhead(): void {
    const ctx = this.ctx;
    if (!ctx || !this.musicPlaying || !this.musicBus) return;
    if (ctx.state !== 'running') return;
    if (this.settings.muted || this.settings.musicVolume <= 0) return;

    const stepDurationSec = BASE_STEP_DURATION_SEC / this.musicTempoMultiplier;
    while (this.nextNoteTime < ctx.currentTime + 0.14) {
      this.scheduleStep(this.currentStep, this.nextNoteTime, stepDurationSec);
      this.nextNoteTime += stepDurationSec;
      this.currentStep = (this.currentStep + 1) % 64;
    }
  }

  private scheduleStep(step: number, time: number, stepDurationSec: number): void {
    if (!this.musicBus) return;
    const vol = this.settings.musicVolume * 0.13;
    const bar = Math.floor(step / 16);
    const beatStep = step % 16;

    // 1. Drums: Kick on 0, 4, 8, 12; Snare on 4, 12; Hi-hat on off-beats
    if (beatStep % 4 === 0) {
      this.playKickAt(time, vol * 1.35);
    }
    if (beatStep === 4 || beatStep === 12) {
      this.playSnareAt(time, vol * 0.65);
    }
    if (beatStep % 2 === 1) {
      this.playHiHatAt(time, 0.035, vol * 0.25);
    }

    // 2. Driving octave bass on 8th notes
    if (step % 2 === 0) {
      const root = BASS_ROOTS[bar] ?? 110;
      const freq = beatStep % 4 === 2 ? root * 2 : root;
      this.playNoteAt(time, freq, stepDurationSec * 1.5, 'triangle', vol * 0.95, this.musicBus);
    }

    // 3. Warm synth pad chord at start of each bar
    if (beatStep === 0) {
      const chord = CHORD_VOICINGS[bar] ?? CHORD_VOICINGS[0]!;
      for (const freq of chord) {
        this.playNoteAt(time, freq, stepDurationSec * 14, 'sine', vol * 0.22, this.musicBus);
      }
    }

    // 4. Catchy synth lead
    const leadFreq = LEAD_PATTERN[step];
    if (leadFreq) {
      this.playNoteAt(time, leadFreq, stepDurationSec * 1.65, 'sawtooth', vol * 0.38, this.musicBus);
      this.playNoteAt(
        time,
        leadFreq * 1.004,
        stepDurationSec * 1.65,
        'triangle',
        vol * 0.42,
        this.musicBus,
      );
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtor) return null;
      const ctx = new AudioCtor();
      this.ctx = ctx;

      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -16;
      compressor.ratio.value = 4;

      const master = ctx.createGain();
      master.gain.value = 0.9;
      master.connect(compressor);
      compressor.connect(ctx.destination);
      this.masterGain = master;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 3400;
      filter.Q.value = 0.8;
      filter.connect(master);
      this.musicBus = filter;

      // Pre-generate white noise buffer for snare/hi-hat
      const bufferSize = Math.floor(ctx.sampleRate * 0.25);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;
    }
    return this.ctx;
  }

  private playNoteAt(
    time: number,
    freq: number,
    durationSec: number,
    type: OscillatorType,
    volume: number,
    destination: AudioNode,
  ): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, time);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(Math.max(0.001, volume), time + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + durationSec);

    osc.connect(gain);
    gain.connect(destination);
    osc.start(time);
    osc.stop(time + durationSec + 0.02);
  }

  private playSweepAt(
    time: number,
    startFreq: number,
    endFreq: number,
    durationSec: number,
    type: OscillatorType,
    volume: number,
  ): void {
    const ctx = this.ctx;
    if (!ctx || !this.masterGain) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, time);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), time + durationSec);
    gain.gain.setValueAtTime(Math.max(0.001, volume), time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + durationSec);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(time);
    osc.stop(time + durationSec + 0.02);
  }

  private playKickAt(time: number, volume: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.musicBus) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.11);
    gain.gain.setValueAtTime(Math.max(0.001, volume), time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.13);
    osc.connect(gain);
    gain.connect(this.musicBus);
    osc.start(time);
    osc.stop(time + 0.14);
  }

  private playSnareAt(time: number, volume: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.noiseBuffer || !this.musicBus) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 1100;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(Math.max(0.001, volume), time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.1);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicBus);
    src.start(time);
    src.stop(time + 0.11);
  }

  private playHiHatAt(time: number, durationSec: number, volume: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.noiseBuffer || !this.musicBus) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 5200;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(Math.max(0.001, volume), time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + durationSec);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicBus);
    src.start(time);
    src.stop(time + durationSec + 0.01);
  }
}
