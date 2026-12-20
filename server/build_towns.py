"""The outlines of Israel's cities and towns (places/towns-il.json), so that a location gets the name of the town it is in: by the nearest
town centre alone, most of Ramat Gan came out as Bnei Brak. From OpenStreetMap (© OpenStreetMap contributors, ODbL).

Output: [[name, lat, lon, dlat, dlon, dlat, dlon, ...], ...] in 1/10,000 degree, one ring each, to about 80 m. The names are the ones of
search.json. Places inside a regional council (villages, kibbutzim) have no outline: they are named by the nearest one in cells/.
Run after fix_places.py: python3 server/build_towns.py [osm.json]   (the answer of the Overpass API to QUERY; downloaded if not given)
"""
import json
import math
import pathlib
import re
import sys
import urllib.parse
import urllib.request

from fix_places import HEB, PLACES, alike

QUERY = '[out:json][timeout:160];relation["boundary"="administrative"]["admin_level"="8"](29.4,34.2,33.4,35.95);out geom;'
TOLERANCE = 80                                              # metres
sys.setrecursionlimit(20000)


def rings(rel):
    """The outer ways of a relation joined into closed rings of (lat, lon)."""
    ways = [[(p['lat'], p['lon']) for p in m['geometry']] for m in rel['members'] if m['type'] == 'way' and m.get('role') in ('outer', '') and m.get('geometry')]
    while ways:
        r = ways.pop()
        while r[0] != r[-1]:
            for i, w in enumerate(ways):
                if r[-1] in (w[0], w[-1]):
                    r += (w if w[0] == r[-1] else w[::-1])[1:]
                    ways.pop(i)
                    break
            else:
                break
        if r[0] == r[-1] and len(r) > 3:
            yield r


def simpler(p):
    """Douglas-Peucker."""
    (a0, a1), (b0, b1), k = p[0], p[-1], math.cos(math.radians(p[0][0]))
    dx, dy, far, at = (b1 - a1) * k, b0 - a0, 0, 0
    long = math.hypot(dx, dy)
    for i in range(1, len(p) - 1):
        x, y = (p[i][1] - a1) * k, p[i][0] - a0
        d = abs(x * dy - y * dx) / long if long else math.hypot(x, y)
        if d > far:
            far, at = d, i
    return [p[0], p[-1]] if far * 111200 <= TOLERANCE else simpler(p[:at + 1])[:-1] + simpler(p[at:])


def inside(lat, lon, r):
    c = False
    for (a, b), (x, y) in zip(r, r[1:]):
        if (a > lat) != (x > lat) and lon < (y - b) * (lat - a) / (x - a) + b:
            c = not c
    return c


def main():
    if len(sys.argv) > 1:
        data = json.load(open(sys.argv[1], encoding='utf8'))
    else:
        req = urllib.request.Request('https://overpass-api.de/api/interpreter', urllib.parse.urlencode({'data': QUERY}).encode(), {'User-Agent': 'place-names/1.0'})
        data = json.load(urllib.request.urlopen(req, timeout=200))
    usual = json.loads(re.search(r'const USUAL = (\{.*?\})', (PLACES.parent / 'places.js').read_text(encoding='utf8')).group(1))
    rows = [r for r in json.load(open(PLACES / 'search.json', encoding='utf8')) if 29.4 < r[2] < 33.4 and 34.2 < r[3] < 35.95]
    out = []
    for rel in data['elements']:
        name = rel['tags'].get('name:he') or rel['tags'].get('name') or ''
        if not HEB.search(name) or name.startswith('מועצה אזורית'):
            continue
        rs = list(rings(rel))
        ours = sorted((r for r in rows if HEB.search(r[0]) and any(inside(r[2], r[3], q) for q in rs) and (alike(r[0], name) or alike(r[0], name.split(' - ')[0]))), key=lambda r: -r[5])
        shown = usual.get(ours[0][1], ours[0][0]) if ours else re.sub('[־–]', '-', name).replace(' - ', '-')
        if shown != name:
            print(name, '->', shown, '' if ours else '(no such place in search.json)')
        for r in rs:
            h = len(r) // 2
            q = [(round(a * 1e4), round(b * 1e4)) for a, b in (simpler(r[:h + 1])[:-1] + simpler(r[h:]))[:-1]]
            if len(q) > 2:
                out.append([shown, *q[0]] + [v for a, b in zip(q, q[1:]) for v in (b[0] - a[0], b[1] - a[1])])
    (PLACES / 'towns-il.json').write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')), encoding='utf8')
    print(len(out), 'rings of', len({x[0] for x in out}), 'towns,', (PLACES / 'towns-il.json').stat().st_size, 'bytes')


if __name__ == '__main__':
    main()
