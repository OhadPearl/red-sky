"""The map behind the first screen, one small file for each country: places/lands/<id>.json, with an index and a table of time zones.

  python3 -I server/build_lands.py <folder with the Natural Earth files>

The files (public domain, https://github.com/nvkelso/natural-earth-vector, geojson/): ne_10m_admin_0_countries, ne_50m_lakes,
ne_10m_populated_places.

The map can be dragged from one country to the next, so a border is the same line in the files of both its countries: made simpler once,
as fine as the smaller of the two needs, and with the same steps (q) everywhere.
A country whose parts lie far from each other (Portugal and the Azores) has a file for each: PT, PT1, ...
A land file: q (units in a degree), b (south, north, west, east: what has to fit in the picture), a (the lines, each as x, y and then steps),
r (the outlines of the country as numbers of lines, ~n backwards), o (the lines to draw: not where the source is cut at 180 degrees), i (those of them that are inside the country: Gaza's),
w (lakes, each as its number in the world and its line), t (towns: lat, lon and the names in NAMES' order, '' where it is as in English).
world.json is the same for the whole world at once, for the map seen from afar: rougher, and with the large cities (the largest first; n: how many
of them are the very largest; c: the country of each). Israel's are in index.html."""
import json
import math
import os
import sys

SRC = sys.argv[1]
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'places', 'lands')
NAMES = ['he', 'en', 'es', 'fr', 'de', 'it', 'pt', 'ru']
# the room for the country in the picture on a phone, and the largest and smallest scale (lands.js); the steps in a degree; no line is rougher than this
PHONE, KMIN, KMAX, Q, ROUGH = (335, 430), 13, 260, 1000, .02
# the whole world: drawn up to this scale (FAR in lands.js), so fine and with these steps; cities up to this rank
FAR, FAR_TOL, FAR_Q, FAR_RANK = 20, .05, 100, 4
SAME = {'Somaliland': 'SO', 'Northern Cyprus': 'CY', 'Cyprus No Mans Area': 'CY', 'Dhekelia Sovereign Base Area': 'CY', 'Akrotiri Sovereign Base Area': 'CY', 'Siachen Glacier': 'IN',
        'US Naval Base Guantanamo Bay': 'CU', 'Baykonur Cosmodrome': 'KZ', 'Brazilian Island': 'BR', 'Southern Patagonian Ice Field': 'AR', 'Bir Tawil': 'SD', 'Kosovo': 'XK'}
STRIP = (34.35, 31.42)      # a point in the Gaza Strip: its outline is drawn whole, also where it is inside the country
TOWN_OF = {'Laascaanood': 'SO', 'Ceerigaabo': 'SO', 'Boorama': 'SO', 'Burco': 'SO', 'Maydh': 'SO', 'Berbera': 'SO', 'Hargeisa': 'SO', 'Kyrenia': 'CY', 'Famagusta': 'CY', 'Prizren': 'XK', 'Pec': 'XK', 'Pristina': 'XK'}


def read(name):
    return json.load(open(os.path.join(SRC, name + '.geojson'), encoding='utf8'))['features']


def props(f):
    return {k.upper(): v for k, v in f['properties'].items()}


def polys(g):
    return g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]


def inside(ring, x, y):
    c = False
    for (x0, y0), (x1, y1) in zip(ring, ring[1:] + ring[:1]):
        if (y0 > y) != (y1 > y) and x < (x1 - x0) * (y - y0) / (y1 - y0) + x0:
            c = not c
    return c


def area(ring):
    return abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(ring, ring[1:] + ring[:1]))) / 2


