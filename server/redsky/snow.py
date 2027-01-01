"""Snow on the ground in the ECMWF forecast, for the pictures of the places: a place is drawn in snow only on days when it lies there.
One byte for each 0.1° cell, a bit for each day: bit d is set when the snow on day0 + d, at 12 UTC, is worth 5 mm of water or more
(some 3 to 5 cm of fresh snow). Days before the run take its first hour, days after its end the last one."""
import concurrent.futures as cf
import datetime as dt
import json

import eccodes
import numpy as np

from .runs import STEPS, _get, run_url

ENOUGH = 0.005                               # metres of water


def _depth(run, step):
    """Snow in metres of water [lat, lon], rows from 90°N down, columns from -180° (as published)."""
    url = run_url(run, step)
    rec = next(r for r in map(json.loads, _get(url + '.index').decode().splitlines()) if r['param'] == 'sd')
    h = eccodes.codes_new_from_message(_get(url + '.grib2', (rec['_offset'], rec['_offset'] + rec['_length'] - 1)))
    a = eccodes.codes_get_values(h).reshape(eccodes.codes_get(h, 'Nj'), eccodes.codes_get(h, 'Ni')).astype(np.float32)
    eccodes.codes_release(h)
    return a


def step_of(run, day0, d):
    """The forecast hour that stands for day number d."""
    return int(np.clip(round((day0 + dt.timedelta(days=d, hours=12) - run).total_seconds() / 10800) * 3, 0, STEPS[-1]))


def days(run, day0, n_days, depth=_depth):
    """uint8 [lat, lon], rows from 90°N down as published; n_days of up to 8."""
    steps = [step_of(run, day0, d) for d in range(n_days)]
    with cf.ThreadPoolExecutor(4) as ex:
        lies = dict(zip(sorted(set(steps)), ex.map(lambda s: depth(run, s) >= ENOUGH, sorted(set(steps)))))
    return sum(lies[s].astype(np.uint8) << d for d, s in enumerate(steps)).astype(np.uint8)
