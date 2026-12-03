"""Prototype: red-sky scores for Israel at every sunrise and sunset of the next 5 days, from the latest ECMWF open data.
Writes data/israel_<run>.json (score grids) and data/israel_<event>.png (a quick map) and prints timings.
Run: server/.venv/bin/python server/proto_israel.py"""
import datetime as dt
import json
import pathlib
import time
import zlib
import struct

import numpy as np

from redsky import ecmwf, events

REGION = (29.4, 34.2, 33.45, 36.0)          # the app's Israel region (S, W, N, E)
BOX = (23.5, 27.0, 39.5, 43.0)             # + 600 km toward the sun both ways, for the light path
OUT = pathlib.Path(__file__).resolve().parent / 'data'

t0 = time.time()
run = ecmwf.latest_run()
times, lat0, lon0, res, stack = ecmwf.fetch_run(run, BOX)
t1 = time.time()
print(f'run {run:%Y-%m-%d %H}Z: {len(times)} steps, grid {stack["low"].shape[1:]} at {res}°, '
      f'cover range {stack["low"].min():.2f}-{stack["low"].max():.2f}, download+decode {t1-t0:.1f}s')

lats = np.arange(round(REGION[0] / res) * res, REGION[2] + 1e-9, res)
lons = np.arange(round(REGION[1] / res) * res, REGION[3] + 1e-9, res)
LA, LO = np.meshgrid(lats, lons, indexing='ij')
today = dt.datetime.now(dt.timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)

result = {'run': f'{run:%Y-%m-%dT%HZ}', 'lat0': float(lats[0]), 'lon0': float(lons[0]), 'step': res,
          'nLat': len(lats), 'nLon': len(lons), 'events': []}
t2 = time.time()
for d in range(5):
    day = (today + dt.timedelta(days=d)).timestamp()
    for mode in ('sunrise', 'sunset'):
        s, t, az = events.score_event(stack, times, lat0, lon0, res, LA.ravel(), LO.ravel(), day, mode)
        if np.nanmax(t) < time.time():
            continue  # already over everywhere
        name = f'{today + dt.timedelta(days=d):%Y-%m-%d}_{mode}'
        result['events'].append({'name': name, 'time': float(np.nanmedian(t)), 'az': float(np.nanmedian(az)),
                                 'score': np.round(np.nan_to_num(s) * 100).astype(int).tolist()})
        print(f'{name}: median time {dt.datetime.fromtimestamp(np.nanmedian(t), dt.timezone.utc):%H:%M}Z, '
              f'az {np.nanmedian(az):.0f}°, max {np.nanmax(s)*100:.0f}%, area ≥30% {np.mean(s>=0.3)*100:.0f}%, ≥50% {np.mean(s>=0.5)*100:.0f}%')
t3 = time.time()
cells = LA.size * len(result['events'])
print(f'scored {cells} cell-events in {t3-t2:.2f}s ({cells/(t3-t2):.0f} per second)')

OUT.mkdir(exist_ok=True)
(OUT / f'israel_{run:%Y%m%d%H}.json').write_text(json.dumps(result))


def png(path, a):
    """Tiny PNG writer (no extra libraries): score 0-100 as the app's red ramp on white."""
    stops = [(0, (255, 255, 255)), (15, (255, 245, 230)), (30, (255, 205, 150)), (50, (255, 150, 90)),
             (70, (236, 60, 50)), (88, (190, 25, 75)), (100, (140, 20, 95))]
    xs = [p for p, _ in stops]
    rgb = np.stack([np.interp(a, xs, [c[i] for _, c in stops]) for i in range(3)], -1).astype(np.uint8)
    rgb = np.repeat(np.repeat(rgb[::-1], 6, 0), 6, 1)
    h, w = rgb.shape[:2]
    raw = b''.join(b'\x00' + rgb[r].tobytes() for r in range(h))
    chunk = lambda t, d: struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d) & 0xffffffff)
    path.write_bytes(b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 2, 0, 0, 0))
                     + chunk(b'IDAT', zlib.compress(raw, 9)) + chunk(b'IEND', b''))


for e in result['events']:
    png(OUT / f'israel_{e["name"]}.png', np.array(e['score']).reshape(len(lats), len(lons)))
print('wrote', OUT)
