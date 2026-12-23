/* ---------- many repetitions in one session: 50, 70 or 100 attempts at one sound ----------
   Higher doses tend to work better for speech sounds. The microphone only counts attempts; the adult judges them. */
/* counts bursts of voice in a stream of loudness values: push(level, seconds) is true at the start of a burst */
function burstCounter(){let floor=.004,quiet=1,run=0,open=false;
  return (e,dt)=>{const loud=e>Math.max(.012,floor*3.2);if(!loud){floor=floor*.97+Math.min(e,.03)*.03;quiet+=dt;run=0;if(quiet>.16)open=false;return false}
    run+=dt;if(!open&&run>=.05&&quiet>.16){open=true;quiet=0;return true}if(open)quiet=0;return false}}
const BREAKS=['קוֹפְצִים חָמֵשׁ פְּעָמִים!','שׁוֹתִים קְצָת מַיִם.','מִסְתּוֹבְבִים כְּמוֹ סְבִיבוֹן.','עוֹמְדִים עַל רֶגֶל אַחַת וְסוֹפְרִים עַד חָמֵשׁ.','מוֹתְחִים אֶת הַיָּדַיִם עַד הַתִּקְרָה.','הוֹלְכִים כְּמוֹ דֹּב עַד הַדֶּלֶת וַחֲזָרָה.'];
ACTS.drill={t:'אימון חזק',label:o=>`${SND[o.snd].name} · ${LEVELS[o.lvl-1].t} · ${o.goal||70} אמירות`,key:o=>o.snd+o.lvl,
  run(stage,o,api){
    const s=SND[o.snd],G=o.goal||70,L=Math.max(1,Math.min(6,o.lvl));let n=0,set=0,item=0,marking=false,AC=null,muted=0;const me=RUN.tok;
    const pool=L===1?[{w:s.long,say:cvSyl(s.cv,'ָ')}]:L===2?shuffle(sylItems(s)).map(x=>({w:x,say:x})):shuffle(L<=5?s[['i','m','f'][L-3]]:[...s.i,...s.m,...s.f]).map(([w,e])=>({t:w,e,say:plain(w)}));
    stage.innerHTML=`<div class="pcard"><div class="pic" id="dP"></div><div class="word" id="dW"></div><div class="row center"><button class="btn" id="dS" type="button">⟦volume_up⟧ דוגמה</button><button class="btn" id="dM" type="button" aria-pressed="false">⟦mic⟧ לספור לבד</button></div></div>
      <div class="center"><button class="btn pri" id="dT" type="button" style="min-width:min(320px,90%);min-height:96px;border-radius:28px;font-size:1.3rem"><span><b id="dN" style="font-size:2.4rem">0</b> / ${G}<br><span id="dL">לוחצים על כל אמירה</span></span></button></div>
      <p id="dR" aria-hidden="true" style="font-size:1.7rem;text-align:center;margin:0;min-height:1.5em;letter-spacing:.04em" dir="ltr"></p><div id="dK"></div>`;
    const say=()=>{muted=performance.now()+1800;speak(pool[item].say,slow())};
    const show=()=>{const x=pool[item];$('#dP').textContent=x.e||'';$('#dP').hidden=!x.e;if(x.t)$('#dW').innerHTML=tgtHTML(x.t);else $('#dW').textContent=x.w};
    const paint=()=>{$('#dN').textContent=n;$('#dR').textContent='🚃'.repeat(Math.floor(n/10))+(n?'🚂':'');api.round(Math.min(n,G-1),G)};
    const hit=()=>{if(marking||RUN.tok!==me||n>=G)return;n++;paint();if(n%10===0)return block();if(n%5===0&&pool.length>1){item=(item+1)%pool.length;show()}};
    function block(){marking=true;$('#dT').disabled=true;const K=$('#dK');K.innerHTML='<p class="center"><b>איך נשמעו 10 האחרונות?</b></p><div id="dKm"></div>';
      marker($('#dKm'),p=>{set++;api.score(p);if(n>=G){K.innerHTML='';return later(()=>api.end(),500)}
        const mid=n===Math.round(G/20)*10,go=()=>{K.innerHTML='';marking=false;$('#dT').disabled=false;item=(item+1)%pool.length;show();if(p===0)later(say,200)};
        if(mid){const b=pick(BREAKS);K.innerHTML=`<div class="note center stack" style="justify-items:center"><b style="font-size:1.3rem">חֲצִי הַדֶּרֶךְ! ${b}</b><button class="btn pri" type="button" id="dGo">מַמְשִׁיכִים</button></div>`;speak('חֲצִי הַדֶּרֶךְ! '+b);$('#dGo').onclick=()=>{muted=performance.now()+900;go()}}
        else{if(p===0)toast('שומעים שוב את הדוגמה, ואומרים לאט.',2500);go()}},['רובן נכונות','חלק נכונות','עוד לא'])}
    $('#dS').onclick=say;$('#dT').onclick=hit;show();paint();later(say,300);
    $('#dM').onclick=async e=>{const b=e.currentTarget;if(AC){return}b.disabled=true;
      try{const st=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:false}});MEDIA=st;AC=new (window.AudioContext||window.webkitAudioContext)();
        const an=AC.createAnalyser();an.fftSize=1024;AC.createMediaStreamSource(st).connect(an);const buf=new Float32Array(1024),B=burstCounter();let last=performance.now();
        b.setAttribute('aria-pressed','true');b.textContent='⟦mic⟧ סופר לבד';$('#dL').textContent='אומרים, והתוכנה סופרת';
        (function loop(){if(RUN.tok!==me){try{AC.close()}catch(_){}return}const now=performance.now(),dt=(now-last)/1000;last=now;an.getFloatTimeDomainData(buf);let q=0;for(const v of buf)q+=v*v;
          if(B(Math.sqrt(q/buf.length),dt)&&now>muted&&!marking)hit();requestAnimationFrame(loop)})()}
      catch(_){b.disabled=false;toast('המיקרופון לא נפתח כאן. אפשר ללחוץ על כל אמירה.',3000)}};
  },
  after(o,r){return ACTS.artic.after(o,r)}};

