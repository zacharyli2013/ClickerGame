export interface AudioSettings {
  muted: boolean;
  sfx: number;
  music: number;
}

export type SfxName =
  | 'purchase'
  | 'milestone'
  | 'unlock'
  | 'stamp'
  | 'goldenAppear'
  | 'goldenCollect'
  | 'buffEnd'
  | 'ipo'
  | 'streakDown'
  | 'ui'
  | 'away';

const MUSIC_BPM = 72;
const BEAT_SECONDS = 60 / MUSIC_BPM;
const BAR_SECONDS = BEAT_SECONDS * 4;
const EIGHTH_SECONDS = BEAT_SECONDS / 2;
const MUSIC_BARS = 16;

const PENTATONIC = [0, 2, 4, 7, 9];

// Warm, gentle voicings in F major. Original progression, authored for this game.
const CHORDS: number[][] = [
  [53, 57, 60, 64], // Fmaj7
  [48, 55, 59, 64], // Cmaj7
  [50, 57, 60, 64], // Dm9 (no root-fifth)
  [46, 53, 57, 62], // Bbmaj7
  [45, 52, 55, 60], // Am7
  [48, 55, 60, 62], // Csus2
];
const PROGRESSION = [0, 0, 1, 1, 2, 2, 3, 3, 0, 0, 4, 4, 3, 3, 5, 5];

function midiToHz(midi: number): number {
  return 440 * 2 ** ((midi - 69) / 12);
}

function clampVolume(value: number): number {
  return Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0));
}

/**
 * A tiny fully synthesized sound kit. No audio files, no network requests.
 * The AudioContext is only created after the first user gesture.
 */
