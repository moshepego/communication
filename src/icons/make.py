# Makes icons.woff2: only the Material Symbols (Rounded) this program uses, sized and placed to sit in a line of text.
# Needed only when an icon is added:
#   npm pack material-symbols && tar xzf material-symbols-*.tgz        (Apache-2.0, see LICENSE here)
#   pip install fonttools brotli && python3 src/icons/make.py package/material-symbols-rounded.woff2
# In the sources an icon is written ⟦name⟧; build.py puts the character of the icon there.
import json, sys
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools import subset

HERE = Path(__file__).resolve().parent
NAMES = sorted(set((HERE / 'names.txt').read_text(encoding='utf-8').split()))
f = TTFont(sys.argv[1])
rev = {}
for cp, g in f.getBestCmap().items():
    if 0xE000 <= cp <= 0xF8FF: rev.setdefault(g, cp)
missing = [n for n in NAMES if n not in rev]
assert not missing, missing
o = subset.Options(); o.layout_features = []; o.name_IDs = [0, 1, 2, 13, 14]; o.notdef_outline = False
s = subset.Subsetter(o); s.populate(unicodes=[rev[n] for n in NAMES]); s.subset(f)
f = instancer.instantiateVariableFont(f, {'opsz': 24, 'wght': 450, 'GRAD': 0})
# 1.25 of the letter size, lowered so that the middle of the icon meets the middle of the letters
em = f['head'].unitsPerEm; f['head'].unitsPerEm = round(em / 1.25); drop = round(em * .19)
gl = f['glyf']
for g in f.getGlyphOrder():
    x = gl[g]
    if x.numberOfContours > 0:
        x.coordinates.translate((0, -drop)); x.recalcBounds(gl)
for t in ('hhea',): f[t].ascent, f[t].descent, f[t].lineGap = round(em * .72), -round(em * .16), 0
O = f['OS/2']; O.sTypoAscender, O.sTypoDescender, O.sTypoLineGap, O.usWinAscent, O.usWinDescent = f['hhea'].ascent, f['hhea'].descent, 0, em, round(em * .3)
f.flavor = 'woff2'; f.save(HERE / 'icons.woff2')
(HERE / 'names.json').write_text(json.dumps({n: '%04x' % rev[n] for n in NAMES}, indent=0), encoding='utf-8')
print(len(NAMES), 'icons,', (HERE / 'icons.woff2').stat().st_size, 'bytes')
