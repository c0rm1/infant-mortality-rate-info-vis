/**
 * Main application: D3.js map with TopoJSON, colorblind modes,
 * national default info panel, pinned bar chart grouped by year.
 */

let currentYear = 2011;
let currentStat = 'VSA94C02';
let currentViewMode = 'county';
let currentCBMode = 'normal';
let hoveredCounty = null;
let pinnedCounties = [];
let topoData = null;
let projection = null;
let pathGenerator = null;
let allFeatures = null;
let particles = [];
let particleAnimId = null;
let sliderMin = 2011, sliderMax = 2023;

// Color blind palettes: [hot, mid, cold]
const CB_PALETTES = {
  normal:       { hot: '#C0392B', mid: '#9E9E9E', cold: '#27AE60' },
  deuteranopia: { hot: '#D4A017', mid: '#9E9E9E', cold: '#3A0088' },
  protanopia:   { hot: '#CC0044', mid: '#9E9E9E', cold: '#00AA88' },
  greyscale:    { hot: '#222222', mid: '#999999', cold: '#cccccc' },
};

const TOPO_TO_CSO = {
  'Carlow':     { codes: ['010'], label: 'Carlow' },
  'Dublin':     { codes: ['021','022','023','024'], label: 'Dublin', subLabels: {'021':'Dublin City','022':'South Dublin','023':'Fingal','024':'Dún Laoghaire-Rathdown'} },
  'Kildare':    { codes: ['030'], label: 'Kildare' },
  'Kilkenny':   { codes: ['040'], label: 'Kilkenny' },
  'Laois':      { codes: ['050'], label: 'Laois' },
  'Longford':   { codes: ['060'], label: 'Longford' },
  'Louth':      { codes: ['070'], label: 'Louth' },
  'Meath':      { codes: ['080'], label: 'Meath' },
  'Offaly':     { codes: ['090'], label: 'Offaly' },
  'Westmeath':  { codes: ['100'], label: 'Westmeath' },
  'Wexford':    { codes: ['110'], label: 'Wexford' },
  'Wicklow':    { codes: ['120'], label: 'Wicklow' },
  'Clare':      { codes: ['130'], label: 'Clare' },
  'Cork':       { codes: ['141','142'], label: 'Cork', subLabels: {'141':'Cork City','142':'Cork County'} },
  'Kerry':      { codes: ['150'], label: 'Kerry' },
  'Limerick':   { codes: ['161','162'], label: 'Limerick', subLabels: {'161':'Limerick City','162':'Limerick County'} },
  'Tipperary':  { codes: ['170','171','172'], label: 'Tipperary', subLabels: {'170':'Tipperary','171':'North Tipperary','172':'South Tipperary'}, mergeYear: '2018' },
  'Waterford':  { codes: ['181','182'], label: 'Waterford', subLabels: {'181':'Waterford City','182':'Waterford County'} },
  'Galway':     { codes: ['191','192'], label: 'Galway', subLabels: {'191':'Galway City','192':'Galway County'} },
  'Leitrim':    { codes: ['200'], label: 'Leitrim' },
  'Mayo':       { codes: ['210'], label: 'Mayo' },
  'Roscommon':  { codes: ['220'], label: 'Roscommon' },
  'Sligo':      { codes: ['230'], label: 'Sligo' },
  'Cavan':      { codes: ['240'], label: 'Cavan' },
  'Donegal':    { codes: ['250'], label: 'Donegal' },
  'Monaghan':   { codes: ['260'], label: 'Monaghan' },
};

const NI_COUNTIES = ['Down','Antrim','Armagh','Derry','Tyrone','Fermanagh'];

const PROVINCE_MEMBERS = {
  'Leinster':        ['Carlow','Dublin','Kildare','Kilkenny','Laois','Longford','Louth','Meath','Offaly','Westmeath','Wexford','Wicklow'],
  'Munster':         ['Clare','Cork','Kerry','Limerick','Tipperary','Waterford'],
  'Connacht':        ['Galway','Leitrim','Mayo','Roscommon','Sligo'],
  'Ulster (part of)':['Cavan','Donegal','Monaghan']
};

const PROVINCE_CSO_CODES = { 'Leinster':'A','Munster':'B','Connacht':'C','Ulster (part of)':'D' };

const COUNTY_TO_PROVINCE = {};
for (const [prov, members] of Object.entries(PROVINCE_MEMBERS)) {
  for (const c of members) COUNTY_TO_PROVINCE[c] = prov;
}

const IRISH_NAMES = {
  'Carlow':'Ceatharlach','Dublin':'Baile Átha Cliath','Kildare':'Cill Dara',
  'Kilkenny':'Cill Chainnigh','Laois':'Laois','Longford':'An Longfort',
  'Louth':'Lú','Meath':'An Mhí','Offaly':'Uíbh Fhailí',
  'Westmeath':'An Iarmhí','Wexford':'Loch Garman','Wicklow':'Cill Mhantáin',
  'Clare':'An Clár','Cork':'Corcaigh','Kerry':'Ciarraí',
  'Limerick':'Luimneach','Tipperary':'Tiobraid Árann','Waterford':'Port Láirge',
  'Galway':'Gaillimh','Leitrim':'Liatroim','Mayo':'Maigh Eo',
  'Roscommon':'Ros Comáin','Sligo':'Sligeach','Cavan':'An Cabhán',
  'Donegal':'Dún na nGall','Monaghan':'Muineachán'
};

const COUNTY_COLORS = {
  'Carlow':['#006B3F','#C8102E'],'Dublin':['#0033A0','#87CEEB'],
  'Kildare':['#FFFFFF','#333333'],'Kilkenny':['#000000','#FFD700'],
  'Laois':['#0033A0','#FFFFFF'],'Longford':['#0033A0','#FFD700'],
  'Louth':['#C8102E','#FFFFFF'],'Meath':['#006B3F','#FFD700'],
  'Offaly':['#006B3F','#FFD700'],'Westmeath':['#800020','#FFFFFF'],
  'Wexford':['#800080','#FFD700'],'Wicklow':['#0033A0','#FFD700'],
  'Clare':['#FFD700','#0033A0'],'Cork':['#C8102E','#FFFFFF'],
  'Kerry':['#006B3F','#FFD700'],'Limerick':['#006B3F','#FFFFFF'],
  'Tipperary':['#0033A0','#FFD700'],'Waterford':['#0033A0','#FFFFFF'],
  'Galway':['#800020','#FFFFFF'],'Leitrim':['#006B3F','#FFD700'],
  'Mayo':['#006B3F','#C8102E'],'Roscommon':['#FFD700','#0033A0'],
  'Sligo':['#000000','#FFFFFF'],'Cavan':['#0033A0','#FFFFFF'],
  'Donegal':['#FFD700','#006B3F'],'Monaghan':['#FFFFFF','#0033A0'],
};

