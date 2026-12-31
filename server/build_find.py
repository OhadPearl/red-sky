"""Builds places/find/: every town and village of the place list (places/cells, from build_places.py) for the search box, so that
small places abroad are found too, and in Hebrew letters also when the list has only their local name (סנטה תרזה: Santa Teresa).

A place is filed under the first two consonants of its sound (or the only one): places/find/<xy>.json with [name, lat, lon, its English name if the first is in Hebrew]. The sound is made by
sound() here and by the same function in places.js: the two must agree (python3 server/build_find.py --check prints samples).
What search.json already has is left out. Run after build_places.py and build_english.py: python3 server/build_find.py
"""
import json
import pathlib
import re
import shutil
import sys
import unicodedata

OUT = pathlib.Path(__file__).resolve().parent.parent / 'places'
HEB = re.compile('[א-ת]')
HE = {'ב': 'b', 'ג': 'g', 'ד': 'd', 'ז': 's', 'ח': 'k', 'ט': 't', 'כ': 'k', 'ך': 'k', 'ל': 'l', 'מ': 'm', 'ם': 'm', 'נ': 'n', 'ן': 'n', 'ס': 's',
      'פ': 'p', 'ף': 'p', 'צ': 's', 'ץ': 's', 'ק': 'k', 'ר': 'r', 'ש': 's', 'ת': 't'}
LA = {'b': 'b', 'v': 'b', 'c': 'k', 'd': 'd', 'f': 'p', 'g': 'g', 'j': 'g', 'k': 'k', 'l': 'l', 'm': 'm', 'n': 'n', 'p': 'p', 'q': 'k', 'r': 'r', 's': 's', 't': 't', 'z': 's'}
SMALL = {'san', 'santa', 'el', 'la', 'los', 'las', 'le', 'les', 'al', 'the', 'ko', 'koh', 'ban', 'puerto', 'playa', 'saint', 'sankt', 'st', 'sao', 'mount', 'port'}


def fold(s):      # as fold() in places.js
    s = ''.join(' ' if c == '\u05be' else c for c in unicodedata.normalize('NFD', s.lower()) if not re.match('[\u0300-\u036f\u0591-\u05bd\u05bf-\u05c7]', c))
    s = re.sub('[\'"`’‘׳״.]', '', s)
    return re.sub(r'\s+', ' ', re.sub('[-–,]', ' ', s)).strip()


def sound(s):
    if HEB.search(s):
        s = ''.join(HE.get(c, c if c == ' ' else '') for c in s.replace('וו', 'ב'))
    else:
        for a, b in (('sch', 's'), ('sh', 's'), ('ch', 's'), ('tz', 's'), ('ts', 's'), ('ph', 'p'), ('x', 'ks')):
            s = s.replace(a, b)
        s = re.sub('c(?=[eiy])', 's', s)
        s = ''.join(LA.get(c, c if c == ' ' else '') for c in s)
    return re.sub(r' +', ' ', re.sub(r'([a-z])\1+', r'\1', s)).strip()


def main():
    if '--check' in sys.argv:
        for n in ('Santa Teresa', 'סנטה תרזה', 'סנתה תרזה', 'Tamarindo', 'טמרינדו', 'Monteverde', 'מונטוורדה', 'Koh Tao', 'קו טאו', 'Zermatt', 'צרמט', 'Saint-Étienne', 'Chamonix', "שאמוני", 'Jericoacoara', "ג'ריקואקוארה"):
            print(json.dumps([n, sound(fold(n))], ensure_ascii=False))
        return
    have = {}
    for r in json.loads((OUT / 'search.json').read_text('utf8')):
        have.setdefault(r[0], []).append((r[2], r[3]))
    shards, n = {}, 0
    for f in sorted((OUT / 'cells').glob('*.json')):
        for name, lat, lon, kind, *en in json.loads(f.read_text('utf8')):
            if kind or any(abs(a - lat) < .1 and abs(b - lon) < .1 for a, b in have.get(name, ())):
                continue
            en, keys = en[0] if en else '', set()
            for words in (fold(x).split(' ') for x in (name, en) if x):
                keys.add(sound(' '.join(words)).replace(' ', '')[:2])
                if len(words) > 1 and words[0] in SMALL:      # Koh Tao is found by Tao too
                    keys.add(sound(' '.join(words[1:])).replace(' ', '')[:2])
            n += 1
            for k in keys:
                if k:
                    shards.setdefault(k, []).append([name, round(lat, 3), round(lon, 3)] + ([en] if en else []))
    shutil.rmtree(OUT / 'find', ignore_errors=True)
    (OUT / 'find').mkdir()
    for k, rows in shards.items():
        (OUT / 'find' / f'{k}.json').write_text(json.dumps(rows, ensure_ascii=False, separators=(',', ':')), encoding='utf8')
    big = sorted(((OUT / 'find' / f'{k}.json').stat().st_size, k) for k in shards)
    print(n, 'places in', len(shards), 'files,', sum(b for b, _ in big) // 1000, 'KB, the largest', big[-3:])


if __name__ == '__main__':
    main()
