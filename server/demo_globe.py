"""Globe demo data: red-sky scores for the whole world at 0.25°, for every local sunrise and sunset in the run.
Writes globe.bin (uint8 [event, lat, lon], rows from 90°S up; 255 = no data), region.bin (the same at the model's
own 0.1° over Israel and around it) and globe.json into $REDSKY_OUT (default ../globe).
sky.bin holds the cloud cover at those moments for the pictures of the places: uint8 percent [lat, lon, event, layer] at
0.5°, so that one place is one short read; region-sky.bin the same as [event, lat, lon, layer] on the region's grid.
sun.bin and region-sun.bin: the chance to see the sun itself touch the horizon, uint8 percent, [lat, lon, event] at 0.5° and
[event, lat, lon] on the region's grid.
snow.bin and region-snow.bin: the days on which snow lies there, a bit for each day, uint8 [lat, lon] at 0.1° and on the region's grid
(redsky/snow.py).
Every chance is the mean of two models, ECMWF and ICON (redsky/icon.py), each scored by itself; the clouds in the picture files
are the mean of the two. globe.json says which ICON grids were used.
Event k is local solar day (day0 + k//2), sunrise when k is even, sunset when odd.
Run: server/.venv/bin/python server/demo_globe.py"""
import concurrent.futures as cf
import datetime as dt
import json
import os
import pathlib
import time

import numpy as np

from redsky import ecmwf, events, icon, snow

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
# the same with ICON's clouds: the finer grid of Europe and Israel over the world's
eu, ico = icon.fetch(run, 'europe'), icon.fetch(run, 'world')          # Europe first: small, and the one that matters most
two = bool(ico or eu)
fine_lats, fine_lons = fine_lat0 + np.arange(r1 - r0 + 1) * src_res, fine_lon0 + np.arange(c1 - c0 + 1) * src_res
fine2 = {L: np.empty_like(fine[L]) for L in fine} if two else None
stack2 = {L: np.empty_like(stack[L]) for L in stack} if two else None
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
        if two:
            fine2[L][i] = icon.clouds(ico, eu, L, i, fine[L][i], fine_lats, fine_lons)
            stack2[L][i] = icon.clouds(ico, eu, L, i, stack[L][i], lats, lons)
times = np.array([(run + dt.timedelta(hours=s)).timestamp() for s in ecmwf.STEPS])
# wrap one column so the light path can cross the date line: append lon 180 = lon -180
wrap = lambda st: {L: np.concatenate([a, a[:, :, :1]], axis=2) for L, a in st.items()}
stack, stack2 = wrap(stack), wrap(stack2) if two else None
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


def score_two(a, b, la, lo, day, mode):
    """score_event on the ECMWF clouds a = (stack, lat0, lon0, res), averaged with the same on b, ICON's.
    Returns (score, time, chance to see the sun), NaN outside the forecast."""
    see = np.full(la.shape, np.nan)
    s, t, _ = events.score_event(a[0], times, *a[1:], la, lo, day, mode, see)
    if b:
        see2 = np.full(la.shape, np.nan)
        s2, _, _ = events.score_event(b[0], times, *b[1:], la, lo, day, mode, see2)
        s, see = (s + s2) / 2, (see + see2) / 2
    s[(t < times[0]) | (t > times[-1])] = np.nan
    see[~np.isfinite(s)] = np.nan
    return s, t, see


world, world2 = (stack, -90.0, -180.0, RES), (stack2, -90.0, -180.0, RES) if two else None
BAND = 60_000                                                          # cells at a time: keeps the memory small
bands = cf.ThreadPoolExecutor(min(4, os.cpu_count() or 1))
half = np.zeros(LA.shape, bool)
half[::2, ::2] = True                                                  # the 0.5° cells of sky.bin
half = half.ravel()
skies = np.full((int(half.sum()), n_days * 2, 3), 255, np.uint8)
suns = np.full((int(half.sum()), n_days * 2), 255, np.uint8)
out = np.full((n_days * 2, len(lats), len(lons)), 255, np.uint8)
whens = []
for d in range(n_days):
    day = (day0 + dt.timedelta(days=d)).timestamp()
    for m, mode in enumerate(('sunrise', 'sunset')):
        s = np.full(la.shape, np.nan)
        when = np.full(la.shape, np.nan)
        see = np.full(la.shape, np.nan)
        sl = [slice(b, b + BAND) for b in range(0, la.size, BAND)]
        for q, got in zip(sl, bands.map(lambda q: score_two(world, world2, la[q], lo[q], day, mode), sl)):
            s[q], when[q], see[q] = got
        k = d * 2 + m
        whens.append(when[half])
        suns[:, k] = np.where(np.isfinite(see[half]), np.round(np.nan_to_num(see[half]) * 100), 255)
        ok = np.isfinite(s)
        out[k].ravel()[ok] = np.round(s[ok] * 100).astype(np.uint8)
        print(f'{day0 + dt.timedelta(days=d):%Y-%m-%d} {mode}: {ok.mean()*100:.0f}% of cells have data, ≥50% on {np.mean(s[ok] >= 0.5)*100 if ok.any() else 0:.1f}%')
