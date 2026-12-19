// What both pages need to know about places: the search list, and the clock of a place. Loaded by index.html and map.html.
// tz-lookup's borders are coarse: Eilat and the Arava came out on Jordan's clock, an hour late. Inside this outline of
// Israel (lon,lat pairs; Natural Earth, public domain, to about 1 km) the clock is Israel's, whatever the library says.
const IL_LINE = [34.248,31.211,34.351,31.289,34.346,31.358,34.367,31.393,34.556,31.54,34.481,31.583,34.61,31.766,34.712,31.952,34.743,32.06,34.757,32.067,34.838,32.281,34.942,32.725,34.948,32.814,34.97,32.841,35.028,32.827,35.063,32.858,35.08,32.906,35.065,32.923,35.092,33.068,35.106,33.081,35.1,33.088,35.185,33.084,35.284,33.101,35.345,33.056,35.48,33.087,35.512,33.147,35.52,33.222,35.549,33.281,35.604,33.24,35.62,33.27,35.652,33.277,35.699,33.323,35.769,33.343,35.821,33.407,35.81,33.36,35.764,33.334,35.802,33.312,35.769,33.273,35.804,33.248,35.808,33.202,35.83,33.19,35.833,33.161,35.811,33.112,35.849,33.099,35.859,32.99,35.888,32.945,35.85,32.896,35.834,32.828,35.758,32.744,35.636,32.679,35.612,32.682,35.561,32.641,35.58,32.56,35.566,32.546,35.559,32.553,35.566,32.526,35.552,32.526,35.58,32.498,35.559,32.47,35.573,32.457,35.552,32.436,35.559,32.414,35.545,32.41,35.561,32.385,35.407,32.415,35.393,32.494,35.363,32.51,35.27,32.51,35.191,32.542,35.152,32.508,35.064,32.463,35.045,32.434,35.022,32.345,35.001,32.336,34.99,32.278,35.009,32.268,35.008,32.244,34.958,32.186,34.987,32.124,34.984,32.09,35.007,32.021,34.987,31.967,35.005,31.934,35.039,31.909,35.034,31.861,34.999,31.854,34.977,31.833,35.013,31.829,35.076,31.854,35.112,31.824,35.186,31.809,35.184,31.825,35.216,31.82,35.205,31.877,35.222,31.879,35.233,31.843,35.25,31.844,35.265,31.826,35.253,31.77,35.263,31.749,35.238,31.709,35.149,31.737,35.126,31.733,35.059,31.677,34.974,31.63,34.937,31.582,34.927,31.494,34.867,31.396,34.879,31.363,34.927,31.345,35.04,31.363,35.165,31.362,35.223,31.381,35.39,31.487,35.459,31.492,35.453,31.401,35.416,31.332,35.422,31.303,35.396,31.258,35.436,31.16,35.438,31.104,35.392,31.024,35.385,30.963,35.322,30.89,35.317,30.823,35.28,30.78,35.264,30.72,35.205,30.617,35.14,30.43,35.162,30.361,35.125,30.245,35.145,30.123,35.086,30.034,35.054,29.923,35.049,29.842,35.003,29.733,34.99,29.652,34.951,29.546,34.903,29.49,34.887,29.49,34.855,29.546,34.85,29.639,34.824,29.742,34.741,29.94,34.733,30.013,34.599,30.345,34.527,30.41,34.536,30.482,34.504,30.53,34.48,30.651,34.33,30.994];
function inIsrael(lat, lon){
  if(lat < 29.4 || lat > 33.5 || lon < 34.2 || lon > 35.95) return false;
  const P = IL_LINE, n = P.length, kx = Math.cos(lat*Math.PI/180); let c = false, near = false;
  for(let i = 0, j = n - 2; i < n; j = i, i += 2){
    if((P[i+1] > lat) !== (P[j+1] > lat) && lon < (P[j] - P[i])*(lat - P[i+1])/(P[j+1] - P[i+1]) + P[i]) c = !c;
    const dx = (P[j] - P[i])*kx, dy = P[j+1] - P[i+1], x = (lon - P[i])*kx, y = lat - P[i+1];
    const f = Math.max(0, Math.min(1, (x*dx + y*dy)/(dx*dx + dy*dy || 1)));
    if(Math.hypot(x - f*dx, y - f*dy) < 0.018) near = true;
  }
  // 2 km of slack: beaches and villages right on the line are Israel's more often than not, but Aqaba isn't
  return c || near && !(lat < 29.62 && lon > 34.977);
}
const DEVICE_TZ = Intl.DateTimeFormat().resolvedOptions().timeZone, tzCache = new Map();
// Outside Israel it needs tz-lookup (tz.js); until that is there the answer is the device's clock, and isn't remembered.
function tzAt(lat, lon){
  lon = ((lon + 540) % 360) - 180; const k = lat.toFixed(2) + ',' + lon.toFixed(2);
  if(tzCache.has(k)) return tzCache.get(k);
  let z = DEVICE_TZ;
  try{ if(inIsrael(lat, lon)) z = 'Asia/Jerusalem'; else if(typeof tzlookup === 'function') z = tzlookup(lat, lon); else return z; new Intl.DateTimeFormat('en', {timeZone: z}); }catch(e){ z = DEVICE_TZ; }
  tzCache.set(k, z); return z;
}

