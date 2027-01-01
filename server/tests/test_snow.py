"""The days of redsky/snow.py and its bits. Run: server/.venv/bin/python server/tests/test_snow.py"""
import datetime as dt
import pathlib
import sys

import numpy as np

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))
from redsky import snow  # noqa: E402

U = dt.timezone.utc
for hour, want in ((0, [0, 12, 36, 60, 84, 108, 132, 144]), (12, [0, 0, 24, 48, 72, 96, 120, 144])):
    run = dt.datetime(2027, 1, 1, hour, tzinfo=U)
    day0 = run.replace(hour=0) - dt.timedelta(days=1)                 # as in demo_globe.py
    assert [snow.step_of(run, day0, d) for d in range(8)] == want, hour
    # one cell always white, one never, one from hour 60 on, one just under the limit
    b = snow.days(run, day0, 8, lambda r, s: np.array([[1, 0], [.02 if s >= 60 else 0, .0049]], np.float32))
    assert b.dtype == np.uint8 and b[0, 0] == 255 and b[0, 1] == 0 and b[1, 1] == 0
    assert [bool(b[1, 0] >> d & 1) for d in range(8)] == [s >= 60 for s in want]
print('OK')
