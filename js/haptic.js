'use strict';

const Haptic = {
  /** @param {number} [duration=30] */
  pulse(duration = 30) {
    if (!navigator.vibrate) return;
    try {
      navigator.vibrate(duration);
    } catch (e) {
      console.warn('Vibration failed:', e);
    }
  },

  /** @param {number[]} pattern */
  pattern(pattern) {
    if (!navigator.vibrate) return;
    try {
      navigator.vibrate(pattern);
    } catch (e) {
      console.warn('Vibration pattern failed:', e);
    }
  }
};