const COUNTY_FLAGS = {
  'Carlow':'https://upload.wikimedia.org/wikipedia/commons/thumb/0/07/IRL_county_Carlow_flag.svg/80px-IRL_county_Carlow_flag.svg.png',
  'Dublin':'https://upload.wikimedia.org/wikipedia/commons/thumb/9/9b/IRL_county_Dublin_flag.svg/80px-IRL_county_Dublin_flag.svg.png',
  'Kildare':'https://upload.wikimedia.org/wikipedia/commons/thumb/8/83/IRL_county_Kildare_flag.svg/80px-IRL_county_Kildare_flag.svg.png',
  'Kilkenny':'https://upload.wikimedia.org/wikipedia/commons/thumb/3/3e/IRL_county_Kilkenny_flag.svg/80px-IRL_county_Kilkenny_flag.svg.png',
  'Laois':'https://upload.wikimedia.org/wikipedia/commons/thumb/3/3e/IRL_county_Laois_flag.svg/80px-IRL_county_Laois_flag.svg.png',
  'Longford':'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c9/IRL_county_Longford_flag.svg/80px-IRL_county_Longford_flag.svg.png',
  'Louth':'https://upload.wikimedia.org/wikipedia/commons/thumb/3/3e/IRL_county_Louth_flag.svg/80px-IRL_county_Louth_flag.svg.png',
  'Meath':'https://upload.wikimedia.org/wikipedia/commons/thumb/4/4e/IRL_county_Meath_flag.svg/80px-IRL_county_Meath_flag.svg.png',
  'Offaly':'https://upload.wikimedia.org/wikipedia/commons/thumb/6/6c/IRL_county_Offaly_flag.svg/80px-IRL_county_Offaly_flag.svg.png',
  'Westmeath':'https://upload.wikimedia.org/wikipedia/commons/thumb/0/09/IRL_county_Westmeath_flag.svg/80px-IRL_county_Westmeath_flag.svg.png',
  'Wexford':'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c0/IRL_county_Wexford_flag.svg/80px-IRL_county_Wexford_flag.svg.png',
  'Wicklow':'https://upload.wikimedia.org/wikipedia/commons/thumb/5/5c/IRL_county_Wicklow_flag.svg/80px-IRL_county_Wicklow_flag.svg.png',
  'Clare':'https://upload.wikimedia.org/wikipedia/commons/thumb/1/1e/IRL_county_Clare_flag.svg/80px-IRL_county_Clare_flag.svg.png',
  'Cork':'https://upload.wikimedia.org/wikipedia/commons/thumb/1/18/IRL_county_Cork_flag.svg/80px-IRL_county_Cork_flag.svg.png',
  'Kerry':'https://upload.wikimedia.org/wikipedia/commons/thumb/7/7e/IRL_county_Kerry_flag.svg/80px-IRL_county_Kerry_flag.svg.png',
  'Limerick':'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c5/IRL_county_Limerick_flag.svg/80px-IRL_county_Limerick_flag.svg.png',
  'Tipperary':'https://upload.wikimedia.org/wikipedia/commons/thumb/6/60/IRL_county_Tipperary_flag.svg/80px-IRL_county_Tipperary_flag.svg.png',
  'Waterford':'https://upload.wikimedia.org/wikipedia/commons/thumb/0/0c/IRL_county_Waterford_flag.svg/80px-IRL_county_Waterford_flag.svg.png',
  'Galway':'https://upload.wikimedia.org/wikipedia/commons/thumb/7/78/IRL_county_Galway_flag.svg/80px-IRL_county_Galway_flag.svg.png',
  'Leitrim':'https://upload.wikimedia.org/wikipedia/commons/thumb/5/58/IRL_county_Leitrim_flag.svg/80px-IRL_county_Leitrim_flag.svg.png',
  'Mayo':'https://upload.wikimedia.org/wikipedia/commons/thumb/4/4b/IRL_county_Mayo_flag.svg/80px-IRL_county_Mayo_flag.svg.png',
  'Roscommon':'https://upload.wikimedia.org/wikipedia/commons/thumb/3/3e/IRL_county_Roscommon_flag.svg/80px-IRL_county_Roscommon_flag.svg.png',
  'Sligo':'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a1/IRL_county_Sligo_flag.svg/80px-IRL_county_Sligo_flag.svg.png',
  'Cavan':'https://upload.wikimedia.org/wikipedia/commons/thumb/2/21/IRL_county_Cavan_flag.svg/80px-IRL_county_Cavan_flag.svg.png',
  'Donegal':'https://upload.wikimedia.org/wikipedia/commons/thumb/f/f8/IRL_county_Donegal_flag.svg/80px-IRL_county_Donegal_flag.svg.png',
  'Monaghan':'https://upload.wikimedia.org/wikipedia/commons/thumb/0/09/IRL_county_Monaghan_flag.svg/80px-IRL_county_Monaghan_flag.svg.png',
};

const RATE_STATS = ['VSA94C02','VSA94C04','VSA94C06','VSA94C08'];
const RATE_SHORT = { 'VSA94C02':'Infant','VSA94C04':'Neonatal','VSA94C06':'Stillbirths','VSA94C08':'Perinatal' };
const STAT_LABELS = { 'VSA94C02':'Infant Mortality Rate','VSA94C04':'Neonatal Mortality Rate','VSA94C06':'Stillbirths Rate','VSA94C08':'Perinatal Mortality Rate' };
const PIE_COLORS = ['#1B3A6B','#E8720C','#2E8B57','#9B59B6'];

// County registration plates mapping - actual Irish license plates
const COUNTY_REG_PLATES = {
  'Carlow':'CW','Dublin City':'D','South Dublin':'D','Fingal':'D','Dun Laoghaire-Rathdown':'D',
  'Kildare':'KE','Kilkenny':'KK','Laois':'LS','Longford':'LD','Louth':'LH','Meath':'MH',
  'Offaly':'OY','Westmeath':'WH','Wexford':'WX','Wicklow':'WW',
  'Clare':'CE','Cork City':'C','Cork County':'C','Kerry':'KY','Limerick City':'L','Limerick County':'L',
  'Tipperary':'TS','North Tipperary':'TS','South Tipperary':'TS','Waterford City':'WD','Waterford County':'WD',
  'Galway City':'G','Galway County':'G','Leitrim':'LM','Mayo':'MO','Roscommon':'RN','Sligo':'SO',
  'Cavan':'CN','Donegal':'DL','Monaghan':'MN'
};

document.addEventListener('DOMContentLoaded', init);

function init() {
  const svg = d3.select('#ireland-map');
  svg.append('text').attr('x',230).attr('y',280)
    .attr('text-anchor','middle').attr('fill','#888').attr('font-size',14)
    .text('Loading data...');

  Promise.all([
    fetchCSOData(), d3.json('ireland-counties.json')
  ]).then(([csoResult, topoResult]) => {
    console.log('Data loaded successfully:', { csoResult: !!csoResult, topoResult: !!topoResult });

  if (!csoResult) {
    console.error('CSO data is null or undefined');
    svg.select('text').text('Failed to load CSO data.');
    return;
  }
  topoData = topoResult;

  const counties = topojson.feature(topoData, topoData.objects.counties);
  allFeatures = counties.features;
  const roiFeatures = allFeatures.filter(f => !NI_COUNTIES.includes(f.id));
  const niFeatures  = allFeatures.filter(f =>  NI_COUNTIES.includes(f.id));

  const width = 460, height = 560;
  svg.attr('width', width).attr('height', height);
  // Better centering using fitExtent with padding
  const padding = 20;
  projection = d3.geoMercator().fitExtent([[padding, padding], [width - padding, height - padding]], { type:'FeatureCollection', features:allFeatures });
  pathGenerator = d3.geoPath().projection(projection);

  // Stat buttons - additive filtering
  d3.selectAll('.stat-btn').on('click', function() {
    const statCode = this.dataset.stat;
    toggleRate(statCode);
    
    // Update button active states
    const isActive = activeRates.includes(statCode);
    d3.select(this).classed('active', isActive);
    
    updateYearSliderRange();
  });

  // Colorblind mode buttons
  d3.selectAll('.cb-btn').on('click', function() {
    d3.selectAll('.cb-btn').classed('active', false);
    d3.select(this).classed('active', true);
    currentCBMode = this.dataset.cb;
    updateLegendBar();
    updateMap();
    refreshInfoPanel();
  });

  // Year slider
  const slider = document.getElementById('year-slider');
  slider.addEventListener('input', function() {
    currentYear = +this.value;
    d3.select('#year-label').text(currentYear);
    updateMap();
    refreshInfoPanel();
    renderPinnedBarChart();
  });

  // Arrow keys for year
  document.addEventListener('keydown', function(e) {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'BUTTON') return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      const delta = e.key === 'ArrowLeft' ? -1 : 1;
      const newYear = currentYear + delta;
      if (newYear >= sliderMin && newYear <= sliderMax) {
        currentYear = newYear;
        slider.value = currentYear;
        d3.select('#year-label').text(currentYear);
        updateMap();
        refreshInfoPanel();
        renderPinnedBarChart();
      }
    }
  });

  d3.select('#clear-pinned').on('click', () => {
    pinnedCounties = [];
    renderPinnedBarChart();
    updatePinnedHighlights();
    
    // Also clear locked county from left panel
    if (lockedCounty) {
      lockedCounty = null;
      d3.selectAll('.county-path').classed('locked', false);
      refreshInfoPanel();
    }
  });

  // Scatter plot button
  document.getElementById('scatter-plot-btn').addEventListener('click', openScatterPlot);
  document.getElementById('close-scatter-modal').addEventListener('click', closeScatterPlot);
  
  // Close modal on background click
  document.getElementById('scatter-plot-modal').addEventListener('click', function(e) {
    if (e.target === this) closeScatterPlot();
  });

  buildMap(svg, roiFeatures, niFeatures);
  updateLegendBar();  // Ensure border colors are set correctly
  updateYearSliderRange();
  updateMap();
  showNationalInfo();
  initParticles();
  }).catch(err => {
    console.error('Error loading data:', err);
    console.error('Error details:', err.message, err.stack);
    svg.select('text').text('Error loading data. Check console for details.');
  });
}

