// The score code of the first app (the flat Open-Meteo map, removed in v72), kept as the reference the Python port is
// checked against (js_reference.mjs).
function sampleGrid(g, layer, lat, lon){
  let y=(lat-g.lat0)/g.step, x=(lon-g.lon0)/g.step;
  y=Math.max(0,Math.min(g.nLat-1.001,y)); x=Math.max(0,Math.min(g.nLon-1.001,x));
  const i=Math.floor(y), k=Math.floor(x), fy=y-i, fx=x-k, W=g.nLon, arr=g[layer];
  const a=arr[i*W+k], b=arr[i*W+k+1], c=arr[(i+1)*W+k], d=arr[(i+1)*W+k+1];
  return (a*(1-fx)+b*fx)*(1-fy)+(c*(1-fx)+d*fx)*fy;
}
const SLAB = {low:[0.5,2], mid:[3,6], high:[8,11]};   // km
const OPAC = {low:0.95, mid:0.9, high:0.5};            // chance a cloud stops the light; cirrus is thin
const GAPS = {low:1.5, mid:1, high:1};                 // broken low cloud lets light through its gaps
const RUN_KM = 40;     // a ray running sideways through a slab meets a new, independent cloud every ~40 km
const HIGH_H = SLAB.high[0], RAY_STEP = 20, RAYS = 5;
// Sunlight reaching the base of a cloud at height h (km) while the sun is δ below the horizon: the ray leaves the
// cloud heading down toward the sun, passes its lowest point δ·R away and climbs again. Each slab it crosses stops
// it with chance OPAC·cover, and every RUN_KM it runs inside a slab adds another such chance.
// δ is stepped over the whole glow (sunset → the cloud's last light); the result is half the best moment, half the average.
function pathLight(h, cloudAt){
  const dmax=Math.sqrt(2*h/R_EFF); let best=0, sum=0;
  for(let k=1;k<=RAYS;k++){
    const del=dmax*k/(RAYS+1), zAt=x=>h-x*del+x*x/(2*R_EFF), inside={}; let T=1;
    for(let x=0; x<PATH_KM && T>0.005; x+=RAY_STEP){
      const z0=zAt(x), z1=zAt(x+RAY_STEP), lo=Math.min(z0,z1), hi=Math.max(z0,z1);
      if(lo>SLAB.high[1]) break;                          // above all clouds
      for(const L in SLAB){
        const [a,b]=SLAB[L], ov=Math.min(hi,b)-Math.max(lo,a);
        if(ov<=0){ inside[L]=false; continue; }
        const c=OPAC[L]*Math.max(0, cloudAt(L, x+RAY_STEP/2))**GAPS[L];
        if(!inside[L]) T*=1-c;                            // entering the slab
        T*=Math.pow(1-c, ov/(hi-lo)*RAY_STEP/RUN_KM);     // running inside it
        inside[L]=true;
      }
    }
    best=Math.max(best,T); sum+=T;
  }
  return 0.5*best+0.5*sum/RAYS;
}
// How much colour a layer of cover c can show: scattered patches little, broken 40–70% the most. A full mid deck
// shows less (lit only at a grazing angle, no blue sky for contrast). A full high sheet is thin cirrus that glows
// through, so it keeps full value (26.11.2026: a full cirrus sheet with a clear edge 450 km west lit the whole country).
const canvas = (c, thin) => c<=0.1 ? 0 : c<0.4 ? (c-0.1)/0.3 : (c<=0.7||thin) ? 1 : 1-0.4*(c-0.7)/0.3;
// Calibration: the raw score is raised to this power so that only clearly good setups get high numbers
// (raw 0.5 → 35%, 0.7 → 59%, 0.9 → 85%).
const PICKY = 1.5;
// Low clouds from ~1 km up take the colour too. A low deck hides the clouds above only when it is nearly closed (90%+).
const LOW_CANVAS_H = 1.0;
const lowHide = low => 1 - 0.9*Math.min(1, Math.max(0, (low - 0.9)/0.1));
function scoreFrom(low, mid, high, cloudAt){
  const cl=canvas(low), cm=canvas(mid), ch=canvas(high,true);
  const sLow  = cl>0 ? cl*pathLight(LOW_CANVAS_H, cloudAt) : 0;
  const sMid  = cm>0 ? cm*pathLight(SLAB.mid[0], cloudAt) : 0;
  const sHigh = ch>0 ? ch*pathLight(SLAB.high[0], cloudAt)*(1-OPAC.mid*mid) : 0; // a mid deck below hides the high clouds
  const upper = 1-(1-sMid)*(1-sHigh);
  return {s:Math.pow(1-(1-sLow)*(1-upper*lowHide(low)), PICKY), low, mid, high};
}
// The chance is computed at the forecast grid points themselves and then interpolated between them.
// Interpolating the clouds first and scoring after made the map depend on the zoom: a coarse grid averages
// overcast and clear patches into "partly cloudy", which scores higher than either. The light path toward
// the sun always reads the far grid (≥1°), so it's the same at every zoom too.
// Both models scored on their own clouds (never mixed), then averaged. get(layer) reads this point, cloudAt(layer, x) the path.
