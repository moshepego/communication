"""Compare packaged journey resources without extracting or running either kit."""
from zipfile import ZipFile
from pathlib import Path
import sys

def verify(directory):
    with ZipFile(directory/'journey-kit.zip') as journey, ZipFile(directory/'family-kit.zip') as family:
        for kit in (journey, family):
            names = kit.namelist()
            if len(set(names)) != len(names) or kit.testzip():
                raise ValueError('Duplicate or damaged entry')
            for name in names:
                if name.endswith(('.sqlite','.sqlite-wal','.sqlite-shm','.env','.pem')):
                    raise ValueError('Unexpected private file: '+name)
        for name in ['server.mjs','check.py','pilot_check.py','README.md']:
            journey.getinfo(name)
        for ext in ['html','js','css']:
            name = 'journey.'+ext
            if journey.read('output/'+name) != family.read(name):
                raise ValueError('Family root mismatch: '+name)
        for name in journey.namelist():
            if journey.read(name) != family.read(name):
                raise ValueError('Kit mismatch: '+name)
        print('Verified',len(journey.namelist()),'shared entries and three family root assets')

if __name__=='__main__':
    verify(Path(sys.argv[1]) if len(sys.argv)>1 else Path.cwd())
