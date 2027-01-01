// Receives the photos of the sky that people send from the app (photo.js), and keeps them in a private folder of this account's Drive.
// A Google Apps Script web app, run as its owner. How to put it up: photos-server/התקנה.md
//
// Every request is a POST of JSON as plain text (so browsers send it without asking first); every answer is JSON, {error} when refused:
//   {do: 'send', photo: <JPEG, base64>, info: {...}}  -> {id, key}; the key lets the sender delete the photo
//   {do: 'delete', id, key}                           -> {ok}
//
// Nothing about the sender is kept. With the drive.file permission the script can reach only files it made itself.
// It never gives a photo out: the owner takes them from the folder in Drive. What is known of a photo is written inside it, as a JPEG comment.

const FOLDER = 'שמיים אדומים - צילומים שנשלחו';
const MAX = 1.2e6;         // bytes in one photo
const A_DAY = 300;         // photos in one day, from everyone together
const AN_AREA = 40;        // of them, from one area of about 10 km, so that one sender in one place cannot use up the whole day
const ROOM = 3e9;          // bytes in all, so that nobody can fill the Drive

const hex = b => b.map(x => ((x + 256) % 256).toString(16).padStart(2, '0')).join('');
const digest = s => hex(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(s)));
const num = (x, lo, hi) => typeof x === 'number' && isFinite(x) && x >= lo && x <= hi;
const isId = x => typeof x === 'string' && /^[\w-]{10,80}$/.test(x);

// only the fields we know, each inside its bounds
function clean(x, now) {
  if (!x || !num(x.t, 1640995200, now + 900) || !num(x.lat, -90, 90) || !num(x.lon, -180, 180) || !num(x.event, x.t - 6000, x.t + 6000)) return null;
  const o = {t: Math.round(x.t), lat: +x.lat.toFixed(5), lon: +x.lon.toFixed(5), event: Math.round(x.event), sunset: x.sunset === true, camera: x.camera === true, app: x.app === 'ios' ? 'ios' : 'web', got: now};
  if (num(x.heading, 0, 360)) o.heading = Math.round(x.heading);
  const s = x.said;
  if (s && typeof s.run === 'string' && /^[\dT:Z-]{10,25}$/.test(s.run) && num(s.k, 0, 99)) o.said = {run: s.run, k: Math.round(s.k), v: num(s.v, 0, 100) ? Math.round(s.v) : null, s: num(s.s, 0, 100) ? Math.round(s.s) : null};
  return o;
}

function locked(f) {
  const l = LockService.getScriptLock();
  l.waitLock(20000);
  try { return f(PropertiesService.getScriptProperties()); } finally { l.releaseLock(); }
}

// the folder, made at the first photo, and again if it was deleted
function folder(props) {
  const id = props.getProperty('folder');
  if (id) {
    let f = null;
    try { f = Drive.Files.get(id, {fields: 'id,trashed'}); } catch (e) { if (!/not found/i.test(e.message)) throw e; }
    if (f && !f.trashed) return id;
  }
  const made = Drive.Files.create({name: FOLDER, mimeType: 'application/vnd.google-apps.folder'}, null, {fields: 'id'}).id;
  props.setProperty('folder', made);
  return made;
}

// counts the photo before it is written, so that many at once cannot pass the limits
function reserve(size, area) {
  return locked(props => {
    const today = new Date().toISOString().slice(0, 10), [day, n] = (props.getProperty('day') || '').split(' '), count = day === today ? +n : 0;
    const areas = day === today ? JSON.parse(props.getProperty('areas') || '{}') : {};          // kept for the day only
    if (count >= A_DAY || (areas[area] || 0) >= AN_AREA) return {error: 'many'};
    areas[area] = (areas[area] || 0) + 1;
    const at = folder(props), bytes = day === today ? +props.getProperty('bytes') || 0 : weigh(at);
    if (bytes + size > ROOM) return {error: 'full'};
    props.setProperties({day: today + ' ' + (count + 1), bytes: String(bytes + size), areas: JSON.stringify(areas)});
    return {at};
  });
}
const release = size => locked(props => props.setProperty('bytes', String(Math.max(0, (+props.getProperty('bytes') || 0) - size))));

// what is really in the folder, once a day: photos may have been deleted by hand in Drive
function weigh(at) {
  let bytes = 0, page;
  do {
    const a = Drive.Files.list({q: `'${at}' in parents and trashed = false`, pageSize: 1000, pageToken: page, fields: 'nextPageToken,files(size)'});
    for (const f of a.files || []) bytes += +f.size || 0;
    page = a.nextPageToken;
  } while (page);
  return bytes;
}

// the photo with a comment right after its first two bytes; only plain characters, so one byte each
function noted(b, info) {
  const text = Utilities.newBlob(JSON.stringify(info)).getBytes(), n = text.length + 2;
  return [-1, -40, -1, -2, (n >> 8) << 24 >> 24, (n & 255) << 24 >> 24].concat(text, b.slice(2));
}

function send(x) {
  const info = clean(x.info, Math.floor(Date.now() / 1000));
  if (!info || typeof x.photo !== 'string') return {error: 'info'};
  if (x.photo.length > MAX * 1.34) return {error: 'size'};
  let b;
  try { b = Utilities.base64Decode(x.photo); } catch (e) { return {error: 'jpeg'}; }
  const n = b.length, u = i => b[i] & 255;
  if (n > MAX) return {error: 'size'};
  if (n < 2000 || u(0) !== 0xFF || u(1) !== 0xD8 || u(n - 2) !== 0xFF || u(n - 1) !== 0xD9) return {error: 'jpeg'};
  const whole = noted(b, info), size = whole.length, r = reserve(size, info.lat.toFixed(1) + ',' + info.lon.toFixed(1));
  if (r.error) return r;
  const key = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '');
  const name = `${new Date(info.t * 1000).toISOString().slice(0, 16).replace('T', ' ').replace(':', '-')} UTC ${info.sunset ? 'שקיעה' : 'זריחה'} ${info.lat}, ${info.lon}.jpg`;
  try {
    const f = Drive.Files.create({name, parents: [r.at], mimeType: 'image/jpeg', appProperties: {key: digest(key)}}, Utilities.newBlob(whole, 'image/jpeg', name), {fields: 'id'});
    return {id: f.id, key};
  } catch (e) { release(size); throw e; }
}

function remove(x) {
  if (!isId(x.id)) return {error: 'none'};
  let f;
  try { f = Drive.Files.get(x.id, {fields: 'size,appProperties'}); } catch (e) { if (/not found/i.test(e.message)) return {error: 'none'}; throw e; }
  if (!f.appProperties || !f.appProperties.key || f.appProperties.key !== digest(x.key || '')) return {error: 'key'};
  Drive.Files.remove(x.id);          // for good, not to the bin
  release(+f.size || 0);
  return {ok: true};
}

const say = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);

function doPost(e) {
  try {
    let x;
    try { x = JSON.parse(e.postData.contents); } catch (_) { return say({error: 'form'}); }
    if (!x) return say({error: 'form'});
    if (x.do === 'send') return say(send(x));
    if (x.do === 'delete') return say(remove(x));
    return say({error: 'nothing here'});
  } catch (err) { console.error(err); return say({error: 'server'}); }
}

// opening the address in a browser shows that it is up
function doGet() { return say({ok: true, name: 'red-sky-photos'}); }
