"""Which ECMWF runs are out, and where. Python's own library only, so that server/refresh.py needs no installation."""
import datetime as dt
import http.client
import os
import time
import urllib.error
import urllib.request

# Google Cloud mirror: supports range requests; the AWS mirror often answers 503 SlowDown, data.ecmwf.int ignores ranges
BASE = 'https://storage.googleapis.com/ecmwf-open-data'
STEPS = list(range(0, 145, 3))


def _get(url, rng=None, tries=5):
    req = urllib.request.Request(url, headers={'Range': f'bytes={rng[0]}-{rng[1]}'} if rng else {})
    for k in range(tries):
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            if e.code not in (429, 500, 502, 503, 504) or k == tries - 1:
                raise
            time.sleep(2 ** k)
        except (urllib.error.URLError, http.client.HTTPException, TimeoutError, ConnectionError):  # DNS hiccups, connections dropped, also in the middle of a file
            if k == tries - 1:
                raise
            time.sleep(2 ** k)


def run_url(run, step):
    return f'{BASE}/{run:%Y%m%d}/{run:%H}z/ifs/0p1/oper/{run:%Y%m%d%H}0000-{step}h-oper-fc-sfc'


def run_from_env():
    """The run named in $REDSKY_RUN ('YYYY-MM-DDTHH', UTC), or None."""
    v = os.environ.get('REDSKY_RUN')
    return dt.datetime.strptime(v, '%Y-%m-%dT%H').replace(tzinfo=dt.timezone.utc) if v else None


def latest_run(now=None):
    """Newest 00/12 UTC run whose last step is already published (00 and 12 UTC runs go to 144 h and beyond)."""
    now = now or dt.datetime.now(dt.timezone.utc)
    t = now.replace(minute=0, second=0, microsecond=0, hour=now.hour // 12 * 12)
    for _ in range(6):
        try:
            _get(run_url(t, STEPS[-1]) + '.index', (0, 10))
            return t
        except Exception:
            t -= dt.timedelta(hours=12)
    raise RuntimeError('no complete ECMWF run found')