// ─── Legend bar ───

function updateLegendBar() {
  const p = CB_PALETTES[currentCBMode];
  document.getElementById('legend-bar').style.background =
    `linear-gradient(to bottom, ${p.hot}, ${p.mid}, ${p.cold})`;
  
  // Update border colors based on colorblind mode
  let borderColor = '#b8960f'; // default gold
  if (currentCBMode === 'normal' || currentCBMode === 'protanopia') {
    borderColor = '#c0c0c0'; // silver
  }
  
  // Update all border elements
  d3.selectAll('.outer-border, .province-border, .internal-border')
    .attr('stroke', borderColor);
}

// ─── Year slider range ───

function updateYearSliderRange() {
  let mn = 2023, mx = 1990;
  for (const info of Object.values(TOPO_TO_CSO)) {
    for (const year of YEARS) {
      for (const code of info.codes) {
        if (getRate(code, year, currentStat) !== null) {
          if (year < mn) mn = year;
          if (year > mx) mx = year;
        }
      }
    }
  }
  sliderMin = mn; sliderMax = mx;
  const slider = document.getElementById('year-slider');
  slider.min = mn; slider.max = mx;
  if (currentYear < mn) currentYear = mn;
  if (currentYear > mx) currentYear = mx;
  slider.value = currentYear;
  d3.select('#year-label').text(currentYear);
  d3.select('#year-range-hint').text(`(${mn}\u2013${mx})`);
}

function getActiveStatLabel() { return STAT_LABELS[currentStat] || currentStat; }

// ─── Build map ───

function buildMap(svg, roiFeatures, niFeatures) {
  svg.selectAll('*').remove();

  svg.append('g').attr('class','ni-counties')
    .selectAll('path').data(niFeatures).enter().append('path')
    .attr('d', pathGenerator).attr('class','ni-path');

  svg.append('g').attr('class','counties-fill')
    .selectAll('path').data(roiFeatures).enter().append('path')
    .attr('d', pathGenerator).attr('class','county-path')
    .attr('data-county', d => d.id)
    .on('mouseenter', onCountyHover)
    .on('mouseleave', onCountyLeave)
    .on('click', onCountyClick);

  // Set initial border color based on current colorblind mode
  let borderColor = '#b8960f'; // default gold
  if (currentCBMode === 'normal' || currentCBMode === 'protanopia') {
    borderColor = '#c0c0c0'; // silver
  }

  svg.append('g').attr('class','internal-borders')
    .selectAll('path').data(roiFeatures).enter().append('path')
    .attr('d', pathGenerator).attr('class','internal-border')
    .attr('pointer-events','none')
    .attr('stroke', borderColor);

  const pg = svg.append('g').attr('class','province-borders');
  for (const [pn, members] of Object.entries(PROVINCE_MEMBERS)) {
    const geoms = topoData.objects.counties.geometries.filter(g => members.includes(g.id));
    if (geoms.length > 0) {
      pg.append('path').datum(topojson.merge(topoData, geoms))
        .attr('d', pathGenerator).attr('class','province-border')
        .attr('pointer-events','none')
        .attr('stroke', borderColor);
    }
  }

  const allROI = Object.values(PROVINCE_MEMBERS).flat();
  const roiGeoms = topoData.objects.counties.geometries.filter(g => allROI.includes(g.id));
  svg.append('path').datum(topojson.merge(topoData, roiGeoms))
    .attr('d', pathGenerator).attr('class','outer-border')
    .attr('pointer-events','none')
    .attr('stroke', borderColor);

  svg.append('g').attr('class','county-labels')
    .selectAll('text').data(roiFeatures).enter().append('text')
    .attr('class','region-label')
    .attr('x', d => pathGenerator.centroid(d)[0])
    .attr('y', d => pathGenerator.centroid(d)[1])
    .text(d => getShortLabel(d.id))
    .attr('pointer-events','none');
}

// ─── Update map colors ───

function updateMap() {
  const valueMap = {};
  for (const topoId of Object.keys(TOPO_TO_CSO)) {
    if (activeRates.length === 0) {
      // Total rate mode - use interpolated total rate
      if (topoId === 'Tipperary') {
        // For Tipperary, calculate total across all codes
        valueMap[topoId] = getTipperaryTotalRate(currentYear);
      } else {
        valueMap[topoId] = getTotalRate(TOPO_TO_CSO[topoId].codes[0], currentYear);
      }
    } else if (activeRates.length > 1) {
      valueMap[topoId] = getCombinedRate(TOPO_TO_CSO[topoId].codes[0], currentYear);
    } else if (activeRates.length === 1) {
      valueMap[topoId] = getAggregateValue(TOPO_TO_CSO[topoId].codes, currentYear, activeRates[0]);
    } else {
      valueMap[topoId] = getAggregateValue(TOPO_TO_CSO[topoId].codes, currentYear, currentStat);
    }
  }

  const colorVals = Object.values(valueMap).filter(v => v !== null);
  const minVal = colorVals.length ? Math.min(...colorVals) : 0;
  const maxVal = colorVals.length ? Math.max(...colorVals) : 10;

  d3.selectAll('.county-path').each(function() {
    const el = d3.select(this);
    const name = el.attr('data-county');
    const val = valueMap[name];
    const hasData = val !== null;
    el.classed('no-data', !hasData);
    if (hasData) {
      el.attr('fill', getMortalityColor(val, minVal, maxVal));
    } else {
      // Set color for counties without data
      el.attr('fill', getMortalityColor(null, minVal, maxVal));
    }
    el.attr('data-value', hasData ? val.toFixed(1) : 'No data');
  });

  d3.select('#legend-min').text(minVal.toFixed(1));
  d3.select('#legend-max').text(maxVal.toFixed(1));
}

// ─── Helpers ───

function getAggregateValue(codes, year, statCode) {
  let vals = [];
  for (const c of codes) { const v = getRate(c, year, statCode); if (v !== null) vals.push(v); }
  return vals.length === 0 ? null : vals.reduce((a,b)=>a+b,0) / vals.length;
}

function getShortLabel(name) {
  const s = { 'Dún Laoghaire-Rathdown':'DLR','Tipperary':'Tipp.','Roscommon':'Rosc.','Westmeath':'W.meath','Monaghan':'Mon.' };
  return s[name] || name;
}

function getMortalityColor(val, minVal, maxVal) {
  if (val === null || val === undefined) {
    // In greyscale mode, make counties without data red
    return currentCBMode === 'greyscale' ? '#cc0000' : '#1a1a1a';
  }
  const p = CB_PALETTES[currentCBMode];
  const mid = (minVal + maxVal) / 2;
  if (val <= mid) return d3.interpolateRgb(p.cold, p.mid)((val - minVal) / (mid - minVal || 1));
  return d3.interpolateRgb(p.mid, p.hot)((val - mid) / (maxVal - mid || 1));
}

// ─── Info panel — shows national when nothing hovered ───

function refreshInfoPanel() {
  if (lockedCounty) {
    buildCountyInfo(lockedCounty);
  } else if (hoveredCounty) {
    buildCountyInfo(hoveredCounty);
  } else {
    showNationalInfo();
  }
}

function showNationalInfo() {
  const flagEl = document.getElementById('hover-flag');
  flagEl.classList.add('hidden');
  document.getElementById('hover-name').textContent = 'Ireland — National';
  document.getElementById('hover-irish').textContent = 'Éire';
  document.getElementById('hover-province').innerHTML = '';

  // All 4 rates at national level
  const ratesEl = document.getElementById('hover-rates');
  ratesEl.innerHTML = '';
  for (const stat of RATE_STATS) {
    const val = getRate('-', currentYear, stat);
    const row = document.createElement('div');
    row.className = 'hover-rate-row' + (stat === currentStat ? ' active' : '');
    row.innerHTML = `<span class="hover-rate-label">${RATE_SHORT[stat]}</span>
      <span class="hover-rate-val">${val !== null ? val.toFixed(1) : 'N/A'}</span>`;
    ratesEl.appendChild(row);
  }

  // Pie chart — national level
  buildPieChart('-');

  // Provincial rates
  buildProvRates();

  // Histogram — national time series
  buildHistogram('-');

  // No subregions at national level
  document.getElementById('hover-subregions').innerHTML = '';
  document.getElementById('hover-hint').textContent = lockedCounty ? 'Click county to unlock · Also pinned for bar chart' : 'Hover a county for local data · Click to lock county & pin for bar chart';
}

