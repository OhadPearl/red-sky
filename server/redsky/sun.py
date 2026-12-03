"""Sunrise/sunset time and azimuth: a NumPy port of SunCalc 1.9.0, the library the app uses,
so the server and the app agree on when and where the sun sets. All functions take arrays."""
import numpy as np

RAD = np.pi / 180
DAY_S = 86400.0
J1970, J2000 = 2440588, 2451545
E = RAD * 23.4397  # obliquity of the Earth
J0 = 0.0009
SET_ALT = -0.833 * RAD  # sunrise/sunset: upper limb on the horizon, with refraction


def to_days(unix_s):
    return unix_s / DAY_S - 0.5 + J1970 - J2000


def from_julian(j):
    return (j + 0.5 - J1970) * DAY_S


def _declination(l):
    return np.arcsin(np.sin(E) * np.sin(l))


def _right_ascension(l):
    return np.arctan2(np.sin(l) * np.cos(E), np.cos(l))


def _mean_anomaly(d):
    return RAD * (357.5291 + 0.98560028 * d)


def _ecliptic_longitude(m):
    c = RAD * (1.9148 * np.sin(m) + 0.02 * np.sin(2 * m) + 0.0003 * np.sin(3 * m))
    return m + c + RAD * 102.9372 + np.pi


def azimuth_deg(unix_s, lat, lon):
    """Sun azimuth in degrees clockwise from north (the app's convention)."""
    lw, phi, d = RAD * -lon, RAD * lat, to_days(unix_s)
    l = _ecliptic_longitude(_mean_anomaly(d))
    dec, ra = _declination(l), _right_ascension(l)
    h = RAD * (280.16 + 360.9856235 * d) - lw - ra
    az = np.arctan2(np.sin(h), np.cos(h) * np.sin(phi) - np.tan(dec) * np.cos(phi))
    return (az / RAD + 180 + 360) % 360


def rise_set(unix_s, lat, lon):
    """Sunrise and sunset (unix seconds) of the solar day containing unix_s. NaN where the sun doesn't cross."""
    lw, phi, d = RAD * -lon, RAD * lat, to_days(unix_s)
    n = np.round(d - J0 - lw / (2 * np.pi))
    ds = J0 + lw / (2 * np.pi) + n
    m = _mean_anomaly(ds)
    l = _ecliptic_longitude(m)
    dec = _declination(l)
    transit = lambda a: J2000 + a + 0.0053 * np.sin(m) - 0.0069 * np.sin(2 * l)
    j_noon = transit(ds)
    with np.errstate(invalid='ignore'):
        w = np.arccos((np.sin(SET_ALT) - np.sin(phi) * np.sin(dec)) / (np.cos(phi) * np.cos(dec)))
    j_set = transit(J0 + (w + lw) / (2 * np.pi) + n)
    return from_julian(j_noon - (j_set - j_noon)), from_julian(j_set)


def local_noon(day_unix_utc_midnight, lon):
    """Noon by local mean time on the given UTC date: the app asks SunCalc for the local day's noon."""
    return day_unix_utc_midnight + 12 * 3600 - lon / 15 * 3600
