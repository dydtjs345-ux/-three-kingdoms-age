"""Verify supplied handoffs without importing their fixture worlds into the game."""
import hashlib
import json
import pathlib
import subprocess
import sys
import zipfile

ROOT = pathlib.Path(__file__).resolve().parents[1]
for name in ("autonomy", "court-life", "battle-v20"):
    folder = ROOT / "vendor/module-packs" / name
    spec = json.loads((folder / "manifest.json").read_text())
    archive = folder / "original.zip"
    assert hashlib.sha256(archive.read_bytes()).hexdigest() == spec["sha256"], name
    with zipfile.ZipFile(archive) as source:
        assert set(spec["files"]) == {i.filename for i in source.infolist() if not i.is_dir()}
        for path, digest in spec["files"].items():
            assert hashlib.sha256(source.read(path)).hexdigest() == digest, (name, path)
            if name == 'court-life' and path.startswith('dist/assets/portraits/'):
                assert hashlib.sha256((ROOT / path.removeprefix('dist/')).read_bytes()).hexdigest() == digest
            if name == 'battle-v20' and path.startswith('dist/assets/'):
                assert hashlib.sha256((ROOT / 'assets/tactical-v20' / path.removeprefix('dist/assets/')).read_bytes()).hexdigest() == digest
        if "--test" in sys.argv:
            target = ROOT / "artifacts/module-packs" / name
            target.mkdir(parents=True, exist_ok=True)
            for entry in source.infolist():
                path = (target / entry.filename).resolve()
                assert path.is_relative_to(target.resolve())
                assert entry.external_attr >> 16 & 0o170000 != 0o120000
                if not entry.is_dir():
                    path.parent.mkdir(parents=True, exist_ok=True)
                    path.write_bytes(source.read(entry))
            extension = "*.test.cjs" if name == "battle-v20" else "*.test.mjs"
            if name == 'battle-v20':
                # The supplied combat tests use CommonJS. Do not inherit the
                # production repository's ES-module package boundary.
                (target / 'package.json').write_text('{"private":true,"type":"commonjs"}\n')
            subprocess.run(["node", "--test", *map(str, sorted((target / "tests").glob(extension)))], cwd=target, check=True)
    print(name, "original handoff verified; fixture is isolated from campaign", flush=True)
