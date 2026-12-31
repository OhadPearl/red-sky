"""Red-sky score for every grid cell at each of its next sunrises and sunsets."""
import numpy as np

from . import grid, score, sun


def _at_time(stack, times, t, lat0, lon0, res, lat, lon):
    """Cover at arrays lat, lon and per-cell time t (same leading shape as lat, or broadcastable to it):
    bilinear in space, linear in time between the forecast steps."""
    x = np.clip(np.interp(t, times, np.arange(len(times))), 0, len(times) - 1.001)
    i = np.floor(x).astype(int)
    f = x - i
    i = np.broadcast_to(i, lat.shape)
    f = np.broadcast_to(f, lat.shape)
    n_lat, n_lon = stack.shape[1:]
    y = np.clip((lat - lat0) / res, 0, n_lat - 1.001)
    xx = np.clip((lon - lon0) / res, 0, n_lon - 1.001)
    r, c = np.floor(y).astype(int), np.floor(xx).astype(int)
    fy, fx = y - r, xx - c

    def bil(k):
        a, b = stack[k, r, c], stack[k, r, c + 1]
        d, e = stack[k, r + 1, c], stack[k, r + 1, c + 1]
        return (a * (1 - fx) + b * fx) * (1 - fy) + (d * (1 - fx) + e * fx) * fy

    return bil(i) * (1 - f) + bil(i + 1) * f


def score_event(stack, times, lat0, lon0, res, lat, lon, day_utc_midnight, mode, seen=None):
    """Scores (0-1) for cells lat, lon (1-D) at their sunrise or sunset on the local day that starts at that UTC date.
    Returns (score, event_time_unix, azimuth); NaN where the sun doesn't rise or set.
    seen: an array like lat that is filled with the chance (0-1) to see the sun itself touch the horizon."""
    rise, sset = sun.rise_set(sun.local_noon(day_utc_midnight, lon), lat, lon)
    t = rise if mode == 'sunrise' else sset
    ok = np.isfinite(t)
    s = np.full(lat.shape, np.nan)
    az = np.full(lat.shape, np.nan)
    if ok.any():
        la, lo, tt = lat[ok], lon[ok], t[ok]
        a = sun.azimuth_deg(tt, la, lo)
        plat, plon = grid.sun_line(la, lo, a)
        own = {L: _at_time(stack[L], times, tt, lat0, lon0, res, la, lo) for L in score.LAYERS}
        path = {L: _at_time(stack[L], times, tt[:, None], lat0, lon0, res, plat, plon) for L in score.LAYERS}
        s[ok] = score.score_from(own['low'], own['mid'], own['high'], path)
        az[ok] = a
        if seen is not None:
            seen[ok] = score.sun_seen(path)
    return s, t, az
