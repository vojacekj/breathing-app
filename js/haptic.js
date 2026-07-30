'use strict';

const Haptic = {
  get supported() {
    return 'vibrate' in navigator;
  },

  /** @param {number} [duration=100] */
  pulse(duration) {
    if (!this.supported) return false;
    try {
      navigator.vibrate(duration || 100);
      return true;
    } catch (e) {
      console.warn('Vibration failed:', e);
      return false;
    }
  },

  /** @param {number[]} pattern */
  pattern(pattern) {
    if (!this.supported) return false;
    try {
      navigator.vibrate(pattern);
      return true;
    } catch (e) {
      console.warn('Vibration pattern failed:', e);
      return false;
    }
  }
};
