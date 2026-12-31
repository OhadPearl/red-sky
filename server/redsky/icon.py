"""ICON of the German weather service (DWD open data, CC BY 4.0): low/medium/high cloud, the world at 13 km and Europe with Israel at 7 km.
It sees many low clouds that ECMWF misses (2026, sunrises and sunsets, reported low cloud that the model gave 10% or less: six
airports in and around Israel, ECMWF 37%, ICON-EU 9%; 48 airports on all continents, ECMWF 26%, ICON 6%), and the mean of the two was
better than either on every continent. So the chance is the mean of the two models' scores.
The files are on triangular grids: each regular cell takes the mean of the points inside it, or the nearest one.
DWD keeps a run for about a day. What can't be read in time is left to ECMWF: the later hours, Europe's finer grid, or all of it."""
import concurrent.futures as cf
import os
import time

import eccodes
import numpy as np

from .ecmwf import CACHE
from .runs import STEPS, _get

BASE = 'https://opendata.dwd.de/weather/nwp/v1/m'
PARAMS = {'low': 'CLCL', 'mid': 'CLCM', 'high': 'CLCH'}
#           model, south, west, north, east, cell, last hour, seconds it may take
GRIDS = {'world': ('icon', -90.0, -180.0, 90.0, 179.75, 0.25, 144, 900),
         'europe': ('icon-eu', 25.0, -23.0, 70.0, 62.0, 0.1, 120, 420)}
EDGE, FADE_H = 3.0, 24                       # degrees at the sides and hours at the end over which one gives way to the other
WORKERS = 4                                  # more were no faster (31.12.2026)


def _values(model, run, param, step):
    raw = _get(f'{BASE}/{model}/p/{param}/r/{run:%Y-%m-%dT%H}%3A00/s/PT{step:03d}H00M.grib2', tries=3)
    h = eccodes.codes_new_from_message(raw)
    v = eccodes.codes_get_values(h)
    eccodes.codes_release(h)
    return v


def _regrid(la, lo, box, res):
    """Returns a function from the model's points to [lat, lon] rows from the south."""
    s, w, n, e = box
    nj, ni = int(round((n - s) / res)) + 1, int(round((e - w) / res)) + 1
    around = ni * res > 359.9
    j, i = np.round((la - s) / res).astype(int), np.round((lo - w) / res).astype(int)
    if around:
        i %= ni
    ok = (j >= 0) & (j < nj) & (i >= 0) & (i < ni)
    cell = (j * ni + i)[ok]
    n_in = np.bincount(cell, minlength=nj * ni)
    # empty cells take the nearest filled one of their row; a row with none at all (the poles) takes its neighbour's
    source = np.arange(nj * ni).reshape(nj, ni)
    rows = (n_in > 0).reshape(nj, ni)
    full = np.flatnonzero(rows.any(axis=1))
    if not full.size or np.diff(full).max(initial=1) > 2 or full[0] > 2 or full[-1] < nj - 3:
        raise RuntimeError('the model does not cover its box')
    cols = np.arange(ni)
    for r in np.flatnonzero(~rows.all(axis=1)):
        q = full[np.argmin(np.abs(full - r))]
        at = np.flatnonzero(rows[q])
        if around:
            at = np.concatenate([at - ni, at, at + ni])
        k = np.clip(np.searchsorted(at, cols), 1, len(at) - 1) if len(at) > 1 else np.zeros(ni, int)
        near = np.where(cols - at[k - 1] <= at[k] - cols, at[k - 1], at[k]) if len(at) > 1 else at[k]
        source[r] = q * ni + near % ni
    n_in, source = np.maximum(n_in, 1), source.ravel()

    def f(v):
        return (np.bincount(cell, v[ok], nj * ni) / n_in)[source].reshape(nj, ni)
    return f


