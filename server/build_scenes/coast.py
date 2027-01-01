"""How a town lies by the sea: the wide side without any other town that it has (from the GeoNames places in places/cells)."""
import json, pathlib, numpy as np, math, collections, sys
ROOT = pathlib.Path(__file__).resolve().parents[2]
P = []
for f in sorted(ROOT.glob('places/cells/*.json')):
    for r in json.load(open(f)):
        if r[3] == 0: P.append((r[1], r[2]))
P = np.array(P); G = collections.defaultdict(list)
for i, (a, o) in enumerate(P): G[int(math.floor(a)), int(math.floor(o))].append(i)
def near(la, lo, R):
    k = math.cos(math.radians(la)); dl = R/111.2; dn = dl/max(.1, k); idx = []
    for a in range(math.floor(la-dl), math.floor(la+dl)+1):
        for o in range(math.floor(lo-dn), math.floor(lo+dn)+1): idx += G.get((a, (o+180) % 360-180), [])
    if not idx: return np.zeros((0, 2))
    q = P[idx]; d = np.c_[(q[:, 1]-lo)*k, q[:, 0]-la]*111.2; r = np.hypot(d[:, 0], d[:, 1]); return d[(r < R) & (r > 1.5)]
def coast(la, lo, R=32, near_in=3.5):
    """the widest open sector (degrees) without any town between near_in and R km, and how many towns there are in all"""
    d = near(la, lo, R); r = np.hypot(d[:, 0], d[:, 1]); d = d[r > near_in]
    if len(d) < 4: return 360, len(d)
    a = np.sort(np.degrees(np.arctan2(d[:, 1], d[:, 0]))); g = np.diff(np.r_[a, a[0]+360]); return float(g.max()), len(d)
if __name__ == '__main__':
    for n, la, lo, c in [('SantaTeresa',9.64,-85.17,1),('Barcelona',41.38,2.17,1),('Lisbon',38.72,-9.14,1),('Miami',25.76,-80.19,1),('SantaMonica',34.02,-118.49,1),('Rio',-22.98,-43.2,1),('Sydney',-33.87,151.2,1),('Capetown',-33.92,18.42,1),('Mumbai',19.07,72.87,1),('Haifa',32.8,35,1),('Naples',40.85,14.27,1),('Dubrovnik',42.65,18.09,1),('Bergen',60.39,5.32,1),('Phuket',7.9,98.3,1),('Bali Kuta',-8.72,115.17,1),('Venice',45.44,12.33,1),('Nice',43.7,7.26,1),('Zanzibar',-6.16,39.19,1),('Brighton',50.82,-.14,1),('Positano',40.63,14.48,1),('Split',43.51,16.44,1),('Goa',15.55,73.76,1),('Agadir',30.42,-9.6,1),('Valencia',39.47,-.33,1),('Biarritz',43.48,-1.56,1),('LongBeachNY',40.59,-73.66,1),('--',0,0,0),('SanJoseCR',9.93,-84.08,0),('Madrid',40.4,-3.7,0),('Paris',48.85,2.35,0),('Denver',39.7,-105,0),('Rome',41.9,12.5,0),('Florence',43.77,11.25,0),('Kyoto',35,135.77,0),('Amsterdam',52.37,4.9,0),('Zermatt',46.02,7.75,0),('Prague',50.08,14.43,0),('Granada',37.18,-3.6,0),('Bangkok',13.75,100.5,0),('ChiangMai',18.79,98.98,0),('Hanoi',21.03,105.85,0),('Delhi',28.65,77.22,0),('MexicoCity',19.43,-99.13,0),('Marrakech',31.63,-8,0),('Berlin',52.52,13.4,0),('Atlanta',33.75,-84.39,0)]: print(n, c, [tuple(round(x) for x in coast(la, lo, R)) for R in (22, 32, 45)])
