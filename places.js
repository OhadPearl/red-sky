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
// the chance (percent) in words: the same on the cards, on the map, on a shared picture and in the widget (RedSkyWidget.swift)
const chanceWord = v => v == null ? 'אין תחזית' : v >= 55 ? 'סיכוי גבוה' : v >= 30 ? 'יש סיכוי' : v >= 10 ? 'סיכוי נמוך' : 'כמעט אין סיכוי';
const DEVICE_TZ = Intl.DateTimeFormat().resolvedOptions().timeZone, tzCache = new Map();
// Outside Israel it needs tz-lookup (tz.js); until that is there the answer is the device's clock, and isn't remembered.
function tzAt(lat, lon){
  lon = ((lon + 540) % 360) - 180; const k = lat.toFixed(2) + ',' + lon.toFixed(2);
  if(tzCache.has(k)) return tzCache.get(k);
  let z = DEVICE_TZ;
  try{ if(inIsrael(lat, lon)) z = 'Asia/Jerusalem'; else if(typeof tzlookup === 'function') z = tzlookup(lat, lon); else return z; new Intl.DateTimeFormat('en', {timeZone: z}); }catch(e){ z = DEVICE_TZ; }
  tzCache.set(k, z); return z;
}

/* ---------- the places with a card, in the order the user gave them. The widget is offered the same list from both pages: a place chosen
   for it is kept by its id, and an id that only one page knew sent the widget back to "my location" ---------- */
const HOME_CITIES = [{id: 'haifa', name: 'חיפה', lat: 32.813, lon: 34.999}, {id: 'telaviv', name: 'תל אביב', lat: 32.08, lon: 34.78},
  {id: 'beersheva', name: 'באר שבע', lat: 31.252, lon: 34.791}, {id: 'eilat', name: 'אילת', lat: 29.558, lon: 34.948}].map(c => ({...c, tz: 'Asia/Jerusalem'}));
// the cities that are there from the start, without the ones the user took out ('gone')
const cities = () => { const gone = store.get('gone', []); return HOME_CITIES.filter(c => !gone.includes(c.id)); };
const sameTown = (a, b) => a.name === b.name && Math.abs(a.lat - b.lat) < .1 && Math.abs(a.lon - b.lon) < .1;
// favs: the saved places ({id, name, lat, lng}); order: ids of cards; me: my own place, or null
function allPlaces(favs, order, me){
  const saved = favs.map(x => ({id: 'f' + x.id, fav: x.id, name: x.name, lat: x.lat, lon: x.lng, tz: tzAt(x.lat, x.lng)})).filter(p => !cities().some(c => sameTown(c, p)));      // a city saved on the map already has its card
  const all = new Map([['here', me || {id: 'here'}], ...saved.map(p => [p.id, p]), ...cities().map(c => [c.id, c])]);
  const out = order.filter(id => all.has(id)), rest = [...all.keys()].filter(id => !out.includes(id));
  if(!out.includes('here')) out.unshift('here');
  out.splice(out.indexOf('here') + 1, 0, ...rest.filter(id => all.get(id).fav).reverse());      // newly saved: the latest right after my own place
  return [...out, ...rest.filter(id => id !== 'here' && !all.get(id).fav)].map(id => all.get(id));
}
// My own place is called by its name (me.town, see townAt), or as the saved place I am at; a card of that same place isn't shown next to it
// (covers: the ones left out).
function cardPlaces(favs, order, me){
  const all = allPlaces(favs, order, me); if(!me) return all;
  const at = all.find(p => p.fav && kmBetween(p, me) < .3), name = at ? at.name : me.town, covers = name ? all.filter(p => p.id !== 'here' && (p === at || p.name === name && kmBetween(p, me) < 40)) : [];
  return all.filter(p => !covers.includes(p)).map(p => p.id === 'here' ? {...p, name: name || p.name, covers} : p);
}
// The order to keep after the shown cards were put in a new one: a card that isn't shown keeps its place after the one it followed.
function fullOrder(shown, all){
  const out = [...shown]; all.forEach((id, i) => { if(!out.includes(id)) out.splice(i ? out.indexOf(all[i-1]) + 1 : 0, 0, id); }); return out;
}
// Which of my places this one is: the same spot, or the same town
const mineOf = (favs, p) => allPlaces(favs, [], null).filter(c => c.lat != null && (kmBetween(c, p) < .3 || sameTown(c, p)));
// The saved places without these: a saved one leaves the list, and one of the first cities is remembered as taken out
function without(favs, out){
  const towns = out.filter(p => !p.fav), ids = out.map(p => p.fav); if(towns.length) store.set('gone', [...new Set([...store.get('gone', []), ...towns.map(p => p.id)])]);
  return favs.filter(x => !ids.includes(x.id) && !towns.some(c => sameTown(c, {name: x.name, lat: x.lat, lon: x.lng})));
}
// Asks before a place is taken out; the answer is a promise. The same on the cards and on the map.
function sureToRemove(name){
  const d = document.createElement('dialog'); d.className = 'sure'; d.setAttribute('aria-labelledby', 'sureT');
  d.innerHTML = `<style>.sure{width:min(360px,calc(100vw - 40px));padding:22px;border:0;border-radius:28px;background:#182540;color:#fff6ea;direction:rtl;text-align:start;box-sizing:border-box}.sure::backdrop{background:rgba(6,12,24,.6)}
    .sure h2{margin:0 0 6px;font:500 22px/1.3 "Ohad Square",sans-serif;outline:none;overflow-wrap:anywhere}.sure p{margin:0 0 18px;font:400 16px/1.45 "Ohad Square",sans-serif;color:#b9bfd2}.sure div{display:flex;gap:10px}
    .sure button{flex:1;min-height:48px;border:0;border-radius:999px;font:700 17px "Ohad Square",sans-serif;cursor:pointer;background:#f0642e;color:#0a1424}.sure button+button{background:#2c3750;color:#fff6ea;font-weight:500}</style>
    <h2 id="sureT" tabindex="-1" autofocus></h2><p>המקום ירד מהמקומות שלי. אפשר להחזיר אותו בכל זמן דרך החיפוש.</p><div><button data-yes>להסיר</button><button>להשאיר</button></div>`;
  d.querySelector('h2').textContent = `להסיר את ${name}?`;
  document.body.append(d); d.showModal();
  return new Promise(ok => { let yes = false; d.onclick = e => { const b = e.target.closest('button'); if(b || e.target === d){ yes = !!b && b.hasAttribute('data-yes'); d.close(); } }; d.onclose = () => { d.remove(); ok(yes); }; });
}
// what the iOS app hands its widget; spot: the last point chosen on the map
const widgetData = (favs, order, me, spot) => ({places: allPlaces(favs, order, null).filter(p => p.lat != null).map(p => ({id: p.fav ? String(p.fav) : p.id, name: p.name, lat: p.lat, lon: p.lon, tz: p.tz})),
  last: spot ? {id: 'last', name: spot.name ? spot.name.split(',')[0] : 'הנקודה האחרונה', lat: spot.lat, lon: spot.lon, tz: tzAt(spot.lat, spot.lon)} : null, me: me ? {...me, name: cardPlaces(favs, order, me).find(p => p.id === 'here').name} : null});      // by the same name as my card

