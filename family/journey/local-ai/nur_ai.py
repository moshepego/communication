"""Local adult sandbox. Only synthetic/demo inputs. No request logging."""
from pathlib import Path
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer as HTTPServer
from threading import Lock
lock=Lock()
import json, re, os, sys
ROOT=Path(__file__).resolve().parent
os.environ['HF_HUB_OFFLINE']='1'
os.environ['HF_HUB_DISABLE_TELEMETRY']='1'
ASSETS=ROOT if (ROOT/'journey.js').exists() else ROOT.parents[2]
speech=chat=None
def interpret(obj):
    global chat
    vals=[obj.get(k) for k in ('question','a','b','reply')]
    if not all(isinstance(v,str) and 1<=len(v)<=180 and re.search('[א-ת]',v) for v in vals):
        raise ValueError()
    if not chat:
        from llama_cpp import Llama
        chat=Llama(model_path=str(ROOT/'chat/model.gguf'),n_ctx=1024,n_threads=2,n_batch=128,verbose=False)
    q,a,b,r=[re.sub('[^א-ת ?.,]',' ',v) for v in vals]
    prompt=f"""המשימה היא להבין את הכוונה של תשובה לשאלה. החזר רק ספרה אחת. 1 לאפשרות הראשונה, 2 לשנייה, 0 אם לא ברור או אף אחת מהן.
שאלה: {q}
1: {a}
2: {b}
תשובה: {r}
מספר האפשרות:"""
    from llama_cpp import LlamaGrammar
    resp=chat.create_chat_completion(messages=[dict(role='user',content=prompt)],temperature=0,max_tokens=3,
           grammar=LlamaGrammar.from_string('root ::= [012]',verbose=False))
    choice=resp['choices'][0]['message']['content'].strip()
    return {'choice':int(choice) if choice in ('1','2') else 0}
def transcribe(raw):
    global speech
    import numpy as np
    if not 8000<=len(raw)<=256000 or len(raw)%2:raise ValueError()
    x=np.frombuffer(raw,dtype='<i2').astype('float32')/32768
    if not speech:
        import onnxruntime as ort
        ort.disable_telemetry_events()
        from faster_whisper import WhisperModel
        speech=WhisperModel(str(ROOT/'speech'),device='cpu',compute_type='int8',cpu_threads=2,local_files_only=True)
    segments,_=speech.transcribe(x,language='he',beam_size=1,condition_on_previous_text=False,
                                  vad_filter=True,temperature=0,max_new_tokens=48)
    s=' '.join(i.text for i in segments if i.no_speech_prob<.45 and i.avg_logprob> -0.9).strip()
    return {'text':s[:120] if re.search('[א-ת]',s) else ''}
class Handler(BaseHTTPRequestHandler):
    def log_message(self,*args):pass
    def send(self,code,data=b'',mime='application/json'):
        self.send_response(code)
        self.send_header('Cache-Control','no-store')
        self.send_header('X-Frame-Options','DENY')
        self.send_header('X-Content-Type-Options','nosniff')
        self.send_header('Content-Type',mime)
        self.send_header('Content-Length',str(len(data)))
        self.end_headers()
        self.wfile.write(data)
    def do_GET(self):
        if self.headers.get('Host')!=HOST:return self.send(403)
        if self.path in ('/','/journey.html'):
            page=(ASSETS/'journey.html').read_text(encoding='utf8').replace('<html lang=', '<html data-local-ai="1" lang=').replace('index.html#/family','/').replace('>חשבון<','>גיבוי<')
            return self.send(200,page.encode(),'text/html; charset=utf-8')
        mime={'/journey.js':'application/javascript','/journey.css':'text/css'}.get(self.path)
        if not mime:return self.send(404)
        src=(ASSETS/self.path[1:]).read_text(encoding='utf8').replace("case 'account':return accountPage()","case 'account':return backupPage()")
        self.send(200,src.encode(),mime+'; charset=utf-8')
    def do_POST(self):
        if self.headers.get('Host')!=HOST or self.headers.get('Origin')!='http://'+HOST or self.headers.get('X-Nur')!='demo':
            return self.send(403)
        try:
            size=int(self.headers['Content-Length'])
            if self.path not in ('/interpret','/transcribe') or not 0<size<=(4096 if self.path=='/interpret' else 256000):
                return self.send(400)
            raw=self.rfile.read(size)
            with lock:res=interpret(json.loads(raw)) if self.path=='/interpret' else transcribe(raw)
        except Exception as e:
            print('Request unavailable:',type(e).__name__,flush=True)
            return self.send(503)
        self.send(200,json.dumps(res).encode())
if __name__=='__main__':
    HOST='127.0.0.1:8743'
    server=HTTPServer(('127.0.0.1',8743),Handler)
    print('http://'+HOST,flush=True)
    if '--open' in sys.argv:
        import webbrowser
        webbrowser.open('http://'+HOST)
    server.serve_forever()
