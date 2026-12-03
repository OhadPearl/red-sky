"""Regular lat/lon grids and the sun-line sampling the score needs."""
import numpy as np

from .score import D2R, PATH_X


def sample(field, lat0, lon0, step, lat, lon):
    """Bilinear sample of field[nLat, nLon] (rows from lat0 upward) at arrays lat, lon. Clamped at the edges like the app."""
    n_lat, n_lon = field.shape
    y = np.clip((lat - lat0) / step, 0, n_lat - 1.001)
    x = np.clip((lon - lon0) / step, 0, n_lon - 1.001)
    i, k = np.floor(y).astype(int), np.floor(x).astype(int)
    fy, fx = y - i, x - k
    a, b = field[i, k], field[i, k + 1]
    c, d = field[i + 1, k], field[i + 1, k + 1]
    return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy


def sun_line(lat, lon, az):
    """Lat/lon of the PATH_X points along the azimuth from each cell, shape [cells, steps] (the app's flat-earth offset)."""
    d_lat = np.cos(az * D2R) / 111.32
    d_lon = np.sin(az * D2R) / (111.32 * np.maximum(np.cos(lat * D2R), 0.01))
    plon = lon[:, None] + PATH_X[None] * d_lon[:, None]
    plon = (plon + 180) % 360 - 180          # a path crossing the date line continues on the other side
    return lat[:, None] + PATH_X[None] * d_lat[:, None], plon