if two:                                                                # the clouds of the pictures: the mean of the two
    for L in stack:
        stack[L] += stack2[L]
        stack[L] /= 2
for k, when in enumerate(whens):
    skies[:, k] = cover(stack, -90.0, -180.0, RES, la[half], lo[half], when)
t2 = time.time()
print(f'scored {la.size * n_days * 2 / 1e6:.1f}M cell-events in {t2-t1:.0f}s')

# the fine region, same events
flats = np.round(np.arange(REGION[0], REGION[1] + 1e-9, src_res), 3); flons = np.round(np.arange(REGION[2], REGION[3] + 1e-9, src_res), 3)
FA, FO = np.meshgrid(flats, flons, indexing='ij'); fa, fo = FA.ravel(), FO.ravel()
both = {L: (fine[L] + fine2[L]) / 2 for L in fine} if two else fine
rout = np.full((n_days * 2, len(flats), len(flons)), 255, np.uint8)
rsky = np.full((n_days * 2, fa.size, 3), 255, np.uint8)
rsun = np.full((n_days * 2, fa.size), 255, np.uint8)
for d in range(n_days):
    day = (day0 + dt.timedelta(days=d)).timestamp()
    for m, mode in enumerate(('sunrise', 'sunset')):
        sb, tb, see = score_two((fine, fine_lat0, fine_lon0, src_res), (fine2, fine_lat0, fine_lon0, src_res) if two else None, fa, fo, day, mode)
        rsky[d * 2 + m] = cover(both, fine_lat0, fine_lon0, src_res, fa, fo, tb)
        ok = np.isfinite(sb)
        rsun[d * 2 + m, ok] = np.round(see[ok] * 100).astype(np.uint8)
        rout[d * 2 + m].ravel()[ok] = np.round(sb[ok] * 100).astype(np.uint8)
print(f'fine region {len(flats)}x{len(flons)} at {src_res}° in {time.time()-t2:.0f}s')

# the snow on the ground, for the pictures only: without it they are drawn without snow
try:
    white = snow.days(run, day0, n_days)
    if white.shape != (g['Nj'], g['Ni']):
        raise RuntimeError(f'another grid: {white.shape}')
    white = np.roll(white, int(round((lon_left + 180) % 360 / src_res)), axis=1)[::-1]      # from 90°S up and from 180°W, as the others
    near = white[np.ix_(np.round((flats + 90) / src_res).astype(int), np.round((flons + 180) / src_res).astype(int))]
    print(f'snow on {np.mean(white > 0)*100:.0f}% of the cells')
except Exception as x:
    white = None
    print('no snow:', repr(x)[:200])

OUT.mkdir(parents=True, exist_ok=True)
if white is not None:
    (OUT / 'snow.bin').write_bytes(white.tobytes())
    (OUT / 'region-snow.bin').write_bytes(near.tobytes())
(OUT / 'region.bin').write_bytes(rout.tobytes())
(OUT / 'globe.bin').write_bytes(out.tobytes())
(OUT / 'region-sky.bin').write_bytes(rsky.tobytes())
(OUT / 'sky.bin').write_bytes(skies.tobytes())
(OUT / 'region-sun.bin').write_bytes(rsun.tobytes())
(OUT / 'sun.bin').write_bytes(suns.tobytes())
(OUT / 'globe.json').write_text(json.dumps({
    'run': f'{run:%Y-%m-%dT%H:%MZ}', 'res': RES, 'nLat': len(lats), 'nLon': len(lons), 'lat0': -90, 'lon0': -180,
    'day0': day0.timestamp(), 'events': n_days * 2, 'from': times[0], 'to': times[-1],
    'region': {'res': src_res, 'lat0': float(flats[0]), 'lon0': float(flons[0]), 'nLat': len(flats), 'nLon': len(flons)},
    'sky': {'res': 2 * RES, 'nLat': len(lats[::2]), 'nLon': len(lons[::2])}, 'sun': True,
    **({'snow': {'res': src_res, 'nLat': white.shape[0], 'nLon': white.shape[1]}} if white is not None else {}), 'icon': [g for g, x in (('world', ico), ('europe', eu)) if x]}))
print('wrote', OUT / 'globe.bin', f'{out.nbytes/1e6:.1f} MB')