/* ---------- the search list: towns of 15,000+ and every place in Israel (GeoNames), read the first time someone searches ---------- */
let searchRows = null;
const fold = s => (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\u0591-\u05c7]/g, m => m === '\u05be' ? ' ' : '').replace(/['"`’‘׳״.]/g, '').replace(/[-–,]/g, ' ').replace(/\s+/g, ' ').trim();
// GeoNames gives some well-known places an ancient or a Yiddish name: the usual one instead, by the name in English (the largest of that name)
const USUAL = {"Budapest": "בודפשט", "Copenhagen": "קופנהגן", "Stockholm": "שטוקהולם", "Krakow": "קרקוב", "Bucharest": "בוקרשט", "Batumi": "באטומי", "Irakleion": "הרקליון, כרתים", "Warsaw": "ורשה", "Sofia": "סופיה", "Amsterdam": "אמסטרדם", "Geneva": "ז'נבה", "Thessaloniki": "סלוניקי", "Tromso": "טרומסו", "Rhodes": "רודוס", "Paphos": "פאפוס", "Petah Tiqva": "פתח תקווה", "Lod": "לוד", "Jerusalem": "ירושלים", "Tel Aviv": "תל אביב", "West Jerusalem": "מערב ירושלים", "Et Taiyiba": "טייבה", "Istanbul": "איסטנבול", "London": "לונדון", "Paris": "פריז", "Berlin": "ברלין", "Madrid": "מדריד", "Barcelona": "ברצלונה", "Moscow": "מוסקבה", "New York City": "ניו יורק", "Los Angeles": "לוס אנג'לס", "Chicago": "שיקגו", "Hamburg": "המבורג", "Philadelphia": "פילדלפיה", "San Antonio": "סן אנטוניו", "San Diego": "סן דייגו", "San Francisco": "סן פרנסיסקו", "Dallas": "דאלאס", "Amman": "עמאן", "Birmingham": "ברמינגהאם", "Koeln": "קלן", "Naples": "נאפולי", "Marseille": "מרסיי", "Rotterdam": "רוטרדם", "Valencia": "ולנסיה", "Zaragoza": "סרגוסה", "Boston": "בוסטון", "Glasgow": "גלאזגו", "Malaga": "מלאגה", "Baltimore": "בולטימור", "Manchester": "מנצ'סטר", "Sheffield": "שפילד", "Lyon": "ליון", "Lisbon": "ליסבון", "Nuremberg": "נירנברג", "Hannover": "הנובר", "Edinburgh": "אדינבורו", "Atlanta": "אטלנטה", "Bristol": "בריסטול", "Sacramento": "סקרמנטו", "Columbus": "קולומבוס", "Indianapolis": "אינדיאנפוליס", "Cardiff": "קארדיף", "Bradford": "ברדפורד", "Honolulu": "הונולולו", "Cordoba": "קורדובה", "Bonn": "בון", "Florence": "פירנצה", "Nantes": "נאנט", "Nottingham": "נוטינגהאם", "Washington": "וושינגטון", "Las Palmas de Gran Canaria": "לאס פלמאס", "Shanghai": "שנגחאי", "Kinshasa": "קינשאסה", "Lagos": "לאגוס", "Karachi": "קראצ'י", "Dhaka": "דאקה", "Seoul": "סיאול", "Johannesburg": "יוהנסבורג", "Lima": "לימה", "Bogota": "בוגוטה", "Hong Kong": "הונג קונג", "Tehran": "טהרן", "Rio de Janeiro": "ריו דה ז'נירו", "Bangkok": "בנגקוק", "Cape Town": "קייפטאון", "Nairobi": "ניירובי", "Ankara": "אנקרה", "Giza": "גיזה", "Sao Paulo": "סאו פאולו", "Guangzhou": "גואנגג'ואו", "Hyderabad": "היידראבאד"};
// places the list does not have: name, lat, lon, country
const MORE = [["סנטוריני", 36.4167, 25.4324, "GR"], ["מלטה", 35.8997, 14.5147, "MT"], ["עוספיה", 32.7211, 35.0631, "IL"], ["מצדה", 31.3156, 35.3536, "IL"], ["תמנע", 29.7878, 34.9889, "IL"]];
const loadSearch = () => searchRows || (searchRows = fetch('places/search.json').then(r => { if(!r.ok) throw new Error(r.status); return r.json(); })
  .then(rows => { const done = new Set(); return rows.map(r => { const en = r[1] || r[0], he = !done.has(en) && USUAL[en]; if(he) done.add(en);
    return {n: he || r[0], lat: r[2], lon: r[3], cc: r[4], pop: r[5], a: fold(he || r[0]), b: fold(r[1]), c: he ? fold(r[0]) : ''}; }).concat(MORE.map(([n, lat, lon, cc]) => ({n, lat, lon, cc, pop: 5000, a: fold(n), b: '', c: ''}))); })
  .catch(e => { searchRows = null; throw e; }));
let countryHe = null; try{ countryHe = new Intl.DisplayNames(['he'], {type: 'region'}); }catch(e){}
const country = cc => { try{ return cc && countryHe ? countryHe.of(cc) : ''; }catch(e){ return ''; } };
const matchScore = (q, s) => !s ? 0 : s === q ? 4 : s.startsWith(q) ? 3 : (' ' + s).includes(' ' + q) ? 2 : s.includes(q) ? 1 : 0;
// Hebrew is written with and without yod and vav (קרית/קריית, רמון/רימון): a match without them counts a little less
const bare = s => s.replace(/[יו]/g, ''), hebrew = /[א-ת]/;
function placeScore(q, p){
  const sc = Math.max(matchScore(q, p.a), matchScore(q, p.b), matchScore(q, p.c)); if(sc >= 2 || !hebrew.test(q)) return sc;
  const qb = bare(q); if(qb.length < 3) return sc; if(p.k == null) p.k = bare(p.a);
  return Math.max(sc, matchScore(qb, p.k) - .5);
}
