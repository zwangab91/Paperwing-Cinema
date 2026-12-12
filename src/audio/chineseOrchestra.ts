import { getScoreMovementAtTime } from '../film/timeline';
import type { ScoreMovement } from '../film/scriptData';

export interface InstrumentLevels {
  guqin: number;
  xiao: number;
  erhu: number;
  pipa: number;
  bianzhong: number;
  drum: number;
}

type InstrumentKey = keyof InstrumentLevels;

// Curated pentatonic melodic step motifs (indices into movement.scaleSemitones) per Act
const ACT_MELODY_MOTIFS: number[][] = [
  // Act I: Broad ocean expanse, stately Gong intervals
  [0, 2, 4, 5, 4, 2, 3, 2, 0, 4, 5, 7, 5, 4, 2, 0],
  // Act II: Flowing moonlit Mirror Lake nocturne
  [4, 5, 4, 2, 0, 2, 4, 7, 5, 4, 2, 1, 2, 4, 2, 0],
  // Act III: Rising dawn mountain climb
  [0, 1, 2, 4, 5, 7, 5, 4, 5, 7, 8, 7, 5, 4, 2, 4],
  // Act IV: Urgent tempest & mountain rift
  [0, 3, 4, 3, 2, 0, 5, 6, 7, 5, 3, 4, 2, 0, 3, 5],
  // Act V: Majestic celestial Yayue grandeur
  [5, 7, 8, 7, 5, 4, 5, 7, 4, 5, 7, 8, 7, 5, 4, 2],
  // Act VI: Reflective candlelit lament rising to quiet pride
  [4, 2, 0, 2, 3, 2, 0, 4, 5, 4, 2, 0, 2, 4, 5, 4],
];

function semitoneToHz(rootHz: number, semitones: number): number {
  return rootHz * Math.pow(2, semitones / 12);
}