function buildCountyInfo(name) {
  const info = TOPO_TO_CSO[name];
  if (!info) return;

  const flagUrl = COUNTY_FLAGS[name] || '';
  const flagEl = document.getElementById('hover-flag');
  if (flagUrl) { flagEl.src = flagUrl; flagEl.alt = name; flagEl.classList.remove('hidden'); }
  else { flagEl.classList.add('hidden'); }

  document.getElementById('hover-name').textContent = name;
  document.getElementById('hover-irish').textContent = IRISH_NAMES[name] || '';

  const prov = COUNTY_TO_PROVINCE[name] || '';
  const provCode = prov ? PROVINCE_CSO_CODES[prov] : null;
  let provHtml = prov ? `<strong>${prov}</strong>` : '';
  if (provCode) {
    const pr = getRate(provCode, currentYear, currentStat);
    if (pr !== null) provHtml += ` — ${getActiveStatLabel()}: ${pr.toFixed(1)}`;
  }
  document.getElementById('hover-province').innerHTML = provHtml;

  // All 4 rates
  const ratesEl = document.getElementById('hover-rates');
  ratesEl.innerHTML = '';
  for (const stat of RATE_STATS) {
    const val = getAggregateValue(info.codes, currentYear, stat);
    const row = document.createElement('div');
    row.className = 'hover-rate-row' + (stat === currentStat ? ' active' : '');
    row.innerHTML = `<span class="hover-rate-label">${RATE_SHORT[stat]}</span>
      <span class="hover-rate-val">${val !== null ? val.toFixed(1) : 'N/A'}</span>`;
    ratesEl.appendChild(row);
  }

  // Pie chart for county
  buildPieChartCounty(name);

  // No provincial breakdown for county
  document.getElementById('hover-prov-rates').innerHTML = '';

  // Histogram for county
  buildHistogramCounty(name);

  // Subregions
  buildHoverSubregions(name, info);

  document.getElementById('hover-hint').textContent = lockedCounty ? 'Click to unlock · Also pinned for bar chart' : 'Click to lock county & pin for bar chart';
}

// ─── Pie chart ───

function buildPieChart(areaCode) {
  const container = document.getElementById('hover-pie-container');
  container.innerHTML = '';
  const numStats = ['VSA94C01','VSA94C03','VSA94C05','VSA94C07'];
  const numLabels = ['Infant','Neonatal','Stillbirths','Perinatal'];
  const values = numStats.map(s => {
    const v = getRate(areaCode, currentYear, s);
    return v !== null ? v : 0;
  });
  drawPie(container, values, numLabels);
}

function buildPieChartCounty(name) {
  const container = document.getElementById('hover-pie-container');
  container.innerHTML = '';
  const numStats = ['VSA94C01','VSA94C03','VSA94C05','VSA94C07'];
  const numLabels = ['Infant','Neonatal','Stillbirths','Perinatal'];
  const info = TOPO_TO_CSO[name];
  if (!info) return;
  const values = numStats.map(s => {
    let total = 0, found = false;
    for (const code of info.codes) {
      const v = getRate(code, currentYear, s);
      if (v !== null) { total += v; found = true; }
    }
    return found ? total : 0;
  });
  drawPie(container, values, numLabels);
}

function drawPie(container, values, labels) {
  const sum = values.reduce((a,b)=>a+b,0);
  if (sum === 0) return;

  // Create wrapper for side-by-side layout
  const wrapper = d3.select(container).append('div')
    .style('display','flex').style('align-items','center').style('gap','8px');
  
  const size = 80, r = 34;
  const svg = wrapper.append('svg').attr('width', size).attr('height', size);
  const g = svg.append('g').attr('transform', `translate(${size/2},${size/2})`);
  const pie = d3.pie().value(d=>d).sort(null);
  const arc = d3.arc().innerRadius(12).outerRadius(r);

  pie(values).forEach((a, i) => {
    if (values[i] === 0) return;
    g.append('path').attr('d', arc(a))
      .attr('fill', PIE_COLORS[i]).attr('stroke','#fff').attr('stroke-width',1)
      .style('cursor', 'pointer')
      .on('click', function() {
        // Map pie section to corresponding rate statistic
        const rateStat = RATE_STATS[i]; // VSA94C02, VSA94C04, VSA94C06, VSA94C08
        changeToStat(rateStat);
      });
  });

  // Single column legend
  const leg = wrapper.append('div')
    .style('display','flex').style('flex-direction','column').style('gap','1px');
  labels.forEach((l,i) => {
    if (values[i] === 0) return;
    const pct = ((values[i]/sum)*100).toFixed(0);
    leg.append('div').style('font-size','0.58rem').style('color','#555')
      .html(`<span style="display:inline-block;width:7px;height:7px;border-radius:2px;background:${PIE_COLORS[i]};margin-right:2px;vertical-align:middle;"></span>${l} ${pct}%`);
  });
}

// ─── Provincial rates (national view only) ───

function buildProvRates() {
  const el = document.getElementById('hover-prov-rates');
  el.innerHTML = '';
  const title = document.createElement('div');
  title.className = 'hover-prov-title';
  title.textContent = 'Provincial Rates';
  el.appendChild(title);

  for (const [provName, provCode] of Object.entries(PROVINCE_CSO_CODES)) {
    const val = getRate(provCode, currentYear, currentStat);
    const row = document.createElement('div');
    row.className = 'hover-prov-row';
    row.innerHTML = `<span class="hover-prov-name">${provName}</span>
      <span class="hover-prov-val">${val !== null ? val.toFixed(1) : 'N/A'}</span>`;
    el.appendChild(row);
  }
}

// ─── Histogram (time series bar chart) ───

function buildHistogram(areaCode) {
  const container = document.getElementById('hover-histogram');
  container.innerHTML = '';
  const series = [];
  for (const year of YEARS) {
    const v = getRate(areaCode, year, currentStat);
    if (v !== null) series.push({ year, value: v });
  }
  if (series.length < 2) return;
  drawMiniHistogram(container, series, getActiveStatLabel());
}

function buildHistogramCounty(name) {
  const container = document.getElementById('hover-histogram');
  container.innerHTML = '';
  const info = TOPO_TO_CSO[name];
  if (!info) return;
  const series = [];
  for (const year of YEARS) {
    const v = getAggregateValue(info.codes, year, currentStat);
    if (v !== null) series.push({ year, value: v });
  }
  if (series.length < 2) return;
  drawMiniHistogram(container, series, `${name} — ${getActiveStatLabel()}`);
}

function drawMiniHistogram(container, series, title) {
  const w = 220, h = 70, mt = 10, mb = 14, ml = 24, mr = 4;
  const pw = w - ml - mr, ph = h - mt - mb;

  const svg = d3.select(container).append('svg').attr('width', w).attr('height', h);
  const g = svg.append('g').attr('transform', `translate(${ml},${mt})`);

  const xScale = d3.scaleBand().domain(series.map(d=>d.year)).range([0, pw]).padding(0.15);
  const yMax = d3.max(series, d=>d.value) * 1.1;
  const yScale = d3.scaleLinear().domain([0, yMax]).range([ph, 0]);

  const p = CB_PALETTES[currentCBMode];

  series.forEach(d => {
    const barH = ph - yScale(d.value);
    g.append('rect')
      .attr('x', xScale(d.year)).attr('y', yScale(d.value))
      .attr('width', xScale.bandwidth()).attr('height', barH)
      .attr('rx', 1)
      .attr('fill', d.year === currentYear ? p.hot : p.cold)
      .attr('opacity', d.year === currentYear ? 1 : 0.5)
      .style('cursor', 'pointer')
      .on('click', function() {
        changeToYear(d.year);
      });
  });

  // Y axis
  g.append('line').attr('x1',0).attr('y1',0).attr('x2',0).attr('y2',ph)
    .attr('stroke','#ccc').attr('stroke-width',0.5);
  [0, yMax/2, yMax].forEach(v => {
    g.append('text').attr('x',-3).attr('y',yScale(v)+3)
      .attr('text-anchor','end').attr('font-size','6px').attr('fill','#888')
      .text(v.toFixed(0));
  });

  // X axis labels (sparse)
  const step = Math.max(1, Math.floor(series.length / 6));
  series.forEach((d, i) => {
    if (i % step === 0 || d.year === currentYear) {
      g.append('text').attr('x', xScale(d.year) + xScale.bandwidth()/2)
        .attr('y', ph + 10).attr('text-anchor','middle')
        .attr('font-size', d.year === currentYear ? '6.5px' : '5.5px')
        .attr('font-weight', d.year === currentYear ? '700' : '400')
        .attr('fill', d.year === currentYear ? '#1a5632' : '#888')
        .text(d.year);
    }
  });
}

