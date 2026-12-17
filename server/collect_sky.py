"""Checks the forecast against real skies: photos from NOAA's ocean buoy cameras (public domain, six cameras around
the horizon, about one photo an hour) next to what the model said for that sunrise or sunset.

For every buoy and event of the last three days it keeps the photo taken nearest to the best colour (sun ~2.5° below
the horizon), and one line in events.jsonl: the clouds, the light and the score at the buoy and around it, from the
last run before the event ("now") and from the run a day earlier ("day"). NOAA deletes photos after a few days, so it
has to run daily; events already kept are skipped. The photos are rated by eye (labels.json: 0 no coloured clouds,
1 a little, 2 clear, 3 wide and strong), without looking at the score.
Output folder: $REDSKY_OBS, default ../observations. Run: server/.venv/bin/python server/collect_sky.py"""
import datetime as dt
import functools
import io
import json
import os
import pathlib
import time
import urllib.error
import urllib.request

import numpy as np
from PIL import Image

from redsky import ecmwf, grid, score, sun

OUT = pathlib.Path(os.environ.get('REDSKY_OBS', pathlib.Path(__file__).resolve().parent.parent / 'observations'))
NDBC = 'https://www.ndbc.noaa.gov'
BACK_H = 72
ALT_BEST, ALT_MIN, ALT_MAX = -2.5, -5.2, -0.3     # sun height for the photo, degrees
AROUND = [(0, 0)] + [(d, b) for d in (40, 80) for b in range(0, 360, 45)]   # km and bearing: the sky seen from the buoy
UTC = dt.timezone.utc


def web(url):
    with urllib.request.urlopen(url, timeout=60) as r:
        return r.read()


def sun_alt(t, lat, lon):
    d = sun.to_days(t)
    l = sun._ecliptic_longitude(sun._mean_anomaly(d))
    dec, ra = sun._declination(l), sun._right_ascension(l)
    h = sun.RAD * (280.16 + 360.9856235 * d + lon) - ra
    return np.arcsin(np.sin(sun.RAD * lat) * np.sin(dec) + np.cos(sun.RAD * lat) * np.cos(dec) * np.cos(h)) / sun.RAD


def events_of(cam, now):
    """(key, mode, event time) of this buoy's sunrises and sunsets in the last BACK_H hours, at least an hour ago."""
    la, lo = np.array([cam['lat']]), np.array([cam['lng']])
    day = now // 86400 * 86400
    for k in range(-5, 2):
        noon = sun.local_noon(day + k * 86400, lo)
        for mode, t in zip(('sunrise', 'sunset'), sun.rise_set(noon, la, lo)):
            t = float(t[0])
            if np.isfinite(t) and now - BACK_H * 3600 < t < now - 3600:
                yield f"{cam['id']}_{dt.datetime.fromtimestamp(day + k * 86400, UTC):%Y%m%d}_{mode}", mode, t


