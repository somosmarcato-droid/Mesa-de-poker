class PokerAudioEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;

  public setEnabled(val: boolean): void {
    this.enabled = val;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  private ensureContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private playNoise(duration: number, frequency: number, gainLevel: number, q = 1.4): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i += 1) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / sampleCount);
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(frequency, ctx.currentTime);
    filter.Q.setValueAtTime(q, ctx.currentTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainLevel, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    src.start();
    src.stop(ctx.currentTime + duration);
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay = 0,
    endFreq?: number
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), start + duration);
    }

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  public dealCard(): void {
    this.playNoise(0.075, 2200, 0.11, 1.8);
    this.playTone(320, 0.045, 'triangle', 0.035, 0, 180);
  }

  public flipCard(): void {
    this.playNoise(0.055, 3100, 0.12, 2.5);
    this.playTone(540, 0.03, 'sine', 0.03, 0, 260);
  }

  public chipBet(intensity = 1, pitchScale = 1): void {
    const count = Math.min(3, Math.max(1, Math.round(intensity)));
    for (let i = 0; i < count; i += 1) {
      const delay = i * 0.042;
      const baseFreq = (1950 + i * 240 + Math.random() * 190) * pitchScale;
      this.playTone(baseFreq, 0.04, 'sine', 0.06, delay, baseFreq * 0.76);
      this.playTone(baseFreq * 1.66, 0.026, 'triangle', 0.032, delay);
    }
  }

  public chipPickup(): void {
    this.playTone(1450, 0.028, 'sine', 0.045, 0, 2050);
    this.playNoise(0.022, 3400, 0.045, 3);
  }

  public chipLand(velocity = 1): void {
    const v = Math.max(0.4, Math.min(1.6, velocity));
    const base = 1850 + Math.random() * 320;
    this.playTone(base * v, 0.038, 'sine', 0.055 * Math.min(1, v), 0, base * 0.7);
    this.playNoise(0.03, 2400, 0.05 * Math.min(1, v), 2.2);
  }

  /** Dry short cardboard brush & soft felt thud timed right when a card touches the table. */
  public cardLand(strength = 1): void {
    const s = Math.max(0.5, Math.min(1.3, strength));
    this.playNoise(0.048, 1750 + Math.random() * 380, 0.085 * s, 1.9);
    this.playTone(175 + Math.random() * 35, 0.034, 'triangle', 0.038 * s, 0, 92);
  }

  /**
   * Dry short clay chip "clack" timed right when a chip lands on felt or strikes another stack:
   * - onStack = false: damped soft wool-felt thud with subtle dry clay knock
   * - onStack = true: crisp ceramic clay-on-clay clack with damped micro-bounce tick
   */
  public chipImpact(onStack: boolean, intensity = 1): void {
    const v = Math.max(0.45, Math.min(1.4, intensity));
    if (!onStack) {
      // Soft damped wool-felt knock + faint dry clay body
      this.playTone(540 + Math.random() * 85, 0.036, 'triangle', 0.052 * v, 0, 240);
      this.playNoise(0.026, 1450 + Math.random() * 280, 0.055 * v, 1.8);
      return;
    }
    // Crisp dry clay-on-clay "clack" (short ceramic transient, zero metallic ring)
    const base = 2150 + Math.random() * 380;
    this.playNoise(0.015, 3400 + Math.random() * 500, 0.095 * v, 2.8);
    this.playTone(base, 0.028, 'sine', 0.068 * v, 0, base * 0.78);
    this.playTone(base * 1.52, 0.016, 'triangle', 0.038 * v, 0, base * 1.25);
    // Tiny secondary damped bounce clack (~54ms later)
    const bounceDelay = 0.05 + Math.random() * 0.018;
    const bounceFreq = base * (1.02 + Math.random() * 0.07);
    this.playNoise(0.011, 3100, 0.036 * v, 3.0);
    this.playTone(bounceFreq, 0.018, 'sine', 0.026 * v, bounceDelay, bounceFreq * 0.84);
  }

  /** Subtle dry brush when sliding chips across matte wool felt. */
  public chipSlide(): void {
    this.playNoise(0.045, 1150 + Math.random() * 220, 0.038, 1.5);
  }

  public checkKnock(): void {
    this.playTone(210, 0.055, 'triangle', 0.11, 0, 120);
    this.playTone(195, 0.055, 'triangle', 0.09, 0.095, 110);
  }

  public foldCard(): void {
    this.playNoise(0.11, 900, 0.09, 1.2);
    this.playTone(240, 0.11, 'sine', 0.035, 0, 130);
  }

  public timerTick(urgent = false): void {
    this.playTone(urgent ? 980 : 720, 0.045, 'sine', urgent ? 0.055 : 0.03);
  }

  public winHand(): void {
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.24, 'triangle', 0.08, idx * 0.075);
    });
  }

  public winMatch(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.34, 'triangle', 0.095, idx * 0.095);
      this.playTone(n * 0.5, 0.32, 'sine', 0.045, idx * 0.095);
    });
  }

  public loseMatch(): void {
    this.playTone(349.23, 0.25, 'sine', 0.065, 0, 311.13);
    this.playTone(277.18, 0.36, 'sine', 0.06, 0.18, 220);
  }

  public levelUp(): void {
    const notes = [587.33, 739.99, 880, 1174.66, 1479.98];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.26, 'sine', 0.075, idx * 0.065);
    });
  }

  public uiClick(): void {
    this.playTone(640, 0.032, 'sine', 0.04, 0, 520);
  }
}

export const pokerAudio = new PokerAudioEngine();
