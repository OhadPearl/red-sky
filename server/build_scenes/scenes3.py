from kit import *
GR = '#6f8f3a'
def tropic():      # a beach village under palms
    s = Scene('tropic', (.30, .490, .046), .50, keep=.14, water=(.51, .60), seed=5); s.path('M-20 502Q60 470 150 474Q230 480 280 502Z', .52); s.path('M640 502Q760 440 900 420L1020 410L1020 520L640 520Z', s.lin(640, 0, 1000, 0, [.46, .28], GR), hue=GR); s.sea(500, .52, .30, y1=760, hue='#3f8f9a')
    s.path('M1020 560Q760 566 600 612Q420 664 260 690Q100 712 -20 700L-20 1010L1020 1010Z', s.lin(200, 0, 1000, 0, [.74, .40], '#e6b67a'), hue='#e6b67a'); s.path('M1020 552Q750 558 590 604Q410 656 250 682Q100 704 -20 692', .86, stroke=9, hue='#ffffff'); s.path('M1020 542Q740 546 570 590Q400 636 240 660Q100 680 -20 668', .7, stroke=3, solid=False, op=.6, hue='#ffffff')
    for x, y, w in [(636, 616, 92), (776, 604, 100), (912, 610, 96)]:
        [s.line(x+a*w, y, x+a*w, y+22, 4, .14) for a in (.1, .5, .9)]; s.rect(x, y-42, w, 44, s.lin(x, 0, x+w, 0, [.48, .28])); s.path(f'M{x-18} {y-36}Q{F(x+w*.2)} {y-62} {F(x+w*.36)} {y-96}L{F(x+w*.64)} {y-96}Q{F(x+w*.8)} {y-62} {x+w+18} {y-36}Q{F(x+w/2)} {y-26} {x-18} {y-36}Z', s.lin(x, 0, x+w, 0, [.52, .24], '#c99a4e'), hue='#c99a4e'); s.hole(x+12, y-30, 18, 18, .1, True); s.hole(x+w-34, y-34, 17, 36, .1, True); s.rect(x-8, y, w+16, 5, .2)
    for x, y, h, k in [(590, 640, 230, -.20), (724, 612, 200, .10), (884, 610, 250, -.12), (1000, 640, 210, -.16), (560, 650, 150, -.26)]: s.palm(x, y, h, .11, k, hue='#3f5a2a')
    s.poly([(468, 690), (474, 612), (484, 600), (492, 614), (494, 690)], .62, hue='#e2574a'); s.line(482, 604, 482, 690, 1.6, .85); s.boat(130, 590, 74, .16, sail=.86); s.path('M250 730L360 722Q354 744 336 746L276 748Q258 746 250 730Z', .16); s.path('M-20 860Q200 800 420 850Q700 910 1020 840L1020 1010L-20 1010Z', .20)
    for x, y, p in [(620, 664, 34), (756, 652, 32), (900, 652, 34)]: s.lamp(x, y, 9, p)
    s.birds(400, 400); return s
def jungle():      # layers of forest, a waterfall, a cabin
    G = '#3f7a3f'; s = Scene('jungle', (.36, .488, .045), .50, keep=.20, seed=8); s.path('M-20 520L-20 470Q60 420 120 430Q190 440 250 500L300 520Z', .54, hue=G); s.path('M430 520Q560 440 640 400Q700 372 780 380Q900 390 1020 340L1020 560L430 560Z', s.lin(430, 0, 1000, 0, [.50, .30], G), hue=G)
    s.poly([(742, 388), (770, 384), (776, 560), (736, 560)], .88, hue='#ffffff'); [s.line(746+a*7, 392, 743+a*8, 556, 1.4, .7, solid=False, hue='#9fc4c8') for a in range(4)]; r = s.r
    def crown(y, n, l0, l1, a, b):
        for i in range(n): x = -20+1040*(i+.5)/n+r.uniform(-16, 16); k = r.uniform(a, b); l = l0+(l1-l0)*(abs(x-360)/660); s.oval(x, y+r.uniform(-12, 10), k*1.25, k, l, hue=G); s.oval(x+(k*.3 if x < 360 else -k*.3), y-k*.35, k*.7, k*.42, l*1.3, hue=G, solid=False)
        s.rect(-10, y, 1020, 60, l1, hue=G)
    s.mist(490, 70, .9, .5); crown(540, 16, .42, .30, 30, 46); s.mist(530, 70, .85, .45)
    s.poly([(732, 556), (780, 556), (800, 640), (706, 640)], .82, hue='#ffffff'); crown(600, 13, .32, .22, 40, 60)
    s.rect(566, 540, 86, 46, .40); s.path('M548 546L586 500L632 500L670 546Z', .22); s.hole(578, 552, 16, 18, .1, True); s.hole(624, 552, 16, 34, .1, True); [s.line(570+a*26, 586, 570+a*26, 640, 5, .14) for a in range(4)]
    s.mist(600, 80, .7, .35); crown(680, 10, .22, .15, 56, 80)
    for x, y, h, k in [(120, 660, 260, .06), (250, 680, 170, -.1), (960, 660, 290, -.08), (850, 680, 160, .1)]: s.palm(x, y, h, .13, k, hue=G, size=.34)
    s.rect(-10, 700, 1020, 320, s.lin(0, 700, 0, 1000, [.16, .08], G), hue=G)
    for x, y, L, a0 in [(60, 900, 260, -1.2), (60, 900, 240, -.7), (60, 900, 230, -1.75), (60, 900, 200, -.3), (930, 920, 270, -1.9), (930, 920, 250, -2.4), (930, 920, 240, -1.4), (930, 920, 200, -2.8), (480, 960, 170, -1.2), (480, 960, 160, -1.9), (480, 960, 150, -.6)]:      # large leaves
        ex, ey = x+math.cos(a0)*L, y+math.sin(a0)*L; nx, ny = -math.sin(a0)*L*.2, math.cos(a0)*L*.2; mx, my = x+math.cos(a0)*L*.45, y+math.sin(a0)*L*.45
        s.path(f'M{x} {y}Q{F(mx+nx*1.7)} {F(my+ny*1.7)} {F(ex)} {F(ey)}Q{F(mx-nx*1.7)} {F(my-ny*1.7)} {x} {y}Z', .20, hue=G); s.path(f'M{x} {y}Q{F(mx+nx*1.7)} {F(my+ny*1.7)} {F(ex)} {F(ey)}Z', .13, hue=G); s.line(x, y, ex, ey, 2, .28, hue=G)
    s.birds(230, 380); s.lamp(610, 548, 6); return s
