// Runs the app's own score code (copied out of flat.html (the Open-Meteo map; the globe reads the server's numbers) at run time) and SunCalc on the cases in cases.json,
// so the Python port can be checked against it. Usage: node js_reference.mjs <suncalc.js> <cases.json> <out.json>
import fs from 'node:fs';
import vm from 'node:vm';

const [, , suncalcPath, casesPath, outPath] = process.argv;
const html = fs.readFileSync(new URL('../../flat.html', import.meta.url), 'utf8');
const pick = (from, to) => { const i = html.indexOf(from), j = html.indexOf(to, i); if (i < 0 || j < 0) throw new Error('not found: ' + from); return html.slice(i, j); };

const code = [
  "const D2R = Math.PI/180, R_EARTH = 6371, R_EFF = R_EARTH*1.15;",
  "const PATH_KM = 600;",
  pick('function sampleGrid(', 'const inGrid'),
  pick('const SLAB = ', 'function scoreBoth('),
].join('\n');
const ctx = { Math, console, Float32Array };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(suncalcPath, 'utf8') + '\nthis.SunCalc=window.SunCalc;', Object.assign(ctx, { window: {} }));
vm.runInContext(code + '\nthis.sampleGrid=sampleGrid; this.scoreFrom=scoreFrom;', ctx);

const C = JSON.parse(fs.readFileSync(casesPath, 'utf8'));
const g = C.grid; // {lat0, lon0, step, nLat, nLon, low:[], mid:[], high:[]}
const out = { scores: [], sun: [] };
for (const p of C.points) {
  const dLat = Math.cos(p.az * D2R()) / 111.32, dLon = Math.sin(p.az * D2R()) / (111.32 * Math.cos(p.lat * D2R()));
  const own = l => ctx.sampleGrid(g, l, p.lat, p.lon);
  const r = ctx.scoreFrom(own('low'), own('mid'), own('high'), (L, x) => ctx.sampleGrid(g, L, p.lat + x * dLat, p.lon + x * dLon));
  out.scores.push(r.s);
}
for (const q of C.sun) {
  const d = new Date(q.noon * 1000), t = ctx.SunCalc.getTimes(d, q.lat, q.lon);
  const az = m => { const pos = ctx.SunCalc.getPosition(t[m], q.lat, q.lon); return ((pos.azimuth * 180 / Math.PI) + 180 + 360) % 360; };
  out.sun.push({ rise: t.sunrise.getTime() / 1000, set: t.sunset.getTime() / 1000, azRise: az('sunrise'), azSet: az('sunset') });
}
fs.writeFileSync(outPath, JSON.stringify(out));
function D2R() { return Math.PI / 180; }