/* ---------- place names: our own list, built from GeoNames (server/build_places.py), no outside service ---------- */
const kmBetween = (a, b) => { const x = (b.lon - a.lon)*Math.cos((a.lat + b.lat)/2*Math.PI/180), y = b.lat - a.lat; return Math.hypot(x, y)*111.2; };
/* ---------- the chance of a place: the highest within 20 km of it (not only right above it), the same on the cards, on the map's panels and in the
   widget (Forecast.swift). The colours on the map stay those of each spot. ---------- */
const NEAR_KM = 20;
// The cells of a grid ({lat0, lon0, res, nLat, nLon}) for a place: its own first, then the others whose middle is within 20 km.
function cellsNear(G, lat, lon){
  const world = G.nLon*G.res > 359, i0 = Math.max(0, Math.min(G.nLat - 1, Math.round((lat - G.lat0)/G.res))), j0 = Math.round((lon - G.lon0)/G.res), deg = NEAR_KM/111.2/G.res;
  const di = Math.ceil(deg + .5), dj = Math.min(40, Math.ceil(deg/Math.max(.02, Math.cos(lat*Math.PI/180)) + .5)), out = [];
  const add = (i, j) => { const c = {lat: G.lat0 + i*G.res, lon: G.lon0 + j*G.res}, own = i === i0 && j === j0, x = world ? ((j % G.nLon) + G.nLon) % G.nLon : j;
    if(i >= 0 && i < G.nLat && x >= 0 && x < G.nLon && (own || kmBetween({lat, lon}, c) <= NEAR_KM)) out.push({...c, o: i*G.nLon + x}); };
  add(i0, j0); for(let i = i0 - di; i <= i0 + di; i++) for(let j = j0 - dj; j <= j0 + dj; j++) if(i !== i0 || j !== j0) add(i, j);
  return out;
}
// the best of them: {v, lat, lon}; value: the number of a cell (255: no data). Null without any data.
function bestNear(cells, value){
  let b = null; for(const c of cells){ const v = value(c.o); if(v != null && v !== 255 && (!b || v > b.v)) b = {v, lat: c.lat, lon: c.lon}; } return b;
}
const PCELL = 2;
let placeIdx = null; const placeCells = new Map();
const cellKey = (la, lo) => `${Math.floor(la/PCELL)*PCELL}_${Math.floor(lo/PCELL)*PCELL}`;
const cellsIndex = () => placeIdx || (placeIdx = fetch('places/cells.json').then(r => r.json()).then(a => new Set(a)).catch(e => { placeIdx = null; throw e; }));   // a failed load is tried again next time
function placeCell(key){
  if(!placeCells.has(key)) placeCells.set(key, cellsIndex().then(idx => idx.has(key) ? fetch(`places/cells/${key}.json`).then(r => { if(!r.ok) throw new Error(r.status); return r.json(); }) : [])
    .catch(() => { placeCells.delete(key); return []; }));
  return placeCells.get(key);
}
// places within ~35 km of a spot: its square, and the squares next to it when the spot is near their edge
async function placesNear(lat, lon){
  const k = new Set(), dl = 0.32, dn = dl/Math.max(0.2, Math.cos(lat*Math.PI/180));
  for(const y of [-dl, 0, dl]) for(const x of [-dn, 0, dn]) k.add(cellKey(Math.max(-89.9, Math.min(89.9, lat + y)), ((lon + x + 540) % 360) - 180));
  return (await Promise.all([...k].map(placeCell))).flat();
}
// The name of the town or village a location is in. In Israel by the outlines of the cities and towns (towns-il.json, from OpenStreetMap,
// server/build_towns.py); in between them the nearest village. Abroad the nearest town of the search list, a large one reaching further.
let ilTowns = null;
const townLines = () => ilTowns || (ilTowns = fetch('places/towns-il.json').then(r => { if(!r.ok) throw new Error(r.status); return r.json(); }).catch(e => { ilTowns = null; throw e; }));
function insideLine(r, lat, lon){
  const y = lat*1e4, x = lon*1e4; let c = false, py = r[1], px = r[2];
  const cross = (ay, ax, by, bx) => { if((ay > y) !== (by > y) && x < (bx - ax)*(y - ay)/(by - ay) + ax) c = !c; };
  for(let i = 3; i < r.length; i += 2){ const qy = py + r[i], qx = px + r[i+1]; cross(py, px, qy, qx); py = qy; px = qx; }
  cross(py, px, r[1], r[2]); return c;
}
async function townAt(lat, lon){
  const at = {lat, lon}, near = (a, b) => a.d - b.d, il = inIsrael(lat, lon);
  if(lat > 29.4 && lat < 33.4 && lon > 34.2 && lon < 35.95){ const t = (await townLines()).find(r => insideLine(r, lat, lon)); if(t) return t[0]; }
  const all = (await placesNear(lat, lon)).filter(r => r[3] === 0).map(r => ({n: r[0], d: kmBetween(at, {lat: r[1], lon: r[2]})})).sort(near);
  if(!il){ const big = (await loadSearch()).map(p => ({n: p.n, d: kmBetween(at, p), r: .2*Math.sqrt(p.pop/1000)})).filter(p => p.d < 40).sort((a, b) => a.d/a.r - b.d/b.r)[0];
    if(big && big.d < 1.6*big.r) return big.n; if(big) all.push(big); all.sort(near); }
  // in open country in Israel: near a town, if its outline is close, rather than near the closest farm
  if(il && all.length && all[0].d >= 1.5){ let best = null; for(const t of await townLines()){ let y = t[1], x = t[2]; for(let i = 3; i < t.length; i += 2){ y += t[i]; x += t[i+1]; const d = kmBetween(at, {lat: y/1e4, lon: x/1e4}); if(!best || d < best.d) best = {n: t[0], d}; } }
    if(best && best.d < 10) return 'ליד ' + best.n; }
  // outside the towns' outlines: a village by its Hebrew name, when there is one about as near
  const first = all[0]; if(!first) return null; const he = !il ? first : all.find(p => hebrew.test(p.n) && p.d < first.d + 1.5) || first;
  return he.d < 1.5 ? he.n : he.d < 40 ? 'ליד ' + he.n : null;
}

