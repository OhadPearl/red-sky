"""Checks the Python port against the app's own JavaScript on identical inputs.
Run: server/.venv/bin/python server/tests/test_against_app.py <path to suncalc.js>"""
import json, pathlib, subprocess, sys, tempfile

import numpy as np

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
from redsky import grid, score, sun  # noqa: E402

rng = np.random.default_rng(7)
lat0, lon0, step, n_lat, n_lon = 25.0, 27.0, 0.1, 160, 170


def smooth_field():
    """Patchy cloud cover 0-1 with clear and overcast areas, like a real forecast."""
    f = rng.normal(size=(n_lat // 10 + 2, n_lon // 10 + 2))
    f = np.kron(f, np.ones((10, 10)))[:n_lat, :n_lon]
    k = np.ones(9) / 9
    for ax in (0, 1):
        f = np.apply_along_axis(lambda v: np.convolve(v, k, mode='same'), ax, f)
    return np.clip(0.5 + 0.6 * f + rng.normal(scale=0.05, size=f.shape), 0, 1)


fields = {L: smooth_field() for L in score.LAYERS}
pts_lat = rng.uniform(29.5, 33.5, 400)
pts_lon = rng.uniform(34.2, 36.0, 400)
pts_az = rng.uniform(235, 300, 400)

days = [1767225600 + 86400 * d for d in (0, 45, 100, 170, 230, 300)]  # UTC midnights through 2026
sun_cases = [(la, lo, sun.local_noon(day, lo)) for day in days for la, lo in [(31.8, 35.2), (60.2, 24.9), (-33.9, 151.2), (40.7, -74.0), (69.6, 18.9)]]

cases = {
    'grid': {'lat0': lat0, 'lon0': lon0, 'step': step, 'nLat': n_lat, 'nLon': n_lon,
             **{L: fields[L].ravel().tolist() for L in score.LAYERS}},
    'points': [{'lat': a, 'lon': b, 'az': c} for a, b, c in zip(pts_lat, pts_lon, pts_az)],
    'sun': [{'lat': a, 'lon': b, 'noon': n} for a, b, n in sun_cases],
}
with tempfile.TemporaryDirectory() as td:
    cp, op = pathlib.Path(td, 'cases.json'), pathlib.Path(td, 'out.json')
    cp.write_text(json.dumps(cases))
    subprocess.run(['node', str(HERE / 'js_reference.mjs'), sys.argv[1], str(cp), str(op)], check=True)
    ref = json.loads(op.read_text())

own = {L: grid.sample(fields[L], lat0, lon0, step, pts_lat, pts_lon) for L in score.LAYERS}
plat, plon = grid.sun_line(pts_lat, pts_lon, pts_az)
path = {L: grid.sample(fields[L], lat0, lon0, step, plat, plon) for L in score.LAYERS}
py = score.score_from(own['low'], own['mid'], own['high'], path)
js = np.array(ref['scores'])
d = np.abs(py - js)
print(f'score: {len(js)} points, JS mean {js.mean()*100:.1f}%, max |diff| {d.max()*100:.4f} points, mean {d.mean()*100:.5f}')

lat = np.array([c[0] for c in sun_cases]); lon = np.array([c[1] for c in sun_cases]); noon = np.array([c[2] for c in sun_cases])
rise, sset = sun.rise_set(noon, lat, lon)
num = lambda k: np.array([np.nan if r[k] is None else r[k] for r in ref['sun']], float)
jr, js_ = num('rise'), num('set')
ok = ~np.isnan(rise) & np.isfinite(jr)
print(f'sun times: {ok.sum()} cases, max |diff| rise {np.nanmax(np.abs(rise-jr)[ok]):.3f} s, set {np.nanmax(np.abs(sset-js_)[ok]):.3f} s')
azs = sun.azimuth_deg(sset, lat, lon); ja = num('azSet')
print(f'sunset azimuth: max |diff| {np.nanmax(np.abs(azs-ja)[ok]):.6f} deg')
assert d.max() < 1e-4, 'score differs from the app'
print('OK')
