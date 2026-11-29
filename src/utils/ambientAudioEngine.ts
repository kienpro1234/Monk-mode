/**
 * 100% Offline Procedural Ambient Sound Mixer (Web Audio API Singleton).
 * Keeps playing seamlessly when switching across Monk Mode, Huáyǔ Hub, MindVault, and Utility Tools!
 */

export type AmbientChannelId =
  | 'rain'
  | 'thunder'
  | 'ocean'
  | 'fire'
  | 'wind'
  | 'cafe'
  | 'brown'
  | 'alpha';

export interface AmbientChannelMeta {
  id: AmbientChannelId;
  icon: string;
  label: string;
  desc: string;
  color: string;
}

export const AMBIENT_CHANNELS: AmbientChannelMeta[] = [
  { id: 'rain', icon: '🌧️', label: 'Mưa Rào Nhẹ', desc: 'Tiếng mưa rơi đều ngoài hiên', color: '#64b5f6' },
  { id: 'thunder', icon: '⛈️', label: 'Sấm Rền Xa', desc: 'Tiếng trầm ấm vọng từ xa', color: '#9575cd' },
  { id: 'ocean', icon: '🌊', label: 'Sóng Biển', desc: 'Nhịp sóng dâng lên hạ xuống êm dịu', color: '#4dd0e1' },
  { id: 'fire', icon: '🔥', label: 'Lửa Trại Tí Tách', desc: 'Tiếng củi ấm áp & lách tách nhẹ', color: '#ffb74d' },
  { id: 'wind', icon: '🍃', label: 'Gió Rừng Đêm', desc: 'Gió luồn qua tán lá chậm rãi', color: '#81c784' },
  { id: 'cafe', icon: '☕', label: 'Quán Cà Phê', desc: 'Không gian trầm ấm đỡ trống trải', color: '#bcaaa4' },
  { id: 'brown', icon: '🟤', label: 'Brown Noise', desc: 'Chống ồn giọng nói siêu hiệu quả', color: '#d7ccc8' },
  { id: 'alpha', icon: '🧠', label: 'Sóng Alpha 10Hz', desc: 'Binaural tập trung đọc sách & nhớ từ', color: '#4bf070' },
];

export interface AmbientPreset {
  id: string;
  label: string;
  icon: string;
  volumes: Partial<Record<AmbientChannelId, number>>;
}

export const AMBIENT_PRESETS: AmbientPreset[] = [
  {
    id: 'rain-study',
    icon: '🌧️',
    label: 'Đêm Mưa Tập Trung',
    volumes: { rain: 62, thunder: 22, brown: 25 },
  },
  {
    id: 'cozy-fire',
    icon: '🔥',
    label: 'Lò Sưởi Đọc Sách',
    volumes: { fire: 68, rain: 28, wind: 18 },
  },
  {
    id: 'ocean-calm',
    icon: '🌊',
    label: 'Biển Tĩnh Tâm',
    volumes: { ocean: 72, wind: 24 },
  },
  {
    id: 'deep-block',
    icon: '🟤',
    label: 'Siêu Lọc Ồn (Deep Work)',
    volumes: { brown: 75, cafe: 20 },
  },
  {
    id: 'alpha-vocab',
    icon: '🧠',
    label: 'Sóng Alpha Học Từ Vựng',
    volumes: { alpha: 35, rain: 35, ocean: 25 },
  },
];

export interface AmbientEngineSnapshot {
  isPlaying: boolean;
  masterVolume: number; // 0..100
  volumes: Record<AmbientChannelId, number>; // 0..100
  timerEndsAt: number | null;
}

class AmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private channelGains: Partial<Record<AmbientChannelId, GainNode>> = {};
  private activeNodes: AudioNode[] = [];
  private isPlaying = false;
  private masterVolume = 70;
  private volumes: Record<AmbientChannelId, number> = {
    rain: 55,
    thunder: 0,
    ocean: 0,
    fire: 0,
    wind: 0,
    cafe: 0,
    brown: 25,
    alpha: 0,
  };
  private timerEndsAt: number | null = null;
  private timerCheckId: number | null = null;
  private listeners = new Set<() => void>();

  public subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private emit() {
    this.listeners.forEach((fn) => fn());
  }

  public getSnapshot(): AmbientEngineSnapshot {
    return {
      isPlaying: this.isPlaying,
      masterVolume: this.masterVolume,
      volumes: { ...this.volumes },
      timerEndsAt: this.timerEndsAt,
    };
  }

  private createNoiseBuffer(
    ctx: AudioContext,
    kind: 'white' | 'pink' | 'brown' | 'crackle',
    seconds: number = 4
  ): AudioBuffer {
    const len = ctx.sampleRate * seconds;
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      if (kind === 'white') {
        for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      } else if (kind === 'pink') {
        let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
        for (let i = 0; i < len; i++) {
          const white = Math.random() * 2 - 1;
          b0 = 0.99886 * b0 + white * 0.0555179;
          b1 = 0.99332 * b1 + white * 0.0750759;
          b2 = 0.969 * b2 + white * 0.153852;
          b3 = 0.8665 * b3 + white * 0.3104856;
          b4 = 0.55 * b4 + white * 0.5329522;
          b5 = -0.7616 * b5 - white * 0.016898;
          data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
          b6 = white * 0.115926;
        }
      } else if (kind === 'brown') {
        let last = 0;
        for (let i = 0; i < len; i++) {
          const white = Math.random() * 2 - 1;
          last = (last + 0.02 * white) / 1.02;
          data[i] = last * 3.1;
        }
      } else {
        // Crackle buffer for cozy fireplace
        let last = 0;
        for (let i = 0; i < len; i++) {
          const white = Math.random() * 2 - 1;
          last = (last + 0.025 * white) / 1.025;
          let crack = 0;
          if (Math.random() < 0.00055) {
            crack = (Math.random() * 2 - 1) * 0.85;
          }
          data[i] = last * 2.1 + crack;
        }
      }
    }
    return buf;
  }

  private ensureGraph() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const master = ctx.createGain();
    master.gain.value = (this.masterVolume / 100) * 0.7;
    master.connect(ctx.destination);

    this.ctx = ctx;
    this.masterGain = master;

    const whiteBuf = this.createNoiseBuffer(ctx, 'white', 4);
    const pinkBuf = this.createNoiseBuffer(ctx, 'pink', 5);
    const brownBuf = this.createNoiseBuffer(ctx, 'brown', 5);
    const crackleBuf = this.createNoiseBuffer(ctx, 'crackle', 5);

    const makeLoop = (buf: AudioBuffer) => {
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      src.start();
      this.activeNodes.push(src);
      return src;
    };

    const registerGain = (id: AmbientChannelId, scale: number): GainNode => {
      const g = ctx.createGain();
      g.gain.value = (this.volumes[id] / 100) * scale;
      g.connect(master);
      this.channelGains[id] = g;
      return g;
    };

    // 1. Rain: soft pink noise through dual gentle filter
    {
      const src = makeLoop(pinkBuf);
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 340;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 3600;
      const g = registerGain('rain', 0.48);
      src.connect(hp).connect(lp).connect(g);
    }

    // 2. Distant Thunder: deep brown noise modulated slowly
    {
      const src = makeLoop(brownBuf);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 120;
      const modGain = ctx.createGain();
      modGain.gain.value = 0.55;
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.06;
      const lfoDepth = ctx.createGain();
      lfoDepth.gain.value = 0.42;
      lfo.connect(lfoDepth).connect(modGain.gain);
      lfo.start();
      this.activeNodes.push(lfo);
      const g = registerGain('thunder', 0.85);
      src.connect(lp).connect(modGain).connect(g);
    }

    // 3. Ocean Waves: pink noise swelling with 0.11Hz LFO
    {
      const src = makeLoop(pinkBuf);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 620;
      const waveGain = ctx.createGain();
      waveGain.gain.value = 0.52;
      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.11;
      const lfoAmp = ctx.createGain();
      lfoAmp.gain.value = 0.44;
      lfo.connect(lfoAmp).connect(waveGain.gain);
      lfo.start();
      this.activeNodes.push(lfo);
      const g = registerGain('ocean', 0.65);
      src.connect(lp).connect(waveGain).connect(g);
    }

    // 4. Cozy Fireplace: crackle buffer + warm lowpass
    {
      const src = makeLoop(crackleBuf);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1800;
      const g = registerGain('fire', 0.6);
      src.connect(lp).connect(g);
    }

    // 5. Forest Wind: white noise through slow sweeping bandpass
    {
      const src = makeLoop(whiteBuf);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 420;
      bp.Q.value = 2.4;
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.08;
      const lfoDepth = ctx.createGain();
      lfoDepth.gain.value = 180;
      lfo.connect(lfoDepth).connect(bp.frequency);
      lfo.start();
      this.activeNodes.push(lfo);
      const g = registerGain('wind', 0.34);
      src.connect(bp).connect(g);
    }

    // 6. Cafe Warm Hum: bandpass pink/brown blend
    {
      const src = makeLoop(pinkBuf);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 520;
      bp.Q.value = 0.7;
      const g = registerGain('cafe', 0.42);
      src.connect(bp).connect(g);
    }

    // 7. Brown Noise (Deep Focus noise masker)
    {
      const src = makeLoop(brownBuf);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 420;
      const g = registerGain('brown', 0.55);
      src.connect(lp).connect(g);
    }

    // 8. Alpha Binaural Focus (Left 200Hz, Right 210Hz -> 10Hz Alpha wave)
    {
      const oscL = ctx.createOscillator();
      const oscR = ctx.createOscillator();
      oscL.type = 'sine';
      oscR.type = 'sine';
      oscL.frequency.value = 200;
      oscR.frequency.value = 210;
      const merger = ctx.createChannelMerger(2);
      oscL.connect(merger, 0, 0);
      oscR.connect(merger, 0, 1);
      oscL.start();
      oscR.start();
      this.activeNodes.push(oscL, oscR);
      const g = registerGain('alpha', 0.14);
      merger.connect(g);
    }
  }

  private getChannelScale(id: AmbientChannelId): number {
    const scales: Record<AmbientChannelId, number> = {
      rain: 0.48,
      thunder: 0.85,
      ocean: 0.65,
      fire: 0.6,
      wind: 0.34,
      cafe: 0.42,
      brown: 0.55,
      alpha: 0.14,
    };
    return scales[id];
  }

  public async play() {
    this.ensureGraph();
    if (!this.ctx || !this.masterGain) return;
    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }
    this.isPlaying = true;
    this.masterGain.gain.setTargetAtTime((this.masterVolume / 100) * 0.7, this.ctx.currentTime, 0.08);
    this.emit();
  }

  public async pause() {
    this.isPlaying = false;
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
      window.setTimeout(() => {
        if (!this.isPlaying && this.ctx && this.ctx.state === 'running') {
          void this.ctx.suspend();
        }
      }, 280);
    }
    this.clearTimer();
    this.emit();
  }

  public togglePlay() {
    if (this.isPlaying) void this.pause();
    else void this.play();
  }

  public setMasterVolume(val: number) {
    this.masterVolume = Math.max(0, Math.min(100, val));
    if (this.ctx && this.masterGain && this.isPlaying) {
      this.masterGain.gain.setTargetAtTime((this.masterVolume / 100) * 0.7, this.ctx.currentTime, 0.04);
    }
    this.emit();
  }

  public setChannelVolume(id: AmbientChannelId, val: number) {
    const clamped = Math.max(0, Math.min(100, val));
    this.volumes[id] = clamped;
    const g = this.channelGains[id];
    if (g && this.ctx) {
      g.gain.setTargetAtTime((clamped / 100) * this.getChannelScale(id), this.ctx.currentTime, 0.05);
    }
    if (clamped > 0 && !this.isPlaying) {
      void this.play();
    } else {
      this.emit();
    }
  }

  public applyPreset(preset: AmbientPreset) {
    (Object.keys(this.volumes) as AmbientChannelId[]).forEach((ch) => {
      const next = preset.volumes[ch] ?? 0;
      this.volumes[ch] = next;
      const g = this.channelGains[ch];
      if (g && this.ctx) {
        g.gain.setTargetAtTime((next / 100) * this.getChannelScale(ch), this.ctx.currentTime, 0.08);
      }
    });
    void this.play();
    this.emit();
  }

  public resetAllChannels() {
    (Object.keys(this.volumes) as AmbientChannelId[]).forEach((ch) => {
      this.volumes[ch] = 0;
      const g = this.channelGains[ch];
      if (g && this.ctx) g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
    });
    void this.pause();
  }

  public setAutoStopMinutes(mins: number | null) {
    this.clearTimer();
    if (!mins || mins <= 0) {
      this.emit();
      return;
    }
    this.timerEndsAt = Date.now() + mins * 60 * 1000;
    if (!this.isPlaying) void this.play();
    this.timerCheckId = window.setInterval(() => {
      if (this.timerEndsAt && Date.now() >= this.timerEndsAt) {
        void this.pause();
      } else {
        this.emit();
      }
    }, 1000);
    this.emit();
  }

  private clearTimer() {
    this.timerEndsAt = null;
    if (this.timerCheckId !== null) {
      window.clearInterval(this.timerCheckId);
      this.timerCheckId = null;
    }
  }
}

export const ambientAudioEngine = new AmbientAudioEngine();
