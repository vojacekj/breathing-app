const Haptic = {
  pulse(duration = 30) {
    try {
      navigator.vibrate(duration);
    } catch (e) {
    }
  },

  pattern(pattern) {
    try {
      navigator.vibrate(pattern);
    } catch (e) {
    }
  }
};
