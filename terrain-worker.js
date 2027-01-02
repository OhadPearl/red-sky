/* Terrain worker: shadows cast by mountains, and the local horizon, from Mapterhorn elevation tiles
   (Terrarium encoding, 512 px WebP, https://mapterhorn.com/attribution).

   Messages in:
     {id, type: 'hzdem', z, x, y}                  -> elevation around tile z/x/y for its horizon map (GPU)
     {id, type: 'view', lat, lon}                  -> the point's field of view (nested grids)
     {id, type: 'stand', lat, lon, zs}             -> the ground all around a person at the point (stand.js), and which satellite pictures lie on
                                                      the ground that can be seen, of the zooms zs: [[index in zs, cell of its 3 x 3, how much of the view]...]
     {id, type: 'shapes'}                          -> the shapes of the clouds in that view: a picture that repeats itself, low, medium and high clouds in
                                                      its red, green and blue, each value as common as any other (so that the cover c is where it is over 1 - c)
     {id, type: 'horizon', lat, lon, azs}          -> {id, h0, hor: [deg...], at: [[m, m]...]}  horizon elevation in
                                                      each azimuth, and the distance and height of the ground that sets it
   dec (rad) and sunLon (deg) place the sun; the worker works out its altitude and direction at every pixel. */
const TILE = 'https://tiles.mapterhorn.com/{z}/{x}/{y}.webp', DEM_MAX = 12, SIZE = 512;
const D2R = Math.PI/180, R = 6371008.8, R_EFF = R/(1 - 0.13);        // standard refraction bends the line of sight
const SUN_R = 0.267;                                                  // the sun's radius, degrees

/* ---------- elevation tiles ---------- */
const cache = new Map(), CACHE_MAX = 60;
// Tiles that did not arrive (no connection): not remembered as "nothing there", as a missing tile (404, the open sea) is.
const lost = new Map(), LOST_FOR = 15000, pause = ms => new Promise(r => setTimeout(r, ms));
function dem(z, x, y){
  const n = 1 << z; x = ((x % n) + n) % n;
  if(y < 0 || y >= n) return Promise.resolve(null);
  const k = `${z}/${x}/${y}`;
  let p = cache.get(k);
  if(p){ cache.delete(k); cache.set(k, p); return p; }
  if(Date.now() - lost.get(k) < LOST_FOR) return Promise.resolve(null);      // just failed: the rays of one search ask for the same tile many times
  p = (async () => {
    try{
      const ask = () => fetch(TILE.replace('{z}', z).replace('{x}', x).replace('{y}', y)).then(r => { if(!r.ok && r.status !== 404) throw new Error(r.status); return r; });
      const r = await ask().catch(() => pause(500).then(ask)); lost.delete(k);      // a dropped one is asked for once more
      if(!r.ok) return null;
      const bm = await createImageBitmap(await r.blob());
      const c = new OffscreenCanvas(bm.width, bm.height), g = c.getContext('2d', {willReadFrequently: true});
      g.drawImage(bm, 0, 0);
      const d = g.getImageData(0, 0, bm.width, bm.height).data, h = new Float32Array(bm.width*bm.height);
      for(let i = 0; i < h.length; i++) h[i] = d[4*i]*256 + d[4*i+1] + d[4*i+2]/256 - 32768;
      return h;
    }catch(e){ lost.set(k, Date.now()); if(cache.get(k) === p) cache.delete(k); return null; }
  })();
  cache.set(k, p);
  while(cache.size > CACHE_MAX) cache.delete(cache.keys().next().value);
  return p;
}
// 3x3 tiles around (x, y) as one (3*SIZE)^2 grid; missing tiles are -1e4 (they never block the sun)
async function mosaic(z, x, y){
  const W = 3*SIZE, m = new Float32Array(W*W).fill(-1e4);
  const tiles = await Promise.all([-1, 0, 1].flatMap(dy => [-1, 0, 1].map(dx => dem(z, x + dx, y + dy))));
  let max = -1e4;
  tiles.forEach((h, i) => {
    if(!h) return;
    const ox = (i % 3)*SIZE, oy = Math.floor(i/3)*SIZE;
    for(let r = 0; r < SIZE; r++){
      const row = h.subarray(r*SIZE, r*SIZE + SIZE);
      m.set(row, (oy + r)*W + ox);
      for(let c = 0; c < SIZE; c++) if(row[c] > max) max = row[c];
    }
  });
  return {m, W, max};
}
const mercLat = (gy, z) => Math.atan(Math.sinh(Math.PI*(1 - 2*gy/(SIZE*2**z))))/D2R;

