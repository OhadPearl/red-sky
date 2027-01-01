"""Flat pictures of landscapes, drawn by numbers: each scene is an SVG in thousandths of the picture, with a mask of its land and a list of its lights."""
import math, random, json, subprocess, pathlib
STOPS = ['#120d24', '#241634', '#4a2238', '#7d2f35', '#b53f2b', '#d96236', '#e88748', '#f2b271', '#f8dcae', '#fdf3e0']
def rgb(h): return [int(h[i:i+2], 16)/255 for i in (1, 3, 5)]
def hx(c): return '#' + ''.join('%02x' % max(0, min(255, round(x*255))) for x in c)
def lum(c): return c[0]*.3 + c[1]*.5 + c[2]*.2
LS = [lum(rgb(s)) for s in STOPS]
def col(l):
    l = max(LS[0], min(LS[-1], l))
    for i in range(len(LS)-1):
        if l <= LS[i+1]:
            t = (l-LS[i])/(LS[i+1]-LS[i]); a, b = rgb(STOPS[i]), rgb(STOPS[i+1]); return hx([x+(y-x)*t for x, y in zip(a, b)])
def tint(h, l):
    c = rgb(h); m = lum(c)
    if l <= m: return hx([x*l/m for x in c])
    t = (l-m)/(1-m); return hx([x+(1-x)*t for x in c])
