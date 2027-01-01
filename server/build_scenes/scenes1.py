from kit import *
RED, GREEN, WHITE = '#b8432e', '#6f8a3c', '#f4efe6'
def nordic():      # wooden houses on piles by a fjord
    s = Scene('nordic', (.40, .505, .040), .515, water=(.53, .62), seed=4)
    s.peaks(530, [(330, 440, 150), (520, 452, 130)], .66, .56, snow=.3)
    s.peaks(535, [(150, 330, 230), (20, 380, 170)], .50, .33, snow=.36, seed=5); s.peaks(540, [(700, 352, 210), (880, 300, 260), (1010, 350, 160)], .46, .28, snow=.38, seed=9)
    s.sea(530, .46, .12)
    s.path('M560 575Q700 540 860 538L1020 530L1020 640Q820 640 700 612Q610 598 560 575Z', s.lin(560, 0, 1000, 0, [.34, .16]))
    for x in range(596, 960, 21): s.line(x, 585, x, 640, 3, .10)
    s.rect(585, 606, 390, 6, .16)
    x = 590
    for i, (w, h, d, hu, l) in enumerate([(52, 48, 30, RED, .36), (46, 58, 26, '#d9a441', .55), (56, 46, 34, RED, .33), (48, 62, 28, WHITE, .74), (52, 50, 30, RED, .34)]):
        s.gable(x, 606, w, h, 30, l, deep=d, hue=hu, rl=.17, wins=(2, 2), lit=(i % 2 == 0) or None); x += w+d-6
    for k, (x, y, w, h, d, hu, l) in enumerate([(690, 556, 40, 34, 24, '#d9a441', .5), (790, 548, 42, 36, 26, RED, .31), (890, 546, 36, 32, 20, WHITE, .66)]): s.gable(x, y, w, h, 24, l, deep=d, hue=hu, rl=.15, wins=(2, 1), lit=True)
    s.poly([(735, 548), (735, 498), (745, 470), (755, 498), (755, 548)], .62); s.poly([(733, 500), (745, 446), (757, 500)], .2); s.hole(741, 514, 8, 13, .1, True, arch=True)
    for x, y, h in [(652, 566, 40), (672, 560, 46), (856, 548, 44), (940, 540, 52), (966, 542, 44)]: s.pine(x, y, h, .13)
    s.boat(215, 640, 96, .15); s.rect(245, 610, 30, 18, .55); s.hole(251, 614, 8, 8, .1, True); s.line(290, 628, 290, 582, 2, .15); s.birds(260, 440, 1, .28)
    s.land(850, 26, 8, .16, .08, n=3); return s
def burg():        # an old town with steep roofs and a bridge over a river
    s = Scene('burg', (.30, .492, .042), .505, water=(.60, .70), seed=2)
    s.land(480, 24, 3, .66, .52); s.land(512, 20, 6, .50, .34)
    s.path('M395 530Q520 470 640 480Q820 470 1020 500L1020 600L395 600Z', s.lin(395, 0, 1000, 0, [.40, .22]))
    # church
    s.rect(610, 420, 92, 120, .42); s.poly([(600, 424), (622, 382), (716, 382), (712, 424)], .22); s.rect(570, 372, 46, 170, s.lin(570, 0, 616, 0, [.62, .40])); s.poly([(564, 374), (593, 262), (622, 374)], s.lin(564, 0, 622, 0, [.30, .14])); s.line(593, 262, 593, 244, 2.4, .2); s.line(587, 251, 599, 251, 2.4, .2)
    for y in (392, 452): s.hole(586, y, 13, 26, .14, True, arch=True)
    for x in (630, 654, 678): s.hole(x, 444, 11, 34, .12, True, arch=True)
    # castle on the hill
    for x, w, h in [(800, 24, 78), (824, 70, 48), (894, 26, 92), (920, 46, 40)]:
        s.rect(x, 478-h, w, h+20, s.lin(x, 0, x+w, 0, [.40, .27]))
        if w < 30: s.poly([(x-4, 478-h), (x+w/2, 478-h-40), (x+w+4, 478-h)], .15); s.hole(x+w/2-3, 478-h+16, 6, 12, .1, True)
    x = 404; hs = ['#e0b25a', '#cf7a4a', '#ead9b8', '#b85a3c', '#dcc48e', '#c88a5a']
    for i in range(9):      # houses along the river
        w = s.r.choice([50, 56, 62]); h = s.r.choice([74, 86, 96, 82]); s.gable(x, 600, w, h, s.r.choice([44, 52, 60]), [.62, .50, .70, .42, .58][i % 5]*(1-.035*i), hue=hs[i % 6], rl=.22, rhue='#8a3a2c', wins=(3, 3), eave=2); x += w+1
    s.rect(390, 598, 640, 16, .2)
    s.sea(612, .50, .14, seed=8)
    # bridge
    s.path('M-20 560Q190 532 404 566L404 628L376 628A34 34 0 0 0 308 628L272 628A46 46 0 0 0 180 628L144 628A46 46 0 0 0 52 628L16 628A40 40 0 0 0 -20 600Z', s.lin(0, 540, 400, 640, [.40, .24])); s.path('M-20 556Q190 528 404 562', .5, stroke=5)
    for x in (60, 160, 262, 356): s.lamp(x, 545-4*(1-abs(x-190)/190)-(2 if x == 160 else 0), 9, 24)
    for x in (30, 78): s.tree(x*2+30, 558, 0.1, .1)
    s.boat(560, 700, 90, .12); s.land(900, 24, 5, .15, .08, n=3); s.birds(170, 400); return s