/* ---------- the sun at a place: altitude (deg, with refraction) and the direction toward it (east, north) ---------- */
function sunHere(lat, lon, dec, sunLon){
  const la = lat*D2R, H = (lon - sunLon)*D2R;
  const su = Math.sin(la)*Math.sin(dec) + Math.cos(la)*Math.cos(dec)*Math.cos(H);
  const se = -Math.cos(dec)*Math.sin(H);
  const sn = Math.cos(la)*Math.sin(dec) - Math.sin(la)*Math.cos(dec)*Math.cos(H);
  const geo = Math.asin(Math.max(-1, Math.min(1, su)))/D2R;
  const hl = Math.hypot(se, sn) || 1;
  return {alt: geo + refraction(geo), e: se/hl, n: sn/hl};
}
// Bennett's formula (degrees), held at its horizon value below it
const refraction = a => { a = Math.max(a, -1); return 1.02/Math.tan((a + 10.3/(a + 5.11))*D2R)/60; };
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a)/(b - a))); return t*t*(3 - 2*t); };

/* ---------- horizon map of a tile (for shadows at any time, drawn on the GPU) ----------
   For each of 256x256 pixels: how high the terrain rises above it, as an angle, in 16 directions (every 22.5°,
   clockwise from north). It doesn't depend on the time, so it is worked out once per tile; the map then compares
   the sun with it every frame. Packed as a 512x512 RGBA image: quadrant k (left-right, top-bottom) holds directions
   4k..4k+3 in R, G, B, A. Encoding: byte = (angle + 5°)·5, i.e. 0.2° steps from -5° to +46°. */
// It is worked out on the GPU (HZ_GEN_FS in map.html); the worker only gathers the elevation it needs:
// the 3x3 tiles around it at full detail and 3x3 tiles 8x coarser for distant mountains, plus where the tile sits.
async function horizonDem(z, x, y){
  const zd = Math.min(z, DEM_MAX), k = 2**(z - zd);
  const xd = Math.floor(x/k), yd = Math.floor(y/k);
  const zf = Math.max(0, zd - 3), kf = 2**(zd - zf), xf = Math.floor(xd/kf), yf = Math.floor(yd/kf);
  const [N, F] = await Promise.all([mosaic(zd, xd, yd), mosaic(zf, xf, yf)]);
  const sub = SIZE/k;
  return {N: N.m, F: F.m, W: N.W, k, kf, hmax: Math.max(N.max, F.max),
    ox: SIZE + (x - xd*k)*sub, oy: SIZE + (y - yd*k)*sub,
    fox: (xd - 1)*SIZE/kf - (xf - 1)*SIZE, foy: (yd - 1)*SIZE/kf - (yf - 1)*SIZE,
    mpp: 2*Math.PI*R*Math.cos(mercLat((yd + 0.5)*SIZE, zd)*D2R)/(SIZE*2**zd), reff: R_EFF};
}

