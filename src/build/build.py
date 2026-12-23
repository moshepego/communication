# Builds "מדברים בקלות · קוראים בקלות" from the sources in src/.
# Run from anywhere:  python3 src/build/build.py          (writes the pages)
#                     python3 src/build/build.py --check  (only checks they are up to date)
# Writes (never edit these by hand; edit src/ and build):
#   index.html               the shared program (shell + both worlds)
#   speech/index.html        "מדברים בקלות" on its own
#   app/index.html           "קוראים בקלות" on its own
#   desktop/app/index.html   the desktop program's page (fonts from inside the program)
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / 'src'
rd = lambda p: (SRC / p).read_text(encoding='utf-8')

SPEECH_PARTS = ['a.html', 'b.js', 'c.js', 'd.js', 'e.js', 'd3.js', 'd4.js', 'more.js']
SHELL_CODE = ['shell.js', 'ear.js', 'voice.js', 'shell2.js', 'shell3.js', 'shell4.js', 'shell5.js', 'shell6.js', 'shell7.js', 'start.js']

speak = ''.join(rd('speech/' + f) for f in SPEECH_PARTS) + '\n}\n</script>\n</body>\n</html>\n'
read = rd('reading/index.html')
shell = rd('shell/shell.html')
code = ''.join(rd('shell/' + f) for f in SHELL_CODE)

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
