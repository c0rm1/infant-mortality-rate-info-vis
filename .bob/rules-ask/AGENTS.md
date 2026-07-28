# Ask Mode Documentation Context

## Where Things Actually Are
- Business logic and all chart drawing is in `Assignment 3/app.js` (1600+ lines, single file).
- Data transformation is entirely in `Assignment 3/data.js`; no separate data pipeline.
- Geographic boundaries are TopoJSON in `ireland-counties.json`; the object key is `counties` (not `features` or similar).

## Counterintuitive Structures
- The year slider range is **2011–2023** (HTML min/max) even though the dataset covers 1990–2023. Earlier years exist in `cso_data.json` but most counties only have data from ~2011 onwards; `updateYearSliderRange()` dynamically adjusts the slider based on active stats.
- `activeRates` (`app.js`) is an **array** — the UI supports additive multi-stat filtering, not just a single active stat. `currentStat` is a separate legacy variable still used in some render paths.
- Province codes in CSO data are single letters (`A`, `B`, `C`, `D`) stored as regular area codes alongside counties in the same `AREA_CODES` array.

## External Dependencies
- D3 v7 and topojson-client v3 loaded from jsDelivr CDN — no local copies. Offline development requires internet access or CDN substitution in `index.html`.