/* ---------- horizon around a point ---------- */
async function sampleLL(lat, lon, z){
  const n = 2**z, X = (lon + 180)/360*n, Y = (1 - Math.log(Math.tan(Math.PI/4 + lat*D2R/2))/Math.PI)/2*n;
  const tx = Math.floor(X), ty = Math.floor(Y), h = await dem(z, tx, ty);
  if(!h) return null;
  const px = Math.min(SIZE - 1, Math.floor((X - tx)*SIZE)), py = Math.min(SIZE - 1, Math.floor((Y - ty)*SIZE));
  return h[py*SIZE + px];
}
// the ground of the point itself: without it there is nothing to work out (0 only where there is no tile: the sea)
async function groundAt(lat, lon){
  const h = await sampleLL(lat, lon, DEM_MAX); if(h != null) return h;
  const n = 2**DEM_MAX, x = Math.floor((lon + 180)/360*n), y = Math.floor((1 - Math.log(Math.tan(Math.PI/4 + lat*D2R/2))/Math.PI)/2*n);
  if(lost.has(`${DEM_MAX}/${((x % n) + n) % n}/${y}`)) throw new Error('no elevation'); return 0;
}
// Right next to the point a small step is not a ridge: the elevation has a cell every 20-30 m, with houses and trees in it.
// So a rise of up to 3 m within 30 m doesn't count; anything higher or further does.
const NEAR = 30, STEP = 3, smallRise = (d, h, ground) => d <= NEAR && h - ground <= STEP;
async function horizon(lat, lon, azs){
  const ground = await groundAt(lat, lon), h0 = ground + 1.7;                        // eye height at the marked spot
  const hor = [], at = [];
  for(const az of azs){
    const ce = Math.sin(az*D2R), cn = Math.cos(az*D2R);
    let best = -1e9, d = 30, bd = 0, bh = 0;                                           // from the next DEM cell out
    while(d < 250e3){
      const la = lat + cn*d/R/D2R, lo = lon + ce*d/(R*Math.cos(lat*D2R))/D2R;
      const z = d < 12e3 ? DEM_MAX : d < 50e3 ? 10 : 8;
      const h = await sampleLL(la, lo, z);
      if(h != null && !smallRise(d, h, ground)){ const a = (h - h0)/d - d/(2*R_EFF); if(a > best){ best = a; bd = d; bh = h; } }
      d += Math.max(30, d*0.02);
    }
    hor.push(Math.atan(best)/D2R); at.push([Math.round(bd), Math.round(bh)]);
  }
  return {h0, hor, at};
}

/* ---------- field of view: which ground can be seen from the point ----------
   Rays every ~0.06° out to `range` metres; along each ray a cell is visible when the ground there rises at least as
   high (as an angle from the eye, with the Earth's curvature) as everything nearer on the same ray.
   Result: NG x NG bytes (255 visible), rows from the south, on a local east/north grid centred on the point. */
