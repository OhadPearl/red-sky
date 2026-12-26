/* The pictures of the places, with the clouds of the forecast in their sky.
   Every picture (skies/<name>.webp) comes with a mask of its landscape (skies/<name>-m.webp). Between the two go the low,
   medium and high clouds, as much of each as the forecast has over the place, and all of it takes its colour from the
   chance: red clouds under a burning sky, or grey ones under a pale one. Drawn once per picture, on one shared canvas. */
const Skies = (() => {
  // y of the horizon behind the landscape, and the part of the picture a strip shows (from the top; the height follows from its shape)
  const PICS = {lake: [.475, .17], eilat: [.42, .13], beersheva: [.56, .22], here: [.555, .22], hills: [.5, .2], coast: [.5, .1], haifa: [.46, .21], jerusalem: [.555, .2], telaviv: [.5, .18]};
  const VERT = `attribute vec2 p; varying vec2 v; void main(){ v = p*.5 + .5; gl_Position = vec4(p, 0., 1.); }`;
  const FRAG = `#extension GL_OES_standard_derivatives : enable
precision highp float;
varying vec2 v;
uniform sampler2D u_pic, u_mask;
uniform vec4 u_box;       // the part of the picture on the canvas: left, top, width, height
uniform vec3 u_cover;     // low, medium, high
uniform float u_c, u_hor, u_seed;
float hash(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y)*q.z); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*f*(f*(f*6. - 15.) + 10.);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p){ float s = 0., a = .5; for(int i = 0; i < 5; i++){ s += a*noise(p); p = mat2(1.6, 1.2, -1.2, 1.6)*p + 7.3; a *= .5; } return s/.97; }
// how much of the noise is above water for a cover of c (the noise is roughly bell-shaped around a half)
float edge(float l, float n){ return clamp((n - l)/max(fwidth(n), 1e-4) + .5, 0., 1.); }      // a clean line, one point wide
float level(float c){ return mix(.69, .25, c); }
vec3 ramp(vec3 a, vec3 b, vec3 c, float t){ return t < .5 ? mix(a, b, t*2.) : mix(b, c, t*2. - 1.); }
void main(){
  vec2 q = u_box.xy + vec2(v.x, 1. - v.y)*u_box.zw;
  vec3 pic = texture2D(u_pic, q).rgb; float land = texture2D(u_mask, q).r;
  float hot = smoothstep(.12, .75, u_c), lum = dot(pic, vec3(.3, .5, .2));
  // a sky without colour: pale sand by the sun, dusty blue far from it
  float far = smoothstep(.85, .22, lum);
  vec3 pale = ramp(vec3(.95, .91, .83), vec3(.72, .70, .72), vec3(.36, .42, .58), far);
  vec3 sky = mix(pic, pale, (1. - hot)*.9);
  float grey = smoothstep(.55, 1., max(u_cover.x, u_cover.y*.9))*(1. - hot);
  sky = mix(sky, vec3(.60, .62, .68)*(.75 + .35*(1. - far)), grey*.6);
  // the ceiling of clouds, seen from below: far ones are flat and close together
  float up = max(0., (u_hor - q.y)/u_hor), sun = 1. - smoothstep(0., .95, length((q - vec2(.02, .3))*vec2(1., .8)));
  float z = 1./(up + .16); vec2 P = vec2((q.x - .4)*z, z*1.15) + u_seed*vec2(13.7, 5.1);
  float haze = smoothstep(0., .10, up);
  // flat colours: the lit side, the cloud itself and its dark belly, each red under a burning sky and grey under a pale one
  vec3 glow = mix(vec3(.93, .92, .91), vec3(1., .70, .43), hot), body = mix(vec3(.70, .72, .78), vec3(.84, .27, .15), hot), shade = mix(vec3(.50, .53, .63), vec3(.55, .13, .16), hot);
  // high: long thin feathers
  if(u_cover.z > .04){
    vec2 h = vec2(P.x*.8 + P.y*.45, P.y*2.1 - P.x*.3); h += .6*vec2(noise(h*.8 + 3.), noise(h*.8 + 9.));
    float n = .75*noise(vec2(h.x*.9, h.y*2.6) + 20.) + .25*noise(vec2(h.x*2., h.y*5.) + 31.), l = level(u_cover.z*.8) + .06;
    sky = mix(sky, glow, edge(l, n)*haze*.85);
  }
  // medium: rows of patches
  if(u_cover.y > .04){
    vec2 m = P*vec2(1.7, 2.9) + 40., o = vec2(-.10, .16); m += .5*vec2(noise(m*1.1), noise(m*1.1 + 5.));
    float n = .72*noise(m) + .28*noise(m*2.3 + 11.), l = level(u_cover.y) + .03, u = .72*noise(m + o) + .28*noise((m + o)*2.3 + 11.);
    sky = mix(sky, mix(body, glow, edge(.045, n - u)), edge(l, n)*haze);
  }
  // low: heavier banks, with a dark belly and a lit edge toward the sun
  if(u_cover.x > .04){
    vec2 m = P*vec2(1.0, 1.9) + 80., o = vec2(-.13, .12); m += .55*vec2(noise(m*1.1), noise(m*1.1 + 5.));
    float n = .75*noise(m) + .25*noise(m*2.2 + 17.), l = level(u_cover.x*.95) + .03, u = .75*noise(m + o) + .25*noise((m + o)*2.2 + 17.);
    vec3 c = mix(body, shade, edge(l + .09, n)); c = mix(c, glow, edge(.05, n - u)*step(n, l + .16));
    sky = mix(sky, c, edge(l, n)*haze);
  }
  // the land in the light of that sky
  vec3 cool = mix(vec3(.10, .13, .22), vec3(.80, .77, .74), smoothstep(.05, .85, lum)); cool = mix(cool, pic, .30);
  vec3 ground = mix(pic, cool*(1. - .15*grey), (1. - hot)*.85);
  vec3 col = mix(sky, ground, land);
  gl_FragColor = vec4(col, 1.);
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
    U = Object.fromEntries(['pic', 'mask', 'box', 'cover', 'c', 'hor', 'seed'].map(n => [n, gl.getUniformLocation(pr, 'u_' + n)])); gl.uniform1i(U.pic, 0); gl.uniform1i(U.mask, 1);
    return true;
  }
  const files = {};
  const image = src => files[src] = files[src] || new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => { delete files[src]; no(new Error(src)); }; im.src = src; });
  function texture(key, im){
    if(tex[key]) return tex[key]; const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
    for(const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return tex[key] = t;
  }
  // without a cloud forecast (far places, or an older one): the clouds such a chance usually comes with
  const usual = v => { const c = (v || 0)/100; return [.06 + .12*c, .08 + .42*c, .12 + .5*c]; };
  /* paints canvas el: {pic, v: the chance in percent, clouds: [low, medium, high] 0-1 or null, seed, strip} */
  async function paint(el, o){
    const name = PICS[o.pic] ? o.pic : 'here', my = el._sky = {}, [im, mask] = await Promise.all([image(`skies/${name}.webp`), image(`skies/${name}-m.webp`)]);
    const w = el.clientWidth, h = el.clientHeight; if(el._sky !== my || !w || !h) return false;
    const dpr = Math.min(3, devicePixelRatio || 1), W = Math.round(w*dpr), H = Math.round(h*dpr), [hor, top] = PICS[name], r = w/h;
    if(el.width !== W || el.height !== H){ el.width = W; el.height = H; }
    const ctx = el.getContext('2d'), bh = Math.min(1, 1/r), bw = Math.min(1, r), y = bh < .5 ? Math.max(0, hor - bh*.55) : o.strip ? Math.min(top, 1 - bh) : r > 1 ? Math.min(top*.6, 1 - bh) : 0      // a wide, low one: around the horizon
      , x = (1 - bw)*(o.x == null ? .3 : o.x);
    if(!start()){ ctx.drawImage(im, x*im.width, y*im.height, bw*im.width, bh*im.height, 0, 0, W, H); return true; }
    if(cv.width < W) cv.width = W; if(cv.height < H) cv.height = H;
    gl.viewport(0, 0, W, H); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texture(name, im)); gl.activeTexture(gl.TEXTURE1); const m = texture(name + '-m', mask); gl.bindTexture(gl.TEXTURE_2D, m);
    gl.uniform4f(U.box, x, y, bw, bh); gl.uniform3fv(U.cover, o.clouds || usual(o.v)); gl.uniform1f(U.c, (o.v || 0)/100); gl.uniform1f(U.hor, hor); gl.uniform1f(U.seed, o.seed || 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3); ctx.drawImage(cv, 0, cv.height - H, W, H, 0, 0, W, H);
    return true;
  }
  return {paint, usual, names: Object.keys(PICS)};
})();
