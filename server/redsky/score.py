"""The red-sky score, ported from the app (map.html, "sampling & red-sky model") to NumPy.

Score = (is there cloud to paint) x (does sunlight reach it in the glow) x (can it be seen from the ground),
per forecast model. Every function works on many cells at once; the constants must stay equal to the app's."""
import numpy as np

D2R = np.pi / 180
R_EFF = 6371 * 1.15          # effective Earth radius with refraction
PATH_KM = 600
SLAB = {'low': (0.5, 2.0), 'mid': (3.0, 6.0), 'high': (8.0, 11.0)}  # km
OPAC = {'low': 0.95, 'mid': 0.9, 'high': 0.5}
# broken low cloud lets light through its gaps: in the way of the light, cover c stops it like c ** GAPS (40% like 25%, 90% like 85%).
# Rated against 302 skies (December 2026): 1.5 told coloured skies apart about as well as no allowance, 2 and more did worse,
# and the same allowance for the higher layers only added false alarms.
GAPS = {'low': 1.5, 'mid': 1.0, 'high': 1.0}
RUN_KM = 40
RAY_STEP = 20
RAYS = 5
PICKY = 1.5
LAYERS = ('low', 'mid', 'high')
# where along the sun line the path reads the clouds: the middle of each RAY_STEP
PATH_X = np.arange(0, PATH_KM, RAY_STEP) + RAY_STEP / 2


def _ray_geometry(h):
    """For a cloud base at h km: per ray k and step i, how much of each slab the step crosses.
    Same for every cell, so it is worked out once. Returns {layer: (enter[k,i], run[k,i])} where enter is
    1 when the ray enters the slab on this step and run is the exponent of (1-c) for running inside it,
    plus alive[k,i]: False once the ray is above all clouds (the app's loop stops there)."""
    dmax = np.sqrt(2 * h / R_EFF)
    n = len(PATH_X)
    x0 = np.arange(n) * RAY_STEP
    out = {L: (np.zeros((RAYS, n)), np.zeros((RAYS, n))) for L in SLAB}
    alive = np.ones((RAYS, n), bool)
    for k in range(RAYS):
        de = dmax * (k + 1) / (RAYS + 1)
        z = lambda x: h - x * de + x * x / (2 * R_EFF)
        z0, z1 = z(x0), z(x0 + RAY_STEP)
        lo, hi = np.minimum(z0, z1), np.maximum(z0, z1)
        above = lo > SLAB['high'][1]
        stop = np.argmax(above) if above.any() else n
        alive[k, stop:] = False
        for L, (a, b) in SLAB.items():
            ov = np.minimum(hi, b) - np.maximum(lo, a)
            inside = ov > 0
            prev = np.concatenate([[False], inside[:-1]])
            enter, run = out[L]
            enter[k] = inside & ~prev
            run[k] = np.where(inside, ov / (hi - lo) * RAY_STEP / RUN_KM, 0)
    return out, alive


LOW_CANVAS_H = 1.0   # low clouds from ~1 km up take the colour too (their light is traced to 1 km)
_GEOM = {h: _ray_geometry(h) for h in (LOW_CANVAS_H, SLAB['mid'][0], SLAB['high'][0])}


def path_light(h, path):
    """Sunlight reaching a cloud base at h km. path[layer] is cover (0-1) along the sun line, shape [cells, len(PATH_X)].
    Half the best moment of the glow, half its average, like the app."""
    geom, alive = _GEOM[h]
    cells = next(iter(path.values())).shape[0]
    logt = np.zeros((cells, RAYS, len(PATH_X)))
    for L in SLAB:
        enter, run = geom[L]
        c = np.clip(OPAC[L] * np.maximum(path[L], 0) ** GAPS[L], 0, 0.999999)[:, None, :]
        logt += np.log1p(-c) * (enter + run)[None]
    logt = np.where(alive[None], logt, 0)
    t = np.exp(np.cumsum(logt, axis=2))
    # the app stops a ray as soon as it drops below 0.005: keep the value at that step
    below = t <= 0.005
    first = np.where(below.any(axis=2), np.argmax(below, axis=2), t.shape[2] - 1)
    t_end = np.take_along_axis(t, first[..., None], axis=2)[..., 0]
    return 0.5 * t_end.max(axis=1) + 0.5 * t_end.mean(axis=1)


def canvas(c, thin=False):
    c = np.asarray(c, float)
    full = np.ones_like(c) if thin else 1 - 0.4 * (c - 0.7) / 0.3
    return np.where(c <= 0.1, 0, np.where(c < 0.4, (c - 0.1) / 0.3, np.where(c <= 0.7, 1, full)))


def low_hide(low):
    """How much of the sky above a low deck an observer still sees: all of it until the deck is nearly closed (90%)."""
    return 1 - 0.9 * np.clip((np.asarray(low, float) - 0.9) / 0.1, 0, 1)


def score_from(low, mid, high, path):
    """One model: own cover (arrays [cells]) and the cover along the sun line (path[layer] [cells, steps]).
    Low, medium and high clouds can all be the coloured canvas; the low deck hides the ones above only when it is
    nearly closed, and a medium deck hides the high clouds above it."""
    cl, cm, ch = canvas(low), canvas(mid), canvas(high, True)
    s_low = np.where(cl > 0, cl * path_light(LOW_CANVAS_H, path), 0)
    s_mid = np.where(cm > 0, cm * path_light(SLAB['mid'][0], path), 0)
    s_high = np.where(ch > 0, ch * path_light(SLAB['high'][0], path) * (1 - OPAC['mid'] * mid), 0)
    upper = 1 - (1 - s_mid) * (1 - s_high)
    return (1 - (1 - s_low) * (1 - upper * low_hide(low))) ** PICKY


# the sun itself: is it seen as it touches the horizon? Looking at it, the eye goes along the same line toward the sun, from
# the ground up, so the same path serves. Thin high clouds let its disc through more than they let a colour pass.
SEE_ELEV = (0.1, 0.3, 0.5)       # degrees: over the height of the sun's disc
SEE_KM = 460
SEE_OPAC = {'low': 0.95, 'mid': 0.9, 'high': 0.3}


def sun_seen(path):
    """Chance (0-1) that no cloud stands before the sun at the horizon. path as in path_light. Rated against 108 photos of
    ocean cameras near sunrise and sunset (December 2026): of 48 below 10%, 39 had a closed horizon; of 21 from 55% up, 5 had."""
    n = SEE_KM // RAY_STEP
    x0 = np.arange(n) * RAY_STEP
    seen = 0
    for el in SEE_ELEV:
        z = lambda x: x * el * D2R + x * x / (2 * R_EFF)
        lo, hi = z(x0), z(x0 + RAY_STEP)
        logt = 0
        for L, (a, b) in SLAB.items():
            ov = np.minimum(hi, b) - np.maximum(lo, a)
            inside = ov > 0
            enter = inside & ~np.concatenate([[False], inside[:-1]])
            run = np.where(inside, ov / (hi - lo) * RAY_STEP / RUN_KM, 0)
            logt = logt + (np.log1p(-np.clip(SEE_OPAC[L] * path[L][:, :n], 0, 0.999)) * (enter + run)).sum(axis=1)
        seen = seen + np.exp(logt) / len(SEE_ELEV)
    return seen