def photo(cam, t):
    """The photo nearest to the best colour: (time, sun height, image), or None."""
    prefix, la, lo = cam['img'].split('_')[0], cam['lat'], cam['lng']
    hours = int(t // 3600) * 3600
    tries = [(hours + h * 3600 + m * 60) for h in range(-2, 3) for m in (10, 0)]
    tries = [(abs(float(sun_alt(x, la, lo)) - ALT_BEST), x) for x in tries if ALT_MIN <= sun_alt(x, la, lo) <= ALT_MAX]
    for _, x in sorted(tries):
        time.sleep(0.3)
        try:
            raw = web(f'{NDBC}/images/buoycam/{prefix}_{dt.datetime.fromtimestamp(x, UTC):%Y_%m_%d_%H%M}.jpg')
        except (urllib.error.URLError, TimeoutError, ConnectionError):
            continue
        im = Image.open(io.BytesIO(raw)).convert('RGB')
        frames = np.asarray(im.convert('L').crop((0, 0, im.width, im.height // 2)).resize((6, 1), Image.BOX))[0]
        if (frames > 22).sum() >= 3:                # at least three of the six cameras see something
            return x, round(float(sun_alt(x, la, lo)), 2), im.resize((1440, round(im.height * 1440 / im.width)))
    return None


@functools.lru_cache(4)
def field(run, step):
    """Cloud cover 0-1 on the model's 0.1° grid, averaged over 3x3 cells as in demo_globe.py, rows from the south."""
    out = {}
    for L, a in ecmwf._fetch_step(run, step).items():
        a = sum(np.roll(a, (i, k), (0, 1)) for i in (-1, 0, 1) for k in (-1, 0, 1)) / 9
        out[L] = np.concatenate([a, a[:, :1]], axis=1)[::-1]
    return out


@functools.lru_cache(16)
def published(run):
    try:
        ecmwf._get(ecmwf.run_url(run, 36) + '.index', (0, 10))
        return True
    except urllib.error.HTTPError:
        return False


def model(lat, lon, t, before_h):
    """What the newest published run from at least before_h hours ahead of the event said."""
    run = dt.datetime.fromtimestamp((t - before_h * 3600) // 43200 * 43200, UTC)
    while not published(run):
        run -= dt.timedelta(hours=12)
    g = grid_of()
    lead = (t - run.timestamp()) / 3600
    s0 = int(lead // 3 * 3)
    f0, f1, w = field(run, s0), field(run, s0 + 3), (lead - s0) / 3
    d, b = np.array(AROUND, float).T
    la = lat + d * np.cos(b * sun.RAD) / 111.32
    lo = (lon + d * np.sin(b * sun.RAD) / (111.32 * np.cos(lat * sun.RAD)) + 180) % 360 - 180
    pla, plo = grid.sun_line(la, lo, sun.azimuth_deg(np.full(len(la), t), la, lo))
    at = lambda L, y, x: np.clip(grid.sample(f0[L], *g, y, x) * (1 - w) + grid.sample(f1[L], *g, y, x) * w, 0, 1)
    own = {L: at(L, la, lo) for L in score.LAYERS}
    path = {L: at(L, pla, plo) for L in score.LAYERS}
    s = score.score_from(own['low'], own['mid'], own['high'], path)
    r = lambda a: np.round(a, 3).tolist()
    return {'run': f'{run:%Y%m%d%H}', 'score': r(s), 'own': {L: r(own[L]) for L in own}, 'path': {L: r(path[L][0]) for L in path}}


@functools.lru_cache(1)
def grid_of():
    """lat0, lon0 and spacing of field(): the grid is the same in every run."""
    g = ecmwf.grid_info(ecmwf.latest_run())
    res, left = g['jDirectionIncrementInDegrees'], g['longitudeOfFirstGridPointInDegrees']
    return g['latitudeOfFirstGridPointInDegrees'] - (g['Nj'] - 1) * res, left - 360 if left >= 180 else left, res


def main():
    now = time.time()
    (OUT / 'photos').mkdir(parents=True, exist_ok=True)
    log = OUT / 'events.jsonl'
    have = {json.loads(l)['key'] for l in log.read_text().splitlines()} if log.exists() else set()
    cams = [c for c in json.loads(web(NDBC + '/buoycams.php')) if c['img']]
    todo = sorted(((t, key, mode, c) for c in cams for key, mode, t in events_of(c, now) if key not in have), key=lambda x: x[0])
    print(len(cams), 'cameras,', len(todo), 'events not kept yet')
    kept = 0
    with log.open('a') as f:
        for t, key, mode, c in todo:
            p = photo(c, t)
            if not p:
                continue
            x, alt, im = p
            rec = {'key': key, 'id': c['id'], 'lat': c['lat'], 'lon': c['lng'], 'mode': mode, 'event': round(t), 'photo': round(x),
                   'alt': alt, 'now': model(c['lat'], c['lng'], t, 0), 'day': model(c['lat'], c['lng'], t, 24)}
            im.save(OUT / 'photos' / f'{key}.jpg', quality=82)
            f.write(json.dumps(rec, separators=(',', ':')) + '\n')
            f.flush()
            kept += 1
    print('kept', kept)


if __name__ == '__main__':
    main()
