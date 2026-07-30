'use strict';

const GLOW_CLASS_MAP = {
  'breath-inhale': 'glow-inhale',
  'breath-exhale': 'glow-exhale',
  'breath-hold-empty': 'glow-hold-empty',
  'breath-hold-full': 'glow-hold-full'
};

const App = {
  state: 'idle',
  protocol: null,
  round: 0,
  phaseIdx: 0,
  phaseStart: 0,
  rafId: null,
  wakeLock: null,
  lastAudioSec: -1,
  lastTapTime: 0,

  settings: {
    sound: true,
    vibration: true,
    vibrationStrength: 'medium',
    protocolId: 'power-hold'
  },

  el: {},

  init() {
    I18n.init();
    this.cacheDom();
    this.loadSettings();
    this.bind();
    this.updateStrings();
    this.showIdle();
    this.registerServiceWorker();
  },

  registerServiceWorker() {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('sw.js').catch(function(err) {
        console.warn('Service worker registration failed:', err);
      });
    }
  },

  cacheDom() {
    this.el = {
      headerTitle: document.querySelector('header h1'),
      actionBtn: document.getElementById('action-btn'),
      settingsBtn: document.getElementById('settings-btn'),
      settingsPanel: document.getElementById('settings-panel'),
      settingsTitle: document.querySelector('#settings-content h2'),
      labelSound: document.getElementById('label-sound'),
      labelVibration: document.getElementById('label-vibration'),
      settingsClose: document.getElementById('settings-close'),
      settingsContent: document.getElementById('settings-content'),
      soundToggle: document.getElementById('sound-toggle'),
      vibrationToggle: document.getElementById('vibration-toggle'),
      circle: document.getElementById('circle'),
      circleGlow: document.getElementById('circle-glow'),
      timerDisplay: document.getElementById('timer-display'),
      phaseName: document.getElementById('phase-name'),
      instruction: document.getElementById('instruction'),

      roundInfo: document.getElementById('round-info'),
      localeSwitcher: document.getElementById('locale-switcher'),
      protocolSelectMain: document.getElementById('protocol-select-main'),
      protocolDescMain: document.getElementById('protocol-desc-main'),
      idleProtocol: document.getElementById('idle-protocol'),
      roundsControl: document.getElementById('rounds-control'),
      roundsInput: document.getElementById('rounds-input'),
      roundsDecr: document.getElementById('rounds-decr'),
      roundsIncr: document.getElementById('rounds-incr'),
      labelRounds: document.getElementById('label-rounds'),
      vibrationStrengthRow: document.getElementById('vibration-strength-row'),
      vibrationStrengthLabel: document.getElementById('label-strength'),
      strengthBtns: document.querySelectorAll('.strength-btn')
    };
  },

  populateProtocols() {
    const sel = this.el.protocolSelectMain;
    sel.innerHTML = '';
    Protocols.getAll().forEach(function(p) {
      const opt = document.createElement('option');
      opt.value = p.id;
      opt.textContent = I18n.t('protocol.' + p.id + '.name', null, p.name);
      sel.appendChild(opt);
    });
    sel.value = this.settings.protocolId;
  },

  bind() {
    this.el.actionBtn.addEventListener('click', function() { App.onAction(); });
    this.el.settingsBtn.addEventListener('click', function() { App.toggleSettings(true); });
    this.el.settingsClose.addEventListener('click', function() { App.toggleSettings(false); });
    this.el.settingsPanel.addEventListener('click', function(e) {
      if (e.target === e.currentTarget) App.toggleSettings(false);
    });

    this.el.protocolSelectMain.addEventListener('change', function(e) {
      App.settings.protocolId = e.target.value;
      App.saveSettings();
      App.updateProtocolDesc();
      if (App.state === 'idle') App.showIdle();
    });

    this.el.roundsDecr.addEventListener('click', function() { App.adjustRounds(-1); });
    this.el.roundsIncr.addEventListener('click', function() { App.adjustRounds(1); });

    this.el.localeSwitcher.addEventListener('click', function(e) {
      const btn = e.target.closest('.locale-btn');
      if (!btn) return;
      const locale = btn.getAttribute('data-locale');
      I18n.setLocale(locale);
      App.updateLocaleBtns();
      App.updateStrings();
      if (App.state === 'idle') App.showIdle();
      document.title = I18n.t('app.title');
    });
    this.el.soundToggle.addEventListener('change', function(e) {
      App.settings.sound = e.target.checked;
      App.saveSettings();
    });
    this.el.vibrationToggle.addEventListener('change', function(e) {
      App.settings.vibration = e.target.checked;
      App.saveSettings();
    });

    this.el.strengthBtns.forEach(function(btn) {
      btn.addEventListener('click', function() {
        const level = btn.getAttribute('data-strength');
        App.settings.vibrationStrength = level;
        Haptic.setStrength(level);
        App.saveSettings();
        App.updateStrengthBtns();
      });
    });

    if (!Haptic.supported) {
      this.el.vibrationToggle.disabled = true;
      this.el.vibrationStrengthRow.classList.add('hidden');
      this.settings.vibration = false;
    }

    this.el.circle.addEventListener('click', function() { App.onCircleTap(); });
    this.el.circle.addEventListener('keydown', function(e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        App.onCircleTap();
      }
    });

    document.addEventListener('keydown', function(e) {
      if (e.key === 'Escape' && App.el.settingsPanel.getAttribute('aria-hidden') === 'false') {
        App.toggleSettings(false);
      }
    });

    document.addEventListener('visibilitychange', function() {
      if (document.visibilityState === 'visible' && App.state === 'running') {
        App.requestWakeLock();
      }
    });
  },

  onAction() {
    if (this.state === 'idle') {
      this.start();
    } else {
      this.stop();
    }
  },

  onCircleTap() {
    if (this.state !== 'running') return;
    const now = performance.now();
    if (now - this.lastTapTime < 500) return;
    this.lastTapTime = now;

    const phase = this.getPhase();
    if (phase && phase.waitForTap) {
    if (this.settings.vibration) Haptic.transition();
      this.nextPhase();
    }
  },

  async start() {
    const base = Protocols.get(this.settings.protocolId);
    if (!base) {
      console.warn('Protocol not found:', this.settings.protocolId);
      this.settings.protocolId = 'power-hold';
      this.protocol = Protocols.get('power-hold');
      this.saveSettings();
    } else {
      this.protocol = {
        ...base,
        rounds: Protocols.getRounds(this.settings.protocolId)
      };
    }
    this.round = 0;
    this.phaseIdx = 0;
    this.state = 'running';
    await this.requestWakeLock();
    this.el.actionBtn.textContent = I18n.t('app.end');
    this.el.idleProtocol.classList.add('hidden');
    this.enterPhase();
  },

  stop() {
    this.state = 'idle';
    cancelAnimationFrame(this.rafId);
    this.rafId = null;
    this.releaseWakeLock();
    this.el.actionBtn.textContent = I18n.t('app.start');
    this.showIdle();
  },

  async requestWakeLock() {
    try {
      if ('wakeLock' in navigator) {
        this.wakeLock = await navigator.wakeLock.request('screen');
      }
    } catch (e) {
      console.warn('Wake lock request failed:', e);
    }
  },

  releaseWakeLock() {
    if (this.wakeLock) {
      this.wakeLock.release().catch(function() {});
      this.wakeLock = null;
    }
  },

  getPhase() {
    if (!this.protocol || !this.protocol.phases) return null;
    return this.protocol.phases[this.phaseIdx] || null;
  },

  enterPhase() {
    const p = this.getPhase();
    if (!p) {
      this.complete();
      return;
    }

    const phaseKey = 'protocol.' + this.protocol.id + '.phase.' + this.phaseIdx;
    this.el.phaseName.textContent = I18n.t(phaseKey + '.name', null, p.name);
    this.el.instruction.textContent = I18n.t(phaseKey + '.instruction', null, p.instruction);

    const rt = this.protocol.rounds > 1
      ? I18n.t('app.roundOf', { current: this.round + 1, total: this.protocol.rounds })
      : '';
    this.el.roundInfo.textContent = rt;

    if (this.settings.sound) AudioManager.chime();
    if (this.settings.vibration) Haptic.pulse();

    if (p.waitForTap) {
      this.el.circle.style.cursor = 'pointer';
      this.el.circle.setAttribute('tabindex', '0');
      this.el.circle.setAttribute('role', 'button');
      this.el.circle.setAttribute('aria-label', I18n.t('app.tapToAdvance'));
    } else {
      this.el.circle.style.cursor = '';
      this.el.circle.removeAttribute('tabindex');
      this.el.circle.removeAttribute('role');
      this.el.circle.removeAttribute('aria-label');
    }

    this.phaseStart = performance.now();
    this.lastAudioSec = -1;
    this.tick();
  },

  nextPhase() {
    this.phaseIdx++;
    if (this.phaseIdx >= this.protocol.phases.length) {
      this.round++;
      this.phaseIdx = 0;
      if (this.round >= this.protocol.rounds) {
        this.complete();
        return;
      }
    }
    this.enterPhase();
  },

  complete() {
    this.state = 'idle';
    cancelAnimationFrame(this.rafId);
    this.rafId = null;
    this.releaseWakeLock();

    this.el.phaseName.textContent = I18n.t('app.sessionComplete');
    this.el.instruction.textContent = I18n.t('app.greatJob');
    this.el.roundInfo.textContent = '';
    this.el.timerDisplay.textContent = '';
    this.el.actionBtn.textContent = I18n.t('app.startAgain');

    this.el.circle.style.transform = 'scale(1)';
    this.el.circle.className = '';
    this.el.circle.style.cursor = '';
    this.el.circle.removeAttribute('tabindex');
    this.el.circle.removeAttribute('role');
    this.el.circle.removeAttribute('aria-label');
    this.el.circleGlow.className = '';

    if (this.settings.sound) AudioManager.complete();
    if (this.settings.vibration) Haptic.complete();
  },

  tick() {
    if (this.state !== 'running') return;

    const elapsed = (performance.now() - this.phaseStart) / 1000;
    const phase = this.getPhase();
    if (!phase) return;

    let result;

    switch (phase.type) {
      case 'cyclic':
        result = this.tickCyclic(elapsed, phase);
        break;
      case 'hold-empty':
        result = this.tickHoldEmpty(elapsed, phase);
        break;
      case 'hold-full':
        result = this.tickHoldFull(elapsed, phase);
        break;
      case 'timed':
        result = this.tickTimed(elapsed, phase);
        break;
      case 'rest':
        result = this.tickRest(elapsed, phase);
        break;
      default:
        result = { scale: 1, cls: '', display: '', done: true };
    }

    this.el.circle.style.transform = 'scale(' + result.scale + ')';
    this.el.circle.className = result.cls;
    this.el.circleGlow.className = GLOW_CLASS_MAP[result.cls] || '';

    if (this.el.timerDisplay.textContent !== result.display) {
      this.el.timerDisplay.textContent = result.display;
    }

    if (this.settings.sound && result.remainingSec !== undefined) {
      this.checkAudioCue(result.remainingSec);
    }

    if (result.done) {
      this.nextPhase();
      return;
    }

    this.rafId = requestAnimationFrame(function() { App.tick(); });
  },

  tickCyclic(elapsed, phase) {
    const cycleDur = phase.inhale + phase.exhale;
    const pos = elapsed % cycleDur;
    const idx = Math.floor(elapsed / cycleDur);

    let scale, cls;
    const phaseKey = 'protocol.' + this.protocol.id + '.phase.' + this.phaseIdx;
    if (pos < phase.inhale) {
      const t = pos / phase.inhale;
      scale = 1 + t * 0.3;
      cls = 'breath-inhale';
      this.el.instruction.textContent = I18n.t(phaseKey + '.instruction', null, phase.instruction);
    } else {
      const t = (pos - phase.inhale) / phase.exhale;
      scale = 1.3 - t * 0.3;
      cls = 'breath-exhale';
      this.el.instruction.textContent = I18n.t(phaseKey + '.instructionAlt', null, phase.instructionAlt);
    }

    const num = phase.cycles - idx;
    const done = idx >= phase.cycles;

    return { scale: scale, cls: cls, display: num > 0 ? String(num) : '', remainingSec: undefined, done: done };
  },

  tickHoldEmpty(elapsed, phase) {
    if (elapsed < 1) {
      const t = elapsed / 1;
      return {
        scale: 1 - t * 0.3,
        cls: 'breath-exhale',
        display: '',
        remainingSec: undefined,
        done: false
      };
    }

    return {
      scale: 0.7,
      cls: 'breath-hold-empty',
      display: (elapsed - 1).toFixed(0) + 's',
      remainingSec: undefined,
      done: false
    };
  },

  tickHoldFull(elapsed, phase) {
    if (elapsed < 2) {
      const t = elapsed / 2;
      return {
        scale: 1 + t * 0.3,
        cls: 'breath-inhale',
        display: '',
        remainingSec: undefined,
        done: false
      };
    }

    const holdElapsed = elapsed - 2;
    const remaining = Math.max(0, phase.duration - holdElapsed);

    return {
      scale: 1.3,
      cls: 'breath-hold-full',
      display: remaining.toFixed(0) + 's',
      remainingSec: remaining,
      done: elapsed >= phase.duration + 2
    };
  },

  tickTimed(elapsed, phase) {
    const remaining = Math.max(0, phase.duration - elapsed);
    const t = Math.min(elapsed / phase.duration, 1);

    let scale, cls;
    switch (phase.breathDir) {
      case 'in':
        scale = 1 + t * 0.3;
        cls = 'breath-inhale';
        break;
      case 'out':
        scale = 1 + (1 - t) * 0.3;
        cls = 'breath-exhale';
        break;
      case 'hold':
        scale = 1.3;
        cls = 'breath-hold-full';
        break;
      case 'hold-empty':
        scale = 0.7;
        cls = 'breath-hold-empty';
        break;
      default:
        scale = 1;
        cls = '';
    }

    return {
      scale: scale,
      cls: cls,
      display: Math.ceil(remaining).toFixed(0) + 's',
      remainingSec: remaining,
      done: elapsed >= phase.duration
    };
  },

  tickRest(elapsed, phase) {
    const remaining = Math.max(0, phase.duration - elapsed);
    const rampDuration = Math.min(phase.duration, 3);
    const t = Math.min(elapsed / rampDuration, 1);
    return {
      scale: 0.7 + t * 0.3,
      cls: 'breath-exhale',
      display: Math.ceil(remaining).toFixed(0) + 's',
      remainingSec: remaining,
      done: elapsed >= phase.duration
    };
  },

  checkAudioCue(remainingSec) {
    const sec = Math.ceil(remainingSec);
    if (sec > 0 && sec <= 3 && sec !== this.lastAudioSec) {
      this.lastAudioSec = sec;
      AudioManager.tick();
    }
  },

  showIdle() {
    const p = Protocols.get(this.settings.protocolId);
    this.el.circle.style.transform = 'scale(1)';
    this.el.circle.className = '';
    this.el.circle.style.cursor = '';
    this.el.circle.removeAttribute('tabindex');
    this.el.circle.removeAttribute('role');
    this.el.circle.removeAttribute('aria-label');
    this.el.timerDisplay.textContent = I18n.t('app.ready');
    this.el.phaseName.textContent = p ? I18n.t('protocol.' + p.id + '.name', null, p.name) : '';
    this.el.instruction.textContent = I18n.t('app.chooseProtocol');
    this.el.roundInfo.textContent = '';
    this.el.circleGlow.className = '';
    this.el.idleProtocol.classList.remove('hidden');
    this.updateProtocolDesc();
    this.updateRoundsLabel();
    this.updateLocaleBtns();
  },

  updateStrings() {
    this.populateProtocols();
    document.title = I18n.t('app.title');
    if (this.el.headerTitle) this.el.headerTitle.textContent = I18n.t('app.title');
    this.el.settingsBtn.setAttribute('aria-label', I18n.t('app.settings'));
    this.el.settingsPanel.setAttribute('aria-label', I18n.t('app.settings'));
    if (this.el.settingsTitle) this.el.settingsTitle.textContent = I18n.t('app.settings');
    if (this.el.labelRounds) this.el.labelRounds.textContent = I18n.t('app.rounds');
    if (this.el.labelSound) this.el.labelSound.textContent = I18n.t('app.settingsSound');
    if (this.el.labelVibration) this.el.labelVibration.textContent = I18n.t('app.settingsVibration');
    if (this.el.vibrationStrengthLabel) this.el.vibrationStrengthLabel.textContent = I18n.t('app.settingsStrength');
    if (this.el.settingsClose) this.el.settingsClose.textContent = I18n.t('app.settingsClose');
    this.updateLocaleBtns();
    if (this.state === 'running') {
      this.el.actionBtn.textContent = I18n.t('app.end');
    } else {
      this.el.actionBtn.textContent = I18n.t('app.start');
    }
  },

  adjustRounds(delta) {
    const id = this.settings.protocolId;
    const current = Protocols.getRounds(id);
    Protocols.setRounds(id, current + delta);
    this.el.roundsInput.value = Protocols.getRounds(id);
  },

  updateRoundsLabel() {
    this.el.roundsInput.value = Protocols.getRounds(this.settings.protocolId);
  },

  updateStrengthBtns() {
    const current = this.settings.vibrationStrength;
    this.el.strengthBtns.forEach(function(btn) {
      const isActive = btn.getAttribute('data-strength') === current;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-pressed', String(isActive));
    });
  },

  updateLocaleBtns() {
    const current = I18n.getLocale();
    this.el.localeSwitcher.querySelectorAll('.locale-btn').forEach(function(btn) {
      const isActive = btn.getAttribute('data-locale') === current;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-pressed', String(isActive));
    });
  },

  updateProtocolDesc() {
    const p = Protocols.get(this.settings.protocolId);
    this.el.protocolDescMain.textContent = p ? I18n.t('protocol.' + p.id + '.description', null, p.description) : '';
  },

  toggleSettings(show) {
    const panel = this.el.settingsPanel;
    panel.setAttribute('aria-hidden', String(!show));
    panel.setAttribute('aria-modal', show ? 'true' : 'false');

    if (show) {
      this.el.soundToggle.checked = this.settings.sound;
      this.el.vibrationToggle.checked = this.settings.vibration;
      this.el.settingsClose.textContent = I18n.t('app.settingsClose');
      this.updateStrengthBtns();
      setTimeout(function() { App.el.settingsClose.focus(); }, 50);
    } else {
      this.el.settingsBtn.focus();
    }
  },

  saveSettings() {
    try {
      localStorage.setItem('breathing-settings', JSON.stringify(this.settings));
    } catch (e) {
      console.warn('Failed to save settings:', e);
    }
  },

  loadSettings() {
    try {
      const saved = localStorage.getItem('breathing-settings');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') {
          Object.assign(this.settings, parsed);
        }
      }
    } catch (e) {
      console.warn('Failed to load settings:', e);
    }
    Haptic.setStrength(this.settings.vibrationStrength);
  }
};

document.addEventListener('DOMContentLoaded', function() { App.init(); });