// ─── Subregions ───

function buildHoverSubregions(name, info) {
  const container = document.getElementById('hover-subregions');
  container.innerHTML = '';
  if (!info.subLabels || Object.keys(info.subLabels).length <= 1) return;

  // Handle Tipperary special case - show subregions only before 2018
  if (name === 'Tipperary' && info.mergeYear) {
    const mergeYear = parseInt(info.mergeYear);
    const currentYearNum = parseInt(currentYear);
    
    if (currentYearNum >= mergeYear) {
      // After 2018, don't show subregions for Tipperary
      return;
    }
    
    // Before 2018, show only North and South Tipperary (exclude the main Tipperary code)
    const natVals = [];
    for (const tinfo of Object.values(TOPO_TO_CSO)) {
      const v = getAggregateValue(tinfo.codes, currentYear, currentStat);
      if (v !== null) natVals.push(v);
    }
    const natMin = natVals.length ? Math.min(...natVals) : 0;
    const natMax = natVals.length ? Math.max(...natVals) : 10;

    const t = document.createElement('div');
    t.className = 'hover-sub-title';
    t.textContent = 'Sub-regions';
    container.appendChild(t);

    // Show only North (171) and South (172) Tipperary
    const tipperarySubs = {'171':'North Tipperary','172':'South Tipperary'};
    for (const [code, label] of Object.entries(tipperarySubs)) {
      const v = getRate(code, currentYear, currentStat);
      const row = document.createElement('div');
      row.className = 'hover-sub-row';
      const color = v !== null ? getMortalityColor(v, natMin, natMax) : '#1a1a1a';
      row.innerHTML = `<div class="hover-sub-swatch" style="background:${color}"></div>
        <span class="hover-sub-name">${label}</span>
        <span class="hover-sub-val">${v !== null ? v.toFixed(1) : 'N/A'}</span>`;
      container.appendChild(row);
    }
    return;
  }

  // Normal subregion display for other counties
  const natVals = [];
  for (const tinfo of Object.values(TOPO_TO_CSO)) {
    const v = getAggregateValue(tinfo.codes, currentYear, currentStat);
    if (v !== null) natVals.push(v);
  }
  const natMin = natVals.length ? Math.min(...natVals) : 0;
  const natMax = natVals.length ? Math.max(...natVals) : 10;

  const t = document.createElement('div');
  t.className = 'hover-sub-title';
  t.textContent = 'Sub-regions';
  container.appendChild(t);

  for (const [code, label] of Object.entries(info.subLabels)) {
    const v = getRate(code, currentYear, currentStat);
    const row = document.createElement('div');
    row.className = 'hover-sub-row';
    const color = v !== null ? getMortalityColor(v, natMin, natMax) : '#1a1a1a';
    row.innerHTML = `<div class="hover-sub-swatch" style="background:${color}"></div>
      <span class="hover-sub-name">${label}</span>
      <span class="hover-sub-val">${v !== null ? v.toFixed(1) : 'N/A'}</span>`;
    container.appendChild(row);
  }
}

// ─── Hover ───

function onCountyHover(event, d) {
  d3.select(this).classed('hovered', true).raise();
  hoveredCounty = d3.select(this).attr('data-county');
  // Only update panel if no county is locked
  if (!lockedCounty) {
    buildCountyInfo(hoveredCounty);
  }
}

function onCountyLeave() {
  d3.select(this).classed('hovered', false);
  hoveredCounty = null;
  // Only revert to national if no county is locked
  if (!lockedCounty) {
    showNationalInfo();
  }
}

// ─── Click → Lock County in Left Panel + Pin for Bar Chart ───

let lockedCounty = null;

function onCountyClick(event, d) {
  const el = d3.select(this);
  if (el.classed('no-data')) return;
  
  const countyName = el.attr('data-county');
  
  if (lockedCounty === countyName) {
    // Deselect if clicking the same county
    lockedCounty = null;
    d3.selectAll('.county-path').classed('locked', false);
    refreshInfoPanel();
  } else {
    // Lock the new county
    lockedCounty = countyName;
    d3.selectAll('.county-path').classed('locked', false);
    el.classed('locked', true);
    buildCountyInfo(countyName);
  }
  
  // Also pin for bar chart (original functionality)
  togglePin(countyName);
}

function togglePin(name) {
  const idx = pinnedCounties.indexOf(name);
  if (idx >= 0) { pinnedCounties.splice(idx, 1); }
  else { if (pinnedCounties.length >= 3) pinnedCounties.shift(); pinnedCounties.push(name); }
  renderPinnedBarChart();
  updatePinnedHighlights();
}

function updatePinnedHighlights() {
  d3.selectAll('.county-path').classed('pinned-highlight', false);
  for (const n of pinnedCounties) d3.select(`.county-path[data-county="${n}"]`).classed('pinned-highlight', true);
}


// ─── Pinned bar chart — bars go right to left, vertical scrolling ───

