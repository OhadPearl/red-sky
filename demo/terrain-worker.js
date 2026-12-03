/* Terrain worker: shadows cast by mountains, and the local horizon, from Mapterhorn elevation tiles
   (Terrarium encoding, 512 px WebP, https://mapterhorn.com/attribution).

   Messages in:
     {id, type: 'shade', z, x, y, dec, sunLon}     -> {id, png: ArrayBuffer}   256 px shadow image for tile z/x/y
     {id, type: 'horizon', lat, lon, azs}          -> {id, h0, hor: [deg...], at: [[m, m]...]}  horizon elevation in
                                                      each azimuth, and the distance and height of the ground that sets it
   dec (rad) and sunLon (deg) place the sun; the worker works out its altitude and direction at every pixel. */
const TILE = 'https://tiles.mapterhorn.com/{z}/{x}/{y}.webp', DEM_MAX = 12, SIZE = 512;
const D2R = Math.PI/180, R = 6371008.8, R_EFF = R/(1 - 0.13);        // standard refraction bends the line of sight
const SUN_R = 0.267;                                                  // the sun's radius, degrees

/* ---------- elevation tiles ---------- */
const cache = new Map(), CACHE_MAX = 60;
function dem(z, x, y){
  const n = 1 << z; x = ((x % n) + n) % n;
  if(y < 0 || y >= n) return Promise.resolve(null);
  const k = `${z}/${x}/${y}`;
  let p = cache.get(k);
  if(p){ cache.delete(k); cache.set(k, p); return p; }
  p = (async () => {
    try{
      const r = await fetch(TILE.replace('{z}', z).replace('{x}', x).replace('{y}', y));
      if(!r.ok) return null;
      const bm = await createImageBitmap(await r.blob());
      const c = new OffscreenCanvas(bm.width, bm.height), g = c.getContext('2d', {willReadFrequently: true});
      g.drawImage(bm, 0, 0);
      const d = g.getImageData(0, 0, bm.width, bm.height).data, h = new Float32Array(bm.width*bm.height);
      for(let i = 0; i < h.length; i++) h[i] = d[4*i]*256 + d[4*i+1] + d[4*i+2]/256 - 32768;
      return h;
    }catch(e){ return null; }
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

/* ---------- shadow tile ---------- */
const OUT = 256, STEP = SIZE/OUT;
async function shade(z, x, y, dec, sunLon){
  const out = new OffscreenCanvas(OUT, OUT), g = out.getContext('2d'), img = g.createImageData(OUT, OUT), px = img.data;
  const zd = Math.min(z, DEM_MAX), k = 2**(z - zd);                 // past the data's zoom: use the parent tile
  const xd = Math.floor(x/k), yd = Math.floor(y/k);
  // quick exit: the sun is well down over the whole tile (the night layer takes over)
  const corners = [[0, 0], [1, 0], [0, 1], [1, 1], [0.5, 0.5]].map(([a, b]) => {
    const lat = mercLat((y + b)*SIZE, z), lon = (x + a)/2**z*360 - 180; return sunHere(lat, lon, dec, sunLon).alt; });
  if(Math.max(...corners) < -2.5){ g.putImageData(img, 0, 0); return (await out.convertToBlob({type: 'image/png'})).arrayBuffer(); }
  const zf = Math.max(0, zd - 3), kf = 2**(zd - zf);                // far field: 8x coarser, 8x the reach
  const xf = Math.floor(xd/kf), yf = Math.floor(yd/kf);
  const [N, F] = await Promise.all([mosaic(zd, xd, yd), mosaic(zf, xf, yf)]);
  const hmax = Math.max(N.max, F.max);
  // position of this tile's pixel (0..SIZE) inside the near mosaic, and of the near mosaic inside the far one
  const sub = SIZE/k, ox = SIZE + (x - xd*k)*sub, oy = SIZE + (y - yd*k)*sub;
  const fox = (xd - 1)*SIZE/kf - (xf - 1)*SIZE, foy = (yd - 1)*SIZE/kf - (yf - 1)*SIZE;
  const latC = mercLat((yd + 0.5)*SIZE, zd);
  const mpp = 2*Math.PI*R*Math.cos(latC*D2R)/(SIZE*2**zd);            // metres per near pixel
  const hN = (cx, cy) => N.m[(cy|0)*N.W + (cx|0)];
  const hF = (cx, cy) => { const fx = fox + cx/kf, fy = foy + cy/kf;
    if(fx < 0 || fy < 0 || fx >= F.W || fy >= F.W) return null; return F.m[(fy|0)*F.W + (fx|0)]; };
  let sun;
  for(let oyi = 0; oyi < OUT; oyi++){
    for(let oxi = 0; oxi < OUT; oxi++){
      const cx = ox + (oxi + 0.5)*STEP/k, cy = oy + (oyi + 0.5)*STEP/k;
      if((oxi & 7) === 0){                                            // the sun, every 8 px
        const lat = mercLat((y*OUT + oyi + 0.5)*SIZE/OUT, z), lon = (x + (oxi + 0.5)/OUT)/2**z*360 - 180;
        sun = sunHere(lat, lon, dec, sunLon);
      }
      const alt = sun.alt;
      if(alt < -2.5) continue;
      const h0 = hN(cx, cy);
      if(h0 < -1e3) continue;
      // slope facing away from the sun
      const d = Math.max(1, 1/k);
      const gx = (hN(cx + d, cy) - hN(cx - d, cy))/(2*d*mpp), gy = (hN(cx, cy - d) - hN(cx, cy + d))/(2*d*mpp);
      const ca = Math.cos(alt*D2R), sa = Math.sin(alt*D2R);
      const facing = (-gx*sun.e*ca - gy*sun.n*ca + sa)/Math.hypot(gx, gy, 1);
      // march toward the sun and keep the highest angle the terrain rises above this pixel
      const tanTop = Math.tan((alt + SUN_R)*D2R);
      let best = -1e9, dist = 1.2, full = false;
      const sx = sun.e, sy = -sun.n;                                  // pixel y grows to the south
      while(true){
        const qx = cx + sx*dist, qy = cy + sy*dist;
        let h;
        if(qx >= 1 && qy >= 1 && qx < N.W - 1 && qy < N.W - 1) h = hN(qx, qy);
        else { h = hF(qx, qy); if(h == null) break; }
        const m = dist*mpp, a = (h - h0)/m - m/(2*R_EFF);
        if(a > best){ best = a; if(best > tanTop){ full = true; break; } }
        if((hmax - h0)/m - m/(2*R_EFF) < best || (hmax - h0)/m - m/(2*R_EFF) < Math.tan((alt - SUN_R)*D2R)) break;
        dist += Math.max(1, dist*0.035);
      }
      // share of the sun's disk above the terrain
      const lit = full ? 0 : smooth(-SUN_R, SUN_R, alt - Math.atan(best)/D2R);
      const shadow = 1 - lit*smooth(-0.03, 0.06, facing);
      // fade out as the sun goes down: past sunset the night layer does the darkening
      const a = shadow*0.62*(1 - smooth(0.8, 2.5, -alt));
      const i = 4*(oyi*OUT + oxi);
      px[i] = 14; px[i+1] = 18; px[i+2] = 40; px[i+3] = Math.round(255*Math.max(0, Math.min(1, a)));
    }
  }
  g.putImageData(img, 0, 0);
  return (await out.convertToBlob({type: 'image/png'})).arrayBuffer();
}

/* ---------- horizon around a point ---------- */
async function sampleLL(lat, lon, z){
  const n = 2**z, X = (lon + 180)/360*n, Y = (1 - Math.log(Math.tan(Math.PI/4 + lat*D2R/2))/Math.PI)/2*n;
  const tx = Math.floor(X), ty = Math.floor(Y), h = await dem(z, tx, ty);
  if(!h) return null;
  const px = Math.min(SIZE - 1, Math.floor((X - tx)*SIZE)), py = Math.min(SIZE - 1, Math.floor((Y - ty)*SIZE));
  return h[py*SIZE + px];
}
async function horizon(lat, lon, azs){
  const h0 = ((await sampleLL(lat, lon, DEM_MAX)) ?? 0) + 1.7;             // eye height at the marked spot
  const hor = [], at = [];
  for(const az of azs){
    const ce = Math.sin(az*D2R), cn = Math.cos(az*D2R);
    let best = -1e9, d = 30, bd = 0, bh = 0;                                           // from the next DEM cell out
    while(d < 250e3){
      const la = lat + cn*d/R/D2R, lo = lon + ce*d/(R*Math.cos(lat*D2R))/D2R;
      const z = d < 12e3 ? DEM_MAX : d < 50e3 ? 10 : 8;
      const h = await sampleLL(la, lo, z);
      if(h != null){ const a = (h - h0)/d - d/(2*R_EFF); if(a > best){ best = a; bd = d; bh = h; } }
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
  return (la, lo) => {
    const dl = la - lat, Y = (Yc + d1*dl + 0.5*d2*dl*dl)*SIZE, X = (lo + 180)*xs;
    const gx = Math.floor(X), gy = Math.floor(Y), tx = (gx >> 9) - x0, ty = (gy >> 9) - y0;    // SIZE = 512 = 2^9
    if(tx < 0 || ty < 0 || tx >= nx || ty > y1 - y0) return null;
    const h = tiles[ty*nx + tx];
    return h ? h[(gy & 511)*SIZE + (gx & 511)] : null;
  };
}
async function viewshed(lat, lon, range){
  const NG = 2048, cell = 2*range/NG, NEAR = 10e3;
  const [sN, sF] = await Promise.all([preload(lat, lon, NEAR, DEM_MAX), preload(lat, lon, range, 10)]);
  const h0 = (sN(lat, lon) ?? 0) + 1.7;
  const vis = new Uint8Array(NG*NG), kLat = 1/R/D2R, kLon = 1/(R*Math.cos(lat*D2R))/D2R;
  const rays = Math.ceil(2*Math.PI*range/cell*1.3), step = cell*0.7;
  for(let r = 0; r < rays; r++){
    const az = r/rays*2*Math.PI, ce = Math.sin(az), cn = Math.cos(az);
    let best = -1e9;
    for(let d = 30; d < range; d += d < NEAR ? Math.min(step, Math.max(15, d*0.02)) : step){
      const h = d < NEAR ? sN(lat + cn*d*kLat, lon + ce*d*kLon) : sF(lat + cn*d*kLat, lon + ce*d*kLon);
      if(h == null) continue;
      const a = (h - h0)/d - d/(2*R_EFF);
      if(a >= best){
        best = a;
        const ix = Math.floor((ce*d + range)/cell), iy = Math.floor((cn*d + range)/cell);
        if(ix >= 0 && iy >= 0 && ix < NG && iy < NG) vis[iy*NG + ix] = 255;
      }
    }
  }
  // the spot itself
  const c = NG >> 1; for(let dy = -2; dy <= 2; dy++) for(let dx = -2; dx <= 2; dx++) vis[(c + dy)*NG + c + dx] = 255;
  return {vis, NG, h0, box: [lon - range*kLon, lat - range*kLat, lon + range*kLon, lat + range*kLat]};
}

onmessage = async ({data: m}) => {
  try{
    if(m.type === 'shade'){ const png = await shade(m.z, m.x, m.y, m.dec, m.sunLon); postMessage({id: m.id, png}, [png]); }
    else if(m.type === 'view'){ const v = await viewshed(m.lat, m.lon, m.range); postMessage({id: m.id, ...v}, [v.vis.buffer]); }
    else if(m.type === 'horizon') postMessage({id: m.id, ...(await horizon(m.lat, m.lon, m.azs))});
  }catch(e){ postMessage({id: m.id, error: String(e)}); }
};
