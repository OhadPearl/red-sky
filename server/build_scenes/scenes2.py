from kit import *
def pagoda_(name, bloom):      # a pagoda among the hills; bloom: with cherry trees in flower
    s = Scene(name, (.31, .497, .043), .51, keep=.30 if bloom else .08, seed=5)
    s.path('M-20 520Q170 500 300 396L330 372L372 372L404 398Q540 500 760 520Z', s.lin(300, 0, 700, 0, [.60, .46])) if not bloom else None
    if not bloom: s.poly([(286, 408), (330, 372), (372, 372), (418, 410), (396, 404), (378, 424), (356, 402), (334, 424), (312, 400)], .92)
    s.land(500, 18, 11, .62, .50); s.mist(500, 60, .85, .45); s.land(540, 26, 18, .46, .32); s.mist(560, 60, .75, .35)
    s.land(600, 18, 23, .34, .20, n=3)
    x = 720; y = 604; w = 118; R = '#9c3b2e'
    s.rect(x-w*.62, y-10, w*1.24, 14, .34)
    for i in range(5):
        h = 42-i*3; ww = w*(1-.12*i); s.rect(x-ww*.40, y-h, ww*.8, h, s.lin(x-ww*.4, 0, x+ww*.4, 0, [.46, .26], R), hue=R)
        for a in (-.22, 0, .22): s.hole(x+ww*a-5, y-h*.62, 10, h*.42, .1, True)
        e = ww*.78; s.path(f'M{F(x-e)} {F(y-h+3)}Q{F(x-ww*.44)} {F(y-h-3)} {F(x-ww*.30)} {F(y-h-20)}L{F(x+ww*.30)} {F(y-h-20)}Q{F(x+ww*.44)} {F(y-h-3)} {F(x+e)} {F(y-h+3)}Q{F(x+ww*.5)} {F(y-h+7)} {F(x)} {F(y-h+7)}Q{F(x-ww*.5)} {F(y-h+7)} {F(x-e)} {F(y-h+3)}Z', .13); y -= h+18
    s.line(x, y, x, y-46, 3, .14)
    for a in range(4): s.line(x-7+a, y-10-a*8, x+7-a, y-10-a*8, 2, .14)
    for a, w2 in [(470, 60), (560, 74), (850, 70), (930, 80)]:      # low houses with wide roofs
        yy = 616+(a % 7)*2; s.rect(a, yy-30, w2, 30, .40); s.path(f'M{a-12} {yy-28}Q{a+4} {yy-34} {a+12} {yy-54}L{a+w2-12} {yy-54}Q{a+w2-4} {yy-34} {a+w2+12} {yy-28}Z', .16)
        for b in range(int(w2//16)): s.hole(a+6+b*16, yy-23, 9, 14, .12)
    # a gate in the water
    s.sea(650, .42, .14, seed=4); s.path('M430 640Q700 622 1020 632L1020 668Q700 676 520 662Z', .22)
    T = '#c9412c'; s.poly([(196, 700), (201, 590), (210, 590), (210, 700)], .36, hue=T); s.poly([(290, 700), (290, 590), (299, 590), (304, 700)], .36, hue=T); s.path('M168 584Q250 596 332 584L328 572Q250 584 172 572Z', .28, hue=T); s.rect(186, 606, 128, 8, .34, hue=T); s.rect(245, 592, 10, 16, .3, hue=T)
    for i in range(3): s.rect(196+i*4, 708+i*9, 108-i*14, 2, .3, solid=False, op=.5)
    s.land(860, 20, 9, .15, .08, n=3)
    if bloom:
        P = '#e79ab4'
        for a, b, h in [(400, 640, 74), (640, 622, 66), (812, 624, 80), (900, 640, 92), (980, 632, 76), (520, 640, 60)]: s.tree(a, b, h, .62, hue=P, light=1.2)
        s.path('M1020 300Q900 330 800 300Q720 290 640 330M900 322Q860 370 810 380M800 300Q770 260 720 256M960 312Q940 270 900 250', .13, stroke=8)
        r = s.r
        for _ in range(120):
            t = r.random(); q = [(1000-360*t, 306+14*math.sin(t*7)), (900-90*t, 322+58*t), (800-80*t, 300-44*t), (960-60*t, 312-62*t)][r.randrange(4)]; a, b = q[0]+r.gauss(0, 13), q[1]+r.gauss(0, 13); s.oval(a, b, r.uniform(5, 10), r.uniform(5, 9), r.uniform(.58, .82), hue=P)
        for _ in range(30): s.oval(r.uniform(100, 980), r.uniform(330, 640), 3.4, 2.2, .72, hue=P, solid=False)
    else:
        for a, b, h in [(400, 640, 80), (440, 636, 60), (640, 622, 70), (820, 624, 84), (900, 640, 60), (980, 632, 96)]: s.pine(a, b, h, .12)
    for a in (470, 660, 790): s.lamp(a, 634, 7, 14)
    return s
def pagoda(): return pagoda_('pagoda', 0)
def sakura(): return pagoda_('sakura', 1)
def siam():      # stupa and tiered roofs on a river, houses on stilts
    s = Scene('siam', (.33, .497, .044), .51, water=(.60, .70), seed=6); s.land(498, 14, 8, .66, .54); s.land(528, 16, 2, .46, .30); s.rect(-10, 560, 1020, 40, .24)
    G = '#d9a43a'
    s.path('M590 566L604 520Q612 470 640 440Q656 420 660 330L664 270L668 330Q672 420 688 440Q716 470 724 520L738 566Z', s.lin(590, 0, 738, 0, [.70, .40], G), hue=G)
    for y, w in [(520, 60), (482, 42), (444, 24), (404, 13)]: s.rect(664-w, y, w*2, 5, .34)
    for i in range(3):      # the hall
        x0, y0, w = 776+i*18, 520-i*34, 210-i*36; s.path(f'M{x0-16} {y0+6}Q{x0+w*.28} {y0-16} {x0+w/2} {y0-78}Q{x0+w*.72} {y0-16} {x0+w+16} {y0+6}L{x0+w+4} {y0+12}Q{x0+w*.68} {y0-6} {x0+w/2} {y0-52}Q{x0+w*.32} {y0-6} {x0-4} {y0+12}Z', .40-.05*i, hue='#b5442c'); s.path(f'M{x0-4} {y0+12}Q{x0+w*.32} {y0-6} {x0+w/2} {y0-52}Q{x0+w*.68} {y0-6} {x0+w+4} {y0+12}Z', .56-.05*i, hue=G); s.path(f'M{x0-16} {y0+6}q-8 -4 -6 -16M{x0+w+16} {y0+6}q8 -4 6 -16', .5, stroke=3, hue=G)
    s.line(881, 376, 881, 352, 3, .5, hue=G); s.rect(784, 530, 194, 50, .50)
    for x in range(796, 970, 24): s.rect(x, 530, 7, 50, .66); s.hole(x+10, 540, 9, 40, .12, True)
    for x, w in [(400, 66), (486, 58)]:
        s.rect(x, 560, w, 30, .34); s.path(f'M{x-12} 562Q{x+w*.3} 548 {x+w/2} 520Q{x+w*.7} 548 {x+w+12} 562Z', .16)
        for a in range(3): s.hole(x+8+a*19, 567, 9, 13, .1)
        for a in range(4): s.line(x+4+a*(w-8)/3, 590, x+4+a*(w-8)/3, 622, 3, .12)
    s.sea(604, .48, .14, seed=2); s.rect(560, 578, 470, 30, .2)
    for a in range(18): s.rect(566+a*26, 570, 5, 10, .3)
    for x, y, h, k in [(380, 612, 150, -.14), (354, 616, 110, .12), (572, 580, 120, -.08), (756, 576, 130, .1), (1000, 590, 170, -.12)]: s.palm(x, y, h, .11, k)
    s.path('M110 700Q180 716 300 700L330 676Q310 712 280 718L160 720Q120 716 110 700Z', .12); s.path('M190 700Q225 672 262 700Z', .34); s.oval(150, 690, 5, 6, .12); s.rect(146, 694, 8, 12, .12); s.lamp(196, 690, 6); s.lamp(700, 590, 7, 14); s.lamp(840, 592, 7, 14); s.land(900, 22, 6, .15, .08, n=3); s.birds(210, 400); return s
def india():      # domes and steps down to the water
    s = Scene('india', (.27, .495, .044), .505, water=(.60, .70), seed=7); s.land(490, 16, 4, .68, .56); s.land(516, 16, 14, .52, .38)
    W = '#ecd3a8'
    s.rect(520, 440, 330, 130, s.lin(520, 0, 850, 0, [.66, .42], W), hue=W); s.rect(512, 434, 346, 9, .72, hue=W); s.bulb(686, 436, 66, .70, hue=W)
    s.rect(622, 420, 128, 20, .6, hue=W)
    for x in (560, 812): s.rect(x-20, 412, 40, 6, .6, hue=W); [s.rect(x+a, 416, 5, 22, .56, hue=W) for a in (-18, -3, 13)]; s.bulb(x, 412, 20, .66, hue=W)
    for x, y in [(500, 250), (872, 250)]:
        s.poly([(x-11, 580), (x-7, y+30), (x+7, y+30), (x+11, 580)], s.lin(x-11, 0, x+11, 0, [.74, .46], W), hue=W); s.bulb(x, y+30, 13, .66, hue=W)
        for b in (110, 200): s.rect(x-13, y+b, 26, 6, .56, hue=W)
        s.light('dot', x, y+70, 5)
    s.path('M656 570L656 486A30 34 0 0 1 716 486L716 570Z', .2); s.light('arch', 686, 570, 34, 64)
    for x in (536, 572, 608, 738, 774, 810): s.hole(x, 462, 20, 34, .16, True, arch=True); s.hole(x, 514, 20, 38, .16, None, arch=True)
    for x, w, h in [(380, 60, 70), (438, 50, 96), (900, 56, 92), (952, 70, 70)]:
        s.rect(x, 576-h, w, h, .46 if x < 600 else .30); [s.hole(x+7+a*16, 576-h+12+b*28, 8, 15, .1, arch=True) for a in range(int(w//16)) for b in range(int(h//30))]
        s.rect(x-2, 572-h, w+4, 5, .54 if x < 600 else .36)
    for i in range(6): s.rect(360-i*14, 570+i*8, 680+i*14, 9, .50-.045*i)
    s.sea(616, .48, .14, seed=6)
    for x in (390, 470, 930): s.path(f'M{x-20} 590Q{x} 566 {x+20} 590Z', .62); s.line(x, 576, x, 604, 2.4, .2)
    s.boat(130, 690, 110, .13); s.oval(180, 660, 6, 7, .13); s.rect(175, 664, 10, 16, .13); s.boat(420, 660, 60, .16); s.lamp(520, 616, 8, 20); s.lamp(860, 616, 8, 20); s.palm(960, 580, 170, .12, -.1); s.palm(1004, 584, 130, .12, .06); s.land(900, 20, 7, .15, .08, n=3); s.birds(330, 360); return s
def latin():      # a colonial town under a volcano
    s = Scene('latin', (.29, .497, .043), .51, seed=9); s.land(500, 14, 6, .68, .56)
    s.path('M250 530Q430 480 520 372L540 356L574 360L588 374Q680 480 900 530Z', s.lin(420, 0, 740, 0, [.58, .38])); s.path('M548 356Q520 330 548 310Q590 296 580 270Q600 250 640 254Q612 280 618 300Q606 330 572 360Z', .66, solid=True, op=.9); s.path('M520 372L540 356L574 360L588 374L576 392L566 378L552 398L540 380Z', .78)
    s.land(536, 20, 21, .44, .30); s.land(584, 14, 3, .40, .26, n=3)
    Y = '#e9c06a'
    s.rect(630, 440, 140, 150, .66, hue=Y); s.path('M630 442Q650 400 700 384Q750 400 770 442Z', .70, hue=Y); s.line(700, 384, 700, 358, 3, .3); s.line(692, 368, 708, 368, 3, .3)
    for x in (598, 766):
        s.rect(x, 396, 38, 194, s.lin(x, 0, x+38, 0, [.72, .48], Y), hue=Y); s.rect(x-4, 392, 46, 7, .8, hue='#fff3da'); s.rect(x+4, 366, 30, 28, .62, hue=Y); s.dome(x+19, 367, 17, .40, 1, 12, hue='#b5563a'); s.hole(x+13, 372, 12, 22, .1, True, arch=True); s.hole(x+13, 414, 12, 26, .1, True, arch=True)
    s.hole(684, 526, 32, 64, .14, True, arch=True); s.oval(700, 468, 13, 13, .2, solid=False); s.light('lamp', 700, 468, 9)
    hs = ['#d9694a', '#e4b04c', '#5b9a9a', '#cf7f9a', '#e8d9b0', '#7c9c5a']; x = 392
    for i in range(12):
        w = [52, 60, 48, 56][i % 4]; h = [44, 52, 40, 58][i*3 % 4]; l = (.58, .66, .46, .56, .72, .48)[i % 6]*(1-.02*i)
        if 590 < x+w and x < 804: x = max(x, 806) if x > 560 else x
        if x > 1000: break
        s.rect(x, 604-h, w, h, l, hue=hs[i % 6]); s.poly([(x-3, 604-h), (x+6, 604-h-13), (x+w-6, 604-h-13), (x+w+3, 604-h)], .34, hue='#a8472f'); s.hole(x+8, 604-h*.62, 10, 16, .12); s.hole(x+w-19, 604-h*.5, 11, h*.5, .12); x += w+1
    s.rect(380, 602, 640, 14, .3); s.land(614, 10, 9, .40, .18, n=3); s.land(770, 36, 12, .20, .09, n=3)
    for x, y, h in [(70, 700, 120), (128, 720, 84)]:      # agaves and a cactus
        for a in range(9): t = math.pi*(a+.5)/9; s.path(f'M{x-5} {y}Q{F(x+math.cos(t)*h*.3)} {F(y-math.sin(t)*h*.5)} {F(x+math.cos(t)*h*.62)} {F(y-math.sin(t)*h*.72)}Q{F(x+math.cos(t)*h*.34+6)} {F(y-math.sin(t)*h*.36)} {x+5} {y}Z', .11)
    for x in (440, 560, 830, 940): s.lamp(x, 622, 8, 28)
    s.palm(880, 604, 130, .12, .08); s.palm(560, 590, 110, .12, -.1); s.birds(170, 390); return s
def savanna():      # round huts and flat trees in the grass
    s = Scene('savanna', (.42, .492, .050), .505, seed=3); s.path('M560 520L640 470Q700 440 760 448L840 452Q900 470 1020 520Z', .56); s.land(506, 8, 5, .66, .52); s.land(548, 14, 14, .54, .36); 
    for x, h in [(80, 44), (250, 34), (900, 40), (330, 26)]: s.acacia(x, 552, h, .24)
    s.land(606, 16, 7, .46, .24, n=3)
    for x, y, w in [(612, 626, 76), (704, 642, 92), (820, 634, 84), (908, 654, 96)]:
        s.rect(x+w*.12, y-w*.42, w*.76, w*.42, s.lin(x, 0, x+w, 0, [.50, .28])); s.path(f'M{x-6} {F(y-w*.36)}Q{F(x+w*.3)} {F(y-w*.56)} {F(x+w/2)} {F(y-w*1.0)}Q{F(x+w*.7)} {F(y-w*.56)} {x+w+6} {F(y-w*.36)}Q{F(x+w/2)} {F(y-w*.26)} {x-6} {F(y-w*.36)}Z', s.lin(x, 0, x+w, 0, [.36, .16])); s.line(x+w/2, y-w*1.06, x+w/2, y-w*.98, 3, .16); s.hole(x+w*.4, y-w*.27, w*.2, w*.27, .09, True, arch=True)
        for a in range(5): s.path(f'M{F(x+w/2)} {F(y-w*.98)}Q{F(x+w*(.38+.06*a))} {F(y-w*.55)} {F(x+w*(.05+.225*a))} {F(y-w*.36)}', .2, solid=False, op=.5, stroke=1.2)
    s.acacia(190, 660, 250, .10, 1.0)
    # a giraffe
    x, y = 380, 640; s.path(f'M{x} {y}L{x+3} {y-46}L{x} {y-62}Q{x+16} {y-76} {x+38} {y-80}L{x+62} {y-140}L{x+60} {y-148}L{x+64} {y-150}L{x+80} {y-142}L{x+78} {y-137}L{x+68} {y-136}L{x+54} {y-78}L{x+50} {y-50}L{x+52} {y}L{x+47} {y}L{x+44} {y-48}L{x+38} {y-50}L{x+38} {y}L{x+33} {y}L{x+31} {y-50}L{x+14} {y-48}L{x+14} {y}L{x+9} {y}L{x+8} {y-46}L{x+5} {y}Z', .12)
    s.land(730, 22, 8, .26, .10, n=3); r = s.r
    for _ in range(150):
        x = r.uniform(-10, 1010); y = 752+r.uniform(-14, 30); h = r.uniform(20, 54); s.path(f'M{F(x)} {F(y)}Q{F(x+r.uniform(-4, 4))} {F(y-h*.6)} {F(x+r.uniform(-14, 14))} {F(y-h)}', r.uniform(.12, .24), stroke=1.8)
    s.lamp(690, 660, 11); s.birds(560, 400); return s
def city():      # towers over a river, with a bridge
    s = Scene('city', (.32, .498, .042), .51, water=(.60, .72), seed=11); s.land(506, 8, 5, .62, .52); r = s.r
    for x, w, h, l in [(20, 40, 60, .56), (64, 30, 90, .54), (100, 44, 50, .55), (150, 36, 74, .53), (420, 34, 96, .54), (460, 40, 60, .52), (504, 30, 130, .52), (540, 44, 80, .50)]: s.rect(x, 540-h, w, h, l)
    s.rect(-10, 538, 1020, 60, .30)
    for x, w, h, l, c, n, rf in [(560, 46, 170, .46, 4, 13, None), (612, 40, 236, .42, 3, 18, 'step'), (654, 58, 150, .48, 5, 11, None), (716, 44, 312, .38, 4, 24, 'mast'), (764, 52, 206, .42, 4, 15, 'step'), (818, 42, 262, .34, 3, 20, 'point'), (866, 60, 160, .38, 5, 12, None), (930, 46, 220, .32, 4, 16, 'mast'), (980, 50, 140, .32, 4, 10, None)]: s.block(x, 590, w, h, l, c, n, side=8, roof=rf)
    for x, w, h, l, c, n in [(520, 60, 74, .40, 5, 5), (590, 74, 90, .36, 6, 6), (674, 60, 70, .38, 5, 5), (742, 80, 84, .32, 7, 6), (836, 66, 66, .30, 5, 4), (912, 100, 78, .27, 8, 5)]: s.block(x, 604, w, h, l, c, n)
    s.rect(500, 600, 520, 12, .15); s.sea(610, .48, .13, seed=3)
    # the bridge
    s.rect(-10, 590, 520, 9, .16)
    for x in (120, 380): s.rect(x-7, 440, 5, 190, .18); s.rect(x+3, 440, 5, 190, .18); [s.rect(x-7, y, 15, 5, .18) for y in (446, 490, 540)]
    s.path('M-20 520Q60 470 120 442Q250 640 380 442Q440 500 510 590', .18, stroke=3.4)
    for x in range(136, 370, 13): t = (x-120)/260; y = 442*(1-t)**2+2*640*t*(1-t)+442*t*t; s.line(x, y, x, 590, 1, .2)
    for x in range(10, 500, 44): s.lamp(x, 584, 6)
    for x in range(560, 1000, 62): s.lamp(x, 612, 6, 12)
    s.path('M560 690L700 690Q694 706 680 708L584 708Q566 704 560 690Z', .12); s.rect(590, 674, 80, 17, .3); [s.win(597+a*14, 679, 8, 6) for a in range(5)]
    s.land(900, 18, 7, .14, .08, n=3); return s
def suburb():      # a modern small town: wide houses, trees, a water tower
    s = Scene('suburb', (.36, .497, .043), .51, seed=5, keep=.16); s.land(498, 14, 8, .66, .54); s.land(522, 14, 3, .50, .36)
    x, y = 742, 380; [s.line(a, 530, x+(a-x)*.62, y+20, 4, .24) for a in (x-44, x-16, x+16, x+44)]; s.line(x-38, 480, x+38, 480, 3, .24); s.rect(x-4, y+20, 8, 130, .24); s.path(f'M{x-44} {y-18}Q{x} {y-54} {x+44} {y-18}L{x+44} {y+10}Q{x} {y+38} {x-44} {y+10}Z', s.lin(x-44, 0, x+44, 0, [.60, .36])); s.rect(x-46, y-8, 92, 5, .3)
    for x, h in [(420, 70), (560, 84), (690, 70), (850, 90), (960, 100)]: s.tree(x, 560, h, .24, hue='#5d6b35')
    s.land(568, 10, 9, .44, .26, n=3, hue='#6f7a3a')
    hs = ['#e9dcc0', '#8fa7b8', '#d9a86a', '#b86a50']
    for i, (x, y, w, h, d) in enumerate([(404, 610, 56, 46, 66), (560, 616, 60, 50, 74), (728, 622, 64, 52, 78), (904, 628, 70, 56, 90)]):
        s.gable(x, y, w, h, 34, (.72, .52, .60, .40)[i], deep=d, hue=hs[i], rl=.20, wins=(2, 2), lit=True, eave=5); s.rect(x+w+d*.62, y-h-44, 10, 24, .3); s.rect(x+w, y-20, d*.5, 3, .5); s.rect(x+w+4, y-18, 3, 18, .5); s.rect(x+w+d*.42, y-18, 3, 18, .5)
    s.path('M300 1010Q520 700 1020 652L1020 700Q700 760 640 1010Z', .26); s.path('M452 1010Q640 720 1020 676', .6, solid=False, op=.6, stroke=4)
    s.path('M-20 640Q300 620 700 650L560 690Q440 740 300 1010L-20 1010Z', s.lin(0, 0, 700, 0, [.36, .20], '#6f7a3a'), hue='#6f7a3a')
    for x in range(20, 460, 22): s.rect(x, 640+abs(x-240)*.02, 6, 26, .78, hue='#f0e6d6')
    s.rect(14, 648, 452, 4, .78, hue='#f0e6d6')
    for x, y, h in [(120, 640, 150), (250, 640, 104), (536, 622, 76), (704, 630, 70), (880, 634, 80)]: s.tree(x, y, h, .15, hue='#4a5a30')
    for x, y, p in [(500, 716, 60), (690, 690, 48), (850, 676, 42)]: s.lamp(x, y, 10, p)
    return s
def onion():      # wooden houses, birches and golden onion domes
    s = Scene('onion', (.29, .497, .042), .51, keep=.20, seed=4); s.land(498, 10, 8, .66, .54); s.land(522, 12, 3, .50, .34); [s.pine(x, 540, h, .26, w=.36) for x, h in [(330, 40), (352, 54), (376, 44), (402, 60), (430, 48), (930, 66), (960, 80), (990, 60)]]
    W = '#f3ead8'; G = '#dba63a'
    s.rect(600, 430, 210, 140, s.lin(600, 0, 810, 0, [.84, .56], W), hue=W); s.rect(594, 424, 222, 9, .6, hue='#3f7d6a')
    for x, y, q in [(632, 424, 19), (778, 424, 19), (668, 410, 17), (744, 410, 17)]: s.rect(x-q*.6, y-34, q*1.2, 38, .78, hue=W); s.bulb(x, y-34, q, .56, hue=G, cross=True); s.hole(x-3, y-26, 6, 20, .14, True, arch=True)
    s.rect(686, 356, 40, 70, .82, hue=W); s.bulb(706, 358, 33, .62, hue=G, cross=True); [s.hole(x, 372, 8, 32, .14, True, arch=True) for x in (691, 702, 713)]
    for x in range(614, 800, 27): s.hole(x, 470, 11, 32, .14, True, arch=True)
    s.path('M688 570L688 536A18 18 0 0 1 724 536L724 570Z', .2)
    s.rect(852, 400, 46, 170, s.lin(852, 0, 898, 0, [.78, .5], W), hue=W); s.poly([(848, 402), (875, 340), (902, 402)], .34, hue='#3f7d6a'); s.bulb(875, 344, 11, .56, hue=G, cross=True); s.hole(866, 416, 18, 34, .14, True, arch=True)
    s.land(572, 10, 11, .42, .22, n=3)
    for x, y, w, h, d, l in [(420, 610, 54, 36, 44, .34), (530, 622, 60, 40, 50, .30), (800, 620, 62, 40, 50, .26), (916, 632, 66, 42, 60, .22)]: s.gable(x, y, w, h, 36, l, deep=d, rl=.12, wins=(3, 1), lit=True); [s.rect(x, y-h+a*8, w, 1.4, l*.7, solid=False) for a in range(1, 5)]; s.rect(x+w+d*.5, y-h-46, 9, 22, .2)
    s.land(660, 16, 7, .34, .14, n=3); r = s.r
    for x, h in [(60, 330), (110, 290), (176, 350)]:      # birches
        s.poly([(x-7, 830), (x-3, 760-h), (x+3, 760-h), (x+7, 830)], .82, hue='#ffffff')
        for a in range(9): s.rect(x-6+(a % 2)*5, 780-a*h/10, 7, 3, .15, solid=False)
        for _ in range(34): a = r.uniform(0, 6.28); q = r.random()**.6; s.oval(x+math.cos(a)*50*q, 760-h*.80+math.sin(a)*88*q, r.uniform(9, 17), r.uniform(7, 12), r.uniform(.22, .42), hue='#a8963e')
    s.land(790, 20, 15, .16, .08, n=3); s.lamp(620, 648, 8, 22); s.lamp(760, 654, 8, 22); s.birds(380, 400); return s
ALL = [pagoda, sakura, siam, india, latin, savanna, city, suburb, onion]