function renderPinnedBarChart() {
  const panel = document.getElementById('pinned-bar-panel');
  const chartEl = document.getElementById('pinned-bar-chart');
  chartEl.innerHTML = '';

  if (pinnedCounties.length === 0) { panel.classList.add('hidden'); return; }
  panel.classList.remove('hidden');

  // Update header with county names and rate
  const titleEl = document.querySelector('.pinned-bar-title');
  const rateLabel = getActiveStatLabel();
  if (pinnedCounties.length === 1) {
    titleEl.innerHTML = `${pinnedCounties[0]}<br><small style="font-weight:400;font-size:0.6rem;color:#666">${rateLabel}</small>`;
  } else if (pinnedCounties.length === 2) {
    titleEl.innerHTML = `${pinnedCounties[0]} vs ${pinnedCounties[1]}<br><small style="font-weight:400;font-size:0.6rem;color:#666">${rateLabel}</small>`;
  } else if (pinnedCounties.length === 3) {
    titleEl.innerHTML = `${pinnedCounties[0]}, ${pinnedCounties[1]}, ${pinnedCounties[2]}<br><small style="font-weight:400;font-size:0.6rem;color:#666">${rateLabel}</small>`;
  } else {
    titleEl.innerHTML = `${pinnedCounties.slice(0, 3).join(', ')}<br><small style="font-weight:400;font-size:0.6rem;color:#666">${rateLabel}</small>`;
  }

  // Build all available years from slider range
  const allYears = [];
  for (let y = sliderMin; y <= sliderMax; y++) allYears.push(y);

  const nC = pinnedCounties.length;
  const nY = allYears.length;
  const barH = 10;
  const barGap = 2;
  const yearRowH = (nC + 1) * (barH + barGap);  // +1 for national average bar
  const yearGap = 8;
  const labelW = 6;  // minimal right margin (no year labels)
  const leftLabelW = 35;  // width for year labels on left
  const barMaxW = 220;  // increased bar width since no right labels
  const marginLeft = leftLabelW + 6;
  const marginTop = 4;  // reduced since no legend
  const marginRight = labelW;
  const marginBottom = 4;

  const totalW = marginLeft + barMaxW + marginRight;
  const totalH = marginTop + nY * (yearRowH + yearGap) + marginBottom;

  // Collect all values for scale
  let allVals = [];
  const natAvgs = {};
  for (const y of allYears) {
    const nv = getRate('-', y, currentStat);
    natAvgs[y] = nv;
    if (nv !== null) allVals.push(nv);
  }
  for (const name of pinnedCounties) {
    for (const y of allYears) {
      const v = getAggregateValue(TOPO_TO_CSO[name].codes, y, currentStat);
      if (v !== null) allVals.push(v);
    }
  }

  const maxVal = allVals.length ? Math.max(...allVals) * 1.15 : 10;
  // Bars go from RIGHT to LEFT: 0 is at right edge, values increase to the left
  const barScale = d3.scaleLinear().domain([0, maxVal]).range([0, barMaxW]);

  const svg = d3.select(chartEl).append('svg').attr('width', totalW).attr('height', totalH);
  const defs = svg.append('defs');

  const g = svg.append('g').attr('transform', `translate(${marginLeft},${marginTop})`);

  allYears.forEach((y, yi) => {
    const rowY = yi * (yearRowH + yearGap);
    const isCurrent = y === currentYear;

    // Highlight background for current year
    if (isCurrent) {
      g.append('rect')
        .attr('x', 0).attr('y', rowY - 2)
        .attr('width', barMaxW + labelW + 6).attr('height', yearRowH + 4)
        .attr('rx', 4).attr('fill','#e8f5e9').attr('stroke','#1a5632')
        .attr('stroke-width', 0.8).attr('opacity', 0.7);
    }

    // Year label on left (Y axis) - more prominent
    g.append('text')
      .attr('x', -5).attr('y', rowY + yearRowH / 2)
      .attr('text-anchor','end').attr('dominant-baseline','central')
      .attr('font-size', isCurrent ? '10px' : '9px')
      .attr('font-weight', isCurrent ? '700' : '600')
      .attr('fill', isCurrent ? '#1a5632' : '#333')
      .text(y);

    // National average bar (black)
    const natVal = natAvgs[y];
    if (natVal !== null) {
      const natBw = barScale(natVal);
      const natBx = barMaxW - natBw;  // bar starts from right edge
      const natBy = rowY + nC * (barH + barGap);  // place after county bars
      
      g.append('rect')
        .attr('x', natBx).attr('y', natBy)
        .attr('width', natBw).attr('height', barH)
        .attr('rx', 2).attr('fill', '#000')
        .attr('opacity', isCurrent ? 1 : 0.7);
      
      // "National Average" text inside bar (white, if it fits)
      if (natBw > 50) {
        g.append('text')
          .attr('x', natBx + natBw / 2).attr('y', natBy + barH / 2)
          .attr('text-anchor','middle').attr('dominant-baseline','central')
          .attr('font-size','5.5px').attr('fill','#fff').attr('font-weight','600')
          .text('National Average');
      }
      
      // Value label for national average - always outside on left in black
      if (natBw > 0) {
        g.append('text')
          .attr('x', natBx - 2).attr('y', natBy + barH / 2)
          .attr('text-anchor','end').attr('dominant-baseline','central')
          .attr('font-size','6.5px').attr('fill','#000').attr('font-weight','600')
          .text(natVal.toFixed(1));
      }
    }

    // Bars for each pinned county — go from RIGHT to LEFT
    pinnedCounties.forEach((name, ci) => {
      const colors = COUNTY_COLORS[name] || ['#666','#ccc'];
      const val = getAggregateValue(TOPO_TO_CSO[name].codes, y, currentStat);
      const by = rowY + ci * (barH + barGap);

      if (val !== null) {
        const bw = barScale(val);
        const bx = barMaxW - bw;  // bar starts from right edge

        const gradId = `hgrad-${yi}-${ci}`;
        const grad = defs.append('linearGradient').attr('id', gradId)
          .attr('x1','1').attr('y1','0').attr('x2','0').attr('y2','0');  // gradient right-to-left
        grad.append('stop').attr('offset','0%').attr('stop-color', colors[0]);
        grad.append('stop').attr('offset','100%').attr('stop-color', colors[1]);

        g.append('rect')
          .attr('x', bx).attr('y', by)
          .attr('width', bw).attr('height', barH)
          .attr('rx', 2).attr('fill', `url(#${gradId})`)
          .attr('opacity', isCurrent ? 1 : 0.7);

        // Check if colors include white for special handling
        const hasWhite = colors[0] === '#fff' || colors[0] === '#ffffff' || 
                         colors[1] === '#fff' || colors[1] === '#ffffff';

        // Value label - always outside on left in black
        if (bw > 0) {
          g.append('text')
            .attr('x', bx - 2).attr('y', by + barH / 2)
            .attr('text-anchor','end').attr('dominant-baseline','central')
            .attr('font-size','6.5px').attr('fill','#000').attr('font-weight','600')
            .text(val.toFixed(1));
        }
      }
    });
  });

  // Scroll to show current year in view
  const scrollEl = document.getElementById('pinned-bar-panel');
  if (scrollEl) {
    const curIdx = allYears.indexOf(currentYear);
    if (curIdx >= 0) {
      const targetY = curIdx * (yearRowH + yearGap) - scrollEl.clientHeight / 2 + yearRowH / 2;
      scrollEl.scrollTop = Math.max(0, targetY);
    }
  }
}

// ─── Stat Change Function ───

function changeToStat(statCode) {
  // Update active stat button
  d3.selectAll('.stat-btn').classed('active', false);
  d3.select(`.stat-btn[data-stat="${statCode}"]`).classed('active', true);
  
  // Update current stat and refresh
  currentStat = statCode;
  updateYearSliderRange();
  updateMap();
  refreshInfoPanel();
  renderPinnedBarChart();
}

// ─── Additive Rate Functionality ───

let activeRates = ['VSA94C02']; // Default to Infant Mortality Rate

function toggleRate(statCode) {
  const index = activeRates.indexOf(statCode);
  if (index > -1) {
    // Remove rate if already active (allow removing all)
    activeRates.splice(index, 1);
  } else {
    // Add rate
    activeRates.push(statCode);
  }
  
  updateActiveFiltersDisplay();
  updateMap();
  refreshInfoPanel();
  renderPinnedBarChart();
}

function updateActiveFiltersDisplay() {
  const display = document.getElementById('active-filters-display');
  
  if (activeRates.length === 0) {
    display.textContent = 'Total Rate (All Mortality Rates Combined)';
    display.style.display = 'block';
  } else if (activeRates.length > 1) {
    const rateNames = activeRates.map(stat => STAT_LABELS[stat]).join(' + ');
    display.textContent = `Active: ${rateNames}`;
    display.style.display = 'block';
  } else {
    display.style.display = 'none';
  }
}

function getCombinedRate(areaCode, year) {
  // If no rates selected, use total rate with interpolation
  if (activeRates.length === 0) {
    return getTotalRate(areaCode, year);
  }
  
  // Otherwise use selected rates
  let total = 0;
  let hasData = false;
  
  for (const stat of activeRates) {
    const value = getRate(areaCode, year, stat);
    if (value !== null && value !== undefined) {
      total += value;
      hasData = true;
    }
  }
  
  return hasData ? total : null;
}

function getTipperaryTotalRate(year) {
  // Calculate total rate across all Tipperary codes (170, 171, 172)
  const tipperaryCodes = ['170', '171', '172'];
  let totalSum = 0;
  let hasData = false;
  
  for (const code of tipperaryCodes) {
    const total = getTotalRate(code, year);
    if (total !== null) {
      totalSum += total;
      hasData = true;
    }
  }
  
  return hasData ? totalSum / tipperaryCodes.length : null;
}

function getActiveStatLabel() {
  if (activeRates.length === 0) {
    return 'Total Rate';
  } else if (activeRates.length > 1) {
    return 'Combined Rate';
  } else if (activeRates.length === 1) {
    return STAT_LABELS[activeRates[0]];
  }
  return STAT_LABELS[currentStat];
}

// ─── Year Change Function ───

function changeToYear(year) {
  // Update year slider and label
  const slider = document.getElementById('year-slider');
  const label = document.getElementById('year-label');
  
  slider.value = year;
  label.textContent = year;
  
  // Update current year and refresh
  currentYear = year;
  updateMap();
  refreshInfoPanel();
  renderPinnedBarChart();
}

// ─── Scatter Plot ───

function openScatterPlot() {
  const modal = document.getElementById('scatter-plot-modal');
  const yearLabel = document.getElementById('scatter-year-label');
  yearLabel.textContent = currentYear;
  
  modal.classList.remove('hidden');
  drawScatterPlot();
}

function closeScatterPlot() {
  const modal = document.getElementById('scatter-plot-modal');
  modal.classList.add('hidden');
}

