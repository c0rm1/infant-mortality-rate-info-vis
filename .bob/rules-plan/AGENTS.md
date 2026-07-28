# Plan Mode Architecture Notes

## Architectural Constraints
- **No module system** — everything is browser globals. Any refactor toward ES modules requires adding `type="module"` to script tags and rewriting all cross-file references.
- `data.js` and `app.js` are tightly coupled through implicit globals: `processedData`, `rawDataset`, `AREA_CODES`, `AREA_LABELS`, `YEARS`, `STAT_INDICES`. A clean separation would need explicit parameter passing or a shared namespace object.
- The map SVG is fixed-size (460×560); the `d3.geoMercator().fitExtent()` call in `init()` sets projection once on load — the map does not respond to window resize.

## Data Boundary Complexity
- Some counties changed administrative boundaries during the data period (Tipperary split → merged). `TOPO_TO_CSO['Tipperary']` carries a `mergeYear: '2018'` flag but display logic does not currently use it — historical sub-county data silently averages across all three codes regardless of year.
- NUTS regions (`IE11`–`IE25`) are present in the dataset but have no geographic features in the TopoJSON file — they cannot be mapped without adding GeoJSON for NUTS boundaries.

## Performance Notes
- The particle animation (`initParticles`) runs `requestAnimationFrame` continuously; it must be cancelled (`cancelAnimationFrame(particleAnimId)`) before re-initialisation or when the map view is hidden.
- `renderPinnedBarChart()` redraws the entire SVG on every year-slider tick — fine for ≤10 pins but will degrade with more.
