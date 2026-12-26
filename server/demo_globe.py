"""Globe demo data: red-sky scores for the whole world at 0.25°, for every local sunrise and sunset in the run.
Writes globe.bin (uint8 [event, lat, lon], rows from 90°S up; 255 = no data), region.bin (the same at the model's
own 0.1° over Israel and around it) and globe.json into $REDSKY_OUT (default ../globe).
sky.bin holds the cloud cover at those moments for the pictures of the places: uint8 percent [lat, lon, event, layer] at
0.5°, so that one place is one short read; region-sky.bin the same as [event, lat, lon, layer] on the region's grid.
Event k is local solar day (day0 + k//2), sunrise when k is even, sunset when odd.
Run: server/.venv/bin/python server/demo_globe.py"""
import datetime as dt
import json
import os
import pathlib
import time

import numpy as np

from redsky import ecmwf, events

RES = 0.25
OUT = pathlib.Path(os.environ.get('REDSKY_OUT', pathlib.Path(__file__).resolve().parent.parent / 'globe'))
# fine region: the model's own 0.1° grid, scored here and used by the point panel and the map inside it
REGION = (29.0, 33.6, 34.0, 36.6)            # south, north, west, east
MARGIN = 7.0                                  # the light path runs 600 km toward the sun: keep that much around it

t0 = time.time()
run = ecmwf.run_from_env() or ecmwf.latest_run()   # build_data.py fixes one run for all scripts
g = ecmwf.grid_info(run)
src_res, lat_top, lon_left = g['iDirectionIncrementInDegrees'], g['latitudeOfFirstGridPointInDegrees'], g['longitudeOfFirstGridPointInDegrees']
lats = np.arange(-90, 90 + 1e-9, RES)
lons = np.arange(-180, 180, RES)
rows = np.round((lat_top - lats) / src_res).astype(int)                 # nearest 0.1° row
cols = np.round(((lons - lon_left) % 360) / src_res).astype(int) % g['Ni']

stack = {L: np.empty((len(ecmwf.STEPS), len(lats), len(lons)), np.float32) for L in ('low', 'mid', 'high')}
# native 0.1° crop around the region, rows from the south up (as score_event expects)
r0 = int(round((lat_top - (REGION[1] + MARGIN)) / src_res)); r1 = int(round((lat_top - (REGION[0] - MARGIN)) / src_res))
c0 = int(round(((REGION[2] - MARGIN) - lon_left) % 360 / src_res)); c1 = c0 + int(round((REGION[3] - REGION[2] + 2*MARGIN) / src_res))
fine_lat0, fine_lon0 = lat_top - r1*src_res, lon_left + c0*src_res
if fine_lon0 >= 180: fine_lon0 -= 360
fine = {L: np.empty((len(ecmwf.STEPS), r1 - r0 + 1, c1 - c0 + 1), np.float32) for L in ('low', 'mid', 'high')}
for i, s in enumerate(ecmwf.STEPS):
    f = ecmwf._fetch_step(run, s)
    for L in stack:
        # average the 3x3 block of 0.1° cells around each 0.25° point, like the cloud images the globe draws
        # (picking the single nearest cell made the chance disagree with the clouds on screen)
        src = f[L]
        # same 3x3 average as the world grid: single 0.1° cells are noisy (neighbours can differ by 70 points)
        crop = src[r0 - 1:r1 + 2, c0 - 1:c1 + 2]
        fine[L][i] = sum(crop[1 + dr:crop.shape[0] - 1 + dr, 1 + dc:crop.shape[1] - 1 + dc] for dr in (-1, 0, 1) for dc in (-1, 0, 1))[::-1] / 9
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
LAYERS = ('low', 'mid', 'high')


def cover(src, a0, o0, res, la, lo, t):
    """Cloud cover in percent [cell, layer] at each cell's own moment t; 255 outside the forecast."""
    c = np.full((la.size, 3), 255, np.uint8)
    ok = np.isfinite(t) & (t >= times[0]) & (t <= times[-1])
    for j, L in enumerate(LAYERS):
        c[ok, j] = np.clip(np.round(events._at_time(src[L], times, t[ok], a0, o0, res, la[ok], lo[ok]) * 100), 0, 100)
    return c