/* ---------- the search list: towns of 15,000+ and every place in Israel (GeoNames), read the first time someone searches ---------- */
let searchRows = null;
const fold = s => (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\u0591-\u05c7]/g, m => m === '\u05be' ? ' ' : '').replace(/['"`’‘׳״.]/g, '').replace(/[-–,]/g, ' ').replace(/\s+/g, ' ').trim();
// GeoNames gives some well-known places an ancient or a Yiddish name: the usual one instead, by the name in English (the largest of that name)
const USUAL = {"Budapest": "בודפשט", "Copenhagen": "קופנהגן", "Stockholm": "שטוקהולם", "Krakow": "קרקוב", "Bucharest": "בוקרשט", "Batumi": "באטומי", "Irakleion": "הרקליון, כרתים", "Warsaw": "ורשה", "Sofia": "סופיה", "Amsterdam": "אמסטרדם", "Geneva": "ז'נבה", "Thessaloniki": "סלוניקי", "Tromso": "טרומסו", "Rhodes": "רודוס", "Paphos": "פאפוס", "Petah Tiqva": "פתח תקווה", "Lod": "לוד", "Jerusalem": "ירושלים", "Tel Aviv": "תל אביב", "West Jerusalem": "מערב ירושלים", "Et Taiyiba": "טייבה", "Istanbul": "איסטנבול", "London": "לונדון", "Paris": "פריז", "Berlin": "ברלין", "Madrid": "מדריד", "Barcelona": "ברצלונה", "Moscow": "מוסקבה", "New York City": "ניו יורק", "Los Angeles": "לוס אנג'לס", "Chicago": "שיקגו", "Hamburg": "המבורג", "Philadelphia": "פילדלפיה", "San Antonio": "סן אנטוניו", "San Diego": "סן דייגו", "San Francisco": "סן פרנסיסקו", "Dallas": "דאלאס", "Amman": "עמאן", "Birmingham": "ברמינגהאם", "Koeln": "קלן", "Naples": "נאפולי", "Marseille": "מרסיי", "Rotterdam": "רוטרדם", "Valencia": "ולנסיה", "Zaragoza": "סרגוסה", "Boston": "בוסטון", "Glasgow": "גלאזגו", "Malaga": "מלאגה", "Baltimore": "בולטימור", "Manchester": "מנצ'סטר", "Sheffield": "שפילד", "Lyon": "ליון", "Lisbon": "ליסבון", "Nuremberg": "נירנברג", "Hannover": "הנובר", "Edinburgh": "אדינבורו", "Atlanta": "אטלנטה", "Bristol": "בריסטול", "Sacramento": "סקרמנטו", "Columbus": "קולומבוס", "Indianapolis": "אינדיאנפוליס", "Cardiff": "קארדיף", "Bradford": "ברדפורד", "Honolulu": "הונולולו", "Cordoba": "קורדובה", "Bonn": "בון", "Florence": "פירנצה", "Nantes": "נאנט", "Nottingham": "נוטינגהאם", "Washington": "וושינגטון", "Las Palmas de Gran Canaria": "לאס פלמאס", "Shanghai": "שנגחאי", "Kinshasa": "קינשאסה", "Lagos": "לאגוס", "Karachi": "קראצ'י", "Dhaka": "דאקה", "Seoul": "סיאול", "Johannesburg": "יוהנסבורג", "Lima": "לימה", "Bogota": "בוגוטה", "Hong Kong": "הונג קונג", "Tehran": "טהרן", "Rio de Janeiro": "ריו דה ז'נירו", "Bangkok": "בנגקוק", "Cape Town": "קייפטאון", "Nairobi": "ניירובי", "Ankara": "אנקרה", "Giza": "גיזה", "Sao Paulo": "סאו פאולו", "Guangzhou": "גואנגג'ואו", "Hyderabad": "היידראבאד"};
// places the list does not have: name, lat, lon, country, name in English
const MORE = [["סנטוריני", 36.4167, 25.4324, "GR", "Santorini"], ["מלטה", 35.8997, 14.5147, "MT", "Malta"], ["עוספיה", 32.7211, 35.0631, "IL", "Isfiya"], ["מצדה", 31.3156, 35.3536, "IL", "Masada"], ["תמנע", 29.7878, 34.9889, "IL", "Timna"]];
const loadSearch = () => searchRows || (searchRows = fetch('places/search.json').then(r => { if(!r.ok) throw new Error(r.status); return r.json(); })
  .then(rows => { const done = new Set(); return rows.map(r => { const en = r[1] || r[0], he = !done.has(en) && USUAL[en]; if(he) done.add(en);
    return {n: he || r[0], lat: r[2], lon: r[3], cc: r[4], pop: r[5], a: fold(he || r[0]), b: fold(r[1]), c: he ? fold(r[0]) : ''}; }).concat(MORE.map(([n, lat, lon, cc, en]) => ({n, lat, lon, cc, pop: 5000, a: fold(n), b: fold(en), c: ''}))); })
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
