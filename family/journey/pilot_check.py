"""Run from the extracted kit with Python, Playwright, Chromium and Node 24."""
import os
from pathlib import Path
import subprocess
import sys
import tempfile
from urllib.request import urlopen

root = Path(__file__).resolve().parent
tests = ['check', 'language_test', 'tabs_test', 'story_test', 'coach_test',
         'sound_test', 'comparison_test', 'retention_test', 'plan_test',
         'keyboard_test', 'audio_privacy_test', 'sync_coach_test', 'periods_test']
failed = []
with tempfile.TemporaryDirectory() as tmp:
    source = root/'output' if (root/'output').is_dir() else root.parents[1]
    assets = ['journey.html','journey.css','journey.js']
    missing = [f for f in assets if not (source/f).is_file()]
    missing += [t+'.py' for t in tests if not (root/(t+'.py')).is_file()]
    if missing:
        sys.exit('Missing pilot files: '+', '.join(missing))
    stage = Path(tmp)/'output'
    stage.mkdir()
    for asset in assets:
        (stage/asset).write_bytes((source/asset).read_bytes())
    env = dict(os.environ, PORT='0', BIND='127.0.0.1', DB_FILE=str(Path(tmp)/'dummy.sqlite'))
    env.pop('PYTHONOPTIMIZE', None)
    server = subprocess.Popen(['node',str(root/'server.mjs')], cwd=tmp, env=env,
                              stdout=subprocess.PIPE, text=True)
    try:
        port = int(server.stdout.readline())
        env['PORT'] = str(port)
        for asset in assets:
            with urlopen(f'http://127.0.0.1:{port}/{asset}',timeout=5) as response:
                if response.read() != (source/asset).read_bytes():
                    raise RuntimeError('Unexpected application asset: '+asset)
        print('Verified HTML, CSS and JS',flush=True)
        for name in tests:
            if server.poll() is not None:
                raise RuntimeError('Test server exited')
            print(name,flush=True)
            try:
                subprocess.run([sys.executable,name+'.py'],cwd=root,env=env,
                               check=True,timeout=90)
            except (subprocess.CalledProcessError,subprocess.TimeoutExpired):
                failed.append(name)
    finally:
        server.terminate()
        server.wait(timeout=5)
if failed:
    sys.exit('Failed: '+', '.join(failed))
print('Passed all',len(tests),'pilot suites')
