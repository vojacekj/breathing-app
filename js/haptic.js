'use strict';

const Haptic = {
  _strength: 'medium',

  levels: {
    low: { pulse: 80, transition: [80, 50, 80], complete: [100, 50, 100, 50, 100] },
    medium: { pulse: 150, transition: [150, 50, 150], complete: [200, 80, 200] },
    high: { pulse: 300, transition: [200, 80, 200], complete: [300, 100, 300, 100, 300] },
    ultra: { pulse: 500, transition: [400, 100, 400], complete: [500, 150, 500, 150, 500] }
  },

  get supported() {
    return 'vibrate' in navigator;
  },

  get strength() {
    return this._strength;
  },

  setStrength(level) {
    if (this.levels[level]) this._strength = level;
  },

  _cfg() {
    return this.levels[this._strength];
  },

  /** @param {number} [duration] */
  pulse(duration) {
    if (!this.supported) return false;
    try {
      navigator.vibrate(duration || this._cfg().pulse);
      return true;
    } catch (e) {
      console.warn('Vibration failed:', e);
      return false;
    }
  },

  transition() {
    if (!this.supported) return false;
    try {
      navigator.vibrate(this._cfg().transition);
      return true;
    } catch (e) {
      console.warn('Vibration transition failed:', e);
      return false;
    }
  },

  complete() {
    if (!this.supported) return false;
    try {
      navigator.vibrate(this._cfg().complete);
      return true;
    } catch (e) {
      console.warn('Vibration complete failed:', e);
      return false;
    }
  }
};