class World:
    """One of the files as lines that neighbours share: each border is there once, so that both sides keep to it when it is made simpler."""

    def __init__(self, name):
        self.polys = []                      # (owner, [rings]); a ring without its repeated end
        for f in read(name):
            p = props(f)
            cc = SAME.get(p['ADMIN']) or (p['ISO_A2'] if len(p['ISO_A2'] or '') == 2 and p['ISO_A2'] != '-99' else p['ISO_A2_EH'])
            if cc in (None, '-99') or len(cc) != 2:
                continue
            cc = {'PS': 'IL'}.get(cc, cc)    # one country on all the maps; the only line inside it is around the Gaza Strip (STRIP)
            for rings in polys(f['geometry']):
                rings = [[(round(x, 6), round(y, 6)) for x, y, *_ in r[:-1]] for r in rings]
                # as in the list of places (GeoNames), and by most of the world
                own = 'UA' if cc == 'RU' and inside(rings[0], 34.2, 45.2) else cc
                self.polys.append((own, rings))
        near = {}
        for _, rings in self.polys:
            for r in rings:
                for i, v in enumerate(r):
                    near.setdefault(v, set()).update((r[i - 1], r[(i + 1) % len(r)]))
        self.arcs, self.owners, ids = [], [], {}
        self.rings = []                      # for each polygon, its rings as (arc, backwards)
        for own, rings in self.polys:
            mine = []
            for r in rings:
                cut = [i for i, v in enumerate(r) if len(near[v]) != 2]
                if not cut:
                    k = r.index(min(r))
                    parts = [r[k:] + r[:k + 1]]
                else:
                    r = r[cut[0]:] + r[:cut[0]]
                    cut = [i - cut[0] for i in cut] + [len(r)]
                    parts = [(r + r[:1])[a:b + 1] for a, b in zip(cut, cut[1:])]
                line = []
                for p in parts:
                    back = tuple(reversed(p)) in ids
                    key = tuple(reversed(p)) if back else tuple(p)
                    if key not in ids:
                        ids[key] = len(self.arcs)
                        self.arcs.append(list(key))
                        self.owners.append([])
                    self.owners[ids[key]].append(own)
                    line.append((ids[key], back))
                mine.append(line)
            self.rings.append(mine)
        print(name, len(self.polys), 'polygons', len(self.arcs), 'lines', sum(len(o) > 1 for o in self.owners), 'of them borders')


def simple(p, tol):
    """Douglas-Peucker."""
    keep, todo = [False] * len(p), [(0, len(p) - 1)]
    keep[0] = keep[-1] = True
    while todo:
        a, b = todo.pop()
        (ax, ay), (bx, by) = p[a], p[b]
        dx, dy = bx - ax, by - ay
        n, far, at = dx * dx + dy * dy, tol * tol, 0
        for i in range(a + 1, b):
            px, py = p[i][0] - ax, p[i][1] - ay
            t = max(0, min(1, (px * dx + py * dy) / n)) if n else 0
            d = (px - t * dx) ** 2 + (py - t * dy) ** 2
            if d > far:
                far, at = d, i
        if at:
            keep[at] = True
            todo += [(a, at), (at, b)]
    return [v for v, k in zip(p, keep) if k]


def turn(x, mid):
    """A longitude as near as can be to another: the map doesn't end at 180."""
    return x - 360 * round((x - mid) / 360)


