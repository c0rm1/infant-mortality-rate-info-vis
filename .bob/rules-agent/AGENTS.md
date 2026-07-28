# Agent Coding Rules

## Globals & Load Order
- `data.js` globals (`processedData`, `getRate`, `getInterpolatedRate`, etc.) must be available before any `app.js` code runs. Script order in `index.html` enforces this — do not reorder.
- All state (`currentYear`, `currentStat`, `pinnedCounties`, etc.) lives at module-level in `app.js` as plain `let`/`const`. No state management library.

## Data Access Patterns
- Always use `getInterpolatedRate(areaCode, year, statCode)` when displaying values — `getRate()` returns `null` for sparse years and many counties have gaps.
- When a TopoJSON feature maps to multiple CSO codes (Dublin, Cork, Tipperary, etc.), use `getAggregateValue(codes, year, statCode)` from `app.js` — it averages nulls correctly.
- The JSON-stat flat index formula is `si * 34 * 48 + yi * 48 + ai`; modify `processDataset()` in `data.js` if changing dataset dimensions.

## Rendering
- All chart SVGs are created imperatively with `d3.select(container).append('svg')` — clear the container first to avoid duplication on re-renders.
- The particle canvas (`#particle-canvas`) is positioned absolutely over the map SVG; `pointer-events: none` keeps it non-interactive.
- `updateMap()` recolours all `.county-path` elements; call it after any stat or year change.
- County hover/lock state is tracked via `hoveredCounty` (string name) and `lockedCounty` (string name) — not via D3 data binding.

## Known Bug
- `getTimeSeries()` in `data.js` (line 247) contains a typo: `processedData.byArea[areaData]` should be `processedData.byArea[areaCode]`. Function is currently broken.
