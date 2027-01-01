"""Draws the landscapes of skies/ (a drawing and the mask of its sky) from scenes1-3.py, on a Mac (sips turns the SVG into PNG).
   python draw.py scenes1,scenes2,scenes3 [names]      -> OUT: the PNGs, scenes.json, and sheet.png to look at
   python pack.py                                      -> skies/<name>.webp, <name>-m.webp, and PICS and LIGHTS in skies.js"""
import sys, importlib, json, pathlib, tempfile, concurrent.futures as cf
from PIL import Image
out = pathlib.Path(tempfile.gettempdir())/'red-sky-scenes'; out.mkdir(exist_ok=True); mods = sys.argv[1].split(','); only = sys.argv[2].split(',') if len(sys.argv) > 2 else None
fs = [f for m in mods for f in importlib.import_module(m).ALL if not only or f.__name__ in only]
def one(f): s = f(); return s.name, s.save(out)
with cf.ThreadPoolExecutor(4) as ex: got = dict(ex.map(one, fs))
j = out/'scenes.json'; d = json.loads(j.read_text()) if j.exists() else {}; d.update(got); j.write_text(json.dumps(d))
n = len(got); c = 3; sheet = Image.new('RGB', (c*640, -(-n//c)*640))
for i, k in enumerate(got): sheet.paste(Image.open(out/f'{k}.png').convert('RGB').resize((640, 640), Image.LANCZOS), (i % c*640, i//c*640))
sheet.save(out/'sheet.png'); print(out, list(got))
