Real skies next to the forecast of שמיים אדומים, collected daily by `server/collect_sky.py` on `main`.

- `photos/`: NOAA National Data Buoy Center BuoyCAM images (public domain), reduced in size. Not official NOAA material.
- `events.jsonl`: per photo, the forecast clouds (ECMWF open data, CC BY 4.0) and the score, from the last run and from a day earlier.
- `labels.json`: how coloured the clouds were, rated by eye: 0 not at all, 1 a little, 2 clearly, 3 wide and strong.
