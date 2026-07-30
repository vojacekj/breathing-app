'use strict';

const AudioManager = {
  ctx: null,

  /** @returns {AudioContext} */
  getContext() {
    if (!this.ctx) {
      try {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch (e) {
        console.warn('AudioContext not available:', e);
        return null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    return this.ctx;
  },

  /**
   * @param {number} freq
   * @param {number} duration
   * @param {OscillatorType} [type='sine']
   * @param {number} [volume=0.15]
   */
  tone(freq, duration, type = 'sine', volume = 0.15) {
    const ctx = this.getContext();
    if (!ctx) return;

    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(volume, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.00001, ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch (e) {
      console.warn('Audio playback failed:', e);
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
