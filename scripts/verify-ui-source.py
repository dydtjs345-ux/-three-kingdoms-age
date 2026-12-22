"""Verify the attached UI source and every unmodified imported presentation asset."""
from pathlib import Path
import hashlib
import json
import zipfile

root = Path(__file__).resolve().parents[1]
vendor = root / 'vendor/ui-council-v02'
archive = vendor / 'original.zip'
manifest = json.loads((vendor / 'manifest.json').read_text())
assert hashlib.sha256(archive.read_bytes()).hexdigest() == manifest['archiveSha256']
count = 0
with zipfile.ZipFile(archive) as source:
    for path in (root / 'assets/ui-council').rglob('*'):
        if not path.is_file() or path.name == 'shell.css':
            continue
        relative = path.relative_to(root / 'assets/ui-council').as_posix()
        original = 'dist/' + relative if relative.endswith('.css') else 'dist/assets/' + relative
        assert path.read_bytes() == source.read(original), f'UI source changed: {relative}'
        count += 1
    for name in ['CODEX-INTEGRATION.md', 'TEST-REPORT.md', 'README.md']:
        assert (vendor / name).read_bytes() == source.read(name)
print(f'UI archive, reports and {count} original assets PASS; mock engine/map not imported')
