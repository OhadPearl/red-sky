"""ECMWF IFS open data (CC BY 4.0): low/medium/high cloud cover at 0.1°, every 3 h to 144 h.
Reads only the three cloud fields out of each forecast file with HTTP range requests on the Google Cloud mirror."""
import concurrent.futures as cf
import datetime as dt
import json
import os
import pathlib
import time
import urllib.error
import urllib.request

import eccodes
import numpy as np

# Google Cloud mirror: supports range requests; the AWS mirror often answers 503 SlowDown, data.ecmwf.int ignores ranges
BASE = 'https://storage.googleapis.com/ecmwf-open-data'
PARAMS = {'lcc': 'low', 'mcc': 'mid', 'hcc': 'high'}
STEPS = list(range(0, 145, 3))
CACHE = pathlib.Path(__file__).resolve().parent.parent / 'data'


def _get(url, rng=None, tries=5):
    req = urllib.request.Request(url, headers={'Range': f'bytes={rng[0]}-{rng[1]}'} if rng else {})
    for k in range(tries):
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            if e.code not in (429, 500, 502, 503, 504) or k == tries - 1:
                raise
            time.sleep(2 ** k)
        except (urllib.error.URLError, TimeoutError, ConnectionError):  # DNS hiccups and dropped connections
            if k == tries - 1:
                raise
            time.sleep(2 ** k)


def run_url(run, step):
    return f'{BASE}/{run:%Y%m%d}/{run:%H}z/ifs/0p1/oper/{run:%Y%m%d%H}0000-{step}h-oper-fc-sfc'


def run_from_env():
    """The run named in $REDSKY_RUN ('YYYY-MM-DDTHH', UTC), or None."""
    v = os.environ.get('REDSKY_RUN')
    return dt.datetime.strptime(v, '%Y-%m-%dT%H').replace(tzinfo=dt.timezone.utc) if v else None


def latest_run(now=None):
    """Newest 00/12 UTC run whose last step is already published (00 and 12 UTC runs go to 144 h and beyond)."""
    now = now or dt.datetime.now(dt.timezone.utc)
    t = now.replace(minute=0, second=0, microsecond=0, hour=now.hour // 12 * 12)
    for _ in range(6):
        try:
            _get(run_url(t, STEPS[-1]) + '.index', (0, 10))
            return t
        except Exception:
            t -= dt.timedelta(hours=12)
    raise RuntimeError('no complete ECMWF run found')


def _fetch_step(run, step):
    """Returns {layer: field[lat, lon]} for one step, rows from 90°N down, columns from -180° (as published)."""
    f = CACHE / f'{run:%Y%m%d%H}_{step:03d}.npz'
    if f.exists():
        z = np.load(f)
        return {k: z[k] for k in z.files}
    index = [json.loads(l) for l in _get(run_url(run, step) + '.index').decode().splitlines()]
    out = {}
    for rec in index:
        if rec['param'] in PARAMS:
            raw = _get(run_url(run, step) + '.grib2', (rec['_offset'], rec['_offset'] + rec['_length'] - 1))
            h = eccodes.codes_new_from_message(raw)
            ni, nj = eccodes.codes_get(h, 'Ni'), eccodes.codes_get(h, 'Nj')
            out[PARAMS[rec['param']]] = eccodes.codes_get_values(h).reshape(nj, ni).astype(np.float32)
            eccodes.codes_release(h)
    CACHE.mkdir(exist_ok=True)
    np.savez_compressed(f, **out)
    return out


def grid_info(run):
    """Lat/lon of the first grid point and the spacing, read from one message."""
    index = json.loads(_get(run_url(run, 0) + '.index').decode().splitlines()[0])
    raw = _get(run_url(run, 0) + '.grib2', (index['_offset'], index['_offset'] + index['_length'] - 1))
    h = eccodes.codes_new_from_message(raw)
    g = {k: eccodes.codes_get(h, k) for k in ('latitudeOfFirstGridPointInDegrees', 'longitudeOfFirstGridPointInDegrees',
                                               'iDirectionIncrementInDegrees', 'jDirectionIncrementInDegrees', 'Ni', 'Nj')}
    eccodes.codes_release(h)
    return g


def fetch_run(run, box=None, steps=STEPS, workers=4):
    """All steps of a run, optionally cropped to box=(south, west, north, east).
    Returns (times_unix[s], lat0, lon0, step, {layer: array[s, lat, lon]}) with rows from south to north."""
    g = grid_info(run)
    res = g['iDirectionIncrementInDegrees']
    lat_top, lon_left = g['latitudeOfFirstGridPointInDegrees'], g['longitudeOfFirstGridPointInDegrees']
    with cf.ThreadPoolExecutor(workers) as ex:
        fields = list(ex.map(lambda s: _fetch_step(run, s), steps))
    if box:
        s, w, n, e = box
        r0, r1 = int(round((lat_top - n) / res)), int(round((lat_top - s) / res)) + 1
        c0, c1 = int(round((w - lon_left) / res)), int(round((e - lon_left) / res)) + 1
        lat0, lon0 = lat_top - (r1 - 1) * res, lon_left + c0 * res
        crop = lambda a: a[r0:r1, c0:c1][::-1]
    else:
        lat0, lon0 = lat_top - (g['Nj'] - 1) * res, lon_left
        crop = lambda a: a[::-1]
    stack = {L: np.stack([crop(f[L]) for f in fields]) for L in PARAMS.values()}
    times = np.array([(run + dt.timedelta(hours=s)).timestamp() for s in steps])
    return times, lat0, lon0, res, stack
