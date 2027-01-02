/* The view from the ground: God Mode's map gives way to what a person sees at the chosen point, the eye 2 m over the ground. Drag to look
   around, or, at one's own place, turn with the phone; pinch to come closer. The ground is the elevation data all around (terrain-worker.js, 'stand'), with the curve of the Earth and the
   bend of light, dressed in the satellite pictures of the map (Mapbox); the sun and the moon stand where they are at the time on the bar. Buildings are not in the data.
   The clouds are the forecast's: how much of the sky each of the three layers covers over every place around, and whether the sunlight reaches it. Their shapes are made up.
   Uses map.html's helpers: point, me, kmBetween, orientOK, slider, sunAt, sunAltAt, sunAzAt, tAsk, mbGet, MAPBOX_TOKEN, cloudIdx, cloudImgs, cloudPair, show, meta, scoreAt, toast, tr, haptic, NATIVE. */
/* Where the moon stands, as it is seen from a place on the ground: azimuth and height in degrees (with the bend of light in the air) and its radius
   in the sky. By the main terms of Meeus, Astronomical Algorithms, chapter 47: right to within a few hundredths of a degree. */
const moonAt = (() => {
  // D, M, M', F, then the longitude (1e-6 degrees) and the distance (metres)
  const LR = [0,0,1,0,6288774,-20905355, 2,0,-1,0,1274027,-3699111, 2,0,0,0,658314,-2955968, 0,0,2,0,213618,-569925, 0,1,0,0,-185116,48888, 0,0,0,2,-114332,-3149, 2,0,-2,0,58793,246158, 2,-1,-1,0,57066,-152138,
    2,0,1,0,53322,-170733, 2,-1,0,0,45758,-204586, 0,1,-1,0,-40923,-129620, 1,0,0,0,-34720,108743, 0,1,1,0,-30383,104755, 2,0,0,-2,15327,10321, 0,0,1,2,-12528,0, 0,0,1,-2,10980,79661, 4,0,-1,0,10675,-34782, 0,0,3,0,10034,-23210,
    4,0,-2,0,8548,-21636, 2,1,-1,0,-7888,24208, 2,1,0,0,-6766,30824, 1,0,-1,0,-5163,-8379, 1,1,0,0,4987,-16675, 2,-1,1,0,4036,-12831, 2,0,2,0,3994,-10445, 4,0,0,0,3861,-11650, 2,0,-3,0,3665,14403, 0,1,-2,0,-2689,-7003, 2,0,-1,2,-2602,0, 2,-1,-2,0,2390,10056, 1,0,1,0,-2348,6322, 2,-2,0,0,2236,-9884];
  // and the latitude
  const B = [0,0,0,1,5128122, 0,0,1,1,280602, 0,0,1,-1,277693, 2,0,0,-1,173237, 2,0,-1,1,55413, 2,0,-1,-1,46271, 2,0,0,1,32573, 0,0,2,1,17198, 2,0,1,-1,9266, 0,0,2,-1,8822, 2,-1,0,-1,8216, 2,0,-2,-1,4324, 2,0,1,1,4200, 2,1,0,-1,-3359, 2,-1,-1,1,2463, 2,-1,0,1,2211, 2,-1,-1,-1,2065];
  const D = Math.PI/180, sin = a => Math.sin(a*D), cos = a => Math.cos(a*D);
  return (lat, lon, t) => {
    const T = (t + 69 - 946728000)/3155760000, L = 218.3164477 + 481267.88123421*T, d = 297.8501921 + 445267.1114034*T, M = 357.5291092 + 35999.0502909*T, A = 134.9633964 + 477198.8675055*T, F = 93.272095 + 483202.0175233*T, E = 1 - .002516*T;
    let l = 3958*sin(119.75 + 131.849*T) + 1962*sin(L - F) + 318*sin(53.09 + 479264.29*T), r = 0, b = -2235*sin(L) + 382*sin(313.45 + 481266.484*T);
    for(let i = 0; i < LR.length; i += 6){ const a = LR[i]*d + LR[i + 1]*M + LR[i + 2]*A + LR[i + 3]*F, e = E**Math.abs(LR[i + 1]); l += LR[i + 4]*e*sin(a); r += LR[i + 5]*e*cos(a); }
    for(let i = 0; i < B.length; i += 5) b += B[i + 4]*E**Math.abs(B[i + 1])*sin(B[i]*d + B[i + 1]*M + B[i + 2]*A + B[i + 3]*F);
    const lo = L + l/1e6, la = b/1e6, R = 385000.56 + r/1e3, ob = 23.4393 - .013*T;
    // from the middle of the Earth, on axes that turn with it
    const x = cos(la)*cos(lo), y0 = cos(la)*sin(lo), z0 = sin(la), y = y0*cos(ob) - z0*sin(ob), z = y0*sin(ob) + z0*cos(ob), g = 280.46061837 + 360.98564736629*(t - 946728000)/86400;
    const X = R*(x*cos(g) + y*sin(g)), Y = R*(y*cos(g) - x*sin(g)), Z = R*z;
    // and from the place itself (the Earth a little flat)
    const n = 6378.137/Math.sqrt(1 - .00669438*sin(lat)**2), dx = X - n*cos(lat)*cos(lon), dy = Y - n*cos(lat)*sin(lon), dz = Z - n*.99330562*sin(lat);
    const e = dy*cos(lon) - dx*sin(lon), h = dx*cos(lon) + dy*sin(lon), no = dz*cos(lat) - h*sin(lat), up = h*cos(lat) + dz*sin(lat), far = Math.hypot(e, no, up), alt = Math.asin(up/far)/D, q = Math.max(alt, -1);
    return {az: (Math.atan2(e, no)/D + 360) % 360, alt: alt + 1.02/Math.tan((q + 10.3/(q + 5.11))*D)/60, r: Math.asin(1737.4/far)/D};
  };
})();

/* How far a compass points from the true north at a place, in degrees, positive to the east: the World Magnetic Model 2025, good until 2030
   (NOAA and the British Geological Survey, in the public domain). C: for each n, m the coefficients g, h and their change in a year, in tenths of a nanotesla. */
const northOff = (() => {
  const C = [-293518,0,120,0,-14108,45454,97,-215,-25566,0,-116,0,29511,-31336,-52,-277,16493,-8151,-80,-121,13610,0,-13,0,-24041,-566,-42,40,12438,2375,4,-3,4536,-5495,-156,-41,8950,0,-16,0,7995,2786,-24,-11,557,-1339,-60,41,-2811,2120,56,16,121,-3756,-70,-44,-2332,0,6,0,3689,454,14,-5,1872,2202,0,22,-1387,-1229,6,4,-1420,430,22,17,209,1061,9,19,644,0,-2,0,638,-184,-4,3,769,168,9,-16,-1157,488,12,-4,-409,-598,-9,9,149,109,3,7,-607,727,9,9,795,0,0,0,-770,-489,-1,6,-88,-144,-1,5,593,-10,5,-8,158,234,-1,0,25,-74,-8,-10,-111,-251,-8,6,142,-23,8,-2,232,0,-1,0,108,71,2,-2,-175,-126,0,5,20,114,5,-4,-217,-97,-1,4,169,127,3,-5,150,7,2,-6,-168,-52,0,3,9,39,2,2,46,0,0,0,78,-248,-1,-3,30,122,1,3,-2,83,3,-3,-25,-33,-3,3,-131,-52,0,2,24,72,3,-1,86,-6,-1,-2,-87,8,1,4,-129,100,-1,1,-13,0,1,0,-64,33,0,0,2,0,1,0,20,24,1,-2,-10,53,0,1,-6,-91,-3,-1,-9,4,0,1,15,-42,-1,0,9,-38,-1,-1,-27,9,0,2,-39,-91,0,0,29,0,0,0,-15,0,0,0,-25,29,0,1,24,-6,0,0,-6,2,0,1,-1,5,-1,0,-6,-3,0,0,-1,-12,0,1,11,-17,-1,0,-10,-29,-1,0,-2,-18,-1,0,26,-23,-1,0,-20,0,0,0,-2,-13,0,0,3,7,0,0,12,10,0,-1,-13,-14,0,1,6,0,0,0,6,6,1,0,5,-1,0,0,-1,8,0,0,-4,1,0,0,-2,-10,-1,0,-13,1,0,0,-7,2,-1,-1];
  let last = null;
  return (lat, lon) => {
    if(last && Math.abs(last.lat - lat) + Math.abs(last.lon - lon) < .02) return last.d;
    const D = Math.PI/180, T = Date.now()/31557600000 - 55, e2 = .00669437999, sl = Math.sin(lat*D), n0 = 6378.137/Math.sqrt(1 - e2*sl*sl), up = n0*(1 - e2)*sl, out = Math.max(1, n0*Math.cos(lat*D)), r = Math.hypot(up, out), s = up/r, c = out/r, P = [[1]], Q = [[0]];
    let X = 0, Y = 0, Z = 0, k = 0;
    for(let n = 1; n < 13; n++){ P[n] = []; Q[n] = [];
      for(let m = 0; m <= n; m++, k += 4){
        if(m === n){ const f = n === 1 ? 1 : Math.sqrt(1 - 1/(2*n)); P[n][m] = f*c*P[n - 1][m - 1]; Q[n][m] = f*(c*Q[n - 1][m - 1] + s*P[n - 1][m - 1]); }
        else { const f = 2*n - 1, q = Math.sqrt(n*n - m*m), w = m < n - 1 ? Math.sqrt((n - 1)**2 - m*m) : 0; P[n][m] = (f*s*P[n - 1][m] - (w && w*P[n - 2][m]))/q; Q[n][m] = (f*(s*Q[n - 1][m] - c*P[n - 1][m]) - (w && w*Q[n - 2][m]))/q; }
        const g = C[k] + T*C[k + 2], h = C[k + 1] + T*C[k + 3], R = (6371.2/r)**(n + 2), cm = Math.cos(m*lon*D), sm = Math.sin(m*lon*D);
        X += R*(g*cm + h*sm)*Q[n][m]; Y += R*m*(g*sm - h*cm)*P[n][m]/c; Z -= R*(n + 1)*(g*cm + h*sm)*P[n][m]; } }
    const a = Math.asin(s) - lat*D; last = {lat, lon, d: Math.atan2(Y, X*Math.cos(a) - Z*Math.sin(a))/D}; return last.d;
  };
})();

