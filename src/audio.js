// Procedural Web Audio SFX Engine for WIZ-BAT
window.WizBat = window.WizBat || {};

(function () {
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.lastPlay = {};
    }

    ensure() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    canPlay(key, minGapMs) {
      const now = performance.now();
      if (this.lastPlay[key] && now - this.lastPlay[key] < minGapMs) return false;
      this.lastPlay[key] = now;
      return true;
    }

    toggleMute() {
      this.muted = !this.muted;
      return this.muted;
    }

    tone(freqStart, freqEnd, duration, type = 'triangle', gainVal = 0.14, delay = 0) {
      const ctx = this.ensure();
      if (!ctx) return;
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(30, freqStart), now);
      if (freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), now + duration);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainVal, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    noise(duration, gainVal = 0.18, filterFreq = 1200, filterType = 'lowpass') {
      const ctx = this.ensure();
      if (!ctx) return;
      const sampleRate = ctx.sampleRate;
      const length = Math.max(1, Math.floor(sampleRate * duration));
      const buffer = ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      const src = ctx.createBufferSource();
      src.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = filterType;
      filter.frequency.setValueAtTime(filterFreq, ctx.currentTime);
      filter.frequency.exponentialRampToValueAtTime(120, ctx.currentTime + duration);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(gainVal, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start();
    }

    playShoot(kind) {
      if (!this.canPlay('shoot_' + kind, 35)) return;
      switch (kind) {
        case 'spark':
          this.tone(760, 260, 0.09, 'triangle', 0.11);
          break;
        case 'bounce':
          this.tone(520, 880, 0.09, 'sine', 0.1);
          break;
        case 'missile':
          this.tone(240, 85, 0.18, 'sawtooth', 0.14);
          this.noise(0.14, 0.1, 900);
          break;
        case 'saw':
          this.tone(360, 520, 0.11, 'sawtooth', 0.11);
          this.tone(540, 320, 0.11, 'square', 0.06, 0.03);
          break;
        case 'lightning':
          this.tone(1400, 180, 0.12, 'sawtooth', 0.13);
          this.noise(0.09, 0.13, 3000, 'bandpass');
          break;
        case 'laser':
          this.tone(1280, 420, 0.11, 'square', 0.1);
          break;
        case 'chainsaw':
          this.tone(190, 140, 0.06, 'sawtooth', 0.1);
          break;
        case 'blackhole':
          this.tone(150, 55, 0.35, 'sine', 0.16);
          this.tone(220, 80, 0.35, 'triangle', 0.08);
          break;
        case 'teleport':
          this.tone(420, 1260, 0.14, 'sine', 0.12);
          break;
        default:
          this.tone(600, 280, 0.09, 'triangle', 0.1);
      }
    }

    playExplosion(big = false) {
      if (!this.canPlay('boom', 50)) return;
      const dur = big ? 0.42 : 0.24;
      this.noise(dur, big ? 0.28 : 0.18, big ? 950 : 1400);
      this.tone(big ? 130 : 170, 36, dur, 'sine', big ? 0.24 : 0.15);
    }

    playHit() {
      if (!this.canPlay('hit', 35)) return;
      this.tone(300, 110, 0.08, 'square', 0.12);
    }

    playKill() {
      this.tone(440, 220, 0.12, 'sawtooth', 0.14, 0);
      this.tone(587, 880, 0.16, 'triangle', 0.14, 0.08);
      this.noise(0.18, 0.15, 1600);
    }

    playFlap() {
      if (!this.canPlay('flap', 70)) return;
      this.tone(200, 340, 0.07, 'sine', 0.07);
    }

    playDash() {
      if (!this.canPlay('dash', 90)) return;
      this.noise(0.12, 0.11, 2200, 'bandpass');
      this.tone(320, 620, 0.1, 'triangle', 0.09);
    }

    playJumpPad() {
      this.tone(240, 740, 0.18, 'sine', 0.14);
    }

    playPickup() {
      this.tone(523, 659, 0.09, 'triangle', 0.12, 0);
      this.tone(659, 1046, 0.14, 'triangle', 0.13, 0.07);
    }

    playCraftClick() {
      this.tone(660, 880, 0.05, 'triangle', 0.09);
    }

    playRoundStart() {
      this.tone(392, 392, 0.1, 'triangle', 0.13, 0);
      this.tone(523, 523, 0.1, 'triangle', 0.13, 0.12);
      this.tone(784, 784, 0.24, 'triangle', 0.16, 0.24);
    }

    playVictory() {
      const notes = [523, 659, 784, 1046];
      notes.forEach((n, idx) => {
        this.tone(n, n * 1.01, 0.22, 'triangle', 0.14, idx * 0.11);
      });
    }

    playParry() {
      this.tone(880, 1760, 0.14, 'sine', 0.18, 0);
      this.tone(1320, 2200, 0.16, 'triangle', 0.12, 0.03);
    }

    playWard() {
      if (!this.canPlay('ward', 120)) return;
      this.tone(420, 680, 0.09, 'sine', 0.09);
    }

    playBurnout() {
      if (!this.canPlay('burnout', 300)) return;
      this.noise(0.18, 0.12, 1800, 'highpass');
      this.tone(240, 90, 0.18, 'sawtooth', 0.09);
    }

    playPortal() {
      if (!this.canPlay('portal', 100)) return;
      this.tone(320, 960, 0.16, 'sine', 0.12);
      this.tone(640, 1280, 0.14, 'triangle', 0.08, 0.04);
    }

    playWallSlam() {
      if (!this.canPlay('slam', 120)) return;
      this.noise(0.16, 0.22, 650);
      this.tone(120, 42, 0.18, 'square', 0.16);
    }

    playCrit() {
      if (!this.canPlay('crit', 60)) return;
      this.tone(1046, 1568, 0.09, 'triangle', 0.11);
    }

    updateMusic(game) {
      if (this.muted || !game || game.state !== 'PLAYING' || game.roundStartCountdown > 0) return;
      if (!this.ctx || this.ctx.state !== 'running') return;
      const now = performance.now();
      const isIntense =
        !!game.suddenDeath ||
        !!game.arenaEvent ||
        (game.players && game.settings && game.players.some((p) => (p.roundWins || 0) >= (game.settings.roundsToWin || 5) - 1));
      const stepMs = isIntense ? 175 : 235;
      if (this._nextMusicAt && now < this._nextMusicAt) return;
      this._nextMusicAt = now + stepMs;
      this._musicStep = ((this._musicStep || 0) + 1) % 16;

      // Dark arcane D-minor bass & subtle arp pulse
      const bassNotes = [73.42, 73.42, 87.31, 73.42, 65.41, 65.41, 82.41, 73.42];
      const arpNotes = [293.66, 349.23, 440.0, 523.25, 440.0, 349.23, 329.63, 293.66];
      const s = this._musicStep;
      if (s % 2 === 0) {
        const b = bassNotes[(s >> 1) % bassNotes.length];
        this.tone(b, b * 0.99, 0.16, 'triangle', isIntense ? 0.045 : 0.032);
      }
      if (isIntense || s % 4 === 1 || s % 4 === 3) {
        const a = arpNotes[s % arpNotes.length] * (isIntense && s % 8 === 7 ? 1.5 : 1);
        this.tone(a, a, 0.08, 'sine', isIntense ? 0.028 : 0.018);
      }
    }
  }

  window.WizBat.sound = new SoundEngine();
})();
