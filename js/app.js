const App = {
  state: 'idle',
  protocol: null,
  round: 0,
  phaseIdx: 0,
  phaseStart: 0,
  rafId: null,
  wakeLock: null,
  lastAudioSec: null,

  settings: {
    sound: true,
    vibration: true,
    protocolId: 'power-hold'
  },

  init() {
    this.populateProtocols()
    this.loadSettings()
    this.bind()
    this.showIdle()
  },

  populateProtocols() {
    const sel = document.getElementById('protocol-select')
    sel.innerHTML = Protocols.getAll().map(p =>
      `<option value="${p.id}">${p.name}</option>`
    ).join('')
    sel.value = this.settings.protocolId
  },

  bind() {
    document.getElementById('action-btn').addEventListener('click', () => this.onAction())
    document.getElementById('settings-btn').addEventListener('click', () => this.toggleSettings(true))
    document.getElementById('settings-close').addEventListener('click', () => this.toggleSettings(false))
    document.getElementById('settings-panel').addEventListener('click', (e) => {
      if (e.target === e.currentTarget) this.toggleSettings(false)
    })

    document.getElementById('protocol-select').addEventListener('change', (e) => {
      this.settings.protocolId = e.target.value
      this.saveSettings()
    })
    document.getElementById('sound-toggle').addEventListener('change', (e) => {
      this.settings.sound = e.target.checked
      this.saveSettings()
    })
    document.getElementById('vibration-toggle').addEventListener('change', (e) => {
      this.settings.vibration = e.target.checked
      this.saveSettings()
    })

    const circle = document.getElementById('circle')
    circle.addEventListener('click', () => this.onCircleTap())
    circle.addEventListener('touchstart', (e) => {
      e.preventDefault()
      this.onCircleTap()
    }, { passive: false })

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && this.state === 'running') {
        this.requestWakeLock()
      }
    })
  },

  onAction() {
    if (this.state === 'idle') {
      this.start()
    } else {
      this.stop()
    }
  },

  onCircleTap() {
    if (this.state !== 'running') return
    const phase = this.getPhase()
    if (phase.waitForTap) {
      if (this.settings.vibration) Haptic.pulse()
      this.nextPhase()
    }
  },

  async start() {
    this.protocol = Protocols.get(this.settings.protocolId)
    this.round = 0
    this.phaseIdx = 0
    this.state = 'running'
    await this.requestWakeLock()
    document.getElementById('action-btn').textContent = 'End'
    this.enterPhase()
  },

  stop() {
    this.state = 'idle'
    cancelAnimationFrame(this.rafId)
    this.releaseWakeLock()
    document.getElementById('action-btn').textContent = 'Start'
    this.showIdle()
  },

  async requestWakeLock() {
    try {
      if ('wakeLock' in navigator) {
        this.wakeLock = await navigator.wakeLock.request('screen')
      }
    } catch (e) {}
  },

  releaseWakeLock() {
    if (this.wakeLock) {
      this.wakeLock.release().catch(() => {})
      this.wakeLock = null
    }
  },

  getPhase() {
    return this.protocol.phases[this.phaseIdx]
  },

  enterPhase() {
    const p = this.getPhase()
    document.getElementById('phase-name').textContent = p.name
    document.getElementById('instruction').textContent = p.instruction

    const rt = this.protocol.rounds > 1
      ? `Round ${this.round + 1} of ${this.protocol.rounds}`
      : ''
    document.getElementById('round-info').textContent = rt

    if (this.settings.sound) Audio.chime()
    if (this.settings.vibration) Haptic.pulse()

    this.phaseStart = performance.now()
    this.lastAudioSec = null
    this.tick()
  },

  nextPhase() {
    this.phaseIdx++
    if (this.phaseIdx >= this.protocol.phases.length) {
      this.round++
      this.phaseIdx = 0
      if (this.round >= this.protocol.rounds) {
        this.complete()
        return
      }
    }
    this.enterPhase()
  },

  complete() {
    this.state = 'idle'
    cancelAnimationFrame(this.rafId)
    this.releaseWakeLock()

    document.getElementById('phase-name').textContent = 'Session Complete'
    document.getElementById('instruction').textContent = 'Great job! Take a moment.'
    document.getElementById('round-info').textContent = ''
    document.getElementById('timer-display').textContent = ''
    document.getElementById('action-btn').textContent = 'Start Again'

    const circle = document.getElementById('circle')
    circle.style.transform = 'scale(1)'
    circle.className = ''
    document.getElementById('circle-glow').className = ''

    if (this.settings.sound) Audio.complete()
    if (this.settings.vibration) Haptic.pattern([100, 50, 100])
  },

  tick() {
    if (this.state !== 'running') return

    const elapsed = (performance.now() - this.phaseStart) / 1000
    const phase = this.getPhase()

    let result

    switch (phase.type) {
      case 'cyclic':
        result = this.tickCyclic(elapsed, phase)
        break
      case 'hold-empty':
        result = this.tickHoldEmpty(elapsed, phase)
        break
      case 'hold-full':
        result = this.tickHoldFull(elapsed, phase)
        break
      case 'timed':
        result = this.tickTimed(elapsed, phase)
        break
      case 'rest':
        result = this.tickRest(elapsed, phase)
        break
      default:
        result = { scale: 1, cls: '', display: '', done: true }
    }

    const circle = document.getElementById('circle')
    circle.style.transform = `scale(${result.scale})`
    circle.className = result.cls
    document.getElementById('timer-display').textContent = result.display

    const glow = document.getElementById('circle-glow')
    const glowMap = {
      'breath-inhale': 'glow-inhale',
      'breath-exhale': 'glow-exhale',
      'breath-hold-empty': 'glow-hold-empty',
      'breath-hold-full': 'glow-hold-full'
    }
    glow.className = glowMap[result.cls] || ''

    if (this.settings.sound && result.remainingSec !== undefined) {
      this.checkAudioCue(result.remainingSec)
    }

    if (result.done) {
      this.nextPhase()
      return
    }

    this.rafId = requestAnimationFrame(() => this.tick())
  },

  tickCyclic(elapsed, phase) {
    const cycleDur = phase.inhale + phase.exhale
    const pos = elapsed % cycleDur
    const idx = Math.floor(elapsed / cycleDur)

    let scale, cls
    if (pos < phase.inhale) {
      const t = pos / phase.inhale
      scale = 1 + t * 0.3
      cls = 'breath-inhale'
      document.getElementById('instruction').textContent = phase.instruction
    } else {
      const t = (pos - phase.inhale) / phase.exhale
      scale = 1.3 - t * 0.3
      cls = 'breath-exhale'
      document.getElementById('instruction').textContent = phase.instructionAlt
    }

    const num = phase.cycles - idx
    const done = idx >= phase.cycles

    return { scale, cls, display: num > 0 ? String(num) : '', remainingSec: undefined, done }
  },

  tickHoldEmpty(elapsed, phase) {
    if (elapsed < 1) {
      const t = elapsed / 1
      return {
        scale: 1 - t * 0.3,
        cls: 'breath-exhale',
        display: '',
        remainingSec: undefined,
        done: false
      }
    }

    return {
      scale: 0.7,
      cls: 'breath-hold-empty',
      display: `${(elapsed - 1).toFixed(0)}s`,
      remainingSec: undefined,
      done: false
    }
  },

  tickHoldFull(elapsed, phase) {
    if (elapsed < 2) {
      const t = elapsed / 2
      return {
        scale: 1 + t * 0.3,
        cls: 'breath-inhale',
        display: '',
        remainingSec: undefined,
        done: false
      }
    }

    const holdElapsed = elapsed - 2
    const remaining = Math.max(0, phase.duration - holdElapsed)

    return {
      scale: 1.3,
      cls: 'breath-hold-full',
      display: `${remaining.toFixed(0)}s`,
      remainingSec: remaining,
      done: elapsed >= phase.duration + 2
    }
  },

  tickTimed(elapsed, phase) {
    const remaining = Math.max(0, phase.duration - elapsed)
    const t = Math.min(elapsed / phase.duration, 1)

    let scale, cls
    switch (phase.breathDir) {
      case 'in':
        scale = 1 + t * 0.3
        cls = 'breath-inhale'
        break
      case 'out':
        scale = 1 + (1 - t) * 0.3
        cls = 'breath-exhale'
        break
      case 'hold':
        scale = 1.3
        cls = 'breath-hold-full'
        break
      case 'hold-empty':
        scale = 0.7
        cls = 'breath-hold-empty'
        break
      default:
        scale = 1
        cls = ''
    }

    return {
      scale,
      cls,
      display: `${Math.ceil(remaining).toFixed(0)}s`,
      remainingSec: remaining,
      done: elapsed >= phase.duration
    }
  },

  tickRest(elapsed, phase) {
    const remaining = Math.max(0, phase.duration - elapsed)
    const t = Math.min(elapsed / 3, 1)
    return {
      scale: 0.7 + t * 0.3,
      cls: 'breath-exhale',
      display: `${Math.ceil(remaining).toFixed(0)}s`,
      remainingSec: remaining,
      done: elapsed >= phase.duration
    }
  },

  checkAudioCue(remainingSec) {
    const sec = Math.ceil(remainingSec)
    if (sec > 0 && sec <= 3 && sec !== this.lastAudioSec) {
      this.lastAudioSec = sec
      Audio.tick()
    }
  },

  showIdle() {
    document.getElementById('circle').style.transform = 'scale(1)'
    document.getElementById('circle').className = ''
    document.getElementById('timer-display').textContent = 'Ready'
    document.getElementById('phase-name').textContent = ''
    document.getElementById('instruction').textContent = 'Choose a protocol and press Start'
    document.getElementById('round-info').textContent = ''
    document.getElementById('circle-glow').className = ''
  },

  toggleSettings(show) {
    document.getElementById('settings-panel').setAttribute('aria-hidden', String(!show))
    document.getElementById('sound-toggle').checked = this.settings.sound
    document.getElementById('vibration-toggle').checked = this.settings.vibration
    document.getElementById('protocol-select').value = this.settings.protocolId
  },

  saveSettings() {
    try {
      localStorage.setItem('breathing-settings', JSON.stringify(this.settings))
    } catch (e) {}
  },

  loadSettings() {
    try {
      const saved = localStorage.getItem('breathing-settings')
      if (saved) Object.assign(this.settings, JSON.parse(saved))
    } catch (e) {}
  }
}

document.addEventListener('DOMContentLoaded', () => App.init())
