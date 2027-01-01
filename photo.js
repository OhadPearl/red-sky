/* Sending us a photo of the sky: taken now or chosen from the gallery, with the exact place and time it was taken, so that the forecast
   can be checked against it. Shown only where there is a server to receive it (PHOTOS). Uses index.html's helpers. */
const PHOTOS_FIRST = 'https://script.google.com/macros/s/AKfycbxwfg4p6o_VweDy3i2GU783oPzmbG-kGxagmuT5M6B318T86kPlCCTpZCXTX6oD3_0v/exec';      // the script of the first account: app 1.1 sends to it, and photos that were sent to it can be deleted only there, so it has to stay up
const PHOTOS = 'https://script.google.com/macros/s/AKfycbyOnBV_sVqa6iEZtRwDf-szq52N667b0DPQQQhIQiTCefbFZelkRRL0GMGVyRYB2TVvcA/exec';      // the address of the script that keeps them in our Drive (photos-server/Code.gs); to try without it: node photos-server/dev.mjs and http://localhost:8791; empty: nothing about photos shows
const Photo = (() => {
  const MAX = 1600, NEAR = 75*60, SINCE = Date.UTC(2022, 0, 1)/1000;
  /* the time and the place written in a JPEG (EXIF): {local: "2026:12:31 16:50:00", offset: minutes or null, gps: seconds or null, lat, lon, heading} */
  function exif(buf){
    const d = new DataView(buf), out = {}; if(d.byteLength < 12 || d.getUint16(0) !== 0xFFD8) return out;
    for(let p = 2; p + 10 < d.byteLength && d.getUint8(p) === 0xFF;){
      const mark = d.getUint8(p + 1), len = d.getUint16(p + 2); if(mark === 0xDA) break;
      if(mark === 0xE1 && d.getUint32(p + 4) === 0x45786966){ try{ read(new DataView(buf, p + 10, len - 8), out); }catch(e){} break; }
      p += 2 + len;
    }
    return out;
  }
  function read(d, out){
    const le = d.getUint16(0) === 0x4949, u16 = o => d.getUint16(o, le), u32 = o => d.getUint32(o, le), SIZE = [0, 1, 1, 2, 4, 8, 1, 1, 2, 4, 8, 4, 8];
    const dir = o => { const m = {}; for(let i = 0, n = u16(o); i < n; i++){ const e = o + 2 + i*12, type = u16(e + 2), c = u32(e + 4), at = SIZE[type]*c > 4 ? u32(e + 8) : e + 8;
      m[u16(e)] = type === 2 ? Array.from({length: c}, (_, j) => String.fromCharCode(d.getUint8(at + j))).join('').replace(/\0.*$/, '') : type === 5 ? Array.from({length: c}, (_, j) => u32(at + j*8)/u32(at + j*8 + 4)) : type === 3 ? u16(at) : type === 4 ? u32(at) : d.getUint8(at); } return m; };
    const main = dir(u32(4)), x = main[0x8769] ? dir(main[0x8769]) : {}, g = main[0x8825] ? dir(main[0x8825]) : {};
    out.local = x[0x9003] || x[0x9004] || null; const z = /^([+-])(\d\d):(\d\d)/.exec(x[0x9011] || x[0x9012] || x[0x9010] || ''); out.offset = z ? (z[1] === '-' ? -1 : 1)*(+z[2]*60 + +z[3]) : null;
    const deg = (v, ref) => v && v.length === 3 ? (v[0] + v[1]/60 + v[2]/3600)*(/[SW]/.test(ref || '') ? -1 : 1) : null, lat = deg(g[2], g[1]), lon = deg(g[4], g[3]);
    if(lat != null && lon != null && isFinite(lat) && isFinite(lon) && (lat || lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180) Object.assign(out, {lat, lon});
    if(g[7] && g[7].length === 3 && /^\d{4}.\d\d.\d\d/.test(g[29] || '')) out.gps = Date.UTC(+g[29].slice(0, 4), g[29].slice(5, 7) - 1, +g[29].slice(8, 10), g[7][0], g[7][1], g[7][2])/1000;
    if(g[17] && isFinite(g[17][0])) out.heading = Math.round(g[17][0]);
  }
  const wall = s => { const m = /^(\d{4}).(\d\d).(\d\d) (\d\d):(\d\d):(\d\d)/.exec(s || ''); return m ? Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5], +m[6])/1000 : null; };
  // the clock of a zone against UTC at that moment, in seconds
  const ahead = (t, tz) => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit'}).formatToParts(t*1000).map(x => [x.type, x.value])); return Date.UTC(+p.year, p.month - 1, +p.day, +p.hour, +p.minute, +p.second)/1000 - Math.floor(t); };
  // the moment it was taken: the camera's clock with the zone it wrote; or the zone that brings it to the GPS clock; or that of the place
  function moment(x, tz){
    const w = wall(x.local); if(w == null) return x.gps || null;
    if(x.offset != null) return w - x.offset*60;
    if(x.gps){ const q = Math.round((w - x.gps)/900)*900; if(Math.abs(w - x.gps - q) < 420 && Math.abs(q) <= 14*3600) return w - q; }
    return w - ahead(w - ahead(w, tz), tz);
  }
  // the sunrise or sunset a photo belongs to: the nearest one, {t, sunset, off: seconds after it}
  function eventOf(t, lat, lon){
    let best = null; for(const d of [-1, 0, 1]){ const tm = SunCalc.getTimes(new Date((t + d*86400)*1000), lat, lon); for(const m of ['sunrise', 'sunset']){ const e = tm[m].getTime()/1000; if(isFinite(e) && (!best || Math.abs(t - e) < Math.abs(best.off))) best = {t: e, sunset: m === 'sunset', off: t - e}; } }
    return best;
  }
  // smaller, and without anything the camera wrote in it: what we need goes beside it, and nothing else goes at all
  async function shrink(blob){
    const url = URL.createObjectURL(blob); try{ const im = new Image(); im.src = url; await im.decode(); const k = Math.min(1, MAX/Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth*k); c.height = Math.round(im.naturalHeight*k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      for(const q of [.85, .7, .5]){ const b = await new Promise(ok => c.toBlob(ok, 'image/jpeg', q)); if(b && b.size < 9e5) return b; } throw new Error('size'); }finally{ URL.revokeObjectURL(url); }
  }
  const app = (m, d) => Capacitor.nativePromise('Photos', m, d || {}), inApp = () => NATIVE && window.Capacitor;
  // where the phone is right now, to a few metres; only for a photo taken this moment. In the app the phone itself counts the time (wait), from when
  // the permission was given, and passes over a place it remembers from before
  const whereNow = () => new Promise((ok, no) => {
    if(inApp()){ let done = false, best = null; const end = () => { if(done) return; done = true; Capacitor.nativePromise('Location', 'stop').catch(() => {}); best ? ok(best) : no(new Error('place')); };
      setTimeout(end, 120000); Capacitor.nativeCallback('Location', 'watch', {ask: true, wait: 15}, (p, err) => { if(err || !p){ if(!best) end(); return; } best = {lat: p.lat, lon: p.lon, heading: p.heading == null ? undefined : Math.round(p.heading)}; setTimeout(end, 1500); }); return; }
    if(!navigator.geolocation) return no(new Error('place')); navigator.geolocation.getCurrentPosition(p => ok({lat: p.coords.latitude, lon: p.coords.longitude}), () => no(new Error('place')), {enableHighAccuracy: true, timeout: 15000, maximumAge: 60000});
  });
  // -> {blob, t, lat, lon, heading, camera}; null when nothing was chosen
  async function pick(camera){
    if(inApp()){ const r = await app(camera ? 'take' : 'choose'); if(!r || !r.jpeg) return null; const blob = await (await fetch('data:image/jpeg;base64,' + r.jpeg)).blob();
      if(camera) return {blob, camera, t: Date.now()/1000, ...await whereNow().catch(() => ({}))}; return {blob, camera, ...await where(r)}; }
    const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/jpeg'; if(camera) i.capture = 'environment'; i.hidden = true; document.body.append(i);
    const f = await new Promise(ok => { i.onchange = () => ok(i.files[0]); i.oncancel = () => ok(null); i.click(); }); i.remove(); if(!f) return null;
    const x = exif(await f.slice(0, 262144).arrayBuffer());
    // a computer has no camera of its own for this and offers its files instead: those are judged as chosen ones
    if(camera && matchMedia('(pointer:coarse)').matches && Date.now() - f.lastModified < 3e5) return {blob: f, camera, t: Date.now()/1000, heading: x.heading, ...(x.lat != null ? {lat: x.lat, lon: x.lon} : await whereNow().catch(() => ({})))};
    return {blob: f, camera: false, ...await where(x)};
  }
  // plain text, so that the browser sends it to Google's script without asking first
  async function call(o, to = PHOTOS){ const c = new AbortController(), stop = setTimeout(() => c.abort(), 60000); try{ const r = await fetch(to, {method: 'POST', headers: {'Content-Type': 'text/plain;charset=utf-8'}, body: JSON.stringify(o), signal: c.signal}); if(!r.ok) throw new Error('server'); return await r.json(); }finally{ clearTimeout(stop); } }
  const base64 = b => new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result.slice(f.result.indexOf(',') + 1)); f.onerror = () => no(new Error('server')); f.readAsDataURL(b); });
  // the clock of a place abroad has to be fetched first (clocks in index.html)
  const abroad = async (lat, lon) => { if(lat == null || inIsrael(lat, lon)) return; clocks(true); await tzWait; };
  const where = async x => (await abroad(x.lat, x.lon), {lat: x.lat, lon: x.lon, heading: x.heading, t: moment(x, x.lat == null ? Intl.DateTimeFormat().resolvedOptions().timeZone : tzAt(x.lat, x.lon) || Intl.DateTimeFormat().resolvedOptions().timeZone)});

  /* ---------- the window ---------- */
  const box = () => $('shot'), sent = () => store.get('shots', []), tzOf = s => tzAt(s.lat, s.lon) || Intl.DateTimeFormat().resolvedOptions().timeZone; let shot = null, url = null, busy = false, turn = 0;      // busy: 'pick', 'send' or 'forget'; turn: a choice that was given up has an older one
  const LINK = () => `<a href="${SITE}privacy.html" target="_blank" rel="noopener">${tr('פרטיות', 'Privacy')}</a>`;
  const CAM = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="ig" fill-rule="evenodd" d="M9 4.500h6l1.500 2.300h3a2.200 2.200 0 0 1 2.200 2.200v8.800a2.200 2.200 0 0 1-2.200 2.200h-15a2.200 2.200 0 0 1-2.200-2.200V9a2.200 2.200 0 0 1 2.200-2.200h3zM12 9a4.200 4.200 0 1 0 0 8.400A4.200 4.200 0 0 0 12 9z"/><circle class="ig" cx="12" cy="13.200" r="2.300"/></svg>', PIC = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="ig" fill-rule="evenodd" d="M4.500 4.500h15a2.200 2.200 0 0 1 2.200 2.200v10.600a2.200 2.200 0 0 1-2.200 2.200h-15a2.200 2.200 0 0 1-2.200-2.200V6.700a2.200 2.200 0 0 1 2.200-2.200zM5 16.800h14l-4.600-6.300-3.300 4.200-2.200-2.500zM7.800 7.400a1.600 1.600 0 1 0 0 3.200 1.600 1.600 0 0 0 0-3.200z"/></svg>';
  const pickers = `<div class="picks"><button data-shot="camera">${CAM}<span>${tr('לצלם עכשיו', 'Take a photo')}</span></button><button data-shot="library">${PIC}<span>${tr('לבחור מהגלריה', 'Choose a photo')}</span></button></div>`;
  function show(html){ box().innerHTML = `<button class="bare close" data-close aria-label="${tr('סגירה', 'Close')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="is" stroke-width="2.200" d="M6 6l12 12M18 6 6 18"/></svg></button>` + html; }
  // while something is on its way: the title says so, and the buttons stand still and faint
  const work = words => { box().classList.add('working'); box().querySelector('h2').textContent = words; };
  function first(problem){
    const n = sent().length; if(url){ URL.revokeObjectURL(url); url = null; } shot = null;
    show(`<h2>${tr('איך היו השמיים?', 'How was the sky?')}</h2>${problem ? `<p class="why" role="alert">${problem}</p>` : `<p>${tr('שלחו לנו צילום של הזריחה או השקיעה שראיתם. נשווה אותו למה שחזינו, וכך התחזית תשתפר. גם שמיים אפורים עוזרים לנו.', "Send us a photo of the sunrise or sunset you saw. We will compare it with what we forecast, and so the forecast will get better. Grey skies help us too.")}</p>`}${pickers}${n ? `<p class="tiny">${n === 1 ? tr('שלחת צילום אחד.', 'You sent one photo.') : tr(`שלחת ${n} צילומים.`, `You sent ${n} photos.`)} <button data-shot="forget">${tr('למחוק מה ששלחתי', 'Delete what I sent')}</button><br>${tr('הצילום והמיקום המדויק יימחקו. אם כבר דירגנו את השמיים שבו, הדירוג יישאר אצלנו בלי הצילום.', 'The photo and its exact location will be deleted. If we have already rated its sky, we keep the rating without the photo.')}</p>` : ''}`);
  }
  async function got(camera){
    if(busy) return; busy = 'pick'; const my = ++turn; let s = null; work(tr('פותח את הצילום…', 'Opening the photo…'));
    try{ s = await pick(camera); if(s){ s.blob = await shrink(s.blob); } }catch(e){ if(my !== turn) return; return first(/no camera/.test(e && e.message) ? tr('לא מצאנו מצלמה במכשיר הזה. אפשר לבחור צילום מהגלריה.', "We found no camera on this device. You can choose a photo instead.") : /denied/.test(e && e.message) ? tr('אין גישה למצלמה. אפשר לאשר אותה בהגדרות הטלפון.', "No access to the camera. You can allow it in your phone's settings.") : tr('לא הצלחנו לפתוח את הצילום. אפשר לנסות צילום אחר.', "We couldn't open this photo. You can try another one.")); }finally{ if(my === turn){ busy = false; box().classList.remove('working'); } }
    if(my !== turn) return; if(!s) return first();
    if(s.lat == null) return first(camera ? tr('בלי מיקום לא נוכל להשוות את הצילום לתחזית. אפשר לאשר גישה למיקום ולצלם שוב.', "Without a location we can't compare the photo with the forecast. You can allow location and take it again.")
      : tr('בצילום הזה לא רשום איפה הוא צולם, ולכן לא נוכל להשוות אותו לתחזית. ', "This photo doesn't say where it was taken, so we can't compare it with the forecast. ") + (/iPhone|iPad/.test(navigator.userAgent) ? tr('בחלון הבחירה של התמונות אפשר ללחוץ על "אפשרויות" ולהדליק "מיקום".', 'In the photo picker you can tap Options and turn on Location.') : tr('צילום שנשלח בוואטסאפ או צילום מסך מאבד את המיקום.', 'A photo that came through a chat app, or a screenshot, loses it.')));
    const now = Date.now()/1000; if(s.t == null || s.t < SINCE || s.t > now + 600) return first(tr('בצילום הזה לא רשום מתי הוא צולם, ולכן לא נוכל להשוות אותו לתחזית.', "This photo doesn't say when it was taken, so we can't compare it with the forecast."));
    if(camera) await abroad(s.lat, s.lon); if(my !== turn) return; const e = eventOf(s.t, s.lat, s.lon), tz = tzOf(s); if(!e || Math.abs(e.off) > NEAR) return first(tr(`הצילום הוא מהשעה ${hm(s.t, tz)}, ואנחנו צריכים צילומים שקרובים לזריחה או לשקיעה.`, `This photo is from ${hm(s.t, tz)}, and we need photos taken near sunrise or sunset.`));
    s.e = e; let town = ''; try{ town = await townAt(s.lat, s.lon) || ''; }catch(x){} if(my !== turn) return; shot = s; s.town = town; const said = saidFor(s); s.said = said;
    url = URL.createObjectURL(s.blob); const when = f(tz, {weekday: 'long', day: 'numeric', month: 'long', ...(now - s.t > 3e7 ? {year: 'numeric'} : {})}).format(s.t*1000);
    show(`<h2>${tr('הצילום שלך', 'Your photo')}</h2><img src="${url}" alt=""><p class="facts"><b>${e.sunset ? tr('שקיעה', 'Sunset') : tr('זריחה', 'Sunrise')}${town ? ', ' + esc(town) : ''}</b><br>${when}, ${hm(s.t, tz)}</p><p class="tiny">${tr('יישלחו אלינו הצילום, השעה והמיקום המדויק. נשתמש בהם רק כדי לשפר את התחזית, ולא נפרסם אותם. עדיף בלי אנשים בתמונה.', 'The photo, its time and its exact location will be sent to us. We will use them only to improve the forecast, and will not publish them. Better without people in it.')} ${LINK()}</p><div class="row"><button class="ok" data-shot="send">${tr('לשלוח', 'Send')}</button><button class="plain" data-shot="again">${tr('צילום אחר', 'Another photo')}</button></div>`);
  }
  // what the forecast on the screen says of this very event, when it still covers it
  function saidFor(s){
    try{ if(!meta || s.t < meta.from - 3600 || s.t > meta.to + 3600) return null; const p = {id: 'shot', name: '', lat: s.lat, lon: s.lon}; if(!inRegion(p)) return null;
      const d = Math.round((s.e.t + s.lon*240 - 43200 - meta.day0)/86400), k = d*2 + (s.e.sunset ? 1 : 0); if(k < 0 || k >= meta.events) return null; return {run: meta.run, k, v: valueAt(p, k), s: sunAt(p, k)}; }catch(e){ return null; }
  }
  async function send(){
    const s = shot; if(!s || busy) return; busy = 'send'; const b = box().querySelector('[data-shot="send"]'); b.disabled = true; b.textContent = tr('שולח…', 'Sending…');
    const info = {t: Math.round(s.t), lat: +s.lat.toFixed(5), lon: +s.lon.toFixed(5), event: Math.round(s.e.t), sunset: s.e.sunset, camera: !!s.camera, heading: s.heading == null ? undefined : s.heading, said: s.said || undefined, app: NATIVE ? 'ios' : 'web'};
    try{ const a = await call({do: 'send', info, photo: await base64(s.blob)}); if(!a.id) throw new Error(a.error === 'many' ? 'many' : 'server'); store.set('shots', [...sent(), {id: a.id, key: a.key, t: info.t, at: PHOTOS}]); }
    catch(e){ busy = false; b.disabled = false; b.textContent = tr('לנסות שוב', 'Try again'); let w = box().querySelector('.why'); if(!w){ w = document.createElement('p'); w.className = 'why'; w.setAttribute('role', 'alert'); b.parentElement.before(w); }
      w.textContent = e.message === 'many' ? tr('קיבלנו היום הרבה צילומים. אפשר לנסות שוב מחר.', 'We received many photos today. You can try again tomorrow.') : tr('הצילום לא נשלח. כדאי לבדוק את החיבור ולנסות שוב.', "The photo wasn't sent. Check your connection and try again."); if(!box().open) note(w.textContent, 5000); return; }
    busy = false; shot = null; haptic(.4); if(!box().open) note(tr('תודה, הצילום הגיע', 'Thank you, we got your photo')); const v = s.said && s.said.v;
    show(`<h2>${tr('תודה, הצילום הגיע', 'Thank you, we got your photo')}</h2><img src="${url}" alt=""><p>${v == null ? tr('נשווה אותו לתחזית של אותו יום.', 'We will compare it with the forecast of that day.') : tr(`חזינו ${v}% סיכוי לעננים אדומים. עכשיו נוכל לבדוק אם צדקנו.`, `We forecast a ${v}% chance of red clouds. Now we can check if we were right.`)}</p><div class="row"><button class="ok" data-close>${tr('סיום', 'Done')}</button><button class="plain" data-shot="again">${tr('לשלוח עוד', 'Send another')}</button></div>`); mark();
  }
  async function forget(){
    if(busy) return; busy = 'forget'; work(tr('מוחק…', 'Deleting…')); const left = [], gone = []; for(const x of sent()) try{ const a = await call({do: 'delete', id: x.id, key: x.key}, x.at || PHOTOS_FIRST); (a.ok || a.error === 'none' ? gone : left).push(x.id); }catch(e){ left.push(x.id); }
    busy = false; box().classList.remove('working'); store.set('shots', sent().filter(x => !gone.includes(x.id))); first(left.length ? tr('לא הצלחנו למחוק את הכול. כדאי לנסות שוב כשיש חיבור.', "We couldn't delete everything. Try again when you are connected.") : tr('הצילומים ששלחת נמחקו.', 'The photos you sent were deleted.'));
  }
  // closed while a photo is on its way (or was not sent), it opens again as it was
  const shut = () => { if(busy === 'send' || busy === 'forget') return; turn++; busy = false; box().classList.remove('working'); if(url){ URL.revokeObjectURL(url); url = null; } shot = null; };
  const open = () => { if(busy === 'pick') shut(); if(!busy && !shot) first(); box().showModal(); };
  // around a sunrise or a sunset where I am, the camera turns red: from ten minutes before it to two hours after
  function mark(){
    const b = $('shotBtn'); if(!b || !PHOTOS) return; const p = me && me.lat != null ? me : null, now = Date.now()/1000, e = p && eventOf(now, p.lat, p.lon), ask = !!e && e.off > -600 && e.off < 7200 && !sent().some(x => Math.abs(x.t - e.t) < 7200);
    b.classList.toggle('asks', ask);
  }
  function start(){
    const off = !PHOTOS || inApp() && Capacitor.getPlatform() === 'android';      // the Android app cannot choose a photo with its place yet
    for(const x of document.querySelectorAll('[data-photo]')) x.hidden = off; if(off) return;
    $('shotBtn').onclick = $('menuShot').onclick = open; mark(); setInterval(mark, 60000); document.addEventListener('visibilitychange', () => { if(!document.hidden) mark(); });
    box().addEventListener('click', e => { const b = e.target.closest('[data-shot]'); if(!b) return; const a = b.dataset.shot; haptic(.2); if(busy) return; a === 'camera' ? got(true) : a === 'library' ? got(false) : a === 'send' ? send() : a === 'forget' ? forget() : first(); });
    box().addEventListener('close', () => { if(!box().open) shut(); });      // the event may come a moment later, when it is open again
  }
  return {start, open, exif, moment, eventOf, get busy(){ return !!busy || !!shot; }};
})();
