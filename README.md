# Breathing

A progressive web app for guided breathing exercises — Power Breath Hold–style power breathing, box breathing, and the 4-7-8 relaxation breath.

## Features

- **3 breathing protocols**: Power Breath Hold, Box Breathing, 4-7-8 Breathing
- **Real-time animation**: breathing circle scales and changes color per phase
- **Audio cues**: phase chimes and countdown ticks via Web Audio API
- **Haptic feedback**: vibration pulses on phase transitions (mobile)
- **Screen wake lock**: prevents screen dimming during sessions
- **Offline support**: service worker caches all assets, offline fallback page
- **Installable**: PWA manifest for add-to-homescreen
- **i18n**: English and Czech (auto-detects browser language)
- **Accessibility**: keyboard navigation, screen reader support, reduced-motion support

## Usage

Open `https://vojacekj.github.io/breathing-app/` in any modern browser. No installation or build step needed.

1. Tap the gear icon to open settings
2. Select a protocol and toggle sound/vibration
3. Press **Start** to begin
4. During breath holds, tap the circle to advance
5. Press **End** to stop early

### Protocols

| Protocol | Description |
|---|---|
| **Power Breath Hold** | 3 rounds: 30 rapid breath cycles, breath retention (tap to release), recovery hold, rest |
| **Box Breathing** | 8 rounds: 4s inhale → 4s hold → 4s exhale → 4s hold |
| **4-7-8 Breathing** | 4 rounds: 4s inhale → 7s hold → 8s exhale |

## Development

This is a vanilla JS app with no build system, no package manager, and no dependencies.

```
.
├── index.html          # Entry point
├── css/style.css       # All styles
├── js/
│   ├── app.js          # App controller (state machine, animation, rendering)
│   ├── protocols.js    # Breathing protocol definitions
│   ├── audio.js        # Web Audio API sound manager
│   ├── haptic.js       # Vibration API wrapper
│   ├── i18n.js         # Translation engine
│   └── locales/
│       ├── en.js       # English translations
│       └── cs.js       # Czech translations
├── sw.js               # Service worker (cache-first)
├── offline.html        # Fallback page when offline
└── manifest.json       # PWA manifest
```

To run locally, serve the root directory with any static server:

```bash
python3 -m http.server 8000
# or
npx serve .
```

## Adding a new locale

1. Add your strings to `js/locales/XX.js` following the same key structure
2. Add an `<option>` in `index.html` for the language selector
3. The app auto-detects browser language — no code changes needed

## License

MIT