async function preload(lat, lon, reach, z){
  const n = 2**z, kLat = reach/R/D2R, kLon = reach/(R*Math.cos(lat*D2R))/D2R;
  const mercY = la => (1 - Math.log(Math.tan(Math.PI/4 + la*D2R/2))/Math.PI)/2*n;
  const x0 = Math.floor((lon - kLon + 180)/360*n), x1 = Math.floor((lon + kLon + 180)/360*n);
  const y0 = Math.floor(mercY(lat + kLat)), y1 = Math.floor(mercY(lat - kLat)), nx = x1 - x0 + 1;
  const tiles = await Promise.all(Array.from({length: nx*(y1 - y0 + 1)}, (_, i) => dem(z, x0 + i % nx, y0 + Math.floor(i/nx))));
  // Mercator y is close to linear over this small area: a quadratic around the point is exact to well under a pixel
  const Yc = mercY(lat), e = 1e-3, d1 = (mercY(lat + e) - mercY(lat - e))/(2*e), d2 = (mercY(lat + e) - 2*Yc + mercY(lat - e))/(e*e);
  const xs = n/360*SIZE;
  const sample = (la, lo) => {
    const dl = la - lat, Y = (Yc + d1*dl + 0.5*d2*dl*dl)*SIZE, X = (lo + 180)*xs;
    const gx = Math.floor(X), gy = Math.floor(Y), tx = (gx >> 9) - x0, ty = (gy >> 9) - y0;    // SIZE = 512 = 2^9
    if(tx < 0 || ty < 0 || tx >= nx || ty > y1 - y0) return null;
    const h = tiles[ty*nx + tx];
    return h ? h[(gy & 511)*SIZE + (gx & 511)] : null;
  };
  sample.max = () => { let m = -1e4; for(const h of tiles) if(h) for(let i = 0; i < h.length; i++) if(h[i] > m) m = h[i]; return m; };
  return sample;
}
// Field of view. Output: nested grids around the point, each 2048x2048 and 4x the size of the one inside it
// (10, 39, 156 and 625 m cells out to 10, 40, 160 and 640 km), so the detail matches the elevation data at each
// distance. Elevation: 16-30 m out to 10 km, ~65 m to 40 km, ~130 m to 100 km, ~260 m to 200 km, ~520 m beyond.
// How far: no fixed limit. Each ray stops only when nothing further away could still be seen: when even the
// highest ground in the region would sit below the line of sight, given the curve of the Earth (that also bounds
// the whole search, at sqrt(2·R·h_eye) + sqrt(2·R·h_peak)).
const VIEW_LEVELS = [10e3, 40e3, 160e3, 640e3], VIEW_NG = 2048;
const DEM_TIERS = [[10e3, DEM_MAX], [40e3, 11], [100e3, 10], [200e3, 9], [Infinity, 8]];
async function viewshed(lat, lon){
  const sN = await preload(lat, lon, 10e3, DEM_MAX);
  const ground = await groundAt(lat, lon), h0 = ground + 1.7;
  // the highest ground that could matter: look over the widest area once, coarsely
  const coarse = await preload(lat, lon, 640e3, 5), hPeak = Math.max(0, coarse.max());
  const reach = Math.min(VIEW_LEVELS[VIEW_LEVELS.length - 1], Math.sqrt(2*R_EFF*Math.max(2, h0)) + Math.sqrt(2*R_EFF*(hPeak*1.2 + 150)) + 5e3);
  // elevation tiles for every distance band the search can reach
  const tiers = [];
  let inner = 0;
  for(const [outer, z] of DEM_TIERS){
    if(inner >= reach) break;
    tiers.push({outer: Math.min(outer, reach), s: z === DEM_MAX ? sN : await preload(lat, lon, Math.min(outer, reach), z)});
    inner = outer;
  }
  const kLat = 1/R/D2R, kLon = 1/(R*Math.cos(lat*D2R))/D2R;
  const levels = VIEW_LEVELS.map(half => ({half, cell: 2*half/VIEW_NG, vis: new Uint8Array(VIEW_NG*VIEW_NG)}));
  // The finest grid whose square holds this spot, by the same rule the map uses to read them (a hair inside the
  // square's edge). Choosing by distance instead left the corners of each square, past the circle, empty.
  const mark = (e, n) => {
    for(const L of levels){ const lim = L.half*0.998; if(Math.abs(e) >= lim || Math.abs(n) >= lim) continue;
      L.vis[Math.floor((n + L.half)/L.cell)*VIEW_NG + Math.floor((e + L.half)/L.cell)] = 255; return; }
  };
  const RAYS = 11600, hTop = hPeak*1.2 + 150;                   // ~1 cell apart even at a square's corners                    // coarse tiles smooth peaks down: allow for it
  let far = 0;
  for(let r = 0; r < RAYS; r++){
    const az = r/RAYS*2*Math.PI, ce = Math.sin(az), cn = Math.cos(az);
    const reachOut = 1/Math.max(Math.abs(ce), Math.abs(cn));       // along this ray a square of half-size h ends at h·reachOut
    let best = -1e9, t = 0;
    for(let d = 20; d < reach; ){
      while(d > tiers[t].outer) t++;
      const h = tiers[t].s(lat + cn*d*kLat, lon + ce*d*kLon);
      const curve = d/(2*R_EFF);
      if(h != null){
        const a = (h - h0)/d - curve;
        if(a >= best){ if(!smallRise(d, h, ground)) best = a; mark(ce*d, cn*d); if(d > far) far = d; }
      }
      if((hTop - h0)/d - curve < best) break;                    // nothing further can rise into view
      const L = levels.find(L => d < L.half*reachOut*0.998) || levels[levels.length - 1];   // step by the grid being filled
      d += Math.max(8, L.cell*0.7);
    }
  }
  const L0 = levels[0], c = VIEW_NG >> 1;                        // the spot itself
  for(let dy = -2; dy <= 2; dy++) for(let dx = -2; dx <= 2; dx++) L0.vis[(c + dy)*VIEW_NG + c + dx] = 255;
  return {h0, reach, far, NG: VIEW_NG,
    levels: levels.map(L => ({vis: L.vis, box: [lon - L.half*kLon, lat - L.half*kLat, lon + L.half*kLon, lat + L.half*kLat]}))};
}

