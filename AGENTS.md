# AGENTS.md

This file provides guidance to agents when working with code in this repository.

## Project Overview

Static D3.js v7 + TopoJSON visualization of Irish infant mortality data (CSO VSA94). No build system, no package manager — pure HTML/CSS/JS loaded via a local Python HTTP server.

## Running the Application

**Must be served over HTTP** — `fetch()` calls fail if opened directly as a `file://` URL. No CORS headers are needed but a local server is required.

```bash
cd "Assignment 3"
python serve.py          # Starts at http://localhost:8000
```

Windows alternative: double-click `start-server.bat`.

There are no tests, no build steps, and no linting tools configured.

## File Structure

All source lives in `Assignment 3/`:

| File | Purpose |
|------|---------|
| `index.html` | Entry point; loads D3 + TopoJSON from CDN, then `data.js` → `app.js` |
| `data.js` | Data layer: fetches/parses CSO JSON-stat, exposes `getRate()`, `getInterpolatedRate()`, `getAllRatesForYear()` |
| `app.js` | All visualization logic: map rendering, event handlers, chart drawing |
| `cso_data.json` | Raw JSON-stat dataset (CSO VSA94); **must remain in the same directory as `index.html`** |
| `ireland-counties.json` | TopoJSON file; counties accessed via `topoData.objects.counties` |

## Critical Data Model

- `cso_data.json` is a **JSON-stat** flat array. Values are indexed as:  
  `value[statIndex * 34 * 48 + yearIndex * 48 + areaIndex]`  
  (8 stats × 34 years 1990–2023 × 48 areas).
- `data.js` exports globals: `processedData`, `getRate()`, `getInterpolatedRate()`, `getAllRatesForYear()`, `AREA_CODES`, `AREA_LABELS`, `YEARS`.
- **`data.js` must be loaded before `app.js`** (script order in `index.html` enforces this).

## Key Mappings (Non-Obvious)

- **TopoJSON county name → CSO code** is in `TOPO_TO_CSO` (`app.js`). Many counties map to **multiple** CSO sub-codes (e.g. Dublin → `['021','022','023','024']`); aggregate functions average across them.
- **Tipperary** has three codes (`170`, `171`, `172`) and a `mergeYear: '2018'` marker in `TOPO_TO_CSO` for historical boundary changes.
- Province letter codes (`A`=Leinster, `B`=Munster, `C`=Connacht, `D`=Ulster) are CSO conventions, not standard Irish abbreviations.
- NUTS region codes `IE11`–`IE25` are in the dataset but are **not rendered on the map** — only provinces and counties are shown.
- `VSA4C04` in `STAT_CODES` (`data.js` line 18) is a **typo** in the source data key — it should be `VSA94C04`. The correct key used for lookups in `STAT_INDICES` is `VSA94C04`.

## Code Style

- Vanilla ES6+ JavaScript; no modules (`import`/`export`) — all globals.
- `const` for config objects, `let` for mutable state; no `var`.
- D3 selections use chained method calls; DOM mutations outside D3 use `document.getElementById`.
- All chart-drawing functions (`drawPie`, `drawMiniHistogram`, `renderPinnedBarChart`) render inline SVG via D3 appended to DOM containers — no canvas except the particle animation overlay.
- `getInterpolatedRate()` fills nulls by averaging up to ±2 neighbouring years — use this instead of `getRate()` when null handling is needed.
