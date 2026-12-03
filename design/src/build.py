# Builds design/kit.html from the app's index.html: copies its stylesheet, markup and icons, and inlines images.
# Run from anywhere: python3 design/src/build.py
import base64, datetime, json, pathlib, re

SRC = pathlib.Path(__file__).resolve().parent
ROOT = SRC.parent.parent
app = (ROOT / 'index.html').read_text(encoding='utf-8')
tpl = (SRC / 'kit.template.html').read_text(encoding='utf-8')

def data_uri(p, mime):
    return f'data:{mime};base64,' + base64.b64encode(p.read_bytes()).decode()

css = re.search(r'<style>\n(.*?)</style>', app, re.S).group(1)

def tokens(block):
    return dict(re.findall(r'(--[a-z-]+):([^;}]+)', block))
light = tokens(re.search(r':root\{(.*?)\n\}', css, re.S).group(1))
dark = tokens(re.search(r':root\[data-theme="dark"\]\{(.*?)\}', css, re.S).group(1))

def between(start, end):
    i = app.index(start); j = app.index(end, i)
    return app[i:j]

side = between('<div class="side">', '<div class="panel glass" id="layersPanel"')
side = side.strip()
side = side.replace('id="layersBtn" aria-expanded="false"', 'id="layersBtn" aria-expanded="true"')
side = side.replace('<span class="badge" id="badge" hidden></span>', '<span class="badge" id="badge">42%</span>')
side = side.replace('<span class="dot" id="favDot" hidden></span>', '<span class="dot" id="favDot"></span>')

form = between('<form class="search glass"', '</form>') + '</form>'
search_empty = form
search_full = (form.replace('placeholder="חיפוש מקום"', 'placeholder="חיפוש מקום" value="מועצה אזורית גוש עציון"')
                   .replace('<span class="spin" id="topSpin"></span>', '')
                   .replace(' hidden>×', '>×'))

svg = lambda name: re.search(name, app, re.S).group(0)
ic_search = svg(r'<svg viewBox="0 0 24 24"[^>]*><circle cx="11" cy="11" r="6.5"/>.*?</svg>')
ic_layers = svg(r'<svg viewBox="0 0 24 24"[^>]*><path d="M12 3l9 5-9 5-9-5z"/>.*?</svg>')
ic_point = svg(r'<svg viewBox="0 0 24 24"[^>]*><path d="M12 21s-6\.5.*?</svg>')
ic_star = svg(r'<svg viewBox="0 0 24 24"[^>]*stroke-width="1\.8"[^>]*><path d="M12 3\.5l2\.6.*?</svg>')
ic_star2 = svg(r'<svg viewBox="0 0 24 24"[^>]*stroke-width="2"[^>]*><path d="M12 3\.5l2\.6.*?</svg>')
ic_locate = svg(r'<svg viewBox="0 0 24 24"[^>]*><circle cx="12" cy="12" r="4"/>.*?</svg>')
ic_share = svg(r'<svg viewBox="0 0 24 24"[^>]*><path d="M12 15V3\.5.*?</svg>')
toggle_paths = dict(re.findall(r"\{k:'(\w+)', name:'[^']+', color:'[^']+', icon:'(.*?)'\}", app))
tog = lambda k, w='1.9': f'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round">{toggle_paths[k]}</svg>'
sun_js = re.search(r'const sunIcon = (up => `.*?`);', app, re.S).group(1)
sun = lambda up: re.sub(r'\$\{up\?(\'.*?\'):(\'.*?\')\}', lambda m: (m.group(1) if up else m.group(2))[1:-1], re.search(r'`(.*?)`', sun_js, re.S).group(1))
red_stops = re.search(r'const RED_STOPS = (\[.*?\]);\n', app).group(1)

icons = [
    ['זריחה', 'ציר הזמן, 28', sun(True)], ['שקיעה', 'ציר הזמן, 28', sun(False)],
    ['חיפוש', 'שורת החיפוש', ic_search], ['שכבות', 'כפתור צד', ic_layers], ['נקודה', 'כפתור צד', ic_point],
    ['כוכב', 'כפתור צד, שמירה', ic_star], ['המיקום שלי', 'כפתור צד', ic_locate], ['שיתוף', 'חלון הנקודה', ic_share],
    ['שמיים אדומים', 'מתג שכבה', tog('red')], ['נקודות תצפית', 'מתג שכבה', tog('vp')], ['שדה ראייה', 'מתג שכבה', tog('view')],
    ['עזרה', 'כפתור צד (כרגע תו "?")', '<svg viewBox="0 0 24 24"><text x="12" y="18" text-anchor="middle" font-family="Rubik" font-weight="700" font-size="19" fill="currentColor">?</text></svg>'],
    ['סגירה', 'חיפוש וחלונות (כרגע תו "×")', '<svg viewBox="0 0 24 24"><text x="12" y="18.5" text-anchor="middle" font-size="23" fill="currentColor">×</text></svg>'],
]

# live panels captured from the running app (point selected, saved as a favourite, layers open)
cap = json.loads((SRC / 'panels.json').read_text(encoding='utf-8'))
point = re.sub(r'<svg class="rose".*?</svg>', '<svg class="rose" viewBox="0 0 170 170" role="img" aria-label="כמה רואים לכל כיוון"></svg>', cap['point'], flags=re.S)
point = (point.replace('השטח סביב חסום כמעט לכל הכיוונים', 'צופה בעיקר לדרום-מערב 48% · מערב 41% · צפון 30%')
              .replace('רכס חוסם את השקיעה במרחק 0.3 ק״מ · נראים 0% מהשטח', 'האופק לכיוון השקיעה פתוח · נראים 34% מהשטח'))
layers = cap['layers']
for k, pos in [('streets', '30% 30%'), ('topo', '60% 55%'), ('satellite', '50% 80%')]:
    layers = re.sub(rf'(id="map-{k}"[^>]*><span class="th" style=")[^"]*', rf"\1background-image:var(--map-img);background-size:400%;background-position:{pos}", layers)
fav = cap['fav'].replace('בתיר', 'מצפור גוש עציון')

out = tpl
for k, v in {
    'APP_CSS': css, 'IMG_MAIN': data_uri(SRC / 'main.jpg', 'image/jpeg'), 'IMG_MAP': data_uri(SRC / 'map.jpg', 'image/jpeg'), 'IMG_SHARE': data_uri(SRC / 'share.jpg', 'image/jpeg'),
    'ICON': data_uri(ROOT / 'icons' / 'icon-192.png', 'image/png'),
    'SEARCH_EMPTY': search_empty, 'SEARCH_FULL': search_full, 'SIDE': side,
    'ICON_STAR': ic_star2, 'ICON_STAR_FILLED': ic_star2.replace('5.9-.9z"', '5.9-.9z" fill="currentColor"'), 'ICON_SHARE': ic_share,
    'ICON_T_RED': tog('red'), 'ICON_T_VIEW': tog('view'),
    'POINT': point, 'LAYERS': layers, 'FAV': fav,
    'TOK_LIGHT': json.dumps(light, ensure_ascii=False), 'TOK_DARK': json.dumps(dark, ensure_ascii=False),
    'RED_STOPS': red_stops, 'SUN_ICON': sun_js, 'ICONS': json.dumps(icons, ensure_ascii=False),
    'DATE': datetime.date.today().strftime('%-d.%-m.%Y'),
}.items():
    out = out.replace('{{' + k + '}}', v)
assert '{{' not in out, re.findall(r'\{\{\w+\}\}', out)
(SRC.parent / 'kit.html').write_text(out, encoding='utf-8')
print('kit.html', len(out) // 1024, 'KB')
