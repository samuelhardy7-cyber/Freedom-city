export class ProceduralAudio {
  private ctx: AudioContext | null = null;
  private muted = false;
  private musicEnabled = true;
  private lastStepPhase = 0;

  private engineOsc: OscillatorNode | null = null;
  private engineSubOsc: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;

  private ambientSource: AudioBufferSourceNode | null = null;
  private ambientGain: GainNode | null = null;

  private musicTimer: number | null = null;
  private musicStep = 0;
  private musicGain: GainNode | null = null;
  private musicFilter: BiquadFilterNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private isPlayingPhase = false;
  private lastCollisionSoundTime = 0;

  public unlock(): void {
    if (this.muted) return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    this.syncAmbientAndMusic();
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted && this.ctx) {
      const now = this.ctx.currentTime;
      this.engineGain?.gain.setTargetAtTime(0.0001, now, 0.04);
      this.ambientGain?.gain.setTargetAtTime(0.0001, now, 0.05);
    }
    this.syncAmbientAndMusic();
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMusicEnabled(enabled: boolean): void {
    this.musicEnabled = enabled;
    this.syncAmbientAndMusic();
  }

  public isMusicEnabled(): boolean {
    return this.musicEnabled;
  }

  public setPlayingState(isPlaying: boolean): void {
    this.isPlayingPhase = isPlaying;
    this.syncAmbientAndMusic();
  }

  private ensureAmbientCityBed(): void {
    if (!this.ctx || this.ambientSource || this.ctx.state !== 'running') return;
    try {
      const sampleRate = this.ctx.sampleRate;
      const length = sampleRate * 2;
      const buffer = this.ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.02 * white) / 1.02;
        data[i] = lastOut * 2.2;
      }

      const src = this.ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;

      const gain = this.ctx.createGain();
      gain.gain.value = 0.0001;

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      src.start();

      this.ambientSource = src;
      this.ambientGain = gain;
    } catch {
      // ignore audio init restrictions
    }
  }

  private ensureMusicBus(): GainNode | null {
    if (!this.ctx || this.ctx.state !== 'running') return null;
    if (!this.musicGain || !this.musicFilter) {
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 2600;
      filter.Q.value = 0.7;

      const gain = this.ctx.createGain();
      gain.gain.value = 0.0001;

      filter.connect(gain);
      gain.connect(this.ctx.destination);
      this.musicFilter = filter;
      this.musicGain = gain;
    }
    if (!this.noiseBuffer) {
      const len = Math.floor(this.ctx.sampleRate * 0.08);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        ch[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buf;
    }
    return this.musicFilter;
  }

  private syncAmbientAndMusic(): void {
    const canPlay = !this.muted && this.isPlayingPhase && this.ctx && this.ctx.state === 'running';
    if (this.ctx) {
      if (canPlay) {
        this.ensureAmbientCityBed();
        this.ensureMusicBus();
        this.ambientGain?.gain.setTargetAtTime(0.018, this.ctx.currentTime, 0.35);
        this.musicGain?.gain.setTargetAtTime(
          this.musicEnabled ? 0.52 : 0.0001,
          this.ctx.currentTime,
          0.18,
        );
      } else {
        this.ambientGain?.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.12);
        this.musicGain?.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.08);
      }
    }

    if (canPlay && this.musicEnabled) {
      if (this.musicTimer === null) {
        this.triggerMusicStep();
        this.musicTimer = window.setInterval(() => {
          this.triggerMusicStep();
        }, 240);
      }
    } else if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private triggerMusicStep(): void {
    if (this.muted || !this.musicEnabled || !this.isPlayingPhase || !this.ctx || this.ctx.state !== 'running') {
      return;
    }
    const bus = this.ensureMusicBus();
    if (!bus) return;
    const now = this.ctx.currentTime;
    const step = this.musicStep % 32;
    const chordIdx = Math.floor(step / 8); // 4-bar chord loop: Cmaj9 -> Am9 -> Fmaj9 -> G6
    this.musicStep++;

    // Chord roots & lush electric-piano pad voicings
    const roots = [130.81, 110.0, 87.31, 98.0]; // C3, A2, F2, G2
    const chordVoicings: ReadonlyArray<readonly number[]> = [
      [261.63, 329.63, 392.0, 493.88], // Cmaj7
      [220.0, 261.63, 329.63, 392.0],  // Am7
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [196.0, 246.94, 293.66, 329.63], // G6
    ];
    // Uplifting pentatonic urban-skyline melody (0 = rest)
    const melody = [
      523.25, 0, 659.25, 587.33, 523.25, 0, 392.0, 440.0,
      523.25, 0, 440.0, 392.0, 329.63, 0, 392.0, 0,
      440.0, 0, 523.25, 587.33, 659.25, 0, 523.25, 440.0,
      392.0, 0, 440.0, 493.88, 587.33, 0, 493.88, 392.0,
    ];

    // 1. Warm Electric-Piano Pad Chord on start of each 8-step bar
    if (step % 8 === 0) {
      const chord = chordVoicings[chordIdx];
      for (const freq of chord) {
        const pad = this.ctx.createOscillator();
        const padGain = this.ctx.createGain();
        pad.type = 'sine';
        pad.frequency.setValueAtTime(freq, now);
        padGain.gain.setValueAtTime(0.0001, now);
        padGain.gain.linearRampToValueAtTime(0.022, now + 0.14);
        padGain.gain.exponentialRampToValueAtTime(0.0008, now + 1.85);
        pad.connect(padGain);
        padGain.connect(bus);
        pad.start(now);
        pad.stop(now + 1.9);
      }
    }

    // 2. Syncopated Warm Bass Groove
    const localStep = step % 8;
    if (localStep === 0 || localStep === 3 || localStep === 6) {
      const rootFreq = roots[chordIdx] * (localStep === 6 ? 1.5 : 1.0) * 0.5;
      const bass = this.ctx.createOscillator();
      const bassGain = this.ctx.createGain();
      bass.type = 'triangle';
      bass.frequency.setValueAtTime(rootFreq, now);
      bassGain.gain.setValueAtTime(0.065, now);
      bassGain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      bass.connect(bassGain);
      bassGain.connect(bus);
      bass.start(now);
      bass.stop(now + 0.36);
    }

    // 3. Melodic Marimba / Chime Lead
    const melFreq = melody[step];
    if (melFreq > 0) {
      const lead = this.ctx.createOscillator();
      const overtone = this.ctx.createOscillator();
      const leadGain = this.ctx.createGain();
      lead.type = 'triangle';
      overtone.type = 'sine';
      lead.frequency.setValueAtTime(melFreq, now);
      overtone.frequency.setValueAtTime(melFreq * 2, now);

      const overGain = this.ctx.createGain();
      overGain.gain.setValueAtTime(0.22, now);

      leadGain.gain.setValueAtTime(0.0001, now);
      leadGain.gain.linearRampToValueAtTime(0.042, now + 0.015);
      leadGain.gain.exponentialRampToValueAtTime(0.0006, now + 0.36);

      lead.connect(leadGain);
      overtone.connect(overGain);
      overGain.connect(leadGain);
      leadGain.connect(bus);
      lead.start(now);
      overtone.start(now);
      lead.stop(now + 0.38);
      overtone.stop(now + 0.38);
    }

    // 4. Gentle Soft Urban Beat (Kick on 0/4 + Subtle Hi-Hat Shimmer on odd steps)
    if (localStep === 0 || localStep === 4) {
      const kick = this.ctx.createOscillator();
      const kickGain = this.ctx.createGain();
      kick.type = 'sine';
      kick.frequency.setValueAtTime(105, now);
      kick.frequency.exponentialRampToValueAtTime(42, now + 0.11);
      kickGain.gain.setValueAtTime(0.065, now);
      kickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      kick.connect(kickGain);
      kickGain.connect(bus);
      kick.start(now);
      kick.stop(now + 0.14);
    } else if (step % 2 === 1 && this.noiseBuffer) {
      const hat = this.ctx.createBufferSource();
      hat.buffer = this.noiseBuffer;
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 5200;
      const hatGain = this.ctx.createGain();
      hatGain.gain.setValueAtTime(0.014, now);
      hatGain.gain.exponentialRampToValueAtTime(0.0005, now + 0.055);
      hat.connect(hp);
      hp.connect(hatGain);
      hatGain.connect(bus);
      hat.start(now);
      hat.stop(now + 0.06);
    }
  }

  public playUiClick(): void {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(780, now + 0.055);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.075);
  }

  public playCash(): void {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    [659.25, 987.77].forEach((freq, i) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.06;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.09, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.17);
    });
  }

  public playError(): void {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(135, now + 0.12);
    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  public playJump(): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(165, now);
    osc.frequency.exponentialRampToValueAtTime(310, now + 0.14);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  public playLand(): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(115, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.09);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  public playDoorClunk(entering: boolean): void {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(entering ? 140 : 185, now);
    osc.frequency.exponentialRampToValueAtTime(62, now + 0.08);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  public playDoorLatch(opening: boolean): void {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(opening ? 320 : 240, now);
    osc.frequency.exponentialRampToValueAtTime(opening ? 480 : 150, now + 0.07);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  public playElevatorChime(): void {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    [783.99, 1046.5].forEach((freq, i) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.11;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.09, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }

  public playCollision(intensity = 0.6): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const nowMs = performance.now();
    // Rate-limit collision pooling so rapid scrapes never stack loudly
    if (nowMs - this.lastCollisionSoundTime < 140) return;
    this.lastCollisionSoundTime = nowMs;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(105, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.16);
    gain.gain.setValueAtTime(Math.min(0.15, 0.05 + intensity * 0.08), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  public playCheckpoint(): void {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const notes = [587.33, 880];
    notes.forEach((freq, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      const t0 = now + idx * 0.065;
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.09, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.18);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.19);
    });
  }

  public playMissionResult(success: boolean): void {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const notes = success ? [523.25, 659.25, 783.99, 1046.5] : [330, 261.63, 196];
    notes.forEach((freq, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      const t0 = now + idx * 0.09;
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.1, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.24);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.25);
    });
  }

  public updateEngineSound(active: boolean, absSpeed: number, maxSpeed: number): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') {
      if (this.engineGain && this.ctx) {
        this.engineGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.05);
      }
      return;
    }

    if (!this.engineOsc || !this.engineGain || !this.engineSubOsc) {
      this.engineOsc = this.ctx.createOscillator();
      this.engineSubOsc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 340;

      this.engineGain = this.ctx.createGain();
      this.engineOsc.type = 'triangle';
      this.engineSubOsc.type = 'sawtooth';
      this.engineOsc.frequency.value = 62;
      this.engineSubOsc.frequency.value = 31;
      this.engineGain.gain.value = 0.0001;

      const subGain = this.ctx.createGain();
      subGain.gain.value = 0.35;

      this.engineOsc.connect(filter);
      this.engineSubOsc.connect(subGain);
      subGain.connect(filter);
      filter.connect(this.engineGain);
      this.engineGain.connect(this.ctx.destination);

      this.engineOsc.start();
      this.engineSubOsc.start();
    }

    const now = this.ctx.currentTime;
    if (!active) {
      this.engineGain.gain.setTargetAtTime(0.0001, now, 0.06);
      return;
    }

    const ratio = Math.min(1, Math.max(0, absSpeed / Math.max(1, maxSpeed)));
    const targetFreq = 56 + ratio * 96;
    const targetGain = 0.018 + ratio * 0.028;
    this.engineOsc.frequency.setTargetAtTime(targetFreq, now, 0.06);
    this.engineSubOsc.frequency.setTargetAtTime(targetFreq * 0.5, now, 0.06);
    this.engineGain.gain.setTargetAtTime(targetGain, now, 0.06);
  }

  public updateFootsteps(
    gaitPhase: number,
    grounded: boolean,
    isMoving: boolean,
    isSprinting: boolean,
  ): void {
    if (!grounded || !isMoving) {
      this.lastStepPhase = gaitPhase;
      return;
    }
    const stepCycle = Math.floor(gaitPhase / Math.PI);
    const prevCycle = Math.floor(this.lastStepPhase / Math.PI);
    this.lastStepPhase = gaitPhase;

    if (stepCycle !== prevCycle && !this.muted && this.ctx && this.ctx.state === 'running') {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const pitchJitter = 0.92 + Math.random() * 0.16;
      osc.type = 'sine';
      osc.frequency.setValueAtTime((isSprinting ? 118 : 96) * pitchJitter, now);
      osc.frequency.exponentialRampToValueAtTime(46, now + 0.055);
      gain.gain.setValueAtTime(isSprinting ? 0.06 : 0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.065);
    }
  }

  public dispose(): void {
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    if (this.ambientSource) {
      try {
        this.ambientSource.stop();
        this.ambientSource.disconnect();
      } catch {
        // ignore
      }
      this.ambientSource = null;
      this.ambientGain = null;
    }
    if (this.engineOsc) {
      try {
        this.engineOsc.stop();
        this.engineOsc.disconnect();
      } catch {
        // ignore already stopped oscillator
      }
      this.engineOsc = null;
    }
    if (this.engineSubOsc) {
      try {
        this.engineSubOsc.stop();
        this.engineSubOsc.disconnect();
      } catch {
        // ignore
      }
      this.engineSubOsc = null;
    }
    this.engineGain = null;
    this.musicGain = null;
    this.musicFilter = null;
    this.noiseBuffer = null;
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
