/* The pictures of the places, with the clouds of the forecast in their sky.
   Every picture (skies/<name>.webp) comes with a mask of its landscape (skies/<name>-m.webp). Between the two go the low,
   medium and high clouds, each over as much of the sky as the forecast says. The chance gives the colours: red clouds over
   purple land, orange clouds over grey land, or dull blue all over; and in every one some windows and lamps are lit.
   Drawn once per picture, on one shared canvas. */
const Skies = (() => {
  // y of the horizon behind the landscape, and the part of the picture a strip shows (from the top; the height follows from its shape)
  const PICS = {lake: [.475, .30], eilat: [.40, .17], beersheva: [.56, .30], here: [.555, .30], hills: [.5, .31], coast: [.5, .17], haifa: [.46, .30], jerusalem: [.555, .27], telaviv: [.5, .25]};
  const VERT = `attribute vec2 p; varying vec2 v; void main(){ v = p*.5 + .5; gl_Position = vec4(p, 0., 1.); }`;
  const FRAG = `#extension GL_OES_standard_derivatives : enable
precision highp float;
varying vec2 v;
uniform sampler2D u_pic, u_mask;
uniform vec4 u_box;       // the part of the picture on the canvas: left, top, width, height
uniform vec3 u_level, u_deep;      // low, medium, high: the noise above the one is cloud, and above the other the thick of it
uniform vec3 u_pal[10];   // the sky by the sun, further, furthest; the land dark, middle, light; the clouds: feathers, lit side, body, belly
uniform float u_hor, u_seed, u_probe;
float hash(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y)*q.z); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*f*(f*(f*6. - 15.) + 10.);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float edge(float l, float n){ return clamp((n - l)/max(fwidth(n), 1e-4) + .5, 0., 1.); }      // a clean line, one point wide
vec3 ramp(vec3 a, vec3 b, vec3 c, float t){ return t < .5 ? mix(a, b, t*2.) : mix(b, c, t*2. - 1.); }
void main(){
  vec2 q = u_box.xy + vec2(v.x, 1. - v.y)*u_box.zw;
  vec3 pic = texture2D(u_pic, q).rgb; float land = texture2D(u_mask, q).r;
  float lum = dot(pic, vec3(.3, .5, .2));
  // the ceiling of clouds, seen from below: far ones are flat and close together
  float up = max(0., (u_hor - q.y)/u_hor), z = 1./(up + .16), haze = smoothstep(0., .06, up); vec2 P = vec2((q.x - .4)*z, z*1.15) + u_seed*vec2(13.7, 5.1);
  // high: long thin feathers; medium: rows of patches; low: heavier banks
  vec2 h = vec2(P.x*.8 + P.y*.45, P.y*2.1 - P.x*.3); h += .6*vec2(noise(h*.8 + 3.), noise(h*.8 + 9.));
  vec2 m = P*vec2(1.7, 2.9) + 40., mo = vec2(-.10, .16); m += .5*vec2(noise(m*1.1), noise(m*1.1 + 5.));
  vec2 b = P*vec2(1.0, 1.9) + 80., bo = vec2(-.13, .12); b += .55*vec2(noise(b*1.1), noise(b*1.1 + 5.));
  float nh = .75*noise(vec2(h.x*.9, h.y*2.6) + 20.) + .25*noise(vec2(h.x*2., h.y*5.) + 31.);
  float nm = .72*noise(m) + .28*noise(m*2.3 + 11.), nb = .75*noise(b) + .25*noise(b*2.2 + 17.);
  if(u_probe > .5){ gl_FragColor = vec4(nb, nm, nh, haze*(1. - land)); return; }      // the noise itself, for the levels
  vec3 sky = ramp(u_pal[0], u_pal[1], u_pal[2], smoothstep(.85, .22, lum));
  sky = mix(sky, mix(u_pal[6], u_pal[7], edge(u_deep.z, nh)*.55), edge(u_level.z, nh)*haze*.9);
  float um = .72*noise(m + mo) + .28*noise((m + mo)*2.3 + 11.), ub = .75*noise(b + bo) + .25*noise((b + bo)*2.2 + 17.);
  sky = mix(sky, mix(u_pal[8], u_pal[7], edge(.045, nm - um)), edge(u_level.y, nm)*haze);
  vec3 c = mix(u_pal[8], u_pal[9], edge(u_deep.x, nb)); c = mix(c, u_pal[7], edge(.05, nb - ub)*(1. - edge(u_deep.x, nb)));      // a dark belly, a lit edge toward the sun
  sky = mix(sky, c, edge(u_level.x, nb)*haze);
  // the land in the light of that sky
  vec3 ground = mix(ramp(u_pal[3], u_pal[4], u_pal[5], smoothstep(.06, .84, lum)), pic, .08);
  gl_FragColor = vec4(mix(sky, ground, land), 1.);
}`;
  let gl = null, cv = null, U = null, dead = false; const tex = {};
  function start(){
    if(gl || dead) return !!gl;
    cv = document.createElement('canvas'); gl = cv.getContext('webgl', {preserveDrawingBuffer: true, antialias: false}); if(!gl || !gl.getExtension('OES_standard_derivatives')){ gl = null; dead = true; return false; }
    cv.addEventListener('webglcontextlost', () => { gl = null; for(const k in tex) delete tex[k]; });
    const pr = gl.createProgram();
    for(const [t, s] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]){ const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh); if(!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) console.warn('[skies]', gl.getShaderInfoLog(sh)); gl.attachShader(pr, sh); }
    gl.linkProgram(pr); if(!gl.getProgramParameter(pr, gl.LINK_STATUS)){ gl = null; dead = true; return false; }
    gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    U = Object.fromEntries(['pic', 'mask', 'box', 'level', 'deep', 'pal', 'hor', 'seed', 'probe'].map(n => [n, gl.getUniformLocation(pr, 'u_' + n)])); gl.uniform1i(U.pic, 0); gl.uniform1i(U.mask, 1);
    return true;
  }
  const files = {};
  const image = src => files[src] = files[src] || new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => { delete files[src]; no(new Error(src)); }; im.src = src; });
  function texture(key, im){
    if(tex[key]) return tex[key]; const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
    for(const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return tex[key] = t;
  }

  /* the colours of the three skies: [the chance it is for, the sky by the sun, further, furthest, the land dark, middle, light, the clouds: feathers, lit side, body, belly] */
  const LOW = ['#b9c6d3', '#8fa1b6', '#5f748f', '#1a2a42', '#4c627f', '#a3b4c6', '#c3cdd8', '#cfd7e0', '#a3b0c1', '#6f8098'], MID = ['#f6ead6', '#d5cfcc', '#8b94a8', '#22252d', '#6b6c74', '#d8d3cb', '#f3a865', '#ffc98a', '#ee8d3f', '#bd6334'],
    HIGH = ['#ffd9a8', '#f2a07c', '#8a5a86', '#24133a', '#75426f', '#f0b3a8', '#e2502f', '#f7793c', '#c9341f', '#7f1a2b'];
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)/255), step = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a)/(b - a))); return x*x*(3 - 2*x); };
  const colours = v => { const a = step(26, 30, v), b = step(51, 55, v);      // the same bounds as the colours of the numbers
    return LOW.map((c, i) => { const l = rgb(c), m = rgb(MID[i]), h = rgb(HIGH[i]); return l.map((x, k) => { x += (m[k] - x)*a; return x + (h[k] - x)*b; }); }); };
  /* the lights, in thousandths of the picture. win: [x, y, width, height, columns, rows, column step, row step], about two of three are lit; dot: [x, y, size]; arch: [x, foot, width, height];
     lamp: [x, y, size of its light], and with a height: a street lamp on a post; house: [x, foot, size]; poly: corners */
  const LIGHTS = {
    telaviv: {win: [[58.5, 441.5, 8, 9, 3, 4, 10.5, 14.2], [146.5, 456, 5, 6.5, 3, 4, 7, 11.2], [13.5, 441.5, 4.5, 7, 3, 1, 11.2, 14], [103, 362, 3, 4.5, 3, 9, 5, 9.5], [203, 402, 3.5, 4.5, 3, 6, 6, 9.5], [332, 364, 3.5, 3, 3, 12, 5.5, 9], [303, 350, 3, 4, 2, 9, 5, 10], [267, 430, 3.5, 4, 3, 4, 6, 9], [229, 463, 5, 3, 3, 3, 7, 9.5], [385, 424, 3.5, 4, 4, 5, 7, 9.5], [505, 412, 3, 4, 2, 8, 6, 9.5], [618, 446, 3.5, 4, 5, 5, 6, 9.5], [682, 418, 3.5, 4.5, 3, 8, 6, 9.5], [566, 470, 4, 4, 4, 2, 8, 9], [444, 446, 3, 4, 3, 3, 5, 9]], dot: [[224, 621, 9]], lamp: [[172, 497, 9, 22], [262, 499, 8, 20], [352, 500, 8, 18], [438, 501, 7, 16], [520, 502, 6, 14], [600, 502, 6, 13]]},
    haifa: {dot: [[160, 546, 4], [222, 552, 4], [275, 526, 4], [317, 506, 4], [343, 548, 4], [393, 600, 4], [371, 618, 4], [303, 616, 4], [268, 632, 4], [417, 541, 4], [443, 577, 4], [452, 577, 4], [460, 577, 4], [507, 567, 4], [528, 546, 4], [543, 502, 4], [755, 455, 4], [776, 440, 4], [794, 463, 4], [824, 453, 4], [773, 602, 4], [801, 605, 4], [837, 583, 4], [743, 634, 4], [152, 560, 5], [170, 566, 5], [206, 568, 5], [250, 553, 5], [292, 556, 5], [330, 566, 5], [368, 534, 5], [381, 553, 5], [436, 566, 5], [488, 580, 5], [500, 517, 5], [900, 470, 4], [930, 500, 4], [880, 540, 4], [915, 566, 4], [955, 540, 4], [870, 610, 4], [193, 703, 4], [199, 703, 4], [187, 703, 4], [156, 722, 4], [166, 722, 4], [176, 722, 4]], arch: [[652, 527, 6, 11], [663, 527, 6, 11], [674, 527, 6, 11], [685, 527, 6, 11], [696, 527, 6, 11], [707, 527, 6, 11], [718, 527, 6, 11], [588, 616, 13, 10]], lamp: [[132, 625, 9], [103, 668, 7], [212, 670, 7], [342, 606, 8], [32, 690, 6]]},
    jerusalem: {arch: [[530, 623, 22, 28], [562, 618, 22, 25], [469, 665, 17, 27], [495, 664, 17, 27], [521, 662, 17, 25], [487, 603, 4, 9], [583, 532, 5, 9], [583, 559, 4, 8], [541, 577, 5, 9], [749, 545, 6, 13], [768, 547, 6, 13], [751, 446, 3, 6], [751, 470, 3, 6], [827, 543, 4, 9], [837, 542, 4, 9], [870, 541, 4, 9], [880, 541, 4, 9], [921, 560, 4, 9], [635, 527, 4, 7], [670, 531, 4, 7], [700, 520, 4, 7]], win: [[688, 548, 4, 6, 4, 2, 11, 16]], lamp: [[128, 602, 6, 12], [205, 600, 6, 12], [265, 601, 6, 12], [325, 604, 6, 12], [385, 608, 6, 12], [440, 612, 6, 12]]},
    beersheva: {win: [[683, 556, 2.5, 3, 3, 4, 5, 6], [722, 549, 2.5, 3, 2, 5, 5, 6], [738, 563, 2.5, 3, 3, 3, 5, 6], [760, 571, 2.5, 3, 3, 2, 5, 6], [805, 568, 2.5, 3, 3, 3, 5, 6], [820, 546, 2.5, 3, 3, 5, 5, 6], [848, 535, 2.5, 3, 3, 7, 5, 6], [880, 553, 2.5, 3, 3, 3, 5, 6], [650, 571, 2.5, 3, 4, 2, 6, 6], [908, 558, 2.5, 3, 3, 2, 5, 6]], lamp: [[168, 617, 11]]},
    here: {win: [[583.5, 645, 8, 12, 1, 1, 0, 0], [594.5, 623, 6.5, 9, 1, 1, 0, 0], [630.5, 645, 9, 11.5, 1, 1, 0, 0], [650, 645, 8, 11.5, 1, 1, 0, 0]], lamp: [[668, 652, 8, 26]]},
    hills: {house: [[640, 640, 26], [676, 632, 20], [712, 634, 24], [452, 668, 0]], lamp: [[326, 712, 11]]},
    coast: {poly: [[245, 243, 278, 243, 278, 259.5, 245, 259.5]], beam: [[280, 251, 1000, 189, 1000, 330]], win: [[257.5, 313.5, 5, 11, 1, 1, 0, 0]], arch: [[260.5, 438, 9, 18]], dot: [[868, 540, 5]]},
    lake: {poly: [[160, 725.5, 172, 684, 183.5, 725]], lamp: [[826, 652, 8]]},
    eilat: {win: [[943.1, 455, 4.2, 3.3, 5, 6, 7, 6.7], [845.1, 428.5, 5.2, 3.7, 3, 9, 8.6, 7.4], [886.7, 491.9, 5, 4.5, 6, 1, 8.3, 9.1], [893.1, 479.9, 5, 4.5, 5, 1, 8.4, 9.1], [899.6, 467.9, 5.2, 4.5, 4, 1, 8.6, 9.1], [906.1, 455.9, 5.4, 4.5, 3, 1, 8.9, 9.1], [912.7, 443.9, 5.7, 4.5, 2, 1, 9.6, 9.1], [757.4, 418.6, 4.7, 3.8, 3, 10, 7.8, 7.7], [790.8, 453.1, 4.9, 4.5, 5, 5, 8.2, 9], [682.4, 490.7, 4.8, 5.4, 7, 1, 8, 10.8], [689.6, 477, 4.7, 5.4, 6, 1, 7.9, 10.8], [696.8, 463.4, 4.7, 5.4, 5, 1, 7.8, 10.8], [703.9, 449.7, 4.5, 5.4, 4, 1, 7.6, 10.8], [711.1, 436, 4.4, 5.4, 3, 1, 7.3, 10.8], [636.3, 450.2, 4, 3.8, 3, 6, 6.7, 7.5], [600.2, 467.7, 5.6, 3.8, 3, 4, 9.3, 7.5], [536.6, 494.4, 4.9, 2.9, 5, 1, 8.2, 5.8], [542.1, 485.8, 5.2, 2.9, 4, 1, 8.7, 5.8], [547.7, 477.1, 5.7, 2.9, 3, 1, 9.4, 5.8], [552.7, 468.4, 4.4, 2.9, 3, 1, 7.3, 5.8], [558.1, 459.8, 4.6, 2.9, 2, 1, 7.7, 5.8], [503.3, 478.1, 5, 2.8, 2, 3, 8.2, 5.6], [218.3, 378.5, 8.5, 14.5, 6, 1, 11.7, 0]], arch: [[243.7, 442, 5, 11], [243.7, 467, 5, 11], [243.7, 492, 5, 11]], dot: [[442, 552, 5], [214, 512, 6], [228, 512, 6], [242, 512, 6]], lamp: [[30, 517, 7, 14], [95, 517, 7, 14], [160, 517, 7, 14]]}
  };
  const GLOW = '#ffd766';
  function lights(g, L, land){      // on a canvas whose unit is a thousandth of the picture
    const halo = (x, y, r) => { g.fillStyle = GLOW; for(const [k, a] of [[2.6, .16], [1.5, .26]]){ g.globalAlpha = a; g.beginPath(); g.arc(x, y, r*k, 0, 7); g.fill(); } g.globalAlpha = 1; };
    const shape = p => { g.beginPath(); for(let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fill(); };
    for(const p of L.beam || []){ g.globalAlpha = .38; g.fillStyle = GLOW; shape(p); g.globalAlpha = 1; }
    for(const [x, y, s] of L.house || []){ if(!s) continue; g.fillStyle = land; shape([x, y, x, y - s*.55, x + s*.5, y - s, x + s, y - s*.55, x + s, y]); g.fillStyle = GLOW; g.fillRect(x + s*.2, y - s*.44, s*.2, s*.24); g.fillRect(x + s*.6, y - s*.44, s*.2, s*.24); }
    for(const [x, y, s, post] of L.lamp || []){ const t = post ? y - post : y; if(post){ g.fillStyle = land; g.fillRect(x - .8, t, 1.6, post); } halo(x, t, s*.7); g.fillStyle = GLOW; g.beginPath(); g.arc(x, t, s*.36, 0, 7); g.fill(); }
    g.fillStyle = GLOW;
    for(const [x, y, w, h, n, m, dx, dy] of L.win || []) for(let i = 0; i < n; i++) for(let j = 0; j < m; j++) if(n*m === 1 || m === 1 || (i*7 + j*5 + Math.round(x)*3 + i*j*2) % 11 < 6) g.fillRect(x + i*dx, y + j*dy, w, h);
    for(const [x, y, s] of L.dot || []) g.fillRect(x - s/2, y - s/2, s, s);
    for(const [x, y, w, h] of L.arch || []){ g.beginPath(); g.moveTo(x - w/2, y); g.lineTo(x - w/2, y - h + w/2); g.arc(x, y - h + w/2, w/2, Math.PI, 0); g.lineTo(x + w/2, y); g.fill(); }
    for(const p of L.poly || []) shape(p);
  }
  // without a cloud forecast (far places, or an older one): the clouds such a chance usually comes with
  const usual = v => { const c = (v || 0)/100; return [.06 + .12*c, .08 + .42*c, .12 + .5*c]; };
  /* where the clouds of each height begin: the noise over this very sky was drawn small, and the level is the one that leaves
     as much of it above as the forecast has clouds. So a cover of 40% is 40% of the sky in the picture, whatever its shape */
  const NW = 120, NH = 90, noise = new Uint8Array(NW*NH*4); let H = null;
  function levels(){ gl.readPixels(0, 0, NW, NH, gl.RGBA, gl.UNSIGNED_BYTE, noise); H = [0, 1, 2].map(() => new Float64Array(256)); for(let i = 0; i < noise.length; i += 4) for(let k = 0; k < 3; k++) H[k][noise[i + k]] += noise[i + 3]; }
  function level(c, k){
    if(c < .008) return 9; if(c > .985) return -9; const h = H[k]; let left = c*h.reduce((a, b) => a + b, 0), j = 255;
    while(j > 0 && left > h[j]) left -= h[j--]; return (j + .5 - (h[j] ? left/h[j] : 0))/255;
  }
  /* paints canvas el: {pic, v: the chance in percent, clouds: [low, medium, high] 0-1 or null, seed, strip, scale: pixels to a point, if not the screen's} */
  async function paint(el, o){
    const name = PICS[o.pic] ? o.pic : 'here', my = el._sky = {}, [im, mask] = await Promise.all([image(`skies/${name}.webp`), image(`skies/${name}-m.webp`)]);
    const w = el.clientWidth, h = el.clientHeight; if(el._sky !== my || !w || !h) return false;
    const dpr = o.scale || Math.min(3, devicePixelRatio || 1), W = Math.round(w*dpr), H = Math.round(h*dpr), [hor, top] = PICS[name], r = w/h;
    if(el.width !== W || el.height !== H){ el.width = W; el.height = H; }
    const ctx = el.getContext('2d'), bh = Math.min(1, 1/r), bw = Math.min(1, r), y = o.strip ? Math.min(top, 1 - bh) : bh < .5 ? Math.max(0, hor - bh*.55) : r > 1 ? Math.min(top*.6, 1 - bh) : 0      // a wide, low one: around the horizon
      , x = (1 - bw)*(o.x == null ? .3 : o.x);
    const pal = colours(o.v || 0), shine = () => { ctx.save(); ctx.setTransform(W/bw/1000, 0, 0, H/bh/1000, -x*W/bw, -y*H/bh); lights(ctx, LIGHTS[name], `rgb(${pal[3].map(c => Math.round(c*255))})`); ctx.restore(); return true; };
    if(!start()){ ctx.drawImage(im, x*im.width, y*im.height, bw*im.width, bh*im.height, 0, 0, W, H); return shine(); }
    if(cv.width < Math.max(W, NW)) cv.width = Math.max(W, NW); if(cv.height < Math.max(H, NH)) cv.height = Math.max(H, NH);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texture(name, im)); gl.activeTexture(gl.TEXTURE1); const m = texture(name + '-m', mask); gl.bindTexture(gl.TEXTURE_2D, m);
    gl.uniform4f(U.box, x, y, bw, bh); gl.uniform1f(U.hor, hor); gl.uniform1f(U.seed, o.seed || 0);
    gl.uniform1f(U.probe, 1); gl.viewport(0, 0, NW, NH); gl.drawArrays(gl.TRIANGLES, 0, 3); { const c = o.clouds || usual(o.v); levels(); gl.uniform3fv(U.level, c.map(level)); gl.uniform3fv(U.deep, c.map((x, k) => level(x*.4, k))); }
    gl.uniform1f(U.probe, 0); gl.viewport(0, 0, W, H); gl.uniform3fv(U.pal, pal.flat()); gl.drawArrays(gl.TRIANGLES, 0, 3); ctx.drawImage(cv, 0, cv.height - H, W, H, 0, 0, W, H);
    return shine();
  }
  return {paint, usual, names: Object.keys(PICS)};
})();