class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private settings: AudioSettings = { muted: false, sfx: 0.7, music: 0.2 };
  private unlocked = false;
  private pageHidden = false;
  private noiseBuffer: AudioBuffer | null = null;
  private lastClickAt = -1;
  private lastCritAt = -1;
  private musicTimer: number | null = null;
  private nextBarTime = 0;
  private musicBar = 0;
  private musicSources = new Set<OscillatorNode>();

  configure(settings: AudioSettings): void {
    this.settings = {
      muted: Boolean(settings.muted),
      sfx: clampVolume(settings.sfx),
      music: clampVolume(settings.music),
    };
    this.applyVolumes();
  }

  setPageHidden(hidden: boolean): void {
    if (this.pageHidden === hidden) return;
    this.pageHidden = hidden;
    if (hidden) {
      this.stopMusic();
      this.applyVolumes();
    } else {
      this.applyVolumes();
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => undefined);
      }
      if (this.unlocked) this.startMusic();
    }
  }

  async unlock(): Promise<void> {
    if (this.unlocked) return;
    try {
      const Ctor =
        window.AudioContext ??
        (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      const ctx = new Ctor();
      this.ctx = ctx;
      this.buildGraph(ctx);
      this.unlocked = true;
      this.applyVolumes();
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
      if (!this.pageHidden) this.startMusic();
    } catch {
      // Audio is a progressive enhancement. Silence is always a valid game.
      this.unlocked = false;
    }
  }

  click(streakLevel: number, crit: boolean): void {
    if (!this.ready()) return;
    const ctx = this.ctx as AudioContext;
    if (ctx.state === 'suspended') void ctx.resume().catch(() => undefined);
    const now = ctx.currentTime;
    if (now - this.lastClickAt < 0.075) return;
    this.lastClickAt = now;

    // Paper thump + coin pluck whose pitch climbs a fixed pentatonic scale.
    this.noiseBurst(now + 0.004, 0.055, 0.16, 'lowpass', 680, 0.7);
    const safeLevel = Math.max(0, Math.min(20, Math.floor(streakLevel)));
    const midi = Math.min(
      108,
      72 + PENTATONIC[safeLevel % PENTATONIC.length] + 12 * Math.floor(safeLevel / PENTATONIC.length),
    );
    this.pluck(midiToHz(midi), now + 0.008, 0.16, 0.32, this.sfxGain);
    this.pluck(midiToHz(midi + 12), now + 0.012, 0.055, 0.22, this.sfxGain, 0.55);

    if (crit && now - this.lastCritAt > 0.09) {
      this.lastCritAt = now;
      this.critArpeggio(now + 0.035);
    }
  }

  play(name: SfxName): void {
    if (!this.ready()) return;
    const ctx = this.ctx as AudioContext;
    if (ctx.state === 'suspended') void ctx.resume().catch(() => undefined);
    const now = ctx.currentTime;
    switch (name) {
      case 'purchase':
        this.thunk(now + 0.005);
        this.pluck(1318.51, now + 0.045, 0.15, 0.35, this.sfxGain);
        this.pluck(1975.53, now + 0.115, 0.17, 0.4, this.sfxGain);
        break;
      case 'milestone':
        this.bell(now + 0.01, 1046.5, 0.75, 0.24);
        this.bell(now + 0.09, 1318.51, 0.8, 0.22);
        this.bell(now + 0.17, 1567.98, 1.0, 0.22);
        this.noiseBurst(now + 0.18, 0.2, 0.035, 'highpass', 5200, 0.7);
        break;
      case 'unlock':
        this.thunk(now + 0.005, 0.75);
        this.pluck(783.99, now + 0.06, 0.17, 0.3, this.sfxGain);
        this.pluck(1174.66, now + 0.15, 0.24, 0.34, this.sfxGain);
        break;
      case 'stamp':
        this.thunk(now + 0.004, 0.9);
        this.noiseBurst(now + 0.01, 0.06, 0.075, 'bandpass', 1400, 0.7);
        this.pluck(659.25, now + 0.055, 0.12, 0.25, this.sfxGain);
        break;
      case 'goldenAppear':
        [0, 0.075, 0.15, 0.24].forEach((offset, index) => {
          this.pluck(midiToHz(86 + PENTATONIC[(index + 2) % 5]), now + offset + 0.01, 0.085, 0.24, this.sfxGain);
        });
        this.noiseBurst(now + 0.02, 0.34, 0.035, 'highpass', 6200, 0.6);
        break;
      case 'goldenCollect':
        this.registrationBell(now + 0.01);
        [72, 76, 79, 84].forEach((midi, index) => {
          this.pluck(midiToHz(midi), now + 0.07 + index * 0.075, 0.17, 0.34, this.sfxGain);
        });
        break;
      case 'buffEnd':
        this.pluck(659.25, now + 0.01, 0.17, 0.25, this.sfxGain);
        this.pluck(523.25, now + 0.13, 0.3, 0.28, this.sfxGain);
        break;
      case 'ipo':
        this.registrationBell(now + 0.02);
        [72, 76, 79, 84, 88, 91].forEach((midi, index) => {
          this.bell(now + 0.12 + index * 0.11, midiToHz(midi), 1.15, 0.2);
        });
        this.noiseBurst(now + 0.12, 0.6, 0.055, 'highpass', 5000, 0.6);
        break;
      case 'streakDown':
        this.pluck(329.63, now + 0.005, 0.13, 0.16, this.sfxGain);
        this.pluck(261.63, now + 0.075, 0.2, 0.16, this.sfxGain);
        break;
      case 'ui':
        this.pluck(880, now + 0.005, 0.038, 0.13, this.sfxGain);
        break;
      case 'away':
        this.registrationBell(now + 0.01);
        this.pluck(1046.5, now + 0.16, 0.22, 0.22, this.sfxGain);
        break;
    }
  }

  private ready(): boolean {
    return (
      this.unlocked &&
      this.ctx !== null &&
      this.sfxGain !== null &&
      !this.pageHidden
    );
  }

  private buildGraph(ctx: AudioContext): void {
    const master = ctx.createGain();
    const sfx = ctx.createGain();
    const music = ctx.createGain();
    const compressor = ctx.createDynamicsCompressor();
    const limiter = ctx.createDynamicsCompressor();

    compressor.threshold.value = -20;
    compressor.knee.value = 18;
    compressor.ratio.value = 5;
    compressor.attack.value = 0.003;
    compressor.release.value = 0.22;
    limiter.threshold.value = -2;
    limiter.knee.value = 0;
    limiter.ratio.value = 20;
    limiter.attack.value = 0.001;
    limiter.release.value = 0.08;

    sfx.connect(compressor);
    music.connect(compressor);
    compressor.connect(limiter);
    limiter.connect(master);
    master.connect(ctx.destination);

    this.master = master;
    this.sfxGain = sfx;
    this.musicGain = music;
  }

  private applyVolumes(): void {
    if (!this.ctx) return;
    const time = this.ctx.currentTime;
    this.master?.gain.setTargetAtTime(this.settings.muted ? 0 : 0.92, time, 0.025);
    this.sfxGain?.gain.setTargetAtTime(this.settings.sfx, time, 0.03);
    this.musicGain?.gain.setTargetAtTime(this.pageHidden ? 0 : this.settings.music, time, 0.08);
  }

  private noiseBufferFor(): AudioBuffer | null {
    if (!this.ctx) return null;
    if (this.noiseBuffer) return this.noiseBuffer;
    const length = Math.max(1, Math.floor(this.ctx.sampleRate * 0.6));
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const channel = buffer.getChannelData(0);
    // Deterministic pseudo-noise so the synthesized kit sounds identical each run.
    let seed = 0x9e3779b9;
    for (let index = 0; index < length; index += 1) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      channel[index] = (seed / 0xffffffff) * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  private noiseBurst(
    time: number,
    duration: number,
    volume: number,
    filterType: BiquadFilterType,
    frequency: number,
    q: number,
  ): void {
    if (!this.ctx || !this.sfxGain) return;
    const buffer = this.noiseBufferFor();
    if (!buffer) return;
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(frequency, time);
    filter.Q.setValueAtTime(q, time);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume), time + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    source.start(time);
    source.stop(time + duration + 0.02);
  }

  private thunk(time: number, strength = 1): void {
    this.tone({
      freq: 120,
      endFreq: 68,
      time,
      duration: 0.12,
      type: 'sine',
      gain: 0.24 * strength,
      destination: this.sfxGain,
    });
  }

  private pluck(
    frequency: number,
    time: number,
    volume: number,
    duration: number,
    destination: AudioNode | null,
    brightness = 1,
  ): void {
    if (!this.ctx || !destination) return;
    const ctx = this.ctx;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume), time + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(12000, frequency * 5.5 * brightness), time);
    filter.Q.setValueAtTime(0.6, time);

    const fundamental = ctx.createOscillator();
    fundamental.type = 'triangle';
    fundamental.frequency.setValueAtTime(frequency, time);
    const overtone = ctx.createOscillator();
    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(frequency * 2, time);
    const overtoneGain = ctx.createGain();
    overtoneGain.gain.setValueAtTime(0.22, time);

    fundamental.connect(gain);
    overtone.connect(overtoneGain);
    overtoneGain.connect(gain);
    gain.connect(filter);
    filter.connect(destination);

    fundamental.start(time);
    overtone.start(time);
    fundamental.stop(time + duration + 0.05);
    overtone.stop(time + duration + 0.05);
  }

  private bell(time: number, frequency: number, duration: number, volume: number): void {
    if (!this.ctx || !this.sfxGain) return;
    this.tone({
      freq: frequency,
      time,
      duration,
      type: 'sine',
      gain: volume,
      attack: 0.006,
      destination: this.sfxGain,
    });
    this.tone({
      freq: frequency * 2.01,
      time,
      duration: duration * 0.65,
      type: 'sine',
      gain: volume * 0.28,
      attack: 0.004,
      destination: this.sfxGain,
    });
    this.tone({
      freq: frequency * 3.02,
      time,
      duration: duration * 0.35,
      type: 'sine',
      gain: volume * 0.1,
      attack: 0.004,
      destination: this.sfxGain,
    });
  }

  private registrationBell(time: number): void {
    this.bell(time, 1046.5, 0.7, 0.25);
    this.bell(time + 0.12, 1567.98, 0.95, 0.2);
  }

  private critArpeggio(time: number): void {
    [1318.51, 1661.22, 1975.53].forEach((frequency, index) => {
      this.pluck(frequency, time + index * 0.065, 0.22, 0.34, this.sfxGain, 1.25);
    });
    this.noiseBurst(time, 0.22, 0.035, 'highpass', 6400, 0.55);
  }

  private tone(options: {
    freq: number;
    endFreq?: number;
    time: number;
    duration: number;
    type: OscillatorType;
    gain: number;
    attack?: number;
    destination: AudioNode | null;
  }): void {
    if (!this.ctx || !options.destination) return;
    const ctx = this.ctx;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    const attack = options.attack ?? 0.006;
    oscillator.type = options.type;
    oscillator.frequency.setValueAtTime(Math.max(20, options.freq), options.time);
    if (options.endFreq) {
      oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, options.endFreq), options.time + options.duration);
    }
    gain.gain.setValueAtTime(0.0001, options.time);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, options.gain), options.time + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, options.time + options.duration);
    oscillator.connect(gain);
    gain.connect(options.destination);
    oscillator.start(options.time);
    oscillator.stop(options.time + options.duration + 0.06);
  }

  private startMusic(): void {
    if (!this.ctx || this.musicTimer !== null || this.pageHidden) return;
    this.musicBar = 0;
    this.nextBarTime = this.ctx.currentTime + 0.18;
    this.musicTimer = window.setInterval(() => this.scheduleMusic(), 180);
    this.scheduleMusic();
  }

  private stopMusic(): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    for (const source of this.musicSources) {
      try {
        source.stop();
      } catch {
        // Already stopped.
      }
    }
    this.musicSources.clear();
  }

  private musicSource(oscillator: OscillatorNode): void {
    this.musicSources.add(oscillator);
    oscillator.onended = () => {
      this.musicSources.delete(oscillator);
    };
  }

  private scheduleMusic(): void {
    if (!this.ctx || this.pageHidden) return;
    const horizon = this.ctx.currentTime + 0.55;
    let guard = 0;
    while (this.nextBarTime < horizon && guard < 4) {
      this.scheduleMusicBar(this.nextBarTime, this.musicBar % MUSIC_BARS);
      this.nextBarTime += BAR_SECONDS;
      this.musicBar += 1;
      guard += 1;
    }
  }

  private scheduleMusicBar(start: number, bar: number): void {
    if (!this.ctx || !this.musicGain) return;
    const chord = CHORDS[PROGRESSION[bar % PROGRESSION.length]] ?? CHORDS[0];
    if (!chord) return;

    // Soft pad: two slightly detuned oscillators per chord tone through one lowpass.
    const padFilter = this.ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.setValueAtTime(980, start);
    padFilter.Q.setValueAtTime(0.4, start);
    const padGain = this.ctx.createGain();
    padGain.gain.setValueAtTime(0.0001, start);
    padGain.gain.exponentialRampToValueAtTime(0.06, start + 0.85);
    padGain.gain.setValueAtTime(0.06, start + BAR_SECONDS - 0.35);
    padGain.gain.exponentialRampToValueAtTime(0.0001, start + BAR_SECONDS + 0.85);
    padFilter.connect(padGain);
    padGain.connect(this.musicGain);

    for (const midi of chord) {
      for (const detune of [-4, 4]) {
        const oscillator = this.ctx.createOscillator();
        oscillator.type = detune < 0 ? 'sine' : 'triangle';
        oscillator.frequency.setValueAtTime(midiToHz(midi), start);
        oscillator.detune.setValueAtTime(detune, start);
        const voiceGain = this.ctx.createGain();
        voiceGain.gain.setValueAtTime(0.26, start);
        oscillator.connect(voiceGain);
        voiceGain.connect(padFilter);
        oscillator.start(start);
        oscillator.stop(start + BAR_SECONDS + 0.9);
        this.musicSource(oscillator);
      }
    }

    // Gentle plucked keys: an eighth-note pattern that wanders through chord tones.
    const patterns = [
      [0, 2, 1, 3, 2, 1, 3, -1],
      [0, 1, 2, 3, 2, 3, 1, -1],
      [3, 2, 1, 2, 0, 1, 2, -1],
      [0, 2, 1, 2, 3, 1, 2, -1],
    ];
    const pattern = patterns[bar % patterns.length] ?? patterns[0] ?? [];
    for (let step = 0; step < pattern.length; step += 1) {
      const toneIndex = pattern[step] ?? -1;
      if (toneIndex < 0) continue;
      const base = chord[toneIndex % chord.length] ?? chord[0] ?? 60;
      const octave = step % 4 === 3 ? 24 : 12;
      const time = start + step * EIGHTH_SECONDS + (bar % 2 === 1 && step === 3 ? 0.018 : 0);
      const oscillator = this.ctx.createOscillator();
      oscillator.type = 'triangle';
      oscillator.frequency.setValueAtTime(midiToHz(base + octave), time);
      const gain = this.ctx.createGain();
      const noteGain = step % 2 === 0 ? 0.095 : 0.07;
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.exponentialRampToValueAtTime(noteGain, time + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + 1.35);
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2100, time);
      filter.Q.setValueAtTime(0.5, time);
      oscillator.connect(gain);
      gain.connect(filter);
      filter.connect(this.musicGain);
      oscillator.start(time);
      oscillator.stop(time + 1.42);
      this.musicSource(oscillator);
    }
  }
}

export const audio = new AudioEngine();
