/**
 * ZenAudioEngine — Web Audio API procedural synthesizer for Tibetan Bells,
 * Singing Bowls, and Zen Chimes. 100% offline, zero external audio files.
 */
class ZenAudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.volume = 0.85;
    this.bufferCache = new Map();
    this.activeSources = new Set();
  }

  /**
   * Must be called inside a user gesture (click/touchstart) to unlock iOS Safari AudioContext.
   */
  unlock() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;
      this.masterGain.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    // Play a tiny silent buffer to guarantee iOS Safari unlocks Web Audio immediately
    try {
      const silent = this.ctx.createBuffer(1, 1, this.ctx.sampleRate);
      const src = this.ctx.createBufferSource();
      src.buffer = silent;
      src.connect(this.ctx.destination);
      src.start(0);
    } catch (_) {}
  }

  setVolume(val) {
    this.volume = Math.max(0, Math.min(1, Number(val)));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.03);
    }
  }

  stopAll() {
    for (const src of this.activeSources) {
      try {
        src.stop();
      } catch (_) {}
    }
    this.activeSources.clear();
  }

  playInhale(profile) {
    if (profile === 'silent') return;
    this.unlock();
    if (!this.ctx) return;
    const key = `${profile}_inhale`;
    const buf = this._getOrCreateBuffer(key, () => this._buildInhaleBuffer(profile));
    this._playBuffer(buf);
  }

  playExhale(profile) {
    if (profile === 'silent') return;
    this.unlock();
    if (!this.ctx) return;
    const key = `${profile}_exhale`;
    const buf = this._getOrCreateBuffer(key, () => this._buildExhaleBuffer(profile));
    this._playBuffer(buf);
  }

  playHold(profile) {
    if (profile === 'silent') return;
    this.unlock();
    if (!this.ctx) return;
    const key = `${profile}_hold`;
    const buf = this._getOrCreateBuffer(key, () => this._buildHoldBuffer(profile));
    this._playBuffer(buf);
  }

  playComplete(profile) {
    if (profile === 'silent') return;
    this.unlock();
    if (!this.ctx) return;
    const key = `${profile}_complete`;
    const buf = this._getOrCreateBuffer(key, () => this._buildCompletionChord());
    this._playBuffer(buf);
  }

  // MARK: - Internal Playback

  _playBuffer(buffer) {
    if (!this.ctx || !this.masterGain) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.connect(this.masterGain);
    this.activeSources.add(src);
    src.onended = () => this.activeSources.delete(src);
    src.start(0);
  }

  _getOrCreateBuffer(key, builder) {
    if (this.bufferCache.has(key)) {
      return this.bufferCache.get(key);
    }
    const buf = builder();
    this.bufferCache.set(key, buf);
    return buf;
  }

  // MARK: - Tibetan Bell & Singing Bowl Synthesis

  _buildInhaleBuffer(profile) {
    if (profile === 'singing_bowl') {
      return this._synthesizeBell({
        fundamentalHz: 216.0, // Warm 432Hz octave
        duration: 5.4,
        attackTime: 0.055,
        masterGain: 0.65,
        partials: [
          { ratio: 1.000, amp: 1.00, decay: 3.2, detuneHz: 1.6, pan: -0.20 },
          { ratio: 2.710, amp: 0.55, decay: 2.3, detuneHz: 2.4, pan: 0.20 },
          { ratio: 5.150, amp: 0.14, decay: 1.0, detuneHz: 3.1, pan: -0.15 },
          { ratio: 0.500, amp: 0.22, decay: 2.8, detuneHz: 0.8, pan: 0.00 }
        ]
      });
    }
    if (profile === 'zen_chime') {
      return this._synthesizeBell({
        fundamentalHz: 396.0,
        duration: 4.2,
        attackTime: 0.015,
        masterGain: 0.46,
        partials: [
          { ratio: 1.000, amp: 1.00, decay: 2.1, detuneHz: 0.9, pan: -0.18 },
          { ratio: 2.000, amp: 0.35, decay: 1.4, detuneHz: 1.3, pan: 0.18 },
          { ratio: 3.005, amp: 0.22, decay: 0.9, detuneHz: 1.7, pan: -0.10 },
          { ratio: 4.012, amp: 0.08, decay: 0.45, detuneHz: 2.0, pan: 0.10 }
        ]
      });
    }
    // Default: Tibetan Bell (D4 = 293.66 Hz — warm, gently uplifting)
    return this._synthesizeBell({
      fundamentalHz: 293.66,
      duration: 4.8,
      attackTime: 0.028,
      masterGain: 0.58,
      partials: [
        { ratio: 1.000, amp: 1.00, decay: 2.6, detuneHz: 1.4, pan: -0.15 },
        { ratio: 2.002, amp: 0.32, decay: 1.9, detuneHz: 2.1, pan: 0.15 },
        { ratio: 2.756, amp: 0.48, decay: 1.5, detuneHz: 1.8, pan: -0.25 },
        { ratio: 5.404, amp: 0.16, decay: 0.75, detuneHz: 2.9, pan: 0.25 },
        { ratio: 8.933, amp: 0.05, decay: 0.32, detuneHz: 3.5, pan: 0.00 }
      ]
    });
  }

  _buildExhaleBuffer(profile) {
    if (profile === 'singing_bowl') {
      return this._synthesizeBell({
        fundamentalHz: 162.0, // Grounding perfect fourth below 216 Hz
        duration: 5.8,
        attackTime: 0.065,
        masterGain: 0.68,
        partials: [
          { ratio: 1.000, amp: 1.00, decay: 3.5, detuneHz: 1.3, pan: 0.20 },
          { ratio: 2.710, amp: 0.52, decay: 2.4, detuneHz: 2.0, pan: -0.20 },
          { ratio: 5.150, amp: 0.12, decay: 1.0, detuneHz: 2.8, pan: 0.15 },
          { ratio: 2.000, amp: 0.25, decay: 2.6, detuneHz: 0.9, pan: 0.00 }
        ]
      });
    }
    if (profile === 'zen_chime') {
      return this._synthesizeBell({
        fundamentalHz: 297.0,
        duration: 4.5,
        attackTime: 0.022,
        masterGain: 0.48,
        partials: [
          { ratio: 1.000, amp: 1.00, decay: 2.4, detuneHz: 0.8, pan: 0.18 },
          { ratio: 2.000, amp: 0.30, decay: 1.5, detuneHz: 1.2, pan: -0.18 },
          { ratio: 3.004, amp: 0.16, decay: 0.85, detuneHz: 1.5, pan: 0.10 }
        ]
      });
    }
    // Default: Tibetan Bell (A3 = 220.0 Hz — soothing, grounding release)
    return this._synthesizeBell({
      fundamentalHz: 220.0,
      duration: 5.2,
      attackTime: 0.038,
      masterGain: 0.60,
      partials: [
        { ratio: 1.000, amp: 1.00, decay: 3.0, detuneHz: 1.2, pan: 0.15 },
        { ratio: 2.001, amp: 0.28, decay: 2.1, detuneHz: 1.9, pan: -0.15 },
        { ratio: 2.756, amp: 0.42, decay: 1.6, detuneHz: 1.5, pan: 0.22 },
        { ratio: 5.404, amp: 0.12, decay: 0.70, detuneHz: 2.4, pan: -0.22 },
        { ratio: 8.933, amp: 0.03, decay: 0.25, detuneHz: 3.0, pan: 0.00 }
      ]
    });
  }

  _buildHoldBuffer(profile) {
    const baseFreq = profile === 'singing_bowl' ? 432.0 : 587.33;
    return this._synthesizeBell({
      fundamentalHz: baseFreq,
      duration: 2.6,
      attackTime: 0.02,
      masterGain: 0.26,
      partials: [
        { ratio: 1.000, amp: 1.00, decay: 1.1, detuneHz: 1.1, pan: 0.0 },
        { ratio: 2.756, amp: 0.28, decay: 0.6, detuneHz: 1.9, pan: 0.15 }
      ]
    });
  }

  _buildCompletionChord() {
    const sr = this.ctx.sampleRate;
    const duration = 6.2;
    const length = Math.floor(duration * sr);
    const buffer = this.ctx.createBuffer(2, length, sr);
    const left = buffer.getChannelData(0);
    const right = buffer.getChannelData(1);

    const notes = [
      { freq: 220.0, delay: 0.0, gain: 0.44 },
      { freq: 293.66, delay: 0.35, gain: 0.38 },
      { freq: 440.0, delay: 0.72, gain: 0.30 }
    ];

    const partials = [
      { ratio: 1.000, amp: 1.00, decay: 3.1, detuneHz: 1.4, pan: -0.18 },
      { ratio: 2.756, amp: 0.40, decay: 1.7, detuneHz: 2.0, pan: 0.18 },
      { ratio: 5.404, amp: 0.10, decay: 0.7, detuneHz: 2.6, pan: 0.0 }
    ];

    const twoPi = Math.PI * 2;
    for (let i = 0; i < length; i++) {
      const tGlobal = i / sr;
      let sL = 0;
      let sR = 0;

      for (const note of notes) {
        const t = tGlobal - note.delay;
        if (t < 0) continue;
        const att = Math.min(1, t / 0.035);
        const smoothAtt = att * att * (3 - 2 * att);

        for (const p of partials) {
          const f1 = note.freq * p.ratio;
          const f2 = f1 + p.detuneHz;
          const env = smoothAtt * Math.exp(-t / p.decay);
          const val = (Math.sin(twoPi * f1 * t) + 0.62 * Math.sin(twoPi * f2 * t)) * p.amp * env * note.gain * 0.42;
          sL += val * (0.72 - 0.25 * p.pan);
          sR += val * (0.72 + 0.25 * p.pan);
        }
      }

      const fade = tGlobal > duration - 0.15 ? Math.max(0, (duration - tGlobal) / 0.15) : 1;
      left[i] = Math.tanh(sL * fade);
      right[i] = Math.tanh(sR * fade);
    }

    return buffer;
  }

  _synthesizeBell({ fundamentalHz, duration, attackTime, masterGain, partials }) {
    const sr = this.ctx.sampleRate;
    const length = Math.floor(duration * sr);
    const buffer = this.ctx.createBuffer(2, length, sr);
    const left = buffer.getChannelData(0);
    const right = buffer.getChannelData(1);

    const twoPi = Math.PI * 2;
    const totalAmp = partials.reduce((acc, p) => acc + p.amp, 0);
    const norm = masterGain / Math.max(1, totalAmp * 1.45);

    for (let i = 0; i < length; i++) {
      const t = i / sr;
      const attP = Math.min(1, t / attackTime);
      const attEnv = attP * attP * (3 - 2 * attP);
      const fadeOut = t > duration - 0.12 ? Math.max(0, (duration - t) / 0.12) : 1;

      let sL = 0;
      let sR = 0;

      for (const p of partials) {
        const f1 = fundamentalHz * p.ratio;
        const f2 = f1 + p.detuneHz;
        const env = attEnv * Math.exp(-t / p.decay) * p.amp;
        const sig = (Math.sin(twoPi * f1 * t) + 0.65 * Math.sin(twoPi * f2 * t)) * env;

        sL += sig * (0.72 - 0.25 * p.pan);
        sR += sig * (0.72 + 0.25 * p.pan);
      }

      // Subtle felt-mallet warmth at strike
      if (t < 0.08) {
        const thump = Math.sin(twoPi * (fundamentalHz * 0.5) * t) * attEnv * Math.exp(-t / 0.018) * 0.14 * masterGain;
        sL += thump;
        sR += thump;
      }

      left[i] = Math.tanh(sL * norm * fadeOut);
      right[i] = Math.tanh(sR * norm * fadeOut);
    }

    return buffer;
  }
}

window.zenAudio = new ZenAudioEngine();