def clusters(world, cc):
    """A country's polygons, those far from the rest apart; the largest first. [(numbers of polygons, middle longitude)]"""
    l = sorted(((area(r[0]) * math.cos(math.radians(r[0][0][1])), i) for i, (o, r) in enumerate(world.polys) if o == cc), reverse=True)
    left, out = [i for _, i in l], []
    pts = {i: world.polys[i][1][0][::max(1, len(world.polys[i][1][0]) // 60)] for i in left}
    while left:
        group, todo = [left[0]], [left.pop(0)]
        while todo:
            a = pts[todo.pop()]
            for i in list(left):
                if min(math.hypot(turn(x - u, 0) * math.cos(math.radians(y)), y - v) for x, y in a for u, v in pts[i]) < 2:
                    left.remove(i)
                    group.append(i)
                    todo.append(i)
        ring = world.polys[group[0]][1][0]
        out.append((group, sum(x for x, _ in ring) / len(ring)))
    return out


def extent(world, group, mid, least=0.):
    big = max(area(world.polys[i][1][0]) for i in group)
    v = [(turn(x, mid), y) for i in group if area(world.polys[i][1][0]) >= least * big for x, y in world.polys[i][1][0]]
    return [min(y for _, y in v), max(y for _, y in v), min(x for x, _ in v), max(x for x, _ in v)]


def scale(box, room):
    c = math.cos(math.radians((box[0] + box[1]) / 2))
    return min(room[0] / max(1e-6, (box[3] - box[2]) * c), room[1] / max(1e-6, box[1] - box[0]))


def size(ring, k):
    xs, ys = [x for x, _ in ring], [y for _, y in ring]
    return max((max(xs) - min(xs)) * math.cos(math.radians(ys[0])), max(ys) - min(ys)) * k


def steps(points, shift=0, q=Q):
    """A line as whole steps of 1/q degree."""
    p = [(round((x + shift) * q), round(y * q)) for x, y in points]
    p = p[:1] + [b for a, b in zip(p, p[1:]) if a != b]
    return [n for i, (x, y) in enumerate(p) for n in ((x - p[i - 1][0], y - p[i - 1][1]) if i else (x, y))]


def eased(points, tol):
    c = math.cos(math.radians(sum(y for _, y in points) / len(points)))
    return [(x / c, y) for x, y in simple([(x * c, y) for x, y in points], tol)]


def draw(world, group, mid, lakes, k, fine):
    """The file of one country, without its towns and its box."""
    lines, number = [], {}
    shift = {i: 360 * round((mid - sum(x for x, _ in world.polys[i][1][0]) / len(world.polys[i][1][0])) / 360) for i in group}

    def line(a, by):
        if (a, by) not in number:
            number[(a, by)] = len(lines)
            lines.append(steps(fine[a], by))
        return number[(a, by)]

    # the rings as lines with a direction; a line that two parts of the country share, each in its own direction, is inside it
    large = max(group, key=lambda i: size(world.polys[i][1][0], k))      # the smallest countries are a dot, and it stays
    parts = [(a, back, shift[i]) for i in group for j, (pts, ring) in enumerate(zip(world.polys[i][1], world.rings[i])) if size(pts, k) >= (4 if j else .7) or i == large and not j for a, back in ring]
    have = set(parts)
    parts = [x for x in parts if (x[0], not x[1], x[2]) not in have]
    ends = lambda x: (world.arcs[x[0]][-1], world.arcs[x[0]][0]) if x[1] else (world.arcs[x[0]][0], world.arcs[x[0]][-1])
    begin = {}
    for x in parts:
        begin.setdefault((ends(x)[0], x[2]), []).append(x)
    rings, left = [], list(parts)
    used = set()
    for x in left:
        if x in used:
            continue
        ring, first = [x], ends(x)[0]
        used.add(x)
        while ends(ring[-1])[1] != first:
            more = [y for y in begin.get((ends(ring[-1])[1], x[2]), []) if y not in used]
            if not more:
                print('  open', ring[0], len(ring))
                break
            ring.append(more[0])
            used.add(more[0])
        rings.append(ring)
    r = [[~line(a, by) if back else line(a, by) for a, back, by in ring] for ring in rings]
    o = {number[(a, by)] for a, _, by in parts if not all(abs(x) == 180 for x, _ in world.arcs[a])}
    inner = sorted({line(a, shift[i]) for i in group if inside(world.polys[i][1][0], *STRIP) for a, back in world.rings[i][0] if (a, not back, shift[i]) in have})
    o = sorted(o.union(inner))
    water, full = [], [f(v) for v in zip(*[p for i in group for p in world.polys[i][1][0]]) for f in (min, max)]
    for n, l in enumerate(lakes):
        xs, ys = [x for x, _ in l], [y for _, y in l]
        if size(l, k) >= 9 and max(ys) > full[2] and min(ys) < full[3] and any(min(xs) < full[1] - by and max(xs) > full[0] - by for by in (0,)):
            by = 360 * round((mid - sum(xs) / len(xs)) / 360)
            lines.append(steps(l, by))
            water.append([n, len(lines) - 1])
    return {'q': Q, 'a': lines, 'r': r, 'o': o, 'w': water, **({'i': inner} if inner else {})}


def names(p):
    en = p['NAME_EN'] or p['NAME']
    return [p['NAME_' + n.upper()] or en if n in ('he', 'en') else ('' if (p['NAME_' + n.upper()] or en) == en else p['NAME_' + n.upper()]) for n in NAMES]


def afar(world, lakes, towns):
    """The whole world in one file."""
    best = {}
    for i, (o, rings) in enumerate(world.polys):
        if o != 'AQ' and (o not in best or area(rings[0]) > area(world.polys[best[o]][1][0])):
            best[o] = i
    lines, number, r, o = [], {}, [], []

    def line(a):
        if a not in number:
            number[a] = len(lines)
            lines.append(steps(eased(world.arcs[a], FAR_TOL), 0, FAR_Q))
        return number[a]

    for i, (own, rings) in enumerate(world.polys):
        for j, (pts, ring) in enumerate(zip(rings, world.rings[i])):
            if own == 'AQ' or size(pts, FAR) < (6 if j else 3) and not (best[own] == i and not j):
                continue
            new = [~line(a) if back else line(a) for a, back in ring]
            if sum(len(lines[~k if k < 0 else k]) // 2 - 1 for k in new) > 2:
                r.append(new)
                o += [number[a] for a, _ in ring if not all(abs(x) == 180 for x, _ in world.arcs[a]) and not (len(world.owners[a]) == 2 and len(set(world.owners[a])) == 1)]
    w = []
    for n, l in enumerate(lakes):
        if size(l, FAR) >= 12:
            lines.append(steps(eased(l, FAR_TOL), 0, FAR_Q))
            w.append([n, len(lines) - 1])
    t = sorted((t[1], t[2], t[3], t[4], t[5], cc) for cc, l in towns.items() if cc not in ('IL', 'PS', 'AQ') for t in l if t[1] <= FAR_RANK)
    return {'q': FAR_Q, 'a': lines, 'r': r, 'o': sorted(set(o)), 'w': w, 'n': sum(x[0] == 0 for x in t), 'c': ' '.join(x[5] if len(x[5]) == 2 else '--' for x in t), 't': [[round(x[2], 2), round(x[3], 2)] + x[4] for x in t]}


def main():
    world = World('ne_10m_admin_0_countries')
    lakes = [eased([tuple(v[:2]) for v in p[0]], .008) for f in read('ne_50m_lakes') for p in polys(f['geometry'])]
    towns = {}
    for f in read('ne_10m_populated_places'):
        p = props(f)
        if 'alestin' in p['NAME_EN'] + p['NAME']:      # not to appear in the app (as in build_places.py)
            continue
        cc = TOWN_OF.get(p['NAME'], p['ISO_A2'])
        towns.setdefault(cc, []).append((0 if p['ADM0CAP'] else 1, p['SCALERANK'], -p['POP_MAX'], p['LATITUDE'], p['LONGITUDE'], names(p)))
    everyone = [t for l in towns.values() for t in l]
    listed = [r for r in json.load(open(os.path.join(ROOT, 'places', 'search.json'), encoding='utf8')) if r[5] > 0]
    os.makedirs(OUT, exist_ok=True)
    for f in os.listdir(OUT):
        os.remove(os.path.join(OUT, f))
    # every country and its parts, and how large it is drawn; then each line, as fine as the country that is drawn larger needs it
    lands, tol = [], [ROUGH] * len(world.arcs)
    for cc in sorted({o for o, _ in world.polys} - {'AQ'}):
        for g, (group, mid) in enumerate(clusters(world, cc)):
            full = extent(world, group, mid)
            near = lambda la, lo, by=.15: full[0] - by < la < full[1] + by and full[2] - by < turn(lo, mid) < full[3] + by
            if g and not any(near(r[2], r[3]) for r in listed):
                continue                     # nobody lives there
            box = extent(world, group, mid, .01)
            k = max(KMIN, min(KMAX, scale(box, PHONE)))
            lands.append((cc, g, group, mid, full, box, k))
            for i in group:
                for ring in world.rings[i]:
                    for a, _ in ring:
                        tol[a] = min(tol[a], .5 / k)
    fine = [eased(p, t) for p, t in zip(world.arcs, tol)]
    index, total, count = [], 0, {}
    for cc, g, group, mid, full, box, k in lands:
        near = lambda la, lo, by=.05: full[0] - by < la < full[1] + by and full[2] - by < turn(lo, mid) < full[3] + by
        land, c = draw(world, group, mid, lakes, k, fine), math.cos(math.radians((box[0] + box[1]) / 2))
        land['b'] = [round(v, 3) for v in box]
        # the towns: the capital, then by rank, each with room around it; the closer ones show where the map came from a smaller country
        mine = sorted(t for t in everyone if near(t[3], t[4]) and t in towns.get(cc, [])) or sorted(t for t in everyone if near(t[3], t[4]) and t[5][0] and g)
        out = []
        for gap in (52, 34, 12):
            for t in mine:
                if len(out) < 70 and t not in out and all(math.hypot(turn(t[4] - o[4], 0) * c, t[3] - o[3]) * k > gap for o in out):
                    out.append(t)
        land['t'] = [] if cc == 'IL' else [[round(t[3], 3), round(turn(t[4], mid), 3)] + t[5] for t in out]      # Israel's are in index.html
        n = count[cc] = count.get(cc, -1) + 1
        name = cc + (str(n) if n else '')
        s = json.dumps(land, ensure_ascii=False, separators=(',', ':'))
        open(os.path.join(OUT, name + '.json'), 'w', encoding='utf8').write(s)
        total += len(s.encode())
        index.append([name] + [round(v, 2) for v in (full[0], full[1], full[2], full[3])])
    il = [[round(v, 3) for x, y in simple(r[0], .004) for v in (x, y)] for o, r in world.polys if o == 'IL' and area(r[0]) > 1e-4]
    # the time zones: the country and the city each is named after, for whoever didn't let the app know where they are
    zones, lines = {}, [l.rstrip('\n').split('\t') for l in open('/usr/share/zoneinfo/zone.tab') if l[0] != '#']
    for cc, at, tz, *_ in lines:
        if cc in ('IL', 'PS', 'AQ'):
            continue
        k = max(at.rfind('+'), at.rfind('-'))
        la, lo = [(-1 if s[0] == '-' else 1) * (int(s[1:len(s) - m]) + int(s[len(s) - m:][:2]) / 60) for s, m in ((at[:k], 2 if k == 5 else 4), (at[k:], 2 if len(at) - k == 6 else 4))]
        best = min(everyone, key=lambda t: math.hypot(turn(t[4] - lo, 0) * math.cos(math.radians(la)), t[3] - la) + .03 * t[1])
        if math.hypot(turn(best[4] - lo, 0) * math.cos(math.radians(la)), best[3] - la) > 1:
            best = (0, 0, 0, la, lo, [tz.split('/')[-1].replace('_', ' ')] * 2 + [''] * 6)
        zones[tz] = [round(best[3], 3), round(best[4], 3)] + best[5]
    for l in open('/usr/share/zoneinfo/tzdata.zi'):      # the older names, which browsers still give
        if l[0] == 'L':
            _, to, old = l.split()
            if to in zones and '/' in old and old not in zones:
                zones[old] = to
    for name, x in (('index', {'il': il, 'l': index}), ('zones', zones), ('world', afar(world, lakes, towns))):
        s = json.dumps(x, ensure_ascii=False, separators=(',', ':'))
        open(os.path.join(OUT, name + '.json'), 'w', encoding='utf8').write(s)
        print(name, len(s.encode()))
    print(len(index), 'maps', total // 1024, 'KB')


main()
