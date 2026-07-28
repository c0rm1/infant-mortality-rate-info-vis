/**
 * Data layer: fetches CSO VSA94 dataset and transforms it for the visualization.
 * 
 * Dataset dimensions:
 *   STATISTIC: 8 metrics (Number/Rate for Infant, Neonatal, Stillbirths, Perinatal)
 *   TLIST(A1): Years 1990-2023 (34 years)
 *   C03171V03833: 48 areas of residence
 *
 * The flat value array is indexed as: value[stat * 34 * 48 + year * 48 + area]
 */

const CSO_API_URL = 'cso_data.json';

const STAT_CODES = {
  'VSA94C01': { label: 'Infant Mortality Number', type: 'number' },
  'VSA94C02': { label: 'Infant Mortality Rate',   type: 'rate' },
  'VSA94C03': { label: 'Neonatal Mortality Number', type: 'number' },
  'VSA4C04': { label: 'Neonatal Mortality Rate',   type: 'rate' },
  'VSA94C05': { label: 'Stillbirths Number',       type: 'number' },
  'VSA94C06': { label: 'Stillbirths Rate',         type: 'rate' },
  'VSA94C07': { label: 'Perinatal Mortality Number', type: 'number' },
  'VSA94C08': { label: 'Perinatal Mortality Rate',   type: 'rate' },
};

const AREA_CODES = [
  '-','A','010','021','022','023','024','030','040','050','060','070','080',
  '090','100','110','120','B','130','141','142','150','161','162','170',
  '171','172','181','182','C','191','192','200','210','220','230','D',
  '240','250','260','IE11','IE12','IE13','IE21','IE22','IE23','IE24','IE25'
];

const AREA_LABELS = {
  '-': 'State',
  'A': 'Leinster',
  '010': 'Carlow', '021': 'Dublin City', '022': 'South Dublin',
  '023': 'Fingal', '024': 'Dun Laoghaire-Rathdown',
  '030': 'Kildare', '040': 'Kilkenny', '050': 'Laois',
  '060': 'Longford', '070': 'Louth', '080': 'Meath',
  '090': 'Offaly', '100': 'Westmeath', '110': 'Wexford', '120': 'Wicklow',
  'B': 'Munster',
  '130': 'Clare', '141': 'Cork City', '142': 'Cork County',
  '150': 'Kerry', '161': 'Limerick City', '162': 'Limerick County',
  '170': 'Tipperary', '171': 'North Tipperary', '172': 'South Tipperary',
  '181': 'Waterford City', '182': 'Waterford County',
  'C': 'Connacht',
  '191': 'Galway City', '192': 'Galway County',
  '200': 'Leitrim', '210': 'Mayo', '220': 'Roscommon', '230': 'Sligo',
  'D': 'Ulster (part of)',
  '240': 'Cavan', '250': 'Donegal', '260': 'Monaghan',
  'IE11': 'Border', 'IE12': 'Midland', 'IE13': 'West',
  'IE21': 'Dublin', 'IE22': 'Mid-East', 'IE23': 'Mid-West',
  'IE24': 'South-East', 'IE25': 'South-West'
};

const STAT_INDICES = ['VSA94C01','VSA94C02','VSA94C03','VSA94C04',
                      'VSA94C05','VSA94C06','VSA94C07','VSA94C08'];

const YEARS = [];
for (let y = 1990; y <= 2023; y++) YEARS.push(y);

const NUM_STATS = 8;
const NUM_YEARS = 34;
const NUM_AREAS = 48;

/**
 * Province hierarchy: which counties belong to which province.
 * We use this to determine which regions to show on the map.
 */
const PROVINCE_COUNTIES = {
  'A': ['010','021','022','023','024','030','040','050','060','070','080','090','100','110','120'],
  'B': ['130','141','142','150','161','162','170','171','172','181','182'],
  'C': ['191','192','200','210','220','230'],
  'D': ['240','250','260']
};

/**
 * Map-visible regions: these are the regions we render on the map.
 * Provinces are the base, counties appear as sub-divisions.
 * We use provinces + counties (not NUTS regions IE11-IE25).
 */
const MAP_REGIONS = {
  provinces: ['A', 'B', 'C', 'D'],
  counties: [
    '010','021','022','023','024','030','040','050','060','070','080',
    '090','100','110','120',
    '130','141','142','150','161','162','170','171','172','181','182',
    'C','191','192','200','210','220','230',
    '240','250','260'
  ]
};

let rawDataset = null;
let processedData = null;

/**
 * Fetch and parse the CSO JSON-stat dataset.
 */
function fetchCSOData() {
  return new Promise((resolve, reject) => {
    // Try fetch first (modern browsers)
    if (typeof fetch !== 'undefined') {
      fetch(CSO_API_URL)
        .then(resp => {
          if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
          return resp.json();
        })
        .then(data => {
          rawDataset = data;
          processedData = processDataset(rawDataset);
          resolve(processedData);
        })
        .catch(err => {
          console.error('Failed to fetch CSO data, trying XMLHttpRequest:', err);
          // Fallback to XMLHttpRequest for Edge compatibility
          tryXHR();
        });
    } else {
      // Direct fallback to XMLHttpRequest
      tryXHR();
    }

    function tryXHR() {
      console.log('Attempting XMLHttpRequest for:', CSO_API_URL);
      const xhr = new XMLHttpRequest();
      xhr.open('GET', CSO_API_URL, true);
      xhr.responseType = 'json';
      xhr.onload = function() {
        console.log('XHR onload - status:', xhr.status, 'responseType:', typeof xhr.response);
        if (xhr.status === 200) {
          rawDataset = xhr.response;
          processedData = processDataset(rawDataset);
          console.log('XHR data processed successfully');
          resolve(processedData);
        } else {
          console.error('XHR failed with status:', xhr.status, 'response:', xhr.responseText);
          resolve(null);
        }
      };
      xhr.onerror = function() {
        console.error('XHR error occurred - readyState:', xhr.readyState);
        resolve(null);
      };
      xhr.send();
    }
  });
}

