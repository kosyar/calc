import type { SpecialEffect } from '../cringe/engine';
import type { ThemeId } from '../cringe/themes';

const DIGIT_WORDS: Record<string, string> = {
  '0': 'ноль',
  '1': 'один',
  '2': 'два',
  '3': 'три',
  '4': 'четыре',
  '5': 'пять',
  '6': 'шесть',
  '7': 'семь',
  '8': 'восемь',
  '9': 'девять',
  '+': 'плюс',
  '-': 'минус',
  '*': 'умножить',
  '/': 'разделить',
  '=': 'равно',
  '.': 'точка',
  '^': 'в степени',
  '!': 'факториал',
  '%': 'процент'
};

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private muted = false;
  private voiceEnabled = true;
  private volume = 0.85; // 0.0 .. 1.5
  private bgmTimer: number | null = null;
  private bgmStep = 0;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      const compressor = this.ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-10, this.ctx.currentTime);
      compressor.ratio.setValueAtTime(6, this.ctx.currentTime);

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.volume, this.ctx.currentTime);
      this.masterGain.connect(compressor);
      compressor.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public unlock(): void {
    this.ensureContext();
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) {
      this.stopBgm();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    }
  }

  public isVoiceEnabled(): boolean {
    return this.voiceEnabled;
  }

  public setVoiceEnabled(enabled: boolean): void {
    this.voiceEnabled = enabled;
    if (!enabled && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }

  public getVolume(): number {
    return this.volume;
  }

  public setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1.5, vol));
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setValueAtTime(this.volume, this.ctx.currentTime);
    }
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType = 'square',
    gainLevel = 0.25,
    delay = 0,
    slideTo?: number
  ): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(40, freq), now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + duration);
    }

    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(gainLevel, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private noiseBurst(duration: number, filterFreq = 1200, gainLevel = 0.25, delay = 0): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;

    const now = ctx.currentTime + delay;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gainLevel, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    src.start(now);
  }

  public playKey(char: string, theme: ThemeId, speakKey = false): void {
    if (this.muted) return;

    switch (theme) {
      case '1c':
        // Loud mechanical typewriter + cash register click
        this.noiseBurst(0.045, 2200, 0.35);
        this.tone(180 + (char.charCodeAt(0) % 12) * 35, 0.055, 'square', 0.22);
        break;
      case 'keygen':
        // Sharp 8-bit chiptune blip
        this.tone(520 + (char.charCodeAt(0) % 14) * 55, 0.07, 'square', 0.2, 0, 880);
        break;
      case 'casino':
        // Bright coin/reel tick
        this.tone(1100 + (char.charCodeAt(0) % 8) * 140, 0.06, 'triangle', 0.28);
        break;
      case 'kawaii':
        // Squeaky anime chirp
        this.tone(900 + (char.charCodeAt(0) % 10) * 90, 0.09, 'sine', 0.3, 0, 1450);
        break;
    }

    if (speakKey && char in DIGIT_WORDS) {
      this.speak(DIGIT_WORDS[char], theme, true);
    }
  }

  public playBackspace(theme: ThemeId): void {
    if (this.muted) return;
    if (theme === '1c') {
      this.noiseBurst(0.12, 700, 0.3);
      this.tone(320, 0.14, 'sawtooth', 0.2, 0, 110);
    } else {
      // Comedic downward flush sweep
      this.tone(600, 0.2, 'sawtooth', 0.22, 0, 95);
      this.noiseBurst(0.18, 900, 0.18, 0.03);
    }
  }

  public playClear(): void {
    if (this.muted) return;
    // Toilet-flush / dramatic wipe
    this.noiseBurst(0.45, 650, 0.32);
    this.tone(540, 0.42, 'sawtooth', 0.24, 0, 75);
  }

  public playComputeStart(theme: ThemeId): void {
    if (this.muted) return;
    if (theme === '1c') {
      // Dot-matrix printer buzz
      for (let i = 0; i < 5; i++) {
        this.noiseBurst(0.05, 3000, 0.28, i * 0.07);
        this.tone(240 + (i % 2) * 120, 0.05, 'sawtooth', 0.18, i * 0.07);
      }
    } else if (theme === 'casino') {
      // Slot reels spinning
      for (let i = 0; i < 8; i++) {
        this.tone(420 + i * 70, 0.045, 'triangle', 0.24, i * 0.055);
      }
    } else if (theme === 'keygen') {
      // Dial-up / crack burst
      this.tone(1200, 0.16, 'square', 0.2, 0, 2400);
      this.tone(2100, 0.18, 'sawtooth', 0.18, 0.16, 950);
    } else {
      this.tone(660, 0.12, 'sine', 0.25, 0, 1200);
      this.tone(880, 0.12, 'sine', 0.25, 0.13, 1500);
    }
  }

  public playResult(theme: ThemeId, effect: SpecialEffect, isShame: boolean): void {
    if (this.muted) return;
    if (effect === 'alarm') {
      this.playAlarm();
      return;
    }
    if (isShame) {
      this.playSadTrombone();
      return;
    }

    if (theme === '1c') {
      // Cash register KA-CHING!
      this.noiseBurst(0.06, 4000, 0.35, 0);
      this.tone(1568, 0.12, 'triangle', 0.3, 0.05);
      this.tone(2093, 0.28, 'sine', 0.32, 0.12);
    } else if (theme === 'casino' || effect === 'slots' || effect === 'confetti') {
      const notes = [523, 659, 784, 1046, 1318, 1568];
      notes.forEach((f, idx) => this.tone(f, 0.12, 'square', 0.22, idx * 0.065));
    } else if (theme === 'keygen' || effect === 'crack') {
      const notes = [440, 554, 659, 880, 1108];
      notes.forEach((f, idx) => this.tone(f, 0.09, 'square', 0.22, idx * 0.055));
    } else {
      this.tone(784, 0.1, 'sine', 0.28, 0);
      this.tone(1046, 0.18, 'sine', 0.3, 0.1);
    }
  }

  public playSadTrombone(): void {
    if (this.muted) return;
    const notes = [
      { f: 311, d: 0.22, t: 0 },
      { f: 293, d: 0.22, t: 0.24 },
      { f: 277, d: 0.22, t: 0.48 },
      { f: 261, d: 0.55, t: 0.72, slide: 215 }
    ];
    for (const n of notes) {
      this.tone(n.f, n.d, 'sawtooth', 0.26, n.t, n.slide);
    }
  }

  public playAlarm(): void {
    if (this.muted) return;
    for (let i = 0; i < 3; i++) {
      const t = i * 0.42;
      this.tone(880, 0.2, 'sawtooth', 0.38, t, 440);
      this.tone(440, 0.2, 'square', 0.35, t + 0.2, 920);
    }
  }

  public startKeygenBgm(): void {
    if (this.muted || this.bgmTimer !== null || typeof window === 'undefined') return;
    const bass = [110, 110, 130.8, 146.8, 164.8, 146.8, 130.8, 98];
    const lead = [440, 523, 659, 523, 587, 659, 784, 659];
    this.bgmTimer = window.setInterval(() => {
      if (this.muted) return;
      const idx = this.bgmStep % bass.length;
      this.tone(bass[idx], 0.14, 'sawtooth', 0.08, 0);
      if (this.bgmStep % 2 === 0) {
        this.tone(lead[idx], 0.11, 'square', 0.07, 0.02);
      }
      this.bgmStep++;
    }, 170);
  }

  public stopBgm(): void {
    if (this.bgmTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  public speak(text: string, theme: ThemeId, interrupt = true): void {
    if (this.muted || !this.voiceEnabled) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      const synth = window.speechSynthesis;
      if (interrupt) {
        synth.cancel();
      }
      const utter = new SpeechSynthesisUtterance(text);
      const voices = synth.getVoices();
      const ruVoice = voices.find((v) => v.lang.toLowerCase().startsWith('ru'));
      if (ruVoice) utter.voice = ruVoice;
      utter.lang = 'ru-RU';
      utter.volume = Math.min(1, this.volume);

      const pitchMap: Record<ThemeId, number> = {
        '1c': 0.78,
        keygen: 0.65,
        casino: 1.15,
        kawaii: 1.55
      };
      const rateMap: Record<ThemeId, number> = {
        '1c': 1.05,
        keygen: 1.18,
        casino: 1.25,
        kawaii: 1.15
      };
      utter.pitch = pitchMap[theme];
      utter.rate = rateMap[theme];
      synth.speak(utter);
    } catch {
      // Ignore TTS errors on headless/restricted environments
    }
  }
}
