"""Globe demo data: red-sky scores for the whole world at 0.25°, for every local sunrise and sunset in the run.
Writes ../demo/globe.bin (uint8 [event, lat, lon], rows from 90°S up; 255 = no data) and ../demo/globe.json.
Event k is local solar day (day0 + k//2), sunrise when k is even, sunset when odd.
Run: server/.venv/bin/python server/demo_globe.py"""
import datetime as dt
import json
import pathlib
import time

import numpy as np

from redsky import ecmwf, events

RES = 0.25
OUT = pathlib.Path(__file__).resolve().parent.parent / 'demo'

t0 = time.time()
run = ecmwf.latest_run()
g = ecmwf.grid_info(run)
src_res, lat_top, lon_left = g['iDirectionIncrementInDegrees'], g['latitudeOfFirstGridPointInDegrees'], g['longitudeOfFirstGridPointInDegrees']
lats = np.arange(-90, 90 + 1e-9, RES)
lons = np.arange(-180, 180, RES)
rows = np.round((lat_top - lats) / src_res).astype(int)                 # nearest 0.1° row
cols = np.round(((lons - lon_left) % 360) / src_res).astype(int) % g['Ni']

stack = {L: np.empty((len(ecmwf.STEPS), len(lats), len(lons)), np.float32) for L in ('low', 'mid', 'high')}
for i, s in enumerate(ecmwf.STEPS):
    f = ecmwf._fetch_step(run, s)
    for L in stack:
        # average the 3x3 block of 0.1° cells around each 0.25° point, like the cloud images the globe draws
        # (picking the single nearest cell made the chance disagree with the clouds on screen)
        src = f[L]
        acc = np.zeros((len(rows), len(cols)), np.float32)
        for dr in (-1, 0, 1):
            for dc in (-1, 0, 1):
                acc += src[np.ix_(np.clip(rows + dr, 0, src.shape[0] - 1), (cols + dc) % g['Ni'])]
        stack[L][i] = acc / 9
times = np.array([(run + dt.timedelta(hours=s)).timestamp() for s in ecmwf.STEPS])
# wrap one column so the light path can cross the date line: append lon 180 = lon -180
stack = {L: np.concatenate([a, a[:, :, :1]], axis=2) for L, a in stack.items()}
t1 = time.time()
print(f'run {run:%Y-%m-%d %H}Z loaded and resampled to {RES}° in {t1-t0:.0f}s')

LA, LO = np.meshgrid(lats, lons, indexing='ij')
la, lo = LA.ravel(), LO.ravel()
day0 = run.replace(hour=0) - dt.timedelta(days=1)
n_days = 8
out = np.full((n_days * 2, len(lats), len(lons)), 255, np.uint8)
for d in range(n_days):
    day = (day0 + dt.timedelta(days=d)).timestamp()
    for m, mode in enumerate(('sunrise', 'sunset')):
        s = np.full(la.shape, np.nan)
        # score in latitude bands to keep memory small
        for b in range(0, la.size, 200_000):
            sl = slice(b, b + 200_000)
            # path longitudes may pass ±180: map them into the wrapped grid [-180, 180]
            sb, tb, _ = events.score_event(stack, times, -90.0, -180.0, RES, la[sl], lo[sl], day, mode)
            sb[(tb < times[0]) | (tb > times[-1])] = np.nan
            s[sl] = sb
        k = d * 2 + m
        ok = np.isfinite(s)
        out[k].ravel()[ok] = np.round(s[ok] * 100).astype(np.uint8)
        print(f'{day0 + dt.timedelta(days=d):%Y-%m-%d} {mode}: {ok.mean()*100:.0f}% of cells have data, ≥50% on {np.mean(s[ok] >= 0.5)*100 if ok.any() else 0:.1f}%')
t2 = time.time()
print(f'scored {la.size * n_days * 2 / 1e6:.1f}M cell-events in {t2-t1:.0f}s')

OUT.mkdir(exist_ok=True)
(OUT / 'globe.bin').write_bytes(out.tobytes())
(OUT / 'globe.json').write_text(json.dumps({
    'run': f'{run:%Y-%m-%dT%H:%MZ}', 'res': RES, 'nLat': len(lats), 'nLon': len(lons), 'lat0': -90, 'lon0': -180,
    'day0': day0.timestamp(), 'events': n_days * 2, 'from': times[0], 'to': times[-1]}))
print('wrote', OUT / 'globe.bin', f'{out.nbytes/1e6:.1f} MB')