def dunes():      # great dunes, tents and an oasis
    s = Scene('dunes', (.40, .492, .048), .505, seed=2); s.land(496, 18, 2, .74, .60); 
    def dune(x0, xt, yt, x1, yb, a, b): s.path(f'M{x0} {yb}Q{(x0+xt)//2} {yt+30} {xt} {yt}Q{xt-10} {(yt+yb)//2} {xt+70} {yb}Z', a); s.path(f'M{xt} {yt}Q{(xt+x1)//2} {yt+36} {x1} {yb}L{xt+70} {yb}Q{xt-10} {(yt+yb)//2} {xt} {yt}Z', b)
    dune(-160, 130, 420, 420, 560, .66, .40); dune(480, 760, 380, 1120, 570, .40, .60) if 0 else None
    s.path('M470 570Q640 470 770 392Q760 480 820 570Z', .62); s.path('M770 392Q900 460 1060 520L1060 570L820 570Q760 480 770 392Z', .36)
    s.rect(-10, 555, 1020, 60, .56); s.land(570, 16, 9, .58, .40, n=3)
    s.path('M330 640Q520 616 700 640Q640 664 500 664Q380 662 330 640Z', .72); s.path('M372 642Q520 626 660 642Q600 654 500 654Q420 654 372 642Z', .86, solid=False)
    for x, y, h, k in [(330, 640, 130, -.1), (366, 632, 160, .08), (640, 630, 140, -.08), (676, 636, 170, .1), (712, 644, 110, .16)]: s.palm(x, y, h, .12, k)
    for x, w in [(770, 110), (884, 90)]: s.poly([(x, 650), (x+w*.2, 604), (x+w/2, 588), (x+w*.8, 604), (x+w, 650)], s.lin(x, 0, x+w, 0, [.62, .34])); [s.poly([(x+w*a, 650), (x+w*(.2+a*.6), 604), (x+w*(.2+(a+.12)*.6), 602), (x+w*(a+.12), 650)], .22, solid=False) for a in (.12, .62)]; s.path(f'M{F(x+w*.42)} 650L{F(x+w/2)} 612L{F(x+w*.58)} 650Z', .1, solid=False); s.light('poly', x+w*.44, 650, x+w/2, 618, x+w*.56, 650)
    s.path('M-20 690Q240 640 420 720Q640 810 1020 700L1020 1010L-20 1010Z', s.lin(100, 0, 1000, 0, [.50, .26])); s.path('M-20 760Q220 700 420 720Q560 780 640 900Q700 980 800 1010L-20 1010Z', s.lin(0, 700, 600, 1000, [.34, .16]))
    for i, x in enumerate([96, 156, 216]):      # a caravan
        y = 606+i*3; s.path(f'M{x} {y}L{x+2} {y-22}Q{x+2} {y-34} {x+12} {y-34}Q{x+18} {y-50} {x+25} {y-34}Q{x+34} {y-34} {x+38} {y-38}L{x+44} {y-52}L{x+54} {y-50}L{x+53} {y-46}L{x+48} {y-45}L{x+42} {y-28}Q{x+38} {y-22} {x+36} {y-20}L{x+37} {y}L{x+33} {y}L{x+31} {y-18}L{x+9} {y-18}L{x+7} {y}Z', .12)
    s.lamp(752, 652, 9, 22); return s
