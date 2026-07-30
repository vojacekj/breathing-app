const Audio = {
  ctx: null,

  getContext() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    return this.ctx;
  },

  tone(freq, duration, type = 'sine', volume = 0.15) {
    try {
      const ctx = this.getContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(volume, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch (e) {
    }
  },

  chime() {
    this.tone(523, 0.15, 'sine', 0.1);
    setTimeout(() => this.tone(659, 0.15, 'sine', 0.1), 100);
  },

  tick() {
    this.tone(880, 0.05, 'square', 0.05);
  },

  pulse() {
    this.tone(440, 0.1, 'sine', 0.08);
  },

  complete() {
    this.tone(523, 0.2, 'sine', 0.1);
    setTimeout(() => this.tone(659, 0.2, 'sine', 0.1), 150);
    setTimeout(() => this.tone(784, 0.4, 'sine', 0.1), 300);
  }
};
