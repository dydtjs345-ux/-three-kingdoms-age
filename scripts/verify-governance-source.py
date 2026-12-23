"""Preserve Shasha's handoff and run its fixture separately from the campaign."""
from pathlib import Path
import hashlib
import json
import subprocess
import sys
import zipfile

root = Path(__file__).resolve().parents[1]
vendor = root / 'vendor/governance-v02'
archive = vendor / 'original.zip'
manifest = json.loads((vendor / 'manifest.json').read_text())
assert hashlib.sha256(archive.read_bytes()).hexdigest() == manifest['archiveSha256']
with zipfile.ZipFile(archive) as source:
    for name in ['CODEX-INTEGRATION.md', 'TEST-REPORT.md', 'README.md']:
        assert (vendor / name).read_bytes() == source.read(name)
    if '--test' in sys.argv:
        target = (root / 'artifacts/governance-standalone').resolve()
        target.mkdir(parents=True, exist_ok=True)
        for name in source.namelist():
            assert (target / name).resolve().is_relative_to(target)
        source.extractall(target)
        subprocess.run(['node', '--test', *map(str, sorted((target / 'tests').glob('*.test.mjs')))], cwd=target, check=True)
print('Governance v02 archive and original handoff reports PASS; fixture isolated from campaign')
