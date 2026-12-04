"""Everything the globe page reads, from the newest complete ECMWF run: chances (globe.bin, region.bin,
globe.json) and the cloud and wind images (clouds/). Output folder: $REDSKY_OUT, default ../globe.
Run by .github/workflows/pages.yml twice a day; locally: server/.venv/bin/python server/build_data.py"""
import os
import pathlib
import runpy
import sys

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from redsky import ecmwf  # noqa: E402

# pick the run once, so the chances and the cloud images can't come from two different runs (one may be published
# while the other script is still working)
os.environ.setdefault('REDSKY_RUN', ecmwf.latest_run().strftime('%Y-%m-%dT%H'))
print('ECMWF run', os.environ['REDSKY_RUN'])
for script in ('demo_globe.py', 'demo_clouds2.py'):
    runpy.run_path(str(HERE / script), run_name='__main__')
