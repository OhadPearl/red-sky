"""Everything the globe page reads, from the newest complete ECMWF run: chances (globe.bin, region.bin,
globe.json) and the cloud and wind images (clouds/). Output folder: $REDSKY_OUT, default ../globe.
Run by .github/workflows/pages.yml twice a day; locally: server/.venv/bin/python server/build_data.py"""
import pathlib
import runpy

HERE = pathlib.Path(__file__).resolve().parent
for script in ('demo_globe.py', 'demo_clouds2.py'):
    runpy.run_path(str(HERE / script), run_name='__main__')