/* ---------- words that stay: teach a few words, and ask for them again after growing gaps, today and on later days ---------- */
const KEEP=[
 ['דְּלִי','🪣','כְּלִי שֶׁמְּמַלְּאִים בּוֹ מַיִם'],['סֻלָּם','🪜','מְטַפְּסִים עָלָיו כְּדֵי לְהַגִּיעַ גָּבוֹהַּ'],['מַטְאֲטֵא','🧹','מְנַקִּים בּוֹ אֶת הָרִצְפָּה'],['פָּנָס','🔦','מֵאִיר לָנוּ בַּחֹשֶׁךְ'],
 ['מַגְנֵט','🧲','מוֹשֵׁךְ אֵלָיו בַּרְזֶל'],['עֹגֶן','⚓','מַחֲזִיק אֶת הַסְּפִינָה בַּמָּקוֹם'],['פַּטִּישׁ','🔨','דּוֹפְקִים בּוֹ מַסְמְרִים'],['מַצְפֵּן','🧭','מַרְאֶה לָנוּ אֵיפֹה הַצָּפוֹן'],
 ['קֵן','🪺','הַבַּיִת שֶׁל הַצִּפּוֹר'],['קַקְטוּס','🌵','צֶמַח עִם קוֹצִים'],['קֶשֶׁת','🌈','פַּס צִבְעוֹנִי בַּשָּׁמַיִם אַחֲרֵי הַגֶּשֶׁם'],['קִפּוֹד','🦔','חַיָּה קְטַנָּה עִם קוֹצִים עַל הַגַּב'],
 ['עֲפִיפוֹן','🪁','עָף בָּרוּחַ וְקָשׁוּר לְחוּט'],['עָצִיץ','🪴','צֶמַח שֶׁגָּדֵל בְּתוֹךְ כְּלִי'],['מֹאזְנַיִם','⚖️','שׁוֹקְלִים בָּהֶם דְּבָרִים'],['טֶלֶסְקוֹפּ','🔭','רוֹאִים בּוֹ כּוֹכָבִים רְחוֹקִים'],
 ['מַטְפֶּה','🧯','מְכַבִּים בּוֹ אֵשׁ'],['גֶּשֶׁר','🌉','עוֹבְרִים עָלָיו מֵעַל הַנָּהָר'],['מִזְוָדָה','🧳','אוֹרְזִים בָּהּ בְּגָדִים לִנְסִיעָה'],['אֹהֶל','⛺','בַּיִת מִבַּד שֶׁיְּשֵׁנִים בּוֹ בַּטֶּבַע'],
 ['טְרַקְטוֹר','🚜','עוֹבֵד בַּשָּׂדֶה וּמוֹשֵׁךְ דְּבָרִים כְּבֵדִים'],['מַנְעוּל','🔒','סוֹגֵר אֶת הַדֶּלֶת, וּפוֹתְחִים אוֹתוֹ בְּמַפְתֵּחַ'],['סֶלַע','🪨','אֶבֶן גְּדוֹלָה וַחֲזָקָה'],['תַּרְמִיל','🎒','שָׂמִים בּוֹ דְּבָרִים וְנוֹשְׂאִים עַל הַגַּב']];
