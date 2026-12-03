"""Compares the cloud cover we read from ECMWF open data with what Open-Meteo serves for the same model
(the app's current source), at a few points in Israel over the next 5 days. Same model should mean near-equal values.
Run: server/.venv/bin/python server/tests/compare_openmeteo.py"""
import json
import pathlib
import sys
import urllib.request

import numpy as np

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))
from redsky import ecmwf, events  # noqa: E402

PTS = [(32.08, 34.78), (31.77, 35.21), (32.79, 34.99), (29.56, 34.95), (33.0, 35.6), (31.25, 34.79), (30.6, 34.8), (32.5, 35.5)]
BOX = (23.5, 27.0, 39.5, 43.0)

run = ecmwf.latest_run()
times, lat0, lon0, res, stack = ecmwf.fetch_run(run, BOX)
url = ('https://api.open-meteo.com/v1/forecast?latitude=' + ','.join(f'{a}' for a, _ in PTS) + '&longitude=' + ','.join(f'{b}' for _, b in PTS)
       + '&hourly=cloud_cover_low,cloud_cover_mid,cloud_cover_high&models=ecmwf_ifs&forecast_days=6&timeformat=unixtime')
data = json.loads(urllib.request.urlopen(url, timeout=60).read())
diffs = {L: [] for L in ('low', 'mid', 'high')}
for (la, lo), loc in zip(PTS, data):
    H = loc['hourly']
    t = np.array(H['time'], float)
    keep = (t >= times[0]) & (t <= times[-1])
    for L in diffs:
        om = np.array([np.nan if v is None else v / 100 for v in H[f'cloud_cover_{L}']])[keep]
        ours = events._at_time(stack[L], times, t[keep], lat0, lon0, res, np.full(keep.sum(), la), np.full(keep.sum(), lo))
        diffs[L].append(np.abs(ours - om))
for L, d in diffs.items():
    d = np.concatenate(d)
    d = d[np.isfinite(d)]
    print(f'{L:5s}: {d.size} hourly values, mean |diff| {d.mean()*100:.1f} points, 90% within {np.percentile(d, 90)*100:.1f}, max {d.max()*100:.0f}')
