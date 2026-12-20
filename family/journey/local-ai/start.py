"""Bootstrap pinned models once, then run the local app without network downloads."""
import os, sys, subprocess, venv, urllib.request, hashlib, shutil, webbrowser, threading
from pathlib import Path
ROOT=Path(__file__).resolve().parent
os.chdir(ROOT)
speech='https://huggingface.co/ivrit-ai/whisper-large-v3-turbo-ct2/resolve/72ad623a37947395efcc3933132353790e5a12f5/'
chat='https://huggingface.co/Aminadaven/DictaLM-3.0-1.7B-Instruct-GGUF/resolve/4ca7bec6f23931e1eb739d972ececb73439182b6/dictalm-1.7b-q4km.gguf'
files={'speech/config.json':'c805eff43fc2a1d00d5cfa315e4b2230895f34994257c185959808a116e7c4f0',
'speech/preprocessor_config.json':'654cf18d3e163b948ceaf9766da56ce0b52de265d58673cf61c9376f126bd499',
'speech/tokenizer.json':'297b13372ac43916285644fb9687add3cc62ee2a1adb60da3dc25cc94c1871fd',
'speech/vocabulary.json':'c69260f2ab26d659b7c398f9a2b2b48ed0df16c3b47d7326782fd9cba71690c1',
'speech/model.bin':'db2a2265aa012c16c7db9edda3d699c99f984efdd3f2e22a72a8ce7e9720f3a2',
'chat/model.gguf':'90df40343ae348b49f7429c2ff5da6aa0aa2a2d56c359c625f3cbc37f897396c'}
def check(p,digest):
    with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()==digest
def prepare():
    for name,digest in files.items():
        p=Path(name)
        if p.exists() and check(p,digest):continue
        print('Downloading',name,flush=True)
        p.parent.mkdir(exist_ok=True)
        tmp=p.with_suffix('.partial')
        with urllib.request.urlopen(chat if name.startswith('chat/') else speech+p.name,timeout=180) as src,tmp.open('wb') as dest:
            shutil.copyfileobj(src,dest,1024*1024)
        if not check(tmp,digest):raise ValueError('Incomplete or unexpected model: '+name)
        tmp.replace(p)
if __name__=='__main__':
    if sys.version_info[:2]!=(3,12):sys.exit('Use Python 3.12 (64 bit)')
    exe=Path('.venv')/('Scripts/python.exe' if os.name=='nt' else 'bin/python')
    if not exe.exists():venv.create('.venv',with_pip=True)
    if not Path('.venv/installed34').exists():
        subprocess.check_call([str(exe),'-m','pip','install','--only-binary=:all:','faster-whisper==1.2.1'])
        subprocess.check_call([str(exe),'-m','pip','install','--only-binary=:all:','--extra-index-url','https://abetlen.github.io/llama-cpp-python/whl/cpu','llama-cpp-python==0.3.38'])
        Path('.venv/installed34').touch()
    prepare()
    subprocess.run([str(exe),'nur_ai.py','--open'],check=True)
