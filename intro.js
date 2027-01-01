// The opening of the app: a globe rises, a day of light goes over it, it sets and the page is there. Loaded first in the body of the cards
// (index.html) and of the map (map.html), which go on loading behind it. Once for each start of the app; a touch skips it.
// Only in the app and when installed on a phone; on the site itself it is not shown (index.html#intro shows it anyway).
(() => {
  const KEY = 'redsky.intro', asked = location.hash === '#intro';
  try{
    const app = /^capacitor/.test(location.protocol) || matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
    if(window.leaving || !asked && (!app || sessionStorage.getItem(KEY) || /map\.html$/.test(location.pathname) && location.hash !== '#god')) return;
    sessionStorage.setItem(KEY, 1);
  }catch(e){ if(!asked) return; }
  // for those who asked the phone for less motion: the globe stays in its place, and only the light goes over it
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const say = x => console.log('[intro] ' + x); say('start calm=' + calm + ' vis=' + document.visibilityState + ' path=' + location.pathname + location.hash);

  // t: seconds. Lengths are in points of a 390-point wide phone. The colours are the logo's, from night to full light.
  const FS = `precision highp float;uniform float t,calm;uniform vec2 res;
float ss(float a,float b,float x){return smoothstep(a,b,x);}
float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
vec3 ramp(float s){
  vec3 c=vec3(.039,.078,.141);
  c=mix(c,vec3(.110,.102,.188),ss(-.22,-.02,s));c=mix(c,vec3(.549,.141,.071),ss(.0,.24,s));
  c=mix(c,vec3(.910,.314,.122),ss(.2,.46,s));c=mix(c,vec3(.984,.698,.486),ss(.46,.78,s));return mix(c,vec3(1.,.910,.753),ss(.78,1.,s));}
void main(){
  float u1=min(res.x,res.y*.5)/390.; vec2 p=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y)/u1, size=res/u1;
  float up=1.-pow(1.-clamp(t/1.15,0.,1.),3.), dn=pow(clamp((t-1.8)/.8,0.,1.),2.4);          // it rises, it sets
  float R=360.; vec2 c=vec2(size.x*.5,size.y-32.+((1.-up)*290.+dn*430.)*(1.-calm)), d=(p-c)*vec2(1.,-1.); float r=length(d);
  float a=clamp((t-.1)/2.1,0.,1.); a=a*a*(3.-2.*a);                                          // the sun's way: from behind, over, to the other side
  float az=mix(-1.05,.95,a), z=mix(-.75,.62,ss(.0,.55,a))-.75*ss(.62,1.,a);
  vec3 L=normalize(vec3(sin(az)*.95,1.05*cos(az*.6),z)), bg=vec3(.039,.078,.141); vec2 u=d/max(r,1.);
  float lit=ss(-.45,.9,dot(u,normalize(L.xy))), on=ss(.05,.7,t), h=max(r-R,0.);
  vec3 col=min(bg+(vec3(.94,.41,.227)*(exp(-h/16.)*.55+exp(-h/62.)*.62)+vec3(.3,.15,.07)*exp(-h/9.))*lit*on*.5,vec3(1.));      // the glow of the air
  if(r<R+1.){
    vec3 n=vec3(d/R,sqrt(max(0.,1.-r*r/(R*R)))); float s=dot(n,L);
    vec3 k=ramp(s*1.02);
    col=mix(col,min(mix(bg,k,ss(0.,.35,t)),vec3(1.)),ss(R+1.,R-1.,r));
  }
  gl_FragColor=vec4(col+(hash(gl_FragCoord.xy)-.5)*.016,1.);
}`;
  const cv = document.createElement('canvas'), g = cv.getContext('webgl', {alpha: false, antialias: false}); if(!g) return say('no webgl');
  const part = (kind, src) => { const s = g.createShader(kind); g.shaderSource(s, src); g.compileShader(s); return s; }, P = g.createProgram();
  g.attachShader(P, part(g.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}')); g.attachShader(P, part(g.FRAGMENT_SHADER, FS));
  g.linkProgram(P); if(!g.getProgramParameter(P, g.LINK_STATUS)) return say('link ' + g.getProgramInfoLog(P));
  g.useProgram(P); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
  const at = g.getAttribLocation(P, 'a'), uT = g.getUniformLocation(P, 't'), uR = g.getUniformLocation(P, 'res'); g.uniform1f(g.getUniformLocation(P, 'calm'), calm ? 1 : 0); g.enableVertexAttribArray(at); g.vertexAttribPointer(at, 2, g.FLOAT, false, 0, 0);

  cv.id = 'intro'; cv.setAttribute('aria-hidden', 'true');
  cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:1000;background:#0a1424;touch-action:none';
  document.body.append(cv);
  // who made it, in the sky above the globe; it appears once its font is there
  const by = document.createElement('div'); by.textContent = tr('נוצר ע״י מטיילים בארץ', 'Made by travel-il.com'); by.setAttribute('aria-hidden', 'true');
  by.style.cssText = 'position:fixed;left:0;right:0;top:40%;z-index:1001;text-align:center;font:400 21px/1.3 "' + HEADING + '","Ohad Square",sans-serif;color:#fff6ea;opacity:0;pointer-events:none';
  document.body.append(by); let ready = 0, seen = 0; document.fonts.load(`21px "${HEADING}"`, tr('נוצר', 'Made')).then(() => ready = 1, () => ready = 1);
  let fine = 2; const size = () => { const k = Math.min(devicePixelRatio || 1, fine); cv.width = Math.round(innerWidth*k); cv.height = Math.round(innerHeight*k); g.viewport(0, 0, cv.width, cv.height); };
  size(); addEventListener('resize', size);

  const FADE = 2.35, OUT = .45; let t = 0, last = 0, out = 0, skip = false, frames = 0, slow = 0;
  const t0 = performance.now(), end = () => { say('end frames=' + frames + ' slow=' + slow + ' fine=' + fine + ' t=' + t.toFixed(2) + ' ms=' + Math.round(performance.now() - t0) + ' skip=' + skip); removeEventListener('resize', size); cv.remove(); by.remove(); const x = g.getExtension('WEBGL_lose_context'); if(x) x.loseContext(); };
  const step = now => {
    // a late frame, while the page behind is busy, slows the picture down for a moment rather than making it jump
    const dt = last ? Math.min(.07, (now - last)/1000) : 0; if(last && now - last > 30) slow++; last = now; t += dt;
    if(++frames === 15 && slow > 7){ fine = 1; size(); }      // a weak phone: fewer points, so that it keeps moving
    if(skip || t > FADE) out += dt/(skip ? .25 : OUT);
    if(out >= 1) return end();
    g.uniform1f(uT, t); g.uniform2f(uR, cv.width, cv.height); g.drawArrays(g.TRIANGLES, 0, 3);
    if(ready && t > .3) seen = Math.min(1, seen + dt/.5);
    cv.style.opacity = 1 - out*out*(3 - 2*out); by.style.opacity = seen*cv.style.opacity; if(out > 0) cv.style.pointerEvents = 'none';
    requestAnimationFrame(step);
  };
  cv.addEventListener('pointerdown', e => { e.preventDefault(); skip = true; });
  setTimeout(() => { if(cv.isConnected) end(); }, 6000);      // whatever happens, it never stays in the way
  requestAnimationFrame(step);
})();