/* ---------- the view from the ground: what stands around a person at the point ----------
   AZ directions (every 1/8 of a degree, clockwise from north) by NR rings, each ring STAND_Q further out than the one before, from 2 m to as
   far as anything can be seen. For every spot of this net: how high the ground there stands over the eye (the tangent of the angle, with the
   curve of the Earth and the bend of light in it), by the highest ground inside the ring, so that no ridge falls between two rings; and which
   way it slopes, or that it is water. The eye is 2 m over the ground. */
const STAND_AZ = 2880, STAND_NR = 220, STAND_D0 = 2, EYE = 2, SLIVER = 1.5;
async function stand(lat, lon, zs = []){
  const sN = await preload(lat, lon, 10e3, DEM_MAX), ground0 = await groundAt(lat, lon);
  const coarse = await preload(lat, lon, 640e3, 5), hPeak = Math.max(0, coarse.max());
  const reach = Math.min(640e3, Math.sqrt(2*R_EFF*Math.max(2, ground0 + EYE)) + Math.sqrt(2*R_EFF*(hPeak*1.2 + 150)) + 5e3);
  const tiers = []; let inner = 0;
  for(const [outer, z] of DEM_TIERS){ if(inner >= reach) break; tiers.push({outer: Math.min(outer, reach), cell: 2*Math.PI*R*Math.cos(lat*D2R)/(SIZE*2**z), s: z === DEM_MAX ? sN : await preload(lat, lon, Math.min(outer, reach), z)}); inner = outer; }
  const kLat = 1/R/D2R, kLon = 1/(R*Math.cos(lat*D2R))/D2R;
  // between the cells of the elevation in straight lines: up close the cells themselves would stand there as steps
  const c0 = tiers[0].cell, near = (e, n) => {
    const at = (x, y) => { const h = sN(lat + y*c0*kLat, lon + x*c0*kLon); return h == null ? 0 : h; }, x = e/c0, y = n/c0, i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j;
    return (at(i, j)*(1 - f) + at(i + 1, j)*f)*(1 - g) + (at(i, j + 1)*(1 - f) + at(i + 1, j + 1)*f)*g; };
  const ground = near(0, 0), h0 = ground + EYE, hTop = hPeak*1.2 + 150, Q = (reach/STAND_D0)**(1/(STAND_NR - 1));
  const ang = new Float32Array(STAND_AZ*STAND_NR), nor = new Int8Array(STAND_AZ*STAND_NR*4), hor = new Float32Array(STAND_AZ), far = new Float32Array(STAND_AZ);
  // around the point 3 x 3 pictures of each zoom, the point in the middle one; a spot takes the finest that has it, and near that one's edge also the next (as in stand.js)
  const X0 = (lon + 180)/360, Y0 = (1 - Math.asinh(Math.tan(lat*D2R))/Math.PI)/2, co = Math.cos(lat*D2R), ta = Math.tan(lat*D2R), seen = new Float32Array(zs.length*9), grid = zs.map(z => ({n: 2**z, x: X0*2**z % 1 + 1, y: Y0*2**z % 1 + 1}));
  const cover = (e, n, much) => { e /= R; n /= R; const wx = e/co/2/Math.PI, wy = -(n + n*n*ta/2 + n*n*n*(1 + 2*ta*ta)/6)/co/2/Math.PI;
    for(let l = 0; l < grid.length; l++){ const g = grid[l], x = g.x + wx*g.n, y = g.y + wy*g.n, m = Math.min(x, y, 3 - x, 3 - y); if(m <= 0) continue; seen[l*9 + Math.floor(y)*3 + Math.floor(x)] += much; if(m > .25) return; } };
  for(let i = 0; i < STAND_AZ; i++){
    const az = i/STAND_AZ*2*Math.PI, ce = Math.sin(az), cn = Math.cos(az); let best = -1e9, t = 0, over = false;
    for(let j = 0; j < STAND_NR; j++){
      const k = i*STAND_NR + j, mid = STAND_D0*Q**j, a0 = mid/Math.sqrt(Q), a1 = mid*Math.sqrt(Q);
      if(over){ ang[k] = best - 1e-4; nor[4*k + 2] = 127; continue; }      // nothing further can rise into view
      while(mid > tiers[t].outer && t < tiers.length - 1) t++;
      const T = tiers[t], get = d => { if(d < 5e3) return near(ce*d, cn*d); const h = T.s(lat + cn*d*kLat, lon + ce*d*kLon); return h == null ? 0 : h; };
      const n = Math.max(1, Math.ceil((a1 - a0)/Math.max(8, T.cell*.7))); let top = -1e9, td = mid, th = 0;
      for(let q = 0; q < n; q++){ const d = a0 + (q + .5)/n*(a1 - a0); let h = get(d); if(smallRise(d, h, ground)) h = Math.min(h, ground); const a = (h - h0)/d - d/(2*R_EFF); if(a > top){ top = a; td = d; th = h; } }
      ang[k] = top; if(top > best){ if(!(i & 1)) cover(ce*mid, cn*mid, Math.min(.05, top - best)); best = top; far[i] = td; }
      // the slope, by the ground a step away on each side
      const s = Math.max(T.cell, td*.004), e = ce*td, nn = cn*td, g = (x, y) => { if(td < 5e3) return near(x, y); const h = T.s(lat + y*kLat, lon + x*kLon); return h == null ? 0 : h; };
      const E = g(e + s, nn), W = g(e - s, nn), N = g(e, nn + s), S = g(e, nn - s), sx = (W - E)/(2*s), sy = (S - N)/(2*s), l = Math.hypot(sx, sy, 1);
      nor[4*k] = Math.round(sx/l*127); nor[4*k + 1] = Math.round(sy/l*127); nor[4*k + 2] = Math.round(127/l);
      // water: the sea is at 0; a lake is level over a long way in every direction (a field that is level for a few cells is not one)
      const level = (q, by) => Math.abs(g(e + q, nn) - th) < by && Math.abs(g(e - q, nn) - th) < by && Math.abs(g(e, nn + q) - th) < by && Math.abs(g(e, nn - q) - th) < by;
      nor[4*k + 3] = Math.abs(th) < .05 ? (level(s, .3) ? 127 : 0) : level(s, .02) && level(3*s, .02) && level(Math.max(6*s, 180), .02) ? 127 : 0;
      if((hTop - h0)/a1 - a1/(2*R_EFF) < best) over = true;
    }
    hor[i] = best;
  }
  // a picture that would show only as a sliver is left out, and the next coarser one that lies there too takes its place (so no spot is left without)
  for(let l = 0; l < zs.length - 1; l++) for(let c = 0; c < 9; c++){ const k = l*9 + c; if(!seen[k] || seen[k] >= SLIVER) continue;
    const at = (v, d, z) => Math.floor((Math.floor(v*2**zs[l]) + d)/2**(zs[l] - z)) - Math.floor(v*2**z) + 1, z = zs[l + 1]; seen[k + 9 - c + at(Y0, Math.floor(c/3) - 1, z)*3 + at(X0, c % 3 - 1, z)] += seen[k]; seen[k] = 0; }
  return {ang, nor, hor, far, AZ: STAND_AZ, NR: STAND_NR, D0: STAND_D0, Q, ground, h0, pics: [...seen].map((a, k) => [Math.floor(k/9), k % 9, a]).filter(p => p[2] > 0).sort((a, b) => b[2] - a[2])};
}

