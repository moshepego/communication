# Builds "מדברים בקלות · קוראים בקלות" from the sources in src/.
# Run from anywhere:  python3 src/build/build.py          (writes the pages)
#                     python3 src/build/build.py --check  (only checks they are up to date)
# Writes (never edit these by hand; edit src/ and build):
#   index.html               the shared program (shell + both worlds)
#   speech/index.html        "מדברים בקלות" on its own
#   app/index.html           "קוראים בקלות" on its own
#   desktop/app/index.html   the desktop program's page (fonts from inside the program)
import base64, json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / 'src'
rd = lambda p: (SRC / p).read_text(encoding='utf-8')

SPEECH_PARTS = ['a.html', 'b.js', 'c.js', 'lv.js', 'd.js', 'e.js', 'd3.js', 'd4.js', 'more.js', 'start.js']
SHELL_CODE = ['shell.js', 'ear.js', 'voice.js', 'shell2.js', 'shell3.js', 'shell4.js', 'shell5.js', 'shell6.js', 'shell7.js', 'shell8.js', 'shell9.js', 'keep.js', 'start.js']

ICON = json.loads(rd('icons/names.json'))

def icons(t):
    """An icon is written ⟦name⟧ in the sources; here it becomes the character of that icon in icons.woff2."""
    bad = sorted({n for n in re.findall('⟦([^⟧]*)⟧', t) if n not in ICON})
    if bad:
        sys.exit('icons not in src/icons (add to names.txt and run make.py): ' + ', '.join(bad))
    return re.sub('⟦([a-z0-9_]+)⟧', lambda m: chr(int(ICON[m[1]], 16)), t)

def split2(s):
    """'a,b' at the comma that is outside brackets"""
    d = 0
    for i, c in enumerate(s):
        d += (c == '(') - (c == ')')
        if c == ',' and not d:
            return s[:i].strip(), s[i + 1:].strip()
    sys.exit('light-dark() needs two colours: ' + s)

def safe_for_old(js):
    """A look-behind in a pattern stops the whole page on an iPhone or iPad before iOS 16.4, so it does not enter the program."""
    bad = re.findall(r'.{0,40}\(\?<[=!].{0,20}', js)
    assert not bad, 'look-behind in a pattern: ' + ' | '.join(bad)
    return js

def old_browsers(css):
    """Browsers that do not know light-dark() get the same colours written out, so an older tablet does not lose them all."""
    lt, dk = [], []
    for block in re.findall(r':root\{(.*?)\}', css, re.S):
        for name, v in re.findall(r'(--[\w-]+):light-dark\(((?:[^()]|\([^()]*\))*)\)', block):
            a, b = split2(v)
            lt.append(f'{name}:{a}'); dk.append(f'{name}:{b}')
    lt, dk = ';'.join(lt), ';'.join(dk)
    return ('@supports not (color:light-dark(#000,#fff)){:root{' + lt + '}@media(prefers-color-scheme:dark){:root:not([data-theme=light]){' + dk
            + '}}:root[data-theme=dark]{' + dk + '}}\n')

def style(h):
    """The shared Material style and the icon font, at the head of the page's own style."""
    font = base64.b64encode((SRC / 'icons/icons.woff2').read_bytes()).decode()
    m3 = ('@font-face{font-family:"Icons";src:url(data:font/woff2;base64,' + font + ') format("woff2");font-weight:100 900;unicode-range:U+E000-F8FF}\n' + rd('m3.css'))
    assert h.count('/*M3*/') == 1, 'a page needs one /*M3*/ mark'
    i = h.index('/*M3*/'); j = h.index('</style>', i)
    return h[:i] + m3 + h[i + 6:j] + old_browsers(m3 + h[i:j]) + h[j:]

def shared(h):
    """The helpers the shell and both worlds use."""
    assert h.count('/*SHARED*/') == 1, 'a page needs one /*SHARED*/ mark'
    return h.replace('/*SHARED*/', rd('shared.js'))

def lang(h):
    """The stories and word groups that both worlds use."""
    assert h.count('/*LANG*/') == 1, 'a world needs one /*LANG*/ mark'
    return h.replace('/*LANG*/', rd('lang.js'))

speak = icons(style(shared(lang(''.join(rd('speech/' + f) for f in SPEECH_PARTS)) + '\n}\n</script>\n</body>\n</html>\n')))
read = icons(style(shared(lang(rd('reading/index.html')))))
shell = icons(style(rd('shell/shell.html')))
code = icons(shared(''.join(rd('shell/' + f) for f in SHELL_CODE)))

for part in (speak, read, code):
    safe_for_old(part)

def js_json(x):
    s = json.dumps(x, ensure_ascii=False)
    return s.replace('<', '\\u003c').replace('\u2028', '\\u2028').replace('\u2029', '\\u2029')

def page(sh, sp, re_):
    return (sh + '<script>\nconst WORLDS=' + js_json({'speak': sp, 'read': re_}) + ';\n</script>\n<script>\n'
            + code + '\n</script>\n</body>\n</html>\n')

def desk(h):
    """The desktop program loads its fonts from inside the program, not from Google."""
    h = re.sub(r'<link rel="preconnect" href="https://fonts\.(googleapis|gstatic)\.com"[^>]*>\n?', '', h)
    h, n = re.subn(r'<link[^>]*href="https://fonts\.googleapis\.com/css2[^"]*"[^>]*>', '<link rel="stylesheet" href="app://app/fonts/fonts.css">', h)
    assert n == 1, n
    return h

out = {
    'index.html': page(shell, speak, read),
    'speech/index.html': speak,
    'app/index.html': read,
    'desktop/app/index.html': page(desk(shell), desk(speak), desk(read)),
}
assert 'fonts.googleapis' not in out['desktop/app/index.html']

if '--check' in sys.argv:
    stale = [p for p, t in out.items() if not (ROOT / p).exists() or (ROOT / p).read_text(encoding='utf-8') != t]
    if stale:
        sys.exit('not up to date (run python3 src/build/build.py): ' + ', '.join(stale))
    print('all pages are up to date')
else:
    for p, t in out.items():
        (ROOT / p).parent.mkdir(parents=True, exist_ok=True)
        (ROOT / p).write_text(t, encoding='utf-8')
        print(f'{p}: {len(t):,} chars')
