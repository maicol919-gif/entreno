"""List exact animated exercise variants in the base catalog. No account data."""
import json
import re
from collections import defaultdict
from pathlib import Path
from unicodedata import normalize

ROOT = Path(__file__).resolve().parents[1]
SEED = ROOT / 'src/lib/seed.ts'
ROTATION = ROOT / 'supabase/migrations/20261204_complete_workout_flow.sql'
ASSETS = ROOT / 'src/data/animatedGuideAssets.json'
PUBLIC = ROOT / 'public/exercise-guides'
SEED_RE = r"^\s*\{ key: '[^']*', name: '([^']+)', primary: '([^']+)'"
ROTATION_RE = r"^\s*\('([^']+)','([^']+)','[^']+','(?:total|per_hand|per_side|plates_per_side_plus_bar|bodyweight|assistance)'"

def key(s):
    return normalize('NFC', s.strip())

catalog = {
    key(name): muscle
    for collection in (re.findall(SEED_RE, SEED.read_text(), re.M),
                       re.findall(ROTATION_RE, ROTATION.read_text(), re.M))
    for name, muscle in collection
}
sources = json.loads(ASSETS.read_text())
indexed = {}
for src in sources:
    for label in [src['guideName'], *src['aliases']]:
        label = key(label)
        assert label not in indexed, f'Alias animado duplicado: {label}'
        indexed[label] = src
    for asset in (src['poster'], src['video']):
        assert (PUBLIC / asset).is_file() and (PUBLIC / asset).stat().st_size, asset

included = set(catalog) & indexed.keys()
missing = set(catalog) - included
groups = defaultdict(lambda: {'incluidas': [], 'pendientes': []})
for ex, muscle in sorted(catalog.items(), key=lambda row: row[0].casefold()):
    groups[muscle]['incluidas' if ex in included else 'pendientes'].append(ex)
print(f'{len(sources)} clips propios, {len(included)}/{len(catalog)} nombres del catálogo base, {len(missing)} sin vídeo exacto.')
for muscle, items in sorted(groups.items(), key=lambda row: row[0].casefold()):
    if not items['pendientes']:
        continue
    print(f'\n### {muscle} ({len(items["pendientes"])})')
    for ex in items['pendientes']:
        print(f'- {ex}')
