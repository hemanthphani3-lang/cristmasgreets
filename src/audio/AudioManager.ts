import type { ExperienceState } from '../types/experience';

/**
 * Self-contained Web Audio API holiday soundscape synthesizer.
 * Zero external audio URLs — generates winter wind, blizzard gusts,
 * sleigh bells, chimney whoosh, fireplace crackle, magical chimes,
 * and a gentle celesta/music-box arrangement of Silent Night.
 */
class ChristmasAudioManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private fireGain: GainNode | null = null;
  private musicGain: GainNode | null = null;

  private isInitialized = false;
  private isMuted = false;
  private volume = 0.65;
  private currentState: ExperienceState = 'WELCOME';
  private isPlayingCinema = false;

  private bellTimer: number | null = null;
  private musicTimer: number | null = null;
  private crackleTimer: number | null = null;
  private noteIndex = 0;

  // Classic public-domain melody: Silent Night (MIDI notes & beat durations)
  private readonly melody: Array<[number, number, number[]]> = [
    // [melodyMidi, durationSec, harmonyChordMidi]
    [67, 1.05, [48, 55, 60]],
    [69, 0.42, [48, 55, 60]],
    [67, 0.72, [48, 55, 60]],
    [64, 1.65, [48, 55, 60]],

    [67, 1.05, [48, 55, 60]],
    [69, 0.42, [48, 55, 60]],
    [67, 0.72, [48, 55, 60]],
    [64, 1.65, [48, 55, 60]],

    [74, 1.25, [55, 59, 62]],
    [74, 0.68, [55, 59, 62]],
    [71, 1.65, [55, 59, 62]],

    [72, 1.25, [48, 55, 60]],
    [72, 0.68, [48, 55, 60]],
    [67, 1.65, [48, 55, 60]],

    [69, 1.25, [53, 57, 60]],
    [69, 0.68, [53, 57, 60]],
    [72, 1.05, [53, 57, 60]],
    [71, 0.42, [53, 57, 60]],
    [69, 0.72, [53, 57, 60]],
    [67, 1.05, [48, 55, 60]],
    [69, 0.42, [48, 55, 60]],
    [67, 0.72, [48, 55, 60]],
    [64, 1.65, [48, 55, 60]],

    [74, 1.25, [55, 59, 62]],
    [74, 0.68, [55, 59, 62]],
    [77, 1.05, [55, 59, 62]],
    [74, 0.42, [55, 59, 62]],
    [71, 0.72, [55, 59, 62]],
    [72, 1.65, [48, 55, 60]],
    [76, 1.65, [48, 55, 60]],

    [72, 0.95, [48, 55, 60]],
    [67, 0.48, [48, 55, 60]],
    [64, 0.75, [48, 55, 60]],
    [67, 0.95, [55, 59, 62]],
    [65, 0.48, [55, 59, 62]],
    [62, 0.75, [55, 59, 62]],
    [60, 2.35, [48, 55, 60]],
  ];

  private midiToFreq(m: number): number {
    return 440 * Math.pow(2, (m - 69) / 12);
  }

  public init() {
    if (this.isInitialized || typeof window === 'undefined') return;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;

      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.isMuted ? 0 : this.volume;
      this.masterGain.connect(this.ctx.destination);

      // Gentle algorithmic concert-hall impulse response reverb
      this.reverbNode = this.createReverb(2.6, 2.2);
      const revGain = this.ctx.createGain();
      revGain.gain.value = 0.34;
      this.reverbNode.connect(revGain);
      revGain.connect(this.masterGain);

      // Ambient wind bed
      const noiseBuf = this.createNoiseBuffer(3.0, 'pink');
      const windSrc = this.ctx.createBufferSource();
      windSrc.buffer = noiseBuf;
      windSrc.loop = true;

      this.windFilter = this.ctx.createBiquadFilter();
      this.windFilter.type = 'bandpass';
      this.windFilter.frequency.value = 320;
      this.windFilter.Q.value = 2.2;

      this.windGain = this.ctx.createGain();
      this.windGain.gain.value = 0.0;

      windSrc.connect(this.windFilter);
      this.windFilter.connect(this.windGain);
      this.windGain.connect(this.masterGain);
      windSrc.start();

      // Fireplace ember rumble bed
      const fireSrc = this.ctx.createBufferSource();
      fireSrc.buffer = this.createNoiseBuffer(2.5, 'brown');
      fireSrc.loop = true;
      const fireFilter = this.ctx.createBiquadFilter();
      fireFilter.type = 'lowpass';
      fireFilter.frequency.value = 260;
      this.fireGain = this.ctx.createGain();
      this.fireGain.gain.value = 0.0;
      fireSrc.connect(fireFilter);
      fireFilter.connect(this.fireGain);
      this.fireGain.connect(this.masterGain);
      fireSrc.start();

      // Music bus
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.0;
      this.musicGain.connect(this.masterGain);
      this.musicGain.connect(this.reverbNode);

      this.isInitialized = true;
      this.startLoops();
      this.updateSceneMix(this.currentState, this.isPlayingCinema);
    } catch {
      // Silently ignore audio init failures on restricted environments
    }
  }

  public unlock() {
    if (!this.isInitialized) {
      this.init();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => undefined);
    }
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        muted ? 0 : this.volume,
        this.ctx.currentTime,
        0.08
      );
    }
  }

  public setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx && !this.isMuted) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.08);
    }
  }

  private createNoiseBuffer(duration: number, type: 'pink' | 'brown'): AudioBuffer {
    const ctx = this.ctx!;
    const length = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    if (type === 'pink') {
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.950 * b2 + white * 0.048;
        data[i] = (b0 + b1 + b2 + white * 0.1) * 0.6;
      }
    } else {
      let last = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.03 * white) / 1.03;
        data[i] = last * 2.5;
      }
    }
    return buffer;
  }

  private createReverb(duration: number, decay: number): ConvolverNode {
    const ctx = this.ctx!;
    const length = Math.floor(ctx.sampleRate * duration);
    const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, decay);
      }
    }
    const convolver = ctx.createConvolver();
    convolver.buffer = impulse;
    return convolver;
  }

  private startLoops() {
    this.scheduleNextMusicNote();
    this.scheduleSleighBells();
    this.scheduleFireplaceCrackle();
  }

  private scheduleNextMusicNote() {
    if (this.musicTimer !== null) window.clearTimeout(this.musicTimer);
    const [midi, dur, chord] = this.melody[this.noteIndex];
    this.noteIndex = (this.noteIndex + 1) % this.melody.length;

    const shouldPlay =
      this.ctx &&
      this.ctx.state === 'running' &&
      !this.isMuted &&
      this.currentState !== 'WELCOME' &&
      this.currentState !== 'LOADING' &&
      (this.isPlayingCinema || this.currentState === 'INTERACTIVE_MODE');

    if (shouldPlay && this.musicGain) {
      this.playCelestaNote(midi, dur * 1.4, 0.13);
      if (this.noteIndex % 3 === 1 || dur >= 1.2) {
        chord.forEach((cMidi, idx) => {
          this.playWarmPadNote(cMidi, dur * 2.0, 0.032 / (idx * 0.15 + 1));
        });
      }
    }

    this.musicTimer = window.setTimeout(() => this.scheduleNextMusicNote(), dur * 1000);
  }

  private scheduleSleighBells() {
    if (this.bellTimer !== null) window.clearTimeout(this.bellTimer);
    const st = this.currentState;
    if (
      this.ctx &&
      this.ctx.state === 'running' &&
      !this.isMuted &&
      this.isPlayingCinema &&
      (st === 'BLIZZARD' || st === 'SANTA_ARRIVAL' || st === 'ROOFTOP_LANDING')
    ) {
      const intensity =
        st === 'BLIZZARD' ? 0.06 : st === 'SANTA_ARRIVAL' ? 0.24 : 0.14;
      this.playSleighBellJingle(intensity);
    }
    const interval = st === 'SANTA_ARRIVAL' ? 420 : 720;
    this.bellTimer = window.setTimeout(() => this.scheduleSleighBells(), interval);
  }

  private scheduleFireplaceCrackle() {
    if (this.crackleTimer !== null) window.clearTimeout(this.crackleTimer);
    const st = this.currentState;
    const indoors =
      st === 'FIREPLACE_LANDING' ||
      st === 'TREE_DELIVERY' ||
      st === 'GRAND_REVEAL' ||
      st === 'INTERACTIVE_MODE';

    if (this.ctx && this.ctx.state === 'running' && !this.isMuted && indoors) {
      this.playCracklePop(0.06 + Math.random() * 0.07);
    }
    this.crackleTimer = window.setTimeout(
      () => this.scheduleFireplaceCrackle(),
      280 + Math.random() * 900
    );
  }

  private playCelestaNote(midi: number, duration: number, gainAmt: number) {
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;
    const freq = this.midiToFreq(midi);

    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    const overtone = this.ctx.createOscillator();
    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2, now);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gainAmt, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    const og = this.ctx.createGain();
    og.gain.value = 0.28;

    osc.connect(g);
    overtone.connect(og);
    og.connect(g);
    g.connect(this.musicGain);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + duration + 0.05);
    overtone.stop(now + duration + 0.05);
  }

  private playWarmPadNote(midi: number, duration: number, gainAmt: number) {
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(this.midiToFreq(midi), now);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gainAmt, now + 0.45);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(g);
    g.connect(this.musicGain);
    osc.start(now);
    osc.stop(now + duration + 0.08);
  }

  private playCracklePop(amp: number) {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const buf = this.ctx.createBuffer(1, 256, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < 256; i++) {
      d[i] = (Math.random() * 2 - 1) * Math.exp(-i / 38);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 1400 + Math.random() * 2200;

    const g = this.ctx.createGain();
    g.gain.value = amp;

    src.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    src.start(now);
  }

  public updateSceneMix(state: ExperienceState, isPlaying: boolean) {
    const prevState = this.currentState;
    this.currentState = state;
    this.isPlayingCinema = isPlaying;

    if (!this.ctx || !this.windGain || !this.windFilter || !this.fireGain || !this.musicGain) {
      return;
    }
    const now = this.ctx.currentTime;

    let windTarget = 0.0;
    let windFreq = 320;
    let fireTarget = 0.0;
    let musicTarget = 0.0;

    switch (state) {
      case 'WELCOME':
      case 'LOADING':
        windTarget = 0.05;
        windFreq = 260;
        musicTarget = 0.12;
        break;
      case 'BLIZZARD':
        windTarget = isPlaying ? 0.34 : 0.06;
        windFreq = 580;
        musicTarget = 0.25;
        break;
      case 'SANTA_ARRIVAL':
        windTarget = isPlaying ? 0.22 : 0.05;
        windFreq = 460;
        musicTarget = 0.52;
        break;
      case 'ROOFTOP_LANDING':
        windTarget = isPlaying ? 0.16 : 0.04;
        windFreq = 350;
        musicTarget = 0.45;
        break;
      case 'CHIMNEY_ENTRY':
        windTarget = isPlaying ? 0.24 : 0.03;
        windFreq = 220;
        musicTarget = 0.4;
        break;
      case 'FIREPLACE_LANDING':
        windTarget = 0.025;
        fireTarget = 0.16;
        musicTarget = 0.58;
        break;
      case 'TREE_DELIVERY':
        windTarget = 0.015;
        fireTarget = 0.14;
        musicTarget = 0.72;
        break;
      case 'GRAND_REVEAL':
        windTarget = 0.01;
        fireTarget = 0.16;
        musicTarget = 0.95;
        break;
      case 'INTERACTIVE_MODE':
        windTarget = 0.01;
        fireTarget = 0.16;
        musicTarget = 0.78;
        break;
    }

    this.windGain.gain.setTargetAtTime(windTarget, now, 0.8);
    this.windFilter.frequency.setTargetAtTime(windFreq, now, 0.9);
    this.fireGain.gain.setTargetAtTime(fireTarget, now, 0.6);
    this.musicGain.gain.setTargetAtTime(musicTarget, now, 0.8);

    // One-shot transition cues
    if (prevState !== state && this.ctx.state === 'running' && !this.isMuted) {
      if (state === 'CHIMNEY_ENTRY') this.playChimneyWhoosh();
      if (state === 'FIREPLACE_LANDING') this.playSoftLandingThump();
      if (state === 'GRAND_REVEAL') this.playSparkleChime(1.0);
    }
  }

  public playSleighBellJingle(intensity = 0.22) {
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    const now = this.ctx.currentTime;
    const partials = [2850, 3420, 4190, 5630];
    partials.forEach((f, idx) => {
      const osc = this.ctx!.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f + (Math.random() - 0.5) * 140, now + idx * 0.015);
      const g = this.ctx!.createGain();
      const start = now + idx * 0.015;
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(intensity * (0.28 / (idx * 0.4 + 1)), start + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, start + 0.28);
      osc.connect(g);
      g.connect(this.reverbNode ?? this.masterGain!);
      osc.start(start);
      osc.stop(start + 0.32);
    });
  }

  public playChimneyWhoosh() {
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    const now = this.ctx.currentTime;
    const buf = this.createNoiseBuffer(1.8, 'pink');
    const src = this.ctx.createBufferSource();
    src.buffer = buf;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 3.2;
    filter.frequency.setValueAtTime(900, now);
    filter.frequency.exponentialRampToValueAtTime(140, now + 1.5);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.32, now + 0.35);
    g.gain.exponentialRampToValueAtTime(0.001, now + 1.7);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    src.start(now);
    src.stop(now + 1.75);
  }

  public playSoftLandingThump() {
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(118, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.25);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.38, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.32);

    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.35);

    this.playSparkleChime(0.45);
  }

  public playSparkleChime(scale = 0.7) {
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    const notes = [72, 76, 79, 84, 88, 91];
    notes.forEach((m, i) => {
      window.setTimeout(() => {
        if (!this.ctx || !this.masterGain) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(this.midiToFreq(m), now);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.11 * scale, now + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.75);
        osc.connect(g);
        g.connect(this.reverbNode ?? this.masterGain);
        osc.start(now);
        osc.stop(now + 0.8);
      }, i * 65);
    });
  }

  public playOrnamentPing(pitchShift = 0) {
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(this.midiToFreq(79 + pitchShift), now);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.14, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.9);
    osc.connect(g);
    g.connect(this.reverbNode ?? this.masterGain);
    osc.start(now);
    osc.stop(now + 0.95);
  }

  public playFireplaceStoke() {
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.createNoiseBuffer(0.9, 'brown');
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(650, now);
    filter.frequency.exponentialRampToValueAtTime(220, now + 0.85);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.26, now + 0.1);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.88);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    src.start(now);
    for (let i = 0; i < 4; i++) {
      window.setTimeout(() => this.playCracklePop(0.12), i * 110);
    }
  }

  public dispose() {
    if (this.bellTimer !== null) window.clearTimeout(this.bellTimer);
    if (this.musicTimer !== null) window.clearTimeout(this.musicTimer);
    if (this.crackleTimer !== null) window.clearTimeout(this.crackleTimer);
    this.ctx?.close().catch(() => undefined);
    this.ctx = null;
    this.isInitialized = false;
  }
}

export const audioManager = new ChristmasAudioManager();
