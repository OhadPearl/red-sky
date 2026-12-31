// Code.gs itself on this computer, for trying it, with stand-ins for the Google services it uses. Photos go to photos-server/local/try/ (not in git).
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), DIR = path.join(HERE, 'local', 'try'); fs.mkdirSync(DIR, {recursive: true});
const at = (id, x) => path.join(DIR, id + x), meta = id => { if(!fs.existsSync(at(id, '.json'))) throw new Error('API call to drive.files.get failed with error: File not found: ' + id); return JSON.parse(fs.readFileSync(at(id, '.json'), 'utf8')); };
const signed = b => Array.from(new Int8Array(b)), blob = b => ({getBytes: () => b});          // Apps Script gives bytes as -128..127
const PROPS = at('props', '.txt'), all = () => fs.existsSync(PROPS) ? JSON.parse(fs.readFileSync(PROPS, 'utf8')) : {}, props = {getProperty: k => all()[k] ?? null, setProperty: (k, v) => props.setProperties({[k]: v}), setProperties: o => fs.writeFileSync(PROPS, JSON.stringify({...all(), ...o}))};
const google = {
  console,
  Utilities: {DigestAlgorithm: {SHA_256: 'sha256'}, computeDigest: (a, s) => signed(crypto.createHash(a).update(s).digest()), getUuid: () => crypto.randomUUID(), newBlob: b => blob(typeof b === 'string' ? signed(Buffer.from(b)) : b),
    base64Decode: s => { if(!/^[A-Za-z0-9+/]*=*$/.test(s)) throw new Error('Could not decode string.'); return signed(Buffer.from(s, 'base64')); }},
  LockService: {getScriptLock: () => ({waitLock(){}, releaseLock(){}})}, PropertiesService: {getScriptProperties: () => props},
  Drive: {Files: {
    create(m, b){ const id = '1' + crypto.randomBytes(16).toString('base64url'); for(const [k, v] of Object.entries(m.appProperties || {})) if(Buffer.byteLength(k + v) > 124) throw new Error('appProperties'); if(b) fs.writeFileSync(at(id, '.jpg'), Buffer.from(b.getBytes())); fs.writeFileSync(at(id, '.json'), JSON.stringify({...m, id, trashed: false, size: b ? String(b.getBytes().length) : undefined})); return {id}; },
    get: meta, remove(id){ meta(id); fs.rmSync(at(id, '.jpg'), {force: true}); fs.rmSync(at(id, '.json')); },
    list: ({q}) => ({files: fs.readdirSync(DIR).filter(f => f.endsWith('.json')).map(f => meta(f.slice(0, -5))).filter(f => f.parents && q.includes(`'${f.parents[0]}'`))}),
  }},
  ContentService: {MimeType: {JSON: 'application/json'}, createTextOutput: s => ({s, setMimeType(){ return this; }})},
};
vm.createContext(google); vm.runInContext(fs.readFileSync(path.join(HERE, 'Code.gs'), 'utf8'), google);
// as Google does it: the answer waits at another address, which any site may read; a request the browser asks about first (OPTIONS) is refused
const answers = new Map();
http.createServer(async (q, s) => {
  const c = []; for await (const x of q) c.push(x); const u = new URL(q.url, 'http://localhost:8791'), a = u.searchParams.get('a'), open = {'Access-Control-Allow-Origin': '*'};
  if(a){ s.writeHead(200, {...open, 'Content-Type': 'application/json'}); s.end(answers.get(a)); answers.delete(a); return; }
  if(q.method !== 'POST' && q.method !== 'GET'){ s.writeHead(405); s.end(); return; }
  const id = crypto.randomUUID(); answers.set(id, (q.method === 'POST' ? google.doPost({postData: {contents: Buffer.concat(c).toString()}}) : google.doGet()).s);
  s.writeHead(302, {...open, Location: `http://localhost:8791/echo?a=${id}`}); s.end();
}).listen(8791, '127.0.0.1', () => console.log('photos on 8791'));
