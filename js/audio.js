export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.ambientGain = null;
    this.ambientOsc = null;
  }

  unlock() {
    if (!this.enabled) return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    this.startAmbient();
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    if (this.ambientGain && this.ctx) {
      this.ambientGain.gain.setTargetAtTime(this.enabled ? 0.035 : 0, this.ctx.currentTime, 0.12);
    }
  }

  startAmbient() {
    if (!this.ctx || this.ambientOsc) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = 64;
    gain.gain.value = this.enabled ? 0.035 : 0;
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    this.ambientOsc = osc;
    this.ambientGain = gain;
  }

  playTone(freqStart, freqEnd, duration, type = "sine", volume = 0.08) {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);

    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  playPulse(isHigh) {
    this.unlock();
    this.playTone(isHigh ? 220 : 340, isHigh ? 80 : 120, 0.14, "triangle", 0.09);
  }

  playFrictionShift(enteringZero) {
    this.unlock();
    if (enteringZero) {
      this.playTone(180, 520, 0.18, "sine", 0.07);
    } else {
      this.playTone(460, 140, 0.18, "sine", 0.07);
    }
  }

  playOvercharge() {
    this.unlock();
    this.playTone(260, 780, 0.28, "sawtooth", 0.06);
  }

  playObstacleHit() {
    this.unlock();
    this.playTone(140, 55, 0.22, "square", 0.08);
  }

  playLevelUp() {
    this.unlock();
    this.playTone(440, 660, 0.16, "triangle", 0.08);
    setTimeout(() => this.playTone(660, 880, 0.22, "triangle", 0.08), 110);
  }
}