/**
 * Process the JSON-stat flat array into a usable lookup structure.
 * Returns: { byArea: { [areaCode]: { [year]: { [statCode]: value } } } }
 */
function processDataset(ds) {
  console.log('Processing dataset - ds:', ds ? 'exists' : 'null');
  if (!ds || !ds.value) {
    console.error('Invalid dataset structure:', ds);
    return null;
  }
  const values = ds.value;
  console.log('Dataset values array length:', values.length);
  const result = { byArea: {}, firstAppearance: {} };

  for (let ai = 0; ai < NUM_AREAS; ai++) {
    const areaCode = AREA_CODES[ai];
    result.byArea[areaCode] = {};

    let firstYear = null;
    for (let yi = 0; yi < NUM_YEARS; yi++) {
      const year = YEARS[yi];
      result.byArea[areaCode][year] = {};

      for (let si = 0; si < NUM_STATS; si++) {
        const idx = si * NUM_YEARS * NUM_AREAS + yi * NUM_AREAS + ai;
        const val = values[idx];
        result.byArea[areaCode][year][STAT_INDICES[si]] = val;

        if (val !== null && firstYear === null) {
          firstYear = year;
        }
      }
    }
    result.firstAppearance[areaCode] = firstYear;
  }

  return result;
}

/**
 * Get the rate value for a specific area, year, and statistic.
 */
function getRate(areaCode, year, statCode) {
  if (!processedData) return null;
  const areaData = processedData.byArea[areaCode];
  if (!areaData || !areaData[year]) return null;
  
  return areaData[year][statCode];
}

function getInterpolatedRate(areaCode, year, statCode) {
  const directValue = getRate(areaCode, year, statCode);
  if (directValue !== null) return directValue;
  
  // If null, try to interpolate from previous and next 2 years
  const values = [];
  const yearNum = parseInt(year);
  
  // Check previous 2 years
  for (let i = 1; i <= 2; i++) {
    const prevYear = (yearNum - i).toString();
    const prevValue = getRate(areaCode, prevYear, statCode);
    if (prevValue !== null) values.push(prevValue);
  }
  
  // Check next 2 years
  for (let i = 1; i <= 2; i++) {
    const nextYear = (yearNum + i).toString();
    const nextValue = getRate(areaCode, nextYear, statCode);
    if (nextValue !== null) values.push(nextValue);
  }
  
  // Return average of available values, or null if none found
  return values.length > 0 ? values.reduce((a, b) => a + b, 0) / values.length : null;
}

function getTotalRate(areaCode, year) {
  // Get all rate statistics and sum them with interpolation
  const rateStats = ['VSA94C02', 'VSA94C04', 'VSA94C06', 'VSA94C08'];
  let total = 0;
  let hasData = false;
  
  for (const stat of rateStats) {
    const value = getInterpolatedRate(areaCode, year, stat);
    if (value !== null) {
      total += value;
      hasData = true;
    }
  }
  
  return hasData ? total : null;
}

/**
 * Get the time series for a specific area and statistic.
 * Returns array of { year, value } objects.
 */
function getTimeSeries(areaCode, statCode) {
  if (!processedData) return [];
  const areaData = processedData.byArea[areaData];
  if (!areaData) return [];
  
  const result = [];
  for (const year of YEARS) {
    if (areaData[year] && areaData[year][statCode] !== null) {
      result.push({ year, value: areaData[year][statCode] });
    }
  }
  return result;
}

/**
 * Check if a region has data for a given year (checks across all stats).
 */
function regionExistsInYear(areaCode, year) {
  if (!processedData) return false;
  const areaData = processedData.byArea[areaCode];
  if (!areaData || !areaData[year]) return false;
  // Check if any stat has data for this year
  for (const statCode of STAT_INDICES) {
    if (areaData[year][statCode] !== null) return true;
  }
  return false;
}

/**
 * Get the first year a region appears in the dataset.
 */
function getFirstAppearance(areaCode) {
  if (!processedData) return null;
  return processedData.firstAppearance[areaCode];
}

/**
 * Get all rate values for a given year and stat to compute min/max for color scale.
 */
function getAllRatesForYear(year, statCode) {
  if (!processedData) return [];
  const rates = [];
  // Only consider county-level and province-level regions shown on map
  const mapAreas = [...PROVINCE_COUNTIES['A'], ...PROVINCE_COUNTIES['B'],
                    ...PROVINCE_COUNTIES['C'], ...PROVINCE_COUNTIES['D'],
                    'A', 'B', 'C', 'D'];
  for (const code of mapAreas) {
    const val = getRate(code, year, statCode);
    if (val !== null) rates.push(val);
  }
  return rates;
}
