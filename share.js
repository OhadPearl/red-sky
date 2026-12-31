/* The picture that is shared, from the first screen and from God Mode: the look of the app's first screen without its buttons.
   Drawn on a canvas in the units of a phone's screen, 432 x 768, and saved at 1080 x 1920. */
const ShareCard = (() => {
  const W = 432, H = 768, HEAD = 92, LOW = 584, SCALE = 2.5, F = '"Ohad Square",system-ui,sans-serif', NIGHT = '#0a1424', CREAM = '#fff6ea', SAND = '#ffc79c', RED = '#c43a1c', SIDE = tr('right', 'left'), EDGE = EN ? 20 : W - 20;
  const PIN = new Path2D('M10 0a10 10 0 0 0-10 10c0 7 10 16 10 16s10-9 10-16A10 10 0 0 0 10 0zm0 6.2a3.8 3.8 0 1 1 0 7.6 3.8 3.8 0 0 1 0-7.6z');
  let icon = null;
  const ready = async () => {
    const im = icon || (icon = Object.assign(new Image(), {src: 'icons/icon-192.png'}));
    await Promise.all([...['400 32px Shmul', '400 16px ' + F, '500 16px ' + F, '700 16px ' + F].map(f => document.fonts.load(f, 'א1%').catch(() => {})), im.decode().catch(() => {})]);
  };
  // the fonts and the icon ahead of the tap: the phone opens its share sheet only soon after it
  const warm = () => { ready().catch(() => {}); };
  const text = (c, t, x, y, font, color, align = 'right') => { c.font = font; c.fillStyle = color; c.textAlign = align; c.direction = tr('rtl', 'ltr'); c.textBaseline = 'alphabetic'; c.fillText(t, x, y); return c.measureText(t).width; };
  // as large as fits in the width, down to a third less; then it is cut
  const fit = (c, t, x, y, weight, size, family, color, max, align = SIDE) => { let s = size; const w = () => { c.font = `${weight} ${s}px ${family}`; return c.measureText(t).width; };
    while(w() > max && s > size*.67) s -= .5; if(w() > max){ while(t.length > 2 && c.measureText(t + '…').width > max) t = t.slice(0, -1).trimEnd(); t += '…'; } return text(c, t, x, y, c.font, color, align); };
  const pin = (c, x, y, color, k = 1) => { c.save(); c.translate(x - 10*k, y - 26*k); c.scale(k, k); c.fillStyle = color; c.fill(PIN, 'evenodd'); c.restore(); };
  function start(cv){ cv.width = W*SCALE; cv.height = H*SCALE; const c = cv.getContext('2d'); c.scale(SCALE, SCALE); c.fillStyle = NIGHT; c.fillRect(0, 0, W, H); return c; }
  function head(c, title, sub){ c.fillStyle = NIGHT; c.fillRect(0, 0, W, HEAD); fit(c, title, EDGE, 49, 400, 32, 'Shmul,' + F, CREAM, W - 40); text(c, sub, EDGE, 75, '400 16px ' + F, SAND, SIDE); }
  function sign(c){
    if(icon && icon.naturalWidth){ c.save(); c.beginPath(); c.roundRect(EN ? 20 : W - 50, 720, 30, 30, 8); c.clip(); c.drawImage(icon, EN ? 20 : W - 50, 720, 30, 30); c.restore(); }
    text(c, tr('שמיים אדומים', 'Red Sky'), EN ? 59 : W - 59, 743, '400 21px Shmul,' + F, CREAM, SIDE); c.direction = 'ltr'; c.font = '400 15px ' + F; c.fillStyle = SAND; c.textAlign = tr('left', 'right'); c.fillText('sky.travel-il.com', EN ? W - 20 : 20, 740);
  }
  // the chance in large, whose it is beside it, and whose picture this is
  function foot(c, {v, name, me, word, fade}){
    if(fade){ const g = c.createLinearGradient(0, H - 60, 0, 574); for(const [at, a] of [[0, 1], [.22, .95], [.45, .84], [.66, .6], [.85, .24], [1, 0]]) g.addColorStop(at, `rgb(10 20 36/${a})`); c.fillStyle = g; c.fillRect(0, 574, W, H - 60 - 574); }
    c.fillStyle = NIGHT; c.fillRect(0, H - 61, W, 61);
    const top = v > 80, digits = v == null ? '–' : String(v), y = 686, tight = 68*.04;
    c.direction = 'ltr'; c.font = '500 30.6px ' + F; const pw = v == null ? 0 : c.measureText('%').width + 3; c.font = '500 68px ' + F; const ws = [...digits].map(d => c.measureText(d).width - tight), dw = ws.reduce((a, b) => a + b, 0), all = dw + pw + (top ? 20 : 0);
    const x0 = EN ? 20 : W - 20 - all; if(top){ c.fillStyle = RED; c.beginPath(); c.roundRect(x0, y - 58, all, 68, 16); c.fill(); }
    let x = x0 + (top ? 10 : 0); c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillStyle = top ? CREAM : v >= 55 ? '#ff8a4c' : v >= 30 ? '#ffb066' : '#b3bcd9';
    [...digits].forEach((d, i) => { c.fillText(d, x, y); x += ws[i]; }); if(v != null){ c.font = '500 30.6px ' + F; c.fillText('%', x + 3, y); }
    const d = EN ? 1 : -1, r = EN ? 20 + all + 16 : W - 20 - all - 16, room = W - 20 - all - 16 - 20; pin(c, r + d*7.5, 668, me ? RED : CREAM, .75);
    fit(c, name, r + d*22, 665, 500, 22, F, CREAM, room - 22); fit(c, word, r, 686, 400, 16, F, SAND, room);
    sign(c);
  }
  const picture = svg => { const im = new Image(); im.src = 'data:image/svg+xml,' + encodeURIComponent(svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="192" height="160" ')); return im.decode().then(() => im); };
  // the kind of evening in words with its small sky, and its two lines (evening.js), in the place of the large number
  async function evening(c, {name, me, kind, icon: sky, lines, fade}){
    const pics = await Promise.all([sky, ...lines.map(l => l[0])].map(picture)), m = (x, w = 0) => EN ? x : W - x - w;      // x from the side where a line begins
    if(fade){ const g = c.createLinearGradient(0, H - 60, 0, 544); for(const [at, a] of [[0, 1], [.3, .95], [.5, .84], [.7, .6], [.87, .24], [1, 0]]) g.addColorStop(at, `rgb(10 20 36/${a})`); c.fillStyle = g; c.fillRect(0, 544, W, H - 60 - 544); }
    c.fillStyle = NIGHT; c.fillRect(0, H - 61, W, 61);
    c.save(); c.beginPath(); c.roundRect(m(20, 78), 578, 78, 65, 15); c.clip(); c.drawImage(pics[0], m(20, 78), 578, 78, 65); c.restore();
    pin(c, m(119), 610, me ? RED : CREAM, .7); fit(c, name, m(132), 607, 500, 18, F, SAND, W - 152); fit(c, kind, m(111), 638, 400, 29, 'Shmul,' + F, CREAM, W - 131);
    lines.forEach(([, words, hour, v, faint], i) => { const y = 671 + i*25; c.globalAlpha = faint ? .6 : 1; c.drawImage(pics[i + 1], m(20, 22), y - 17, 22, 22); text(c, words, m(50), y, '500 16px ' + F, CREAM, SIDE);
      c.direction = 'ltr'; c.textAlign = tr('left', 'right'); c.font = '500 16px ' + F; c.fillText(v, m(W - 20), y); c.font = '700 16px ' + F; c.fillStyle = SAND; c.fillText(hour, m(W - 72), y); c.globalAlpha = 1; });
    sign(c);
  }
  const blob = cv => new Promise(ok => cv.toBlob(ok, 'image/png'));
  return {W, H, HEAD, LOW, F, NIGHT, CREAM, SAND, RED, ready, warm, text, fit, pin, start, head, foot, evening, blob};
})();
