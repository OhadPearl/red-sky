"""Where in Israel the horizon toward the sunset and the sunrise is open, from the elevation tiles the map itself uses
(Mapterhorn, https://mapterhorn.com/attribution). Written once; the ground doesn't change.

places/horizon.png, grey, one picture of 0.03° cells (rows from the south) under another for each direction: 60°, 70° … 120°
(sunrise) and 240° … 300° (sunset). A pixel is the percent of the cell's ground from which the hills toward that direction
rise no more than about half a degree: 0 all in the shade of a ridge, 100 all open.

places/ridge.png, grey, the same cells but only the valley from Eilat to the Hermon, one picture under another for 60°, 64° …
120° (sunrise): how high the far hills stand there, in tenths of a degree. Far and low ones are a horizon of their own, and the
sun comes up over them some minutes after the sunrise: along the Dead Sea, in Eilat, by the Sea of Galilee. 0 where most of the
cell has a nearer or a higher slope before it, or none.
Run: server/.venv/bin/python server/build_horizon.py   (tiles are kept in $REDSKY_TILES, a temporary folder by default)"""
import concurrent.futures as cf
import io
import os
import pathlib
import tempfile
import time
import urllib.error
import urllib.request

import numpy as np
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
KEEP = pathlib.Path(os.environ.get('REDSKY_TILES', pathlib.Path(tempfile.gettempdir()) / 'redsky-tiles'))
S, N, W, E, RES = 27.4, 34.6, 32.4, 37.5, 0.03          # what the first screen shows, a little beyond region.bin
AZS = [*range(60, 121, 10), *range(240, 301, 10)]
SUB = 5                                                 # points on each side of a cell
D2R, R = np.pi / 180, 6371008.8
R_EFF = R / (1 - 0.13)                                  # as in terrain-worker.js
OPEN, SHUT = 0.5, 1.5                                   # degrees: up to here open, from here shut, and in between in part
RIDGE = dict(row=63, col=60, rows=140, cols=60, azs=range(60, 121, 4), far=7000, low=5.5)      # cells of the picture above; metres and degrees
FROM, TO = 400, 200e3                                   # metres: what is nearer is a house or a tree more often than a ridge


def tile(z, x, y):
    f = KEEP / f'{z}_{x}_{y}.webp'
    if not f.exists():
        try:
            with urllib.request.urlopen(urllib.request.Request(f'https://tiles.mapterhorn.com/{z}/{x}/{y}.webp', headers={'User-Agent': 'Mozilla/5.0'}), timeout=60) as r:
                f.write_bytes(r.read())
        except urllib.error.HTTPError as e:
            if e.code != 404:
                raise
            f.write_bytes(b'')                          # the open sea
    b = f.read_bytes()
    if not b:
        return np.zeros((512, 512), np.float32)
    a = np.asarray(Image.open(io.BytesIO(b)).convert('RGB'), np.float32)
    return a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768


def merc(lat):
    return (1 - np.log(np.tan(np.pi / 4 + lat * D2R / 2)) / np.pi) / 2


def mosaic(z, s, n, w, e):
    k = 2 ** z
    x0, x1, y0, y1 = int((w + 180) / 360 * k), int((e + 180) / 360 * k), int(merc(n) * k), int(merc(s) * k)
    want = [(z, x, y) for y in range(y0, y1 + 1) for x in range(x0, x1 + 1)]
    with cf.ThreadPoolExecutor(6) as ex:
        got = list(ex.map(lambda q: tile(*q), want))
    m = np.block([[got[(y - y0) * (x1 - x0 + 1) + x - x0] for x in range(x0, x1 + 1)] for y in range(y0, y1 + 1)])
    print(f'z{z}: {len(want)} tiles')

    def at(lat, lon):
        px = np.clip(((lon + 180) / 360 * k - x0) * 512, 0, m.shape[1] - 1).astype(np.int32)
        py = np.clip((merc(lat) * k - y0) * 512, 0, m.shape[0] - 1).astype(np.int32)
        return m[py, px]
    return at


