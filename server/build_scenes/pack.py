"""Puts what draw.py drew into skies/ and skies.js."""
import json, re, pathlib, tempfile
from PIL import Image
R = pathlib.Path(__file__).resolve().parents[2]; O = pathlib.Path(tempfile.gettempdir())/'red-sky-scenes'; d = json.loads((O/'scenes.json').read_text()); tot = 0
import numpy as np
TOP = {'burg': .24, 'medit': .24, 'medina': .25, 'bosphorus': .23, 'latin': .24, 'onion': .25, 'city': .24, 'levant': .26, 'siam': .24, 'india': .27, 'savanna': .33}
MOVE = {'pagoda': .13, 'dunes': .50, 'alps': .365, 'forest': .40, 'siam': .20}
HIGH = {'terraces': .470, 'siam': .478}
for k in d:
    p = d[k]['pic']; p[1] = TOP.get(k, p[1]); p[2] = MOVE.get(k, p[2]); m = np.asarray(Image.open(O/f'{k}-m.png').convert('L').resize((1000, 1000))) > 128
    sky = [int(np.argmax(m[:, x])) for x in range(int((p[2]-p[4]*.8)*1000), int((p[2]+p[4]*.8)*1000))]; p[3] = round(float(np.median(sky))/1000 - p[4]*.30, 3); p[3] = HIGH.get(k, p[3])      # about two thirds of the sun above what stands there
    a = R/'skies'/f'{k}.webp'; b = R/'skies'/f'{k}-m.webp'
    Image.open(O/f'{k}.png').convert('RGB').save(a, quality=82, method=6); Image.open(O/f'{k}-m.png').convert('L').convert('RGB').save(b, quality=70, method=6); tot += a.stat().st_size+b.stat().st_size
OLD = {'lake': [.475, .30, .565, .455, .042, .08, .64, .80], 'eilat': [.40, .17, .36, .388, .040, .08, .52, .62], 'beersheva': [.56, .30, .47, .548, .044, .08], 'here': [.555, .30, .47, .540, .044, .08], 'hills': [.5, .31, .54, .488, .044, .08], 'coast': [.5, .17, .63, .488, .044, .08, .51, .60], 'haifa': [.46, .30, .18, .430, .042, .08], 'jerusalem': [.555, .27, .47, .528, .044, .08], 'telaviv': [.5, .25, .88, .488, .042, .08, .51, .58]}
n = lambda x: ('%g' % round(x, 3)).replace('0.', '.', 1) if 0 < x < 1 else '%g' % round(x, 1)
row = lambda l: '[' + ', '.join(n(x) for x in l) + ']'
pics = 'const PICS = {' + ', '.join(f'{k}: {row(v)}' for k, v in {**OLD, **{k: v['pic'] for k, v in d.items()}}.items()) + '};'
t = (R/'skies.js').read_text(); t = re.sub(r'const PICS = \{.*?\};', lambda _: pics, t, count=1)
i = t.index('  const LIGHTS = {'); j = t.index('\n  };', i); L = t[i:j]
L = L.split('\n    /* drawn by')[0].rstrip(',')
new = ',\n    '.join(f'{k}: ' + '{' + ', '.join(f'{a}: [' + ', '.join(row(x) for x in b) + ']' for a, b in v['lights'].items()) + '}' for k, v in d.items())
t = t[:i] + L + ',\n    /* drawn by server/build_scenes */\n    ' + new + t[j:]
(R/'skies.js').write_text(t); print(len(d), tot//1024, 'KB', len(t)//1024, 'KB js')
