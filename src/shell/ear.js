/* ============================================================
   The ear: Hebrew speech recognition inside the desktop program (src/asr/worker.mjs).
   Only stretches with a real voice reach the model: on noise alone it makes up sentences.
   ============================================================ */
const EAR={can:!!(DESK&&DESK.asr),w:null,n:0,wait:new Map(),bad:false,ms:0};
function earWorker(){
  if(EAR.w)return EAR.w;const w=EAR.w=new Worker('asr/worker.mjs',{type:'module'});
  const fail=()=>{EAR.bad=true;EAR.wait.forEach(f=>f(''));EAR.wait.clear();toast('ההקשבה לא נפתחה במחשב הזה. אפשר להקליד או לסמן ידנית.',4000)};
  w.onmessage=({data:m})=>{if(m.failed)return fail();if(m.id!=null){if(m.ms)EAR.ms=m.ms;const f=EAR.wait.get(m.id);EAR.wait.delete(m.id);if(f)f(/^(\S)\1{2,}\W*$/.test(m.text||'')?'':m.text||'')}};w.onerror=fail;return w;
}
function earText(pcm){if(EAR.bad)return Promise.resolve('');return new Promise(res=>{const id=++EAR.n,w=earWorker();EAR.wait.set(id,res);
  /* half a second of quiet before the voice, and an even loudness: both help the first word */
  let m=0;for(const v of pcm){const a=Math.abs(v);if(a>m)m=a}const g=m?Math.min(12,.7/m):1,x=new Float32Array(pcm.length+12000);for(let i=0;i<pcm.length;i++)x[i+8000]=pcm[i]*g;
  w.postMessage({id,pcm:x},[x.buffer])})}
/* finds the voice in a stream of sound: push(chunk) returns a finished stretch, or null.
   The room's own noise is the quietest tenth of the last seconds; a voice stands out above it, and a pause
   is a drop back towards it (or far below the voice itself), so a fan or a noisy room does not hide the end. */
function voiceFinder(rate){
  let seg=[],voiced=0,quiet=0,on=false,pre=[],peak=0,floor=.004;const lv=[],size=a=>a.reduce((s,c)=>s+c.length,0);
  const join=a=>{const x=new Float32Array(size(a));let i=0;a.forEach(c=>{x.set(c,i);i+=c.length});return x};
  const cut=()=>{const r=voiced>=.18*rate?join(seg):null;pre=seg.slice(-4);seg=[];voiced=quiet=peak=0;on=false;return r};
  return {
    push(c){let e=0;for(const v of c)e+=v*v;e=Math.sqrt(e/c.length);lv.push(e);if(lv.length>6*rate/c.length)lv.shift();
      if(lv.length%8===0||lv.length<12){const o=lv.slice().sort((a,b)=>a-b);floor=o[Math.floor(o.length*.1)]}
      const loud=e>Math.max(.006,floor*(on?1.8:2.4))&&e>peak*.1;
      if(!on){pre.push(c);while(size(pre)>.5*rate)pre.shift();if(!loud||lv.length<5)return null;on=true;seg=pre;pre=[];voiced=c.length;peak=e;return null}
      seg.push(c);peak=Math.max(peak*.998,e);if(loud){voiced+=c.length;quiet=0}else quiet+=c.length;
      return quiet>.9*rate||size(seg)>24*rate?cut():null},
    now:()=>on&&voiced>=.7*rate?join(seg):null,flush:cut,talking:()=>on
  };
}
const ear={
  start(s){
    const R16=16000,F=voiceFinder(R16);let ctx=null,st=null,node=null,chain=Promise.resolve(),busy=false,seen=0,total=0,closed=false,opening;
    const tell=()=>{s.onText&&s.onText(heard(s))};
    const final=pcm=>{busy=true;chain=chain.then(()=>earText(pcm)).then(t=>{busy=false;s.part='';if(t){s.fin=(s.fin+' '+t).trim();s.onFinal&&s.onFinal(t)}s.onPartial&&s.onPartial('');tell()});return chain};
    const partial=()=>{/* a slow computer guesses along the way less often, so the final words do not wait in line */
      if(busy||closed||total-seen<R16*Math.max(1.2,EAR.ms>2500?EAR.ms/250:0))return;const p=F.now();if(!p)return;seen=total;busy=true;const at=s.fin;
      earText(p).then(t=>{busy=false;if(!closed&&s.fin===at&&F.talking()&&/\S{2,}/.test(t.replace(/[.,!?…]/g,''))){s.part=t;s.onPartial&&s.onPartial(t);tell()}})};
    const close=()=>{if(closed)return;closed=true;try{node&&node.disconnect();st&&st.getTracks().forEach(t=>t.stop());ctx&&ctx.close()}catch(e){}};
    opening=(async()=>{
      try{st=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true,autoGainControl:true}})}
      catch(e){closed=true;const w=s.on;s.on=false;toast(e&&e.name==='NotFoundError'?'לא נמצא מיקרופון מחובר למחשב.':'המיקרופון לא נפתח. בודקים בהגדרות המחשב שיש לתוכנה אישור למיקרופון.',4500);if(w)s.onEnd&&s.onEnd('not_granted');return}
      if(closed){st.getTracks().forEach(t=>t.stop());return}
      ctx=new AudioContext({sampleRate:R16});const src=ctx.createMediaStreamSource(st);node=ctx.createScriptProcessor(1024,1,1);
      node.onaudioprocess=ev=>{if(closed)return;const c=new Float32Array(ev.inputBuffer.getChannelData(0));total+=c.length;const done=F.push(c);if(done)final(done);else partial()};
      src.connect(node);node.connect(ctx.destination);s.onOpen&&s.onOpen()})();
    earWorker();s.cut=close;
    s.finish=async()=>{await Promise.race([opening,new Promise(r=>setTimeout(r,1500))]);const last=F.flush();close();if(last)final(last);
      const slow=setTimeout(()=>toast('מעבדים את מה שנאמר…',6000),500);await Promise.race([chain,new Promise(r=>setTimeout(r,25000))]);clearTimeout(slow);$('#toast').classList.remove('show');return heard(s)};
    return true;
  }
};
