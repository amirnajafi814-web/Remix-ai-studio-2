import type { SfxId } from "../types/editor";

export function createNoiseBuffer(ctx: BaseAudioContext): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = sampleRate * 2;
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

/**
 * Schedules a procedural SFX onto any live AudioContext or OfflineAudioContext
 * so real-time preview and offline MP4 export produce identical sound effects.
 */
export function scheduleSfxOnContext(
  ctx: BaseAudioContext,
  destination: AudioNode,
  noiseBuffer: AudioBuffer,
  id: SfxId,
  startTime: number,
  volume = 0.8,
  durationScale = 1
) {
  const out = destination;
  const now = Math.max(0, startTime);
  const gainScale = Math.max(0.05, Math.min(1.2, volume));
  const ds = Math.max(0.45, Math.min(2.2, durationScale || 1));

  switch (id) {
    case "whoosh": {
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.Q.value = 1.8;
      filter.frequency.setValueAtTime(180, now);
      filter.frequency.exponentialRampToValueAtTime(2400, now + 0.19 * ds);
      filter.frequency.exponentialRampToValueAtTime(320, now + 0.44 * ds);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.55 * gainScale, now + 0.16 * ds);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.46 * ds);
      src.connect(filter).connect(g).connect(out);
      src.start(now);
      src.stop(now + 0.48 * ds);
      break;
    }

    case "boom": {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(135, now);
      osc.frequency.exponentialRampToValueAtTime(34, now + 0.65 * ds);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.95 * gainScale, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.88 * ds);
      osc.connect(g).connect(out);
      osc.start(now);
      osc.stop(now + 0.9 * ds);

      const sub = ctx.createOscillator();
      sub.type = "triangle";
      sub.frequency.setValueAtTime(82, now);
      sub.frequency.exponentialRampToValueAtTime(28, now + 0.25 * ds);
      const sg = ctx.createGain();
      sg.gain.setValueAtTime(0.5 * gainScale, now);
      sg.gain.exponentialRampToValueAtTime(0.001, now + 0.28 * ds);
      sub.connect(sg).connect(out);
      sub.start(now);
      sub.stop(now + 0.3 * ds);
      break;
    }

    case "bass_drop": {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(190, now);
      osc.frequency.exponentialRampToValueAtTime(29, now + 1.15 * ds);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(1.0 * gainScale, now + 0.025);
      g.gain.exponentialRampToValueAtTime(0.001, now + 1.32 * ds);
      osc.connect(g).connect(out);
      osc.start(now);
      osc.stop(now + 1.35 * ds);

      // Harmonic punch layer
      const punch = ctx.createOscillator();
      punch.type = "sawtooth";
      punch.frequency.setValueAtTime(110, now);
      punch.frequency.exponentialRampToValueAtTime(36, now + 0.45 * ds);
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(620, now);
      lp.frequency.exponentialRampToValueAtTime(95, now + 0.45 * ds);
      const pg = ctx.createGain();
      pg.gain.setValueAtTime(0.32 * gainScale, now);
      pg.gain.exponentialRampToValueAtTime(0.001, now + 0.48 * ds);
      punch.connect(lp).connect(pg).connect(out);
      punch.start(now);
      punch.stop(now + 0.5 * ds);
      break;
    }

    case "cinematic_impact": {
      // Sub hit
      const sub = ctx.createOscillator();
      sub.type = "sine";
      sub.frequency.setValueAtTime(115, now);
      sub.frequency.exponentialRampToValueAtTime(30, now + 1.3 * ds);
      const sg = ctx.createGain();
      sg.gain.setValueAtTime(0.95 * gainScale, now);
      sg.gain.exponentialRampToValueAtTime(0.001, now + 1.6 * ds);
      sub.connect(sg).connect(out);
      sub.start(now);
      sub.stop(now + 1.64 * ds);

      // Low-pass filtered trailer noise tail
      const n = ctx.createBufferSource();
      n.buffer = noiseBuffer;
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(2200, now);
      lp.frequency.exponentialRampToValueAtTime(180, now + 1.45 * ds);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.55 * gainScale, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 1.55 * ds);
      n.connect(lp).connect(ng).connect(out);
      n.start(now);
      n.stop(now + 1.6 * ds);

      // Metallic fifth ring
      [146.83, 220].forEach((freq) => {
        const o = ctx.createOscillator();
        o.type = "triangle";
        o.frequency.setValueAtTime(freq, now);
        o.frequency.exponentialRampToValueAtTime(freq * 0.94, now + 1.1 * ds);
        const og = ctx.createGain();
        og.gain.setValueAtTime(0.16 * gainScale, now);
        og.gain.exponentialRampToValueAtTime(0.001, now + 1.15 * ds);
        o.connect(og).connect(out);
        o.start(now);
        o.stop(now + 1.2 * ds);
      });
      break;
    }

    case "dramatic_hit": {
      const freqs = [98, 146.83, 196];
      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        osc.type = idx === 0 ? "sawtooth" : "triangle";
        osc.frequency.setValueAtTime(f * 1.03, now);
        osc.frequency.exponentialRampToValueAtTime(f * 0.96, now + 0.95 * ds);
        const lp = ctx.createBiquadFilter();
        lp.type = "lowpass";
        lp.frequency.setValueAtTime(1600, now);
        lp.frequency.exponentialRampToValueAtTime(260, now + 0.95 * ds);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime((idx === 0 ? 0.36 : 0.24) * gainScale, now + 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, now + 1.05 * ds);
        osc.connect(lp).connect(g).connect(out);
        osc.start(now);
        osc.stop(now + 1.08 * ds);
      });
      const n = ctx.createBufferSource();
      n.buffer = noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(750, now);
      bp.Q.value = 0.8;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.45 * gainScale, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.35 * ds);
      n.connect(bp).connect(ng).connect(out);
      n.start(now);
      n.stop(now + 0.38 * ds);
      break;
    }

    case "riser": {
      const dur = 1.75 * ds;
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.Q.value = 2.4;
      bp.frequency.setValueAtTime(220, now);
      bp.frequency.exponentialRampToValueAtTime(3600, now + dur);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.001, now);
      ng.gain.exponentialRampToValueAtTime(0.42 * gainScale, now + dur * 0.94);
      ng.gain.exponentialRampToValueAtTime(0.001, now + dur + 0.04);
      src.connect(bp).connect(ng).connect(out);
      src.start(now);
      src.stop(now + dur + 0.06);

      const osc = ctx.createOscillator();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(85, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + dur);
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(300, now);
      lp.frequency.exponentialRampToValueAtTime(2800, now + dur);
      const og = ctx.createGain();
      og.gain.setValueAtTime(0.001, now);
      og.gain.exponentialRampToValueAtTime(0.24 * gainScale, now + dur * 0.93);
      og.gain.exponentialRampToValueAtTime(0.001, now + dur + 0.04);
      osc.connect(lp).connect(og).connect(out);
      osc.start(now);
      osc.stop(now + dur + 0.06);
      break;
    }

    case "pop": {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(1180, now + 0.065 * ds);
      osc.frequency.exponentialRampToValueAtTime(620, now + 0.18 * ds);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.55 * gainScale, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.24 * ds);
      osc.connect(g).connect(out);
      osc.start(now);
      osc.stop(now + 0.26 * ds);
      break;
    }

    case "badumtss": {
      const tom = (t: number, f1: number, f2: number) => {
        const osc = ctx.createOscillator();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(f1, t);
        osc.frequency.exponentialRampToValueAtTime(f2, t + 0.16 * ds);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.65 * gainScale, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.18 * ds);
        osc.connect(g).connect(out);
        osc.start(t);
        osc.stop(t + 0.2 * ds);
      };
      tom(now, 190, 95);
      tom(now + 0.18 * ds, 155, 72);

      const cym = ctx.createBufferSource();
      cym.buffer = noiseBuffer;
      const hp = ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = 5200;
      const cg = ctx.createGain();
      cg.gain.setValueAtTime(0.001, now + 0.36 * ds);
      cg.gain.linearRampToValueAtTime(0.42 * gainScale, now + 0.38 * ds);
      cg.gain.exponentialRampToValueAtTime(0.001, now + 1.1 * ds);
      cym.connect(hp).connect(cg).connect(out);
      cym.start(now + 0.36 * ds);
      cym.stop(now + 1.12 * ds);
      break;
    }

    case "funny_boing": {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      osc.frequency.setValueAtTime(190, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.22 * ds);
      osc.frequency.exponentialRampToValueAtTime(240, now + 0.62 * ds);
      lfo.frequency.value = 18;
      lfoGain.gain.setValueAtTime(65, now);
      lfoGain.gain.exponentialRampToValueAtTime(8, now + 0.62 * ds);
      lfo.connect(lfoGain).connect(osc.frequency);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.55 * gainScale, now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.64 * ds);
      osc.connect(g).connect(out);
      osc.start(now);
      lfo.start(now);
      osc.stop(now + 0.66 * ds);
      lfo.stop(now + 0.66 * ds);
      break;
    }

    case "record_scratch": {
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.Q.value = 3.2;
      bp.frequency.setValueAtTime(2600, now);
      bp.frequency.exponentialRampToValueAtTime(420, now + 0.14 * ds);
      bp.frequency.exponentialRampToValueAtTime(1900, now + 0.28 * ds);
      bp.frequency.exponentialRampToValueAtTime(220, now + 0.52 * ds);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.65 * gainScale, now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.54 * ds);
      src.connect(bp).connect(g).connect(out);
      src.start(now);
      src.stop(now + 0.56 * ds);
      break;
    }

    case "sad_trombone": {
      const notes = [
        { f: 293.66, t: 0, d: 0.32, slide: 280 },
        { f: 277.18, t: 0.34, d: 0.32, slide: 264 },
        { f: 261.63, t: 0.68, d: 0.32, slide: 248 },
        { f: 246.94, t: 1.02, d: 0.62, slide: 196 },
      ];
      notes.forEach((n) => {
        const start = now + n.t * ds;
        const dur = n.d * ds;
        const osc = ctx.createOscillator();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(n.f, start);
        osc.frequency.exponentialRampToValueAtTime(n.slide, start + dur);
        const lp = ctx.createBiquadFilter();
        lp.type = "lowpass";
        lp.frequency.value = 980;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.001, start);
        g.gain.linearRampToValueAtTime(0.24 * gainScale, start + 0.03);
        g.gain.exponentialRampToValueAtTime(0.001, start + dur);
        osc.connect(lp).connect(g).connect(out);
        osc.start(start);
        osc.stop(start + dur + 0.02);
      });
      break;
    }

    case "levelup": {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, i) => {
        const t = now + i * 0.085 * ds;
        const osc = ctx.createOscillator();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, t);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.32 * gainScale, t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.28 * ds);
        osc.connect(g).connect(out);
        osc.start(t);
        osc.stop(t + 0.3 * ds);
      });
      break;
    }

    case "glitch_sfx": {
      for (let i = 0; i < 6; i++) {
        const t = now + i * 0.055 * ds;
        const osc = ctx.createOscillator();
        osc.type = "square";
        const pseudo = ((Math.sin(i * 19.7 + 1.3) * 43758.5453) % 1 + 1) % 1;
        osc.frequency.setValueAtTime(220 + pseudo * 1400, t);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.22 * gainScale, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.045 * ds);
        osc.connect(g).connect(out);
        osc.start(t);
        osc.stop(t + 0.05 * ds);
      }
      break;
    }

    case "suspense": {
      const osc = ctx.createOscillator();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(62, now);
      osc.frequency.exponentialRampToValueAtTime(210, now + 1.25 * ds);
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(240, now);
      lp.frequency.exponentialRampToValueAtTime(1600, now + 1.25 * ds);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.28 * gainScale, now + 1.15 * ds);
      g.gain.exponentialRampToValueAtTime(0.001, now + 1.38 * ds);
      osc.connect(lp).connect(g).connect(out);
      osc.start(now);
      osc.stop(now + 1.4 * ds);
      break;
    }

    case "shutter": {
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 3400;
      bp.Q.value = 2.2;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.65 * gainScale, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      g.gain.setValueAtTime(0.42 * gainScale, now + 0.08);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      src.connect(bp).connect(g).connect(out);
      src.start(now);
      src.stop(now + 0.2);
      break;
    }

    case "beep": {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(1000, now);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.32 * gainScale, now + 0.01);
      g.gain.setValueAtTime(0.32 * gainScale, now + 0.38 * ds);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.44 * ds);
      osc.connect(g).connect(out);
      osc.start(now);
      osc.stop(now + 0.46 * ds);
      break;
    }

    case "applause": {
      for (let i = 0; i < 18; i++) {
        const pseudo = ((Math.sin(i * 12.9898 + 4.1414) * 43758.5453) % 1 + 1) % 1;
        const t = now + pseudo * 1.1 * ds;
        const src = ctx.createBufferSource();
        src.buffer = noiseBuffer;
        const bp = ctx.createBiquadFilter();
        bp.type = "bandpass";
        bp.frequency.value = 950 + pseudo * 1800;
        bp.Q.value = 1.4;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.18 * gainScale, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.075);
        src.connect(bp).connect(g).connect(out);
        src.start(t);
        src.stop(t + 0.08);
      }
      break;
    }

    case "crowd_cheer": {
      const dur = 1.9 * ds;
      // Stadium ambient roar bed
      [420, 780, 1280].forEach((freq, idx) => {
        const src = ctx.createBufferSource();
        src.buffer = noiseBuffer;
        const bp = ctx.createBiquadFilter();
        bp.type = "bandpass";
        bp.Q.value = idx === 0 ? 0.7 : 1.1;
        bp.frequency.setValueAtTime(freq * 0.85, now);
        bp.frequency.linearRampToValueAtTime(freq * 1.15, now + dur * 0.45);
        bp.frequency.linearRampToValueAtTime(freq * 0.9, now + dur);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime((idx === 0 ? 0.28 : 0.16) * gainScale, now + 0.25 * ds);
        g.gain.setValueAtTime((idx === 0 ? 0.25 : 0.14) * gainScale, now + dur * 0.6);
        g.gain.exponentialRampToValueAtTime(0.001, now + dur);
        src.connect(bp).connect(g).connect(out);
        src.start(now);
        src.stop(now + dur + 0.04);
      });
      // Layered claps
      for (let i = 0; i < 14; i++) {
        const pseudo = ((Math.sin(i * 7.13 + 2.71) * 43758.5453) % 1 + 1) % 1;
        const t = now + pseudo * dur * 0.85;
        const clap = ctx.createBufferSource();
        clap.buffer = noiseBuffer;
        const bp = ctx.createBiquadFilter();
        bp.type = "bandpass";
        bp.frequency.value = 1100 + pseudo * 1400;
        bp.Q.value = 1.6;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.14 * gainScale, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
        clap.connect(bp).connect(g).connect(out);
        clap.start(t);
        clap.stop(t + 0.08);
      }
      break;
    }

    case "typewriter": {
      for (let i = 0; i < 4; i++) {
        const t = now + i * 0.065 * ds;
        const osc = ctx.createOscillator();
        osc.type = "square";
        osc.frequency.setValueAtTime(920 - i * 40, t);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.2 * gainScale, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.025);
        osc.connect(g).connect(out);
        osc.start(t);
        osc.stop(t + 0.03);
      }
      break;
    }

    case "rewind": {
      const osc = ctx.createOscillator();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(980, now);
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.25 * ds);
      osc.frequency.exponentialRampToValueAtTime(1150, now + 0.5 * ds);
      const lp = ctx.createBiquadFilter();
      lp.type = "bandpass";
      lp.frequency.value = 1200;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.25 * gainScale, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.54 * ds);
      osc.connect(lp).connect(g).connect(out);
      osc.start(now);
      osc.stop(now + 0.56 * ds);
      break;
    }

    case "custom":
      // Custom SFX is played from its uploaded audio asset in StudioSfxEngine / audioMixer.
      break;
  }
}

class StudioSfxEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private streamDest: MediaStreamAudioDestinationNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private customAudioCache = new Map<string, AudioBuffer>();

  public ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.85;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public getExportStream(): MediaStream {
    const ctx = this.ensureContext();
    if (!this.streamDest) {
      this.streamDest = ctx.createMediaStreamDestination();
      this.masterGain?.connect(this.streamDest);
    }
    return this.streamDest.stream;
  }

  public setMasterVolume(volume: number) {
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(
        Math.max(0, Math.min(1.2, volume)),
        this.ctx.currentTime
      );
    }
  }

  public connectVideoElement(videoEl: HTMLVideoElement): MediaElementAudioSourceNode | null {
    try {
      const ctx = this.ensureContext();
      const source = ctx.createMediaElementSource(videoEl);
      if (this.masterGain) {
        source.connect(this.masterGain);
      } else {
        source.connect(ctx.destination);
      }
      return source;
    } catch {
      return null;
    }
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer) return this.noiseBuffer;
    this.noiseBuffer = createNoiseBuffer(ctx);
    return this.noiseBuffer;
  }

  public play(id: SfxId, volume = 0.8, durationScale = 1, customUrl?: string) {
    if (id === "custom" && customUrl) {
      void this.playCustomUrl(customUrl, volume);
      return;
    }
    const ctx = this.ensureContext();
    const out = this.masterGain || ctx.destination;
    scheduleSfxOnContext(
      ctx,
      out,
      this.getNoiseBuffer(ctx),
      id,
      ctx.currentTime,
      volume,
      durationScale
    );
  }

  public async playCustomUrl(url: string, volume = 0.8): Promise<void> {
    if (!url) return;
    try {
      const ctx = this.ensureContext();
      let buffer = this.customAudioCache.get(url);
      if (!buffer) {
        const res = await fetch(url);
        const arr = await res.arrayBuffer();
        buffer = await ctx.decodeAudioData(arr.slice(0));
        this.customAudioCache.set(url, buffer);
      }
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const g = ctx.createGain();
      g.gain.value = Math.max(0.05, Math.min(1.4, volume));
      src.connect(g).connect(this.masterGain || ctx.destination);
      src.start();
    } catch {
      // Fallback HTMLAudio if decodeAudioData fails on a particular format
      try {
        const audio = new Audio(url);
        audio.volume = Math.max(0.05, Math.min(1, volume));
        void audio.play();
      } catch {
        // non-fatal
      }
    }
  }

  public clearCustomCache(url?: string) {
    if (url) {
      this.customAudioCache.delete(url);
    } else {
      this.customAudioCache.clear();
    }
  }
}

export const sfxEngine = new StudioSfxEngine();
