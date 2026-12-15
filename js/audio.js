export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.noiseBuffer = null;
    this.ambientStarted = false;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
      this.noiseBuffer = this._createNoiseBuffer(1.2);
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume();
    }
    if (!this.ambientStarted) {
      this._startAmbientDrone();
      this.ambientStarted = true;
    }
  }

  _createNoiseBuffer(seconds) {
    const length = Math.floor(this.ctx.sampleRate * seconds);
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  _startAmbientDrone() {
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(42, now);

    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(95, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.035, now);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
  }

  playShot(weaponType = "rifle") {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    // Noise burst (gunpowder crack)
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(weaponType === "shotgun" ? 650 : 1250, now);
    filter.Q.setValueAtTime(weaponType === "shotgun" ? 0.65 : 0.9, now);

    const noiseGain = this.ctx.createGain();
    const dur = weaponType === "shotgun" ? 0.28 : 0.13;
    noiseGain.gain.setValueAtTime(weaponType === "shotgun" ? 0.52 : 0.34, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(this.ctx.destination);
    noise.start(now);
    noise.stop(now + dur);

    // Low punch thump
    const osc = this.ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(weaponType === "shotgun" ? 135 : 180, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + (weaponType === "shotgun" ? 0.22 : 0.09));

    const oscGain = this.ctx.createGain();
    oscGain.gain.setValueAtTime(weaponType === "shotgun" ? 0.55 : 0.32, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + (weaponType === "shotgun" ? 0.24 : 0.1));

    osc.connect(oscGain);
    oscGain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + (weaponType === "shotgun" ? 0.25 : 0.11));
  }

  playEmptyClick() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = "square";
    osc.frequency.setValueAtTime(920, now);
    osc.frequency.exponentialRampToValueAtTime(300, now + 0.03);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.04);
  }

  playReload(stage = "start") {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(stage === "start" ? 320 : 520, now);
    osc.frequency.exponentialRampToValueAtTime(stage === "start" ? 190 : 760, now + 0.07);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  playHit(isHeadshot = false) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = isHeadshot ? "triangle" : "sine";
    osc.frequency.setValueAtTime(isHeadshot ? 1550 : 880, now);
    osc.frequency.exponentialRampToValueAtTime(isHeadshot ? 620 : 420, now + (isHeadshot ? 0.09 : 0.045));

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(isHeadshot ? 0.24 : 0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (isHeadshot ? 0.1 : 0.05));

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + (isHeadshot ? 0.11 : 0.055));
  }

  playZombieGroan() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = "sawtooth";
    const base = 78 + Math.random() * 35;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.linearRampToValueAtTime(base * 0.72, now + 0.42);

    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(340, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.12, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.47);
  }

  playPlayerHurt() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.22);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  playPickup() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const freqs = [523.25, 783.99];
    freqs.forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(f, now + idx * 0.07);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.15, now + idx * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.07 + 0.16);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + idx * 0.07);
      osc.stop(now + idx * 0.07 + 0.17);
    });
  }

  playWaveHorn() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.linearRampToValueAtTime(92, now + 0.9);

    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(380, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.15);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.95);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 1.0);
  }

  playExplosion() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(520, now);
    filter.frequency.exponentialRampToValueAtTime(90, now + 0.55);

    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.55, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(this.ctx.destination);
    noise.start(now);
    noise.stop(now + 0.6);

    const osc = this.ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(120, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + 0.45);

    const oGain = this.ctx.createGain();
    oGain.gain.setValueAtTime(0.5, now);
    oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);

    osc.connect(oGain);
    oGain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.5);
  }

  playDismember(isHead = false) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    // Wet splat noise burst
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(isHead ? 1100 : 820, now);
    filter.frequency.exponentialRampToValueAtTime(240, now + 0.22);
    filter.Q.setValueAtTime(1.2, now);

    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(isHead ? 0.45 : 0.32, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + (isHead ? 0.28 : 0.2));

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(this.ctx.destination);
    noise.start(now);
    noise.stop(now + 0.3);

    // Bone snap / pop
    const osc = this.ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(isHead ? 420 : 300, now);
    osc.frequency.exponentialRampToValueAtTime(65, now + 0.14);

    const oGain = this.ctx.createGain();
    oGain.gain.setValueAtTime(isHead ? 0.38 : 0.26, now);
    oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

    osc.connect(oGain);
    oGain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  playKnifeSlash(hitFlesh = false) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    // Sharp steel air whoosh
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(2400, now);
    filter.frequency.exponentialRampToValueAtTime(680, now + 0.14);
    filter.Q.setValueAtTime(1.8, now);

    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.26, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(this.ctx.destination);
    noise.start(now);
    noise.stop(now + 0.16);

    if (hitFlesh) {
      // Wet blade slice crunch
      const osc = this.ctx.createOscillator();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(480, now + 0.02);
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.13);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.24, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + 0.02);
      osc.stop(now + 0.15);
    }
  }

  playKick(hitTarget = false) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    // Leg swing whoosh
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(hitTarget ? 900 : 520, now);
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(hitTarget ? 0.34 : 0.18, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(this.ctx.destination);
    noise.start(now);
    noise.stop(now + 0.17);

    if (hitTarget) {
      // Heavy chest impact boom
      const osc = this.ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(155, now + 0.03);
      osc.frequency.exponentialRampToValueAtTime(38, now + 0.22);
      const oGain = this.ctx.createGain();
      oGain.gain.setValueAtTime(0.55, now + 0.03);
      oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(oGain);
      oGain.connect(this.ctx.destination);
      osc.start(now + 0.03);
      osc.stop(now + 0.25);
    }
  }
}
