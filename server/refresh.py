"""Has the site published again as soon as a new ECMWF run is out. Run by .github/workflows/refresh.yml.

A run is complete on the mirror about 9 h 40 m after its hour (around 09:38 and 21:38 UTC), and GitHub may start a
scheduled job hours late. So the job is started early and waits here for the run, and a late start still finds it.
It ends when the site shows the new run, and fails (GitHub then mails the owner) if the site doesn't."""
import datetime as dt
import json
import os
import sys
import time
import urllib.request

from redsky.runs import STEPS, _get, latest_run, run_url

LIVE = os.environ.get('REDSKY_LIVE', 'https://ohadpearl.github.io/red-sky/globe/globe.json')
SOON = dt.timedelta(hours=5)                 # from this long after a run's hour it is worth waiting for it
WAIT, PUBLISH, EVERY = 5 * 3600, 45 * 60, 120          # seconds: for the run, for the site, between looks


def now():
    return dt.datetime.now(dt.timezone.utc)


def live_run():
    """The run the site shows."""
    run = json.loads(_get(f'{LIVE}?t={int(time.time())}'))['run']
    return dt.datetime.strptime(run, '%Y-%m-%dT%H:%MZ').replace(tzinfo=dt.timezone.utc)


def is_out(run):
    try:
        _get(run_url(run, STEPS[-1]) + '.index', (0, 10))
        return True
    except Exception:
        return False


def publish():
    """Starts pages.yml."""
    repo = os.environ['GITHUB_REPOSITORY']
    req = urllib.request.Request(f'https://api.github.com/repos/{repo}/actions/workflows/pages.yml/dispatches', json.dumps({'ref': 'main'}).encode(),
                                 {'Authorization': 'Bearer ' + os.environ['GH_TOKEN'], 'Accept': 'application/vnd.github+json'})
    urllib.request.urlopen(req, timeout=60).close()


def main(now=now, sleep=time.sleep, live_run=live_run, is_out=is_out, latest_run=latest_run, publish=publish, say=print):
    t = now()
    cycle = t.replace(minute=0, second=0, microsecond=0, hour=t.hour // 12 * 12)
    live = live_run()
    if live >= cycle:
        return say(f'the site already shows {live:%d.%m %H}Z')
    new, end = latest_run(), t + dt.timedelta(seconds=WAIT)
    while new <= live:
        if now() < cycle + SOON:
            return say(f'the site shows {live:%d.%m %H}Z, and {cycle:%d.%m %H}Z is hours away')
        if now() > end:
            return say(f'{cycle:%d.%m %H}Z did not come out')
        sleep(EVERY)
        if is_out(cycle):
            new = cycle
    if live_run() >= new:                        # an upload of the app published it meanwhile
        return say('published meanwhile')
    say(f'publishing {new:%d.%m %H}Z')
    publish()
    end = now() + dt.timedelta(seconds=PUBLISH)
    while live_run() < new:
        if now() > end:
            sys.exit(f'the site still does not show {new:%d.%m %H}Z')
        sleep(EVERY)
    say('the site shows it')


if __name__ == '__main__':
    main()
