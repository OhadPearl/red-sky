"""Corrects and completes the Israeli names that build_places.py takes from GeoNames, where some are cut short
("בני יהוד"), ancient or missing, by the localities of OpenStreetMap (© OpenStreetMap contributors, ODbL).

It also gives the world's well-known cities their usual Hebrew names in cells/.
Run after build_places.py: python3 server/fix_places.py [osm.json]
osm.json is the answer of the Overpass API to QUERY; downloaded if not given. Changes places/search.json and places/cells/.
Running it again changes nothing.
"""
import difflib
import json
import math
import pathlib
import re
import sys
import urllib.parse
import urllib.request

PLACES = pathlib.Path(__file__).resolve().parent.parent / 'places'
QUERY = '[out:json][timeout:120];node["place"]["name"](29.4,34.2,33.4,35.95);out body;'
# kind of place: [how far GeoNames may have put it (km), weight in the search when the population isn't known, kind in cells/]
KINDS = {'city': (6, 50000, 0), 'town': (4, 10000, 0), 'village': (3, 800, 0), 'hamlet': (2, 200, 0), 'isolated_dwelling': (1.5, 60, 0), 'farm': (1.5, 60, 0),
         'suburb': (2, 100, 1), 'quarter': (1.5, 80, 1), 'neighbourhood': (1.2, 60, 1)}
HEB, NIQQUD = re.compile('[א-ת]'), re.compile('[\u0591-\u05bd\u05bf-\u05c7]')


def fold(s):
    return re.sub(r'\s+', ' ', re.sub('[-\u05be–,]', ' ', re.sub('[\'"`’‘׳״.]', '', NIQQUD.sub('', s)))).strip()


bare = lambda s: re.sub('[יו ]', '', fold(s))          # spelt with or without yod and vav
km = lambda a, b, c, d: math.hypot((a - c) * 111.2, (b - d) * 111.2 * math.cos(math.radians(a)))


# a hill, a spring or a ruin beside a village is another place, however much the rest of the name is the same
SPOT = re.compile('^(הר|תל|עין|גבעת|גבעה|חוף|נחל|שמורת|גן לאומי|גן לאמי|חרבת|חורבת|ח|הרי|מערת|פארק|יער|מצפה|בקעת|מעין|מעיין|קבר|בריכת|רמת) ')


def alike(a, b):
    sa, sb = SPOT.match(fold(a)), SPOT.match(fold(b))
    if (sa and sa.group(1)) != (sb and sb.group(1)):
        return False
    a, b = bare(a), bare(b)
    return bool(a and b) and (a == b or difflib.SequenceMatcher(None, a, b).ratio() >= 0.8)


def closest(lat, lon, x1, y1, x2, y2):
    k = math.cos(math.radians(lat))
    dx, dy = (x2 - x1) * k, y2 - y1
    f = max(0, min(1, ((lon - x1) * k * dx + (lat - y1) * dy) / (dx * dx + dy * dy or 1)))
    return y1 + f * (y2 - y1), x1 + f * (x2 - x1)


def israel():
    js = (PLACES.parent / 'places.js').read_text(encoding='utf8')
    v = [float(x) for x in re.search(r'IL_LINE = \[(.*?)\]', js).group(1).split(',')]
    ring = list(zip(v[::2], v[1::2]))

    def inside(lat, lon, slack=0):
        c = False
        for (x1, y1), (x2, y2) in zip(ring, ring[1:] + ring[:1]):
            if (y1 > lat) != (y2 > lat) and lon < (x2 - x1) * (lat - y1) / (y2 - y1) + x1:
                c = not c
            if slack and km(lat, lon, *closest(lat, lon, x1, y1, x2, y2)) < slack:
                return True
        return c
    return inside


