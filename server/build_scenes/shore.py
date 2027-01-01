"""SHORE of scenes.js: the cells of a quarter of a degree whose towns lie by the sea. Prints it; put it there by hand."""
from coast import *
S = 4      # cells to a degree
def sea(la, lo):
    g, c = coast(la, lo, 45)
    if g < 98: return False
    if c >= 15: return coast(la, lo, 80)[0] >= 80
    G2, c2 = coast(la, lo, 110); return g >= 135 and c2 >= 6 and G2 >= 112
if __name__ == '__main__':
    for n, la, lo in [('SantaTeresa',9.644,-85.168),('Arusha',-3.37,36.68),('Queenstown',-45.03,168.66),('Manaus',-3.1,-60.02),('Barcelona',41.38,2.17),('Zanzibar',-6.16,39.19),('Agadir',30.42,-9.6),('Honolulu',21.31,-157.86),('Bergen',60.39,5.32),('Iquitos',-3.75,-73.25),('Larnaca',34.92,33.63),('Denver',39.7,-105),('Miami',25.76,-80.19),('Kyoto',35.01,135.77),('Marrakech',31.63,-8),('Las Vegas',36.17,-115.14),('Phoenix',33.45,-112.07),('Brasilia',-15.79,-47.88),('Nairobi',-1.29,36.82),('Rio',-22.98,-43.2)]: print(n, [tuple(round(x) for x in coast(la, lo, R)) for R in (45, 80, 110)], sea(la, lo))
    cells = collections.defaultdict(list)
    for la, lo in P: cells[int((90-la)*S)*360*S+int((lo+180)*S)].append((la, lo))
    import re, pathlib
    more = [(float(a), float(b)) for a, b in re.findall(r'", (-?[\d.]+), (-?[\d.]+), "[A-Z]{2}", "', (ROOT/'places.js').read_text().split('const MORE = ')[1].split('\n\n')[0])]; print(len(more), 'more')
    for la, lo in more: cells[int((90-la)*S)*360*S+int((lo+180)*S)].append((la, lo))
    out = []
    for k, l in cells.items():
        m = l if len(l) <= 12 else [l[round(i*(len(l)-1)/11)] for i in range(12)]; q = sum(sea(*x) for x in m)
        if q and q*5 >= len(m): out.append(k)
    out = sorted(out); print(len(cells), len(out))
    A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'; s = ''; p = 0
    for k in out:
        d = k-p; p = k; q = []
        while True:
            q.append(d % 32); d //= 32
            if not d: break
        s += ''.join(A[x+(32 if i < len(q)-1 else 0)] for i, x in enumerate(q))
    print(len(s)); print(s)
