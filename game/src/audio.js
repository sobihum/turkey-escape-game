// All sound is synthesized with WebAudio — no audio files, no network.
// The AudioContext is created lazily on the first user gesture.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.master = null;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    this.ctx = new AudioCtx();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  // A short oscillator blip with a pitch slide and an exponential fade.
  blip(freqStart, freqEnd, duration, type, volume) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    gain.gain.setValueAtTime(volume || 0.25, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  // Filtered noise burst (footsteps, rustling hay, fire crackle).
  noise(duration, volume, filterFreq) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * duration));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq || 1200;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume || 0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start(now);
  }

  gobble() {
    // Two quick descending "gob-gob" honks.
    this.blip(420, 180, 0.12, 'sawtooth', 0.22);
    window.setTimeout(() => this.blip(360, 150, 0.14, 'sawtooth', 0.22), 110);
  }

  pickup() {
    this.blip(660, 990, 0.12, 'triangle', 0.25);
    window.setTimeout(() => this.blip(990, 1320, 0.1, 'triangle', 0.2), 70);
  }

  keyPickup() {
    [523, 659, 784].forEach((freq, i) => {
      window.setTimeout(() => this.blip(freq, freq, 0.12, 'triangle', 0.22), i * 80);
    });
  }

  alarm() {
    // Rising two-tone alarm when spotted.
    this.blip(520, 780, 0.18, 'square', 0.18);
    window.setTimeout(() => this.blip(780, 520, 0.18, 'square', 0.18), 160);
  }

  hurt() {
    this.blip(300, 70, 0.35, 'sawtooth', 0.3);
    this.noise(0.2, 0.2, 900);
  }

  caught() {
    [392, 330, 262, 196].forEach((freq, i) => {
      window.setTimeout(() => this.blip(freq, freq * 0.9, 0.22, 'triangle', 0.25), i * 170);
    });
  }

  win() {
    [523, 659, 784, 1047, 1319].forEach((freq, i) => {
      window.setTimeout(() => this.blip(freq, freq, 0.22, 'triangle', 0.24), i * 110);
    });
  }

  gateOpen() {
    this.blip(220, 880, 0.4, 'triangle', 0.22);
    this.noise(0.3, 0.1, 2000);
  }

  step() {
    this.noise(0.05, 0.05, 700);
  }

  knifeWhoosh() {
    this.noise(0.18, 0.18, 3200);
  }
}