def main():
    if len(sys.argv) > 1:
        data = json.load(open(sys.argv[1], encoding='utf8'))
    else:
        req = urllib.request.Request('https://overpass-api.de/api/interpreter', urllib.parse.urlencode({'data': QUERY}).encode(), {'User-Agent': 'place-names/1.0'})
        data = json.load(urllib.request.urlopen(req, timeout=180))
    inside, rows = israel(), json.load(open(PLACES / 'search.json', encoding='utf8'))
    cells = {}

    def cell(lat, lon):
        key = f'{math.floor(lat / 2) * 2}_{math.floor(lon / 2) * 2}'
        if key not in cells:
            f = PLACES / 'cells' / f'{key}.json'
            cells[key] = json.load(open(f, encoding='utf8')) if f.exists() else []
        return cells[key]

    local = [r for r in rows if r[4] in ('IL', 'PS')]
    renamed, added, used, todo = [], [], set(), []
    order = list(KINDS)
    for e in data['elements']:
        t, lat, lon = e['tags'], round(e['lat'], 4), round(e['lon'], 4)
        name = t.get('name:he') or t['name']
        if t['place'] not in KINDS or not HEB.search(name):
            continue
        name = re.split(r'\s*[;/]\s*', NIQQUD.sub('', name).replace('\u05be', '-'))[0].strip()
        near = sorted((km(lat, lon, r[2], r[3]), i) for i, r in enumerate(local) if abs(r[2] - lat) < .06 and abs(r[3] - lon) < .07)
        # Israel by its outline (which is coarse: a place whose own name is in Hebrew may lie up to 4 km outside it), the West Bank and Gaza by their extent; beyond them (None) names are corrected but nothing is added
        cc = 'IL' if inside(lat, lon, 4 if HEB.search(t['name']) else 0) else next((local[i][4] for d, i in near if d < 6), None) if 31.2 < lat < 32.56 and lon < 35.56 else None
        todo.append((order.index(t['place']), e['id'], name, t.get('name:en', ''), lat, lon, cc, int(re.sub(r'\D', '', t.get('population', '')) or 0), near, *KINDS[t['place']]))
    todo.sort(key=lambda x: x[:2])
    latin = lambda a: re.sub('[^a-z]', '', a.lower())
    # the same name first, then the same name in English, then nearly the same name: so that a place never takes its neighbour's row
    tests = [lambda r, n, en: r[0] == n, lambda r, n, en: bare(r[0]) == bare(n) and alike(r[0], n), lambda r, n, en: bool(en) and latin(r[1]) == latin(en) and bool(latin(en)), lambda r, n, en: alike(r[0], n)]
    found = {}
    for test in tests:
        for x in todo:
            if x[1] in found:
                continue
            hit = next((i for d, i in x[8] if d < x[9] and i not in used and test(local[i], x[2], x[3])), None)
            if hit is not None:
                found[x[1]] = hit
                used.add(hit)
    for _, oid, name, en, lat, lon, cc, pop, near, far, weight, kind in todo:
        was = None
        if oid in found:
            r = local[found[oid]]
            was = r[0]
            if r[0] != name:
                renamed.append(f'{r[0]} -> {name}')
            r[0], r[5] = name, r[5] or pop or weight
        elif cc is None or any(d < far and bare(local[i][0]) == bare(name) for d, i in near):      # mapped twice
            continue
        else:
            rows.append([name, en, lat, lon, cc, pop or weight])
            added.append(name)
        c = cell(lat, lon)
        m = next((x for x in c if km(lat, lon, x[1], x[2]) < far and x[0] == name), None) or next((x for x in c if was and x[0] == was and km(lat, lon, x[1], x[2]) < far), None) or next((x for x in c if km(lat, lon, x[1], x[2]) < far and x[3] < 2 and alike(x[0], name)), None)
        if m:
            m[0] = name
        else:
            c.append([name, lat, lon, kind])
    # the usual names of well-known cities (USUAL in places.js), for naming a spot on the map; the search applies them itself
    usual = json.loads(re.search(r"USUAL = (\{.*?\});", (PLACES.parent / 'places.js').read_text(encoding='utf8')).group(1))
    for r in sorted(rows, key=lambda r: -r[5]):
        he = usual.pop(r[1] or r[0], None)
        for x in cell(r[2], r[3]) if he else ():
            if x[1:3] == r[2:4] and x[3] == 0:
                x[0] = he
    rows.sort(key=lambda r: -r[5])
    dump = lambda f, v: f.write_text(json.dumps(v, ensure_ascii=False, separators=(',', ':')), encoding='utf8')
    dump(PLACES / 'search.json', rows)
    for key, v in cells.items():
        dump(PLACES / 'cells' / f'{key}.json', v)
    names = set(json.load(open(PLACES / 'cells.json', encoding='utf8'))) | set(cells)
    dump(PLACES / 'cells.json', sorted(names))
    print(len(renamed), 'renamed,', len(added), 'added')
    print('; '.join(renamed[:60]))
    print('; '.join(added[:60]))


if __name__ == '__main__':
    main()
