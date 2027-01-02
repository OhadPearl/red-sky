/* What kind of evening (or morning) it will be: the sun itself on the horizon, red clouds, both or neither; when each of them is,
   and when it is worth being there. For the cards and for God Mode. Needs lang.js, places.js and SunCalc. */
const Evening = (() => {
  const D = Math.PI/180, R_EFF = 6371*1.15;
  const altitude = (p, t) => SunCalc.getPosition(new Date(t*1000), p.lat, p.lon).altitude/D;
  // When the colour peaks: clouds glow reddest shortly before the Earth's shadow reaches them, when the sun is about sqrt(2h/R) below
  // the horizon (less 0.2°). By the height of the clouds over the place: at the sunset itself for low ones, some ten minutes after it in
  // Israel for high ones, and longer the further from the equator. sky: [low, medium, high] cover 0-1, or null.
  // open: in the light nights near the poles the sun never gets that low, and the colour may go on until it turns back.
  function peak(p, t, sunset, sky){
    const layer = !sky || sky[2] >= .2 ? 'high' : sky[1] >= .2 ? 'mid' : sky[0] >= .2 ? 'low' : 'high';
    const dep = Math.sqrt(2*{low: 1, mid: 2, high: 10}[layer]/R_EFF)/D - .2, dir = sunset ? 1 : -1; let was = altitude(p, t);
    for(let i = 0; i < 480 && was > -dep; i++){ t += dir*30; const a = altitude(p, t); if(i > 8 && a > was) return {t, layer, open: true}; was = a; }
    return {t, layer, open: was > -dep};
  }
  // s: percent to see the sun (null: not known); c: percent of red clouds; hid: hills stand before the sun here;
  // at: the hours of the two, {sun, red} in words (red empty: the colour has no one peak)
  function kind(s, c, sunset, hid, at){
    const sun = !hid && s >= 55, some = !hid && s >= 30;
    if(c >= 55 && sun){      // in the order they come: the clouds after the sun in the evening, before it in the morning
      const {sun: a, red: b} = at || {};
      if(!b) return sunset ? tr(`שמש באופק ב־${a}, ואחריה עננים אדומים לאורך זמן`, `Sun on horizon at ${a}, then long-lasting red clouds`) : tr(`עננים אדומים לאורך זמן, השמש עולה ב־${a}`, `Long-lasting red clouds, sun rises at ${a}`);
      return sunset ? tr(`שמש באופק ב־${a}, עננים אדומים ב־${b}`, `Sun on horizon at ${a}, red clouds at ${b}`) : tr(`עננים אדומים ב־${b}, השמש עולה ב־${a}`, `Red clouds at ${b}, sun rises at ${a}`);
    }
    if(c >= 55) return tr('עננים אדומים', 'Red clouds');
    if(sun) return c >= 30 ? tr('שמש ואולי צבע', 'Sun, maybe colour') : sunset ? tr('שקיעה נקייה', 'Clear sunset') : tr('זריחה נקייה', 'Clear sunrise');
    if(c >= 30) return tr('שמש כנראה מוסתרת, סיכוי בינוני לעננים יפים', 'Sun probably hidden, fair chance of beautiful clouds');
    if(some) return tr('שמש אולי תיראה, סיכוי נמוך לעננים יפים', 'Sun may be seen, low chance of beautiful clouds');
    if(hid && s >= 55) return tr('שמיים נקיים', 'Clear skies');
    if(s == null) return c == null ? tr('אין תחזית', 'No forecast') : tr('כמעט בלי צבע', 'Hardly any colour');
    if(!hid) return tr('עננים באופק', 'Cloudy horizon');
    return sunset ? tr('שקיעה אפורה', 'Grey sunset') : tr('זריחה אפורה', 'Grey sunrise');
  }
  // from when until when to be there, on round five minutes; null when nothing much is expected.
  // t here and in lines: when the sun is on the horizon, which over far hills is later than the sunrise (see over)
  function span(t, sunset, s, c, hid, pk){
    const sun = !hid && s >= 30, red = c >= 30; if(!sun && !red) return null;
    let a, b; if(sunset){ a = sun ? t - 600 : t - 300; b = red ? pk.t + 300 : t + 300; } else { a = red ? pk.t - 300 : t - 300; b = sun ? t + 600 : t + 300; }
    return {from: Math.round(a/300)*300, to: Math.round(b/300)*300, open: red && pk.open};
  }
  // a small flat sky: the sun on the line, red clouds over it, both, or grey clouds. Clouds are orange only from a chance of 30%; where the sun is only perhaps seen, clouds lie over a part of it.
  // 'tile': the same as a whole button of any width, with room over the clouds for a number; 'pale' where that number has to be dark
  function icon(s, c, hid, cls = ''){
    const sun = !hid && s >= 55, red = c >= 55, maybe = !red && !sun && !hid && s >= 30, mid = !red && (c >= 30 || maybe), clear = sun || hid && s >= 55 && !mid;
    const sky = red ? '#c43a1c' : sun ? '#ffb066' : mid || clear ? '#93a0cc' : '#5a6a94', sea = red ? '#2e2048' : sun ? '#b8552b' : '#2a3a68';
    const bars = (color, l) => `<g fill="${color}">${l.map(([x, y, w, h]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h/2}"/>`).join('')}</g>`;
    if(cls === 'tile') return `<svg class="sc${red || !sun && !mid && !clear ? '' : ' pale'}" viewBox="0 0 62 76" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><rect x="-400" y="-90" width="862" height="166" fill="${sky}"/>${sun || maybe ? '<circle cx="31" cy="59" r="13" fill="#fff6ea"/>' : ''}${maybe ? bars('#5a6a94', [[c >= 30 ? 12 : 8, 50, 27, 5.5]]) : ''}${red ? bars('#ff8a4c', [[5, 31, 29, 5.5], [27, 39, 34, 5.5], [-7, 42, 22, 4.5], [-74, 34, 40, 5.5], [-46, 42, 24, 4.5], [78, 31, 38, 5.5], [98, 40, 46, 5]]) : c < 30 && maybe ? bars('#5a6a94', [[27, 41.5, 28, 5.5], [-58, 44, 36, 5.5], [86, 47, 36, 5.5]]) : mid ? bars('#f0642e', [[6, 33, 28, 5.5], [29, 41, 27, 5], [-62, 37, 34, 5.5], [84, 34, 36, 5.5]]) : clear ? '' : bars('#93a0cc', [[3, 31, 34, 7.5], [22, 41, 37, 7.5], [-70, 36, 44, 7.5], [80, 33, 46, 7.5]])}<path d="${hid ? 'M-400 76V59h388l12-3 12-11 12 9 13-14 14 14 12-8 11 10h388v20z' : 'M-400 59h862v17h-862z'}" fill="${sea}"/></svg>`;
    return `<svg class="sc ${cls}" viewBox="0 0 48 40" aria-hidden="true"><rect width="48" height="40" fill="${sky}"/>${sun || maybe ? '<circle cx="24" cy="27" r="9.5" fill="#fff6ea"/>' : ''}${maybe ? bars('#5a6a94', [[c >= 30 ? 9 : 6, 20.5, 21, 4]]) : ''}${red ? bars('#ff8a4c', [[4, 6, 22, 4.5], [20, 12.5, 25, 4.5], [-4, 14, 16, 3.6]]) : c < 30 && maybe ? bars('#5a6a94', [[21, 13.5, 21, 4]]) : mid ? bars('#f0642e', [[5, 8, 22, 4.5], [22, 14, 20, 4]]) : clear ? '' : bars('#93a0cc', [[3, 8, 26, 6], [18, 16, 27, 6]])}<path d="${hid ? 'M0 40V25l9-8 9 7 10-11 11 11 9-6v22z' : 'M0 27h48v13H0z'}" fill="${sea}"/></svg>`;
  }
  const SUN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.6 15a6.4 6.4 0 0 1 12.8 0z" fill="#ffb066"/><path d="M1.8 18h20.4" stroke="#ffb066" stroke-width="2" stroke-linecap="round"/></svg>';
  const RED = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 18.5h10.5a4 4 0 0 0 .4-7.98A6 6 0 0 0 6.2 9.5a4.5 4.5 0 0 0 .8 9z" fill="#f0642e"/></svg>';
  // the two lines: [icon, words, hour, percent, faint, note]; hm writes an hour. Where hills or clouds are likely to hide the sun the hour is
  // called what it is, the time of the sunset, and a note says what hides it; no percent, which would read as the chance of that.
  // up: t is when the sun comes over far hills
  function lines(t, sunset, s, c, hid, pk, hm, up){
    const shut = !hid && s != null && s < 30, a = [SUN, hid || shut ? sunset ? tr('שעת השקיעה', 'Sunset time') : tr('שעת הזריחה', 'Sunrise time') : up ? tr('השמש מעל ההרים', 'Sun over the hills') : tr('השמש נוגעת באופק', 'Sun on the horizon'), hm(t), hid || shut || s == null ? '' : s + '%', hid || shut,
      hid ? tr('ההרים מסתירים אותה', 'Hidden by hills') : shut ? tr('עננים מסתירים אותה', 'Hidden by clouds') : ''];
    const b = [RED, c == null ? tr('אין תחזית לעננים', 'No cloud forecast') : c < 10 ? tr('בלי עננים צבועים', 'No coloured clouds') : pk.open ? tr('הצבע יכול להימשך זמן רב', 'Colour may last long') : tr('עננים אדומים', 'Red clouds'), c >= 10 && !pk.open ? hm(pk.t) : '', c == null ? '' : c + '%', !(c >= 10)];
    return sunset ? [a, b] : [b, a];
  }

  /* where the ground is open toward the sun: places/horizon.png (server/build_horizon.py), around Israel only */
  const H = {lat: 27.4, lon: 32.4, res: .03, rows: 240, cols: 170, az: [60, 70, 80, 90, 100, 110, 120, 240, 250, 260, 270, 280, 290, 300]};
  // how high the far hills stand toward the sunrise, in tenths of a degree, along the valley from Eilat to the Hermon: places/ridge.png
  const V = {row: 63, col: 60, rows: 140, cols: 60, az: 60, step: 4, n: 16};
  let hz = null, far = null, wait = null;
  const grey = (src, size) => new Promise((ok, no) => { const im = new Image(); im.onerror = no; im.onload = () => { try{
      const cv = document.createElement('canvas'); cv.width = im.naturalWidth; cv.height = im.naturalHeight; const x = cv.getContext('2d', {willReadFrequently: true}); x.drawImage(im, 0, 0);
      const d = x.getImageData(0, 0, cv.width, cv.height).data; if(d.length !== size*4) throw new Error('size'); const a = new Uint8Array(size); for(let i = 0; i < size; i++) a[i] = d[i*4]; ok(a); }catch(e){ no(e); } }; im.src = src; });
  const ground = () => wait || (wait = Promise.all([grey('places/horizon.png', H.rows*H.cols*H.az.length), grey('places/ridge.png', V.rows*V.cols*V.n).catch(() => null)]).then(([a, b]) => { hz = a; far = b; if(!b) wait = null; }).catch(() => { wait = null; }));
  // the share of open ground (0-1) as a function of row and column, for the sun's direction at time t
  function openness(t){
    if(!hz) return null; const az = (SunCalc.getPosition(new Date(t*1000), 31.5, 35).azimuth/D + 540) % 360, from = az > 180 ? 7 : 0, g = Math.max(0, Math.min(5.999, (az - H.az[from])/10)), k = from + (g | 0), w = g % 1, n = H.rows*H.cols;
    return (i, j) => { i = i < 0 ? 0 : i >= H.rows ? H.rows - 1 : i; j = j < 0 ? 0 : j >= H.cols ? H.cols - 1 : j; const o = i*H.cols + j; return (hz[k*n + o]*(1 - w) + hz[(k + 1)*n + o]*w)/100; };
  }
  // do hills hide the sun at a place? Not where an eighth of the ground right there sees it (a rooftop, a street up the slope), or most of the ground a few km away
  function behind(p, t){
    const i = Math.floor((p.lat - H.lat)/H.res), j = Math.floor((p.lon - H.lon)/H.res), f = i >= 0 && j >= 0 && i < H.rows && j < H.cols && openness(t); if(!f) return false;
    let best = f(i, j)*5; for(let a = -1; a < 2; a++) for(let b = -1; b < 2; b++) best = Math.max(best, f(i + a, j + b)); return best < .6;
  }
  // Hills that are far and low are the horizon there, and the sun comes up over them: in Eilat, along the Dead Sea, by the Sea of Galilee.
  // When that is, in a sunrise at time t; null where no such hills stand, or only ones too low to matter (1.5 degrees, some seven minutes)
  function over(p, t){
    const y = (p.lat - H.lat)/H.res - V.row, x = (p.lon - H.lon)/H.res - V.col, i = Math.floor(y), j = Math.floor(x); if(!far || i < 0 || j < 0 || i >= V.rows || j >= V.cols) return null;
    const least = behind(p, t) ? 0 : 1.5;
    const cell = (k, a, b) => far[(Math.max(0, Math.min(V.n - 1, k))*V.rows + Math.max(0, Math.min(V.rows - 1, a)))*V.cols + Math.max(0, Math.min(V.cols - 1, b))]/10;
    const at = k => { if(!cell(k, i, j)) return 0; let s = 0, n = 0; const a = Math.floor(y - .5), b = Math.floor(x - .5);      // between the middles of the cells around
      for(const c of [a, a + 1]) for(const d of [b, b + 1]){ const v = cell(k, c, d), w = (1 - Math.abs(y - .5 - c))*(1 - Math.abs(x - .5 - d)); if(v){ s += v*w; n += w; } } return n ? s/n : cell(k, i, j); };
    for(let s = t; s < t + 3600; s += 30){
      const q = SunCalc.getPosition(new Date(s*1000), p.lat, p.lon), az = (q.azimuth/D + 540) % 360; if(az > 180) return null;      // a sunset
      const g = (az - V.az)/V.step, k = Math.floor(g), a = at(k), b = at(k + 1), hill = a && b ? a + (b - a)*(g - k) : a || b; if(!hill || s === t && hill < least) return null;
      const h = q.altitude/D; if(h + 1.02/Math.tan((h + 10.3/(h + 5.11))*D)/60 + .267 > hill) return s;      // its upper edge, in air that bends the light
    }
    return null;
  }
  const hidden = (p, t) => behind(p, t) && over(p, t) == null;
  return {peak, kind, span, icon, lines, ground, openness, hidden, over, H, SUN, RED};
})();
