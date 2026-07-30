# Breathing App — Agent Instructions

## Project Overview

Vanilla JS PWA for guided breathing exercises (Power Breath Hold, Box Breathing, 4-7-8). No build system, no package manager deps (except Playwright for testing).

## Architecture

```
index.html          → Entry point, all JS loaded via <script> tags (no modules)
css/style.css       → All styles, no preprocessor
js/
  app.js            → God object pattern: App { state, settings, DOM refs, lifecycle }
  protocols.js      → Protocols { list, get(id), getAll() } — pure data
  audio.js          → AudioManager — Web Audio API wrapper
  haptic.js         → Haptic — Vibration API wrapper
  i18n.js           → I18n — translation engine { t(), setLocale(), addLocale() }
  locales/en.js     → English strings
  locales/cs.js     → Czech strings
sw.js               → Service worker (cache-first, v2)
offline.html        → Offline fallback
manifest.json       → PWA manifest
```

## Conventions

- **No semicolons?** No — this project uses `'use strict'` and semicolons everywhere. Always add them.
- **`'use strict'`** at top of every JS file
- **Naming**: `PascalCase` for global objects (`AudioManager`, `Protocols`, `I18n`, `Haptic`), `camelCase` for everything else
- **DOM caching**: All element refs stored in `App.el` object, populated once in `cacheDom()`
- **No innerHTML**: Use `createElement` + `textContent`
- **Catch blocks**: Always log with `console.warn`, never silent
- **JSDoc** on exported functions/types (protocols.js already has `@typedef`)
- **UI Strings**: Always go through `I18n.t(key, params, defaultValue)` — never hardcode visible text

## State Machine

`App.state` is one of: `'idle'` | `'running'`
- `idle` → `running`: user clicks Start
- `running` → `idle`: user clicks End or session completes

Phases within a session: `cyclic`, `hold-empty`, `hold-full`, `timed`, `rest`

## Testing

- Framework: Playwright
- Run: `npm test`
- Update visual snapshots: `npm run test:update`
- Tests in `tests/` — functional (`app.spec.js`) + visual (`visual.spec.js`)
- Visual snapshots stored in `tests/visual.spec.js-snapshots/`
- HTTP server auto-started by Playwright config (Python http.server on port 8000)

## Common Pitfalls

- The service worker caches aggressively in dev — use hard refresh or unregister
- `AudioManager` uses `window.AudioContext` — ensure the test/server context allows it
- Protocol strings are keyed as `protocol.{id}.phase.{index}.{field}` — adding a new locale means adding all keys

## What Not To Do

- Do NOT convert to a module system or build step without explicit request
- Do NOT add npm runtime dependencies (dev deps like Playwright are fine)
- Do NOT add emojis to the UI or comments to the code
- Do NOT change the monolithic `app.js` structure unless asked
- Do NOT remove `'use strict'`