export class ChineseOrchestraEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private dryBus: GainNode | null = null;
  private wetBus: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private padOsc1: OscillatorNode | null = null;
  private padOsc2: OscillatorNode | null = null;
  private padGain: GainNode | null = null;
  private padFilter: BiquadFilterNode | null = null;

  private isPlaying = false;
  private isMuted = false;
  private volume = 0.72;
  private currentFilmTime = 0;
  private stepCounter = 0;
  private schedulerId: number | null = null;
  private lastStepTimestamp = 0;
  private lastThunderTriggered = -1;
  private hasUserGesture = false;

  private levels: InstrumentLevels = {
    guqin: 0,
    xiao: 0,
    erhu: 0,
    pipa: 0,
    bianzhong: 0,
    drum: 0,
  };

  public resumeFromGesture(): void {
    this.hasUserGesture = true;
    if (this.isPlaying) {
      this.ensureContext();
    } else if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  private ensureContext(): boolean {
    if (typeof window === 'undefined' || !this.hasUserGesture) return false;
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx.state === 'running';
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return false;

    try {
      const ctx = new AudioCtx();
      this.ctx = ctx;

      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -14;
      compressor.knee.value = 18;
      compressor.ratio.value = 4;
      compressor.attack.value = 0.008;
      compressor.release.value = 0.25;

      const masterGain = ctx.createGain();
      masterGain.gain.value = this.isMuted ? 0 : this.volume;

      const dryBus = ctx.createGain();
      dryBus.gain.value = 0.68;

      const wetBus = ctx.createGain();
      wetBus.gain.value = 0.42;

      const convolver = ctx.createConvolver();
      convolver.buffer = this.createHallImpulse(ctx, 2.8, 2.4);

      dryBus.connect(compressor);
      wetBus.connect(convolver);
      convolver.connect(compressor);
      compressor.connect(masterGain);
      masterGain.connect(ctx.destination);

      this.masterGain = masterGain;
      this.dryBus = dryBus;
      this.wetBus = wetBus;
      this.noiseBuffer = this.createNoiseBuffer(ctx, 2.5);

      this.initStringPad(ctx);
      return true;
    } catch {
      return false;
    }
  }

  private createHallImpulse(
    ctx: AudioContext,
    durationSec: number,
    decay: number
  ): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * durationSec);
    const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch += 1) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < length; i += 1) {
        const env = Math.pow(1 - i / length, decay);
        data[i] = (Math.random() * 2 - 1) * env * 0.45;
      }
    }
    return impulse;
  }

  private createNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * durationSec);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.09) * 0.6;
    }
    return buffer;
  }

  private initStringPad(ctx: AudioContext): void {
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = 'triangle';
    osc2.type = 'sine';
    osc1.frequency.value = 146.83;
    osc2.frequency.value = 220.0;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 480;
    filter.Q.value = 0.9;

    const gain = ctx.createGain();
    gain.gain.value = 0.0001;

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    if (this.dryBus && this.wetBus) {
      gain.connect(this.dryBus);
      gain.connect(this.wetBus);
    }

    osc1.start();
    osc2.start();

    this.padOsc1 = osc1;
    this.padOsc2 = osc2;
    this.padFilter = filter;
    this.padGain = gain;
  }

  private routeNode(node: AudioNode): void {
    if (this.dryBus) node.connect(this.dryBus);
    if (this.wetBus) node.connect(this.wetBus);
  }

  private pulseLevel(key: InstrumentKey, amount: number): void {
    this.levels[key] = Math.min(1, Math.max(this.levels[key], amount));
  }

  public getInstrumentLevels(): InstrumentLevels {
    // Gentle visual decay for real-time score meters
    const decay = this.isPlaying ? 0.92 : 0.82;
    this.levels.guqin *= decay;
    this.levels.xiao *= decay;
    this.levels.erhu *= decay;
    this.levels.pipa *= decay;
    this.levels.bianzhong *= decay;
    this.levels.drum *= decay;
    return { ...this.levels };
  }

  public setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.isMuted ? 0 : this.volume,
        this.ctx.currentTime,
        0.05
      );
    }
  }

  public setMuted(muted: boolean): void {
    this.isMuted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.isMuted ? 0 : this.volume,
        this.ctx.currentTime,
        0.05
      );
    }
  }

  public syncTime(filmTimeSeconds: number): void {
    this.currentFilmTime = filmTimeSeconds;
    if (
      this.isPlaying &&
      this.ctx &&
      Math.abs(filmTimeSeconds - 421.5) < 0.35 &&
      Math.abs(this.lastThunderTriggered - 421.5) > 2
    ) {
      this.lastThunderTriggered = 421.5;
      this.triggerThunderClap();
    } else if (
      this.isPlaying &&
      this.ctx &&
      Math.abs(filmTimeSeconds - 443.0) < 0.35 &&
      Math.abs(this.lastThunderTriggered - 443.0) > 2
    ) {
      this.lastThunderTriggered = 443.0;
      this.triggerThunderClap();
    } else if (filmTimeSeconds < 410 || filmTimeSeconds > 455) {
      this.lastThunderTriggered = -1;
    }
  }

  public setPlaying(playing: boolean, filmTimeSeconds: number): void {
    this.currentFilmTime = filmTimeSeconds;
    this.isPlaying = playing;

    if (playing) {
      this.lastStepTimestamp = performance.now();
      if (this.ensureContext()) {
        this.stepOrchestra();
      }
      if (this.schedulerId === null) {
        this.schedulerId = window.setInterval(() => this.tick(), 120);
      }
    } else {
      if (this.schedulerId !== null) {
        window.clearInterval(this.schedulerId);
        this.schedulerId = null;
      }
      if (this.padGain && this.ctx) {
        this.padGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.25);
      }
    }
  }

  public dispose(): void {
    if (this.schedulerId !== null) {
      window.clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }

  private tick(): void {
    if (!this.isPlaying) return;
    if (!this.ctx) {
      if (!this.ensureContext()) return;
    }
    if (!this.ctx || this.ctx.state !== 'running') return;
    const { movement } = getScoreMovementAtTime(this.currentFilmTime);
    const beatMs = (60 / movement.bpm) * 1000 * 0.5; // eighth-note pulse
    const now = performance.now();
    if (now - this.lastStepTimestamp >= beatMs) {
      this.lastStepTimestamp = now;
      this.stepOrchestra();
    }
  }

  private stepOrchestra(): void {
    if (!this.ctx || !this.isPlaying || this.ctx.state !== 'running') return;
    const { movement, intensity } = getScoreMovementAtTime(
      this.currentFilmTime
    );
    const now = this.ctx.currentTime;
    const motif = ACT_MELODY_MOTIFS[movement.actIndex] ?? ACT_MELODY_MOTIFS[0];
    const step = this.stepCounter % 16;
    const noteIdx = motif[step % motif.length];
    const semi =
      movement.scaleSemitones[noteIdx % movement.scaleSemitones.length];
    const baseFreq = semitoneToHz(movement.keyRootHz, semi);
    const mix = movement.voiceMix;

    // 1. Update lush orchestral silk-string drone bed
    this.updatePad(movement, intensity, now);

    // 2. Guqin / Guzheng plucked silk voice
    if (mix.guqin > 0.2 && (step % 2 === 0 || (movement.actIndex === 1 && step % 3 === 0))) {
      const oct = movement.actIndex === 4 ? 2 : 1;
      this.playGuqin(baseFreq * oct, 0.16 * mix.guqin * intensity, now);
      this.pulseLevel('guqin', 0.65 + 0.3 * mix.guqin);
    }

    // Cascading Guzheng glissando sweep at phrase boundaries in Acts II, III, V
    if (step === 0 && (movement.actIndex === 1 || movement.actIndex === 4)) {
      this.playGuzhengSweep(movement, 0.12 * intensity, now);
      this.pulseLevel('guqin', 0.95);
    }

    // 3. Bamboo Xiao / Dizi sustained lyrical phrase
    if (mix.xiao > 0.25 && (step === 0 || step === 6 || step === 10)) {
      const fluteFreq = baseFreq * 2;
      const dur = (60 / movement.bpm) * (step === 10 ? 2.4 : 1.8);
      this.playXiao(fluteFreq, dur, 0.13 * mix.xiao * intensity, now);
      this.pulseLevel('xiao', 0.72 + 0.25 * mix.xiao);
    }

    // 4. Expressive Bowed Erhu counter-melody
    if (mix.erhu > 0.3 && (step === 4 || step === 12)) {
      const erhuSemi =
        movement.scaleSemitones[(noteIdx + 2) % movement.scaleSemitones.length];
      const erhuFreq = semitoneToHz(movement.keyRootHz * 2, erhuSemi);
      const dur = (60 / movement.bpm) * 2.2;
      this.playErhu(erhuFreq, dur, 0.11 * mix.erhu * intensity, now);
      this.pulseLevel('erhu', 0.75 + 0.2 * mix.erhu);
    }

    // 5. Crisp Pipa articulation (Act III climb & Act IV tempest)
    if (
      mix.pipa > 0.45 &&
      (movement.actIndex === 3 || step % 2 === 1)
    ) {
      const pipaFreq = baseFreq * 2;
      this.playPipa(pipaFreq, 0.12 * mix.pipa * intensity, now);
      this.pulseLevel('pipa', 0.7 + 0.28 * mix.pipa);
    }

    // 6. Ceremonial Bianzhong bronze bell chime
    if (mix.bianzhong > 0.4 && (step === 0 || (movement.actIndex === 4 && step === 8))) {
      const bellFreq = movement.keyRootHz * (step === 0 ? 1 : 1.5);
      this.playBianzhong(bellFreq, 0.14 * mix.bianzhong * intensity, now);
      this.pulseLevel('bianzhong', 0.8 + 0.2 * mix.bianzhong);
    }

    // 7. Tang Drum pulse (profound resonance in Act I/VI, tempest drive in Act IV)
    if (
      mix.drum > 0.25 &&
      (step === 0 ||
        (movement.actIndex === 3 && (step % 4 === 0 || step === 14)) ||
        (movement.actIndex === 4 && step === 8))
    ) {
      const accent = step === 0 ? 1.0 : 0.7;
      this.playTangDrum(0.24 * mix.drum * intensity * accent, now);
      this.pulseLevel('drum', 0.65 + 0.35 * mix.drum * accent);
    }

    this.stepCounter += 1;
  }

  private updatePad(
    movement: ScoreMovement,
    intensity: number,
    now: number
  ): void {
    if (!this.padOsc1 || !this.padOsc2 || !this.padGain || !this.padFilter) {
      return;
    }
    const root = movement.keyRootHz;
    const fifth = semitoneToHz(root, 7);
    this.padOsc1.frequency.setTargetAtTime(root, now, 0.6);
    this.padOsc2.frequency.setTargetAtTime(fifth, now, 0.6);
    this.padFilter.frequency.setTargetAtTime(
      380 + intensity * 260,
      now,
      0.5
    );
    this.padGain.gain.setTargetAtTime(0.065 * intensity, now, 0.5);
  }

  private playGuqin(freq: number, gainPeak: number, now: number): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const harm = this.ctx.createOscillator();
    osc.type = 'triangle';
    harm.type = 'sine';
    // Subtle guqin micro-slide into pitch
    osc.frequency.setValueAtTime(freq * 0.985, now);
    osc.frequency.exponentialRampToValueAtTime(freq, now + 0.08);
    harm.frequency.setValueAtTime(freq * 2, now);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(3400, freq * 6), now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(280, freq * 1.4), now + 1.8);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 2.5);

    const harmGain = this.ctx.createGain();
    harmGain.gain.value = 0.35;

    osc.connect(filter);
    harm.connect(harmGain);
    harmGain.connect(filter);
    filter.connect(env);
    this.routeNode(env);

    osc.start(now);
    harm.start(now);
    osc.stop(now + 2.6);
    harm.stop(now + 2.6);
  }

  private playGuzhengSweep(
    movement: ScoreMovement,
    gainPeak: number,
    now: number
  ): void {
    const notes = movement.scaleSemitones.slice(0, 6);
    notes.forEach((semi, idx) => {
      const freq = semitoneToHz(movement.keyRootHz * 2, semi);
      this.playGuqin(freq, gainPeak * (0.75 + idx * 0.06), now + idx * 0.065);
    });
  }

  private playXiao(
    freq: number,
    duration: number,
    gainPeak: number,
    now: number
  ): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 0.992, now);
    osc.frequency.linearRampToValueAtTime(freq, now + 0.16);

    // Gentle bamboo vibrato
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.frequency.value = 4.8;
    lfoGain.gain.value = freq * 0.008;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(gainPeak, now + Math.min(0.45, duration * 0.35));
    env.gain.setValueAtTime(gainPeak * 0.88, now + duration * 0.72);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(env);
    this.routeNode(env);

    // Subtle airy breath chiff
    if (this.noiseBuffer) {
      const breath = this.ctx.createBufferSource();
      breath.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = Math.min(2800, freq * 2.2);
      bp.Q.value = 6;
      const bEnv = this.ctx.createGain();
      bEnv.gain.setValueAtTime(0.0001, now);
      bEnv.gain.linearRampToValueAtTime(gainPeak * 0.14, now + 0.12);
      bEnv.gain.exponentialRampToValueAtTime(0.0001, now + duration * 0.85);
      breath.connect(bp);
      bp.connect(bEnv);
      this.routeNode(bEnv);
      breath.start(now);
      breath.stop(now + duration);
    }

    osc.start(now);
    lfo.start(now);
    osc.stop(now + duration + 0.05);
    lfo.stop(now + duration + 0.05);
  }

  private playErhu(
    freq: number,
    duration: number,
    gainPeak: number,
    now: number
  ): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq * 0.96, now);
    osc.frequency.exponentialRampToValueAtTime(freq, now + 0.22);

    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.frequency.value = 5.6;
    lfoGain.gain.value = freq * 0.012;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    // Formant resonant filter giving Erhu its warm singing vocal sheen
    const formant = this.ctx.createBiquadFilter();
    formant.type = 'bandpass';
    formant.frequency.value = Math.min(2200, Math.max(700, freq * 1.9));
    formant.Q.value = 2.6;

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(gainPeak, now + 0.35);
    env.gain.setValueAtTime(gainPeak * 0.85, now + duration * 0.75);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(formant);
    formant.connect(env);
    this.routeNode(env);

    osc.start(now);
    lfo.start(now);
    osc.stop(now + duration + 0.06);
    lfo.stop(now + duration + 0.06);
  }

  private playPipa(freq: number, gainPeak: number, now: number): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, now);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(Math.min(4200, freq * 3.5), now);
    filter.Q.value = 1.8;

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(gainPeak, now + 0.006);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);

    osc.connect(filter);
    filter.connect(env);
    this.routeNode(env);

    osc.start(now);
    osc.stop(now + 0.45);
  }

  private playBianzhong(freq: number, gainPeak: number, now: number): void {
    if (!this.ctx) return;
    const ratios = [1, 1.5, 2.02, 2.74];
    const weights = [1, 0.48, 0.32, 0.16];
    ratios.forEach((ratio, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * ratio, now);

      const env = this.ctx.createGain();
      const peak = gainPeak * weights[idx];
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(peak, now + 0.012);
      env.gain.exponentialRampToValueAtTime(
        0.0001,
        now + (idx === 0 ? 3.8 : 2.1)
      );

      osc.connect(env);
      this.routeNode(env);
      osc.start(now);
      osc.stop(now + 4.0);
    });
  }

  private playTangDrum(gainPeak: number, now: number): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(118, now);
    osc.frequency.exponentialRampToValueAtTime(44, now + 0.32);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(gainPeak, now + 0.008);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);

    osc.connect(env);
    this.routeNode(env);
    osc.start(now);
    osc.stop(now + 0.76);
  }

  public triggerThunderClap(): void {
    if (!this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1800, now);
    lp.frequency.exponentialRampToValueAtTime(110, now + 2.2);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.55, now + 0.02);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);

    src.connect(lp);
    lp.connect(env);
    this.routeNode(env);

    src.start(now);
    src.stop(now + 2.45);
    this.playTangDrum(0.45, now);
    this.pulseLevel('drum', 1.0);
  }
}

export class PoetryNarrator {
  private enabled = false;
  private lastSpokenCueId: string | null = null;

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.stop();
    }
  }

  public stop(): void {
    this.lastSpokenCueId = null;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore in headless environments
      }
    }
  }

  public speakCueIfNeeded(cueId: string | null, textZh: string | null): void {
    if (!this.enabled || !cueId || !textZh) return;
    if (cueId === this.lastSpokenCueId) return;
    this.lastSpokenCueId = cueId;

    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(textZh);
      utterance.lang = 'zh-CN';
      utterance.rate = 0.76;
      utterance.pitch = 0.88;
      utterance.volume = 0.92;
      const voices = window.speechSynthesis.getVoices();
      const zhVoice = voices.find((v) =>
        v.lang.toLowerCase().startsWith('zh')
      );
      if (zhVoice) {
        utterance.voice = zhVoice;
      }
      window.speechSynthesis.speak(utterance);
    } catch {
      // Gracefully skip if browser speech synthesis is blocked
    }
  }
}