const KEEP_DAYS=[1,3,7,14,30];
const plusDays=n=>{const d=new Date();d.setDate(d.getDate()+n);return dkey(d)};
/* which word comes next: a word whose gap has passed, else a new one, else the one that is closest to its time */
function keepNext(Q,step){const due=Q.filter(q=>!q.done&&q.at!=null&&q.at<=step).sort((a,b)=>a.at-b.at)[0];if(due)return due;
  return Q.find(q=>!q.done&&q.at==null)||Q.filter(q=>!q.done).sort((a,b)=>a.at-b.at)[0]||null}
function keepRun(stage,o,api){
  const X=S.x||(S.x={}),K=X.keep||(X.keep={}),td=today();
  const due=KEEP.filter(w=>K[w[0]]&&K[w[0]].due<=td).slice(0,5),fresh=KEEP.filter(w=>!K[w[0]]).slice(0,due.length>=4?1:3);
  let list=[...due.map(w=>({w,old:true})),...fresh.map(w=>({w,old:false}))];if(!list.length)list=shuffle(KEEP).slice(0,4).map(w=>({w,old:true,extra:true}));
  /* new words come back at once, after 2 others and after 4 others; a word from another day is asked once */
  const Q=list.map(x=>({...x,at:x.old?0:null,gaps:x.old?[]:[0,2,4],good:0,bad:0,done:false,taught:x.old}));let step=0,asked=0;const total=Q.reduce((a,q)=>a+(q.old?1:3),0);
  next();
  function next(){const q=keepNext(Q,step);if(!q)return finish();api.round(Math.min(asked,total-1),total);if(!q.taught)return teach(q);ask(q)}
  function teach(q){const [w,e,d]=q.w;stage.innerHTML=`<div class="pcard"><p class="small muted" style="margin:0">מילה ${q.bad?'לחיזוק':'חדשה'}</p><div class="pic">${e}</div><div class="word">${w}</div><p class="q">${d}.</p><div class="row center"><button class="btn" id="kS" type="button">⟦volume_up⟧ שמיעה שוב</button><button class="btn pri lg" id="kG" type="button">אָמַרְנוּ אוֹתָהּ. הָלְאָה</button></div></div>`;
    const say=()=>speak(w+'. '+d+'. '+w+'.',slow());$('#kS').onclick=say;later(say,250);$('#kG').onclick=()=>{q.taught=true;q.at=step+(q.gaps.length?q.gaps.shift():0);step++;if(q.at<step)q.at=step;next()}}
  function ask(q){const [w,e,d]=q.w;let hint=false;stage.innerHTML=`<div class="pcard"><div class="pic">${e}</div><p class="q">מָה זֶה?</p><p class="cue" id="kC" hidden></p><div class="row center"><button class="btn" id="kH" type="button">⟦lightbulb⟧ רמז</button><button class="btn" id="kA" type="button">⟦visibility⟧ המילה</button></div></div><div id="kM"></div>`;
    later(()=>speak('מָה זֶה?'),200);const C=$('#kC');$('#kH').onclick=()=>{hint=true;C.hidden=false;C.textContent=d+'.';speak(d)};$('#kA').onclick=()=>{hint=true;C.hidden=false;C.textContent=w;speak(w,slow())};
    marker($('#kM'),p=>{if(hint&&p===1)p=.5;asked++;step++;api.score(p);p===1?q.good++:q.bad++;
      if(p===0){q.taught=false;q.gaps=[0].concat(q.gaps.slice(-1));q.at=null;if(q.bad>=3)q.done=true}
      else if(q.gaps.length)q.at=step+q.gaps.shift();else q.done=true;
      speak(w);later(next,900)},['נזכר לבד','עם רמז','עוד לא'])}
  function finish(){Q.forEach(q=>{if(q.extra)return;const k=q.w[0],c=K[k]||{b:-1};const ok=q.old?q.good>0&&!q.bad:q.good>0;c.b=ok?Math.min(KEEP_DAYS.length-1,c.b+1):0;c.due=plusDays(KEEP_DAYS[c.b]);K[k]=c});save();api.end()}
}
addModes('words',[['keep','מילים שנשארות','לומדים מילים חדשות, ונזכרים בהן שוב אחרי רגע, למחרת ובשבוע הבא.']],{keep:keepRun});
{const f0=ACTS.words.after;ACTS.words.after=function(o,r){if(o.mode!=='keep')return f0?f0.call(this,o,r):'';const K=(S.x||{}).keep||{},v=Object.values(K);const nx=v.map(x=>x.due).sort()[0];
  return `<p class="note">עד עכשיו למדנו ${v.length} מילים, ו־${v.filter(x=>x.b>=2).length} מהן כבר נזכרים גם אחרי שבוע ויותר.${nx?(nx<=plusDays(1)?' מחר חוזרים עליהן.':' החזרה הבאה בעוד כמה ימים.'):''}</p>`}}

