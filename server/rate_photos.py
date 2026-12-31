"""Rates the skies in the photos people sent, and keeps the ratings apart from the photos (all of it local only).

    python server/rate_photos.py                 makes observations/sent/rating.html from the photos not rated yet
    python server/rate_photos.py SENT:02x1       writes the answers, in the order of that page

0 no colour, 1 a little, 2 worth going out for, 3 rare, x can't tell. The page does not show what we forecast.
A line in observations/sent-ratings.jsonl holds only what privacy.html says stays after a photo is deleted: the date, sunrise or
sunset, minutes from it, the area to 0.1 degree, what the forecast said, and the rating. Nothing in it leads back to the photo.
"""
import hashlib, html, json, sys, time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent / 'observations'
SENT, ROWS = ROOT / 'sent', ROOT / 'sent-ratings.jsonl'


def row(n, rating):
    day = time.strftime('%Y-%m-%d', time.gmtime(n['event'] + n['lon'] * 240))      # by the sun's clock there
    return {'day': day, 'sunset': n['sunset'], 'minutes': round((n['t'] - n['event']) / 60), 'lat': round(n['lat'], 1), 'lon': round(n['lon'], 1), 'said': n.get('said'), 'rating': rating}


def main():
    done = json.loads((SENT / 'rated.json').read_text())
    if len(sys.argv) < 2:
        todo = [{**n, 'sha': h} for n in json.loads((SENT / 'list.json').read_text()) if (h := hashlib.sha256((SENT / n['file']).read_bytes()).hexdigest()) not in done]
        if not todo:
            sys.exit('nothing new to rate')
        (SENT / 'order.json').write_text(json.dumps(todo))
        cards = ''.join(f'''<section><img src="{html.escape(n['file'])}" alt=""><p>{i + 1} מתוך {len(todo)}, {'שקיעה' if n['sunset'] else 'זריחה'}, {round((n['t'] - n['event']) / 60):+d} דק׳</p><div data-i="{i}">{''.join(f'<button>{x}</button>' for x in '0123x')}</div></section>''' for i, n in enumerate(todo))
        (SENT / 'rating.html').write_text('''<!doctype html><html lang="he" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>דירוג צילומים שנשלחו</title><style>body{background:#0a1424;color:#fff6ea;font:17px system-ui;max-width:640px;margin:auto;padding:20px}img{width:100%;max-height:75vh;object-fit:contain}section{margin:0 0 44px}button{font:700 20px system-ui;width:56px;height:48px;margin-left:8px;border:0;border-radius:12px;background:#182540;color:#fff6ea}.on{background:#f0642e;color:#0a1424}output{display:block;direction:ltr;user-select:all;font:18px monospace;padding:14px;background:#182540;border-radius:12px;overflow-wrap:anywhere}</style><h1>כמה השמיים צבועים?</h1><p>0 בלי צבע, 1 מעט, 2 שווה לצאת, 3 נדיר, x אי אפשר לדעת</p>''' + cards + f'''<p>להעתיק ולשלוח:</p><output></output><script>const a=Array({len(todo)}).fill('-'),o=document.querySelector('output');onclick=e=>{{const b=e.target.closest('button');if(!b)return;for(const x of b.parentElement.children)x.classList.toggle('on',x===b);a[b.parentElement.dataset.i]=b.textContent;o.textContent='SENT:'+a.join('')}}</script></html>''')
        print(SENT / 'rating.html', len(todo))
        return
    todo, given = json.loads((SENT / 'order.json').read_text()), sys.argv[1].removeprefix('SENT:')
    if len(given) != len(todo) or set(given) - set('0123x-'):
        sys.exit(f'{len(todo)} answers are needed, each 0-3, x or - (not rated)')
    rated = [(n, g) for n, g in zip(todo, given) if g != '-' and n['sha'] not in done]
    with ROWS.open('a') as f:
        for n, g in rated:
            if g != 'x':
                f.write(json.dumps(row(n, int(g))) + '\n')
    (SENT / 'rated.json').write_text(json.dumps(done + [n['sha'] for n, _ in rated]))
    print(f'{len(rated)} photos rated')


if __name__ == '__main__':
    main()
