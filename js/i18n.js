'use strict';

const I18n = {
  locale: 'en',
  fallbackLocale: 'en',
  strings: {},

  addLocale(code, translations) {
    this.strings[code] = translations;
  },

  t(key, params, defaultValue) {
    const localeStrings = this.strings[this.locale];
    const fallbackStrings = this.strings[this.fallbackLocale];

    let str = localeStrings?.[key];
    if (str === undefined) str = fallbackStrings?.[key];
    if (str === undefined) str = defaultValue !== undefined ? defaultValue : key;

    if (params) {
      for (const k in params) {
        if (Object.prototype.hasOwnProperty.call(params, k)) {
          str = str.replace('{' + k + '}', params[k]);
        }
      }
    }

    return str;
  },

  setLocale(code) {
    if (this.strings[code]) {
      this.locale = code;
      try {
        localStorage.setItem('breathing-locale', code);
      } catch (e) {
        console.warn('Failed to save locale:', e);
      }
    }
  },

  getLocale() {
    return this.locale;
  },

  getLocales() {
    return Object.keys(this.strings);
  },

  init() {
    try {
      const saved = localStorage.getItem('breathing-locale');
      if (saved && this.strings[saved]) {
        this.locale = saved;
        return;
      }
    } catch (e) {}

    const lang = (navigator.language || navigator.userLanguage || '').split('-')[0];
    if (lang && this.strings[lang]) {
      this.locale = lang;
    }
  }
};
