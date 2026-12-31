"""icon.py without the network: server/.venv/bin/python server/tests/test_icon.py"""
import datetime as dt
import pathlib
import sys
import tempfile

import numpy as np

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))
from redsky import icon  # noqa: E402
from redsky.runs import STEPS  # noqa: E402

rng = np.random.default_rng(1)
_, s, w, n, e, res = icon.GRIDS['europe'][:6]
nj, ni = int(round((n - s) / res)) + 1, int(round((e - w) / res)) + 1

# scattered points back to the grid, with holes to fill: Europe
f = lambda la, lo: (la - s) / (n - s) * 0.5 + (lo - w) / (e - w) * 0.5
la, lo = np.meshgrid(s + np.arange(nj) * res, w + np.arange(ni) * res, indexing='ij')
pa, po = rng.uniform(s - 1, n + 1, 1_500_000), rng.uniform(w - 1, e + 1, 1_500_000)
back = icon._regrid(pa, po, (s, w, n, e), res)(f(pa, po))
assert np.abs(back - f(la, lo)).max() < 0.006, np.abs(back - f(la, lo)).max()

# the world: evenly spread points, thin rows at the poles, and no seam at 180
z = rng.uniform(-1, 1, 2_900_000)
pa, po = np.degrees(np.arcsin(z)), rng.uniform(-180, 180, z.size)
g = lambda la, lo: 0.5 + 0.4 * np.cos(np.radians(la)) * np.cos(np.radians(lo - 170)) + 0.1 * np.sin(np.radians(la))
la, lo = np.meshgrid(-90 + 0.25 * np.arange(721), -180 + 0.25 * np.arange(1440), indexing='ij')
back = icon._regrid(pa, po, (-90.0, -180.0, 90.0, 179.75), 0.25)(g(pa, po))
assert back.shape == (721, 1440) and np.abs(back - g(la, lo)).max() < 0.02, np.abs(back - g(la, lo)).max()

# laid over an ECMWF field of 0: Europe's grid = 1, the world's = 0.5
field = np.zeros((721, 1440), np.float32)
lats, lons = -90 + 0.25 * np.arange(721), -180 + 0.25 * np.arange(1440)
eu = {'low': np.full((41, nj, ni), 200, np.uint8)}
wo = {'low': np.full((49, 721, 1440), 100, np.uint8)}
C = lambda world, europe, h: icon.clouds(world, europe, 'low', STEPS.index(h), field, lats, lons)
at = lambda a, b, x: float(x[int((a + 90) * 4), int((b + 180) * 4)])
o = C(None, eu, 0)
assert at(32, 35, o) == 1 and at(50, 10, o) == 1 and at(32, 70, o) == 0 and at(20, 35, o) == 0 and at(-32, 35, o) == 0
o = C(wo, eu, 0)
assert at(32, 35, o) == 1 and at(-32, 35, o) == 0.5 and at(89.75, 0, o) == 0.5 and at(0, -180, o) == 0.5
assert max(np.abs(np.diff(o, axis=0)).max(), np.abs(np.diff(o, axis=1)).max()) <= 0.14
assert np.allclose(icon.clouds(wo, eu, 'low', 0, field, lats[::-1], lons)[::-1], o)
assert [round(at(32, 35, C(None, eu, h)), 3) for h in (96, 108, 120, 144)] == [1, 0.5, 0, 0]
assert [round(at(32, 35, C(wo, eu, h)), 3) for h in (96, 108, 120, 144)] == [1, 0.75, 0.5, 0.5]
part = {'low': wo['low'][:20]}                                             # read up to hour 57 only
assert [round(at(0, 0, C(part, None, h)), 3) for h in (33, 45, 57, 60)] == [0.5, 0.25, 0, 0]
assert C(None, None, 0) is field or np.array_equal(C(None, None, 0), field)

# the world's cells land where they should, on another grid too
wave = {'low': np.repeat(np.round(g(la, lo) * 200)[None], 49, 0).astype(np.uint8)}
fa, fo = 22 + 0.1 * np.arange(180), 27 + 0.1 * np.arange(160)
x = icon.clouds(wave, None, 'low', 3, np.zeros((180, 160), np.float32), fa, fo)
assert np.abs(x - g(fa[:, None], fo[None])).max() < 0.006

# a run that can't be read, and one that stops in the middle
icon.CACHE = pathlib.Path(tempfile.mkdtemp())
def broken(*a, **k): raise OSError('no such run')
icon._get, day = broken, dt.datetime(2001, 1, 1, tzinfo=dt.timezone.utc)
assert icon.fetch(day, 'world') is None and icon.fetch(day, 'europe') is None
import os
os.environ.pop('REDSKY_NO_WORLD')
def some(model, run, param, step):
    if param in ('CLAT', 'CLON'): return pa if param == 'CLAT' else po
    if step > 30: raise OSError('gone')
    return np.full(pa.size, 50.0)
icon._values = some
r = icon.fetch(day, 'world')
assert {L: a.shape for L, a in r.items()} == {L: (11, 721, 1440) for L in icon.PARAMS} and (r['low'] == 100).all()
print('icon OK')
