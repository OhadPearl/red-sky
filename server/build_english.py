"""Gives the places with a Hebrew name their name in English, for the app in English. Run after build_places.py and fix_places.py; again changes nothing.

places/cells/*.json   a row with a Hebrew name gets a fifth part, its English name ('' when none is known: the app in English passes over it)
places/search.json    a row in Israel gets a seventh part where the usual English spelling differs from GeoNames' (Kiryat Ata, not Qiryat Ata)
places/towns-en.json  {Hebrew: English} of the town outlines (towns-il.json)
"""
import json
import math
import pathlib
import re
import unicodedata

P = pathlib.Path(__file__).resolve().parent.parent / 'places'
HEB = re.compile('[א-ת]')
NAMES = {'Beersheba': "Be'er Sheva", "Nazerat 'Illit": 'Nof HaGalil', 'Et Taiyiba': 'Tayibe', 'Et Tira': 'Tira', 'Rishon LeTsiyyon': 'Rishon LeZion', 'Nahariyya': 'Nahariya',
         "Modi'in Makkabbim Re'ut": "Modi'in", 'Modiin Ilit': "Modi'in Illit", 'maalot Tarshiha': "Ma'alot-Tarshiha", 'Tirat Karmel': 'Tirat Carmel', 'Pekein - old city': "Peki'in",
         "Yoqne'am 'Illit": "Yokneam Illit", 'Mevasseret Tsiyyon': 'Mevaseret Zion', "Shefar'am": 'Shfaram', 'Baqa el Gharbiya': 'Baqa al-Gharbiyye', 'Umm el Fahm': 'Umm al-Fahm',
         'Petah Tiqva': 'Petah Tikva', 'Qiryat Motsqin': 'Kiryat Motzkin', "Zikhron Ya'aqov": "Zikhron Ya'akov", 'Ofaqim': 'Ofakim', '`Ara-`Ar`ara': "Ar'ara", 'Tel Sheva\'': 'Tel Sheva',
         'NeveYam': 'Neve Yam', 'Tkoa': 'Tekoa', "Binyamina-Giv'at 'Ada": "Binyamina-Giv'at Ada", 'Irakleion': 'Heraklion', 'Koeln': 'Cologne', 'Yehud Monosson': 'Yehud-Monosson'}
TOWNS = {'שיבלי': 'Shibli', 'דבוריה': 'Daburiyya', 'ביתר עילית': 'Beitar Illit', 'מגדל': 'Migdal', "ג'ש": 'Jish', 'גנין': 'Jenin', 'אל בירה': 'Al-Bireh', 'כרמיאל': 'Karmiel', 'ירוחם': 'Yeruham',
         'מעלה אדומים': "Ma'ale Adumim", 'נוסיראת': 'Nuseirat', 'בית אריה': 'Beit Aryeh', 'א-דוחה': 'Ad-Doha', 'קרית מלאכי': "Kiryat Malakhi", 'קריית טבעון': "Kiryat Tiv'on", 'עין מאהל': 'Ein Mahil', 'ריינה': 'Reineh', 'אלעד': 'Elad',
         'ראש העין': 'Rosh HaAyin', 'מגדל העמק': 'Migdal HaEmek', 'באר יעקב': "Be'er Ya'akov", 'קרית ארבע': 'Kiryat Arba', 'גבעת זאב': "Giv'at Ze'ev",
         'נאות חובב': "Ne'ot Hovav", "ע'ג'ר": 'Ghajar', 'תל אביב': 'Tel Aviv', 'יפיע': 'Yafia', "מר'אר": 'Maghar', 'כסרה-סמיע': "Kisra-Sumei", 'בסמ"ה': "Basma", 'זמר': 'Zemer',
         'מגדל תפן': 'Migdal Tefen', 'פקיעין (בוקייעה)': "Peki'in", 'הינדזה': 'Hindaza', 'אל-עזה': 'Al-Azza', 'בית לאהיא': 'Beit Lahia', 'דורא': 'Dura', "ח'אן יונס": 'Khan Yunis'}
VILLAGES = {'קליה': 'Kalia', 'שוקבא': 'Shuqba', 'גבע בנימין': 'Adam', 'גבע בנימין (אדם)': 'Adam', 'ציפורי': 'Tzippori', 'כעביה': "Ka'abiyya", 'כעבייה': "Ka'abiyya", 'אביעזר': 'Aviezer', 'כפר בן נון': 'Kfar Bin Nun', 'יובל': 'Yuval',
            'עתניאל': 'Otniel', 'ענתות': 'Anatot', 'גבעת חיים': "Giv'at Haim", 'חלמיש': 'Halamish', 'יועזר': 'Yoezer', 'מרחביה': 'Merhavia', 'כנרת קבוצה': 'Kvutzat Kinneret', 'עין הנצי”ב': 'Ein HaNatziv', 'יקנעם': 'Yokneam',
            'סוסיא': 'Susya', 'נוה מיכאל': 'Neve Michael', 'גן שלמה': 'Gan Shlomo', 'עצמון': 'Atzmon', 'שער מנשה': "Sha'ar Menashe", 'אבן יצחק': 'Even Yitzhak', 'קציר': 'Katzir', 'מצפה כרמים': 'Mitzpe Kramim', 'אפקה': 'Afeka',
            'בוקעתה': "Buq'ata", 'בוקעאתא': "Buq'ata", "ינוח-ג'ת": 'Yanuh-Jat', 'כסרא-סמיע': 'Kisra-Sumei', 'זמר': 'Zemer', 'בסמה': 'Basma', 'גוש חלב': 'Jish', 'חוסיפה': 'Isfiya'}
