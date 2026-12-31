"""Globe demo, sharper clouds that move with the wind. For every forecast step writes:
  ../demo/clouds/<step>.jpg   cloud cover at 0.2° (1800x901): R low, G medium, B high (0-255), rows from 90°N, columns from 180°W
  ../demo/clouds/<step>w.png  700 hPa wind at 0.5° (720x361): R = east wind, G = north wind, 128 = calm, 2 m/s per unit
The globe draws each layer as its own shell at its own height.
Writes into $REDSKY_OUT/clouds (default ../globe/clouds).
Run: server/.venv/bin/python server/demo_clouds2.py"""
import concurrent.futures as cf
import datetime as dt
import json
import os
import pathlib

import eccodes
import numpy as np
from PIL import Image

from redsky import ecmwf, icon

OUT = pathlib.Path(os.environ.get('REDSKY_OUT', pathlib.Path(__file__).resolve().parent.parent / 'globe')) / 'clouds'
BASE25 = 'https://storage.googleapis.com/ecmwf-open-data'
CACHE = ecmwf.CACHE


def wind700(run, step):
    """u and v at 700 hPa from the 0.25° file (rows from 90°N, columns from 180°W after rolling)."""
    f = CACHE / f'{run:%Y%m%d%H}_{step:03d}_w700.npz'
    if f.exists():
        z = np.load(f)
        return z['u'], z['v']
    url = f'{BASE25}/{run:%Y%m%d}/{run:%H}z/ifs/0p25/oper/{run:%Y%m%d%H}0000-{step}h-oper-fc'
    index = [json.loads(l) for l in ecmwf._get(url + '.index').decode().splitlines()]
    out = {}
    for rec in index:
        if rec['param'] in ('u', 'v') and rec.get('levelist') == '700':
            raw = ecmwf._get(url + '.grib2', (rec['_offset'], rec['_offset'] + rec['_length'] - 1))
            h = eccodes.codes_new_from_message(raw)
            ni, nj, lon0 = eccodes.codes_get(h, 'Ni'), eccodes.codes_get(h, 'Nj'), eccodes.codes_get(h, 'longitudeOfFirstGridPointInDegrees')
            a = eccodes.codes_get_values(h).reshape(nj, ni).astype(np.float32)
            eccodes.codes_release(h)
            shift = int(round(((lon0 + 180) % 360) / 0.25))      # make column 0 = 180°W
            out[rec['param']] = np.roll(a, shift, axis=1)
    np.savez_compressed(f, **out)
    return out['u'], out['v']


def one(run, s):
    f = ecmwf._fetch_step(run, s)
    chans, i = [], ecmwf.STEPS.index(s)
    for L in ('low', 'mid', 'high'):                                               # 0.1°, rows 90N.., cols from 180°
        a = f[L][:1800, :3600]
        if any(ICON):                                                              # the mean of the two models, like the chances
            a = (a + icon.clouds(*ICON, L, i, a, 90 - 0.1 * np.arange(1800), -180 + 0.1 * np.arange(3600))) / 2
        c = a.reshape(900, 2, 1800, 2).mean(axis=(1, 3))          # 0.2°
        chans.append(np.clip(np.round(np.vstack([c, c[-1:]]) * 255), 0, 255).astype(np.uint8))
    # one JPEG per step, R = low, G = medium, B = high cloud cover; 4:4:4 so the layers don't bleed into each other
    Image.fromarray(np.stack(chans, -1), 'RGB').save(OUT / f'{s:03d}.jpg', quality=80, subsampling=0, optimize=True)
    u, v = wind700(run, s)                                                           # 721 x 1440
    u = u[:720, :1440].reshape(360, 2, 720, 2).mean(axis=(1, 3)); v = v[:720, :1440].reshape(360, 2, 720, 2).mean(axis=(1, 3))
    u = np.vstack([u, u[-1:]]); v = np.vstack([v, v[-1:]])
    enc = lambda a: np.clip(np.round(128 + a / 2), 0, 255).astype(np.uint8)
    Image.fromarray(np.stack([enc(u), enc(v), np.zeros_like(enc(u))], -1), 'RGB').save(OUT / f'{s:03d}w.png', optimize=True)


run = ecmwf.run_from_env() or ecmwf.latest_run()   # build_data.py fixes one run for all scripts
ICON = [icon.fetch(run, g) for g in ('world', 'europe')]
OUT.mkdir(parents=True, exist_ok=True)
for old in OUT.glob('*.png'):
    old.unlink()
with cf.ThreadPoolExecutor(4) as ex:
    list(ex.map(lambda s: one(run, s), ecmwf.STEPS))
(OUT / 'index.json').write_text(json.dumps({
    'run': f'{run:%Y-%m-%dT%H:%MZ}', 'cloudRes': 0.2, 'windRes': 0.5, 'windScale': 2,
    'steps': [{'t': (run + dt.timedelta(hours=s)).timestamp(), 'cloud': f'{s:03d}.jpg', 'wind': f'{s:03d}w.png'} for s in ecmwf.STEPS]}))
size = sum(p.stat().st_size for p in OUT.iterdir())
print(f'{len(ecmwf.STEPS)} steps, {size/1e6:.1f} MB total')