def fetch(run, grid):
    """{layer: cover 0-200 as uint8 [step, lat, lon]} of a grid in GRIDS, for as many steps of STEPS as could be read in time
    (the same number in every layer); None if less than a day could."""
    model, s, w, n, e, res, last, budget = GRIDS[grid]
    f = CACHE / f'{run:%Y%m%d%H}_{model}.npz'
    if f.exists():
        z = np.load(f)
        return {L: z[L] for L in PARAMS}
    if os.environ.get('REDSKY_NO_' + grid.upper()):       # it failed for the chances: the cloud images must not differ from them
        return None
    steps, end, why = [h for h in STEPS if h <= last], time.time() + budget, ''
    out, got = {L: [] for L in PARAMS}, 0
    ex = cf.ThreadPoolExecutor(WORKERS)
    try:
        put = _regrid(_values(model, run, 'CLAT', 0), _values(model, run, 'CLON', 0), (s, w, n, e), res)

        def one(job):
            if time.time() > end:
                raise TimeoutError('too slow')
            return np.clip(np.round(put(_values(model, run, PARAMS[job[1]], job[0])) * 2), 0, 200).astype(np.uint8)
        jobs = [(h, L) for h in steps for L in PARAMS]
        for (h, L), a in zip(jobs, ex.map(one, jobs)):
            out[L].append(a)
    except Exception as x:
        why = repr(x)[:200]
    finally:
        ex.shutdown(wait=False, cancel_futures=True)
    got = min(len(a) for a in out.values())
    if why:
        print(f'{model} {run:%Y-%m-%d %H}Z: read {got} of {len(steps)} steps, the rest from the other model: {why}')
    if got < 9:
        os.environ['REDSKY_NO_' + grid.upper()] = '1'
        return None
    out = {L: np.stack(a[:got]) for L, a in out.items()}
    CACHE.mkdir(exist_ok=True)
    np.savez_compressed(f, **out)
    return out


def _smooth(a):
    """Mean of the 3x3 cells around each."""
    a = np.pad(a.astype(np.float32) / 200, 1, mode='edge')
    return sum(a[1 + y:a.shape[0] - 1 + y, 1 + x:a.shape[1] - 1 + x] for y in (-1, 0, 1) for x in (-1, 0, 1)) / 9


def _late(n_steps, i):
    """What is left of a model at step number i when it has n_steps: all of it until FADE_H before its end, then less and less.
    A model that reaches the end of the forecast is used whole."""
    if n_steps == len(STEPS):
        return 1.0
    return float(np.clip((STEPS[n_steps - 1] - STEPS[i]) / FADE_H, 0, 1)) if i < n_steps else 0.0


def clouds(world, europe, layer, i, field, lats, lons):
    """The ICON cover of step number i on regular lats, lons (any order), over an ECMWF field [lat, lon] that shows where and when
    ICON has none: the fine grid of Europe (3x3 cells, like the ECMWF one), around it the world's, whose cells are that wide themselves."""
    lats, lon = np.asarray(lats, float), (np.asarray(lons, float) + 180) % 360 - 180
    out = field
    k = _late(len(world[layer]), i) if world else 0
    if k:
        a = world[layer][i].astype(np.float32) / 200
        a = np.concatenate([a, a[:, :1]], axis=1)                         # 180°E = 180°W
        y, x = np.clip((lats + 90) / 0.25, 0, a.shape[0] - 1.0001), (lon + 180) / 0.25
        j, q = np.floor(y).astype(int), np.minimum(np.floor(x).astype(int), a.shape[1] - 2)
        fy, fx = (y - j)[:, None].astype(np.float32), (x - q)[None].astype(np.float32)
        up, dn = a[j], a[j + 1]
        a = (up[:, q] * (1 - fx) + up[:, q + 1] * fx) * (1 - fy) + (dn[:, q] * (1 - fx) + dn[:, q + 1] * fx) * fy
        out = field * (1 - k) + a * k
    k = _late(len(europe[layer]), i) if europe else 0
    if k:
        _, s, w, n, e, res = GRIDS['europe'][:6]
        r, c = np.flatnonzero((lats > s) & (lats < n)), np.flatnonzero((lon > w) & (lon < e))
        if r.size and c.size:
            la, lo = lats[r][:, None], lon[c][None]
            # the south's slope is short: in winter the light path of Eilat reaches 27°N
            k = k * np.clip(la - s, 0, 1) * np.clip(np.minimum(n - la, np.minimum(lo - w, e - lo)) / EDGE, 0, 1)
            a = _smooth(europe[layer][i])[np.ix_(np.round((lats[r] - s) / res).astype(int), np.round((lon[c] - w) / res).astype(int))]
            out = out.copy() if out is field else out
            out[np.ix_(r, c)] = out[np.ix_(r, c)] * (1 - k) + a * k
    return out.astype(np.float32)