half = np.zeros(LA.shape, bool)
half[::2, ::2] = True                                                  # the 0.5° cells of sky.bin
half = half.ravel()
skies = np.full((int(half.sum()), n_days * 2, 3), 255, np.uint8)
out = np.full((n_days * 2, len(lats), len(lons)), 255, np.uint8)
for d in range(n_days):
    day = (day0 + dt.timedelta(days=d)).timestamp()
    for m, mode in enumerate(('sunrise', 'sunset')):
        s = np.full(la.shape, np.nan)
        when = np.full(la.shape, np.nan)
        # score in latitude bands to keep memory small
        for b in range(0, la.size, 200_000):
            sl = slice(b, b + 200_000)
            # path longitudes may pass ±180: map them into the wrapped grid [-180, 180]
            sb, tb, _ = events.score_event(stack, times, -90.0, -180.0, RES, la[sl], lo[sl], day, mode)
            sb[(tb < times[0]) | (tb > times[-1])] = np.nan
            s[sl] = sb
            when[sl] = tb
        k = d * 2 + m
        skies[:, d * 2 + m] = cover(stack, -90.0, -180.0, RES, la[half], lo[half], when[half])
        ok = np.isfinite(s)
        out[k].ravel()[ok] = np.round(s[ok] * 100).astype(np.uint8)
        print(f'{day0 + dt.timedelta(days=d):%Y-%m-%d} {mode}: {ok.mean()*100:.0f}% of cells have data, ≥50% on {np.mean(s[ok] >= 0.5)*100 if ok.any() else 0:.1f}%')
t2 = time.time()
print(f'scored {la.size * n_days * 2 / 1e6:.1f}M cell-events in {t2-t1:.0f}s')

# the fine region, same events
flats = np.round(np.arange(REGION[0], REGION[1] + 1e-9, src_res), 3); flons = np.round(np.arange(REGION[2], REGION[3] + 1e-9, src_res), 3)
FA, FO = np.meshgrid(flats, flons, indexing='ij'); fa, fo = FA.ravel(), FO.ravel()
rout = np.full((n_days * 2, len(flats), len(flons)), 255, np.uint8)
rsky = np.full((n_days * 2, fa.size, 3), 255, np.uint8)
for d in range(n_days):
    day = (day0 + dt.timedelta(days=d)).timestamp()
    for m, mode in enumerate(('sunrise', 'sunset')):
        sb, tb, _ = events.score_event(fine, times, fine_lat0, fine_lon0, src_res, fa, fo, day, mode)
        sb[(tb < times[0]) | (tb > times[-1])] = np.nan
        rsky[d * 2 + m] = cover(fine, fine_lat0, fine_lon0, src_res, fa, fo, tb)
        ok = np.isfinite(sb)
        rout[d * 2 + m].ravel()[ok] = np.round(sb[ok] * 100).astype(np.uint8)
print(f'fine region {len(flats)}x{len(flons)} at {src_res}° in {time.time()-t2:.0f}s')

OUT.mkdir(parents=True, exist_ok=True)
(OUT / 'region.bin').write_bytes(rout.tobytes())
(OUT / 'globe.bin').write_bytes(out.tobytes())
(OUT / 'region-sky.bin').write_bytes(rsky.tobytes())
(OUT / 'sky.bin').write_bytes(skies.tobytes())
(OUT / 'globe.json').write_text(json.dumps({
    'run': f'{run:%Y-%m-%dT%H:%MZ}', 'res': RES, 'nLat': len(lats), 'nLon': len(lons), 'lat0': -90, 'lon0': -180,
    'day0': day0.timestamp(), 'events': n_days * 2, 'from': times[0], 'to': times[-1],
    'region': {'res': src_res, 'lat0': float(flats[0]), 'lon0': float(flons[0]), 'nLat': len(flats), 'nLon': len(flons)},
    'sky': {'res': 2 * RES, 'nLat': len(lats[::2]), 'nLon': len(lons[::2])}}))
print('wrote', OUT / 'globe.bin', f'{out.nbytes/1e6:.1f} MB')
