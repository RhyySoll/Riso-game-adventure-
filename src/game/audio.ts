import { WorldId } from './types';

interface TrackData {
  stepMs: number;
  leadType: OscillatorType;
  leadCutoff: number;
  bassType: OscillatorType;
  /** MIDI notes (0 = rest) for 32 eighth-note steps */
  melody: number[];
  /** MIDI root notes for 8 half-bar chords (4 steps each) */
  bass: number[];
  /** 8 chords (MIDI intervals from root) */
  chords: number[][];
  /** Kick pattern (16 steps repeated) */
  kick: number[];
  /** Snare/clap pattern (16 steps repeated) */
  snare: number[];
  /** Hi-hat/shaker pattern (16 steps repeated) */
  hat: number[];
}

function midiToHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

const TRACKS: Record<WorldId, TrackData> = {
  // World 1: Risol Village — Sunny, cheerful, bouncy bakery adventure (C major, ~126 BPM)
  'risol-village': {
    stepMs: 118,
    leadType: 'triangle',
    leadCutoff: 3200,
    bassType: 'triangle',
    melody: [
      72, 0, 76, 0, 79, 76, 72, 0,  74, 0, 79, 0, 77, 76, 74, 0,
      76, 0, 79, 81, 84, 0, 79, 0,  77, 76, 74, 72, 74, 0, 0, 0,
    ],
    bass: [48, 48, 45, 45, 41, 41, 43, 43],
    chords: [
      [0, 4, 7], [0, 4, 7],
      [0, 3, 7], [0, 3, 7],
      [0, 4, 7], [0, 4, 7],
      [0, 4, 7, 10], [0, 4, 7, 10],
    ],
    kick:  [1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0],
    snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1],
    hat:   [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0],
  },

  // World 2: Chocolate Kingdom — Sweet whimsical music-box / cocoa bounce (F major, ~114 BPM)
  'chocolate-kingdom': {
    stepMs: 132,
    leadType: 'sine',
    leadCutoff: 3800,
    bassType: 'sine',
    melody: [
      77, 0, 81, 84, 81, 0, 77, 0,  79, 81, 82, 0, 79, 0, 76, 0,
      74, 0, 77, 81, 79, 77, 74, 0,  72, 0, 76, 79, 77, 0, 0, 0,
    ],
    bass: [41, 41, 38, 38, 46, 46, 48, 48],
    chords: [
      [0, 4, 7, 11], [0, 4, 7, 11],
      [0, 3, 7, 10], [0, 3, 7, 10],
      [0, 4, 7], [0, 4, 7],
      [0, 4, 7, 10], [0, 4, 7, 10],
    ],
    kick:  [1, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 1, 0],
    snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
    hat:   [0, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 1],
  },

  // World 3: Chili Mountain — Energetic fiery spicy fiesta groove (D minor / Phrygian, ~142 BPM)
  'chili-mountain': {
    stepMs: 105,
    leadType: 'sawtooth',
    leadCutoff: 1950,
    bassType: 'sawtooth',
    melody: [
      62, 62, 65, 0, 69, 68, 69, 0,  70, 0, 69, 65, 64, 0, 61, 0,
      62, 65, 69, 74, 72, 0, 70, 69, 68, 0, 69, 65, 62, 0, 0, 0,
    ],
    bass: [38, 38, 36, 36, 34, 34, 33, 33],
    chords: [
      [0, 3, 7], [0, 3, 7],
      [0, 4, 7], [0, 4, 7],
      [0, 4, 7], [0, 4, 7],
      [0, 4, 7], [0, 4, 7],
    ],
    kick:  [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 0],
    snare: [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 1],
    hat:   [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  },

  // World 4: Jajanan City — Groovy modern night-market synth pop (G major / E minor, ~132 BPM)
  'jajanan-city': {
    stepMs: 113,
    leadType: 'triangle',
    leadCutoff: 3600,
    bassType: 'square',
    melody: [
      79, 0, 79, 83, 86, 0, 83, 79,  81, 0, 79, 76, 74, 0, 0, 0,
      76, 0, 79, 81, 83, 0, 86, 84,  83, 81, 79, 74, 79, 0, 0, 0,
    ],
    bass: [43, 43, 40, 40, 36, 36, 38, 38],
    chords: [
      [0, 4, 7, 11], [0, 4, 7, 11],
      [0, 3, 7, 10], [0, 3, 7, 10],
      [0, 4, 7, 11], [0, 4, 7, 11],
      [0, 4, 7, 10], [0, 4, 7, 10],
    ],
    kick:  [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0],
    snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
    hat:   [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 1, 1],
  },
};

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private bgmGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private muted = false;
  private bgmPlaying = false;
  private bgmTimer: number | null = null;
  private stepIdx = 0;
  private currentWorld: WorldId = 'risol-village';
  private bossMode = false;

  private coinCombo = 0;
  private lastCoinTime = 0;

  private ensureGraph() {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.setValueAtTime(-16, this.ctx.currentTime);
      comp.ratio.setValueAtTime(3.5, this.ctx.currentTime);
      comp.connect(this.ctx.destination);

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.muted ? 0 : 0.85, this.ctx.currentTime);
      this.masterGain.connect(comp);

      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.setValueAtTime(0.42, this.ctx.currentTime);
      this.bgmGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.setValueAtTime(0.95, this.ctx.currentTime);
      this.sfxGain.connect(this.masterGain);

      // Short white noise buffer for crisp snare/clap & hi-hat/shaker percussion
      const length = Math.floor(this.ctx.sampleRate * 0.25);
      const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;
    }
  }

  public unlock() {
    this.ensureGraph();
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public isUnlocked(): boolean {
    return !!this.ctx && this.ctx.state === 'running';
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.85, this.ctx.currentTime, 0.03);
    }
    if (muted) {
      this.stopTimer();
    } else if (this.bgmPlaying) {
      this.startTimer();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setBossMode(active: boolean) {
    if (this.bossMode === active) return;
    this.bossMode = active;
    if (this.bgmPlaying && !this.muted) {
      this.stopTimer();
      this.startTimer();
    }
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    volume = 0.14,
    slideTo?: number,
    delay = 0,
    bus: 'sfx' | 'bgm' = 'sfx',
    filterCutoff?: number,
  ) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const dest = bus === 'bgm' ? this.bgmGain : this.sfxGain;
    if (!dest) return;

    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(36, slideTo), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    if (filterCutoff) {
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(filterCutoff, now);
      osc.connect(filt);
      filt.connect(gain);
    } else {
      osc.connect(gain);
    }
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  private playNoise(duration: number, volume: number, hpFreq: number) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running' || !this.noiseBuffer || !this.bgmGain) {
      return;
    }
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filt = this.ctx.createBiquadFilter();
    filt.type = 'highpass';
    filt.frequency.setValueAtTime(hpFreq, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filt);
    filt.connect(gain);
    gain.connect(this.bgmGain);
    src.start(now);
    src.stop(now + duration + 0.01);
  }

  private playKick(strong: boolean) {
    this.playTone(strong ? 150 : 128, 0.13, 'sine', strong ? 0.34 : 0.25, 44, 0, 'bgm');
  }

  private playSnare(strong: boolean) {
    this.playNoise(0.09, strong ? 0.18 : 0.12, 1600);
    this.playTone(210, 0.06, 'triangle', 0.08, 110, 0, 'bgm');
  }

  private playHat(open = false) {
    this.playNoise(open ? 0.09 : 0.038, open ? 0.065 : 0.042, 6200);
  }

  private playStep() {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const track = TRACKS[this.currentWorld];
    const step32 = this.stepIdx % 32;
    const step16 = this.stepIdx % 16;
    const barIdx = Math.floor(step32 / 4);
    const beatInChord = step32 % 4;
    const stepSec = (track.stepMs * (this.bossMode ? 0.87 : 1)) / 1000;

    // 1. Lead melody
    const note = track.melody[step32];
    if (note > 0) {
      const f = midiToHz(this.bossMode ? note + (step32 >= 16 ? 2 : 0) : note);
      this.playTone(
        f,
        stepSec * 1.55,
        track.leadType,
        track.leadType === 'sawtooth' ? 0.12 : 0.22,
        undefined,
        0,
        'bgm',
        track.leadCutoff,
      );
      // Soft sparkling octave shimmer for cheerful richness
      if (this.currentWorld === 'chocolate-kingdom' || this.currentWorld === 'jajanan-city') {
        this.playTone(f * 2, stepSec * 0.9, 'sine', 0.055, undefined, 0, 'bgm');
      }
    }

    // 2. Warm chord stab / pad on chord changes
    const rootMidi = track.bass[barIdx];
    const chordIntervals = track.chords[barIdx];
    if (beatInChord === 0 || (this.bossMode && beatInChord === 2)) {
      const chordVol = this.bossMode ? 0.065 : 0.058;
      for (const iv of chordIntervals) {
        const cf = midiToHz(rootMidi + 12 + iv);
        this.playTone(cf, stepSec * 3.2, 'triangle', chordVol, undefined, 0, 'bgm', 1800);
      }
    }

    // 3. Driving bassline
    if (beatInChord === 0 || beatInChord === 2 || (this.bossMode && beatInChord === 3)) {
      const bassOctave = beatInChord === 2 ? rootMidi + 12 : rootMidi;
      this.playTone(
        midiToHz(bassOctave),
        stepSec * 1.35,
        track.bassType,
        track.bassType === 'triangle' || track.bassType === 'sine' ? 0.26 : 0.11,
        undefined,
        0,
        'bgm',
        620,
      );
    }

    // 4. Percussion groove
    if (track.kick[step16] || (this.bossMode && step16 % 4 === 0)) {
      this.playKick(this.bossMode);
    }
    if (track.snare[step16] || (this.bossMode && step16 % 8 === 4)) {
      this.playSnare(this.bossMode);
    }
    if (track.hat[step16] || this.bossMode) {
      this.playHat(step16 === 14);
    }

    this.stepIdx++;
  }

  private startTimer() {
    this.stopTimer();
    const track = TRACKS[this.currentWorld];
    const interval = Math.max(78, Math.round(track.stepMs * (this.bossMode ? 0.87 : 1)));
    // Trigger immediately on start for zero dead air
    this.playStep();
    this.bgmTimer = window.setInterval(() => this.playStep(), interval);
  }

  private stopTimer() {
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  public startBgm(worldId: WorldId) {
    const changedWorld = this.currentWorld !== worldId;
    this.currentWorld = worldId;
    this.bgmPlaying = true;
    if (changedWorld) {
      this.stepIdx = 0;
    }
    if (this.muted) return;
    if (!changedWorld && this.bgmTimer !== null) return;
    this.ensureGraph();
    this.startTimer();
  }

  public stopBgm() {
    this.bgmPlaying = false;
    this.stopTimer();
  }

  // --- SFX ---
  public playJump() {
    this.playTone(280, 0.16, 'triangle', 0.14, 560);
    this.playTone(420, 0.1, 'sine', 0.06, 680, 0.03);
  }

  public playDoubleJump() {
    this.playTone(410, 0.16, 'sine', 0.14, 880);
    this.playTone(620, 0.14, 'triangle', 0.08, 1020, 0.04);
  }

  public playSpring() {
    this.playTone(220, 0.28, 'sine', 0.16, 780);
    this.playTone(330, 0.2, 'triangle', 0.1, 980, 0.05);
  }

  public playDash() {
    this.playTone(520, 0.14, 'sawtooth', 0.07, 170);
    this.playTone(300, 0.12, 'triangle', 0.09, 120);
  }

  public playCoin() {
    const now = performance.now();
    if (now - this.lastCoinTime < 650) {
      this.coinCombo = Math.min(8, this.coinCombo + 1);
    } else {
      this.coinCombo = 0;
    }
    this.lastCoinTime = now;
    const base = 784 * Math.pow(1.06, this.coinCombo);
    this.playTone(base, 0.09, 'sine', 0.11);
    this.playTone(base * 1.33, 0.14, 'triangle', 0.09, undefined, 0.055);
  }

  public playStar() {
    const notes = [523, 659, 784, 1046];
    notes.forEach((n, i) => this.playTone(n, 0.2, 'triangle', 0.13, undefined, i * 0.07));
  }

  public playChest() {
    const notes = [392, 494, 587, 784, 988];
    notes.forEach((n, i) => this.playTone(n, 0.22, 'sine', 0.12, undefined, i * 0.065));
  }

  public playShieldPickup() {
    this.playTone(440, 0.22, 'sine', 0.12, 880);
    this.playTone(660, 0.25, 'triangle', 0.09, 1100, 0.06);
  }

  public playShieldBreak() {
    this.playTone(620, 0.18, 'sawtooth', 0.11, 180);
    this.playTone(340, 0.22, 'square', 0.06, 90, 0.04);
  }

  public playChocoTransform() {
    const notes = [330, 415, 494, 659, 830];
    notes.forEach((n, i) => this.playTone(n, 0.25, 'triangle', 0.14, undefined, i * 0.055));
  }

  public playChocoShoot() {
    this.playTone(320, 0.13, 'sawtooth', 0.09, 130);
    this.playTone(540, 0.09, 'sine', 0.08, 220);
  }

  public playInhaleTick() {
    this.playTone(340, 0.085, 'sine', 0.045, 590);
    this.playNoise(0.06, 0.032, 2200);
  }

  public playGulp() {
    this.playTone(520, 0.1, 'triangle', 0.14, 190);
    this.playTone(260, 0.16, 'sine', 0.14, 720, 0.09);
    this.playTone(660, 0.18, 'triangle', 0.11, 990, 0.16);
  }

  public playSpicyShoot() {
    this.playTone(460, 0.16, 'sawtooth', 0.09, 150, 0, 'sfx', 2400);
    this.playNoise(0.11, 0.06, 1800);
  }

  public playSparkShoot() {
    this.playTone(1180, 0.08, 'square', 0.075, 420);
    this.playTone(760, 0.11, 'triangle', 0.08, 1520, 0.035);
  }

  public playGiantGrow() {
    const notes = [262, 330, 392, 523, 659, 784, 1046];
    notes.forEach((n, i) => this.playTone(n, 0.11, 'square', 0.085, undefined, i * 0.048));
    this.playTone(1046, 0.28, 'triangle', 0.11, 1175, 0.34);
  }

  public playGiantShrink() {
    const notes = [659, 523, 392, 330, 220];
    notes.forEach((n, i) => this.playTone(n, 0.09, 'sawtooth', 0.075, n * 0.85, i * 0.055));
  }

  public playStomp() {
    this.playTone(190, 0.12, 'square', 0.11, 90);
    this.playTone(420, 0.14, 'triangle', 0.1, 640, 0.04);
  }

  public playEnemyPop() {
    this.playTone(260, 0.12, 'triangle', 0.11, 520);
    this.playTone(520, 0.1, 'sine', 0.08, 760, 0.04);
  }

  public playHurt() {
    this.playTone(220, 0.2, 'sawtooth', 0.13, 95);
    this.playTone(165, 0.22, 'square', 0.07, 70, 0.05);
  }

  public playCheckpoint() {
    this.playTone(523, 0.12, 'triangle', 0.12);
    this.playTone(659, 0.12, 'triangle', 0.12, undefined, 0.1);
    this.playTone(784, 0.24, 'triangle', 0.13, undefined, 0.2);
  }

  public playBossSlam() {
    this.playTone(115, 0.28, 'sawtooth', 0.16, 48);
    this.playTone(80, 0.25, 'sine', 0.18, 38);
  }

  public playBossHit() {
    this.playTone(180, 0.16, 'square', 0.12, 95);
    this.playTone(440, 0.14, 'triangle', 0.09, 260, 0.04);
  }

  public playVictory() {
    const notes = [523, 659, 784, 659, 784, 1046];
    const delays = [0, 0.1, 0.2, 0.34, 0.44, 0.56];
    notes.forEach((n, i) =>
      this.playTone(n, i === notes.length - 1 ? 0.5 : 0.16, 'triangle', 0.14, undefined, delays[i]),
    );
  }

  public playGameOver() {
    const notes = [392, 349, 330, 262];
    notes.forEach((n, i) => this.playTone(n, 0.24, 'triangle', 0.12, undefined, i * 0.14));
  }

  public dispose() {
    this.stopBgm();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.masterGain = null;
    this.bgmGain = null;
    this.sfxGain = null;
  }
}