const Stand = (() => {
  const D = Math.PI/180, MIN_F = 4, MAX_F = 105;
  const PICS = [17, 16, 15, 14, 13, 12, 11, 10, 9, 8, 7], PICS_MAX = 48;      // the zooms of the satellite pictures, and how many at most
  let on = false, gl = null, cv = null, P = null, scene = null, seq = 0, raf = 0, rise = 1, riseT = 0, W = 1, H = 1, K = 1;
  const eye = {az: 270, alt: 6, f: 65};                       // where the eye looks, and how wide (degrees across)
  const el = id => document.getElementById(id);

  /* ---------- colours by the height of the sun ---------- */
  // [height, sky above, sky at the horizon, light of the sky on the ground, light of the sun on it]
  const DAY = [[-18, [10, 20, 36], [24, 37, 64], .17, 0], [-9, [16, 27, 58], [48, 50, 92], .23, 0], [-4, [40, 52, 104], [124, 88, 124], .34, 0], [-.6, [78, 98, 158], [212, 146, 120], .58, .06],
    [3, [92, 138, 200], [232, 200, 168], .6, .34], [9, [88, 146, 212], [200, 219, 238], .6, .46], [30, [70, 136, 212], [204, 226, 246], .68, .5]];
  const mix = (a, b, f) => Array.isArray(a) ? a.map((x, i) => x + (b[i] - x)*f) : a + (b - a)*f;
  function light(alt){ if(alt <= DAY[0][0]) return DAY[0]; for(let i = 1; i < DAY.length; i++) if(alt <= DAY[i][0]){ const f = (alt - DAY[i - 1][0])/(DAY[i][0] - DAY[i - 1][0]); return DAY[i].map((x, j) => mix(DAY[i - 1][j], x, f)); } return DAY[DAY.length - 1]; }

  /* ---------- where they are: seen heights, bent by the air ---------- */
  const bent = a => { const b = Math.max(a, -1); return a + 1.02/Math.tan((b + 10.3/(b + 5.11))*D)/60; };
  const dir = (az, alt) => [Math.sin(az*D)*Math.cos(alt*D), Math.cos(az*D)*Math.cos(alt*D), Math.sin(alt*D)];
  const sunOf = (p, t) => ({az: sunAzAt(p.lat, p.lon, t), alt: bent(sunAltAt(p.lat, p.lon, t))});
  const moonOf = (p, t) => moonAt(p.lat, p.lon, t);           // its height is already as it is seen

  /* ---------- drawing ---------- */
  const SKY_V = `#version 300 es
  out vec2 v; void main(){ v = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.); gl_Position = vec4(v, 0, 1); }`;
  // the sky without sun, moon or clouds
  const BARE = `vec3 bareSky(vec3 d, float alt){
    vec3 c = mix(u_hor, u_zen, 1. - exp(-max(alt, 0.)/16.)); float facing = dot(normalize(d.xy), normalize(u_sun.xy))*.5 + .5;
    vec3 warm = mix(vec3(.94, .45, .2), vec3(.78, .36, .44), smoothstep(0., 13., alt)); return mix(c, warm, u_warm*exp(-max(alt, 0.)/9.)*(.12 + .88*pow(facing, 5.))); }`;
  const SKY_F = `#version 300 es
  precision highp float; in vec2 v; out vec4 o;
  uniform mat3 u_m; uniform vec2 u_tan; uniform vec3 u_zen, u_hor, u_sun, u_moon, u_light; uniform float u_warm, u_deg, u_sunAlt, u_moonR, u_night, u_bare, u_clouds; uniform sampler2D u_over;      // the clouds, already drawn (CLOUD_F)
  ${BARE}
  float disc(float a, float r){ return 1. - smoothstep(r - u_deg*.7, r + u_deg*.7, a); }
  void main(){
    vec3 d = normalize(u_m*vec3(v*u_tan, 1)); float alt = asin(clamp(d.z, -1., 1.))*57.29578;
    vec3 c = bareSky(d, alt);
    // the sun: its disc at its true size, and the glare around it, never smaller than can be seen
    float a = length(d - u_sun)*57.29578, up = smoothstep(-2.5, 0., u_sunAlt), low = 1. - smoothstep(1., 12., u_sunAlt);
    vec3 glare = mix(vec3(1., .95, .8), vec3(1., .72, .36), low);
    c = mix(c, glare, up*(.5*exp(-a/3.) + .16*exp(-a/12.)));
    c = mix(c, mix(glare, vec3(1., .86, .5), .5), disc(a, max(.267, 8.*u_deg))*.92); c = mix(c, vec3(1., .98, .88), disc(a, .267));
    // the moon: a ball lit by the sun, so that its phase and its tilt are the real ones
    vec3 q = d - u_moon; float m = length(q)*57.29578, R = max(u_moonR, 8.5*u_deg);
    if(m < R + u_deg){
      vec3 e = q*57.29578/R; float r2 = min(dot(e, e), 1.); vec3 n = normalize(e - u_moon*sqrt(1. - r2)); float lit = smoothstep(-.03, .1, dot(n, u_light));
      c = mix(c, mix(mix(c, vec3(.2, .26, .42), mix(.12, .85, u_night)), vec3(1., .965, .92), lit*mix(.85, 1., u_night)), disc(m, R)); }
    // the clouds over them. The sun and the moon are still made out behind a cloud, pale, so that their place is always seen
    if(u_clouds > 0.){ vec4 k = texture(u_over, v*.5 + .5); vec3 over = k.rgb + k.a*c; float pale = .42*(1. - k.a); over = mix(over, mix(glare, vec3(1.), .35), pale*disc(a, max(.267, 8.*u_deg))*up); if(m < R + u_deg) over = mix(over, vec3(1., .965, .92), pale*.8*disc(m, R)); c = mix(c, over, u_clouds); }
    c = mix(c, mix(vec3(.2, .22, .2), vec3(.04, .07, .12), u_night), u_bare*smoothstep(0., -.4, alt));      // until the ground is here: a plain one
    o = vec4(c + (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233)))*43758.5453) - .5)/255., 1);
  }`;
  const CLOUD_F = `#version 300 es
  precision highp float; in vec2 v; out vec4 o;
  uniform mat3 u_m; uniform vec2 u_tan; uniform vec3 u_zen, u_hor, u_sun; uniform float u_warm, u_sunAlt;
  // the clouds: u_field is how much each layer covers around (r, g, b: low, medium, high) and how much of the sunlight gets to it (a), over a square of u_half km to each side; u_shape their shapes
  uniform sampler2D u_field, u_shape; uniform float u_half, u_alt0, u_fine, u_floor; uniform vec3 u_layers; uniform vec2 u_toSun, u_wind; uniform vec4 u_off[3];
  const float RE = 7323.; const float KM[3] = float[3](1., 3., 8.), LIT[3] = float[3](1., 2., 10.), OPAC[3] = float[3](.95, .9, .6), BASE[3] = float[3](.5, .7, .95), SIDE[3] = float[3](.35, .12, 0.);      // as in the forecast's own calculation (score.py)
  const float T1[3] = float[3](7., 12., 70.), T2[3] = float[3](29., 43., 210.);
  // the light on a cloud by the height of the sun there, as on the map
  vec3 skyLight(float alt){
    vec3 white = vec3(.95, .96, .98), yellow = vec3(1., .86, .5), orange = vec3(1., .58, .26), red = vec3(1., .3, .2), crimson = vec3(.9, .16, .3), magenta = vec3(.7, .12, .48);
    if(alt > 3.5) return mix(yellow, white, smoothstep(3.5, 10., alt)); if(alt > 0.) return mix(orange, yellow, smoothstep(0., 3.5, alt));
    if(alt > -1.) return mix(orange, red, smoothstep(0., 1., -alt)); if(alt > -2.2) return mix(red, crimson, smoothstep(1., 2.2, -alt)); return mix(crimson, magenta, smoothstep(2.2, 3.5, -alt)); }
  const mat2 ASKEW = mat2(.8, .6, -.6, .8);
  // the clouds seen in the direction d, over the bare sky: their colour (already by how much they hide), and how much is still seen through them
  vec4 clouds(vec3 d, vec3 bare, vec3 glare, float a, bool seen){
    vec3 acc = vec3(0.); float left = 1.;
    for(int i = 0; i < 3; i++){
      float h = KM[i], up = max(d.z, -.045), far = (2.*RE*h + h*h)/(RE*up + sqrt(RE*RE*up*up + 2.*RE*h + h*h)); vec2 p = d.xy*far, x = dFdx(p), y = dFdy(p);
      vec4 f = textureLod(u_field, p/(2.*u_half) + .5, 0.); float c = f[i]*u_layers[i]; if(!seen || c < .012 || left < .01) continue;
      c = 1. - pow(1. - min(c, .995), 1. + min(SIDE[i]*far/h*.35, 1.2));              // low in the sky the gaps are seen from the side, and close
      // the two sizes of shapes, and the value they give together, again as common as any other
      mat2 w = mat2(u_wind.x, -u_wind.y, u_wind.y, u_wind.x), w2 = ASKEW*w; vec2 q = w*p, q2 = w2*p; float n1 = textureGrad(u_shape, q/T1[i] + u_off[i].xy, w*x/T1[i], w*y/T1[i])[i], n2 = textureGrad(u_shape, q2/T2[i] + u_off[i].zw, w2*x/T2[i], w2*y/T2[i])[i];
      float long_ = max(length(x), length(y)), step_ = max(min(length(x), length(y)), long_/u_fine)*512./T1[i], lod = log2(max(step_, 1e-4));
      float s = .62*n1 + .38*n2, u = s < .38 ? s*s/.4712 : s < .62 ? (s - .19)/.62 : 1. - (1. - s)*(1. - s)/.4712;
      if(lod < 1.){ u += (textureGrad(u_shape, q2/T1[i]*4.3, w2*x/T1[i]*4.3, w2*y/T1[i]*4.3)[i] - .5)*.16*(1. - smoothstep(-2., 1., lod)); }
      float e = mix(i == 2 ? .22 : i == 1 ? .08 : .05, .5, smoothstep(3., 7.5, lod)), th = c < e ? 1. + e - 2.*sqrt(e*c) : c > 1. - e ? 2.*sqrt(e*(1. - c)) - e : 1. - c, on = clamp((u - th)/(2.*e) + .5, 0., 1.); on = on*on*(3. - 2.*on); if(on < .004) continue;
      float thick = clamp((u - th + e)/max(.4, c), 0., 1.);
      // the light: at the cloud's own place, where the sun is higher or lower than here
      float alt = u_alt0 + dot(p, u_toSun)/111.2, edge = sqrt(2.*LIT[i]/RE)*57.29578, lit = smoothstep(edge + 1.2, edge - .3, max(-alt, 0.)), bright = mix(.72, 1., smoothstep(-3.5, 1., alt));
      vec3 dusk = mix(vec3(.22, .24, .36), mix(vec3(.4, .37, .48), vec3(.46, .47, .53), smoothstep(-1.5, 0., alt)), smoothstep(-6., 0., alt)), shade = alt > 0. ? mix(vec3(.46, .47, .53), vec3(.7, .72, .78), smoothstep(0., 6., alt)) : mix(vec3(.031, .043, .11), dusk, pow(clamp((alt + 12.)/12., 0., 1.), 1.6));
      float side = i < 2 ? n1 - textureGrad(u_shape, (q + w*u_toSun*h*.22)/T1[i] + u_off[i].xy, w*x/T1[i], w*y/T1[i])[i] : 0., high = smoothstep(4., 14., alt);      // the side that faces the sun
      float body = mix(clamp(.82 + 1.3*side, .5, 1.), clamp(mix(1., BASE[i], thick) + .5*side, 0., 1.), high);
      float closed = i == 2 ? 0. : smoothstep(.55, 1., c)*(i == 0 ? .34 : .16); body *= 1. - closed*high;                        // a closed layer is grey from below
      vec3 col = mix(shade*mix(1., .86, thick*float(i < 2))*(1. - closed*.8), skyLight(alt)*bright, lit*mix(f.a, 1., smoothstep(3., 8., alt))*body);
      col = mix(col, glare, smoothstep(-2.5, 0., u_sunAlt)*lit*.75*exp(-a/7.)*(1. - .75*thick));      // thin edges shine near the sun
      col = mix(col, bare, .7*(1. - exp(-far/260.)));                                                // and the far ones fade into the air
      float hide = OPAC[i]*on*mix(i == 2 ? .35 : .7, 1., thick); acc += left*hide*col; left *= 1. - hide;
    }
    return vec4(acc, left);
  }
  ${BARE}
  void main(){
    vec3 d = normalize(u_m*vec3(v*u_tan, 1)); float alt = asin(clamp(d.z, -1., 1.))*57.29578;
    o = clouds(d, bareSky(d, alt), mix(vec3(1., .95, .8), vec3(1., .72, .36), 1. - smoothstep(1., 12., u_sunAlt)), length(d - u_sun)*57.29578, alt > u_floor) + (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233)))*43758.5453) - .5)/255.;
  }`;
  // the ground: drawn from the farthest ring to the nearest, each over the last, as a painter does
  const LAND_V = `#version 300 es
  layout(location=0) in float a_a; layout(location=1) in vec4 a_n;
  uniform mat4 u_p; uniform float u_base, u_nr, u_az, u_d0, u_q, u_rise; out float v_d; out vec3 v_n; out float v_w; out vec3 v_dir;
  void main(){
    float i = floor(float(gl_VertexID)/u_nr), j = float(gl_VertexID) - i*u_nr, az = (u_base + i)/u_az*6.2831853;
    vec3 p = vec3(sin(az), cos(az), mix(min(a_a, -.03), a_a, u_rise)); v_dir = p; v_d = log(u_d0) + j*log(u_q); v_n = a_n.xyz; v_w = a_n.w;
    gl_Position = u_p*vec4(p, 1); gl_Position.z = 0.;
  }`;
  const LAND_F = `#version 300 es
  precision highp float; precision highp int; precision mediump sampler2DArray; in float v_d; in vec3 v_n; in float v_w; in vec3 v_dir; out vec4 o;
  uniform vec3 u_zen, u_hor, u_sun; uniform float u_sky, u_direct, u_warm, u_sunAlt, u_over;
  // the satellite pictures: for each zoom 3 x 3 of them around the point (u_at: where it is among them, and how many there are around the world), and where each lies in the stack (-1: none)
  uniform sampler2DArray u_pics; uniform vec3 u_at[${PICS.length}]; uniform int u_lay[${PICS.length*9}]; uniform float u_photo; uniform vec2 u_lat;
  vec4 photo(vec2 w, vec2 wx, vec2 wy){
    vec3 c = vec3(0.); float left = 1.;
    for(int i = 0; i < ${PICS.length}; i++){
      vec2 q = u_at[i].xy + w*u_at[i].z; float m = min(min(q.x, q.y), min(3. - q.x, 3. - q.y)); if(m <= 0.) continue;
      int l = u_lay[i*9 + int(q.y)*3 + int(q.x)]; if(l < 0) continue;
      float a = left*smoothstep(0., .25, m); c += a*textureGrad(u_pics, vec3(fract(q), float(l)), wx*u_at[i].z, wy*u_at[i].z).rgb; left -= a; if(left < .01) break; }
    return vec4(left < 1. ? c/(1. - left) : c, 1. - left);
  }
  void main(){
    // where this spot is on the map of the world, from the point
    vec2 g = v_dir.xy*(exp(v_d)/6371008.8), w = vec2(g.x, -(g.y + g.y*g.y*u_lat.y*.5 + g.y*g.y*g.y*(1. + 2.*u_lat.y*u_lat.y)/6.))/(u_lat.x*6.2831853), wx = dFdx(w), wy = dFdy(w);
    vec3 n = normalize(v_n); float flatness = n.z, far = clamp((v_d - 5.7)/(11.7 - 5.7), 0., 1.), water = smoothstep(.7, .95, v_w);
    vec3 land = mix(vec3(.62, .53, .42), vec3(.72, .69, .5), smoothstep(.8, .99, flatness));
    if(u_photo > 0.){ vec4 ph = photo(w, wx, wy); float y = dot(ph.rgb, vec3(.3, .59, .11)); land = mix(land, mix(vec3(y), ph.rgb, 1.15)*mix(1.7, .78, smoothstep(.04, .55, y)), ph.a*u_photo); }      // taken in full sun: bright sand as it came would be lit twice
    float low = 1. - smoothstep(1., 12., u_sunAlt);
    vec3 sunlight = mix(vec3(1., .97, .9), vec3(1., .62, .32), low);
    vec3 s2 = normalize(vec3(-.55, .55, .63)); float form = clamp(.95 + 1.2*(dot(n, s2) - s2.z), .68, 1.35);           // its shape shows also without the sun
    float day = smoothstep(-12., 2., u_sunAlt); vec3 sky = mix(u_zen*2.2, mix(u_zen, vec3(1.), .42), day);
    vec3 c = land*(sky*u_sky*form*mix(1.7, 1., day) + sunlight*u_direct*2.*max(dot(n, u_sun), 0.)*mix(u_over, 1., smoothstep(5.7, 8.5, v_d))) + u_zen*.55*form*(1. - day);
    c = mix(c, 1. - .3*exp((.7 - c)/.3), step(.7, c));           // the brightest keep their detail
    float facing = pow(max(dot(normalize(v_dir.xy), normalize(u_sun.xy)), 0.), 5.);
    vec3 air = mix(u_hor, vec3(.94, .45, .2), u_warm*.55*facing);
    vec3 sea = mix(u_zen, air, .45)*.82;
    sea = mix(sea, sunlight, pow(facing, 24.)*.35*smoothstep(-1., 1.5, u_sunAlt)*low);
    c = mix(c, sea, water);
    c = mix(c, air*.94, far*.78);
    o = vec4(c, 1);
  }`;
  // the way of the sun and the moon through the day: a dot every few minutes, a larger one on each full hour
  const DOT_V = `#version 300 es
  layout(location=0) in vec4 a; uniform mat4 u_p; uniform float u_k; uniform vec4 u_b; void main(){ gl_Position = u_p*vec4(a.xyz, 1); gl_Position.z = 0.; gl_PointSize = a.w*u_k; if(distance(a.xyz, u_b.xyz) < u_b.w) gl_Position = vec4(2, 2, 0, 1); }`;      // none over the sun or the moon itself (u_b)
  const DOT_F = `#version 300 es
  precision mediump float; uniform vec4 u_c; uniform float u_ring; out vec4 o; void main(){ float r = length(gl_PointCoord - .5); float a = u_ring > 0. ? 1. - smoothstep(.5, 1.5, abs(r*u_ring - u_ring*.5 + 2.)) : 1. - smoothstep(.36, .5, r); if(a <= 0.) discard; o = vec4(u_c.rgb*u_c.a*a, u_c.a*a); }`;
  function program(v, f){
    const p = gl.createProgram(); for(const [k, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]){ const x = gl.createShader(k); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(p, x); if(!gl.getShaderParameter(x, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(x)); }
    gl.linkProgram(p); const loc = {}; for(let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0; i < n; i++){ const u = gl.getActiveUniform(p, i); loc[u.name] = gl.getUniformLocation(p, u.name); } return {p, loc};
  }
  const SECTORS = 24;

  /* ---------- the clouds of the forecast around the place ---------- */
  const AIR_N = 64, AIR_KM = 460, SPEED = [.003, .009, .02];      // a square of 64 x 64 cells, 460 km to each side: as far as the highest are seen. Shapes drift with the wind, far slower than it, as an hour goes by here in a moment
  let air = null, shapes = null;
  function airAt(p){
    if(air && Math.abs(air.lat - p.lat) + Math.abs(air.lon - p.lon) < 1e-4) return air;
    const n = AIR_N, la = new Float32Array(n*n), lo = new Float32Array(n*n);
    for(let j = 0; j < n; j++) for(let i = 0; i < n; i++){ const e = ((i + .5)/n*2 - 1)*AIR_KM, no = ((j + .5)/n*2 - 1)*AIR_KM, k = j*n + i; la[k] = Math.max(-89.5, Math.min(89.5, p.lat + no/111.2)); lo[k] = p.lon + e/(111.2*Math.max(.05, Math.cos(la[k]*D))); }
    return air = {lat: p.lat, lon: p.lon, la, lo, cut: new Map(), px: new Uint8Array(n*n*4), key: '', seen: 0, t: 0, has: false, wind: null, score: new Map()};
  }
  // the part of a forecast picture around the place, as numbers; res: degrees to a pixel
  const cutCv = document.createElement('canvas'), cutCtx = cutCv.getContext('2d', {willReadFrequently: true});
  function cutOf(A, im, res, key){
    let c = A.cut.get(key); if(c) return c;
    const dy = 9.5, dx = Math.min(179, 9.5/Math.max(.05, Math.cos(Math.min(89, Math.abs(A.lat) + 4)*D))), x0 = Math.floor((A.lon - dx + 180)/res), y0 = Math.floor((90 - A.lat - dy)/res), w = Math.min(im.width, Math.ceil(2*dx/res) + 2), h = Math.ceil(2*dy/res) + 2;
    cutCv.width = w; cutCv.height = h; for(const k of [-1, 0, 1]) cutCtx.drawImage(im, k*im.width - x0, -y0);
    const lim = [Math.max(0, -y0), Math.min(h - 1, im.height - 1 - y0)]; c = {d: cutCtx.getImageData(0, 0, w, h).data, w, h, x0, y0, res, lim, wide: im.width}; A.cut.set(key, c); if(A.cut.size > 12) A.cut.delete(A.cut.keys().next().value); return c;
  }
  const got = [0, 0, 0];
  function readCut(c, la, lo){                                   // between its pixels, into `got`
    let x = (lo + 180)/c.res - c.x0, y = (90 - la)/c.res - c.y0; x = Math.max(0, Math.min(c.w - 1.001, x)); y = Math.max(c.lim[0], Math.min(c.lim[1] - .001, y));
    const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, o = 4*(j*c.w + i), q = o + 4*c.w, d = c.d; for(let k = 0; k < 3; k++) got[k] = (d[o + k]*(1 - f) + d[o + 4 + k]*f)*(1 - g) + (d[q + k]*(1 - f) + d[q + 4 + k]*f)*g;
  }
  // as the forecast weighs them (score.py): how much there is to paint, if all the light came
  const canvasOf = (c, thin) => c <= .1 ? 0 : c < .4 ? (c - .1)/.3 : c <= .7 || thin ? 1 : 1 - .4*(c - .7)/.3;
  // the sky around at time t: false while its pictures are on their way
  function airNow(A, t){
    const [a, b, f] = cloudPair(t); if(a < 0 || !meta) return false;
    const slot = ((t - meta.day0 + A.lon*240)/86400)*2 - .5, k = Math.floor(slot), q = Math.max(0, Math.min(1, (slot - k - .3)/.4)), turnK = q*q*(3 - 2*q), key = `${Math.round(t/60)},${a},${b}`; if(key === A.key) return true;
    const im = cloudImgs, CA = cutOf(A, im[a].cloud, cloudIdx.cloudRes, 'c' + a), CB = cutOf(A, im[b].cloud, cloudIdx.cloudRes, 'c' + b), WA = cutOf(A, im[a].wind, cloudIdx.windRes, 'w' + a), WB = cutOf(A, im[b].wind, cloudIdx.windRes, 'w' + b), st = a !== b ? cloudIdx.steps[b].t - cloudIdx.steps[a].t : 0, n = AIR_N;
    if(!A.wind){ readCut(WA, A.lat, A.lon); const e = (got[0] - 128)*2, no = (got[1] - 128)*2, v = Math.hypot(e, no); A.wind = {e, no, v, x: v > 1 ? e/v : 1, y: v > 1 ? no/v : 0}; }
    const scoreOf = k => { let S = A.score.get(k); if(!S){ S = new Float32Array(n*n); for(let i = 0; i < n*n; i++){ const s = k >= 0 && k < meta.events ? scoreAt(A.la[i], ((A.lo[i] + 540) % 360) - 180, k) : null; S[i] = s == null ? -1 : (s/100)**(2/3); } A.score.set(k, S); } return S; };
    let S = scoreOf(k); if(turnK){ const N = scoreOf(k + 1), O = S; S = O.map((v, i) => v < 0 ? N[i] : N[i] < 0 ? v : v + (N[i] - v)*turnK); }
    const paint = new Float32Array(n*n), px = A.px;
    for(let i = 0; i < n*n; i++){
      const la = A.la[i], lo = A.lo[i]; let e = 0, no = 0; if(st){ readCut(WA, la, lo); e = got[0]*(1 - f); no = got[1]*(1 - f); readCut(WB, la, lo); e = (e + got[0]*f - 128)*2*st/(111320*Math.max(.1, Math.cos(la*D))); no = (no + got[1]*f - 128)*2*st/111320; }
      readCut(CA, la - no*f, lo - e*f); let l = got[0], m = got[1], h = got[2]; if(st){ readCut(CB, la + no*(1 - f), lo + e*(1 - f)); l += (got[0] - l)*f; m += (got[1] - m)*f; h += (got[2] - h)*f; }
      px[4*i] = l; px[4*i + 1] = m; px[4*i + 2] = h; l /= 255; m /= 255; h /= 255;
      paint[i] = 1 - (1 - canvasOf(l))*(1 - (1 - (1 - canvasOf(m))*(1 - canvasOf(h, true)*(1 - .9*m)))*(1 - .9*Math.max(0, Math.min(1, (l - .9)/.1)))); }
    // what of the sunlight gets there: the chance, without the amount of cloud that is in it. Over a few cells together, as one of them may have next to no cloud
    for(let j = 0; j < n; j++) for(let i = 0; i < n; i++){ let s = .02, c = .04; for(let y = Math.max(0, j - 2); y <= Math.min(n - 1, j + 2); y++) for(let x = Math.max(0, i - 2); x <= Math.min(n - 1, i + 2); x++){ const q = y*n + x, w = 1/(1 + (x - i)**2 + (y - j)**2); if(S[q] >= 0){ s += w*S[q]; c += w*Math.max(paint[q], S[q]); } } px[4*(j*n + i) + 3] = Math.round(Math.min(1, s/c)*255); }
    A.key = key; A.fresh = true; return true;
  }
  // how much of the light from direction az, alt gets through to the ground here
  function through(A, az, alt){
    const s = Math.sin(Math.max(alt, .3)*D), q = .13; let left = 1;
    [[1, .95, 'low'], [3, .9, 'mid'], [8, .5, 'high']].forEach(([h, op, name], k) => { const R = 6371/(1 - q), far = Math.min(AIR_KM*.98, (2*R*h)/(R*s + Math.sqrt(R*R*s*s + 2*R*h))), i = Math.floor((Math.sin(az*D)*far/AIR_KM*.5 + .5)*AIR_N), j = Math.floor((Math.cos(az*D)*far/AIR_KM*.5 + .5)*AIR_N); if(show[name]) left *= 1 - op*A.px[4*(j*AIR_N + i) + k]/255; }); return left;
  }
  function texOf(n, wrap, px, mips){ const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, px); for(const [k, v] of [[gl.TEXTURE_WRAP_S, wrap], [gl.TEXTURE_WRAP_T, wrap], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    if(mips){ gl.generateMipmap(gl.TEXTURE_2D); const an = gl.getExtension('EXT_texture_filter_anisotropic'); P.fine = an ? Math.min(8, gl.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT)) : 1; if(an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, P.fine); } return t; }
  // the picture the clouds are drawn on
  function overOf(){
    const k = K > 2 ? .5 : K > 1.3 ? .67 : 1, w = Math.max(1, Math.round(cv.width*k)), h = Math.max(1, Math.round(cv.height*k));
    if(!P.over || P.overW !== w || P.overH !== h){ if(P.over) gl.deleteTexture(P.over); P.over = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, P.over); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h);
      for(const [q, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, q, v);
      if(!P.fb) P.fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, P.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, P.over, 0); P.overW = w; P.overH = h; }
    gl.bindFramebuffer(gl.FRAMEBUFFER, P.fb); gl.viewport(0, 0, w, h);
  }
  // the clouds for this picture, ready in the card: how strongly they show (0: not at all), and what they leave of the light
  function skyOf(p, t, s){
    const A = airAt(p), have = shapes && show.clouds && airNow(A, t), now = performance.now();
    if(!shapes) shapes = tAsk({type: 'shapes'}).then(v => { shapes = v; schedule(); }, () => { shapes = null; }); if(!shapes || shapes.then) return {k: 0, over: 0, sun: 1};
    if(have !== A.has){ A.has = have; A.from = A.seen; A.t = now; } A.seen = A.from + ((have ? 1 : 0) - A.from)*Math.min(1, (now - A.t)/500); if(A.seen !== (have ? 1 : 0)) schedule();
    if(A.seen <= 0) return {k: 0, over: 0, sun: 1};
    if(!P.shape){ P.shape = texOf(shapes.N, gl.REPEAT, shapes.px, true); P.field = texOf(AIR_N, gl.CLAMP_TO_EDGE, A.px); P.of = A; A.fresh = false; }
    else if(A.fresh || P.of !== A){ gl.bindTexture(gl.TEXTURE_2D, P.field); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, AIR_N, AIR_N, gl.RGBA, gl.UNSIGNED_BYTE, A.px); P.of = A; A.fresh = false; }
    const w = A.wind, mod = v => v - Math.floor(v), T = [[7, 29], [12, 43], [70, 210]], off = new Float32Array(12);
    for(let i = 0; i < 3; i++){ const go = -w.v*(t % 1e7)*SPEED[i]/1000, a = p.lon*67.3, b = p.lat*111.2; off.set([mod((go + a)/T[i][0]), mod(b/T[i][0]), mod((go*.8 + b)/T[i][1]), mod((go*.6 - a)/T[i][1])], 4*i); }      // another place, another patch of them
    return {A, k: A.seen, off, over: (1 - (through(A, 0, 70) + through(A, 120, 50) + through(A, 240, 50))/3)*A.seen, sun: 1 - (1 - through(A, s.az, s.alt))*A.seen};
  }

  /* ---------- the satellite pictures on the ground ---------- */
  let pics = null;                                              // what is being fetched: {stop}
  async function dress(v, p, my){
    const list = v.pics.slice(0, PICS_MAX), X = (p.lon + 180)/360, Y = (1 - Math.asinh(Math.tan(p.lat*D))/Math.PI)/2; if(!MAPBOX_TOKEN || !list.length) return;
    const ctl = new AbortController(), mine = pics = {stop: () => ctl.abort()}, here = () => my === seq && on && gl && pics === mine;
    const get = async ([l, c]) => { const z = PICS[l], n = 2**z, x = ((Math.floor(X*n) + c % 3 - 1) % n + n) % n, y = Math.floor(Y*n) + Math.floor(c/3) - 1; if(y < 0 || y >= n) return null;
      const r = await mbGet(`https://api.mapbox.com/v4/mapbox.satellite/${z}/${x}/${y}@2x.jpg70?access_token=${MAPBOX_TOKEN}`, ctl.signal); return {l, c, bm: await createImageBitmap(await r.blob())}; };
    const first = await get(list[0]).catch(e => e.status === 404 ? null : e); if(first instanceof Error || !here()) return;      // refused (a copy of the page elsewhere) or no connection: the ground stays plain
    const got = [first, ...await Promise.all(list.slice(1).map(q => get(q).catch(() => null)))].filter(Boolean); if(!here() || !got.length) return got.forEach(q => q.bm.close());
    const G = gl, tex = G.createTexture(), lay = new Int32Array(PICS.length*9).fill(-1), size = got[0].bm.width; G.bindTexture(G.TEXTURE_2D_ARRAY, tex);
    G.texStorage3D(G.TEXTURE_2D_ARRAY, Math.log2(size) + 1, G.RGBA8, size, size, got.length);
    for(const [k, q] of [[G.TEXTURE_WRAP_S, G.CLAMP_TO_EDGE], [G.TEXTURE_WRAP_T, G.CLAMP_TO_EDGE], [G.TEXTURE_MIN_FILTER, G.LINEAR_MIPMAP_LINEAR], [G.TEXTURE_MAG_FILTER, G.LINEAR]]) G.texParameteri(G.TEXTURE_2D_ARRAY, k, q);
    const an = G.getExtension('EXT_texture_filter_anisotropic'); if(an) G.texParameterf(G.TEXTURE_2D_ARRAY, an.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, G.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    for(let i = 0; i < got.length; i++){                        // a few in each frame, so that the view goes on moving
      if(i && i % 3 === 0){ await new Promise(r => requestAnimationFrame(r)); if(!here()) return got.slice(i).forEach(q => q.bm.close()); }
      const {l, c, bm} = got[i]; G.bindTexture(G.TEXTURE_2D_ARRAY, tex); if(bm.width === size){ G.texSubImage3D(G.TEXTURE_2D_ARRAY, 0, 0, 0, i, size, size, 1, G.RGBA, G.UNSIGNED_BYTE, bm); lay[l*9 + c] = i; } bm.close(); }
    G.bindTexture(G.TEXTURE_2D_ARRAY, tex); G.generateMipmap(G.TEXTURE_2D_ARRAY);
    scene.photo = {tex, lay, n: got.length, t: performance.now(), lat: [Math.cos(p.lat*D), Math.tan(p.lat*D)], at: new Float32Array(PICS.flatMap(z => [X*2**z % 1 + 1, Y*2**z % 1 + 1, 2**z]))}; credit(true); schedule();
  }
  const credit = b => { for(const x of el('standBy').querySelectorAll('div>a,span')) x.hidden = !b; };

  /* ---------- what stands on the picture is light where that is dark, and dark where it is light: each by what is right behind it ---------- */
  let tone = {t: 0, later: 0, busy: false};
  function readTone(now){
    const my = tone; if(my.busy || now - my.t < 180){ if(!my.later) my.later = setTimeout(() => { my.later = 0; if(my === tone) schedule(); }, 200); return; }
    const G = gl, box = el('stand').getBoundingClientRect(), on3 = ['standX', 'standTurn', 'standBy'].map(el).filter(x => !x.hidden); let at = 0; my.t = now; my.busy = true;
    const spots = on3.map(x => { const b = x.getBoundingClientRect(), w = Math.min(120, Math.max(1, Math.round(b.width*K))), h = Math.min(120, Math.max(1, Math.round(b.height*K))), q = {x, at, n: w*h}; G.bindBuffer(G.PIXEL_PACK_BUFFER, P.pack); if(!at) G.bufferData(G.PIXEL_PACK_BUFFER, 3*120*120*4, G.STREAM_READ);
      G.readPixels(Math.round((b.left - box.left)*K), Math.round((box.bottom - b.bottom)*K), w, h, G.RGBA, G.UNSIGNED_BYTE, at); at += w*h*4; return q; }); G.bindBuffer(G.PIXEL_PACK_BUFFER, null);
    const sync = G.fenceSync(G.SYNC_GPU_COMMANDS_COMPLETE, 0); G.flush();
    const take = () => { if(my !== tone || gl !== G) return; if(G.clientWaitSync(sync, 0, 0) === G.TIMEOUT_EXPIRED) return void setTimeout(take, 30); G.deleteSync(sync); my.busy = false;
      const d = new Uint8Array(at); G.bindBuffer(G.PIXEL_PACK_BUFFER, P.pack); G.getBufferSubData(G.PIXEL_PACK_BUFFER, 0, d); G.bindBuffer(G.PIXEL_PACK_BUFFER, null);
      for(const q of spots){ let s = 0, n = 0; for(let i = q.at; i < q.at + q.n*4; i += 28){ s += d[i]*.299 + d[i + 1]*.587 + d[i + 2]*.114; n++; } q.x.classList.toggle('lt', s/n < (q.x.classList.contains('lt') ? 142 : 122)); } }; setTimeout(take, 20);
  }
  function setUp(){
    cv = document.createElement('canvas'); el('stand').prepend(cv); gl = cv.getContext('webgl2', {alpha: false, antialias: true, depth: false}); if(!gl) throw new Error('webgl');
    P = {sky: program(SKY_V, SKY_F), cloud: program(SKY_V, CLOUD_F), land: program(LAND_V, LAND_F), dot: program(DOT_V, DOT_F), dots: gl.createBuffer(), pack: gl.createBuffer(), none: gl.createVertexArray()}; tone = {t: 0, later: 0, busy: false};
    const mine = cv; cv.addEventListener('webglcontextlost', e => { e.preventDefault(); if(on && cv === mine) close(); });      // the last one's comes also after it was put away
  }
  function tearDown(){ if(!gl) return; const x = gl.getExtension('WEBGL_lose_context'); const c = cv; gl = null; cv = null; P = null; scene = null; c.remove(); if(x) x.loseContext(); }
  // the net of the ground in sectors of its own, all with the same triangles
  function build(v){
    const per = v.AZ/SECTORS, cols = per + 1, nr = v.NR, idx = new Uint16Array(per*(nr - 1)*6); let q = 0;
    for(let j = nr - 2; j >= 0; j--) for(let i = 0; i < per; i++){ const a = i*nr + j, b = a + nr; idx.set([a, b, a + 1, b, b + 1, a + 1], q); q += 6; }
    const A = new Float32Array(SECTORS*cols*nr), N = new Int8Array(SECTORS*cols*nr*4);
    for(let s = 0; s < SECTORS; s++) for(let i = 0; i < cols; i++){ const from = ((s*per + i) % v.AZ)*nr, to = (s*cols + i)*nr; A.set(v.ang.subarray(from, from + nr), to); N.set(v.nor.subarray(from*4, (from + nr)*4), to*4); A[to] = Math.min(A[to], -1e4); }      // the nearest ring is drawn in to the feet
    const buf = (kind, d) => { const b = gl.createBuffer(); gl.bindBuffer(kind, b); gl.bufferData(kind, d, gl.STATIC_DRAW); return b; }, a = buf(gl.ARRAY_BUFFER, A), n = buf(gl.ARRAY_BUFFER, N), vaos = []; gl.bindVertexArray(null);
    const ix = gl.createBuffer();
    for(let s = 0; s < SECTORS; s++){ const o = gl.createVertexArray(); gl.bindVertexArray(o); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ix); if(!s) gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, a); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 1, gl.FLOAT, false, 0, s*cols*nr*4);
      gl.bindBuffer(gl.ARRAY_BUFFER, n); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.BYTE, true, 0, s*cols*nr*4); vaos.push(o); }
    gl.bindVertexArray(null); return {...v, ang: null, nor: null, floor: Math.atan(v.hor.reduce((a, x) => Math.min(a, x), 9))/D - .3, vaos, bufs: [a, n, ix], per, count: idx.length};
  }
  const drop = o => { for(const b of o.bufs) gl.deleteBuffer(b); for(const q of o.vaos) gl.deleteVertexArray(q); if(o.photo) gl.deleteTexture(o.photo.tex); };      // the last place's ground
  function frame(){                                             // the eye's axes: right, up, forward; and half the view's width and height as tangents
    const x = Math.tan(eye.f*D/2), y = x*H/W; if(phone && phone.axes) return {...phone.axes, x, y};
    const a = eye.az*D, e = eye.alt*D; let f = [Math.sin(a)*Math.cos(e), Math.cos(a)*Math.cos(e), Math.sin(e)], r = [Math.cos(a), -Math.sin(a), 0], u = [-Math.sin(a)*Math.sin(e), -Math.cos(a)*Math.sin(e), Math.cos(e)];
    if(lean){ const k = 1 - (performance.now() - lean.t)/420; if(k <= 0) lean = null; else { const q = slerp([0, 0, 0, 1], lean.q, k*k*(3 - 2*k)); [f, r, u] = [f, r, u].map(v => by(q, v)); schedule(); } }
    return {f, r, u, x, y};
  }
  const dot3 = (a, b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2];
  // where a direction falls on the view, in points from its top left corner; null behind the eye
  function onView(d, c = frame()){ const z = dot3(d, c.f); return z <= 0 ? null : [(dot3(d, c.r)/z/c.x + 1)*W/2, (1 - dot3(d, c.u)/z/c.y)*H/2]; }
  function dotsOf(p, t, of, step){                              // from twelve hours before to twelve after
    const a = Math.ceil((t - 43200)/step)*step, hour = ((tzOffset(t) % 3600) + 3600) % 3600, out = [];
    for(let x = a; x <= t + 43200; x += step){ const b = of(p, x); if(b.alt > -4) out.push(...dir(b.az, b.alt), (x + hour) % 3600 === 0 ? 5 : 2.4); } return new Float32Array(out);
  }
  let trail = {key: ''};
  function draw(){
    raf = 0; if(!on || !gl || !point) return;
    if(phone){ const now = performance.now(), gap = now - drawn; drawn = now; if(gap < 100){ pace += (gap - pace)*.05; if(pace > 40 && cap > 1.5){ cap = 1.5; pace = 16; size(); } }      // a slow phone: fewer pixels
      if(phone.to) follow(now); else if(now - phone.since < 500 && cv.style.visibility) return schedule(); }      // just opened: nothing is shown until the phone says where it points
    cv.style.visibility = '';
    const p = point, t = +slider.value, c = frame(), s = sunOf(p, t), m = moonOf(p, t), sd = dir(s.az, s.alt), md = dir(m.az, m.alt), L = light(s.alt), G = P;
    if(rise < 1){ rise = Math.min(1, (performance.now() - riseT)/650); schedule(); } const ease = 1 - (1 - rise)**3;
    const c255 = x => x.map(v => v/255), zen = c255(L[1]), hor = c255(L[2]), warm = Math.exp(-(((s.alt + .5)/5.5)**2)), deg = eye.f/W, sky = skyOf(p, t, s);
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.bindVertexArray(G.none); let l;
    const common = () => { gl.uniformMatrix3fv(l.u_m, false, [...c.r, ...c.u, ...c.f]); gl.uniform2f(l.u_tan, c.x, c.y); gl.uniform3fv(l.u_zen, zen); gl.uniform3fv(l.u_hor, hor); gl.uniform3fv(l.u_sun, sd); gl.uniform1f(l.u_warm, warm); gl.uniform1f(l.u_sunAlt, s.alt); };
    if(sky.k){                                                  // the clouds first, on a picture of their own with fewer pixels: soft as they are it does not show, and a turn of the phone stays smooth
      gl.useProgram(G.cloud.p); l = G.cloud.loc; common(); overOf(); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, P.field); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, P.shape); gl.uniform1i(l.u_field, 1); gl.uniform1i(l.u_shape, 2);
      gl.uniform1f(l.u_half, AIR_KM); gl.uniform1f(l.u_alt0, sunAltAt(p.lat, p.lon, t)); gl.uniform1f(l.u_fine, P.fine); gl.uniform1f(l.u_floor, scene && rise >= 1 ? scene.floor : -2); gl.uniform3f(l.u_layers, +show.low, +show.mid, +show.high); gl.uniform2f(l.u_toSun, Math.sin(s.az*D), Math.cos(s.az*D)); gl.uniform2f(l.u_wind, sky.A.wind.x, sky.A.wind.y); gl.uniform4fv(l['u_off[0]'], sky.off);
      gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, P.over); gl.activeTexture(gl.TEXTURE0); }
    gl.viewport(0, 0, cv.width, cv.height); gl.useProgram(G.sky.p); l = G.sky.loc; common(); gl.uniform1f(l.u_clouds, sky.k); gl.uniform1i(l.u_over, 1); gl.uniform3fv(l.u_moon, md);
    gl.uniform3fv(l.u_light, dir(s.az, sunAltAt(p.lat, p.lon, t))); gl.uniform1f(l.u_deg, deg); gl.uniform1f(l.u_moonR, m.r); gl.uniform1f(l.u_bare, scene && rise >= 1 ? 0 : 1); gl.uniform1f(l.u_night, Math.max(0, Math.min(1, (-s.alt - 1)/7)));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    const proj = [c.r[0]/c.x, c.u[0]/c.y, 0, c.f[0], c.r[1]/c.x, c.u[1]/c.y, 0, c.f[1], c.r[2]/c.x, c.u[2]/c.y, 0, c.f[2], 0, 0, 0, 0];
    // their ways
    const step = [60, 120, 300, 600].find(x => x/240/deg >= 6) || 900, key = `${p.lat},${p.lon},${Math.floor(t/step)},${step}`;
    if(key !== trail.key) trail = {key, sun: dotsOf(p, t, sunOf, step), moon: dotsOf(p, t, moonOf, step)};
    gl.useProgram(G.dot.p); l = G.dot.loc; gl.uniformMatrix4fv(l.u_p, false, proj); gl.uniform1f(l.u_k, K); gl.uniform1f(l.u_ring, 0); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.bindBuffer(gl.ARRAY_BUFFER, G.dots); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
    for(const [d, col, b, px] of [[trail.sun, [1, .6, .24, .95], sd, 11], [trail.moon, [1, .965, .92, .8], md, 11.5]]){ gl.uniform4f(l.u_b, ...b, Math.max(.3, px*deg)*D); gl.bufferData(gl.ARRAY_BUFFER, d, gl.DYNAMIC_DRAW); gl.uniform4fv(l.u_c, col); gl.drawArrays(gl.POINTS, 0, d.length/4); }
    gl.disable(gl.BLEND);
    if(scene){
      gl.useProgram(G.land.p); l = G.land.loc; gl.uniformMatrix4fv(l.u_p, false, proj); gl.uniform1f(l.u_nr, scene.NR); gl.uniform1f(l.u_az, scene.AZ); gl.uniform1f(l.u_d0, scene.D0); gl.uniform1f(l.u_q, scene.Q); gl.uniform1f(l.u_rise, ease);
      const dull = (c, k) => { const y = c[0]*.3 + c[1]*.59 + c[2]*.11; return c.map(v => v + (y*.92 - v)*k*sky.over); };      // under the clouds the air is greyer and the sun weaker
      gl.uniform3fv(l.u_zen, dull(zen, .7)); gl.uniform3fv(l.u_hor, dull(hor, .6)); gl.uniform3fv(l.u_sun, sd); gl.uniform1f(l.u_sky, L[3]*(1 - .12*sky.over)); gl.uniform1f(l.u_direct, L[4]*sky.sun); gl.uniform1f(l.u_over, Math.max(0, Math.min(1, (s.alt - horizonAt(s.az) + .27)/.54))); gl.uniform1f(l.u_warm, warm); gl.uniform1f(l.u_sunAlt, s.alt);
      const ph = scene.photo, shown = ph ? Math.min(1, (performance.now() - ph.t)/800) : 0; gl.uniform1f(l.u_photo, shown*shown*(3 - 2*shown));
      if(ph){ gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, ph.tex); gl.uniform1i(l.u_pics, 0); gl.uniform3fv(l['u_at[0]'], ph.at); gl.uniform1iv(l['u_lay[0]'], ph.lay); gl.uniform2fv(l.u_lat, ph.lat); if(shown < 1) schedule(); }
      // only the sectors that may be in the view; looking steeply up or down, all of them
      const alt = Math.abs(Math.asin(Math.max(-1, Math.min(1, c.f[2])))/D), az = Math.atan2(c.f[0], c.f[1])/D, sr = Math.min(1, Math.abs(c.r[2])/Math.max(.05, Math.cos(alt*D))), cr = Math.sqrt(1 - sr*sr), cx = c.x*cr + c.y*sr, cy = c.y*cr + c.x*sr;      // the phone held askew
      const wide = alt + Math.atan(cy)/D > 60 ? 180 : Math.atan(cx/Math.cos((alt + Math.atan(cy)/D)*D))/D + 1, size = 360/SECTORS;
      for(let i = 0; i < SECTORS; i++){ const off = Math.abs((((i + .5)*size - az + 900) % 360) - 180); if(off > wide + size/2) continue; gl.uniform1f(l.u_base, i*scene.per); gl.bindVertexArray(scene.vaos[i]); gl.drawElements(gl.TRIANGLES, scene.count, gl.UNSIGNED_SHORT, 0); }
      gl.bindVertexArray(G.none);
      // hidden by the ground: a thin ring in its place
      const rings = [[s, sd, .267, [1, .6, .24, 1]], [m, md, m.r, [1, .965, .92, 1]]].filter(([b], i) => b.alt > LOW[i] && b.alt < horizonAt(b.az)); if(rings.length){ const px = b => Math.max(17, 2*b/deg) + 3; l = G.dot.loc; gl.useProgram(G.dot.p); gl.enable(gl.BLEND);
        gl.uniform4f(l.u_b, 0, 0, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, G.dots); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
        for(const [, d, rad, col] of rings){ gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([...d, px(rad)]), gl.DYNAMIC_DRAW); gl.uniform1f(l.u_ring, px(rad)); gl.uniform4fv(l.u_c, col); gl.drawArrays(gl.POINTS, 0, 1); } gl.disable(gl.BLEND); }
      gl.bindVertexArray(null);
    }
    signs(c, s, m, sd, md, deg); readTone(performance.now());
  }
  const schedule = () => { if(on && !raf) raf = requestAnimationFrame(draw); };

  /* ---------- the strip of directions, and the way back to a sun or a moon that is out of the view ---------- */
  const NAMES = [tr('צפון', 'N'), tr('צפ׳־מזרח', 'NE'), tr('מזרח', 'E'), tr('דר׳־מזרח', 'SE'), tr('דרום', 'S'), tr('דר׳־מערב', 'SW'), tr('מערב', 'W'), tr('צפ׳־מערב', 'NW')];
  const LOW = [-8, -1.5];                                       // how low under the horizon the sun and the moon are still shown
  const turn = az => ((az - eye.az + 540) % 360) - 180;         // how far to the right of the middle of the view, in degrees
  // the ground's own height at a direction: is the sun or the moon over it?
  const horizonAt = az => { if(!scene) return 0; const x = (((az % 360) + 360) % 360)/360*scene.AZ, i = Math.floor(x), f = x - i; return Math.atan(scene.hor[i % scene.AZ]*(1 - f) + scene.hor[(i + 1) % scene.AZ]*f)/D; };
  function signs(c, s, m, sd, md, deg){
    const box = el('standDirs'), focal = W/2/c.x; if(!box.childElementCount) for(let i = 0; i < 24; i++){ const x = document.createElement('i'); x.textContent = i % 3 ? '' : NAMES[i/3]; if(i % 3) x.className = 'tk'; box.append(x); }
    for(let i = 0; i < 24; i++){ const a = turn(i*15), x = box.children[i], seen = Math.abs(a) < 80 && Math.abs(Math.tan(a*D)*focal) < W/2 + 40; x.style.visibility = seen ? '' : 'hidden'; if(seen) x.style.transform = `translateX(${(W/2 + Math.tan(a*D)*focal).toFixed(1)}px) translateX(-50%)`; }
    for(const [id, b, d] of [['standSun', s, sd], ['standMoon', m, md]]){
      const q = onView(d, c), a = turn(b.az), out = b.alt > LOW[id === 'standSun' ? 0 : 1] && !(q && q[0] > 4 && q[0] < W - 4 && q[1] > 4 && q[1] < H - 4), e = el(id); e.hidden = !out; if(!out) continue;
      const up = q && q[0] > 4 && q[0] < W - 4; if(up || Math.abs(a) < 165 || !/[lr]/.test(e.className)) e.className = up ? (b.alt > eye.alt ? 'u' : 'd') : a > 0 ? 'r' : 'l'; }      // right behind: the side stays as it was
    const lift = el('standLift'), v = half(); lift.hidden = !(phone && phone.to && eye.alt < (lift.hidden ? -v*.97 : -v*.8));      // the phone points at one's feet
  }

  /* ---------- the phone as a window: the view turns with it ---------- */
  // how a thing is turned, as a quaternion [x, y, z, w], from the directions of its right and its top
  const cross = (a, b) => [a[1]*b[2] - a[2]*b[1], a[2]*b[0] - a[0]*b[2], a[0]*b[1] - a[1]*b[0]];
  function quat(x, y){
    const z = cross(x, y), t = x[0] + y[1] + z[2]; let q;
    if(t > 0) q = [y[2] - z[1], z[0] - x[2], x[1] - y[0], t + 1];
    else if(x[0] > y[1] && x[0] > z[2]) q = [1 + x[0] - y[1] - z[2], y[0] + x[1], z[0] + x[2], y[2] - z[1]];
    else if(y[1] > z[2]) q = [y[0] + x[1], 1 + y[1] - x[0] - z[2], z[1] + y[2], z[0] - x[2]];
    else q = [z[0] + x[2], z[1] + y[2], 1 + z[2] - x[0] - y[1], x[1] - y[0]];
    const l = Math.hypot(...q); return q.map(v => v/l);
  }
  const by = (q, v) => { const t = cross(q, v).map(x => 2*x), w = cross(q, t); return v.map((x, i) => x + q[3]*t[i] + w[i]); };
  const times = (a, b) => [...cross(a, b).map((x, i) => x + a[3]*b[i] + b[3]*a[i]), a[3]*b[3] - dot3(a, b)];
  const apart = (a, b) => 2*Math.acos(Math.min(1, Math.abs(dot3(a, b) + a[3]*b[3])))/D;
  function slerp(a, b, k){ let c = dot3(a, b) + a[3]*b[3]; if(c < 0){ b = b.map(v => -v); c = -c; } const o = Math.acos(Math.min(1, c)), s = Math.sin(o), p = s < 1e-5 ? 1 - k : Math.sin((1 - k)*o)/s, r = s < 1e-5 ? k : Math.sin(k*o)/s, q = a.map((v, i) => v*p + b[i]*r), l = Math.hypot(...q); return q.map(v => v/l); }

  // What the phone measures: ok(x, y, turn, poor) with its right and top edges as directions [east, north, up] by the compass, how far the screen is turned on it, and whether
  // the compass is off. fail(why): 'no' from the person, or 'none' when it has no such thing.
  const APP = () => !!NATIVE && !!window.Capacitor && Capacitor.getPlatform() === 'ios';
  const sensor = {off: null, stop(){ if(this.off) this.off(); this.off = null; },
    start(ok, fail){
      this.stop(); let live = true, late = 0; const heard = () => { clearTimeout(late); late = 0; }, wait = () => { late = setTimeout(() => live && fail('none'), 2500); };
      if(APP()){ this.off = () => { live = false; heard(); Capacitor.nativePromise('Motion', 'stop').catch(() => {}); }; wait();
        Capacitor.nativeCallback('Motion', 'watch', {}, (p, err) => { if(!live) return; heard(); if(err || !p) fail('none'); else ok(p.x, p.y, p.turn, p.poor); }); return; }
      const kind = 'ondeviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation'; let off = null, n = 0;
      const on = e => {
        if(e.alpha == null || (e.webkitCompassHeading == null && !e.absolute && kind === 'deviceorientation')) return;
        const a = e.alpha*D, b = e.beta*D, g = e.gamma*D, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cg = Math.cos(g), sg = Math.sin(g);
        let x = [ca*cg - sa*sb*sg, sa*cg + ca*sb*sg, -cb*sg], y = [-sa*cb, ca*cb, sb], poor = false;
        if(e.webkitCompassHeading != null){                     // Safari: the turning counts from any direction, and the compass is told apart, for the top edge of the phone
          const acc = e.webkitCompassAccuracy; poor = acc < 0 || acc > 40; if(acc < 0 && off == null) return;
          const f = cross(y, x), from = v => e.webkitCompassHeading - Math.atan2(v[0], v[1])/D, near = d => ((d % 360) + 540) % 360 - 180;
          if(acc >= 0){                                         // near upright its top edge says little, and leaning back past that the compass may be told for the other way round: then only a gross error is put right
            const steep = Math.abs(y[2]) > .8, now = from(steep ? f : y), sure = y[2] > -.2 && f[2] < (steep ? -.08 : .2); let d = off == null ? 0 : near(now - off);
            if(off == null || (sure && Math.abs(d) > (steep ? 120 : 60))){ off = now; n = steep ? 0 : 1; }
            else if(!steep){ if(Math.abs(d) > 90) d -= Math.sign(d)*180; off += d*Math.max(.01, 1/++n); } }
          const o = off*D, c = Math.cos(o), s = Math.sin(o), tw = v => [v[0]*c + v[1]*s, v[1]*c - v[0]*s, v[2]]; x = tw(x); y = tw(y); }
        heard(); ok(x, y, typeof orientation === 'number' ? orientation : screen.orientation ? screen.orientation.angle : 0, poor);
      };
      this.off = () => { live = false; heard(); removeEventListener(kind, on, true); };
      orientOK().then(yes => { if(!live) return; if(!yes) return fail('no'); addEventListener(kind, on, true); wait(); });
    }};

  let phone = null, lean = null, unfit = false, told = false, warned = false, cap = 2.5, pace = 16, drawn = 0;      // phone: {to: as measured, q: as shown, axes}, null by hand; lean: what is left of its tilt after that
  // at one's own place, and not at a place somewhere else
  const here = () => point.kind === 'me' || !!(me.ll && kmBetween(point, {lat: me.ll[0], lon: me.ll[1]}) < .3);
  let wasHere = false;
  const button = () => { const b = el('standTurn'); b.hidden = unfit || !(APP() || (window.DeviceOrientationEvent && matchMedia('(pointer: coarse)').matches)); b.setAttribute('aria-pressed', String(!!phone)); };
  function byPhone(asked){
    button(); if(phone || el('standTurn').hidden) return; glide = spin = null; const my = phone = {to: null, since: performance.now()}; button();
    sensor.start((x, y, turned, poor) => { if(phone !== my) return;
      const d = northOff(point.lat, point.lon)*D, c = Math.cos(d), s = Math.sin(d), tw = v => [v[0]*c + v[1]*s, v[1]*c - v[0]*s, v[2]], q = quat(tw(x), tw(y)), now = performance.now();
      if(!my.to){ const f = frame(); my.from = quat(f.r, f.u); my.q = q; my.at = now; my.t0 = cv && cv.style.visibility ? -1e9 : now; lean = null; if(asked) toast(tr('הנוף זז עכשיו עם הטלפון', 'The view now moves with your phone'), 2200); }
      my.to = q; my.turn = turned*D; my.poor = poor ? my.poor || now : 0;
      if(my.poor && now - my.poor > 3000 && !warned){ warned = true; toast(tr('המצפן לא מדויק כרגע. הזיזו את הטלפון באוויר בצורת 8.', 'The compass is off right now. Move your phone in a figure 8.'), 4500); }
      schedule();
    }, why => { if(phone !== my) return; if(why === 'none') unfit = true; letGo(); if(asked) toast(tr('לא הצלחנו לקרוא את תנועת הטלפון. אפשר להסתכל מסביב בגרירה.', "We couldn't read your phone's motion. You can still look around by dragging."), 3200); });
  }
  // the eye goes to where the phone points: close behind it when it turns, calmly when it is held still
  function follow(now){
    const dt = Math.min(100, now - phone.at), gap = apart(phone.q, phone.to), c = Math.cos(phone.turn), s = Math.sin(phone.turn); phone.at = now; phone.q = slerp(phone.q, phone.to, 1 - Math.exp(-dt/(Math.max(25, 110 - 30*gap)))); if(gap > .02) schedule();
    let r = by(phone.q, [c, -s, 0]), u = by(phone.q, [s, c, 0]); const k = (now - phone.t0)/500;
    if(k < 1){ const q = slerp(phone.from, quat(r, u), k*k*(3 - 2*k)); r = by(q, [1, 0, 0]); u = by(q, [0, 1, 0]); schedule(); }
    const f = cross(u, r); phone.axes = {f, r, u}; eye.alt = Math.asin(Math.max(-1, Math.min(1, f[2])))/D; const e = Math.abs(f[2]) < .94 ? f : f.map((v, i) => v - Math.sign(f[2])*u[i]); eye.az = norm(Math.atan2(e[0], e[1])/D);
  }
  function letGo(){                                             // back to the finger, and the view comes upright
    if(!phone) return; const a = phone.axes; phone = null; sensor.stop(); button(); if(!a || !on) return;
    lean = null; eye.alt = clampAlt(eye.alt); const b = frame(); lean = {q: times(quat(a.r, a.u), quat(b.r, b.u).map((v, i) => i < 3 ? -v : v)), t: performance.now()}; schedule();
  }

  /* ---------- turning the eye ---------- */
  const norm = a => ((a % 360) + 360) % 360, clampAlt = a => Math.max(-35, Math.min(88, a));
  let glide = null, spin = null;
  function lookAt(az, alt, f, ms = 700){
    spin = null; const from = {...eye}, da = ((az - eye.az + 540) % 360) - 180, t0 = performance.now(), my = glide = {};
    const go = () => { if(glide !== my || !on) return; const k = Math.min(1, (performance.now() - t0)/ms), e = k < .5 ? 4*k**3 : 1 - (2 - 2*k)**3/2; eye.az = norm(from.az + da*e); eye.alt = from.alt + (clampAlt(alt) - from.alt)*e; if(f) eye.f = from.f + (f - from.f)*e; schedule(); if(k < 1) requestAnimationFrame(go); else glide = null; }; go();
  }
  // so that a body stands in the view together with the horizon under it, when both fit
  const half = () => Math.atan(Math.tan(eye.f*D/2)*H/W)/D, wide = () => W > H*1.6 ? 95 : 65;      // half the height of the view in degrees, and the width it opens with
  const tiltFor = alt => { const v = half(), rest = v*.42; return alt < rest + v*.7 ? rest : alt - v*.5; };
  function toBody(b, ms){ lookAt(b.az, tiltFor(Math.max(0, b.alt)), null, ms); }
  function hands(){
    const box = el('stand'), pts = new Map(); let last = null, slid = 0;
    const spread = () => { const [a, b] = [...pts.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
    const zoomTo = f => { eye.f = Math.max(MIN_F, Math.min(MAX_F, f)); schedule(); };
    box.addEventListener('pointerdown', e => { if(e.target.closest('button,a')) return; box.setPointerCapture(e.pointerId); pts.set(e.pointerId, {x: e.clientX, y: e.clientY}); glide = null; spin = null; slid = pts.size > 1 ? -1e9 : 0; last = pts.size === 2 ? {d: spread(), f: eye.f} : {v: []}; });
    box.addEventListener('pointermove', e => { const q = pts.get(e.pointerId); if(!q) return; const dx = e.clientX - q.x, dy = e.clientY - q.y; q.x = e.clientX; q.y = e.clientY;
      if(pts.size === 2){ if(last && last.d) zoomTo(last.f*last.d/Math.max(20, spread())); return; }
      if(pts.size !== 1) return;
      if(phone){ slid += Math.hypot(dx, dy); if(slid < 16) return; letGo(); if(!told){ told = true; toast(tr('עברתם לגרירה. הכפתור בפינה מחזיר את התנועה עם הטלפון.', 'You now look around by dragging. The button in the corner brings back moving with the phone.'), 3600); } return; }      // a finger that slides takes over
      const k = eye.f/W; eye.az = norm(eye.az - dx*k/Math.max(.25, Math.cos(eye.alt*D))); eye.alt = clampAlt(eye.alt + dy*k); if(last && last.v){ last.v.push([performance.now(), dx, dy]); if(last.v.length > 6) last.v.shift(); } schedule(); });
    const end = e => { if(!pts.delete(e.pointerId)) return; if(pts.size){ last = {v: []}; return; }
      const v = last && last.v || [], now = performance.now(), r = v.filter(x => now - x[0] < 90); last = null; if(e.type === 'pointercancel' || r.length < 2) return;
      // it runs on a little after the finger, and comes to rest
      const dt = Math.max(16, now - r[0][0]); let vx = r.reduce((a, x) => a + x[1], 0)/dt, vy = r.reduce((a, x) => a + x[2], 0)/dt, t0 = now; const v0 = Math.hypot(vx, vy); if(v0 < .12) return; if(v0 > 1){ vx /= v0; vy /= v0; } const my = spin = {};
      const go = () => { if(spin !== my || !on) return; const t = performance.now(), d = Math.min(50, t - t0), k = eye.f/W; t0 = t; eye.az = norm(eye.az - vx*d*k/Math.max(.25, Math.cos(eye.alt*D))); eye.alt = clampAlt(eye.alt + vy*d*k); const w = Math.exp(-d/240); vx *= w; vy *= w; schedule(); if(Math.hypot(vx, vy) > .01) requestAnimationFrame(go); else spin = null; }; requestAnimationFrame(go); };
    for(const k of ['pointerup', 'pointercancel']) box.addEventListener(k, end);
    box.addEventListener('wheel', e => { e.preventDefault(); glide = null; zoomTo(eye.f*Math.exp(Math.max(-60, Math.min(60, e.deltaY))*(e.ctrlKey ? .01 : .003))); }, {passive: false});
    const to = of => () => { haptic(1, .5); if(phone) toast(tr('סובבו את הטלפון לכיוון החץ', 'Turn your phone toward the arrow'), 2200); else toBody(of(point, +slider.value)); }; el('standSun').onclick = to(sunOf); el('standMoon').onclick = to(moonOf);
    el('standTurn').onclick = () => { haptic(1, .5); if(phone){ letGo(); toast(tr('גררו עם האצבע כדי להסתכל מסביב', 'Drag with a finger to look around'), 2200); } else byPhone(true); };
    el('standX').onclick = () => { haptic(1, .5); close(); };
    new ResizeObserver(size).observe(box);
  }
  function size(){ if(!cv) return; const b = el('stand'), w = b.clientWidth, h = b.clientHeight; if(!w || !h) return; K = Math.min(devicePixelRatio || 1, cap); if(w !== W || h !== H || cv.width !== Math.round(w*K)){ const was = half(), turned = W > 1 && (W > H) !== (w > h); W = w; H = h; if(turned){ glide = spin = null; eye.f = wide(); if(!phone) eye.alt = clampAlt(eye.alt*half()/was); }      // the phone was turned: the horizon stays where it was in the view
    cv.width = Math.round(w*K); cv.height = Math.round(h*K); } schedule(); }

  /* ---------- in and out ---------- */
  let ready = false;
  const wait = b => { el('stand').classList.toggle('busy', b); el('standSay').hidden = !b; };
  function load(){
    const p = point, my = ++seq; if(pics) pics.stop(); pics = null; credit(false); if(scene && gl) drop(scene); scene = null; trail.key = ''; wait(true); schedule();
    tAsk({type: 'stand', lat: p.lat, lon: p.lon, zs: PICS}).then(v => { if(my !== seq || !on) return; scene = build(v); rise = 0; riseT = performance.now(); wait(false); schedule(); dress(v, p, my).catch(e => { if(e.name !== 'AbortError') console.error(e); }); })
      .catch(e => { if(my !== seq || !on) return; console.error(e); close(); toast(tr('לא הצלחנו לטעון את הנוף. בדקו את החיבור ונסו שוב.', "We couldn't load the view. Check your connection and try again."), 3000); });
  }
  function open(){
    if(on) return; if(!point || point.kind === 'none') return toast(tr('כדי לראות את הנוף, בחרו נקודה או הפעילו את המיקום', 'To see the view, choose a spot or turn on your location'), 2800);
    closeCards(); if(!ready){ ready = true; hands(); }
    const box = el('stand'); box.hidden = false; on = true; document.documentElement.classList.add('standing');
    try{ setUp(); }catch(e){ console.error(e); close(); return toast(tr('המכשיר הזה לא מצליח להציג את הנוף', "This device can't show the view"), 3000); }
    W = H = 1; size(); eye.f = wide();
    // first toward the sun; when it is well down, toward the moon if that is up, or else where the sun went
    const t = +slider.value, s = sunOf(point, t), m = moonOf(point, t), b = s.alt < -6 && m.alt > 0 ? m : s; eye.az = b.az; eye.alt = tiltFor(Math.max(0, b.alt));
    wasHere = here(); button(); if(wasHere){ byPhone(); if(phone) cv.style.visibility = 'hidden'; } load();      // now, while it is still a tap: Safari asks for the sensors only from one
  }
  function close(){
    if(!on) return; on = false; letGo(); lean = null; seq++; if(pics) pics.stop(); pics = null; glide = spin = null; if(raf) cancelAnimationFrame(raf); raf = 0; wait(false); el('stand').hidden = true; document.documentElement.classList.remove('standing'); tearDown(); update();
  }
  return {open, close, draw: schedule, moved: () => { if(!on) return; const h = here(); if(h !== wasHere){ wasHere = h; if(h) byPhone(); else letGo(); } load(); }, toSun: () => { if(on && !phone) toBody(sunOf(point, +slider.value)); }, get on(){ return on; }, get phone(){ return phone; }, frame, eye, horizonAt, sunOf, moonOf, onView, dir};
})();