const SHAPES_N = 512;
function shapes(){
  const N = SHAPES_N, out = new Uint8Array(N*N*4);
  const rnd = (x, y, s) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0)/4294967296; };
  const table = (px, py, s) => { const g = new Float32Array(px*py*2); for(let i = 0; i < px*py; i++){ const a = rnd(i % px, Math.floor(i/px), s)*2*Math.PI; g[2*i] = Math.cos(a); g[2*i + 1] = Math.sin(a); } return g; };
  // soft noise that repeats after px by py cells
  const soft = (px, py, s) => { const g = table(px, py, s); return (u, v) => { let x = u*px, y = v*py; const i = Math.floor(x), j = Math.floor(y); x -= i; y -= j; const a = ((i % px) + px) % px, b = (a + 1) % px, c = ((j % py) + py) % py, d = (c + 1) % py, fx = x*x*x*(x*(6*x - 15) + 10), fy = y*y*y*(y*(6*y - 15) + 10);
    const k = (i, j, x, y) => { const o = 2*(j*px + i); return g[o]*x + g[o + 1]*y; }, p = k(a, c, x, y), q = k(b, c, x - 1, y), r = k(a, d, x, y - 1), t = k(b, d, x - 1, y - 1); return (p + (q - p)*fx)*(1 - fy) + (r + (t - r)*fx)*fy; }; };
  const layers = (px, py, n, s, keep = .5) => { const f = Array.from({length: n}, (_, i) => soft(px << i, py << i, s + i)); return (u, v) => { let a = 1, t = 0; for(const q of f){ t += a*q(u, v); a *= keep; } return t; }; };
  // round lumps: how near the nearest of points strewn one to a cell
  const lumps = (n, s) => { const P = new Float32Array(n*n*2); for(let i = 0; i < n*n; i++){ P[2*i] = rnd(i, 1, s); P[2*i + 1] = rnd(i, 2, s); }
    return (u, v) => { const x = u*n, y = v*n, i = Math.floor(x), j = Math.floor(y); let m = 9; for(let b = -1; b < 2; b++) for(let a = -1; a < 2; a++){ const o = 2*((((j + b) % n + n) % n)*n + ((i + a) % n + n) % n), dx = i + a + P[o] - x, dy = j + b + P[o + 1] - y, d = dx*dx + dy*dy; if(d < m) m = d; } return 1 - Math.sqrt(m); }; };
  const lowA = layers(5, 5, 6, 11, .52), lowB = lumps(9, 21), lowC = lumps(21, 22), midA = layers(4, 4, 5, 31), midB = lumps(26, 41), midC = layers(13, 13, 3, 45), hiW = layers(3, 3, 3, 51), hiA = layers(3, 11, 5, 61, .58), hiB = layers(2, 3, 3, 71);
  const kinds = [(u, v) => lowA(u, v) + .34*lowB(u, v) + .17*lowC(u, v), (u, v) => { const w = midC(u, v)*.012; return midA(u, v) + .3*midB(u + w, v - w) + .12*midC(u, v); }, (u, v) => { const w = hiW(u, v); return hiA(u + .05*w, v + .11*w) + .9*hiB(u, v); }];
  const f = new Float32Array(N*N), B = 8192;
  kinds.forEach((kind, k) => { let lo = 1e9, hi = -1e9; for(let j = 0; j < N; j++) for(let i = 0; i < N; i++){ const q = f[j*N + i] = kind(i/N, j/N); if(q < lo) lo = q; if(q > hi) hi = q; }
    const n = new Uint32Array(B + 1), at = q => Math.min(B - 1, Math.floor((q - lo)/(hi - lo)*B)); for(const q of f) n[at(q) + 1]++; for(let i = 1; i <= B; i++) n[i] += n[i - 1];
    for(let i = 0; i < f.length; i++){ const a = at(f[i]); out[4*i + k] = Math.round((n[a] + n[a + 1])/2/f.length*255); } });
  for(let i = 3; i < out.length; i += 4) out[i] = 255;
  return {px: out, N};
}

onmessage = async ({data: m}) => {
  try{
    if(m.type === 'view'){ const v = await viewshed(m.lat, m.lon); postMessage({id: m.id, ...v}, v.levels.map(L => L.vis.buffer)); }
    else if(m.type === 'stand'){ const v = await stand(m.lat, m.lon, m.zs); postMessage({id: m.id, ...v}, [v.ang.buffer, v.nor.buffer, v.hor.buffer, v.far.buffer]); }
    else if(m.type === 'shapes'){ const v = shapes(); postMessage({id: m.id, ...v}, [v.px.buffer]); }
    else if(m.type === 'hzdem'){ const d = await horizonDem(m.z, m.x, m.y); postMessage({id: m.id, ...d}, [d.N.buffer, d.F.buffer]); }
    else if(m.type === 'elev') postMessage({id: m.id, h: await sampleLL(m.lat, m.lon, DEM_MAX)});
    else if(m.type === 'horizon') postMessage({id: m.id, ...(await horizon(m.lat, m.lon, m.azs))});
  }catch(e){ postMessage({id: m.id, error: String(e)}); }
};
