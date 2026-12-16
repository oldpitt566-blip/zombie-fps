export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.masterComp = null;
    this.reverbNode = null;
    this.reverbGain = null;
    this.satCurve = null;
    this.hardClipCurve = null;
    this.noiseBuffer = null;
    this.pinkNoiseBuffer = null;
    this.rifleTransientBuffer = null;
    this.shotgunTransientBuffer = null;
    this.ambientStarted = false;

    // Dynamic suspense soundtrack state
    this.bgmBus = null;
    this.bgmMuted = false;
    this.bgmTension = 0.2;
    this.bgmStep = 0;
    this.bgmTimer = null;
    this.bgmPadGain = null;
    this.bgmStringFilter = null;
    this.lastHurtTime = 0;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();

      // Master Dynamics Compressor (prevents clipping & gives punchy AAA loudness)
      this.masterComp = this.ctx.createDynamicsCompressor();
      this.masterComp.threshold.setValueAtTime(-12, this.ctx.currentTime);
      this.masterComp.knee.setValueAtTime(14, this.ctx.currentTime);
      this.masterComp.ratio.setValueAtTime(6, this.ctx.currentTime);
      this.masterComp.attack.setValueAtTime(0.002, this.ctx.currentTime);
      this.masterComp.release.setValueAtTime(0.14, this.ctx.currentTime);
      this.masterComp.connect(this.ctx.destination);

      // Procedural Outdoor Concrete Yard Convolution Reverb (slapback wall reflections + dark tail)
      this.reverbNode = this.ctx.createConvolver();
      this.reverbNode.buffer = this._createOutdoorReverbIR(1.25);
      this.reverbGain = this.ctx.createGain();
      this.reverbGain.gain.setValueAtTime(0.42, this.ctx.currentTime);
      this.reverbNode.connect(this.reverbGain);
      this.reverbGain.connect(this.masterComp);

      this.satCurve = this._createSaturationCurve(28);
      this.hardClipCurve = this._createHardClipCurve(4.2);
      this.noiseBuffer = this._createNoiseBuffer(2.0);
      this.pinkNoiseBuffer = this._createPinkNoiseBuffer(2.0);
      this.rifleTransientBuffer = this._createGunshotShockwave(false);
      this.shotgunTransientBuffer = this._createGunshotShockwave(true);

      // Dedicated BGM bus (smooth fade / mute support)
      this.bgmBus = this.ctx.createGain();
      this.bgmBus.gain.setValueAtTime(0.68, this.ctx.currentTime);
      this.bgmBus.connect(this.masterComp);
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume();
    }
    if (!this.ambientStarted) {
      this._startAmbientDrone();
      this._startSuspenseMusic();
      this.ambientStarted = true;
    }
  }

  toggleBgm() {
    this.bgmMuted = !this.bgmMuted;
    if (this.ctx && this.bgmBus) {
      const now = this.ctx.currentTime;
      this.bgmBus.gain.cancelScheduledValues(now);
      this.bgmBus.gain.setTargetAtTime(this.bgmMuted ? 0.0 : 0.68, now, 0.12);
    }
    return !this.bgmMuted;
  }

  /**
   * Smoothly adjust suspense BGM intensity (0 = calm fog, 1 = surrounded / low HP)
   */
  setMusicTension(level) {
    this.bgmTension = Math.max(0, Math.min(1, level));
    if (!this.ctx || !this.bgmPadGain || !this.bgmStringFilter) return;
    const now = this.ctx.currentTime;
    this.bgmPadGain.gain.setTargetAtTime(0.045 + this.bgmTension * 0.075, now, 0.45);
    this.bgmStringFilter.frequency.setTargetAtTime(340 + this.bgmTension * 680, now, 0.5);
  }

  /**
   * Procedural Suspense Horror Soundtrack (D Phrygian / Minor echoing piano + eerie strings + tension heartbeat)
   */
  _startSuspenseMusic() {
    const now = this.ctx.currentTime;

    // 1. Eerie dissonant bowed horror string pad (D3 + Eb3 + A2 minor-second tension)
    const stringFilter = this.ctx.createBiquadFilter();
    stringFilter.type = "lowpass";
    stringFilter.frequency.setValueAtTime(420, now);
    stringFilter.Q.setValueAtTime(1.8, now);
    this.bgmStringFilter = stringFilter;

    const padGain = this.ctx.createGain();
    padGain.gain.setValueAtTime(0.055, now);
    this.bgmPadGain = padGain;

    stringFilter.connect(padGain);
    padGain.connect(this.bgmBus);

    // Connect BGM bus to reverb once so muting BGM [M] silences both dry & wet tails cleanly
    const bgmRevSend = this.ctx.createGain();
    bgmRevSend.gain.setValueAtTime(0.55, now);
    this.bgmBus.connect(bgmRevSend);
    bgmRevSend.connect(this.reverbNode);

    const padFreqs = [73.42, 146.83, 155.56, 207.65]; // D2, D3, Eb3, Ab3 (classic horror tritone + minor 2nd)
    padFreqs.forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      osc.type = idx === 0 ? "triangle" : "sawtooth";
      osc.frequency.setValueAtTime(f, now);

      // Slow creepy detune drift so the strings breathe alive
      const lfo = this.ctx.createOscillator();
      lfo.type = "sine";
      lfo.frequency.setValueAtTime(0.09 + idx * 0.037, now);
      const lfoG = this.ctx.createGain();
      lfoG.gain.setValueAtTime(idx === 0 ? 0.4 : 1.3, now);
      lfo.connect(lfoG);
      lfoG.connect(osc.frequency);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(idx === 0 ? 0.5 : 0.16, now);
      osc.connect(g);
      g.connect(stringFilter);
      osc.start(now);
      lfo.start(now);
    });

    // 2. Haunting echoing suspense piano motif & tension heartbeat scheduler
    // D Phrygian / harmonic minor notes: D4, Eb4, F4, A3, Bb3, C#4, D5, Ab4
    const motif = [293.66, 311.13, 293.66, 220.0, 233.08, 277.18, 293.66, 0, 349.23, 311.13, 277.18, 220.0, 0, 415.3, 311.13, 293.66];
    const bassNotes = [73.42, 73.42, 77.78, 69.3]; // D2, D2, Eb2, C#2

    const tick = () => {
      if (!this.ctx) return;
      const t = this.ctx.currentTime + 0.03;

      if (!this.bgmMuted && this.ctx.state === "running") {
        const step = this.bgmStep;

        // Deep eerie bass swell every 4 beats
        if (step % 4 === 0) {
          const bf = bassNotes[(step / 4) % bassNotes.length];
          this._playDarkBassHit(t, bf);
        }

        // Sparse echoing haunting piano / music-box note
        const noteFreq = motif[step % motif.length];
        if (noteFreq > 0 && (step % 2 === 0 || this.bgmTension > 0.45)) {
          this._playSuspensePianoNote(t, noteFreq, 0.13 + this.bgmTension * 0.05);
        }

        // Occasional distant metallic horror scrape/clang in reverb
        if (step % 8 === 6 && Math.random() < 0.65) {
          this._playDistantMetalClang(t + 0.15);
        }

        this.bgmStep += 1;
      }

      // Tempo subtly tightens when tense (1250ms calm -> 880ms intense)
      const nextMs = Math.round(1250 - this.bgmTension * 370);
      this.bgmTimer = setTimeout(tick, nextMs);
    };

    this.bgmTimer = setTimeout(tick, 450);
  }

  _playDarkBassHit(startTime, freq) {
    const osc = this.ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, startTime);

    const lp = this.ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(160, startTime);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, startTime);
    g.gain.linearRampToValueAtTime(0.18, startTime + 0.12);
    g.gain.exponentialRampToValueAtTime(0.001, startTime + 2.2);

    osc.connect(lp);
    lp.connect(g);
    g.connect(this.bgmBus);
    osc.start(startTime);
    osc.stop(startTime + 2.25);
  }

  _playSuspensePianoNote(startTime, freq, vol) {
    // Detuned double-sine/triangle gives cold haunting horror piano / bell timbre
    const freqs = [freq, freq * 2.003];
    freqs.forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      osc.type = idx === 0 ? "triangle" : "sine";
      osc.frequency.setValueAtTime(f, startTime);

      const g = this.ctx.createGain();
      const peak = idx === 0 ? vol : vol * 0.28;
      g.gain.setValueAtTime(0.001, startTime);
      g.gain.linearRampToValueAtTime(peak, startTime + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, startTime + (idx === 0 ? 1.85 : 0.95));

      const pan = this._createPanner((Math.random() - 0.5) * 0.65);
      osc.connect(g);
      g.connect(pan);
      pan.connect(this.bgmBus);

      osc.start(startTime);
      osc.stop(startTime + 1.9);
    });
  }

  _playDistantMetalClang(startTime) {
    const base = 240 + Math.random() * 140;
    const ratios = [1, 1.47, 2.31];
    ratios.forEach((r, idx) => {
      const osc = this.ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(base * r, startTime);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, startTime);
      g.gain.linearRampToValueAtTime(0.045 / (idx + 1), startTime + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, startTime + 1.6);

      osc.connect(g);
      g.connect(this.bgmBus);

      osc.start(startTime);
      osc.stop(startTime + 1.65);
    });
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

  _createSaturationCurve(amount = 25) {
    const samples = 512;
    const curve = new Float32Array(samples);
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / samples - 1;
      curve[i] = ((3 + amount) * x * 20 * (Math.PI / 180)) / (Math.PI + amount * Math.abs(x));
    }
    return curve;
  }

  _createHardClipCurve(drive = 4.0) {
    const samples = 512;
    const curve = new Float32Array(samples);
    for (let i = 0; i < samples; i++) {
      const x = ((i * 2) / samples - 1) * drive;
      curve[i] = Math.tanh(x);
    }
    return curve;
  }

  /**
   * Pink-tilted broadband noise buffer for natural explosive gunpowder thunder (no fake synth kick!)
   */
  _createPinkNoiseBuffer(seconds) {
    const len = Math.floor(this.ctx.sampleRate * seconds);
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const out = buffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      out[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.18));
      b6 = white * 0.115926;
    }
    return buffer;
  }

  /**
   * Synthesize an authentic physical ballistic N-wave + muzzle blast transient buffer!
   * Real firearm recordings begin with an instantaneous shockwave pressure spike (N-wave)
   * followed by asymmetric clipped supersonic turbulence — ZERO musical oscillator tones.
   */
  _createGunshotShockwave(isShotgun = false) {
    const sr = this.ctx.sampleRate;
    const dur = isShotgun ? 0.19 : 0.095;
    const len = Math.floor(sr * dur);
    const buf = this.ctx.createBuffer(1, len, sr);
    const data = buf.getChannelData(0);

    const nWaveSamples = Math.floor(sr * (isShotgun ? 0.0042 : 0.0018));
    let lp = 0;
    let lp2 = 0;

    for (let i = 0; i < len; i++) {
      const t = i / sr;
      // 1. Physical N-Wave shock front (instant +1 jump -> steep linear drop -> negative phase)
      let nWave = 0;
      if (i < nWaveSamples) {
        nWave = 1.0 - (2.0 * i) / nWaveSamples;
      } else if (i < nWaveSamples * 2.2) {
        const k = (i - nWaveSamples) / (nWaveSamples * 1.2);
        nWave = -0.85 * (1 - k);
      }

      // 2. Rapidly decaying multi-band explosive turbulence (white + smoothed low-mid pressure)
      const white = Math.random() * 2 - 1;
      const alpha1 = isShotgun ? 0.12 : 0.24;
      const alpha2 = isShotgun ? 0.032 : 0.065;
      lp += alpha1 * (white - lp);
      lp2 += alpha2 * (white - lp2);

      const envCrack = Math.exp(-t / (isShotgun ? 0.016 : 0.0075));
      const envBody = Math.exp(-t / (isShotgun ? 0.048 : 0.022));
      const envLow = Math.exp(-t / (isShotgun ? 0.072 : 0.032));

      const raw =
        nWave * (isShotgun ? 1.15 : 1.05) +
        white * envCrack * (isShotgun ? 0.95 : 1.05) +
        lp * envBody * (isShotgun ? 2.1 : 1.6) +
        lp2 * envLow * (isShotgun ? 3.2 : 1.9);

      // Soft analog tape/mic overload clipping (characteristic of real gunshot recordings!)
      data[i] = Math.tanh(raw * (isShotgun ? 1.75 : 1.55));
    }
    return buf;
  }

  /**
   * Generate stereo impulse response simulating an abandoned concrete industrial yard at night
   */
  _createOutdoorReverbIR(seconds) {
    const sr = this.ctx.sampleRate;
    const len = Math.floor(sr * seconds);
    const ir = this.ctx.createBuffer(2, len, sr);

    for (let ch = 0; ch < 2; ch++) {
      const data = ir.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        const t = i / sr;
        const decay = Math.pow(1 - i / len, 2.8);
        // Subtle early wall slapbacks at 38ms and 82ms
        let early = 0;
        if (Math.abs(t - (0.036 + ch * 0.005)) < 0.004) early += 0.45;
        if (Math.abs(t - (0.084 - ch * 0.007)) < 0.005) early += 0.28;
        data[i] = ((Math.random() * 2 - 1) * 0.65 * decay + (Math.random() * 2 - 1) * early) * 0.55;
      }
    }
    return ir;
  }

  _createPanner(pan = 0) {
    if (typeof this.ctx.createStereoPanner === "function") {
      const panner = this.ctx.createStereoPanner();
      panner.pan.setValueAtTime(Math.max(-1, Math.min(1, pan)), this.ctx.currentTime);
      return panner;
    }
    // Fallback passthrough gain node if StereoPanner unsupported
    return this.ctx.createGain();
  }

  _startAmbientDrone() {
    const now = this.ctx.currentTime;

    // Deep ominous night wind / horror sub-drone
    const osc = this.ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(38, now);

    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(88, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.032, now);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterComp);
    osc.start(now);

    // Subtle howling night air hiss
    const wind = this.ctx.createBufferSource();
    wind.buffer = this.noiseBuffer;
    wind.loop = true;

    const wFilter = this.ctx.createBiquadFilter();
    wFilter.type = "bandpass";
    wFilter.frequency.setValueAtTime(310, now);
    wFilter.Q.setValueAtTime(2.6, now);

    const wGain = this.ctx.createGain();
    wGain.gain.setValueAtTime(0.018, now);

    wind.connect(wFilter);
    wFilter.connect(wGain);
    wGain.connect(this.masterComp);
    wind.start(now);
  }

  /**
   * Authentic Ballroom/Outdoor Firearm Acoustics:
   * - Real ballistic N-Wave shockwave transient (zero synth oscillators!)
   * - Pink-noise explosive muzzle bark + hard-clipped mic crunch
   * - 3 rolling outdoor concrete wall slapback echoes + stereo reverb tail
   * - Mechanical AR-15 bolt/shell clink or M870 twin pump-action rack
   */
  playShot(weaponType = "rifle", distance = 0, pan = 0) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const isShotgun = weaponType === "shotgun";
    const jitter = 0.93 + Math.random() * 0.14;
    const distAtten = distance > 0 ? Math.max(0.14, 1 / (1 + distance * 0.11)) : 1.0;

    const outBus = this.ctx.createGain();
    outBus.gain.setValueAtTime(distAtten, now);

    const panner = this._createPanner(pan);
    outBus.connect(panner);
    panner.connect(this.masterComp);

    // Send rolling tail into concrete yard reverb
    const revSend = this.ctx.createGain();
    revSend.gain.setValueAtTime(isShotgun ? 0.92 : 0.72, now);
    outBus.connect(revSend);
    revSend.connect(this.reverbNode);

    // --- LAYER 1: Pre-baked Ballistic N-Wave Shockwave (the unmistakable real gun CRACK!) ---
    const shock = this.ctx.createBufferSource();
    shock.buffer = isShotgun ? this.shotgunTransientBuffer : this.rifleTransientBuffer;
    shock.playbackRate.setValueAtTime(jitter, now);

    // Slight high-shelf presence boost for rifle whip-crack, low-shelf weight for shotgun
    const toneFilter = this.ctx.createBiquadFilter();
    toneFilter.type = isShotgun ? "lowshelf" : "highshelf";
    toneFilter.frequency.setValueAtTime(isShotgun ? 240 : 2200, now);
    toneFilter.gain.setValueAtTime(isShotgun ? 7.5 : 4.5, now);

    const shockGain = this.ctx.createGain();
    shockGain.gain.setValueAtTime(isShotgun ? 1.15 : 0.98, now);

    shock.connect(toneFilter);
    toneFilter.connect(shockGain);
    shockGain.connect(outBus);
    shock.start(now);

    // --- LAYER 2: Explosive Pink-Noise Gunpowder Bark (broadband pressure roar) ---
    const bark = this.ctx.createBufferSource();
    bark.buffer = this.pinkNoiseBuffer;
    const barkFilter = this.ctx.createBiquadFilter();
    barkFilter.type = "bandpass";
    barkFilter.Q.setValueAtTime(isShotgun ? 0.55 : 0.72, now);
    const barkDur = isShotgun ? 0.24 : 0.088;
    barkFilter.frequency.setValueAtTime((isShotgun ? 820 : 1450) * jitter, now);
    barkFilter.frequency.exponentialRampToValueAtTime((isShotgun ? 140 : 320) * jitter, now + barkDur);

    const barkClip = this.ctx.createWaveShaper();
    barkClip.curve = this.hardClipCurve;

    const barkGain = this.ctx.createGain();
    barkGain.gain.setValueAtTime(isShotgun ? 0.78 : 0.46, now);
    barkGain.gain.exponentialRampToValueAtTime(0.001, now + barkDur);

    bark.connect(barkFilter);
    barkFilter.connect(barkClip);
    barkClip.connect(barkGain);
    barkGain.connect(outBus);
    bark.start(now, Math.random() * 0.9, barkDur + 0.02);

    // --- LAYER 3: 3-Tap Outdoor Concrete Wall Slapback Echoes (makes it sound HUGE & real!) ---
    const echoes = isShotgun
      ? [
          { delay: 0.052, freq: 1100, vol: 0.44, dur: 0.14, panOff: -0.35 },
          { delay: 0.125, freq: 620, vol: 0.28, dur: 0.19, panOff: 0.4 },
          { delay: 0.235, freq: 360, vol: 0.16, dur: 0.26, panOff: -0.2 },
        ]
      : [
          { delay: 0.044, freq: 1550, vol: 0.34, dur: 0.095, panOff: 0.32 },
          { delay: 0.105, freq: 820, vol: 0.21, dur: 0.13, panOff: -0.38 },
          { delay: 0.195, freq: 440, vol: 0.12, dur: 0.18, panOff: 0.18 },
        ];

    for (const ec of echoes) {
      const eSrc = this.ctx.createBufferSource();
      eSrc.buffer = this.pinkNoiseBuffer;
      const eLP = this.ctx.createBiquadFilter();
      eLP.type = "lowpass";
      eLP.frequency.setValueAtTime(ec.freq * jitter, now + ec.delay);

      const eGain = this.ctx.createGain();
      eGain.gain.setValueAtTime(ec.vol * distAtten, now + ec.delay);
      eGain.gain.exponentialRampToValueAtTime(0.001, now + ec.delay + ec.dur);

      const ePan = this._createPanner(Math.max(-1, Math.min(1, pan + ec.panOff)));
      eSrc.connect(eLP);
      eLP.connect(eGain);
      eGain.connect(ePan);
      ePan.connect(this.masterComp);
      eSrc.start(now + ec.delay, Math.random() * 0.9, ec.dur + 0.02);
    }

    // --- LAYER 4: Mechanical Gun Action (metallic bolt clack + shell bounce / M870 pump rack) ---
    if (distance === 0) {
      if (isShotgun) {
        this._playPumpSlide(now + 0.27, 1180, 0.075, 0.2);
        this._playPumpSlide(now + 0.4, 1620, 0.085, 0.24);
      } else {
        // Metallic AR-15 bolt carrier cycle click (noise-filtered metallic transient, no square beep)
        this._playPumpSlide(now + 0.024, 3400 * jitter, 0.024, 0.14);
        // Brass casing double-bounce on concrete
        const bounce1 = now + 0.32 + Math.random() * 0.08;
        this._playShellClink(bounce1, 0.036);
        this._playShellClink(bounce1 + 0.11 + Math.random() * 0.04, 0.02);
      }
    }
  }

  _playPumpSlide(startTime, freq, dur, vol) {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(freq, startTime);
    bp.frequency.exponentialRampToValueAtTime(freq * 1.45, startTime + dur);
    bp.Q.setValueAtTime(3.2, startTime);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, startTime);
    g.gain.linearRampToValueAtTime(vol, startTime + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, startTime + dur);

    src.connect(bp);
    bp.connect(g);
    g.connect(this.masterComp);
    src.start(startTime, Math.random() * 0.5, dur + 0.02);
  }

  _playShellClink(startTime, vol = 0.032) {
    const f = 4300 + Math.random() * 950;
    const osc = this.ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(f, startTime);
    osc.frequency.exponentialRampToValueAtTime(f * 0.86, startTime + 0.038);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, startTime);
    g.gain.exponentialRampToValueAtTime(0.001, startTime + 0.042);

    osc.connect(g);
    g.connect(this.masterComp);
    osc.start(startTime);
    osc.stop(startTime + 0.046);
  }

  /**
   * Heavy impact thud when a Sky-Dropper zombie slams down onto the asphalt!
   */
  playDropLanding(pan = 0, proximity = 0.8) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const p = Math.max(0.2, Math.min(1, proximity));
    const panner = this._createPanner(pan);
    panner.connect(this.masterComp);

    const src = this.ctx.createBufferSource();
    src.buffer = this.pinkNoiseBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(340, now);
    lp.frequency.exponentialRampToValueAtTime(65, now + 0.24);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.75 * p, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

    src.connect(lp);
    lp.connect(g);
    g.connect(panner);
    g.connect(this.reverbNode);
    src.start(now, Math.random() * 0.5, 0.3);
  }

  /**
   * Spine-chilling proximity Zombie Raspy Whispering / Muttering with Stereo Panning!
   * Uses dual moving vocal-tract formant filters + breathy hiss + guttural vocal fry rattle.
   * @param {number} proximity - 0 (far) to 1 (right next to player's ear!)
   * @param {number} pan - stereo pan (-1 left ear .. +1 right ear)
   * @param {string} zombieType - "walker" | "runner" | "bloater" | "brute"
   */
  playZombieWhisper(proximity = 0.7, pan = 0, zombieType = "walker") {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const prox = Math.max(0.12, Math.min(1.0, proximity));

    const panner = this._createPanner(pan);
    panner.connect(this.masterComp);

    // Subtle eerie echo send
    const revSend = this.ctx.createGain();
    revSend.gain.setValueAtTime(0.32 * prox, now);
    panner.connect(revSend);
    revSend.connect(this.reverbNode);

    // Determine whispered syllable pattern (2 to 4 uneven creepy hushed syllables)
    const isRunner = zombieType === "runner";
    const isBrute = zombieType === "brute";
    const isBloater = zombieType === "bloater";

    const syllables = isRunner ? 3 + Math.floor(Math.random() * 2) : 2 + Math.floor(Math.random() * 2);
    let cursor = now + 0.01;

    for (let s = 0; s < syllables; s++) {
      const sylDur = isRunner
        ? 0.16 + Math.random() * 0.14
        : isBrute
          ? 0.34 + Math.random() * 0.24
          : 0.24 + Math.random() * 0.22;
      const gap = isRunner ? 0.04 + Math.random() * 0.06 : 0.06 + Math.random() * 0.12;

      // --- 1. Breathy Raspy Whisper Noise through Dual Vocal Formants ---
      const breath = this.ctx.createBufferSource();
      breath.buffer = this.noiseBuffer;

      // Formant 1 (throat / vowel cavity: 420-750Hz)
      const f1 = this.ctx.createBiquadFilter();
      f1.type = "bandpass";
      const f1Start = (isBrute ? 320 : 480) + Math.random() * 190;
      const f1End = f1Start * (0.72 + Math.random() * 0.45);
      f1.frequency.setValueAtTime(f1Start, cursor);
      f1.frequency.linearRampToValueAtTime(f1End, cursor + sylDur);
      f1.Q.setValueAtTime(4.8, cursor);

      // Formant 2 (mouth whisper / tongue hiss: 1300-2400Hz)
      const f2 = this.ctx.createBiquadFilter();
      f2.type = "bandpass";
      const f2Start = (isRunner ? 1900 : 1450) + Math.random() * 550;
      const f2End = f2Start * (0.78 + Math.random() * 0.35);
      f2.frequency.setValueAtTime(f2Start, cursor);
      f2.frequency.linearRampToValueAtTime(f2End, cursor + sylDur);
      f2.Q.setValueAtTime(5.5, cursor);

      // High sibilant "sss / hhh" breath edge (3400Hz)
      const sibilant = this.ctx.createBiquadFilter();
      sibilant.type = "bandpass";
      sibilant.frequency.setValueAtTime(3400 + Math.random() * 900, cursor);
      sibilant.Q.setValueAtTime(3.2, cursor);

      const env = this.ctx.createGain();
      const peak = (0.28 + Math.random() * 0.12) * prox;
      env.gain.setValueAtTime(0.001, cursor);
      env.gain.linearRampToValueAtTime(peak, cursor + sylDur * 0.25);
      env.gain.exponentialRampToValueAtTime(0.001, cursor + sylDur);

      breath.connect(f1);
      breath.connect(f2);
      breath.connect(sibilant);
      f1.connect(env);
      f2.connect(env);
      sibilant.connect(env);
      env.connect(panner);
      breath.start(cursor, Math.random() * 0.9, sylDur + 0.03);

      // --- 2. Guttural Vocal Fry / Rattling Rotting Throat Layer ---
      const throat = this.ctx.createOscillator();
      throat.type = "sawtooth";
      const basePitch = isBrute
        ? 46 + Math.random() * 14
        : isBloater
          ? 64 + Math.random() * 18
          : isRunner
            ? 92 + Math.random() * 28
            : 68 + Math.random() * 24;
      throat.frequency.setValueAtTime(basePitch, cursor);
      throat.frequency.linearRampToValueAtTime(basePitch * 0.78, cursor + sylDur);

      // Wet throat rattle / croak modulation (LFO on amplitude or pitch!)
      const rattleLfo = this.ctx.createOscillator();
      rattleLfo.type = "sine";
      rattleLfo.frequency.setValueAtTime(isBloater ? 14 : 23 + Math.random() * 10, cursor);
      const rattleDepth = this.ctx.createGain();
      rattleDepth.gain.setValueAtTime(isBloater ? 18 : 11, cursor);
      rattleLfo.connect(rattleDepth);
      rattleDepth.connect(throat.frequency);

      const tFilter = this.ctx.createBiquadFilter();
      tFilter.type = "bandpass";
      tFilter.frequency.setValueAtTime(isBrute ? 300 : 520, cursor);
      tFilter.Q.setValueAtTime(2.6, cursor);

      const tGain = this.ctx.createGain();
      const tPeak = (isBrute ? 0.22 : isBloater ? 0.18 : 0.11) * prox;
      tGain.gain.setValueAtTime(0.001, cursor);
      tGain.gain.linearRampToValueAtTime(tPeak, cursor + sylDur * 0.22);
      tGain.gain.exponentialRampToValueAtTime(0.001, cursor + sylDur);

      throat.connect(tFilter);
      tFilter.connect(tGain);
      tGain.connect(panner);

      throat.start(cursor);
      rattleLfo.start(cursor);
      throat.stop(cursor + sylDur + 0.02);
      rattleLfo.stop(cursor + sylDur + 0.02);

      cursor += sylDur + gap;
    }
  }

  /**
   * Creepy high-pitched mutant sewer rat squeak & hiss (stereo-panned!)
   */
  playRatSqueak(proximity = 0.7, pan = 0) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const prox = Math.max(0.15, Math.min(1.0, proximity));
    const panner = this._createPanner(pan);
    panner.connect(this.masterComp);

    const chirps = 1 + Math.floor(Math.random() * 2);
    let cursor = now + 0.01;
    for (let c = 0; c < chirps; c++) {
      const dur = 0.09 + Math.random() * 0.06;

      // High breathy rodent hiss/squeak filtered noise
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const bp = this.ctx.createBiquadFilter();
      bp.type = "bandpass";
      const fStart = 2800 + Math.random() * 900;
      bp.frequency.setValueAtTime(fStart, cursor);
      bp.frequency.exponentialRampToValueAtTime(fStart * 0.58, cursor + dur);
      bp.Q.setValueAtTime(6.5, cursor);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, cursor);
      g.gain.linearRampToValueAtTime(0.28 * prox, cursor + dur * 0.22);
      g.gain.exponentialRampToValueAtTime(0.001, cursor + dur);

      src.connect(bp);
      bp.connect(g);
      g.connect(panner);
      src.start(cursor, Math.random() * 0.7, dur + 0.02);

      cursor += dur + 0.045;
    }
  }

  playEmptyClick() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = "square";
    osc.frequency.setValueAtTime(980, now);
    osc.frequency.exponentialRampToValueAtTime(320, now + 0.028);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.032);

    osc.connect(gain);
    gain.connect(this.masterComp);
    osc.start(now);
    osc.stop(now + 0.036);
  }

  playReload(stage = "start") {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(stage === "start" ? 360 : 580, now);
    osc.frequency.exponentialRampToValueAtTime(stage === "start" ? 180 : 880, now + 0.065);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);

    osc.connect(gain);
    gain.connect(this.masterComp);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  playHit(isHeadshot = false) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = isHeadshot ? "triangle" : "sine";
    osc.frequency.setValueAtTime(isHeadshot ? 1650 : 900, now);
    osc.frequency.exponentialRampToValueAtTime(isHeadshot ? 640 : 420, now + (isHeadshot ? 0.085 : 0.04));

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(isHeadshot ? 0.24 : 0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (isHeadshot ? 0.095 : 0.048));

    osc.connect(gain);
    gain.connect(this.masterComp);
    osc.start(now);
    osc.stop(now + (isHeadshot ? 0.1 : 0.052));
  }

  playZombieGroan(pan = 0, proximity = 0.5) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const panner = this._createPanner(pan);
    panner.connect(this.masterComp);

    const osc = this.ctx.createOscillator();
    osc.type = "sawtooth";
    const base = 72 + Math.random() * 30;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.linearRampToValueAtTime(base * 0.68, now + 0.52);

    const lfo = this.ctx.createOscillator();
    lfo.frequency.setValueAtTime(19 + Math.random() * 8, now);
    const lfoG = this.ctx.createGain();
    lfoG.gain.setValueAtTime(9, now);
    lfo.connect(lfoG);
    lfoG.connect(osc.frequency);

    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(340, now);
    filter.Q.setValueAtTime(2.2, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.16 * Math.max(0.25, proximity), now + 0.1);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.56);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(panner);
    osc.start(now);
    lfo.start(now);
    osc.stop(now + 0.58);
    lfo.stop(now + 0.58);
  }

  /**
   * Organic Zombie Bite Crunch + Hoarse Human Pain Gasp (zero tonal sine/oscillator beeping!)
   */
  playPlayerHurt() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (now - this.lastHurtTime < 0.22) return;
    this.lastHurtTime = now;

    // --- LAYER 1: Wet Flesh Tear / Zombie Bite Crunch (0..115ms) ---
    const biteNoise = this.ctx.createBufferSource();
    biteNoise.buffer = this.noiseBuffer;
    const biteFilter = this.ctx.createBiquadFilter();
    biteFilter.type = "bandpass";
    biteFilter.frequency.setValueAtTime(1700, now);
    biteFilter.frequency.exponentialRampToValueAtTime(340, now + 0.1);
    biteFilter.Q.setValueAtTime(1.1, now);

    const biteGain = this.ctx.createGain();
    biteGain.gain.setValueAtTime(0.45, now);
    biteGain.gain.exponentialRampToValueAtTime(0.001, now + 0.115);

    biteNoise.connect(biteFilter);
    biteFilter.connect(biteGain);
    biteGain.connect(this.masterComp);
    biteNoise.start(now, Math.random() * 0.6, 0.13);

    // Muffled low-end impact thud (noise-based, non-tonal)
    const thudNoise = this.ctx.createBufferSource();
    thudNoise.buffer = this.noiseBuffer;
    const thudLP = this.ctx.createBiquadFilter();
    thudLP.type = "lowpass";
    thudLP.frequency.setValueAtTime(140, now);
    const thudGain = this.ctx.createGain();
    thudGain.gain.setValueAtTime(0.52, now);
    thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
    thudNoise.connect(thudLP);
    thudLP.connect(thudGain);
    thudGain.connect(this.masterComp);
    thudNoise.start(now, Math.random() * 0.5, 0.1);

    // --- LAYER 2: Raw Hoarse Breath Pain Gasp / Grunt ("KH-AAH!" / "HUGH!") ---
    // Built purely from wide low-Q filtered breath noise so it NEVER rings or beeps
    const dur = 0.24 + Math.random() * 0.1;
    const vStart = now + 0.025;
    const jitter = 0.92 + Math.random() * 0.16;

    const gasp = this.ctx.createBufferSource();
    gasp.buffer = this.noiseBuffer;

    // Wide throat formant (F1 ~650Hz, low Q) + mouth exhale (F2 ~1350Hz, low Q)
    const f1 = this.ctx.createBiquadFilter();
    f1.type = "bandpass";
    f1.frequency.setValueAtTime(680 * jitter, vStart);
    f1.frequency.linearRampToValueAtTime(460 * jitter, vStart + dur);
    f1.Q.setValueAtTime(2.0, vStart);

    const f2 = this.ctx.createBiquadFilter();
    f2.type = "bandpass";
    f2.frequency.setValueAtTime(1420 * jitter, vStart);
    f2.frequency.linearRampToValueAtTime(980 * jitter, vStart + dur);
    f2.Q.setValueAtTime(2.4, vStart);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.001, vStart);
    env.gain.linearRampToValueAtTime(0.55, vStart + 0.03);
    env.gain.exponentialRampToValueAtTime(0.001, vStart + dur);

    gasp.connect(f1);
    gasp.connect(f2);
    f1.connect(env);
    f2.connect(env);
    env.connect(this.masterComp);

    gasp.start(vStart, Math.random() * 0.7, dur + 0.03);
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
      gain.connect(this.masterComp);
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
    gain.connect(this.masterComp);
    osc.start(now);
    osc.stop(now + 1.0);
  }

  playExplosion(isFuelBarrel = false) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    // 1. Massive ignition shockwave blast (pink noise + hard clipping)
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.pinkNoiseBuffer || this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(isFuelBarrel ? 1200 : 580, now);
    filter.frequency.exponentialRampToValueAtTime(75, now + (isFuelBarrel ? 1.05 : 0.58));

    const clip = this.ctx.createWaveShaper();
    clip.curve = this.hardClipCurve || this.satCurve;

    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(isFuelBarrel ? 0.95 : 0.62, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + (isFuelBarrel ? 1.15 : 0.62));

    noise.connect(filter);
    filter.connect(clip);
    clip.connect(nGain);
    nGain.connect(this.masterComp);
    nGain.connect(this.reverbNode);
    noise.start(now, Math.random() * 0.4, isFuelBarrel ? 1.2 : 0.65);

    // 2. Fiery metal shrapnel crackle on fuel barrel blast
    if (isFuelBarrel) {
      const shrap = this.ctx.createBufferSource();
      shrap.buffer = this.noiseBuffer;
      const hp = this.ctx.createBiquadFilter();
      hp.type = "bandpass";
      hp.frequency.setValueAtTime(2400, now);
      hp.frequency.exponentialRampToValueAtTime(520, now + 0.42);
      hp.Q.setValueAtTime(0.9, now);

      const sg = this.ctx.createGain();
      sg.gain.setValueAtTime(0.68, now);
      sg.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

      shrap.connect(hp);
      hp.connect(sg);
      sg.connect(this.masterComp);
      sg.connect(this.reverbNode);
      shrap.start(now, Math.random() * 0.5, 0.48);
    }

    // 3. Chest-shaking sub-bass boom
    const osc = this.ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(isFuelBarrel ? 115 : 125, now);
    osc.frequency.exponentialRampToValueAtTime(22, now + (isFuelBarrel ? 0.72 : 0.48));

    const oGain = this.ctx.createGain();
    oGain.gain.setValueAtTime(isFuelBarrel ? 0.85 : 0.58, now);
    oGain.gain.exponentialRampToValueAtTime(0.001, now + (isFuelBarrel ? 0.78 : 0.5));

    osc.connect(oGain);
    oGain.connect(this.masterComp);
    osc.start(now);
    osc.stop(now + (isFuelBarrel ? 0.82 : 0.52));
  }

  playDismember(isHead = false) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(isHead ? 1150 : 840, now);
    filter.frequency.exponentialRampToValueAtTime(240, now + 0.22);
    filter.Q.setValueAtTime(1.2, now);

    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(isHead ? 0.48 : 0.34, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + (isHead ? 0.28 : 0.2));

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(this.masterComp);
    noise.start(now);
    noise.stop(now + 0.3);

    const osc = this.ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(isHead ? 420 : 300, now);
    osc.frequency.exponentialRampToValueAtTime(65, now + 0.14);

    const oGain = this.ctx.createGain();
    oGain.gain.setValueAtTime(isHead ? 0.38 : 0.26, now);
    oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

    osc.connect(oGain);
    oGain.connect(this.masterComp);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  playKnifeSlash(hitFlesh = false) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(2600, now);
    filter.frequency.exponentialRampToValueAtTime(680, now + 0.14);
    filter.Q.setValueAtTime(1.9, now);

    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.28, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(this.masterComp);
    noise.start(now);
    noise.stop(now + 0.16);

    if (hitFlesh) {
      const osc = this.ctx.createOscillator();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(480, now + 0.02);
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.13);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.26, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(gain);
      gain.connect(this.masterComp);
      osc.start(now + 0.02);
      osc.stop(now + 0.15);
    }
  }

  playKick(hitTarget = false) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(hitTarget ? 950 : 540, now);
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(hitTarget ? 0.36 : 0.18, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(this.masterComp);
    noise.start(now);
    noise.stop(now + 0.17);

    if (hitTarget) {
      const osc = this.ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(155, now + 0.03);
      osc.frequency.exponentialRampToValueAtTime(38, now + 0.22);
      const oGain = this.ctx.createGain();
      oGain.gain.setValueAtTime(0.58, now + 0.03);
      oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(oGain);
      oGain.connect(this.masterComp);
      osc.start(now + 0.03);
      osc.stop(now + 0.25);
    }
  }

  /**
   * Realistic shattering prop smash (wood crate, cardboard box, armchair, or oak wine barrel!)
   */
  playWoodBreak(kind = "wood") {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    let snaps;
    if (kind === "cardboard") {
      // Crisp hollow cardboard tear + light thump
      snaps = [
        { off: 0, freq: 1650, dur: 0.1, vol: 0.42 },
        { off: 0.03, freq: 980, dur: 0.12, vol: 0.36 },
        { off: 0.07, freq: 520, dur: 0.13, vol: 0.28 },
      ];
    } else if (kind === "chair") {
      // Muffled cushion thud + wooden chair leg snap
      snaps = [
        { off: 0, freq: 440, dur: 0.16, vol: 0.5 },
        { off: 0.03, freq: 1320, dur: 0.11, vol: 0.44 },
        { off: 0.075, freq: 740, dur: 0.15, vol: 0.34 },
      ];
    } else if (kind === "wineBarrel") {
      // Heavy hollow oak barrel stave burst + wine splash hiss
      snaps = [
        { off: 0, freq: 520, dur: 0.19, vol: 0.62 },
        { off: 0.03, freq: 1180, dur: 0.13, vol: 0.48 },
        { off: 0.07, freq: 2100, dur: 0.22, vol: 0.34 },
      ];
    } else {
      snaps = [
        { off: 0, freq: 920, dur: 0.14, vol: 0.55 },
        { off: 0.035, freq: 1450, dur: 0.11, vol: 0.42 },
        { off: 0.08, freq: 620, dur: 0.18, vol: 0.36 },
      ];
    }

    for (const s of snaps) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.pinkNoiseBuffer || this.noiseBuffer;

      const bp = this.ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(s.freq, now + s.off);
      bp.frequency.exponentialRampToValueAtTime(s.freq * 0.42, now + s.off + s.dur);
      bp.Q.setValueAtTime(kind === "cardboard" ? 0.9 : 1.4, now + s.off);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(s.vol, now + s.off);
      g.gain.exponentialRampToValueAtTime(0.001, now + s.off + s.dur);

      src.connect(bp);
      bp.connect(g);
      g.connect(this.masterComp);
      g.connect(this.reverbNode);
      src.start(now + s.off, Math.random() * 0.6, s.dur + 0.02);
    }
  }

  /**
   * Hilarious synthesized Battle Chicken squawk + egg pop ("咯咯噠！")
   */
  playChickenCluck() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const notes = [
      { off: 0.0, f0: 540, f1: 880, dur: 0.085, vol: 0.24 },
      { off: 0.075, f0: 920, f1: 420, dur: 0.12, vol: 0.28 },
    ];
    for (const n of notes) {
      const osc = this.ctx.createOscillator();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(n.f0, now + n.off);
      osc.frequency.exponentialRampToValueAtTime(n.f1, now + n.off + n.dur);

      const bp = this.ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(1150, now + n.off);
      bp.Q.setValueAtTime(2.6, now + n.off);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now + n.off);
      g.gain.linearRampToValueAtTime(n.vol, now + n.off + 0.014);
      g.gain.exponentialRampToValueAtTime(0.001, now + n.off + n.dur);

      osc.connect(bp);
      bp.connect(g);
      g.connect(this.masterComp);
      osc.start(now + n.off);
      osc.stop(now + n.off + n.dur + 0.02);
    }
  }
}