def canyon():      # red mesas, cactus, a lonely road
    s = Scene('canyon', (.38, .500, .045), .515, seed=3); s.land(508, 8, 4, .68, .56)
    def mesa(x, w, y, base, l, k=.2):      # a flat top, an upright wall in strata, and a slope of rubble at its foot
        h = base-y; a = y+h*.56; e = w*(k+.16); lit = 1 if x > 380 else -1; q = max(6, w*.07); c = [l, l*.6] if lit > 0 else [l*.6, l]; g = lambda m: s.lin(x-e, 0, x+w+e, 0, [c[0]*m, c[1]*m])
        s.path(f'M{F(x-e)} {base}Q{F(x-q)} {F(a+h*.2)} {F(x-q)} {F(a-4)}L{F(x+w+q)} {F(a-4)}Q{F(x+w+q)} {F(a+h*.2)} {F(x+w+e)} {base}Z', g(.86)); s.poly([(x-q*.5, a+4), (x-q*.3, y+h*.28), (x, y+h*.26), (x+1, y+3), (x+w*.12, y), (x+w*.9, y), (x+w-1, y+4), (x+w, y+h*.24), (x+w+q*.4, y+h*.26), (x+w+q*.5, a+4)], g(1))
        s.poly([(x+1, y+3), (x+w*.12, y), (x+w*.9, y), (x+w-1, y+4), (x+w-1, y+h*.10), (x+1, y+h*.09)], g(1.22), solid=False)
        for b, o in ((.26, .7), (.42, .62), (.5, .75)): s.rect(x-q*.3, y+h*b, w+q*.6, h*.035, g(o), solid=False)
        for i in range(int(w//24)): xx = x+w*(i+.6)/int(w//24)-4; s.poly([(xx, y+h*.12), (xx+4, y+h*.14), (xx+3, a-h*.05), (xx, a-h*.09)], g(.62), solid=False, op=.7)
    mesa(60, 120, 404, 530, .52); mesa(210, 34, 420, 530, .56, .7); mesa(560, 90, 430, 530, .54); s.land(530, 10, 6, .56, .40); mesa(690, 130, 350, 556, .48); mesa(850, 40, 380, 556, .42, .8); mesa(930, 140, 330, 560, .40)
    s.land(560, 12, 7, .50, .28, n=3); s.path('M430 1010Q470 760 540 660Q580 610 500 580Q470 570 480 560L488 560Q486 570 520 580Q620 614 590 670Q560 760 640 1010Z', .20); s.path('M536 1000Q530 780 566 668Q600 612 512 581', .66, stroke=3, solid=False, op=.7)
    def cactus(x, y, h, l=.12): s.line(x, y, x, y-h, h*.12, l); s.path(f'M{x} {F(y-h*.36)}L{F(x-h*.24)} {F(y-h*.40)}L{F(x-h*.24)} {F(y-h*.70)}M{x} {F(y-h*.50)}L{F(x+h*.24)} {F(y-h*.54)}L{F(x+h*.24)} {F(y-h*.84)}', l, stroke=h*.09)
    cactus(140, 720, 190); cactus(270, 640, 80); cactus(700, 650, 90); cactus(880, 700, 150); s.gable(770, 620, 50, 34, 18, .36, deep=60, rl=.14, wins=(1, 1), lit=True); s.line(748, 622, 748, 560, 3, .14); [s.line(748, 562, 748+math.cos(a*.9)*17, 562+math.sin(a*.9)*17, 4, .14) for a in range(7)]
    s.land(800, 30, 5, .18, .09, n=3); [s.bush(x, y, w, .13) for x, y, w in [(60, 740, 60), (360, 690, 40), (660, 720, 50), (960, 740, 70)]]; s.lamp(838, 622, 7, 20); s.birds(470, 390); return s
def snow_():      # chalets and firs under snow
    s = Scene('snow', (.37, .497, .044), .51, keep=.18, seed=6); I = '#c9d6ee'
    s.peaks(552, [(300, 440, 170), (470, 452, 150)], .74, .62, snow=.5, hue=I); s.peaks(556, [(110, 330, 240), (-10, 380, 170), (640, 372, 190), (820, 292, 260), (1000, 350, 190)], .52, .34, snow=.62, seed=4, hue='#7f8db8')
    s.land(524, 14, 8, .80, .60, hue=I); [s.pine(x, y, h, .20, True) for x, y, h in [(30, 556, 66), (66, 560, 84), (104, 556, 62), (566, 548, 60), (596, 552, 74), (930, 556, 80), (968, 560, 96), (1000, 556, 70)]]
    s.land(580, 16, 5, .84, .52, hue=I)
    def chalet(x, y, w, d):
        h = w*.62; s.gable(x, y, w, h, w*.36, .40, deep=d, rl=.86, wins=(3, 2), lit=True, eave=9); s.poly([(x-14, y-h+8), (x+w/2, y-h-w*.36-10), (x+w+14, y-h+8), (x+w+14, y-h-6), (x+w/2, y-h-w*.36-26), (x-14, y-h-6)], .93, hue='#ffffff'); s.poly([(x+w/2, y-h-w*.36-26), (x+w/2+d, y-h-w*.36-26), (x+w+d+14, y-h-6), (x+w+14, y-h-6)], .80, hue=I); s.poly([(x+w+14, y-h-6), (x+w+d+14, y-h-6), (x+w+d+14, y-h+6), (x+w+14, y-h+6)], .66, hue=I)
        s.rect(x-6, y-h*.46, w+12, 4, .16); s.rect(x+w+d*.5, y-h-w*.36-34, 14, 24, .3); s.rect(x+w+d*.5-2, y-h-w*.36-40, 18, 8, .92, hue='#ffffff')
    chalet(430, 612, 84, 70); chalet(640, 604, 74, 60); chalet(800, 622, 96, 80)
    s.path('M905 520Q890 500 908 480Q926 460 910 436', .8, stroke=7, op=.5, solid=False)
    s.land(664, 22, 13, .88, .46, n=3, hue=I); [s.pine(x, y, h, .13, True) for x, y, h in [(70, 730, 210), (170, 710, 150), (252, 696, 110), (920, 720, 180), (988, 740, 220), (596, 668, 80)]]
    s.path('M420 1010Q430 820 560 740Q640 690 600 640L640 640Q700 700 620 760Q540 830 600 1010Z', .60, solid=False, op=.8, hue=I); s.land(810, 26, 17, .62, .30, n=3, hue=I)
    [s.lamp(x, y, 10, p) for x, y, p in [(400, 660, 44), (620, 700, 52), (760, 672, 46)]]; r = s.r
    [s.oval(r.uniform(0, 1000), r.uniform(560, 990), 2.6, 2.6, .95, solid=False, hue='#ffffff') for _ in range(60)]; return s
def alps():      # short grass, chalets, cows, high peaks
    s = Scene('alps', (.35, .495, .044), .51, keep=.24, seed=6); s.peaks(552, [(300, 446, 170), (440, 432, 170)], .68, .56, snow=.3); s.peaks(556, [(120, 340, 230), (-20, 390, 160), (640, 360, 190), (820, 284, 250), (990, 340, 190)], .50, .34, snow=.34, seed=8)
    s.land(520, 16, 8, .56, .36, hue=GR); [s.pine(x, y, h, .17, hue='#3f5a34') for x, y, h in [(20, 548, 60), (50, 552, 78), (84, 550, 56), (112, 554, 66), (540, 540, 50), (566, 544, 64), (596, 544, 52), (940, 552, 80), (974, 554, 96), (1004, 552, 74)]]
    s.land(572, 18, 5, .60, .30, hue=GR)
    for x, y, w, d in [(660, 598, 74, 60), (820, 616, 88, 74)]: h = w*.56; s.gable(x, y, w, h, w*.30, .52, deep=d, rl=.24, wins=(3, 2), lit=True, eave=10, hue='#c98a54'); s.rect(x-4, y-h*.45, w+8, 4, .2); s.rect(x, y-12, w, 12, .72, hue='#efe6d6', solid=False)
    s.land(650, 24, 13, .58, .26, n=3, hue=GR); s.path('M470 1010Q500 830 640 740Q730 690 700 630L724 628Q776 700 690 756Q580 840 600 1010Z', .66, solid=False, op=.75, hue='#e0c896')
    def cow(x, y, k, d=1): s.path(f'M{F(x-22*k*d)} {F(y-26*k)}Q{F(x)} {F(y-31*k)} {F(x+18*k*d)} {F(y-27*k)}L{F(x+24*k*d)} {F(y-34*k)}L{F(x+34*k*d)} {F(y-28*k)}L{F(x+32*k*d)} {F(y-21*k)}L{F(x+22*k*d)} {F(y-20*k)}L{F(x+18*k*d)} {F(y-11*k)}L{F(x-20*k*d)} {F(y-11*k)}Z', .86, hue='#fff4e6'); s.oval(x-6*k*d, y-22*k, 8*k, 5*k, .3, hue='#8a5030', solid=False); s.oval(x+10*k*d, y-19*k, 5*k, 4*k, .3, hue='#8a5030', solid=False); [s.rect(x+a*k*d-1.6*k, y-12*k, 3.4*k, 12*k, .7, hue='#e6d2bd') for a in (-18, -12, 11, 16)]
    cow(180, 700, 1.5); cow(300, 672, 1.1, -1); cow(420, 690, 1.2); s.land(810, 26, 17, .26, .12, n=3, hue=GR); r = s.r
    for _ in range(50): x, y = r.uniform(0, 1000), r.uniform(690, 800); s.oval(x, y, 3, 2.4, .8, hue=r.choice(['#ffffff', '#f2c84a', '#d86a8a']), solid=False)
    s.lamp(790, 636, 8, 24); s.birds(420, 380, l=.3); return s
def green():      # low green hills, stone walls, sheep and a cottage
    s = Scene('green', (.34, .497, .045), .51, keep=.32, seed=3); s.land(496, 22, 6, .64, .50, hue=GR); s.land(520, 26, 14, .56, .38, hue=GR)
    def wall(p, w=5): s.path(s.smooth(p), .34, stroke=w, solid=False, hue='#a89a86')
    a = s.land(566, 26, 3, .60, .32, n=3, hue=GR); 
    [s.tree(x, s.at(a, x)+6, h, .20, hue='#4f6a2c') for x, h in [(420, 44), (452, 56), (490, 42), (900, 60), (936, 74), (970, 58)]]
    x, y = 700, 590; s.gable(x, y, 62, 44, 40, .80, deep=96, hue='#f3ecdd', rl=.30, rhue='#a8854a', wins=(1, 1), lit=True, eave=5); s.rect(x+22, y-100, 16, 28, .42); s.rect(x+146, y-100, 16, 28, .36); s.path(f'M{x+30} {y-104}Q{x+14} {y-124} {x+34} {y-142}Q{x+54} {y-160} {x+38} {y-184}', .8, stroke=6, op=.5, solid=False)
    s.land(640, 24, 12, .56, .22, n=3, hue=GR); wall([(-20, 668), (200, 700), (420, 690), (640, 720), (840, 700), (1020, 730)], 9); r = s.r
    [s.oval(x, 690+14*math.sin(x/120), 7, 5, r.uniform(.3, .5), hue='#a89a86', solid=False) for x in range(0, 1000, 13)]
    [s.sheep(x, y, w, .84, d) for x, y, w, d in [(150, 664, 34, 1), (210, 650, 26, -1), (330, 668, 32, 1), (450, 654, 28, 1), (540, 672, 34, -1)]]
    s.land(770, 26, 21, .32, .12, n=3, hue=GR); [s.sheep(x, y, w, .84, d) for x, y, w, d in [(230, 790, 70, 1), (780, 800, 62, -1)]]; s.lamp(690, 640, 8, 28); s.birds(420, 390, l=.3); return s
def farm():      # fields, a barn, silos and bales
    s = Scene('farm', (.36, .502, .046), .515, keep=.22, seed=4); H = '#d8a848'; s.land(508, 5, 8, .62, .50, hue=H); [s.tree(x, 516, h, .30, hue='#5a6b2e') for x, h in [(90, 26), (112, 34), (140, 28), (520, 30), (545, 38), (575, 28)]]
    s.rect(-10, 514, 1020, 500, s.lin(300, 0, 1000, 0, [.60, .36], H), hue=H)
    for k in range(17): x0 = 250+k*15; x1 = -900+k*175; s.path(f'M{x0} 516L{x1} 1010L{x1+80} 1010L{x0+7} 516Z', .40 if k % 2 else .47, solid=False, op=.9, hue='#7c8a34' if k % 2 else H)
    s.path('M-20 560Q300 530 1020 540L1020 580Q400 560 -20 600Z', .46, solid=False, op=.35, hue='#7c8a34')
    R = '#a8382c'; x, y = 690, 580; s.poly([(x, y), (x, y-66), (x+18, y-96), (x+54, y-118), (x+90, y-96), (x+108, y-66), (x+108, y)], s.lin(x, 0, x+108, 0, [.40, .30], R), hue=R); s.poly([(x+107, y), (x+107, y-66), (x+230, y-66), (x+230, y)], .20, hue=R); s.poly([(x+54, y-122), (x+182, y-122), (x+218, y-98), (x+236, y-64), (x+110, y-64), (x+92, y-98)], .30, hue='#7a6a66'); s.path(f'M{x-5} {y-62}L{x+15} {y-98}L{x+54} {y-122}L{x+93} {y-98}L{x+113} {y-62}', .84, stroke=5, hue='#fff2e2')
    s.rect(x+32, y-50, 44, 50, .13); s.path(f'M{x+32} {y}L{x+32} {y-50}L{x+76} {y-50}L{x+76} {y}M{x+32} {y}L{x+76} {y-50}M{x+32} {y-50}L{x+76} {y}', .8, stroke=2.6, solid=False, hue='#fff2e2'); s.hole(x+45, y-92, 18, 18, .1, True); [s.hole(x+128+a*32, y-46, 14, 16, .1, True) for a in range(3)]
    for a, h in [(610, 170), (650, 140)]: s.rect(a, y-h, 34, h, s.lin(a, 0, a+34, 0, [.72, .42], '#d8d0c8'), hue='#d8d0c8'); s.dome(a+17, y-h+1, 17, .66, .8, 0, hue='#d8d0c8'); [s.rect(a, y-h+b*26, 34, 1.6, .4, solid=False) for b in range(1, int(h//26))]
    s.poly([(476, 580), (492, 440), (496, 440), (512, 580), (508, 580), (494, 456), (480, 580)], .16); [s.line(486-(b*2.6), 480+b*30, 502+(b*2.6), 480+b*30, 1.8, .16) for b in range(3)]; [s.line(494, 440, 494+math.cos(a*.785)*30, 440+math.sin(a*.785)*30, 5, .16) for a in range(8)]
    for x, y, q in [(150, 640, 30), (280, 610, 20), (420, 660, 34), (90, 590, 15), (560, 640, 28), (900, 660, 34)]: s.rect(x, y-q*2, q*1.1, q*2, .40, hue=H); s.oval(x+q*1.1, y-q, q*.72, q, .40, hue=H); s.oval(x, y-q, q*.8, q, .72, hue='#f0cf80'); s.path(f'M{F(x-q*.4)} {F(y-q)}A{F(q*.42)} {F(q*.54)} 0 1 1 {F(x)} {F(y-q*.46)}', .5, stroke=1.8, solid=False, hue=H)
    s.land(850, 18, 7, .22, .10, n=3); s.lamp(670, 582, 8, 30); s.lamp(940, 588, 8, 30); s.birds(240, 400); return s
def terraces():      # rice terraces that hold the sky
    s = Scene('terraces', (.34, .485, .044), .50, keep=.18, seed=4); s.peaks(520, [(160, 420, 170), (420, 450, 150)], .62, .54); s.path('M480 540Q600 400 720 360Q840 330 1020 300L1020 560Z', s.lin(480, 0, 1000, 0, [.48, .28], GR), hue=GR); s.mist(470, 80, .9, .5); s.land(520, 12, 6, .50, .36, hue=GR)
    for k in range(11):      # steps: the water of each, and its green bank
        t = k/10; y = 536+t**1.25*440; h = 16+t*30; x0 = -20; bend = 60+t*90
        d = f'M{x0} {F(y+bend*.55)}Q{F(200+t*40)} {F(y+bend)} {F(430+20*math.sin(k*1.7))} {F(y+bend*.2)}Q{F(650+t*30)} {F(y-bend*.5)} 1020 {F(y-bend*.5-14)}'
        s.path(d+'L1020 1010L-20 1010Z', s.lin(250, 0, 1000, 0, [.42-.018*k, .24-.012*k], GR), hue=GR)
        d2 = lambda q: f'M{x0} {F(y+bend*.55+q)}Q{F(200+t*40)} {F(y+bend+q)} {F(430+20*math.sin(k*1.7))} {F(y+bend*.2+q)}Q{F(650+t*30)} {F(y-bend*.5+q)} 1020 {F(y-bend*.5-14+q)}'
        s.path(d2(h*.62), s.lin(250, 0, 1000, 0, [(0, .86-.03*k), (.5, .62-.03*k), (1, .38-.02*k)]), stroke=h*.62, solid=False)
        if k > 3: r = s.r; [s.line(x, 0, x, 0, 0, .2) for x in ()]
    for x, y, w in [(700, 520, 70), (820, 496, 78), (930, 520, 72)]: [s.line(x+a*w, y, x+a*w, y+20, 3.4, .13) for a in (.08, .5, .92)]; s.rect(x, y-34, w, 36, .40); s.path(f'M{x-14} {y-28}L{F(x+w*.3)} {y-72}L{F(x+w*.7)} {y-72}L{x+w+14} {y-28}Z', .20); [s.hole(x+8+a*21, y-24, 11, 14, .1, True) for a in range(3)]
    [s.palm(x, y, h, .11, k, hue='#33501f') for x, y, h, k in [(668, 540, 130, -.1), (796, 522, 150, .1), (906, 520, 140, -.08), (110, 580, 170, .1), (60, 590, 120, -.1)]]
    x, y = 330, 636; s.poly([(x-7, y), (x-5, y-26), (x+5, y-26), (x+7, y)], .13); s.poly([(x-15, y-26), (x, y-40), (x+15, y-26)], .3); s.birds(300, 380); s.lamp(780, 540, 6, 12); return s
def forest():      # fir woods, a river, a cabin
    G = '#466b43'; s = Scene('forest', (.38, .497, .044), .51, keep=.14, water=(.63, .76), seed=9); r = s.r
    s.peaks(520, [(250, 430, 170), (560, 410, 200), (800, 440, 170)], .64, .54)
    def row(y, n, h, l, gap=None):
        for i in range(n):
            x = -10+1020*(i+.5)/n+r.uniform(-9, 9)
            if gap and gap[0] < x < gap[1]: continue
            s.pine(x, y+r.uniform(-4, 6), h*r.uniform(.72, 1.2), l*(1-.25*abs(x-380)/620), w=.36, hue=G)
    s.mist(490, 60, .9, .5); s.rect(-10, 540, 1020, 30, .40, hue=G); row(546, 40, 60, .40); s.mist(520, 56, .85, .5); s.rect(-10, 574, 1020, 50, .28, hue=G); row(584, 30, 92, .28); s.mist(556, 60, .75, .35)
    s.land(610, 10, 5, .30, .16, n=3, hue=G); s.sea(628, .54, .16, seed=4); s.path('M-20 640Q180 620 330 668Q400 700 300 740Q160 780 -20 770Z', .17, hue=G); s.path('M1020 612Q760 610 600 640Q520 668 640 700Q800 740 1020 730Z', s.lin(560, 0, 1000, 0, [.28, .14], G), hue=G)
    s.gable(716, 668, 76, 46, 40, .38, deep=88, rl=.15, wins=(2, 1), lit=True, eave=8); s.rect(850, 566, 14, 34, .3); s.path('M857 562Q842 540 860 520Q880 500 864 474', .8, stroke=6, op=.45, solid=False); [s.rect(716, 626+a*9, 76, 1.5, .24, solid=False) for a in range(5)]
    [s.line(630+a*22, 664, 630+a*22, 690, 4, .12) for a in range(5)]; s.rect(620, 660, 106, 6, .2); s.boat(520, 706, 84, .13); row(760, 3, 300, .11, (260, 1100)); [s.pine(x, y, h, .11, w=.36, hue=G) for x, y, h in [(60, 770, 330), (150, 760, 250), (226, 752, 190), (930, 740, 260), (1000, 760, 320), (650, 666, 110)]]
    s.land(860, 26, 3, .14, .08, n=3, hue=G); s.lamp(700, 668, 9, 30); s.birds(430, 380); return s
def cliffs():      # a fishing village on a rocky shore
    s = Scene('cliffs', (.31, .490, .044), .50, keep=.12, water=(.51, .60), seed=5); s.sea(500, .52, .13)
    def rock(p, l, seed=1):      # a cliff in facets
        rr = random.Random(seed); s.poly(p, s.lin(p[0][0], 0, p[-1][0], 0, [l, l*.6])); xs = [a for a, _ in p]; x0, x1 = min(xs), max(xs); yb = max(b for _, b in p)
        for _ in range(int((x1-x0)/44)):
            x = rr.uniform(x0+(x1-x0)*.12, x1-(x1-x0)*.05); tops = [b for a, b in p if abs(a-x) < (x1-x0)*.3]; y = (min(tops) if tops else yb)+rr.uniform(26, 120); w = rr.uniform(10, 26); h = rr.uniform(26, 70)
            if y+h < yb: s.poly([(x, y), (x+w, y+h*.3), (x+w*.6, y+h), (x-w*.4, y+h*.55)], l*rr.choice([.62, .76, 1.18]), solid=False, op=.5)
    rock([(60, 520), (74, 452), (92, 430), (118, 424), (134, 456), (150, 520)], .50, 2); rock([(180, 520), (190, 482), (206, 470), (222, 488), (230, 520)], .54, 3)
    rock([(430, 640), (452, 560), (500, 520), (540, 470), (600, 440), (660, 430), (740, 400), (820, 392), (900, 370), (1020, 350), (1020, 680), (430, 680)], .44, 4)
    s.path('M540 472Q640 426 740 404Q880 380 1020 354L1020 338Q880 366 740 390Q630 412 540 472Z', .40, hue=GR)
    hs = ['#e8d8bc', '#d8694a', '#6f9aa8', '#e2b45a', '#c8d0c8']; i = 0
    for x, y, w, h, d in [(596, 446, 40, 34, 26), (668, 432, 42, 38, 28), (744, 412, 44, 38, 30), (826, 398, 44, 40, 30), (910, 378, 46, 40, 34)]: s.gable(x, y, w, h, 24, .66-.05*i, deep=d, hue=hs[i], rl=.2, wins=(2, 1), lit=i % 2 == 0 or None, eave=3); i += 1
    s.path('M470 648L1020 620L1020 690L470 690Z', .26); i = 0
    for x, y, w, h, d in [(520, 646, 46, 44, 28), (600, 642, 48, 52, 28), (684, 638, 46, 46, 30), (768, 634, 50, 54, 28), (854, 630, 50, 48, 32), (944, 626, 54, 54, 34)]: s.gable(x, y, w, h, 28, .62-.045*i, deep=d, hue=hs[(i+2) % 5], rl=.18, wins=(2, 2), lit=i % 2 == 1 or None, eave=3); i += 1
    s.path('M300 700L470 676L1020 676L1020 706L480 706L310 716Z', .18); s.rect(296, 650, 20, 60, .70); s.rect(292, 646, 28, 6, .3); s.dome(306, 646, 9, .36, 1, 6, hue='#c8402c'); s.lamp(306, 640, 9); [s.boat(x, y, w, .13) for x, y, w in [(520, 724, 70), (640, 740, 84), (780, 728, 74)]]; [s.line(x, y-8, x, y-56, 2, .13) for x, y in [(555, 724), (682, 740), (817, 728)]]; s.boat(140, 620, 70, .15, sail=.84)
    rock([(-20, 1010), (-20, 760), (60, 740), (130, 780), (220, 800), (300, 860), (380, 900), (460, 1010)], .16, 6); rock([(620, 1010), (700, 900), (820, 860), (900, 800), (1020, 780), (1020, 1010)], .13, 7); [s.lamp(x, 676, 8, 26) for x in (500, 660, 830)]; s.birds(240, 390); return s
def blossom():      # an orchard in flower
    P = '#eeaabf'; s = Scene('blossom', (.36, .497, .044), .51, keep=.34, seed=6); s.land(496, 24, 4, .66, .54); s.land(524, 24, 11, .54, .40, hue=GR); r = s.r; [s.tree(x, 552+r.uniform(-4, 4), r.uniform(26, 36), .62, hue=P, light=1.2) for x in range(20, 1000, 34) if not 640 < x < 860]
    s.land(556, 14, 6, .52, .32, n=3, hue=GR); s.gable(690, 584, 58, 40, 24, .78, deep=84, hue='#f0e2c8', rl=.36, rhue='#b5502f', wins=(2, 1), lit=True, eave=5); s.rect(790, 520, 10, 18, .4); s.cypress(668, 588, 100, .13); s.cypress(850, 590, 116, .12); s.cypress(872, 592, 86, .12)
    for y, h, n in [(606, 62, 11), (650, 92, 8), (716, 138, 6)]:
        s.land(y-4, 6, int(y), .46-.0007*(y-600), .24, n=2, hue=GR)
        for i in range(n):
            x = 1000*(i+.5)/n+(h*.3 if n == 8 else 0); 
            if n == 6 and 2 <= i <= 3: continue
            if n == 8 and i == 3: continue
            s.tree(x, y+6, h, .66, hue=P, trunk=.14, light=1.22, wide=1.1)
    s.land(760, 14, 9, .36, .14, n=3, hue=GR); [s.oval(r.uniform(0, 1000), r.uniform(640, 860), 4, 2.6, r.uniform(.6, .85), hue=P, solid=False) for _ in range(110)]; [s.line(x, y, x+r.uniform(-3, 3), y-r.uniform(10, 26), 1.8, .3, hue=GR) for x, y in [(r.uniform(0, 1000), r.uniform(770, 800)) for _ in range(90)]]
    s.lamp(660, 590, 7, 24); s.birds(470, 380, l=.3); return s
def moshav():      # an Israeli village: red roofs, a water tower, cypresses, fields
    s = Scene('moshav', (.36, .497, .044), .51, keep=.16, seed=8); s.land(494, 26, 9, .66, .54); s.land(524, 22, 17, .52, .36); s.land(562, 12, 5, .46, .28, n=3, hue=GR)
    x = 640; [s.line(x+a, 560, x+a*.8, 420, 5, .34) for a in (-26, 26)]; s.path(f'M{x-22} 500L{x+22} 460M{x+22} 500L{x-22} 460', .34, stroke=2.4); s.rect(x-38, 372, 76, 50, s.lin(x-38, 0, x+38, 0, [.72, .44], '#e6dccb'), hue='#e6dccb'); s.dome(x, 373, 38, .56, .3, 8); s.rect(x-42, 418, 84, 6, .3)
    [s.tree(a, 582, h, .19, hue='#55692f') for a, h in [(470, 60), (560, 74), (700, 66), (826, 80), (980, 70)]]
    T = '#c4553a'
    for i, (x, y, w, h) in enumerate([(430, 604, 92, 36), (570, 610, 100, 38), (724, 612, 104, 40), (884, 616, 110, 42)]):
        l = .80-.08*i; s.rect(x, y-h, w, h, s.lin(x, 0, x+w, 0, [l, l*.7], '#f4ead8'), hue='#f4ead8'); s.poly([(x-9, y-h+2), (x+w*.22, y-h-30), (x+w*.78, y-h-30), (x+w+9, y-h+2)], s.lin(x, 0, x+w, 0, [.46-.03*i, .28-.02*i], T), hue=T); s.poly([(x+w*.78, y-h-30), (x+w+9, y-h+2), (x+w*.62, y-h+2)], .24-.02*i, hue=T, solid=False); s.hole(x+10, y-h*.74, 15, 14, .12, True); s.hole(x+w*.42, y-h*.72, 14, h*.72, .16); s.hole(x+w-28, y-h*.74, 16, 14, .12, True); s.rect(x+w*.3, y-h-42, 16, 9, .7, hue='#ffffff'); s.line(x+w*.3+8, y-h-34, x+w*.3+8, y-h-28, 2, .3)
    [s.cypress(a, b, h, .12) for a, b, h in [(544, 612, 120), (704, 616, 104), (866, 620, 130), (408, 608, 96)]]; s.land(622, 8, 4, .46, .24, n=3, hue=GR)
    for k in range(13): x0 = 330+k*30; x1 = -500+k*170; s.path(f'M{x0} 640L{x1} 1010L{x1+74} 1010L{x0+13} 640Z', .24 if k % 2 else .33, solid=False, op=.75, hue='#7a5a34' if k % 2 else GR)
    s.poly([(118, 690), (118, 646), (152, 646), (160, 664), (188, 666), (190, 690)], .30, hue='#c9482f'); s.hole(124, 650, 22, 16, .12); s.oval(136, 690, 19, 19, .11); s.oval(178, 696, 12, 12, .11); s.oval(136, 690, 7, 7, .6, solid=False); s.oval(178, 696, 4, 4, .6, solid=False)
    [s.lamp(a, 634, 8, 30) for a in (560, 712, 872)]; s.land(860, 18, 6, .16, .08, n=3); s.birds(210, 390); return s
def levant():      # an old stone port, with arches and domes
    s = Scene('levant', (.27, .490, .044), .50, water=(.51, .62), seed=6); s.path('M-20 502L-20 486Q60 470 130 478Q190 486 240 502Z', .56); s.sea(500, .50, .14, seed=4); C = '#e3bf8c'
    def house(x, y, w, h, l, dome=0, arch=0):
        s.rect(x, y-h, w, h, s.lin(x, 0, x+w, 0, [l, l*.72], C), hue=C); s.rect(x-2, y-h-3, w+4, 5, l*1.08, hue=C)
        if dome: s.dome(x+w/2, y-h-2, dome, l*1.05, .72, 7, hue=C)
        n = max(1, int(w//26)); [s.hole(x+w*(a+.5)/n-5, y-h*.80, 10, 17, .13, None, arch=True) for a in range(n)]
        if h > 74: [s.hole(x+w*(a+.5)/n-5, y-h*.46, 10, 17, .13, None, arch=True) for a in range(n)]
    s.rect(852, 330, 26, 200, s.lin(852, 0, 878, 0, [.66, .42], C), hue=C); s.rect(846, 372, 38, 7, .5); s.poly([(850, 332), (865, 276), (880, 332)], .32, hue='#4f8a78'); s.light('dot', 865, 354, 6)
    house(748, 520, 100, 90, .60, 44); s.dome(798, 428, 47, .42, .85, 14, hue='#4f8a78'); house(884, 520, 70, 100, .50); house(950, 516, 80, 84, .44, 26); house(660, 530, 80, 76, .66); house(600, 540, 62, 62, .70, 22); house(700, 566, 76, 74, .62, 24); house(776, 570, 90, 80, .56); house(866, 570, 80, 72, .50, 26); house(944, 572, 90, 88, .42); house(560, 574, 72, 62, .70); house(632, 580, 72, 70, .66)
    s.rect(500, 570, 530, 80, s.lin(500, 0, 1000, 0, [.58, .32], C), hue=C); [s.path(f'M{x} 650L{x} 612A17 17 0 0 1 {x+34} 612L{x+34} 650Z', .13, solid=False) for x in range(520, 1000, 54)]; [s.light('arch', x+17, 650, 26, 42) for x in (520, 682, 844, 952)]; [s.rect(504+a*19, 562, 11, 10, .56-.006*a, hue=C) for a in range(28)]; [s.line(500, 584+b*22, 1020, 584+b*22, 1, .34, solid=False, op=.5) for b in range(3)]
    s.path('M360 676L500 648L1020 648L1020 690L500 690L372 692Z', .24); s.rect(376, 630, 22, 50, .60, hue=C); s.rect(371, 624, 32, 8, .46); s.lamp(387, 618, 9)
    for x, y, w, c in [(560, 710, 80, '#3f7fa8'), (690, 722, 90, '#c9482f'), (850, 712, 84, '#3f8a6a')]: s.boat(x, y, w, .22); s.line(x+w*.45, y-8, x+w*.45, y-60, 2, .14); s.path(f'M{x+3} {F(y-w*.12)}L{x+w-3} {F(y-w*.135)}', .5, stroke=3, solid=False, hue=c)
    s.boat(120, 590, 60, .16, sail=.82); s.palm(660, 574, 130, .12, .06); s.palm(932, 570, 150, .12, -.08); [s.lamp(x, 652, 8, 22) for x in (608, 770, 930)]; s.land(880, 24, 8, .15, .08, n=3); s.birds(330, 380); return s
ALL = [tropic, jungle, dunes, canyon, snow_, alps, green, farm, terraces, forest, cliffs, blossom, moshav, levant]
