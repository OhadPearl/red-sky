/* The map behind the first screen: the countries and their towns (places/lands/, made by server/build_lands.py), which of them a place is in,
   where one lies in the picture, and the forecast over it out of the world's file. The map is one, and can be dragged from country to country and seen from
   afar: then it is drawn out of one file of the whole world (world.json). */
const Lands = (() => {
  const KMIN = 13, KMAX = 260, FAR = 20, NAMES = ['he', 'en', 'es', 'fr', 'de', 'it', 'pt', 'ru'], HOME_ZONES = /^(Israel|Asia\/(Jerusalem|Tel_Aviv|Gaza|Hebron))$/, D = Math.PI/180;
  const read = n => placeFile(`lands/${n}.json`).then(r => { if(!r.ok) throw new Error(r.status); return r.json(); });
  const turn = (x, mid) => x - 360*Math.round((x - mid)/360), clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  // Mercator, in degrees of longitude: a shape stays the same wherever the map is dragged to
  const mer = la => Math.asinh(Math.tan(la*D))/D, unmer = m => Math.atan(Math.sinh(m*D))/D;
  const named = (t, i) => t[i + NAMES.indexOf(LANG)] || t[i + 1];      // '' stands for the same as in English
  let index = null; const files = new Map(), ready = new Map();
  const once = id => { if(!files.has(id)) files.set(id, read(id).then(j => { const L = open(id, j); ready.set(id, L); return L; }).catch(e => { files.delete(id); throw e; })); return files.get(id); };
  const all = () => index || (index = read('index').catch(e => { index = null; throw e; }).then(ix => index = ix));

  // a file as it is used: each line as longitudes and latitudes one after the other
  function open(id, j){
    const a = j.a.map(l => { const o = new Float64Array(l.length); let x = 0, y = 0; for(let i = 0; i < l.length; i += 2){ o[i] = (x += l[i])/j.q; o[i + 1] = (y += l[i + 1])/j.q; } return o; }), [s, n, w, e] = j.b, cc = id.slice(0, 2);
    return {id, cc, a, b: j.b, mid: (w + e)/2, cos: Math.cos((s + n)/2*D), r: j.r, o: j.o, w: j.w, i: j.i || [], towns: id === 'IL' ? TOWNS : j.t.map((t, i) => ({id: 'l' + cc + i, name: named(t, 2), lat: t[0], lon: t[1], cc}))};
  }
  // the whole world in one, for the map from afar, and its large cities, the largest first. null until it is here; `then` is called when it comes
  let globe = null, asked = null;
  function world(then){
    if(globe) return globe; if(!asked) asked = read('world').then(j => { const L = open('world', {...j, b: [-90, 90, -180, 180], t: []}), c = j.c.split(' '), t = j.t.map((t, i) => ({id: 'w' + i, name: named(t, 2), lat: t[0], lon: t[1], cc: c[i]})); L.all = true; L.first = j.n + 2; L.towns = [...t.slice(0, j.n), TOWNS[1], TOWNS[0], ...t.slice(j.n), ...TOWNS.slice(2)]; return globe = L; }).catch(e => { asked = null; throw e; });
    asked.then(then || (() => {}), () => {}); return null;
  }
  // where no map could be had: the forecast alone, around the place
  const bare = p => ({id: 'bare', cc: p.cc, a: [], b: [p.lat - 2, p.lat + 2, p.lon - 2, p.lon + 2], mid: p.lon, cos: Math.cos(p.lat*D), r: [], o: [], w: [], towns: []});
  // inside its outlines, and how far from the nearest one (degrees)
  function within(L, p){
    const x = turn(p.lon, L.mid), y = p.lat; let c = false, near = 1e9;
    for(const ring of L.r) for(const k of ring){ const l = L.a[k < 0 ? ~k : k];
      for(let i = 2; i < l.length; i += 2){ const ax = l[i - 2], ay = l[i - 1], bx = l[i], by = l[i + 1];
        if((ay > y) !== (by > y) && x < (bx - ax)*(y - ay)/(by - ay) + ax) c = !c;
        const dx = (bx - ax)*L.cos, dy = by - ay, px = (x - ax)*L.cos, py = y - ay, f = clamp((px*dx + py*dy)/(dx*dx + dy*dy || 1), 0, 1), d = (px - f*dx)**2 + (py - f*dy)**2; if(d < near) near = d; } }
    return {c, near: Math.sqrt(near)};
  }
  const flat = (l, x, y) => { let c = false; for(let i = 0, j = l.length - 2; i < l.length; j = i, i += 2) if((l[i + 1] > y) !== (l[j + 1] > y) && x < (l[j] - l[i])*(y - l[i + 1])/(l[j + 1] - l[i + 1]) + l[i]) c = !c; return c; };
  const roomOf = b => (b[2] - b[1])*(b[4] - b[3]);
  async function find(p){
    if(inIsrael(p.lat, p.lon)) return once('IL');
    const ix = await all(); if(p.cc === 'IL' || p.cc === 'PS' || ix.il.some(l => flat(l, p.lon, p.lat))) return once('IL');
    const off = b => Math.hypot(Math.max(0, b[1] - p.lat, p.lat - b[2]), Math.max(0, b[3] - turn(p.lon, (b[3] + b[4])/2), turn(p.lon, (b[3] + b[4])/2) - b[4])*Math.cos(p.lat*D));
    const list = ix.l.filter(b => b[0] !== 'IL').map(b => [off(b), roomOf(b), b[0]]).sort((a, b) => a[0] - b[0] || a[1] - b[1]), some = list.filter(x => x[0] < .3), opened = await Promise.all((some.length ? some : list.slice(0, 1)).map(x => once(x[2])));
    const marks = opened.map(L => ({L, ...within(L, p)}));
    // the country that the list of places gives, where its border is near: the outlines are only rough
    return (p.cc && marks.find(m => m.L.cc === p.cc && (m.c || m.near < .2)) || marks.find(m => m.c) || marks.sort((a, b) => a.near - b.near)[0]).L;
  }
  // The country of a place: undefined while it is on its way (then `then` is called)
  let shown = {key: '', land: null}, wait = '';
  function of(p, then){
    const k = p.lat.toFixed(3) + ',' + p.lon.toFixed(3); if(shown.key === k) return shown.land;
    const home = inIsrael(p.lat, p.lon), L = home ? ready.get('IL') : shown.land && !['bare', 'IL'].includes(shown.land.id) && (!p.cc || shown.land.cc === p.cc) && within(shown.land, p).c && shown.land;
    if(L){ shown = {key: k, land: L}; wait = ''; return L; }
    if(wait !== k){ wait = k; find(p).catch(() => bare(p)).then(land => { if(wait !== k) return; wait = ''; shown = {key: k, land}; then(); }); }
    return undefined;
  }

  /* ---------- where the map lies in the picture: the middle (cx, cy in Mercator) is at x0, y0, and a degree of longitude is S wide ---------- */
  const frame = (cx, cy, S, x0, y0) => ({cx, cy, S, x0, y0, X: lo => x0 + (lo - cx)*S, Y: la => y0 - (mer(la) - cy)*S, lon: px => cx + (px - x0)/S, lat: py => unmer(cy - (py - y0)/S), m: py => cy - (py - y0)/S, at: q => turn(q.lon, cx)});
  // a country between the heading and the numbers, with the buttons at its side
  function layout(L, p, w, head, low){
    let [s, n, we, ea] = L.b; const x = turn(p.lon, L.mid); s = mer(Math.min(s, p.lat)); n = mer(Math.max(n, p.lat)); we = Math.min(we, x); ea = Math.max(ea, x);
    const top = head + 36, left = 16, wide = w - 16 - 50, high = Math.max(60, low - 8 - top), S = clamp(Math.min(wide/Math.max(.01, ea - we), high/Math.max(.01, n - s)), KMIN*L.cos, KMAX*L.cos);
    // the largest countries don't fit: the part around the place
    const mid = (a, b, room, at) => b - a <= room*1.001 ? (a + b)/2 : clamp(at, a + room/2, b - room/2);
    return frame(mid(we, ea, wide/S, x), mid(s, n, high/S, mer(p.lat)), S, left + wide/2, top + high/2);
  }
  // how small it can get: the whole world across the picture
  const least = (w, mx) => (w + 2*mx + 16)/360;
  // all that can be seen in the picture G (the numbers cover its lowest part), and G.mx, G.my around it, which comes into it while it is dragged
  const sight = G => [G.lon(-G.mx - 8), G.lon(G.w + G.mx + 8), G.lat(Math.min(G.H, G.low + 90) + G.my + 8), G.lat(-G.my - 8)];
  // the countries that show. Those that aren't here yet are sent for, and `then` is called as each comes; near.late: how many are missing
  function near(G, then){
    near.late = 0;
    if(!index || index.then){ if(then) all().then(then, () => {}); return G.land ? [G.land] : []; }
    const [x0, x1, y0, y1] = sight(G), out = [];
    for(const b of index.l){ const by = turn((b[3] + b[4])/2, G.cx) - (b[3] + b[4])/2; if(b[2] < y0 || b[1] > y1 || b[4] + by < x0 || b[3] + by > x1) continue;
      const L = ready.get(b[0]); if(L) out.push(L); else near.late++; if(L || !then) continue; if(!files.has(b[0])) once(b[0]).then(then, () => {}); else files.get(b[0]).then(then, () => {}); }
    return out;
  }
  const whole = async G => { await all(); const [x0, x1, y0, y1] = sight(G); await Promise.all(index.l.filter(b => { const by = turn((b[3] + b[4])/2, G.cx) - (b[3] + b[4])/2; return !(b[2] < y0 || b[1] > y1 || b[4] + by < x0 || b[3] + by > x1); }).map(b => once(b[0]).catch(() => {}))); };
  // the country in the middle of the picture; over the sea the nearest one, and the one that was there stays as long as it is about as near
  function under(G, was){
    const p = {lat: G.lat(G.mid[1]), lon: G.lon(G.mid[0])}, list = near(G).map(L => ({L, ...within(L, p)})), on = list.filter(m => m.c).sort((a, b) => a.L.a.length - b.L.a.length)[0]; if(on) return on.L;
    const best = list.sort((a, b) => a.near - b.near)[0], old = list.find(m => m.L === was); return old && old.near < best.near*1.7 ? was : best ? best.L : was;
  }

  /* ---------- the lines of the map ---------- */
  const mercator = L => { if(!L.m){ L.m = L.a.map(l => l.map((v, i) => i % 2 ? -mer(v) : v)); L.mb = L.m.map(edge); } };
  // a line in the picture's scale, without the points that are too close to tell apart
  function scaled(L, S){
    mercator(L);
    if(L.S !== S){ L.S = S; L.px = L.m.map(l => { const o = []; let px = 1e9, py = 1e9; for(let i = 0; i < l.length; i += 2){ const x = l[i]*S, y = l[i + 1]*S; if(!i || i === l.length - 2 || (x - px)**2 + (y - py)**2 > .5) o.push(px = x, py = y); } return o; });
      L.rings = L.r.map(r => { const o = []; for(const k of r){ const l = L.px[k < 0 ? ~k : k]; if(k < 0) for(let i = l.length - 2; i > 0; i -= 2) o.push(l[i], l[i + 1]); else for(let i = 0; i < l.length - 2; i += 2) o.push(l[i], l[i + 1]); } return [o, edge(o)]; }); L.edges = L.px.map(edge); }
    return L;
  }
  const edge = l => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for(let i = 0; i < l.length; i += 2){ if(l[i] < a) a = l[i]; if(l[i] > b) b = l[i]; if(l[i + 1] < c) c = l[i + 1]; if(l[i + 1] > d) d = l[i + 1]; } return [a, b, c, d]; };
  // a shape cut to the window, one side after the other
  function cut(l, [x0, x1, y0, y1]){
    for(const [i, at, s] of [[0, x0, 1], [0, x1, -1], [1, y0, 1], [1, y1, -1]]){ const o = [], n = l.length; if(!n) return l; let px = l[n - 2], py = l[n - 1], was = ((i ? py : px) - at)*s >= 0;
      for(let j = 0; j < n; j += 2){ const x = l[j], y = l[j + 1], is = ((i ? y : x) - at)*s >= 0; if(is !== was){ const f = (at - (i ? py : px))/((i ? y : x) - (i ? py : px)); o.push(px + (x - px)*f, py + (y - py)*f); } if(is) o.push(x, y); px = x; py = y; was = is; }
      l = o; }
    return l;
  }
  const out = (b, W) => b[1] < W[0] || b[0] > W[1] || b[3] < W[2] || b[2] > W[3], inn = (b, W) => b[0] >= W[0] && b[1] <= W[1] && b[2] >= W[2] && b[3] <= W[3];
  // one country on three paths: its land, its borders, and its lakes, each once (a lake on a border is in the files of both sides). The whole world stands three times side by side
  function* trace(L, G, land, line, lakes, had){ scaled(L, G.S); yield; for(const by of L.all ? [-360, 0, 360] : [turn(L.mid, G.cx) - L.mid]){ one(L, G, by, land, line, lakes, had); yield; } }
  function one(L, G, by, land, line, lakes, had){
    const dx = G.X(by), dy = G.Y(0), W = [-G.mx - 8 - dx, G.w + G.mx + 8 - dx, -G.my - 8 - dy, G.H + G.my + 8 - dy];
    const draw = (p, l, shut) => { p.moveTo(l[0] + dx, l[1] + dy); for(let i = 2; i < l.length; i += 2) p.lineTo(l[i] + dx, l[i + 1] + dy); if(shut) p.closePath(); };
    const dot = b => L.all && b[1] - b[0] < 3 && b[3] - b[2] < 3;      // the whole world: its smallest islands only from nearer
    for(const [l, b] of L.rings){ if(out(b, W) || dot(b)) continue; const c = inn(b, W) ? l : cut(l, W); if(c.length > 5) draw(land, c, true); }
    if(line) for(const k of L.o){ const b = L.edges[k], l = L.px[k]; if(out(b, W) || dot(b) && l[0] === l[l.length - 2] && l[1] === l[l.length - 1]) continue; if(inn(b, W)){ draw(line, l); continue; }
      let on = false; for(let i = 2; i < l.length; i += 2){ const a = l[i - 2], c = l[i - 1], x = l[i], y = l[i + 1]; if(Math.max(a, x) < W[0] || Math.min(a, x) > W[1] || Math.max(c, y) < W[2] || Math.min(c, y) > W[3]){ on = false; continue; }
        if(!on) line.moveTo(a + dx, c + dy); on = true; line.lineTo(x + dx, y + dy); } }
    if(lakes) for(const [n, k] of L.w){ const id = n + '_' + by; if(had.has(id) || out(L.edges[k], W)) continue; had.add(id); draw(lakes, L.px[k], true); }
  }
  // the lines of the map, ready to be drawn: all the countries of `list` faint, and `own` (if any) with its outline. In parts, for a map that is moving meanwhile
  function* lines(list, own, G){
    const o = {land: new Path2D(), line: new Path2D(), lakes: new Path2D(), ownLand: own && new Path2D(), ownLine: own && new Path2D()}, had = new Set();
    for(const L of list) yield* trace(L, G, o.land, o.line, o.lakes, had); if(own) yield* trace(own, G, o.ownLand, o.ownLine, null, had); return o;
  }
  function draw(c, o, thin = 1){
    const fill = (p, color, a) => { c.globalAlpha = a; c.fillStyle = color; c.fill(p, 'evenodd'); }, line = (p, w, a) => { c.globalAlpha = a; c.strokeStyle = '#0a1424'; c.lineWidth = w*thin; c.stroke(p); };
    c.lineJoin = c.lineCap = 'round'; fill(o.land, '#fff0d8', .1); if(o.ownLand) fill(o.ownLand, '#fff0d8', .18); line(o.line, 1, .3); if(o.ownLine) line(o.ownLine, 1.5, .85); fill(o.lakes, '#5f74ab', 1); c.globalAlpha = 1;
  }

  // points along the outline, or the lines of it that are asked for, for the names to keep off it
  function ink(L, G, some = L.o){
    mercator(L); const S = G.S, dx = G.X(turn(L.mid, G.cx) - L.mid), dy = G.Y(0), o = []; for(const k of some){ const l = L.m[k], b = L.mb[k], n = l.length; if(b[1]*S + dx < 0 || b[0]*S + dx > G.w || b[3]*S + dy < 0 || b[2]*S + dy > G.H) continue; let px = l[0]*S + dx, py = l[1]*S + dy;
      for(let i = 2; i < n; i += 2){ const x = l[i]*S + dx, y = l[i + 1]*S + dy; if(i < n - 2 && Math.abs(x - px) + Math.abs(y - py) < 3) continue; if(Math.max(x, px) > 0 && Math.min(x, px) < G.w && Math.max(y, py) > 0 && Math.min(y, py) < G.H){ const n = Math.min(60, Math.ceil(Math.hypot(x - px, y - py)/6)); for(let j = 0; j < n; j++) o.push([px + (x - px)*j/n, py + (y - py)*j/n]); } px = x; py = y; } }
    return o;
  }

  /* ---------- the chance at one sunrise or sunset out of the world's file, in strips of rows: those that show, and each once ---------- */
  const STRIP = 16, strips = new Map(); let run = '';
  const of2 = (meta, k) => { if(run !== meta.run){ strips.clear(); run = meta.run; } let m = strips.get(k); if(!m){ if(strips.size > 7) strips.delete(strips.keys().next().value); strips.set(k, m = new Map()); } return m; };
  const rowsIn = (meta, G) => [clamp(Math.floor((G.lat(G.low + 90 + G.my) + 90)/meta.res) - 2, 0, meta.nLat - 1), clamp(Math.ceil((G.lat(G.head - G.my) + 90)/meta.res) + 2, 0, meta.nLat - 1)];
  // what is here of it, as a grid over the picture; `full`: all of it. From afar the mean of m by m cells, as many as fall on one point of it
  const coarse = (meta, G) => { let m = 1; while(m < 8 && m*1.5*meta.res*G.S < 4) m *= 2; return m; };
  function grid(meta, k, G){
    const {res, nLon} = meta, m = of2(meta, k), [i0, i1] = rowsIn(meta, G), j0 = Math.floor((G.lon(-G.mx - 8) + 180)/res) - 2, n = Math.min(nLon, Math.ceil((G.lon(G.w + G.mx + 8) + 180)/res) + 2 - j0 + 1), src = new Uint8Array((i1 - i0 + 1)*n).fill(255); let full = true, any = false;
    for(let i = i0; i <= i1; i++){ const s = Math.floor(i/STRIP), b = m.get(s); if(!b || b.then){ full = false; continue; } any = true; const o = (i - s*STRIP)*nLon; for(let j = 0; j < n; j++) src[(i - i0)*n + j] = b[o + ((j0 + j) % nLon + nLon) % nLon]; }
    const m1 = coarse(meta, G); if(m1 === 1) return {src, full, any, R: {res, lat0: i0*res - 90, lon0: j0*res - 180, nLat: i1 - i0 + 1, nLon: n}};
    const a0 = Math.floor(i0/m1), b0 = Math.floor(j0/m1), nA = Math.floor(i1/m1) - a0 + 1, nB = Math.floor((j0 + n - 1)/m1) - b0 + 1, sum = new Float32Array(nA*nB), num = new Uint16Array(nA*nB), o = new Uint8Array(nA*nB);
    for(let i = i0; i <= i1; i++) for(let j = 0; j < n; j++){ const v = src[(i - i0)*n + j]; if(v === 255) continue; const q = (Math.floor(i/m1) - a0)*nB + Math.floor((j0 + j)/m1) - b0; sum[q] += v; num[q]++; }
    for(let q = 0; q < o.length; q++) o[q] = num[q] ? Math.round(sum[q]/num[q]) : 255;
    return {src: o, full, any, R: {res: res*m1, lat0: (a0*m1 + (m1 - 1)/2)*res - 90, lon0: (b0*m1 + (m1 - 1)/2)*res - 180, nLat: nA, nLon: nB}};
  }
  // one row of the whole world, or null while it isn't here
  const row = (meta, k, i) => { const s = Math.floor(i/STRIP), b = of2(meta, k).get(s); return b && !b.then ? b.subarray((i - s*STRIP)*meta.nLon, (i - s*STRIP + 1)*meta.nLon) : null; };
  // sends for what is missing, neighbouring strips in one request
  async function rows(get, meta, k, G){
    const {nLat, nLon} = meta, m = of2(meta, k), [i0, i1] = rowsIn(meta, G), want = [], jobs = []; for(let s = Math.floor(i0/STRIP); s <= Math.floor(i1/STRIP); s++){ const b = m.get(s); if(b && b.then) jobs.push(b); else if(!b) want.push(s); }
    for(let i = 0; i < want.length;){ let j = i; while(want[j + 1] === want[j] + 1) j++; const a = want[i], z = want[j], r0 = a*STRIP, r1 = Math.min(nLat, (z + 1)*STRIP), o = (k*nLat + r0)*nLon, c = new AbortController();
      const job = (async () => { try{ const q = await get('globe.bin?run=' + meta.run, {headers: {Range: `bytes=${o}-${o + (r1 - r0)*nLon - 1}`}, signal: c.signal}); if(q.status !== 206){ c.abort(); throw new Error('no ranges'); }
          const b = new Uint8Array(await q.arrayBuffer()); if(b.length !== (r1 - r0)*nLon) throw new Error('size'); for(let s = a; s <= z; s++) m.set(s, b.subarray((s - a)*STRIP*nLon, (s - a + 1)*STRIP*nLon)); }
        catch(e){ for(let s = a; s <= z; s++) m.delete(s); throw e; } })();
      for(let s = a; s <= z; s++) m.set(s, job); jobs.push(job); i = j + 1; }
    await Promise.all(jobs);
  }

  // Whoever didn't let the app know where they are: the city their phone's clock is named after. null: in Israel, or not known
  async function zone(tz){
    if(!tz || HOME_ZONES.test(tz)) return null; const all = await read('zones'); let z = all[tz]; if(typeof z === 'string') z = all[z];
    return z ? {id: 'zone', name: named(z, 2), lat: z[0], lon: z[1], tz} : null;
  }
  return {FAR, of, find, layout, frame, near, world, least, whole, under, lines, draw, ink, grid, row, rows, zone, mer, unmer};
})();