def medit():       # tiled roofs on a hill, cypresses, vines
    s = Scene('medit', (.27, .498, .043), .51, seed=6)
    s.land(486, 26, 13, .68, .56); s.land(516, 24, 4, .56, .40)
    s.path('M330 600Q520 520 640 470Q740 430 840 440Q930 450 1020 500L1020 680L330 680Z', s.lin(330, 0, 1000, 0, [.46, .24]))
    hs = ['#e6b36a', '#d98a54', '#efd3a0', '#c9704a']
    s.rect(742, 292, 36, 170, s.lin(742, 0, 778, 0, [.62, .36])); s.rect(737, 288, 46, 8, .5); s.poly([(738, 290), (760, 258), (782, 290)], .3, hue='#a8472f')
    for x in (748, 763): s.hole(x, 304, 9, 24, .1, True, arch=True)
    r = s.r
    def roofed(x, y, w, h, l, i):
        s.rect(x, y-h, w, h, s.lin(x, 0, x+w, 0, [l, l*.72], hs[i % 4]), hue=hs[i % 4]); s.poly([(x-4, y-h), (x+w*.16, y-h-w*.2), (x+w*.88, y-h-w*.2), (x+w+4, y-h)], l*.5, hue='#a8472f')
        for a in range(int(w//18)): s.hole(x+8+a*18, y-h*.72, 7, 11, .12); 
        if h > 44:
            for a in range(int(w//18)): s.hole(x+8+a*18, y-h*.36, 7, 11, .12)
    rows = [(476, [(664, 50, 44), (712, 34, 58), (780, 52, 50), (830, 48, 40), (876, 54, 46)]), (512, [(590, 56, 46), (644, 50, 56), (694, 60, 48), (752, 52, 60), (804, 58, 50), (862, 52, 58), (914, 62, 48)]), (552, [(506, 58, 44), (562, 54, 54), (616, 62, 48), (678, 56, 60), (736, 60, 50), (796, 58, 58), (856, 62, 48), (920, 70, 56)]), (594, [(440, 56, 42), (496, 60, 50), (560, 56, 58), (618, 66, 48), (686, 60, 60), (748, 64, 50), (816, 60, 58), (880, 70, 50)])]
    i = 0
    for y, l in rows:
        for x, w, h in l: roofed(x, y, w, h, .66-.0006*(x-440)-.05*(i % 3), i); i += 1
    for x, y, h in [(470, 566, 92), (546, 530, 84), (668, 476, 66), (980, 520, 100), (418, 596, 100), (400, 600, 74)]: s.cypress(x, y, h, .11)
    s.land(600, 14, 9, .44, .20, n=3)
    for k in range(11):      # rows of vines
        x0 = 440+k*22; x1 = -260+k*170; s.path(f'M{x0} 604Q{(x0*.6+x1*.4):.0f} 690 {x1} 1010L{x1+62} 1010Q{(x0*.6+x1*.4)+16:.0f} 690 {x0+7} 604Z', .20 if k % 2 else .25, solid=False, op=.9)
    for x, h in [(60, 210), (104, 160)]: s.cypress(x, 690, h, .09)
    s.lamp(480, 606, 7, 16); s.lamp(700, 600, 7, 16); s.birds(420, 380); return s
def cyclades():    # white cubes and blue domes above the sea
    s = Scene('cyclades', (.30, .488, .043), .50, keep=.30, water=(.51, .60), seed=3)
    s.path('M-20 502L-20 484Q40 462 96 474Q150 484 196 502Z', .55); s.sea(500, .50, .20, hue='#4a78b0')
    s.path('M430 1010Q500 640 610 560Q740 470 860 420Q940 392 1020 386L1020 1010Z', s.lin(430, 0, 1000, 0, [.42, .24]))
    B = '#2f6bb8'
    def cube(x, y, w, h, l=.90, dome=0, door=None, side=.3):
        s.rect(x, y-h, w, h, s.lin(x, 0, x+w, 0, [l, l*.93], '#ffffff'), hue='#ffffff'); s.rect(x+w-1, y-h, w*side, h, l*.66, hue='#c8c4e0'); s.rect(x-2, y-h-3, w+w*side+4, 4, l*.96, hue='#ffffff')
        if dome: s.dome(x+w*.6, y-h-2, dome, .36, .95, 9, hue=B, dark=.22)
        for a in range(max(1, int(w//30))): s.hole(x+9+a*28, y-h*.68, 9, 13, .2, None)
        if door: s.rect(x+w*.5, y-26, 12, 26, .3, hue=B, solid=False)
    cube(846, 424, 60, 48, .88, 24); cube(920, 412, 80, 56, .86); cube(780, 462, 66, 50, .9, door=1); cube(872, 470, 74, 54, .87); cube(960, 468, 60, 60, .84)
    cube(706, 508, 70, 52, .92, 27, door=1); cube(806, 520, 76, 58, .88); cube(906, 526, 84, 58, .86, 0, 1)
    cube(630, 560, 66, 50, .92, door=1); cube(724, 572, 78, 60, .90); cube(830, 584, 80, 62, .87, 30); cube(938, 590, 90, 66, .84, door=1)
    cube(566, 624, 74, 54, .92); cube(664, 640, 82, 62, .90, 0, 1); cube(776, 654, 86, 66, .88); cube(888, 662, 100, 70, .85)
    # windmill
    s.poly([(596, 566), (602, 508), (640, 508), (646, 566)], .88, hue='#ffffff'); s.poly([(598, 510), (621, 478), (644, 510)], .28); s.oval(621, 500, 3, 3, .15)
    for a in range(8): s.line(621, 500, 621+math.cos(a*.785+.2)*40, 500+math.sin(a*.785+.2)*40, 1.6, .3)
    s.hole(616, 530, 9, 14, .2, True)
    for x, y, w in [(520, 690, 60), (590, 720, 80), (700, 734, 90), (840, 748, 110), (960, 740, 80)]: s.bush(x, y, w, .34, hue='#c2417f')
    s.path('M400 1010Q500 740 620 716Q800 730 1020 730L1020 1010Z', .13); s.boat(150, 580, 70, .2, sail=.8); s.boat(330, 660, 60, .2)
    for x, y in [(690, 566), (800, 640), (870, 520), (640, 700)]: s.lamp(x, y, 8, 18)
    return s
def medina():      # an old town of mud brick, with a minaret and domes, before dunes
    s = Scene('medina', (.26, .497, .044), .51, seed=7); s.land(494, 16, 15, .70, .58); s.land(522, 20, 21, .56, .42)
    def box(x, y, w, h, l, cren=True):
        s.rect(x, y-h, w, h, s.lin(x, 0, x+w, 0, [l, l*.7]))
        if cren:
            for a in range(int(w//11)): s.poly([(x+a*11+1, y-h+1), (x+a*11+5.5, y-h-8), (x+a*11+10, y-h+1)], l*.93)
        for a in range(int(w//24)): s.hole(x+9+a*24, y-h*.74, 7, 12, .1, arch=True)
        if h > 60:
            for a in range(int(w//24)): s.hole(x+9+a*24, y-h*.40, 7, 12, .1, arch=True)
    s.rect(604, 300, 44, 260, s.lin(604, 0, 648, 0, [.64, .38])); s.rect(599, 296, 54, 9, .5); s.rect(614, 262, 24, 36, .54); s.dome(626, 262, 12, .5, 1, 12)
    for y in (324, 380, 436): s.hole(613, y, 9, 20, .1, True, arch=True); s.hole(630, y, 9, 20, .1, True, arch=True)
    box(660, 560, 90, 110, .52); s.dome(804, 470, 46, .56, .95, 16); s.rect(750, 468, 108, 100, .46); box(866, 560, 80, 124, .44); box(940, 560, 90, 92, .38)
    for x in (764, 796, 828): s.hole(x, 492, 13, 30, .1, True, arch=True)
    box(520, 570, 84, 76, .60); box(440, 584, 78, 60, .64); s.dome(478, 524, 24, .6, .9, 9); box(720, 590, 96, 78, .52); box(820, 596, 100, 70, .46); box(596, 596, 116, 66, .56); box(922, 600, 100, 74, .38)
    s.rect(380, 592, 650, 44, s.lin(380, 0, 1000, 0, [.52, .28]))
    for a in range(38): s.rect(382+a*17, 585, 10, 9, .50-.006*a)
    for x in (520, 900): s.rect(x, 572, 50, 64, .48-.0003*(x-500)); s.hole(x+14, 590, 22, 46, .1, True, arch=True)
    for x, h, k in [(392, 126, .1), (424, 96, -.12), (680, 110, .08), (988, 130, -.1)]: s.palm(x, 636, h, .12, k)
    s.land(636, 16, 12, .50, .22, n=3); s.land(770, 40, 31, .30, .12, n=3); s.lamp(640, 640, 8, 20); s.lamp(800, 642, 8, 20)
    return s
def bosphorus():   # a great mosque over the strait
    s = Scene('bosphorus', (.24, .492, .042), .505, water=(.575, .68), seed=8); s.land(486, 14, 5, .66, .55); s.land(514, 14, 24, .50, .36)
    r = s.r; x = 0
    while x < 1000:
        w = r.uniform(26, 44); h = r.uniform(16, 40)+max(0, 70*math.sin((x-250)/750*3.14))*.6; l = .46-.00018*x; s.rect(x, 572-h, w+1, h, l, hue='#d08a58' if r.random() < .5 else None); s.poly([(x-2, 572-h), (x+w*.2, 572-h-9), (x+w*.8, 572-h-9), (x+w+2, 572-h)], l*.6)
        for a in range(int(w//11)): s.hole(x+4+a*11, 572-h+6, 4, 6, .12, p=.45)
        x += w
    l = .50; s.rect(520, 456, 260, 84, s.lin(520, 0, 780, 0, [l, .32])); s.rect(566, 420, 168, 40, .46); s.dome(650, 424, 82, .50, .80, 22, dark=.32)
    for x, q in [(560, 34), (740, 34), (600, 26), (700, 26)]: s.dome(x, 458, q, .47, .85, 8)
    for x in range(536, 776, 30): s.hole(x, 484, 12, 30, .1, True, arch=True)
    for x in range(590, 720, 20): s.hole(x, 432, 8, 14, .1, True, arch=True)
    for x, y in [(500, 236), (546, 270), (756, 270), (802, 236)]:
        s.rect(x-6, y, 12, 320, s.lin(x-6, 0, x+6, 0, [.62, .38])); s.poly([(x-7, y+2), (x, y-46), (x+7, y+2)], .22)
        for b in (60, 130): s.rect(x-10, y+b, 20, 6, .5); s.dot = None
        s.light('dot', x, y+52, 4)
    s.rect(-10, 566, 1020, 10, .18); s.sea(574, .48, .13, seed=3)
    s.path('M150 640L420 640Q414 668 396 672L176 672Q158 664 150 640Z', .16); s.rect(182, 616, 206, 24, .62); s.rect(206, 598, 150, 19, .54); s.rect(300, 570, 18, 30, .3)
    for a in range(11): s.win(192+a*17.5, 623, 9, 8)
    for a in range(8): s.win(214+a*17.5, 603, 9, 7)
    s.birds(330, 540, 1.1, .75); s.birds(420, 420, 1); s.land(900, 22, 5, .15, .08, n=3); return s
ALL = [nordic, burg, medit, cyclades, medina, bosphorus]
