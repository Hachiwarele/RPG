"""Build or check the offline Japanese faces. Requires FontTools."""
import argparse
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTCollection, TTFont

PUBLIC = Path(__file__).resolve().parents[1] / 'public'
DEST = PUBLIC / 'assets' / 'fonts'
FACES = (
    ('NotoSansCJK-Regular.ttc', 'Noto Sans CJK JP', 'Flame Japanese Sans', 'Regular', 'japanese-sans.woff2'),
    ('NotoSerifCJK-Bold.ttc', 'Noto Serif CJK JP', 'Flame Japanese Serif', 'Bold', 'japanese-serif.woff2'),
)

def game_characters():
    sources = [PUBLIC / 'index.html', PUBLIC / 'style.css', PUBLIC / 'manifest.webmanifest']
    sources.extend((PUBLIC / 'game').glob('*.js'))
    text = ''.join(path.read_text(encoding='utf-8') for path in sources)
    codepoints = {ord(ch) for ch in text if ch.isprintable()}
    codepoints.update(range(32, 127))
    codepoints.update(range(0x3041, 0x3097))
    codepoints.update(range(0x30A1, 0x30FF))
    return codepoints

def rename(font, family, style):
    ps_name = family.replace(' ', '') + '-' + style
    names = {1: family, 2: style, 3: ps_name, 4: f'{family} {style}',
             6: ps_name, 16: family, 17: style, 20: ps_name,
             21: family, 22: style, 25: ps_name}
    table = font['name']
    for record in list(table.names):
        if record.nameID in names:
            table.setName(names[record.nameID], record.nameID,
                          record.platformID, record.platEncID, record.langID)
    top = font['CFF '].cff.topDictIndex[0]
    font['CFF '].cff.fontNames[0] = ps_name
    top.FullName = names[4]
    top.FamilyName = family

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source', type=Path, default=Path('/usr/share/fonts/opentype/noto'))
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    required = game_characters()
    for source, original, family, style, target in FACES:
        path = DEST / target
        if not args.check:
            with TTCollection(args.source / source) as collection:
                font = next(face for face in collection.fonts if face['name'].getDebugName(1) == original)
                options = subset.Options()
                options.name_IDs = ['*']
                builder = subset.Subsetter(options=options)
                builder.populate(unicodes=required)
                builder.subset(font)
                rename(font, family, style)
                font.flavor = 'woff2'
                font.save(path)
        with TTFont(path) as font:
            missing = required - font.getBestCmap().keys()
            if missing:
                raise SystemExit(f'{path.name} is missing: {"".join(chr(cp) for cp in sorted(missing))}')
            if font['name'].getDebugName(1) != family:
                raise SystemExit(f'Unexpected font name in {path.name}')
            print(f'{path.name}: {len(required)} code points, {path.stat().st_size:,} bytes')

if __name__ == '__main__':
    main()
