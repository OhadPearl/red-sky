/* The way from one mode to the other. The button in the corner of each map is held and dragged along a bubble to the far side; the map then draws away
   until it is a globe, the globe turns once around, and comes down on the same place in the other mode.
   The two modes are two pages (index.html, map.html). Each draws its own half, and hands the globe over to the other at the moment it moves slowest:
   the angle, the speed, the forecast on it and a picture of its last frame wait in the session's storage.
   Loaded early on both pages. The globe itself (engine) is drawn in a worker while a page is still loading, so that it turns evenly meanwhile. */
const Cross = (() => {
  const KEY = 'redsky.cross', RAD = Math.PI/180, MASK = 'places/globe.webp', PULL = .5;
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a)*t, sm = (a, b, x) => { const t = clamp((x - a)/(b - a)); return t*t*(3 - 2*t); };
  const merc = la => Math.asinh(Math.tan(la*RAD))/RAD, clock = () => performance.timeOrigin + performance.now();

  /* ---------- the motion ---------- */
  // how far a globe that turns by itself has come at the time t (milliseconds): at a steady B degrees a second, and C more that fade in or out within tau seconds
  const drift = (a, t) => { const s = Math.max(0, (t - a.t0)/1000), e = Math.exp(-s/a.tau); return {th: a.th + a.B*s + a.C*(1 - e), w: a.B + a.C/a.tau*e}; };
  // The time of each frame, made even. The phone shows its frames at equal steps but tells their times a little early or late, and a motion that follows those trembles
  const even = () => { let was = 0, at = 0; return n => { if(!was) was = at = n; else { at += Math.max(1, Math.round((n - was)*.12))/.12; was = n; at += (n - at)*.08; } return performance.timeOrigin + at; }; };
  const size = () => Math.min(innerWidth*.4224, innerHeight*.3, 300);      // the globe's radius on this screen
  const lean = lat => clamp(lat*.33, -18, 18);      // from afar it is seen from nearer the equator
  const soft = (t, e) => mix(t*t*(3 - 2*t), 1 - (1 - t)**3, e);
  // from a flat map (a) to the globe (b): u is how much of the way. The map curves only when it is small enough for that to be seen
  const shape = (a, b, u) => ({R: Math.exp(mix(Math.log(a.R), Math.log(b.R), u)), lat: mix(a.lat, b.lat, sm(.36, .89, u)), x: mix(a.x || 0, 0, sm(0, 1, u)), y: mix(a.y || 0, 0, sm(0, 1, u)), bend: sm(.1, .39, u), curl: sm(.3, .98, u)});
  const away = (a, b, t) => shape(a, b, soft(clamp(t), .25)), down = (a, b, t) => { t = clamp(t); return shape(a, b, 1 - t*t*t*(t*(6*t - 15) + 10)); };
  // d degrees in the time t = 0..1 of T seconds, from the speed v0 to the speed v1 (degrees a second)
  const sweep = (d, T, v0, v1, t) => { t = clamp(t); return d*t*t*(3 - 2*t) + v0*T*t*(1 - t)**2 + v1*T*t*t*(t - 1); };
  // the next time, from `least` degrees on, that the globe's middle is at the longitude `to`
  const until = (lon, to, least) => { let d = ((to - lon) % 360 + 360) % 360; while(d < least) d += 360; return d; };

  /* ---------- the globe (runs here or in a worker: nothing from outside but `drift`) ----------
     The simple map's look is made here of two small pictures, the chance (E, one value a degree) and the land (M), with the map's own drawings laid over them around
     the place (A1, A2). Where the seam has passed it is clear, and God Mode's own globe shows through, which stands beneath in the same size and angle. */
  function engine(canvas, tell){
    const gl = canvas.getContext('webgl2', {antialias: true, alpha: true}); if(!gl) throw new Error('no webgl2');
    const RAD = Math.PI/180, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a)*t, sm = (a, b, x) => { const t = clamp((x - a)/(b - a)); return t*t*(3 - 2*t); };
    const program = (v, f) => { const p = gl.createProgram(); for(const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]){ const o = gl.createShader(t); gl.shaderSource(o, '#version 300 es\nprecision highp float;precision highp int;\n' + s); gl.compileShader(o); gl.attachShader(p, o); } gl.linkProgram(p);
      if(!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) + [...gl.getAttachedShaders(p)].map(s => gl.getShaderInfoLog(s)).join()); const u = {}; for(let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++){ const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } return {p, u}; };
    // a: degrees from the middle, Mercator (in degrees) and latitude. Flat, on the globe, or on the way between them, where the globe is still much larger than it will be
    const globe = program(`in vec3 a; uniform float R, lat0, m0, bend, curl, D; uniform vec2 half_, at; out vec2 v; out vec3 n;
      void main(){ float S = R*cos(lat0)*.017453293, l = a.x*.017453293, f = a.z*.017453293; vec3 plain = vec3(S*a.x, S*(a.y - m0), 0.), s = vec3(cos(f)*sin(l), sin(f)*cos(lat0) - cos(f)*sin(lat0)*cos(l), sin(f)*sin(lat0) + cos(f)*cos(lat0)*cos(l));
        float c = acos(clamp(s.z, -1., 1.)), K = max(curl, .002); vec2 dir = length(s.xy) > 1e-5 ? normalize(s.xy) : vec2(0.); vec3 P = mix(plain, curl > .999 ? R*s - vec3(0., 0., R) : vec3(sin(c*K)*dir, cos(c*K) - 1.)*R/K, bend); float w = (D - P.z)/D;
        gl_Position = vec4((P.xy + at*w)/half_, w*(1. - 1.2/w), w); v = a.xy; n = vec3(s.xy, cos(c*K)); }`,
     `in vec2 v; in vec3 n; uniform sampler2D M, E, A1, A2; uniform vec4 r1, r2, hg; uniform vec2 hn; uniform float th, lon0, w1, w2, seam, flip, warm, far, bend, glow, lit; out vec4 o;
      vec3 ramp(float p){ const vec3 c0 = vec3(132., 146., 196.), c1 = vec3(181., 146., 164.), c2 = vec3(242., 160., 102.), c3 = vec3(245., 130., 63.), c4 = vec3(236., 90., 38.), c5 = vec3(226., 74., 28.);
        return (p < 25. ? mix(c0, c1, p/25.) : p < 45. ? mix(c1, c2, (p - 25.)/20.) : p < 60. ? mix(c2, c3, (p - 45.)/15.) : p < 80. ? mix(c3, c4, (p - 60.)/20.) : mix(c4, c5, (p - 80.)/20.))/255.; }
      float heat(vec2 p){ vec2 i = floor(p), f = p - i, g = 1. - f, a = g*g*g/6., b = (4. - 6.*f*f + 3.*f*f*f)/6., c = (4. - 6.*g*g + 3.*g*g*g)/6., d = f*f*f/6., s0 = a + b, s1 = c + d, h0 = (i - .5 + b/s0)/hn, h1 = (i + 1.5 + d/s1)/hn;
        return 255.*(s0.y*(s0.x*textureLod(E, h0, 0.).r + s1.x*textureLod(E, vec2(h1.x, h0.y), 0.).r) + s1.y*(s0.x*textureLod(E, vec2(h0.x, h1.y), 0.).r + s1.x*textureLod(E, h1, 0.).r)); }
      vec3 over(vec3 c, sampler2D t, vec4 r, float w, float lo, float m, vec2 dx, vec2 dy, float in_){ if(w <= 0.) return c; vec2 q = vec2((mod(lo - r.x + 180., 360.) - 180.)/r.z, (r.y - m)/r.w), e = smoothstep(vec2(.5), vec2(in_), abs(q)); return mix(c, textureGrad(t, q + .5, dx/r.zw, dy/r.zw).rgb, w*e.x*e.y); }
      void main(){ float lo = lon0 + v.x, m = v.y; vec2 dx = vec2(dFdx(v.x), -dFdx(m)), dy = vec2(dFdy(v.x), -dFdy(m)); float la = atan(sinh(clamp(m, -250., 250.)*.017453293))*57.29578;
        vec3 c = ramp(warm*heat(vec2((lo - hg.x)/hg.z, (la - hg.y)/hg.w))), k = textureGrad(M, vec2(lo/360. + .5, .5 - m/360.), dx/360., dy/360.).rgb; c = mix(c, vec3(1., .941, .847), .1*k.r); c = mix(c, vec3(.039, .078, .141), .3*k.g); c = mix(c, vec3(.373, .455, .671), k.b);
        c = over(c, A1, r1, w1, lo, m, dx, dy, .36); c = over(c, A2, r2, w2, lo, m, dx, dy, .42);
        float e = th + clamp(v.x, -90., 90.) + (v.x - clamp(v.x, -90., 90.))*.1, a = abs(1. - flip - smoothstep(seam - 9., seam + 9., e)), d = (e - seam)/6.5, g = glow*exp(-d*d)*.85; c *= mix(1., .8 + .2*smoothstep(0., .55, n.z), far*bend); o = vec4(mix(c, vec3(1., .54, .28), g)*max(a, g)*lit, max(a, g)); if(lit < 1.) o.a = max(o.a, a); }`);
    const space = program('in vec2 a; void main(){ gl_Position = vec4(a, .9999, 1.); }',
     `uniform vec2 half_; uniform float q, star, th, g0, g1, flip, lit; uniform vec3 bg; out vec4 o; float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)))*43758.5453); }
      void main(){ vec2 p = gl_FragCoord.xy/q - half_, s = p + vec2(th*.55, 0.), id = floor(s/34.), f = fract(s/34.) - .5; vec3 c = bg; float r = h(id); if(r > .62){ vec2 at = vec2(h(id + 7.) - .5, h(id + 13.) - .5)*.8; float sz = mix(.45, 1.15, h(id + 3.)); c += vec3(1., .96, .9)*star*lit*mix(.25, .8, h(id + 5.))*smoothstep(sz + .5, sz - .3, length((f - at)*34.)); }
        float a = abs(1. - flip - smoothstep(-.25, .25, mix(g0, g1, normalize(p).x*.5 + .5) - .5)); o = vec4(c*a, a); }`);
    const points = (p, n, data) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW); const l = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 0, 0); return v; };
    const NX = 144, NY = 96, net = [], tri = []; for(let j = -1; j <= NY + 1; j++){ const m = clamp(-180 + 360*j/NY, -180, 180), la = j < 0 ? -90 : j > NY ? 90 : Math.atan(Math.sinh(m*RAD))/RAD; for(let i = 0; i <= NX; i++) net.push(-180 + 360*i/NX, m, la); }
    for(let j = 0; j < NY + 2; j++) for(let i = 0; i < NX; i++){ const a = j*(NX + 1) + i, b = a + NX + 1; tri.push(a, a + 1, b, a + 1, b + 1, b); }
    const mesh = points(globe.p, 3, net); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(tri), gl.STATIC_DRAW); const quad = points(space.p, 2, [-1, -1, 3, -1, -1, 3]);
    const ani = gl.getExtension('EXT_texture_filter_anisotropic'), tex = [0, 1, 2, 3].map(() => gl.createTexture()); let W = 1, H = 1, q = 1, box = [null, null], grid = [-180, -90, 1, 1, 1, 1], auto = null, turn = 0, warm = 0, masked = false, drawn = false;
    const fill = (i, src, mip, wrap) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[i]); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); if(src.data) gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, src.w, src.h, 0, gl.RED, gl.UNSIGNED_BYTE, src.data); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, src);
      if(mip) gl.generateMipmap(gl.TEXTURE_2D); for(const [k, v] of [[gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, wrap ? gl.REPEAT : gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); if(ani && mip) gl.texParameterf(gl.TEXTURE_2D, ani.TEXTURE_MAX_ANISOTROPY_EXT, 8); };
    for(let i = 0; i < 4; i++) fill(i, {data: new Uint8Array(i === 1 ? 1 : 4), w: 1, h: 1}, false, i < 2);
    const put = (u, o) => { for(const k in o) if(u[k] !== undefined){ const v = o[k]; typeof v === 'number' ? gl.uniform1f(u[k], v) : gl['uniform' + v.length + 'f'](u[k], ...v); } };
    // v: where it is looked at from (lon, lat), its radius R, how far it has turned (th), where the seam is (flip: this look comes after it and not before), how flat it is (bend, curl), and how far its middle is from the screen's (x, y)
    function draw(v){
      const S = v.R*Math.cos(v.lat*RAD)*RAD, L = Math.log(S), far = 1 - sm(Math.log(4), Math.log(16), L), seam = v.seam == null ? 1e6 : v.seam, th = v.th || 0, lit = v.lit == null ? 1 : v.lit, flip = v.flip ? 1 : 0, half_ = [W/2, H/2], g = d => sm(-20, 20, th + d - seam), part = (b, x, y) => b ? sm(Math.log(b.S*x), Math.log(b.S*y), L) : 0;
      gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.disable(gl.DEPTH_TEST); gl.useProgram(space.p); gl.bindVertexArray(quad);
      put(space.u, {half_, q, star: far*v.bend, th, g0: g(-80), g1: g(80), flip, lit, bg: [[10, 5], [20, 7], [36, 14]].map(([x, y]) => mix(x, y, far)/255)}); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.enable(gl.DEPTH_TEST); gl.useProgram(globe.p); gl.bindVertexArray(mesh); ['M', 'E', 'A1', 'A2'].forEach((n, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[i]); gl.uniform1i(globe.u[n], i); });
      put(globe.u, {R: v.R, lat0: v.lat*RAD, m0: Math.asinh(Math.tan(v.lat*RAD))/RAD, bend: v.bend, curl: v.curl, D: 1.5*H, half_, at: [v.x || 0, v.y || 0], th, lon0: v.lon, w1: part(box[0], .2, .45), w2: part(box[1], .16, .33), r1: box[0] ? box[0].r : [0, 0, 1, 1], r2: box[1] ? box[1].r : [0, 0, 1, 1], hg: grid.slice(0, 4), hn: grid.slice(4), seam, flip, warm: warm ? sm(0, 450, time() - warm) : 0, far, glow: v.glow || 0, lit});
      gl.drawElements(gl.TRIANGLES, tri.length, gl.UNSIGNED_INT, 0);
    }
    const next = typeof requestAnimationFrame === 'function' ? f => requestAnimationFrame(f) : f => setTimeout(f, 16), time = () => performance.timeOrigin + performance.now();
    // turning by itself, from the moment the land is here
    const loop = () => { turn = 0; if(!auto) return; if(masked){ const t = time(); if(auto.wait){ auto.t0 = t; auto.wait = false; } const d = drift(auto, t); if(auto.rise) auto.v.lit = sm(0, 700, t - auto.t0); draw({...auto.v, lon: auto.lon + d.th, th: d.th}); if(!drawn){ drawn = true; tell({did: 'draw', t0: auto.t0}); } } turn = next(loop); };
    return m => {
      if(m.do === 'draw'){ auto = null; draw(m.v); }
      else if(m.do === 'auto'){ auto = m.a; if(!turn) turn = next(loop); }
      else if(m.do === 'size'){ W = m.w; H = m.h; q = m.q; canvas.width = Math.round(W*q); canvas.height = Math.round(H*q); }
      else if(m.do === 'mask'){ const take = b => { fill(0, b, true, true); masked = true; tell({did: 'mask'}); }; if(m.bmp) take(m.bmp); else fetch(m.url).then(r => { if(!r.ok) throw new Error(r.status); return r.blob(); }).then(b => createImageBitmap(b)).then(take).catch(() => tell({did: 'nomask'})); }
      else if(m.do === 'heat'){ fill(1, m, false, true); grid = [m.lon, m.lat, m.res, m.res, m.w, m.h]; if(!warm) warm = m.slow ? time() : 1; }
      else if(m.do === 'tex'){ fill(m.i + 1, m.bmp, true, false); box[m.i - 1] = {r: m.r, S: m.S}; if(m.bmp.close) m.bmp.close(); }
      else if(m.do === 'rest') gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));      // comes back when all that was sent before is done
      else if(m.do === 'idle'){ box = [null, null]; for(const i of [2, 3]) fill(i, {data: new Uint8Array(4), w: 1, h: 1}); canvas.width = canvas.height = W = H = 1; }      // stays ready, without its large pictures
      else if(m.do === 'lost') return gl.isContextLost();
      else if(m.do === 'end'){ auto = null; const x = gl.getExtension('WEBGL_lose_context'); if(x) x.loseContext(); }
    };
  }
  // At most two dots a point: at three a full screen takes more than twice the memory, and the phone closes a page that asks for too much
  // A globe on the canvas cv. apart: in a worker, where there can be one. send(message, what goes over with it); `first` is called when it has drawn something
  function ball(cv, apart, first = () => {}){
    const url = new URL(MASK, location.href).href, hear = m => { if(m.did === 'draw') first(m.t0); if(m.did === 'nomask') fetch(url).then(r => r.blob()).then(b => createImageBitmap(b)).then(b => send({do: 'mask', bmp: b}, [b])).catch(() => {}); if(m.did === 'mask') o.land = true; if(m.did === 'fail') o.failed = true; };
    let send, w = null; const o = {land: false, failed: false, send: (m, t) => send(m, t), lost: () => !w && send({do: 'lost'}), size(q){ send({do: 'size', w: innerWidth, h: innerHeight, q: q || Math.min(2, devicePixelRatio || 1)}); }, end(){ send({do: 'end'}); if(w) setTimeout(() => w.terminate(), 100); }};
    if(apart && cv.transferControlToOffscreen && typeof Worker === 'function'){
      const src = `const drift = ${drift}, engine = ${engine}; let on = null; onmessage = e => { try{ if(e.data.do === 'start') on = engine(e.data.cv, m => postMessage(m)); else if(on) on(e.data); }catch(x){ postMessage({did: 'fail', why: String(x)}); } };`;
      w = new Worker(URL.createObjectURL(new Blob([src], {type: 'text/javascript'}))); w.onmessage = e => hear(e.data); w.onerror = () => { o.failed = true; }; const off = cv.transferControlToOffscreen(); w.postMessage({do: 'start', cv: off}, [off]); send = (m, t) => w.postMessage(m, t || []); }
    else { const on = engine(cv, hear); send = m => on(m); }
    o.size(); send({do: 'mask', url}); return o;
  }
  // A small one in a worker, drawn once and gone: the graphics chip's programs are compiled by then, which the first time takes long enough to swallow the finger's first drag
  function warm(){ try{ const cv = document.createElement('canvas'); if(!cv.transferControlToOffscreen) return; const g = ball(cv, true, () => g.end()); g.send({do: 'size', w: 48, h: 48, q: 1}); g.send({do: 'auto', a: {t0: clock(), th: 0, B: 0, C: 0, tau: 1, lon: 0, v: {lat: 0, R: 20, bend: 1, curl: 1}}}); setTimeout(g.end, 9000); }catch(e){} }

  // the chance over the world at one sunrise or sunset, as one value a degree: row(i) gives a row of the forecast's own grid, or null where it isn't here yet (calm)
  function coarse({res, nLat, nLon}, row){
    const m = Math.max(1, Math.round(1/res)), w = Math.floor(nLon/m), h = Math.floor((nLat - 1)/m) + 1, sum = new Float32Array(w*h), num = new Uint16Array(w*h), data = new Uint8Array(w*h);
    for(let i = 0; i < nLat; i++){ const r = row(i), o = Math.floor(i/m)*w; if(r) for(let j = 0; j < w*m; j++){ const v = r[j]; if(v === 255) continue; const q = o + Math.floor(j/m); sum[q] += v; num[q]++; } }
    for(let q = 0; q < data.length; q++) data[q] = num[q] ? Math.round(sum[q]/num[q]) : 0; return {data, w, h, res: res*m, lon: (m - 1)/2*res - 180, lat: (m - 1)/2*res - 90};
  }

  /* ---------- from page to page ---------- */
  const pack = b => { let s = ''; for(let i = 0; i < b.length; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, i + 8192)); return btoa(s); }, unpack = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  // In the app the next page takes this one's place instead of coming after it. No button there leads back, and a page kept for one (the phone keeps two) costs hundreds of megabytes
  const turnTo = url => { if(window.REDSKY_NATIVE) location.replace(url); else location.href = url; };
  // `state` is asked for at the last moment, when the other page takes over; the page goes on drawing until then. after(): lets go of what is large. The browser keeps the page
  // behind the next one, whole, and a phone has no room for both: the page that had just opened died, and came back without its globe
  function leave(url, state, cv, after){
    addEventListener('pagehide', () => { try{ const s = {...state(), t: Date.now()}; if(s.heat) s.heat = {...s.heat, data: pack(s.heat.data)}; try{ s.shot = cv.toDataURL('image/jpeg', .86); sessionStorage.setItem(KEY, JSON.stringify(s)); }catch(e){ delete s.shot; sessionStorage.setItem(KEY, JSON.stringify(s)); } }catch(e){} try{ after(); }catch(e){} }, {once: true});
    turnTo(url);
  }
  // what the other page has left for this one; null when it was opened in another way
  function arrive(to){ try{ const s = JSON.parse(sessionStorage.getItem(KEY)); sessionStorage.removeItem(KEY); if(!s || s.to !== to || Date.now() - s.t > 30000) return null; if(s.heat) s.heat.data = unpack(s.heat.data); return s; }catch(e){ return null; } }

  /* ---------- the button and its bubble ---------- */
  const css = document.createElement('style'); css.textContent = `.cx{position:fixed;right:max(8px,env(safe-area-inset-right,0px));width:min(377px,calc(100vw - 16px));height:56px;direction:ltr;pointer-events:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
.cx *{box-sizing:border-box}.cx>button{position:absolute;right:0;top:0;width:56px;height:56px;padding:0;display:grid;place-items:center;background:none;border:0;pointer-events:auto;touch-action:none;cursor:grab;-webkit-tap-highlight-color:transparent}.cx>button:active{cursor:grabbing}.cx>button::before{content:"";position:absolute;inset:-8px -8px -8px -18px}.cx>button svg{width:42px;height:42px;overflow:visible;position:relative}
.cx-t{position:absolute;top:0;height:56px;border-radius:28px;background:#182540;overflow:hidden;visibility:hidden}.cx-f{position:absolute;top:0;height:56px;border-radius:28px;background:#f0642e}.cx-p{position:absolute;top:4px;width:48px;height:48px;border-radius:50%;background:#182540}
.cx-w{position:absolute;top:0;height:56px;display:grid;place-items:center;padding-left:26px;font:700 19px/1 "Ohad Square",system-ui,sans-serif;color:#fff6ea;white-space:nowrap}.cx-v{position:absolute;top:0;height:56px;overflow:hidden}.cx-v .cx-w{color:#0a1424}
.cx-g{position:absolute;left:8px;top:8px;width:40px;height:40px;border-radius:50%;border:2px solid #ffc79c}.cx-a{position:absolute;left:58px;top:18px;width:52px;height:20px;overflow:visible}.cx-a path{fill:none;stroke:#ff8a4c;stroke-width:3;stroke-linecap:round;stroke-linejoin:round}`; document.head.append(css);
  const spring = (p, v, to, k, c, dt) => { const n = Math.max(1, Math.ceil(dt/.004)), h = dt/n; for(let i = 0; i < n; i++){ v += (-k*(p - to) - c*v)*h; p += v*h; } return [p, v]; };
  // box: the element with the button in it. word: what the bubble says. start(): it was touched; pull(x): it is x = 0..1 of the way over, also while it springs back; go(): it has arrived; buzz(strength)
  function knob(box, {word, start, pull, go, buzz}){
    const b = box.querySelector('button'), make = (c, h = '') => { const e = document.createElement('div'); e.className = c; e.innerHTML = h; return e; }, say = `<div class="cx-w" dir="auto">${word}</div>`, tube = make('cx-t', `${say}<svg class="cx-a" viewBox="0 0 52 20" aria-hidden="true"><path d="M9 2 2 10l7 8"/><path d="M28 2l-7 8 7 8"/><path d="M47 2l-7 8 7 8"/></svg><div class="cx-g"></div><div class="cx-f"></div><div class="cx-v">${say}</div><div class="cx-p"></div>`);
    tube.setAttribute('aria-hidden', 'true'); box.prepend(tube); const [w1, ar, ring, fl, w2, plate] = tube.children, ars = [...ar.children];
    let W = 377, press = null, open = 0, vo = 0, want = 0, x = 0, vx = 0, big = 1, vb = 0, q = 0, hint = -1, shut = 0, slide = null, t = -1, raf = 0, last = 0, pulled = 0;
    const wake = () => { if(!raf){ last = performance.now(); raf = requestAnimationFrame(beat); } };
    const lock = () => { x = 1; vx = 0; press = slide = null; t = 0; buzz(1); pull(1); go(); };
    b.addEventListener('pointerdown', e => { if(e.button || t >= 0 || slide || press) return; try{ b.setPointerCapture(e.pointerId); }catch(x){} W = box.offsetWidth; const again = hint >= 0 && open > .4; press = {id: e.pointerId, x: e.clientX, x0: x*(W - 56), at: q, again}; hint = -1; shut = 0; start(); buzz(.25); wake(); });
    const over = (p, e) => { const d = p.x - e.clientX; if(Math.abs(d) > 4) p.moved = true; if(p.moved) want = 1; p.to = clamp((p.x0 + d)/(W - 56)); if(p.to > .965) lock(); };
    b.addEventListener('pointermove', e => { if(press && e.pointerId === press.id) over(press, e); });
    // let go on the way: back. Only touched: the bubble opens for a moment and shows the way; touched again meanwhile, it goes by itself
    for(const n of ['pointerup', 'pointercancel']) b.addEventListener(n, e => { const p = press; if(!p || e.pointerId !== p.id) return; if(n === 'pointerup') over(p, e); if(t >= 0) return; press = null; if(n === 'pointerup' && !p.moved && q - p.at < .6){ if(p.again) return send(); want = 1; hint = q; shut = q + 1.9; } else shut = q + .32; });
    b.addEventListener('click', e => { if(e.detail === 0) send(); }); b.addEventListener('contextmenu', e => e.preventDefault());      // a keyboard's or a screen reader's
    function send(){ if(t >= 0 || slide) return; W = box.offsetWidth; if(open < .1) start(); want = 1; hint = -1; shut = 0; press = null; slide = {at: q + (open > .4 ? 0 : .28), from: x}; wake(); }
    function beat(n){
      raf = 0; const dt = Math.min(.05, Math.max(.001, (n - last)/1000)); last = n; q += dt; if(t >= 0) t += dt;
      if(press && q - press.at > .16) want = 1; if(shut && q > shut && !press){ want = 0; shut = 0; hint = -1; }
      if(t < 0){
        if(slide){ const s = clamp((q - slide.at)/.62); x = mix(slide.from, 1, s*s*(3 - 2*s)); if(s >= 1) lock(); }
        else if(press && press.to != null){ const was = x; x += (press.to - x)*(1 - Math.exp(-dt/.018)); vx = (x - was)/dt; }
        else { const h = hint >= 0 ? q - hint : 9; if(h < .95){ x = h > .18 ? .11*Math.sin(Math.PI*clamp((h - .18)/.77))**2 : 0; vx = 0; } else [x, vx] = spring(x, vx, 0, 210, 24, dt); if(Math.abs(x) < 4e-4 && Math.abs(vx) < .004) x = vx = 0; }
        if(x !== pulled){ pulled = x; pull(clamp(x)); } }
      [open, vo] = spring(open, vo, want, 190, 20, dt); [big, vb] = spring(big, vb, press && open < .2 && !want ? .84 : want ? 1.1 : 1, 420, 22, dt); paint();
      if(t < 0 ? press || slide || want || shut || x || Math.abs(open) > .002 || Math.abs(vo) > .01 || Math.abs(big - 1) > .002 : t < .6) raf = requestAnimationFrame(beat); else if(t < 0){ open = vo = 0; big = 1; paint(); }
    }
    function paint(){
      const g = t >= 0, o = clamp(open, 0, 1.06), kx = mix(W - 28, 28, x), c = g ? sm(0, .34, t) : 0, gone = g ? 1 - sm(.3, .5, t) : 1, L = g ? 0 : mix(W - 56, 0, o), R = g ? mix(W, 56, c) : W, fL = g ? 0 : clamp(kx - 28 - L, 0, 1e4);
      tube.style.cssText = `left:${L}px;width:${R - L}px;opacity:${g ? gone : sm(.02, .2, o)};visibility:${o > .02 && gone > 0 ? 'visible' : 'hidden'};transform-origin:${g ? '28px' : 'calc(100% - 28px)'} 50%;transform:scale(${g ? 1 + .25*sm(.3, .5, t) : mix(.7, 1, clamp(o*1.6))})`;
      w1.style.cssText = `left:${-L}px;width:${W}px;opacity:${g ? 0 : sm(.55, .95, o)}`; fl.style.cssText = `left:${fL}px;width:${R - L - fL}px`; w2.style.cssText = `left:${fL}px;width:${Math.max(0, R - L - fL)}px;opacity:${g ? 1 - sm(0, .15, t) : sm(.55, .95, o)}`; w2.firstChild.style.cssText = `left:${-L - fL}px;width:${W}px`;
      plate.style.cssText = `left:${fL + 4}px;opacity:${g ? 1 : sm(.1, .5, o)}`; const near = sm(.6, .96, x); ring.style.cssText = `opacity:${g ? 0 : sm(.7, 1, o)};border-color:${near > .3 ? '#ff8a4c' : '#ffc79c'};transform:scale(${1 + .18*near + .05*Math.sin(q*5)})`; ar.style.opacity = g ? 0 : sm(.6, 1, o)*(1 - sm(.55, .75, x)); ars.forEach((e, i) => e.style.opacity = .25 + .75*Math.max(0, Math.sin(q*5.2 + i)));
      const s = g ? (1 + .5*sm(0, .35, t))*(1 - sm(.3, .5, t)) : big; b.style.transform = `translateX(${kx - (W - 28)}px) scale(${s})`; b.style.visibility = s > .01 ? '' : 'hidden';
    }
    return {send, get busy(){ return t >= 0 || !!press || !!slide; },
      reset(){ cancelAnimationFrame(raf); raf = 0; press = slide = null; open = vo = want = x = vx = pulled = shut = 0; hint = t = -1; big = 1; vb = 0; b.style.transform = b.style.visibility = ''; W = box.offsetWidth || W; paint(); },
      pop(a){ const s = a <= 0 ? 0 : a >= 1 ? 1 : 1 + 2.7*(a - 1)**3 + 1.7*(a - 1)**2; b.style.transform = s === 1 ? '' : `scale(${s})`; b.style.visibility = s > .01 ? '' : 'hidden'; }};
  }
  return {PULL, RAD, clamp, mix, sm, merc, clock, even, drift, size, lean, away, down, sweep, until, coarse, ball, warm, turnTo, leave, arrive, knob, flat: {bend: 0, curl: 1}, round: {bend: 1, curl: 1}};
})();