/* ---------- "how does it sound to you?": the child records a word, hears the narrator and then themselves, and judges first ----------
   The recording lives in memory for a moment only. The adult judges after the child, and the program keeps how often they heard the same. */
/* records until the voice stops (or max ms); resolves with the address of the clip, '' when nothing was heard, null without a microphone */
async function recordClip(max,onLevel){
  let st;try{if(!window.MediaRecorder)throw 0;st=await navigator.mediaDevices.getUserMedia({audio:true})}catch(e){return null}
  MEDIA=st;const rec=new MediaRecorder(st),ch=[];rec.ondataavailable=e=>ch.push(e.data);let AC=null;
  return new Promise(res=>{let heard=false,quiet=0,last=performance.now(),over=false;const t0=last;
    const stop=()=>{if(over)return;over=true;try{rec.stop()}catch(e){res(null)}};
    rec.onstop=()=>{over=true;st.getTracks().forEach(t=>t.stop());if(AC)AC.close().catch(()=>{});res(heard||!AC?URL.createObjectURL(new Blob(ch,{type:rec.mimeType})):'')};
    try{AC=new (window.AudioContext||window.webkitAudioContext)();const an=AC.createAnalyser();an.fftSize=1024;AC.createMediaStreamSource(st).connect(an);const buf=new Float32Array(1024),B=burstCounter();let floor=.004;
      (function loop(){if(over)return;const now=performance.now(),dt=(now-last)/1000;last=now;an.getFloatTimeDomainData(buf);let q=0;for(const v of buf)q+=v*v;const e=Math.sqrt(q/buf.length);onLevel&&onLevel(Math.min(1,e*8));
        if(B(e,dt))heard=true;const loud=e>Math.max(.012,floor*3.2);if(!loud)floor=floor*.97+Math.min(e,.03)*.03;quiet=loud?0:quiet+dt;if(heard&&quiet>.7&&now-t0>900)return stop();setTimeout(loop,30)})()}catch(e){AC=null}
    rec.start();setTimeout(stop,max)});
}
const playClip=url=>new Promise(r=>{const a=new Audio(url);a.onended=r;a.onerror=r;a.play().catch(r)});
const EARS=[['😀','כְּמוֹ הַקַּרְיָן',1],['🤔','כִּמְעַט',.5],['🔁','עוֹד לֹא',0]];
ACTS.hear={t:'איך זה נשמע לך?',label:o=>`${SND[o.snd].name} · ${LEVELS[o.lvl-1].t}`,key:o=>o.snd+o.lvl,
  run(stage,o,api){
    const s=SND[o.snd],L=Math.max(1,Math.min(6,o.lvl)),N=Math.min(8,o.n||6),me=RUN.tok;let i=0,same=0,judged=0;const live=()=>RUN.tok===me;
    const src=L===1?[{w:s.long,say:cvSyl(s.cv,'ָ')}]:L===2?sylItems(s).map(x=>({w:x,say:x})):(L<=5?s[['i','m','f'][L-3]]:[...s.i,...s.m,...s.f]).map(([w,e])=>({t:w,e,say:plain(w)}));
    const items=[];while(items.length<N)items.push(...shuffle(src));items.length=N;o._n=()=>({same,judged});next();
    function next(){
      if(i>=N)return api.end();api.round(i,N);const it=items[i];let clip='',tries=0;
      stage.innerHTML=`<div class="pcard">${it.e?`<div class="pic">${it.e}</div>`:''}<div class="word">${it.t?tgtHTML(it.t):esc(it.w)}</div>
        <div class="row center"><button class="btn" id="hN" type="button">⟦volume_up⟧ הקריין</button><button class="btn sun lg" id="hR" type="button">⟦mic⟧ עכשיו אני</button><button class="btn" id="hM" type="button" hidden>⟦play_arrow⟧ אני</button></div>
        <div class="meter" style="max-width:260px;margin:0 auto"><i id="hL" style="width:0"></i></div></div><p class="center" id="hT" role="status">קוֹדֶם שׁוֹמְעִים אֶת הַקַּרְיָן, וְאָז אוֹמְרִים.</p><div id="hK"></div>`;
      const say=()=>speak(it.say,slow()),T=x=>{const e=$('#hT');if(e)e.textContent=x};
      $('#hN').onclick=say;later(say,300);
      $('#hM').onclick=()=>{hush();playClip(clip)};
      $('#hR').onclick=async()=>{const b=$('#hR');hush();b.disabled=true;b.textContent='⟦fiber_manual_record⟧ מקליט…';$('#hK').innerHTML='';T('מְדַבְּרִים עַכְשָׁיו!');
        const r=await recordClip(L>=6?5000:4000,v=>{const e=$('#hL');if(e)e.style.width=100*v+'%'});if(!live())return;$('#hL').style.width='0';b.disabled=false;b.textContent='⟦mic⟧ עוד פעם';
        if(r===''&&tries<2){tries++;T('לֹא שָׁמַעְתִּי. אוֹמְרִים שׁוּב, קְצָת יוֹתֵר חָזָק.');return}
        if(clip)URL.revokeObjectURL(clip);clip=r||'';
        if(clip){$('#hM').hidden=false;T('מַקְשִׁיבִים: קוֹדֶם הַקַּרְיָן, וְאַחַר כָּךְ אַתֶּם.');await say();await sleep(250);if(!live())return;await playClip(clip);if(!live())return}
        else toast(IN_CLAUDE?'ההקלטה עובדת בתוכנה למחשב או בדפדפן רגיל. בינתיים הילד שופט לפי מה ששמע.':'המיקרופון לא נפתח. בינתיים הילד שופט לפי מה ששמע.',3500);
        ask()};
      function ask(){T('');const K=$('#hK');K.innerHTML=`<p class="q center">אֵיךְ זֶה נִשְׁמַע לְךָ?</p><div class="marks">${EARS.map(([e,t],k)=>`<button class="btn lg" type="button" data-k="${k}">${e} ${t}</button>`).join('')}</div>`;
        $$('[data-k]',K).forEach(b=>b.onclick=()=>{const mine=EARS[b.dataset.k][2];K.innerHTML=`<p class="center">הילד אמר: <b>${EARS[b.dataset.k][0]} ${EARS[b.dataset.k][1]}</b>. ומה שמע המבוגר?</p><div id="hA"></div>`;
          marker($('#hA'),p=>{judged++;const eq=p===mine;if(eq)same++;api.score(p);i++;K.innerHTML=`<p class="fb ${eq?'ok':''} center">${eq?'שְׁמַעְתֶּם אוֹתוֹ דָּבָר! 👂':p>mine?'הַמְּבֻגָּר שָׁמַע אֲפִלּוּ טוֹב יוֹתֵר.':'כְּדַאי לִשְׁמֹעַ שׁוּב אֶת הַקַּרְיָן, וְלִשִׂים לֵב לַצְּלִיל הַמֻּדְגָּשׁ.'}</p>`;if(clip)URL.revokeObjectURL(clip);later(next,eq?1100:2200)})})}
    }},
  after(o,r){const c=o._n?o._n():{same:0,judged:0};delete o._n;const X=S.x||(S.x={}),H=X.hear||(X.hear=[]);if(c.judged){H.push({d:today(),s:o.snd,l:o.lvl,n:c.judged,same:c.same});if(H.length>200)H.splice(0,H.length-200)}
    return `<p class="note">ב־${c.same} מתוך ${c.judged} הילד שמע את עצמו כמו המבוגר. ${c.same>=c.judged*.8?'האוזן שלו כבר עוזרת לו לתקן לבד.':'כדאי לתרגל גם "שמיעה והבחנה" של הצליל הזה.'}</p>`+ACTS.artic.after(o,r)}};

