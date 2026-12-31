"""Makes observations/sent/ (local only) from the folder of photos people sent, as downloaded from Drive: the photos and list.json.

    python server/get_photos.py <the zip Drive gave, or a folder>
    python server/get_photos.py --none          when the folder in Drive is empty

photos-server/Code.gs writes what is known of a photo inside it, as a JPEG comment. The copy here is replaced whole, so that a photo
its sender deleted disappears here too, as the privacy page promises: always download the whole folder.
"""
import hashlib, json, shutil, sys, zipfile
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent / 'observations' / 'sent'


def note(b):
    """the comment our script put right after the first two bytes, or None"""
    if b[:4] != b'\xff\xd8\xff\xfe':
        return None
    try:
        return json.loads(b[6:4 + int.from_bytes(b[4:6], 'big')])
    except ValueError:
        return None


def files(src):
    if src.is_dir():
        for f in src.rglob('*.jpg'):
            yield f.read_bytes()
    else:
        with zipfile.ZipFile(src) as z:
            for n in z.namelist():
                if n.endswith('.jpg'):
                    yield z.read(n)


def main():
    if sys.argv[1] == '--none':
        shutil.rmtree(HERE, ignore_errors=True)
        sys.exit('no photos are left here')
    photos = [(n, b) for b in files(Path(sys.argv[1])) if (n := note(b))]
    if not photos:
        sys.exit('no photos from the app in there; nothing changed')
    photos.sort(key=lambda p: (p[0]['t'], p[0]['got']))
    part = HERE.with_name('sent.part')
    shutil.rmtree(part, ignore_errors=True)
    part.mkdir(parents=True)
    out = []
    for i, (n, b) in enumerate(photos):
        name = f"{n['t']}-{i}.jpg"
        (part / name).write_bytes(b)
        out.append({'file': name, **n})
    (part / 'list.json').write_text(json.dumps(out, indent=1))
    # which of them were rated already (rate_photos.py); of those that are gone nothing is left here
    old, there = HERE / 'rated.json', {hashlib.sha256(b).hexdigest() for _, b in photos}
    (part / 'rated.json').write_text(json.dumps([h for h in (json.loads(old.read_text()) if old.exists() else []) if h in there]))
    before = len(list(HERE.glob('*.jpg')))
    shutil.rmtree(HERE, ignore_errors=True)
    part.rename(HERE)
    print(f'{len(out)} photos, {before} before')


if __name__ == '__main__':
    main()
