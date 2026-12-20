"""ECMWF IFS open data (CC BY 4.0): low/medium/high cloud cover at 0.1°, every 3 h to 144 h.
Reads only the three cloud fields out of each forecast file with HTTP range requests on the Google Cloud mirror."""
import concurrent.futures as cf
import datetime as dt
import json
import pathlib

import eccodes
import numpy as np

from .runs import BASE, STEPS, _get, latest_run, run_from_env, run_url  # noqa: F401

PARAMS = {'lcc': 'low', 'mcc': 'mid', 'hcc': 'high'}
CACHE = pathlib.Path(__file__).resolve().parent.parent / 'data'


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