def main():
    KEEP.mkdir(parents=True, exist_ok=True)
    t0 = time.time()
    near, far = mosaic(10, S - .4, N + .4, W - .4, E + .4), mosaic(8, S - 1.3, N + 1.3, W - 2.4, E + 2.4)
    ny, nx = round((N - S) / RES), round((E - W) / RES)
    off = (np.arange(SUB) + .5) / SUB
    la = (S + (np.arange(ny)[:, None] + off).ravel() * RES).astype(np.float32)
    lo = (W + (np.arange(nx)[:, None] + off).ravel() * RES).astype(np.float32)
    LA, LO = np.meshgrid(la, lo, indexing='ij')
    h0 = near(LA, LO) + 1.7
    steps, d = [], FROM
    while d < TO:
        steps.append(d)
        d += max(90, d * .03)
    out = []
    for az in AZS:
        best = np.full(LA.shape, -1e9, np.float32)
        for d in steps:
            a = LA + np.cos(az * D2R) * d / R / D2R
            o = LO + np.sin(az * D2R) * d / (R * np.cos(LA * D2R)) / D2R
            best = np.maximum(best, ((near if d < 35e3 else far)(a, o) - h0) / d - d / (2 * R_EFF))
        ang = np.arctan(best) / D2R
        free = np.clip((SHUT - ang) / (SHUT - OPEN), 0, 1).reshape(ny, SUB, nx, SUB).mean(axis=(1, 3))
        out.append(np.round(free * 100).astype(np.uint8))
        print(f'{az}°: {free.mean() * 100:.0f}% open, {time.time() - t0:.0f}s', flush=True)
    im = np.concatenate(out)
    Image.fromarray(im, 'L').save(ROOT / 'places/horizon.png', optimize=True)
    print(im.shape, (ROOT / 'places/horizon.png').stat().st_size, 'bytes')
    ridge(near, far)


def ridge(near, far):
    g, off = RIDGE, (np.arange(SUB) + .5) / SUB
    la = (S + (g['row'] + np.arange(g['rows'])[:, None] + off).ravel() * RES).astype(np.float32)
    lo = (W + (g['col'] + np.arange(g['cols'])[:, None] + off).ravel() * RES).astype(np.float32)
    LA, LO = np.meshgrid(la, lo, indexing='ij')
    h0, out = near(LA, LO) + 1.7, []
    for az in g['azs']:
        by, hill, d = np.full(LA.shape, -9, np.float32), np.full(LA.shape, -9, np.float32), FROM
        while d < 120e3:
            a = LA + np.cos(az * D2R) * d / R / D2R
            o = LO + np.sin(az * D2R) * d / (R * np.cos(LA * D2R)) / D2R
            q = ((near if d < 35e3 else far)(a, o) - h0) / d - d / (2 * R_EFF)
            if d < g['far']:
                by = np.maximum(by, q)
            else:
                hill = np.maximum(hill, q)
            d += max(90, d * .02)
        ang = np.arctan(hill) / D2R
        ang[(hill <= by) | (ang > g['low'])] = np.nan
        c = ang.reshape(g['rows'], SUB, g['cols'], SUB).swapaxes(1, 2).reshape(g['rows'], g['cols'], -1)
        most = np.isfinite(c).mean(-1) >= .5
        v = np.zeros(most.shape)
        v[most] = np.nanquantile(c[most], .6, axis=-1)          # towns stand lower than the middle of the ground around them
        out.append(np.clip(np.round(v * 10), 0, 255).astype(np.uint8))
    im = np.concatenate(out)
    Image.fromarray(im, 'L').save(ROOT / 'places/ridge.png', optimize=True)
    print('ridge', im.shape, (ROOT / 'places/ridge.png').stat().st_size, 'bytes')


main()
