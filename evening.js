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
  // s: percent to see the sun (null: not known); c: percent of red clouds; hid: hills stand before the sun here
  function kind(s, c, sunset, hid){
    const sun = !hid && s >= 55, some = !hid && s >= 30;
    if(c >= 55) return sun ? tr('שמש וגם צבע', 'Sun and colour') : tr('עננים אדומים', 'Red clouds');
    if(sun) return c >= 30 ? tr('שמש ואולי צבע', 'Sun, maybe colour') : sunset ? tr('שקיעה נקייה', 'Clear sunset') : tr('זריחה נקייה', 'Clear sunrise');
    if(c >= 30 || some) return tr('אולי יהיה יפה', 'Could be nice');
    if(hid && s >= 55) return tr('שמיים נקיים', 'Clear skies');
    if(s == null) return c == null ? tr('אין תחזית', 'No forecast') : tr('כמעט בלי צבע', 'Hardly any colour');
    if(!hid) return tr('עננים באופק', 'Cloudy horizon');
    return sunset ? tr('שקיעה אפורה', 'Grey sunset') : tr('זריחה אפורה', 'Grey sunrise');
  }
  // from when until when to be there, on round five minutes; null when nothing much is expected
  function span(t, sunset, s, c, hid, pk){
    const sun = !hid && s >= 30, red = c >= 30; if(!sun && !red) return null;
    let a, b; if(sunset){ a = sun ? t - 600 : t - 300; b = red ? pk.t + 300 : t + 300; } else { a = red ? pk.t - 300 : t - 300; b = sun ? t + 600 : t + 300; }
    return {from: Math.round(a/300)*300, to: Math.round(b/300)*300, open: red && pk.open};
  }
  // a small flat sky: the sun on the line, red clouds over it, both, or grey clouds
  function icon(s, c, hid, cls = ''){
    const sun = !hid && s >= 55, red = c >= 55, mid = !red && (c >= 30 || !sun && !hid && s >= 30), clear = sun || hid && s >= 55 && !mid;
    const sky = red ? '#c43a1c' : sun ? '#ffb066' : mid ? '#d99a72' : clear ? '#93a0cc' : '#5a6a94', sea = red ? '#2e2048' : sun ? '#b8552b' : mid ? '#5a4a66' : '#2a3a68';
    const bars = (color, l) => `<g fill="${color}">${l.map(([x, y, w, h]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h/2}"/>`).join('')}</g>`;
    return `<svg class="sc ${cls}" viewBox="0 0 48 40" aria-hidden="true"><rect width="48" height="40" fill="${sky}"/>${sun ? '<circle cx="24" cy="27" r="9.5" fill="#fff6ea"/>' : ''}${red ? bars('#ff8a4c', [[4, 6, 22, 4.5], [20, 12.5, 25, 4.5], [-4, 14, 16, 3.6]]) : mid ? bars('#f0642e', [[5, 8, 22, 4.5], [22, 14, 20, 4]]) : clear ? '' : bars('#93a0cc', [[3, 8, 26, 6], [18, 16, 27, 6]])}<path d="${hid ? 'M0 40V25l9-8 9 7 10-11 11 11 9-6v22z' : 'M0 27h48v13H0z'}" fill="${sea}"/></svg>`;
  }
  const SUN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.6 15a6.4 6.4 0 0 1 12.8 0z" fill="#ffb066"/><path d="M1.8 18h20.4" stroke="#ffb066" stroke-width="2" stroke-linecap="round"/></svg>';
  const RED = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 18.5h10.5a4 4 0 0 0 .4-7.98A6 6 0 0 0 6.2 9.5a4.5 4.5 0 0 0 .8 9z" fill="#f0642e"/></svg>';
  // where clouds are likely to hide the sun the line says so, without a percent, which would read as the chance of that
  // the two lines: [icon, words, hour, percent, faint]; hm writes an hour
  function lines(t, sunset, s, c, hid, pk, hm){
    const shut = !hid && s != null && s < 30, a = [SUN, shut ? tr('עננים מסתירים את האופק', 'Sun behind clouds') : hid ? sunset ? tr('שקיעה מאחורי ההרים', 'Sunset behind hills') : tr('זריחה מאחורי ההרים', 'Sunrise behind hills') : tr('השמש נוגעת באופק', 'Sun on the horizon'), hm(t), hid || shut || s == null ? '' : s + '%', hid || shut];
    const b = [RED, c == null ? tr('אין תחזית לעננים', 'No cloud forecast') : c < 10 ? tr('בלי עננים צבועים', 'No coloured clouds') : pk.open ? tr('הצבע יכול להימשך זמן רב', 'Colour may last long') : tr('שיא הצבע בעננים', 'Peak cloud colour'), c >= 10 && !pk.open ? hm(pk.t) : '', c == null ? '' : c + '%', !(c >= 10)];
    return sunset ? [a, b] : [b, a];
  }

  /* where the ground is open toward the sun: places/horizon.png (server/build_horizon.py), around Israel only */
  const H = {lat: 27.4, lon: 32.4, res: .03, rows: 240, cols: 170, az: [60, 70, 80, 90, 100, 110, 120, 240, 250, 260, 270, 280, 290, 300]};
  let hz = null, wait = null;
  const ground = () => wait || (wait = new Promise((ok, no) => { const im = new Image(); im.onerror = no; im.onload = () => { try{
      const cv = document.createElement('canvas'); cv.width = im.naturalWidth; cv.height = im.naturalHeight; const x = cv.getContext('2d', {willReadFrequently: true}); x.drawImage(im, 0, 0);
      const d = x.getImageData(0, 0, cv.width, cv.height).data; if(d.length !== H.rows*H.cols*H.az.length*4) throw new Error('size'); hz = new Uint8Array(d.length/4); for(let i = 0; i < hz.length; i++) hz[i] = d[i*4]; ok(); }catch(e){ no(e); } }; im.src = 'places/horizon.png'; }).catch(() => { wait = null; }));
  // the share of open ground (0-1) as a function of row and column, for the sun's direction at time t
  function openness(t){
    if(!hz) return null; const az = (SunCalc.getPosition(new Date(t*1000), 31.5, 35).azimuth/D + 540) % 360, from = az > 180 ? 7 : 0, g = Math.max(0, Math.min(5.999, (az - H.az[from])/10)), k = from + (g | 0), w = g % 1, n = H.rows*H.cols;
    return (i, j) => { i = i < 0 ? 0 : i >= H.rows ? H.rows - 1 : i; j = j < 0 ? 0 : j >= H.cols ? H.cols - 1 : j; const o = i*H.cols + j; return (hz[k*n + o]*(1 - w) + hz[(k + 1)*n + o]*w)/100; };
  }
  // do hills hide the sun at a place? Not where an eighth of the ground right there sees it (a rooftop, a street up the slope), or most of the ground a few km away
  function hidden(p, t){
    const i = Math.floor((p.lat - H.lat)/H.res), j = Math.floor((p.lon - H.lon)/H.res), f = i >= 0 && j >= 0 && i < H.rows && j < H.cols && openness(t); if(!f) return false;
    let best = f(i, j)*5; for(let a = -1; a < 2; a++) for(let b = -1; b < 2; b++) best = Math.max(best, f(i + a, j + b)); return best < .6;
  }
  return {peak, kind, span, icon, lines, ground, openness, hidden, H, SUN, RED};
})();
