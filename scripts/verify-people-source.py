from pathlib import Path
import zipfile, hashlib, json
root = Path(__file__).resolve().parents[1]
archive = root / 'vendor/people-lab/original.zip'
with zipfile.ZipFile(archive) as z:
    for name in ('traits.mjs', 'character-ai.mjs'):
        assert (root / 'src/people' / name).read_bytes() == z.read(name), name
    files = list((root / 'src/people/frozen-v4').rglob('*.mjs'))
    for path in files:
        name = path.relative_to(root / 'src/people').as_posix()
        assert path.read_bytes() == z.read(name), name
    assert (root / 'vendor/people-lab/TRAITS.json').read_bytes() == z.read('TRAITS.json')
print(json.dumps({'archive_sha256': hashlib.sha256(archive.read_bytes()).hexdigest(), 'unchanged_manuscript_modules':len(files), 'unchanged_trait_and_ai_modules':2}))