function drawScatterPlot() {
  const container = document.getElementById('scatter-plot-container');
  container.innerHTML = '';
  
  // Collect data for all counties
  const scatterData = [];
  
  // Only process main counties, not sub-counties
  const mainCounties = {};
  for (const topoName of Object.keys(TOPO_TO_CSO)) {
    const info = TOPO_TO_CSO[topoName];
    const countyLabel = info.label;
    
    // Skip sub-counties, only process main counties
    if (topoName === 'South Dublin' || topoName === 'Fingal' || topoName === 'Dun Laoghaire-Rathdown' ||
        topoName === 'Cork City' || topoName === 'Cork County' ||
        topoName === 'Limerick City' || topoName === 'Limerick County' ||
        topoName === 'North Tipperary' || topoName === 'South Tipperary' ||
        topoName === 'Waterford City' || topoName === 'Waterford County' ||
        topoName === 'Galway City' || topoName === 'Galway County') {
      continue;
    }
    
    mainCounties[topoName] = info;
  }

  for (const topoName of Object.keys(mainCounties)) {
    const info = mainCounties[topoName];
    const countyLabel = info.label;
    const regPlate = COUNTY_REG_PLATES[countyLabel] || 
                  (countyLabel === 'Dublin' ? 'D' :
                   countyLabel === 'Cork' ? 'C' :
                   countyLabel === 'Kerry' ? 'KY' :
                   countyLabel === 'Limerick' ? 'L' :
                   countyLabel === 'Galway' ? 'G' :
                   countyLabel === 'Waterford' ? 'WD' :
                   countyLabel === 'Tipperary' ? 'T' :
                   countyLabel.substring(0, 2).toUpperCase());
    
    console.log(`County: ${countyLabel}, Plate from mapping: ${COUNTY_REG_PLATES[countyLabel]}, Final plate: ${regPlate}`);
    
    // Calculate births estimate and selected rate value
    const infantRate = getAggregateValue(info.codes, currentYear, 'VSA94C02');
    let estimatedBirths = null;
    let selectedRateValue = null;
    
    // Estimate births from infant mortality rate (approximate)
    if (infantRate !== null && infantRate > 0) {
      const infantDeaths = getAggregateValue(info.codes, currentYear, 'VSA94C01');
      if (infantDeaths !== null && infantDeaths > 0) {
        estimatedBirths = (infantDeaths / infantRate) * 1000;
      }
    }
    
    // Get the selected rate value (X-axis will be combined rate if multiple selected)
    if (activeRates.length === 0) {
      // Total rate mode - use interpolated total rate
      if (topoName === 'Tipperary') {
        selectedRateValue = getTipperaryTotalRate(currentYear);
      } else {
        selectedRateValue = getTotalRate(info.codes[0], currentYear);
      }
    } else if (activeRates.length > 1) {
      selectedRateValue = getCombinedRate(info.codes[0], currentYear);
    } else if (activeRates.length === 1) {
      selectedRateValue = getAggregateValue(info.codes, currentYear, activeRates[0]);
    } else {
      selectedRateValue = getAggregateValue(info.codes, currentYear, currentStat);
    }
    
    if (estimatedBirths !== null && estimatedBirths > 0 && selectedRateValue !== null) {
      scatterData.push({
        county: countyLabel,
        regPlate: regPlate,
        births: estimatedBirths,    // X-axis is estimated births
        rate: selectedRateValue,     // Y-axis is the selected/combined rate
        color: COUNTY_COLORS[topoName] ? COUNTY_COLORS[topoName][0] : '#666'
      });
    }
  }
  
  if (scatterData.length === 0) {
    container.innerHTML = '<p style="text-align:center;color:#888;">No data available for this year</p>';
    return;
  }
  
  // Calculate national averages
  const avgBirths = d3.mean(scatterData, d => d.births); // X-axis (births)
  const avgRate = d3.mean(scatterData, d => d.rate);   // Y-axis (rate)
  
  // D3 scatter plot
  const margin = {top: 40, right: 180, bottom: 60, left: 80};
  const width = 900 - margin.left - margin.right;
  const height = 550 - margin.top - margin.bottom;
  
  const svg = d3.select(container)
    .append('svg')
    .attr('width', width + margin.left + margin.right)
    .attr('height', height + margin.top + margin.bottom);
  
  const g = svg.append('g')
    .attr('transform', `translate(${margin.left},${margin.top})`);
  
  // Scales - flipped back to original
  const xScale = d3.scaleLinear()
    .domain([0, d3.max(scatterData, d => d.births) * 1.1])
    .range([0, width]);
  
  const yScale = d3.scaleLinear()
    .domain([0, d3.max(scatterData, d => d.rate) * 1.1])
    .range([height, 0]);
  
  // Axes
  const xAxis = d3.axisBottom(xScale).ticks(8);
  const yAxis = d3.axisLeft(yScale).ticks(8);
  
  g.append('g')
    .attr('transform', `translate(0,${height})`)
    .call(xAxis)
    .append('text')
    .attr('x', width / 2)
    .attr('y', 45)
    .attr('fill', '#000')
    .attr('font-size', '14px')
    .attr('font-weight', '600')
    .attr('text-anchor', 'middle')
    .text('Estimated Births');
  
  g.append('g')
    .call(yAxis)
    .append('text')
    .attr('transform', 'rotate(-90)')
    .attr('x', -height / 2)
    .attr('y', -55)
    .attr('fill', '#000')
    .attr('font-size', '14px')
    .attr('font-weight', '600')
    .attr('text-anchor', 'middle')
    .text(getActiveStatLabel());
  
  // Grid lines
  g.append('g')
    .attr('class', 'grid')
    .attr('opacity', 0.1)
    .call(d3.axisLeft(yScale).tickSize(-width).tickFormat(''));
  
  g.append('g')
    .attr('class', 'grid')
    .attr('opacity', 0.1)
    .attr('transform', `translate(0,${height})`)
    .call(d3.axisBottom(xScale).tickSize(-height).tickFormat(''));
  
  // National average reference lines
  // Vertical line for average births
  g.append('line')
    .attr('x1', xScale(avgBirths))
    .attr('y1', 0)
    .attr('x2', xScale(avgBirths))
    .attr('y2', height)
    .attr('stroke', '#1a5632')
    .attr('stroke-width', 2)
    .attr('stroke-dasharray', '5,5')
    .attr('opacity', 0.6);
  
  // Horizontal line for average rate
  g.append('line')
    .attr('x1', 0)
    .attr('y1', yScale(avgRate))
    .attr('x2', width)
    .attr('y2', yScale(avgRate))
    .attr('stroke', '#1a5632')
    .attr('stroke-width', 2)
    .attr('stroke-dasharray', '5,5')
    .attr('opacity', 0.6);
  
  // National average rate trend line (diagonal)
  const maxBirthsForLine = d3.max(scatterData, d => d.births) * 1.1;
  const rateAtMaxBirths = avgRate; // For rates, we use a horizontal line instead of diagonal
  
  g.append('line')
    .attr('x1', 0)
    .attr('y1', yScale(avgRate))
    .attr('x2', xScale(maxBirthsForLine))
    .attr('y2', yScale(avgRate))
    .attr('stroke', '#E8720C')
    .attr('stroke-width', 2)
    .attr('stroke-dasharray', '8,4')
    .attr('opacity', 0.5);
  
  // Quadrant shading to highlight high-risk areas
  // Top-left quadrant (low births, high rates) - concerning
  g.append('rect')
    .attr('x', 0)
    .attr('y', 0)
    .attr('width', xScale(avgBirths))
    .attr('height', yScale(avgRate))
    .attr('fill', '#ff000008')
    .attr('pointer-events', 'none');
  
  // Bottom-right quadrant (high births, low rates) - good
  g.append('rect')
    .attr('x', xScale(avgBirths))
    .attr('y', yScale(avgRate))
    .attr('width', width - xScale(avgBirths))
    .attr('height', height - yScale(avgRate))
    .attr('fill', '#00ff0008')
    .attr('pointer-events', 'none');
  
  // Plot points with registration plates
  scatterData.forEach(d => {
    const cx = xScale(d.births); // X-axis is births
    const cy = yScale(d.rate);    // Y-axis is rate
    
    // Calculate if this county is high risk (rate above average + low volume)
    const isHighRisk = d.rate > avgRate * 1.2; // 20% above national average rate
    const isLowVolume = d.births < avgBirths * 0.5; // Less than 50% of average births
    
    // Circle
    g.append('circle')
      .attr('cx', cx)
      .attr('cy', cy)
      .attr('r', 6)
      .attr('fill', d.color)
      .attr('opacity', 0.7)
      .attr('stroke', '#fff')
      .attr('stroke-width', 2)
      .style('cursor', 'pointer')
      .append('title')
      .text(`${d.county}\nEstimated Births: ${d.births.toFixed(0)}\n${getActiveStatLabel()}: ${d.rate.toFixed(1)}${isHighRisk && isLowVolume ? '\n⚠️ High risk, low volume' : ''}`);
    
    // Warning indicator - triangle for high-risk counties
    if (isHighRisk && isLowVolume) {
      const warningSize = 10;
      const warningPoints = [
        [cx, cy - warningSize],  // Top point
        [cx - warningSize * 0.866, cy + warningSize * 0.5],  // Bottom left
        [cx + warningSize * 0.866, cy + warningSize * 0.5]   // Bottom right
      ];
      
      g.append('polygon')
        .attr('points', warningPoints.map(p => p.join(',')).join(' '))
        .attr('fill', '#ff0000')
        .attr('stroke', '#fff')
        .attr('stroke-width', 2)
        .attr('opacity', 0.8)
        .style('pointer-events', 'none');
    }
    
    // Registration plate label
    console.log(`Displaying ${d.county} with plate: ${d.regPlate}`);
    const labelY = cy - (isHighRisk && isLowVolume ? 20 : 10); // Higher position for warning triangles
    g.append('text')
      .attr('x', cx)
      .attr('y', labelY)
      .attr('text-anchor', 'middle')
      .attr('font-size', '10px')
      .attr('font-weight', '700')
      .attr('fill', '#333')
      .attr('stroke', '#fff')
      .attr('stroke-width', 2)
      .attr('paint-order', 'stroke')
      .style('pointer-events', 'none')
      .text(d.regPlate);
  });
  
  // Title
  svg.append('text')
    .attr('x', (width + margin.left + margin.right) / 2)
    .attr('y', 20)
    .attr('text-anchor', 'middle')
    .attr('font-size', '16px')
    .attr('font-weight', '700')
    .attr('fill', '#1a3a1a')
    .text(`Births vs Deaths by County (${currentYear})`);
  
  // Legend
  const legend = svg.append('g')
    .attr('transform', `translate(${width + margin.left + 20}, ${margin.top})`);
  
  let legendY = 0;
  
  // Legend title
  legend.append('text')
    .attr('x', 0)
    .attr('y', legendY)
    .attr('font-size', '12px')
    .attr('font-weight', '700')
    .attr('fill', '#1a3a1a')
    .text('Reference Lines');
  
  legendY += 20;
  
  // National average lines
  legend.append('line')
    .attr('x1', 0)
    .attr('y1', legendY)
    .attr('x2', 30)
    .attr('y2', legendY)
    .attr('stroke', '#1a5632')
    .attr('stroke-width', 2)
    .attr('stroke-dasharray', '5,5')
    .attr('opacity', 0.6);
  
  legend.append('text')
    .attr('x', 35)
    .attr('y', legendY + 4)
    .attr('font-size', '10px')
    .attr('fill', '#333')
    .text('National Average');
  
  legendY += 20;
  
  // National average rate trend line
  legend.append('line')
    .attr('x1', 0)
    .attr('y1', legendY)
    .attr('x2', 30)
    .attr('y2', legendY)
    .attr('stroke', '#E8720C')
    .attr('stroke-width', 2)
    .attr('stroke-dasharray', '8,4')
    .attr('opacity', 0.5);
  
  legend.append('text')
    .attr('x', 35)
    .attr('y', legendY + 4)
    .attr('font-size', '10px')
    .attr('fill', '#333')
    .text(`Avg Rate: ${avgRate.toFixed(1)}`);
  
  legendY += 30;
  
  // Quadrants section
  legend.append('text')
    .attr('x', 0)
    .attr('y', legendY)
    .attr('font-size', '12px')
    .attr('font-weight', '700')
    .attr('fill', '#1a3a1a')
    .text('Quadrants');
  
  legendY += 20;
  
  // High risk quadrant
  legend.append('rect')
    .attr('x', 0)
    .attr('y', legendY - 8)
    .attr('width', 15)
    .attr('height', 12)
    .attr('fill', '#ff000020');
  
  legend.append('text')
    .attr('x', 20)
    .attr('y', legendY + 2)
    .attr('font-size', '9px')
    .attr('fill', '#333')
    .text('Low births, high rates');
  
  legendY += 18;
  
  // Good quadrant
  legend.append('rect')
    .attr('x', 0)
    .attr('y', legendY - 8)
    .attr('width', 15)
    .attr('height', 12)
    .attr('fill', '#00ff0020');
  
  legend.append('text')
    .attr('x', 20)
    .attr('y', legendY + 2)
    .attr('font-size', '9px')
    .attr('fill', '#333')
    .text('High births, low rates');
  
  legendY += 30;
  
  // Warning indicators section
  legend.append('text')
    .attr('x', 0)
    .attr('y', legendY)
    .attr('font-size', '12px')
    .attr('font-weight', '700')
    .attr('fill', '#1a3a1a')
    .text('Warning Indicators');
  
  legendY += 20;
  
  // High risk low volume indicator - triangle
  const triangleSize = 8;
  const trianglePoints = [
    [8, legendY - triangleSize],  // Top point
    [8 - triangleSize * 0.866, legendY + triangleSize * 0.5],  // Bottom left
    [8 + triangleSize * 0.866, legendY + triangleSize * 0.5]   // Bottom right
  ];
  
  legend.append('polygon')
    .attr('points', trianglePoints.map(p => p.join(',')).join(' '))
    .attr('fill', '#ff0000')
    .attr('stroke', '#fff')
    .attr('stroke-width', 2)
    .attr('opacity', 0.8);
  
  legend.append('text')
    .attr('x', 20)
    .attr('y', legendY + 2)
    .attr('font-size', '9px')
    .attr('fill', '#c00')
    .attr('font-weight', '600')
    .text('High risk + Low volume');
  
  legendY += 15;
  
  legend.append('text')
    .attr('x', 20)
    .attr('y', legendY)
    .attr('font-size', '8px')
    .attr('fill', '#666')
    .text('(>20% above avg rate,');
  
  legendY += 12;
  
  legend.append('text')
    .attr('x', 20)
    .attr('y', legendY)
    .attr('font-size', '8px')
    .attr('fill', '#666')
    .text('<50% avg births)');
}