RULES = [(r'^(Kfar|Yad|Tel|Beit|Bet|Ein|En|Neve|Giv.?at|Tirat|Qidmat|Tsur|Tsafon)(?=[A-Z])', r'\1 '), (r'(?<=[a-z])(?=(?:Ts|Uri|Dani|Ka.ab|Shal|Nat|Yam)[a-z])', ' '), (r'\bTs(?=[aeiouy])', 'Tz'), (r"(?<=[aeiou])ts(?=[aeiou'])", 'tz'), ('iyy', 'iy'), (r'\bQ(?=[ei])', 'K'), (r'\bShave\b', 'Shavei'), (r'\bTalme\b', 'Talmei'),
         (r'\bQiryat\b', 'Kiryat'), (r'\bGiv.at\b', "Giv'at"), (r'\bBet\b', 'Beit'), (r'\bBne\b', 'Bnei'), (r'\bMitspe\b|\bMizpe\b|\bMitzpé\b', 'Mitzpe'), (r"Ya.aqov\b", "Ya'akov"), (r'Tsiyyon\b|Tsiyon\b', 'Zion'),
         (r"^[`‘’']?En (?=\S)", 'Ein '), (r'\bNewe\b|\bNeweh\b', 'Neve'), ('Tiqwa|Tiqva', 'Tikva'), ("(?<=[a-z])ẖ|ẕ", ''), (r"^[`‘’']|(?<=[ -])[`‘’'](?=[A-Z])", ''), ('[`‘’]', "'")]
bare = lambda s: re.sub('[יו\'"״׳\\- –]', '', s)


def nice(en):
    if en in NAMES:
        return NAMES[en]
    en = ''.join(c for c in unicodedata.normalize('NFD', en) if not unicodedata.combining(c))
    for a, b in RULES:
        en = re.sub(a, b, en)
    en = NAMES.get(en, en)
    return en[:1].upper() + en[1:]


def main():
    search = json.loads((P / 'search.json').read_text('utf8'))
    near, by, exact = {}, {}, {}
    for r in search:
        del r[6:]
        en = r[1] if HEB.search(r[0]) else r[0]
        if not en or HEB.search(en):
            continue
        here = r[4] in ('IL', 'PS') or 32.65 < r[2] < 33.35 and 35.6 < r[3] < 35.9      # the Golan too
        local = (TOWNS.get(r[0]) or VILLAGES.get(r[0]) or nice(en)) if here or en in NAMES else en
        if local != en:
            r.append(local)
        if r[4] in ('IL', 'PS'):
            exact.setdefault(r[0], local)
        near.setdefault((round(r[2], 1), round(r[3], 1)), []).append((r, local))
        if r[4] in ('IL', 'PS'):
            by.setdefault(bare(r[0]), local)
    missing = n = 0
    for f in sorted((P / 'cells').glob('*.json')):
        rows = json.loads(f.read_text('utf8'))
        for i, c in enumerate(rows):
            if not HEB.search(c[0]):
                continue
            best = None
            for a in (-.1, 0, .1):
                for b in (-.1, 0, .1):
                    for x, en in near.get((round(round(c[1], 1) + a, 1), round(round(c[2], 1) + b, 1)), ()):
                        d = math.hypot(x[2] - c[1], x[3] - c[2])
                        if (x[0] == c[0] and d < .05 or bare(x[0]) == bare(c[0]) and d < .03 or d < .0002) and (not best or d < best[0]):
                            best = d, en
            if 29.4 < c[1] < 33.4 and 34.2 < c[2] < 35.95 and (VILLAGES.get(c[0]) or TOWNS.get(c[0])):
                best = 0, VILLAGES.get(c[0]) or TOWNS[c[0]]
            rows[i] = c[:4] + [best[1] if best else '']
            n += 1
            missing += not best
        f.write_text(json.dumps(rows, ensure_ascii=False, separators=(',', ':')), encoding='utf8')
    (P / 'search.json').write_text(json.dumps(search, ensure_ascii=False, separators=(',', ':')), encoding='utf8')
    towns = {t[0]: TOWNS.get(t[0]) or exact.get(t[0]) or by.get(bare(t[0]), '') for t in json.loads((P / 'towns-il.json').read_text('utf8'))}
    (P / 'towns-en.json').write_text(json.dumps(towns, ensure_ascii=False, separators=(',', ':')), encoding='utf8')
    print(n, 'Hebrew names,', missing, 'without an English one; towns without:', [k for k, v in towns.items() if not v])


if __name__ == '__main__':
    main()
