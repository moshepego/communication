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
    env = dict(os.environ, PORT='0', BIND='127.0.0.1', DB_FILE=str(Path(tmp)/'dummy.sqlite'))
    env.pop('PYTHONOPTIMIZE', None)
    server = subprocess.Popen(['node','server.mjs'], cwd=root, env=env,
                              stdout=subprocess.PIPE, text=True)
    try:
        port = int(server.stdout.readline())
        env['PORT'] = str(port)
        with urlopen(f'http://127.0.0.1:{port}/journey.js',timeout=5) as r:
            if r.read() != (root/'output/journey.js').read_bytes():
                raise RuntimeError('Unexpected application source')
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
