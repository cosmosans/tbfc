"""Measure the loading direction's alpha bounds; rerun after replacing run sheets.

Requires ffmpeg. Uses one stable envelope per animation, so poses never rescale.
"""
from pathlib import Path
import json
import subprocess

ROOT = Path(__file__).resolve().parents[1] / 'tbfc-arcade/src'
catalog = json.loads((ROOT / 'spriteCatalogData.json').read_text())
team = next(t for t in catalog['teams'] if t['name'] == 'Turf Burners FC')
bounds = {}
for player in team['players']:
    file = player['animations'].get('Run', {}).get('file')
    dims = catalog['dimensions'].get(file)
    if not dims or dims['rows'] != 8:
        continue
    width, cell = dims['width'], dims['cell']
    raw = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', str(ROOT / 'art' / file),
                                   '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'])
    xs, ys = [], []
    for y in range(cell):
        for frame in range(dims['columns']):
            for x in range(cell):
                if raw[((cell + y) * width + frame * cell + x) * 4 + 3] >= 128:
                    xs.append(x)
                    ys.append(y)
    assert xs, file
    bounds[file] = {'left': min(xs), 'right': max(xs) + 1,
                    'top': min(ys), 'bottom': max(ys) + 1, 'cell': cell}
reference = bounds['daniel-new-run.png']
target = (reference['bottom'] - reference['top']) / reference['cell']
baseline = reference['bottom'] / reference['cell']
result = {}
for file, b in bounds.items():
    scale = target * b['cell'] / (b['bottom'] - b['top'])
    result[file] = {'scale': round(scale, 6),
                    'x': round((.5 - (b['left'] + b['right']) / (2 * b['cell'])) * scale * 100, 6),
                    'y': round((baseline - .5 - (b['bottom'] / b['cell'] - .5) * scale) * 100, 6)}
(ROOT / 'loadingRunnerSizes.json').write_text(json.dumps(result, indent=2) + '\n')
print(json.dumps(result, indent=2))
