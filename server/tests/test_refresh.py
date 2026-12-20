"""refresh.py on a made-up clock: python3 server/tests/test_refresh.py"""
import datetime as dt
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))
import refresh  # noqa: E402

T = lambda s: dt.datetime.strptime('2026-12-' + s, '%Y-%m-%d %H:%M').replace(tzinfo=dt.timezone.utc)


def play(start, live, out_after=9.64, build_min=8, meanwhile=None, broken=False):
    """Returns (what it said last, when it ended, how many times it published)."""
    s = {'t': T(start), 'live': T(live), 'due': None, 'n': 0, 'said': ''}
    out = lambda r: s['t'] >= r + dt.timedelta(hours=out_after)

    def sleep(sec): s['t'] += dt.timedelta(seconds=sec)

    def live_run():
        if meanwhile and s['t'] >= T(meanwhile[0]): s['live'] = max(s['live'], T(meanwhile[1]))
        if s['due'] and s['t'] >= s['due'][0]: s['live'] = s['due'][1]
        return s['live']

    def latest():
        r = s['t'].replace(minute=0, hour=s['t'].hour // 12 * 12)
        while not out(r): r -= dt.timedelta(hours=12)
        return r

    def publish():
        s['n'] += 1
        if not broken: s['due'] = (s['t'] + dt.timedelta(minutes=build_min), latest())

    try:
        refresh.main(lambda: s['t'], sleep, live_run, out, latest, publish, lambda m: s.update(said=m))
    except SystemExit as e:
        s['said'] = 'FAILED ' + str(e)
    return s['said'], f"{s['t']:%H:%M}", s['n']


bad = 0
for name, got, want in [
    ('early start waits for the run', play('20 05:23', '19 12:00'), ('the site shows it', '09:47', 1)),
    ('start hours late, the run is there', play('20 12:40', '19 12:00'), ('the site shows it', '12:48', 1)),
    ('nothing to do after it was published', play('20 10:20', '20 00:00'), ('the site already shows 20.12 00Z', '10:20', 0)),
    ('too early to wait', play('20 12:10', '20 00:00'), ('the site shows 20.12 00Z, and 20.12 12Z is hours away', '12:10', 0)),
    ('the night run', play('20 18:50', '20 00:00'), ('the site shows it', '21:48', 1)),
    ('a run that was missed is published at once', play('20 02:00', '19 00:00'), ('the site shows it', '02:08', 1)),
    ('an upload of the app published it', play('20 08:00', '19 12:00', meanwhile=('20 09:30', '20 00:00')), ('published meanwhile', '09:40', 0)),
    ('no run that day: ends without a failure', play('20 06:00', '19 12:00', out_after=40), None),
    ('the publishing broke: fails', play('20 09:50', '19 12:00', broken=True), None)]:
    ok = got == want if want else (got[0].startswith('FAILED') and got[2] == 1 if 'broke' in name else 'did not come out' in got[0] and got[2] == 0)
    print('ok  ' if ok else 'FAIL', name, got)
    bad += not ok
sys.exit(bad)