/* the strong drill opens from the sound's own page */
{const v0=VIEWS.artic;VIEWS.artic=m=>{v0(m);const add=()=>{const L=$('.lvls',m);if(!L||$('#dBox',m))return;const cur=$('.lv.cur',L)||$('.lv',L),name=$('.vh .tgt',m);const s=SOUNDS.find(x=>name&&x.L===name.textContent);if(!s)return;
    const lv=Math.min(6,Number(cur&&cur.dataset.l)||1),b=document.createElement('div');b.id='dBox';b.className='card stack';b.style.marginBottom='14px';
    b.innerHTML=`<h3>💯 אימון חזק</h3><p class="muted" style="margin:0">הרבה אמירות באימון אחד, עם מונה, רכבת שגדלה והפסקה באמצע. בשלב שלכם: ${LEVELS[lv-1].t}.</p><div class="row">${[50,70,100].map(g=>`<button class="btn${g===70?' pri':''}" type="button" data-g="${g}">${g} אמירות</button>`).join('')}</div>`;
    L.before(b);const h=document.createElement('div');h.className='card stack';h.style.marginBottom='14px';
    h.innerHTML='<h3>איך זה נשמע לך?</h3><p class="muted" style="margin:0">הילד מקליט מילה, שומע את הקריין ואת עצמו, ומחליט ראשון אם יצא נכון. ההקלטה לא נשמרת.</p><div class="row"><button class="btn pri" type="button" id="hGo">מתחילים</button></div>';
    L.before(h);$('#hGo',h).onclick=()=>startSession('hear',{snd:s.id,lvl:lv,n:6});$$('[data-g]',b).forEach(x=>x.onclick=()=>startSession('drill',{snd:s.id,lvl:lv,goal:Number(x.dataset.g)}))};
  add();if(!m._drill){m._drill=true;m.addEventListener('click',()=>setTimeout(()=>{if(location.hash==='#artic'&&m._add)m._add()},0))}m._add=add}}
if(location.hash&&location.hash!=='#home')route();