// ─── Particles ───

function initParticles() {
  const canvas = document.getElementById('particle-canvas');
  const svgEl = document.getElementById('ireland-map');
  const mapContainer = document.getElementById('map-container');
  if (!canvas || !svgEl || !mapContainer) return;

  function resizeCanvas() {
    const sr = svgEl.getBoundingClientRect();
    const cr = mapContainer.getBoundingClientRect();
    canvas.width = sr.width; canvas.height = sr.height;
    canvas.style.left = (sr.left - cr.left) + 'px';
    canvas.style.top = (sr.top - cr.top) + 'px';
    canvas.style.width = sr.width + 'px';
    canvas.style.height = sr.height + 'px';
  }
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  const borderPaths = document.querySelectorAll('.outer-border, .province-border');
  const pts = [];
  borderPaths.forEach(p => {
    const len = p.getTotalLength();
    const step = Math.max(8, len / 60);
    for (let d = 0; d < len; d += step) {
      const pt = p.getPointAtLength(d);
      pts.push({ x: pt.x, y: pt.y });
    }
  });
  if (pts.length === 0) return;

  function spawn() {
    const bp = pts[Math.floor(Math.random() * pts.length)];
    return { x:bp.x+(Math.random()-0.5)*3, y:bp.y+(Math.random()-0.5)*3,
      vx:(Math.random()-0.5)*0.3, vy:(Math.random()-0.5)*0.3-0.15,
      life:1, decay:0.008+Math.random()*0.012, size:0.8+Math.random()*1.2,
      hue:40+Math.random()*20 };
  }

  for (let i = 0; i < 40; i++) { const p = spawn(); p.life = Math.random(); particles.push(p); }
  const ctx = canvas.getContext('2d');

  function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (particles.length < 60 && Math.random() < 0.3) particles.push(spawn());
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx; p.y += p.vy; p.life -= p.decay;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fillStyle = `hsla(${p.hue}, 80%, 60%, ${p.life * 0.6})`;
      ctx.fill();
    }
    particleAnimId = requestAnimationFrame(animate);
  }
  animate();
}
