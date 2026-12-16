"""Replay a December 15 batch using a temporary copy of the historical client."""

import argparse
import json
from pathlib import Path
import shutil
import subprocess
from tempfile import TemporaryDirectory
from zipfile import ZipFile

base = Path(__file__).resolve().parent
repo = base.parents[3]
revision = '1df707e962d29801db949f62a50a7526dd003aca'
batches = json.loads((base / 'batches.json').read_text())
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('batch', choices=batches)
parser.add_argument('output', type=Path, help='New JSONL file')
parser.add_argument('--charts', type=int, help='Use the first N charts')
parser.add_argument('--setting', action='append', help='Include a named setting, repeatable')
args = parser.parse_args()
if args.output.exists():
    parser.error('Choose a new output file.')
config = batches[args.batch]
if args.charts is not None:
    if not 1 <= args.charts <= config['charts']:
        parser.error('Choose a chart count within this batch.')
    config['charts'] = args.charts
if args.setting:
    config['cases'] = [c for c in config['cases'] if c['id'] in args.setting]
    if set(args.setting) != {c['id'] for c in config['cases']}:
        parser.error('Unknown setting for this batch.')
menus = json.loads((base / 'menus.json').read_text())
for case in config['cases']:
    case['menu'] = menus[case['menu']]

with TemporaryDirectory() as tmp:
    work = Path(tmp)
    archive = work / 'source.zip'
    subprocess.run(['git', 'archive', '--format=zip', '-o', archive,
                    revision + ':client', 'src', 'package.json'], cwd=repo, check=True)
    with ZipFile(archive) as source:
        source.extractall(work)
    subprocess.run(['git', 'apply', '-p2', base / 'playtest.patch'], cwd=work, check=True)
    (work / 'node_modules').symlink_to(repo / 'client/node_modules', target_is_directory=True)
    for name in ('luck.ts', 'config12.ts', 'luck.mjs', 'vite.config.ts'):
        shutil.copy(base / name, work)
    for name, original, change in json.loads((base / 'overrides.json').read_text()):
        target = work / 'src' / name
        source_text = target.read_text()
        if source_text.count(original) != 1:
            raise RuntimeError(f'Could not reproduce the experiment in {name}.')
        target.write_text(source_text.replace(original, change))
    (work / 'cases.json').write_text(json.dumps(config))
    subprocess.run(['node', 'luck.mjs'], cwd=work, check=True)
    subprocess.run(['node', 'luck/luck.js', 'out.jsonl', 'cases.json', '0', '1'], cwd=work, check=True)
    with args.output.open('xb') as out:
        out.write((work / 'out.jsonl').read_bytes())
