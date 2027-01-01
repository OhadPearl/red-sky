"""Builds the app's own place names from GeoNames (CC BY 4.0, https://www.geonames.org), so naming a spot and
searching need no outside service.

Output (in places/ at the repo root):
  cells/<la>_<lo>.json  places in each 2-degree square, for naming a spot: [name, lat, lon, kind]
                        kind 0 = town or village, 1 = neighbourhood, 2 = a named spot (hill, park, beach, ruin...)
  search.json           what the search box looks in: [name, latin name, lat, lon, country code, population]
                        towns of 15,000+ worldwide, and every place and spot in Israel (GeoNames keeps it in two files, IL and PS)

Names are in Hebrew where GeoNames has one, else its own (latin) name.
Run: python3 server/build_places.py [folder with cities500.txt, IL.txt, PS.txt; downloaded if missing]
GeoNames changes slowly: run it now and then and commit places/.
"""
import io
import json
import math
import pathlib
import re
import shutil
import sys
import tempfile
import urllib.request
import zipfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'places'
FILES = ['cities500', 'IL', 'PS']          # IL and PS in full: every village, neighbourhood, hill and spring
CELL = 2                                  # degrees
SEARCH_POP = 15000
SPOTS = {'T.MT', 'T.HLL', 'T.PK', 'T.CLF', 'T.BCH', 'L.PRK', 'L.RESN', 'S.ANS', 'S.RUIN', 'S.CAVE', 'H.SPNG'}
HEB = re.compile('[א-ת]')
NIQQUD = re.compile('[֑-ׇ]')    # vowel points, which some names carry


def fetch(folder):
    for f in FILES:
        if not (folder / f'{f}.txt').exists():
            url = f'https://download.geonames.org/export/dump/{f}.zip'
            print('downloading', url)
            with urllib.request.urlopen(url) as r:
                zipfile.ZipFile(io.BytesIO(r.read())).extract(f'{f}.txt', folder)


def hebrew(alts):
    for a in alts.split(','):
        if HEB.search(a):
            return NIQQUD.sub('', a).strip()
    return ''


def main():
    tmp = None
    if len(sys.argv) > 1:
        folder = pathlib.Path(sys.argv[1])
    else:
        folder = pathlib.Path(tmp := tempfile.mkdtemp())
    fetch(folder)
    seen, cells, search = set(), {}, []
    for f in FILES:
        local = f != 'cities500'
        for line in open(folder / f'{f}.txt', encoding='utf8'):
            c = line.rstrip('\n').split('\t')
            gid, name, latin, alts = c[0], c[1], c[2], c[3]
            lat, lon, code, cc = float(c[4]), float(c[5]), c[6] + '.' + c[7], c[8]
            pop = int(c[14] or 0)
            if gid in seen:
                continue
            if code.startswith('P.'):
                if code in ('P.PPLQ', 'P.PPLH', 'P.PPLW'):          # abandoned, historical, destroyed
                    continue
                kind = 1 if code == 'P.PPLX' else 0
            elif local and code in SPOTS:
                kind = 2
            else:
                continue
            if re.search('alestin', (name + latin).lower()) or cc == 'PS' and re.search('filas|filis|diocese', latin.lower()):      # a name that isn't to appear in the app, anywhere in the world
                continue
            he = hebrew(alts)
            if kind == 2 and not he:                                 # spots only where they have a Hebrew name
                continue
            seen.add(gid)
            shown = he or name
            la, lo = round(lat, 4), round(lon, 4)
            key = f'{math.floor(lat / CELL) * CELL}_{math.floor(lon / CELL) * CELL}'
            cells.setdefault(key, []).append([shown, la, lo, kind])
            if local or pop >= SEARCH_POP:
                search.append([shown, latin if latin != shown else '', la, lo, cc, pop])
    for old in ('cells', 'find'):                                    # the maps of the countries (lands/, build_lands.py) stay
        shutil.rmtree(OUT / old, ignore_errors=True)
    (OUT / 'cells').mkdir(parents=True)
    for key, rows in cells.items():
        (OUT / 'cells' / f'{key}.json').write_text(json.dumps(rows, ensure_ascii=False, separators=(',', ':')), encoding='utf8')
    search.sort(key=lambda r: -r[5])
    (OUT / 'search.json').write_text(json.dumps(search, ensure_ascii=False, separators=(',', ':')), encoding='utf8')
    (OUT / 'cells.json').write_text(json.dumps(sorted(cells)), encoding='utf8')   # which squares have any places; then run build_find.py
    print(f'{sum(map(len, cells.values()))} places in {len(cells)} squares, {len(search)} in search')
    if tmp:
        shutil.rmtree(tmp)


if __name__ == '__main__':
    main()
