/* ============================================================
   The voice: a Hebrew narrator inside the desktop program (src/tts/worker.mjs), for both worlds.
   VOICE.say(text,{rate,queue,onWord}) resolves when the words were heard, or when something else took their place.
   onWord(i) is called when word i starts.
   ============================================================ */
const VOICE={can:!!(DESK&&DESK.tts),w:null,n:0,bad:false,ctx:null,jobs:new Map(),chain:Promise.resolve(),round:0,src:null,cut:null,keep:new Map(),
  TONE:.88,PITCH:.8, /* the voice is lowered to a calm, deep narrator; mostly the pitch, so the words stay clear */
  ok(){return this.can&&!this.bad},
  worker(){
    if(this.w)return this.w;const w=this.w=new Worker('tts/worker.mjs',{type:'module'});
    const fail=()=>{this.bad=true;this.jobs.forEach(j=>j.end());this.jobs.clear()};
    w.onmessage=({data:m})=>{if(m.failed)return fail();const j=this.jobs.get(m.id);if(!j)return;if(m.pcm){m.pcm.at=m.at;j.add(m.pcm)}if(m.done){this.jobs.delete(m.id);j.end(m)}};w.onerror=fail;return w;
  },
  /* the sound of a text: parts arrive one by one; short texts are kept, so a repeated word answers at once */
  make(text,rate){
    const key=rate.toFixed(2)+text,old=this.keep.get(key);if(old){this.keep.delete(key);this.keep.set(key,old);return old}
    const J={parts:[],done:false,wake:null,add(p){this.parts.push(p);this.wake&&this.wake()},end(m){this.done=true;if(!this.parts.length||m&&m.error)VOICE.keep.delete(key);this.wake&&this.wake()},
      async part(i){while(!this.parts[i]&&!this.done)await new Promise(r=>{this.wake=r});return this.parts[i]}};
    J.id=++this.n;this.jobs.set(J.id,J);this.worker().postMessage({id:J.id,text,len:Math.max(.8,Math.min(2.2,1.06/rate)),tone:this.TONE,pitch:this.PITCH});
    if(text.length<80){this.keep.set(key,J);if(this.keep.size>80)this.keep.delete(this.keep.keys().next().value)}
    return J;
  },
  play(pcm,word){return new Promise(res=>{const marks=[];
    const c=this.ctx=this.ctx||new AudioContext();if(c.state==='suspended')c.resume().catch(()=>{});
    const b=c.createBuffer(1,pcm.length,Math.round(22050*this.TONE));b.copyToChannel(pcm,0);const s=this.src=c.createBufferSource();s.buffer=b;s.connect(c.destination);
    const fin=()=>{clearTimeout(t);marks.forEach(clearTimeout);if(this.src===s){this.src=null;this.cut=null}res()},t=setTimeout(fin,b.duration*1000+1500);this.cut=fin;s.onended=fin;s.start();
    if(word&&pcm.at)pcm.at.forEach((x,i)=>marks.push(setTimeout(()=>word(i),(x*b.duration+(c.outputLatency||0))*1000)))})},
  stop(){this.round++;if(this.w)this.w.postMessage({hush:this.n});
    this.jobs.forEach((j,id)=>{this.jobs.delete(id);j.end({error:'stopped'})});
    const s=this.src,f=this.cut;if(s)try{s.stop()}catch(e){}if(f)f();this.chain=Promise.resolve()},
  say(text,o={}){
    text=String(text||'').trim();if(!text||!this.ok())return Promise.resolve();
    if(!o.queue)this.stop();const me=this.round,J=this.make(text,o.rate||.85);
    return this.chain=this.chain.then(async()=>{let n=0;for(let i=0;me===this.round;i++){const p=await J.part(i);if(!p||me!==this.round)break;const from=n;n+=(p.at||[]).length;await this.play(p,o.onWord&&(k=>o.onWord(from+k)))}});
  }
};