def F(v): return ('%.1f' % v).rstrip('0').rstrip('.')
def pts(p): return 'M' + 'L'.join(F(x)+' '+F(y) for x, y in p) + 'Z'
class Scene:
    def __init__(s, name, sun, hor, top=.3, keep=.08, water=None, seed=1, sky=(.93, .26)):
        s.name, s.sun, s.hor, s.top, s.keep, s.water = name, sun, hor, top, keep, water
        s.r = random.Random(seed); s.defs = []; s.body = []; s.mask = []; s.L = {}; s.n = 0; s.hue = None
        g = s.radial(sun[0]*1000, sun[1]*1000, 900, [(0, sky[0]), (.16, sky[0]-.06), (.45, .62), (.75, .4), (1, sky[1])]); s.body.append(f'<rect width="1000" height="1000" fill="{g}"/>')
    # colours: a number is a luminance in the house palette, or in the hue that is set; text is a colour or a gradient
    def c(s, v, hue=None):
        if isinstance(v, str): return v
        h = hue or s.hue; return tint(h, v) if h else col(v)
    def radial(s, x, y, r, st, hue=None):
        s.n += 1; s.defs.append(f'<radialGradient id="g{s.n}" gradientUnits="userSpaceOnUse" cx="{F(x)}" cy="{F(y)}" r="{F(r)}">' + ''.join(f'<stop offset="{o}" stop-color="{s.c(v, hue)}"/>' for o, v in st) + '</radialGradient>'); return f'url(#g{s.n})'
    def lin(s, x0, y0, x1, y1, st, hue=None):
        s.n += 1; k = len(st)-1; st = [v if isinstance(v, tuple) else (i/k, v) for i, v in enumerate(st)]
        s.defs.append(f'<linearGradient id="g{s.n}" gradientUnits="userSpaceOnUse" x1="{F(x0)}" y1="{F(y0)}" x2="{F(x1)}" y2="{F(y1)}">' + ''.join(f'<stop offset="{o}" stop-color="{s.c(v, hue)}"/>' for o, v in st) + '</linearGradient>'); return f'url(#g{s.n})'
    def path(s, d, fill, solid=True, op=1, stroke=0, hue=None):
        f = s.c(fill, hue); a = f' opacity="{op}"' if op < 1 else ''
        if stroke: s.body.append(f'<path d="{d}" fill="none" stroke="{f}" stroke-width="{F(stroke)}" stroke-linecap="round" stroke-linejoin="round"{a}/>'); m = f'<path d="{d}" fill="none" stroke="#fff" stroke-width="{F(stroke)}" stroke-linecap="round" stroke-linejoin="round"/>'
        else: s.body.append(f'<path d="{d}" fill="{f}"{a}/>'); m = f'<path d="{d}" fill="#fff"/>'
        if solid: s.mask.append(m)
    def poly(s, p, fill, **k): s.path(pts(p), fill, **k)
    def rect(s, x, y, w, h, fill, **k): s.poly([(x, y), (x+w, y), (x+w, y+h), (x, y+h)], fill, **k)
    def oval(s, x, y, a, b, fill, **k): s.path(f'M{F(x-a)} {F(y)}A{F(a)} {F(b)} 0 1 1 {F(x+a)} {F(y)}A{F(a)} {F(b)} 0 1 1 {F(x-a)} {F(y)}Z', fill, **k)
    def line(s, x0, y0, x1, y1, w, fill, **k): s.path(f'M{F(x0)} {F(y0)}L{F(x1)} {F(y1)}', fill, stroke=w, **k)
    # ---- ground
    def curve(s, y0, amp, seed, n=5, step=20, tilt=0, x0=-20, x1=1020):
        r = random.Random(seed); w = [(r.uniform(.5, 1.6)*(i+1), r.uniform(0, 6.28), 1/(i+1)**1.05) for i in range(n)]; t = sum(a for *_, a in w); out = []; x = x0
        while x <= x1: out.append((x, y0 + tilt*(x-500)/1000 + amp*sum(a*math.sin(f*x/1000*6.28+p) for f, p, a in w)/t*1.7)); x += step
        return out
    @staticmethod
    def smooth(p):
        d = f'M{F(p[0][0])} {F(p[0][1])}'
        for i in range(1, len(p)-1): d += f'Q{F(p[i][0])} {F(p[i][1])} {F((p[i][0]+p[i+1][0])/2)} {F((p[i][1]+p[i+1][1])/2)}'
        return d + f'L{F(p[-1][0])} {F(p[-1][1])}'
    def land(s, y0, amp, seed, a, b=None, tilt=0, n=4, side=.5, hue=None, bottom=1010):
        """a ridge from side to side: luminance a at its light side (toward the sun), b in the shade"""
        p = s.curve(y0, amp, seed, n, tilt=tilt); b = a*.55 if b is None else b; sx = s.sun[0]*1000; far = 0 if sx > 500 else 1000
        s.path(s.smooth(p) + f'L1020 {bottom}L-20 {bottom}Z', s.lin(sx, y0-60, sx+(far-sx)*side*2, y0+260, [a, (a+b)/2, b], hue)); return p
    @staticmethod
    def at(p, x):
        for (a, b), (c, d) in zip(p, p[1:]):
            if a <= x <= c: return b+(d-b)*(x-a)/(c-a)
        return p[-1][1]
    def peaks(s, base, tops, light, dark, snow=None, seed=3, hue=None):
        """mountains with a lit and a shaded side; tops: x, y, half width"""
        r = random.Random(seed); sx = s.sun[0]*1000
        for x, y, w in tops:
            j = lambda k: r.uniform(-k, k); h = base-y; lit = 1 if x > sx else -1      # the side toward the sun is light
            L, R = (x-w, base), (x+w, base); rl = [(x-w*.72+j(8), y+h*.70+j(6)), (x-w*.40+j(8), y+h*.42+j(6)), (x-w*.16+j(5), y+h*.15+j(4))]; rr = [(x+w*.17+j(5), y+h*.17+j(4)), (x+w*.42+j(8), y+h*.40+j(6)), (x+w*.74+j(8), y+h*.72+j(6))]
            mid = [(x+j(w*.05), y+h*.2), (x+w*.09+j(w*.06), y+h*.38), (x-w*.02+j(w*.08), y+h*.6), (x+w*.12, base)]
            a, b = (light, dark) if lit > 0 else (dark, light)
            s.poly([L, *rl, (x, y), *mid], s.lin(x, y, x, base, [a, a*.86], hue), hue=hue); s.poly([(x, y), *rr, R, *mid[::-1]], s.lin(x, y, x, base, [b, b*.86], hue), hue=hue)
            if snow:
                z = y+h*snow; zig = lambda a0, a1, n: [(a0+(a1-a0)*(i+.5)/n, z+(h*.09 if i % 2 else -h*.05)+j(4)) for i in range(n)]
                wl, wr = w*(snow)*.95, w*(snow)*.98; m = x+w*.05; s0, s1 = (.93, .6) if lit > 0 else (.6, .93)
                left = [q for q in rl if q[1] < z][0:]; right = [q for q in rr if q[1] < z]
                s.poly([(x-wl, z), *left, (x, y), (m, y+h*snow*.5), (m-w*.03, z+h*.05), *zig(m-w*.05, x-wl, 4)], s0, hue=hue and '#ffffff'); s.poly([(x, y), *right, (x+wr, z), *zig(x+wr, m, 5), (m-w*.03, z+h*.05), (m, y+h*snow*.5)], s1, hue=hue and '#ffffff')
    def water(s): pass
    def sea(s, y0, a, b, y1=1010, glow=True, hue=None, marks=26, seed=5):
        sx = s.sun[0]*1000; s.rect(-10, y0, 1020, y1-y0, s.lin(0, y0, 0, y1, [a, (.35, (a+b)/2), (1, b)], hue), hue=hue)
        if glow:
            g = s.radial(sx, y0, 330, [(0, min(.86, a+.32)), (1, a)], hue); s.n += 1; s.defs.append(f'<radialGradient id="g{s.n}" gradientUnits="userSpaceOnUse" cx="{F(sx)}" cy="{F(y0)}" r="330"><stop offset="0" stop-color="{s.c(min(.9,a+.35),hue)}"/><stop offset="1" stop-color="{s.c(a,hue)}" stop-opacity="0"/></radialGradient>')
            s.path(f'M{F(sx-330)} {y0}A330 {F(min(330,y1-y0))} 0 0 0 {F(sx+330)} {y0}Z', f'url(#g{s.n})', solid=False)
        r = random.Random(seed)
        for _ in range(marks):
            t = r.random()**1.4; y = y0+6+(y1-y0-10)*t; w = r.uniform(12, 46)*(.5+t*1.4); x = r.uniform(0, 1000); lift = r.random() < .6
            s.rect(x, y, w, 1.2+t*2.2, (a+b)/2*(1.35 if lift else .72)*(1-.35*t), solid=False, op=.6, hue=hue)
    # ---- lights
    def light(s, kind, *v): s.L.setdefault(kind, []).append([round(x, 1) for x in v])
    def win(s, x, y, w, h): s.light('win', x, y, w, h, 1, 1, 0, 0)
    def hole(s, x, y, w, h, l=.08, lit=None, arch=False, p=.55):
        """a window or a door: dark, or lit"""
        if arch: s.path(f'M{F(x)} {F(y+h)}L{F(x)} {F(y+w/2)}A{F(w/2)} {F(w/2)} 0 0 1 {F(x+w)} {F(y+w/2)}L{F(x+w)} {F(y+h)}Z', l, solid=False)
        else: s.rect(x, y, w, h, l, solid=False)
        if lit or (lit is None and s.r.random() < p):
            if arch: s.light('arch', x+w/2, y+h, w, h)
            else: s.win(x, y, w, h)
    def lamp(s, x, y, size, post=0): s.light('lamp', x, y, size, *([post] if post else []))
    # ---- houses. x, y: the foot at the left
    def gable(s, x, y, w, h, roof, l, deep=0, dark=None, rl=None, hue=None, rhue=None, wins=(2, 2), eave=3, lit=None, door=False):
        """its gable to us; deep: the length of the wall beside it"""
        dark = l*.62 if dark is None else dark; rl = l*.5 if rl is None else rl
        if deep: 
            s.rect(x+w-1, y-h, deep+1, h, dark, hue=hue); s.poly([(x+w/2, y-h-roof), (x+w/2+deep, y-h-roof), (x+w+deep+eave, y-h+eave*.6), (x+w+eave*.3, y-h+eave*.6)], rl, hue=rhue)
            k = max(1, int(deep//(w*.42))); ww = min(w*.16, deep/k*.45)
            for i in range(k): s.hole(x+w+deep*(i+.5)/k-ww/2, y-h*.66, ww, h*.34, dark*.45, lit)
        s.poly([(x, y), (x, y-h), (x+w/2, y-h-roof), (x+w, y-h), (x+w, y)], l, hue=hue)
        s.path(pts([(x-eave, y-h+eave*.8), (x+w/2, y-h-roof-eave*.6), (x+w+eave, y-h+eave*.8), (x+w+eave, y-h-eave*.4), (x+w/2, y-h-roof-eave*2), (x-eave, y-h-eave*.4)]), rl*.85, hue=rhue)
        n, m = wins; ww, wh = w/(n*2+1)*1.05, h/(m*2+1)*1.25
        for i in range(n):
            for j in range(m): s.hole(x+w*(2*i+1)/(2*n+1), y-h+h*(2*j+.7)/(2*m+1), ww, wh, l*.3, lit)
        if door: s.hole(x+w*.42, y-h*.36, w*.17, h*.36, l*.25, lit)
    def block(s, x, y, w, h, l, cols=3, rows=6, side=0, dark=None, hue=None, p=.5, wl=None, roof=None):
        dark = l*.6 if dark is None else dark
        if side: s.poly([(x+w-1, y-h), (x+w+side, y-h+abs(side)*.12), (x+w+side, y), (x+w-1, y)], dark, hue=hue)
        s.rect(x, y-h, w, h, s.lin(x, y-h, x, y, [l, l*.86], hue), hue=hue)
        cw, rh = w/(cols+.35), h/(rows+.6)
        for i in range(cols):
            for j in range(rows): s.rect(x+cw*(i+.32), y-h+rh*(j+.5), cw*.62, rh*.5, l*(.42 if wl is None else wl), solid=False, hue=hue)
        s.light('win', x+cw*.32, y-h+rh*.5, cw*.62, rh*.5, cols, rows, cw, rh)
        if roof == 'mast': s.line(x+w/2, y-h, x+w/2, y-h-22, 2, l*.7)
        if roof == 'step': s.rect(x+w*.2, y-h-9, w*.6, 10, l*.9, hue=hue)
        if roof == 'point': s.poly([(x+w*.12, y-h), (x+w/2, y-h-w*.9), (x+w*.88, y-h)], l*.8, hue=hue)
    def dome(s, x, y, r, l, k=1, tip=8, hue=None, dark=None):
        """half a ball, k times as high as wide; its foot at y"""
        s.path(f'M{F(x-r)} {F(y)}A{F(r)} {F(r*k)} 0 0 1 {F(x+r)} {F(y)}Z', l, hue=hue); s.path(f'M{F(x+r*.15)} {F(y-r*k*.985)}A{F(r)} {F(r*k)} 0 0 1 {F(x+r)} {F(y)}L{F(x+r*.35)} {F(y)}A{F(r*.7)} {F(r*k)} 0 0 0 {F(x+r*.15)} {F(y-r*k*.985)}Z', l*.72 if dark is None else dark, hue=hue)
        if tip: s.line(x, y-r*k-tip, x, y-r*k+1, max(1.2, r*.05), l*.6)
    def bulb(s, x, y, r, l, hue=None, cross=False):
        """an onion dome"""
        d = lambda m: f'M{F(x-m*r*.62)} {F(y)}C{F(x-m*r*1.5)} {F(y-r*.8)} {F(x-m*r*.35)} {F(y-r*1.4)} {F(x)} {F(y-r*2.5)}'
        s.path(d(1)+f'C{F(x+r*.35)} {F(y-r*1.4)} {F(x+r*1.5)} {F(y-r*.8)} {F(x+r*.62)} {F(y)}Z', l, hue=hue); s.path(f'M{F(x)} {F(y-r*2.5)}C{F(x+r*.35)} {F(y-r*1.4)} {F(x+r*1.5)} {F(y-r*.8)} {F(x+r*.62)} {F(y)}L{F(x+r*.2)} {F(y)}C{F(x+r*.75)} {F(y-r*.9)} {F(x+r*.15)} {F(y-r*1.5)} {F(x)} {F(y-r*2.5)}Z', l*.7, hue=hue)
        s.line(x, y-r*2.5-r*.75, x, y-r*2.45, max(1, r*.1), l*.8)
        if cross: s.line(x-r*.22, y-r*2.95, x+r*.22, y-r*2.95, max(1, r*.09), l*.8)
    # ---- trees
    def pine(s, x, y, h, l, snow=False, hue=None, w=.4):
        sx = s.sun[0]*1000; s.rect(x-h*.018, y-h*.27, h*.036, h*.28, l*.7); n = 4
        for i in range(n):
            t = i/n; top = y-h+h*.76*t; bot = y-h+h*(.36+.6*t) - (h*.04 if i < n-1 else h*.04); a = h*w*(.32+.68*(i+1)/n)/2
            d = 1 if x < sx else -1
            s.poly([(x, top), (x+a, bot), (x+a*.4, bot-h*.018), (x, bot+h*.012), (x-a*.4, bot-h*.018), (x-a, bot)], l, hue=hue)
            s.poly([(x, top), (x+d*a, bot), (x+d*a*.4, bot-h*.018), (x+d*a*.08, bot-h*.05)], l*1.6+.02, solid=False, hue=hue)
            if snow: s.poly([(x, top-1), (x+a*.72, bot-h*.06), (x+a*.3, bot-h*.085), (x, bot-h*.06), (x-a*.35, bot-h*.09), (x-a*.72, bot-h*.06)], .82, hue='#ffffff')
    def cypress(s, x, y, h, l, hue=None, w=.17):
        a = h*w/2; s.path(f'M{F(x)} {F(y-h)}C{F(x+a*1.1)} {F(y-h*.7)} {F(x+a*1.35)} {F(y-h*.25)} {F(x+a*.35)} {F(y-h*.04)}L{F(x+a*.2)} {F(y)}L{F(x-a*.2)} {F(y)}L{F(x-a*.35)} {F(y-h*.04)}C{F(x-a*1.35)} {F(y-h*.25)} {F(x-a*1.1)} {F(y-h*.7)} {F(x)} {F(y-h)}Z', l, hue=hue)
        d = 1 if x < s.sun[0]*1000 else -1; s.path(f'M{F(x)} {F(y-h)}C{F(x+d*a*1.1)} {F(y-h*.7)} {F(x+d*a*1.35)} {F(y-h*.25)} {F(x+d*a*.35)} {F(y-h*.04)}C{F(x+d*a*.75)} {F(y-h*.3)} {F(x+d*a*.55)} {F(y-h*.7)} {F(x)} {F(y-h)}Z', l*1.7+.02, solid=False, hue=hue)
    def tree(s, x, y, h, l, hue=None, trunk=.1, hue2=None, wide=1, light=1.45):
        """a round one: trunk and balls of leaves"""
        r = s.r; d = 1 if x < s.sun[0]*1000 else -1; c = h*.34*wide
        s.poly([(x-h*.035, y), (x-h*.015, y-h*.55), (x+h*.015, y-h*.55), (x+h*.035, y)], trunk, hue=hue2)
        for (a, b, k) in [(-.62, .44, .72), (.62, .46, .72), (0, .40, .85), (-.32, .70, .72), (.34, .70, .72), (0, .82, .62)]: s.oval(x+a*c, y-h*b-h*.02, c*k, h*.23*k*1.15, l, hue=hue)
        for (a, b, k) in [(.55, .50, .46), (.30, .76, .46), (-.12, .86, .34)]: s.oval(x+d*a*c, y-h*b-h*.045, c*k, h*.2*k, min(.95, l*light), hue=hue, solid=False)
    def palm(s, x, y, h, l, lean=.12, hue=None, n=9, size=.36):
        tx = x+h*lean; ty = y-h; s.path(f'M{F(x-h*.022)} {F(y)}Q{F(x+h*lean*.2)} {F(y-h*.55)} {F(tx-h*.012)} {F(ty)}L{F(tx+h*.012)} {F(ty)}Q{F(x+h*lean*.2+h*.035)} {F(y-h*.55)} {F(x+h*.022)} {F(y)}Z', l*1.25)
        for i in range(n):
            a = -math.pi*(i+.5)/n*1.24+.38; L = h*size*(1 if i % 2 else .86); ex, ey = tx+math.cos(a)*L, ty+math.sin(a)*L*.62+L*.30; mx, my = tx+math.cos(a)*L*.55, ty+math.sin(a)*L*.75-L*.13; q = h*.034
            s.path(f'M{F(tx)} {F(ty-1)}Q{F(mx)} {F(my-q)} {F(ex)} {F(ey)}Q{F(mx)} {F(my+q*1.3)} {F(tx)} {F(ty+2)}Z', l*(1.5 if (math.cos(a) > 0) == (x < s.sun[0]*1000) else 1), hue=hue)
        for i in (-1, 0, 1): s.oval(tx+i*h*.018, ty+h*.02, h*.013, h*.013, l*.8, solid=False)
    def acacia(s, x, y, h, l, w=1.5):
        for a in (-.42, -.18, .1, .40): s.path(f'M{F(x)} {F(y)}Q{F(x+a*h*.1)} {F(y-h*.5)} {F(x+a*h*w)} {F(y-h*.82)}', l, stroke=max(1.4, h*.028))
        for a, b, k in [(-.36, .84, .36), (.02, .93, .46), (.38, .85, .38)]: s.path(f'M{F(x+(a-k)*h*w)} {F(y-h*b)}C{F(x+(a-k*.6)*h*w)} {F(y-h*(b+.2))} {F(x+(a+k*.6)*h*w)} {F(y-h*(b+.2))} {F(x+(a+k)*h*w)} {F(y-h*b)}Q{F(x+a*h*w)} {F(y-h*(b-.05))} {F(x+(a-k)*h*w)} {F(y-h*b)}Z', l)
    def bush(s, x, y, w, l, hue=None):
        for a, k in [(-.3, .7), (.3, .75), (0, 1)]: s.oval(x+a*w, y-w*.1*k, w*.3*k, w*.27*k, l*(1.2 if a else 1), hue=hue)
    # ---- small things
    def boat(s, x, y, w, l, sail=None):
        s.path(f'M{F(x)} {F(y-w*.13)}L{F(x+w)} {F(y-w*.15)}Q{F(x+w*.9)} {F(y+w*.06)} {F(x+w*.78)} {F(y+w*.05)}L{F(x+w*.2)} {F(y+w*.05)}Q{F(x+w*.07)} {F(y+w*.03)} {F(x)} {F(y-w*.13)}Z', l)
        if sail: s.line(x+w*.46, y-w*.1, x+w*.46, y-w*1.5, w*.03, l); s.poly([(x+w*.5, y-w*1.45), (x+w*.96, y-w*.28), (x+w*.5, y-w*.24)], sail); s.poly([(x+w*.42, y-w*1.3), (x+w*.42, y-w*.24), (x+w*.12, y-w*.28)], sail*.72)
        for i in range(3): s.rect(x+w*(.12+.1*i), y+w*(.12+.1*i), w*(.72-.2*i), w*.028, l*.8, solid=False, op=.5)
    def sheep(s, x, y, w, l=.8, d=1):
        s.oval(x, y-w*.42, w*.42, w*.28, l); s.oval(x-w*.2, y-w*.5, w*.2, w*.19, l); s.oval(x+w*.16, y-w*.52, w*.22, w*.19, l); s.oval(x+d*w*.46, y-w*.5, w*.13, w*.11, .12)
        for a in (-.22, -.08, .12, .26): s.line(x+a*w, y-w*.2, x+a*w, y, w*.05, .12)
    def birds(s, x, y, k=1, l=.2):
        for a, b, w in [(0, 0, 11), (26, -13, 9), (-24, -19, 8), (48, 4, 7)]: s.path(f'M{F(x+a*k-w*k)} {F(y+b*k-3*k)}Q{F(x+a*k-w*k*.4)} {F(y+b*k-5*k)} {F(x+a*k)} {F(y+b*k)}Q{F(x+a*k+w*k*.4)} {F(y+b*k-5*k)} {F(x+a*k+w*k)} {F(y+b*k-3*k)}', l, stroke=1.7*k)
    def mist(s, y, h, l=.8, op=.5):
        s.n += 1; s.defs.append(f'<linearGradient id="g{s.n}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{s.c(l)}" stop-opacity="0"/><stop offset=".6" stop-color="{s.c(l)}" stop-opacity="{op}"/><stop offset="1" stop-color="{s.c(l)}" stop-opacity="0"/></linearGradient>'); s.rect(-10, y, 1020, h, f'url(#g{s.n})', solid=False)
    def save(s, out):
        out = pathlib.Path(out); head = '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1200" viewBox="0 0 1000 1000">'
        (out/f'{s.name}.svg').write_text(head+'<defs>'+''.join(s.defs)+'</defs>'+''.join(s.body)+'</svg>'); (out/f'{s.name}-m.svg').write_text(head+'<rect width="1000" height="1000" fill="#000"/>'+''.join(s.mask)+'</svg>')
        for n in (s.name, s.name+'-m'): subprocess.run(['sips', '-s', 'format', 'png', str(out/f'{n}.svg'), '--out', str(out/f'{n}.png')], capture_output=True, check=True)
        return {'pic': [s.hor, s.top, *s.sun, s.keep, *(s.water or [])], 'lights': s.L}
