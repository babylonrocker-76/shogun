"""Riduce i font giapponesi ai soli caratteri usati dal gioco (latino + kanji presenti nel codice).

Uso: python3 tools/subset_fonts.py <cartella_ttf> <cartella_progetto>
Font (SIL Open Font License): Yuji Syuku (pennello) e Shippori Mincho, da github.com/google/fonts.
Richiede: pip install fonttools brotli
"""
import glob, os, sys
from fontTools import subset

SRC, ROOT = sys.argv[1], sys.argv[2]
text = set()
for pat in ('public/*.js', 'public/*.html', 'server/*.js'):
    for f in glob.glob(os.path.join(ROOT, pat)):
        text |= set(open(f, encoding='utf-8').read())
latin = set(chr(c) for c in list(range(0x20, 0x7f)) + list(range(0xa0, 0x180)))
latin |= set('‘’“”«»–—…·•◆▶✕＋－⌂')
chars = ''.join(sorted(c for c in text | latin if ord(c) < 0x1F000))
out = os.path.join(ROOT, 'public', 'fonts')
for name in ('YujiSyuku-Regular', 'ShipporiMincho-Regular', 'ShipporiMincho-Bold'):
    opts = subset.Options(); opts.flavor = 'woff2'; opts.layout_features = ['*']
    font = subset.load_font(os.path.join(SRC, name + '.ttf'), opts)
    sub = subset.Subsetter(opts); sub.populate(text=chars); sub.subset(font)
    dst = os.path.join(out, name + '.woff2')
    subset.save_font(font, dst, opts)
    print(name, os.path.getsize(dst) // 1024, 'KB')
