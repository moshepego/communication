/* ---------- exercises ---------- */
const slow=()=>({rate:Math.max(.6,S.set.rate-.1)});
/* say a list one after another, lighting each button */
async function sayAll(texts,btns,me){
  hush();for(let i=0;i<texts.length;i++){if(RUN.tok!==me)return;btns&&btns.forEach((b,j)=>b.classList.toggle('hl',j===i));await speak(texts[i],{queue:true});await sleep(300)}
  btns&&btns.forEach(b=>b.classList.remove('hl'));
}
async function mirrorOn(host){
  try{if(!navigator.mediaDevices)throw 0;MEDIA=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user'},audio:false});
    host.innerHTML='<video class="mirror" autoplay playsinline muted></video>';$('video',host).srcObject=MEDIA}
  catch(e){toast(IN_CLAUDE?'המראה עובדת כשפותחים את התוכנה בדפדפן רגיל. כאן אפשר להיעזר במראה אמיתית.':'אין גישה למצלמה. אפשר לאשר אותה בהגדרות הדפדפן, או להיעזר במראה אמיתית.',4200)}
}
async function recordOnce(btn){
  let st;try{if(!window.MediaRecorder)throw 0;st=await navigator.mediaDevices.getUserMedia({audio:true})}
  catch(e){toast(IN_CLAUDE?'ההקלטה עובדת כשפותחים את התוכנה בדפדפן רגיל.':'אין גישה למיקרופון. אפשר לאשר אותה בהגדרות הדפדפן.',4200);return}
  const rec=new MediaRecorder(st),ch=[];rec.ondataavailable=e=>ch.push(e.data);
  btn.disabled=true;btn.textContent='⟦fiber_manual_record⟧ מקליט…';
  rec.onstop=()=>{st.getTracks().forEach(t=>t.stop());const a=new Audio(URL.createObjectURL(new Blob(ch)));btn.textContent='⟦play_arrow⟧ שומעים את עצמנו…';
    a.onended=()=>{btn.disabled=false;btn.textContent='⟦mic⟧ הקלטה ושמיעה'};a.play().catch(()=>{btn.disabled=false;btn.textContent='⟦mic⟧ הקלטה ושמיעה'})};
  rec.start();setTimeout(()=>{try{rec.stop()}catch(e){}},3000);
}

const ACTS={
 artic:{t:'היגוי',label:o=>`${SND[o.snd].name} · ${LEVELS[o.lvl-1].t}`,key:o=>o.snd+o.lvl,
  run(stage,o,api){
   const s=SND[o.snd],L=o.lvl,N=o.n;
   let pool;
   if(o.only&&o.only.length)pool=o.only.map(([w,e])=>L===6?{w,e,fr:pick(FRAMES)}:{w,e});
   else if(L===1)pool=[...Array(N)].map(()=>({big:s.L,sub:s.long}));
   else if(L===2)pool=sylItems(s).map(x=>({big:x,say:x}));
   else if(L<=5){const k=['i','m','f'][L-3];pool=s[k].map(([w,e])=>({w,e}))}
   else if(L===6)pool=[...s.i,...s.m,...s.f].map(([w,e])=>({w,e,fr:pick(FRAMES)}));
   else pool=FREE.map(x=>({free:x}));
   const items=[];while(items.length<N)items.push(...shuffle(pool));items.length=N;
   let i=0;next();
   function next(){
    if(i>=N)return api.end();api.round(i,N);const it=items[i];
    const sent=it.fr?it.fr.replace('{w}',`<span class="tgtw">${tgtHTML(it.w)}</span>`):'';
    const sayTxt=it.free?'':it.fr?it.fr.replace('{w}',plain(it.w)):it.w?plain(it.w):it.say||cvSyl(s.cv,'ָ');
    stage.innerHTML=`<div class="pcard">
       ${it.e?`<div class="pic" aria-hidden="true">${it.e}</div>`:''}
       ${it.big?`<div class="word" style="font-size:clamp(56px,12vw,96px);color:var(--coral)">${esc(it.big)}</div>`:''}
       ${it.sub?`<div class="word" style="font-size:2rem;letter-spacing:.1em">${esc(it.sub)}</div><p class="muted">${esc(s.hint)}</p>`:''}
       ${it.w&&!it.fr?`<div class="word">${tgtHTML(it.w)}</div>`:''}
       ${it.fr?`<div class="word" style="font-size:clamp(26px,5vw,38px);text-align:center">${sent}</div>`:''}
       ${it.free?`<p class="q">${esc(it.free)}</p><p class="muted small">המבוגר מקשיב לכל הצלילים ${esc(s.name)} בזמן שהילד מדבר, ומסמן בסוף איך היה.</p>`:''}
      </div>
      <div class="row center noprint">${sayTxt?'<button class="btn" id="aSay" type="button">⟦volume_up⟧ דוגמה</button>':''}<button class="btn" id="aCue" type="button">⟦record_voice_over⟧ איך אומרים</button>
        <button class="btn" id="aMir" type="button">⟦face⟧ מראה</button><button class="btn" id="aRec" type="button">⟦mic⟧ הקלטה ושמיעה</button></div>
      <div id="aCueBox" hidden class="mouth"><div class="L">${esc(s.L)}</div><p>${esc(s.cue)}</p></div><div id="aMirBox"></div>
      <p class="center muted small">הילד אומר ${it.free?'':'פעמיים או שלוש'}, והמבוגר מסמן:</p><div id="aMk"></div>`;
    if(sayTxt)$('#aSay').onclick=()=>speak(sayTxt,slow());
    $('#aCue').onclick=()=>{const b=$('#aCueBox');b.hidden=!b.hidden};
    $('#aMir').onclick=e=>{e.currentTarget.disabled=true;mirrorOn($('#aMirBox'))};
    $('#aRec').onclick=e=>recordOnce(e.currentTarget);
    marker($('#aMk'),p=>{if(p<1&&it.w)hard(plain(it.w),[it.w,it.e]);api.score(p);i++;later(next,p===1?500:900)});
   }
  },
  after(o,r){
   const a=S.artic[o.snd]||(S.artic[o.snd]={lvl:o.lvl,h:[]});a.h.push({d:today(),l:o.lvl,p:r.pct});
   const last=a.h.filter(x=>x.l===o.lvl).slice(-2);
   let msg='';
   if(o.lvl>=a.lvl&&last.length===2&&last.every(x=>x.p>=80)&&o.lvl<7){a.lvl=o.lvl+1;msg=`<p class="note warn">שני סבבים ברצף עם 80% ומעלה. השלב הבא: <b>${LEVELS[a.lvl-1].t}</b>.</p>`}
   else if(r.pct>=80)msg='<p class="muted">עוד סבב אחד מעל 80%, ועוברים לשלב הבא.</p>';
   else if(r.pct<50&&o.lvl>1)msg='<p class="muted">קשה כרגע? אפשר לחזור לשלב הקודם לכמה סבבים, ולחזור לכאן אחר כך.</p>';
   save();return msg;
  }},

 listen:{t:'שמיעה והבחנה',label:o=>({pick:'איזו תמונה?',same:'אותו דבר או שונה?',say:'אני אומר, המבוגר בוחר'})[o.mode],key:o=>o.mode,
  run(stage,o,api){
   const pairs=o.pair!=null&&o.pair!=='all'?[PAIRS[o.pair]]:PAIRS,N=o.n;let i=0;next();
   function next(){
    if(i>=N)return api.end();api.round(i,N);const P=pick(pairs),ab=shuffle([P.a,P.b]),tg=ab[0];
    if(o.mode==='pick'){
      choice(stage,{q:'מקשיבים טוב: איזו תמונה?',say:()=>speak(tg[0],slow()),opts:shuffle([P.a,P.b]).map(x=>({e:x[1],label:x[0],ok:x===tg}))},f=>{api.score(f?1:0);i++;next()});
    } else if(o.mode==='same'){
      const same=Math.random()<.4,w2=same?tg:ab[1];
      const say=async()=>{hush();await speak(tg[0],{queue:true,rate:slow().rate});await sleep(600);await speak(w2[0],{queue:true,rate:slow().rate})};
      choice(stage,{q:'שתי מילים: הן אותו דבר, או שונות?',say,cls:'txt',opts:[{text:'🟰 אותו דבר',label:'אותו דבר',hard:tg[0]+' – '+w2[0],ok:same},{text:'≠ שונות',label:'שונות',hard:tg[0]+' – '+w2[0],ok:!same}],
        after:()=>{$('#cFb',stage).textContent+=` (${tg[0]} – ${w2[0]})`}},f=>{api.score(f?1:0);i++;later(next,400)});
    } else {
      stage.innerHTML=`<p class="q">הילד בוחר בשקט את אחת התמונות, ואומר את המילה בקול.</p><p class="center muted">המבוגר מקיש על התמונה שהוא שמע.</p>
        <div class="opts">${[P.a,P.b].map((x,j)=>`<button type="button" class="opt" data-j="${j}"><span class="e">${x[1]}</span><small>${x[0]}</small></button>`).join('')}</div><div id="lsAsk"></div>`;
      $$('.opt',stage).forEach(b=>b.onclick=()=>{$$('.opt',stage).forEach(x=>x.disabled=true);b.classList.add('hl');const w=[P.a,P.b][Number(b.dataset.j)];
        $('#lsAsk').innerHTML=`<p class="q">שמעתי <span class="tgt">${w[0]}</span>. זה מה שרצית להגיד?</p><div class="marks"><button class="btn good lg" type="button" data-p="1">כן!</button><button class="btn lg" type="button" data-p="0">לא, אמרתי מילה אחרת</button></div>
          <p class="muted center small">אם לא: אומרים יחד את שתי המילים, ושמים לב לצליל שמשנה את המשמעות (${P.c}).</p>`;
        $$('#lsAsk button').forEach(x=>x.onclick=()=>{api.score(Number(x.dataset.p));i++;later(next,Number(x.dataset.p)?400:1600)})});
    }
   }
  }},

 words:{t:'אוצר מילים',label:o=>({point:'הראו לי',name:'מה זה?',cat:'קבוצות'})[o.mode],key:o=>o.mode,
  run(stage,o,api){
   const N=o.n;let i=0,lastC=null;const V=o.mode==='cat'?[]:freshList('voc',VOCAB);next();
   function next(){
    if(i>=N)return api.end();api.round(i,N);
    if(o.mode==='point'){
      const tg=V[i%V.length],opts=[tg,...shuffle(VOCAB.filter(x=>x!==tg)).slice(0,3)];
      choice(stage,{q:'הַרְאוּ לִי: '+tg[0],say:()=>speak('הַרְאוּ לִי: '+tg[0]),showLabels:false,opts:shuffle(opts).map(x=>({e:x[1],label:x[0],ok:x===tg})),after:()=>speak(tg[0])},f=>{used('voc',tg,f);api.score(f?1:0);i++;next()});
    } else if(o.mode==='name'){
      const v=V[i%V.length];let help=0;
      stage.innerHTML=`<div class="pcard"><div class="pic">${v[1]}</div><p class="q">מָה זֶה?</p><div class="word" id="nW" hidden>${v[0]}</div></div>
        <div class="row center"><button class="btn" id="c1" type="button">רמז: מה זה עושה</button><button class="btn" id="c2" type="button">רמז: הצליל הראשון</button><button class="btn" id="c3" type="button">המילה</button></div>
        <p class="cue" id="cueT" hidden></p>
        <p class="center muted small">המבוגר מסמן. אמר לבד: נקודה מלאה. אמר אחרי רמז: חצי נקודה.</p>
        <div class="marks"><button class="btn good lg" id="nY" type="button">⟦check⟧ אמר נכון</button><button class="btn lg" id="nN" type="button">עוד לא</button></div>`;
      const cue=(t,s)=>{const c=$('#cueT');c.hidden=false;c.textContent=t;speak(s||t)};
      $('#c1').onclick=()=>{help=Math.max(help,1);cue(v[2])};
      $('#c2').onclick=()=>{help=Math.max(help,2);const f=firstPart(v[0]);cue('זה מתחיל ב… '+f+'…',f)};
      $('#c3').onclick=()=>{help=3;$('#nW').hidden=false;speak(v[0]);cue('אמרו אחריי: '+v[0],v[0])};
      $('#nY').onclick=()=>{used('voc',v,!help);api.score(help?.5:1);$('#nW').hidden=false;speak(v[0]);i++;later(next,900)};
      $('#nN').onclick=()=>{used('voc',v,false);api.score(0);$('#nW').hidden=false;speak(v[0]);i++;later(next,1500)};
    } else {
      const C=pick(CATS.filter(x=>x!==lastC));lastC=C;const others=shuffle(CATS.filter(x=>x!==C)),odd=Math.random()<.5;
      const opts=odd?shuffle([...shuffle(C.i).slice(0,3).map(x=>({e:x[0],label:x[1],ok:false})),(x=>({e:x[0],label:x[1],ok:true}))(pick(others[0].i))])
                    :shuffle([(x=>({e:x[0],label:x[1],ok:true}))(pick(C.i)),...others.slice(0,3).map(g=>(x=>({e:x[0],label:x[1],ok:false}))(pick(g.i)))]);
      const q=odd?'אֵיזוֹ תְּמוּנָה לֹא שַׁיֶּכֶת לַקְּבוּצָה?':C.q;
      choice(stage,{q,say:()=>speak(q),opts,showLabels:false,after:x=>{const w=odd?`כָּל הָאֲחֵרִים הֵם ${C.n}.`:`${x.label} שַׁיָּךְ לַ${C.n}.`;
        $('#cFb',stage).textContent=w;speak(w)}},f=>{api.score(f?1:0);i++;later(next,700)});
    }
   }
  }},

 understand:{t:'הבנה',label:o=>({concepts:'מושגים',dir:'הוראות',story:'סיפור ושאלות'})[o.mode]+(o.mode==='dir'?` · ${['','צעד אחד','שני צעדים','שלושה צעדים','לפני ואחרי'][o.lv||1]}`:''),key:o=>o.mode,
  run(stage,o,api){
   if(o.mode==='story')return storyQ(stage,o,api);
   const N=o.n;let i=0;next();
   function next(){if(i>=N)return api.end();api.round(i,N);(o.mode==='dir'?dir:concept)(f=>{api.score(f?1:0);i++;later(next,300)})}
   function concept(cb){
    const k=pick(['size','color','row','shelf','many']);
    if(k==='size'){const t=pick(THINGS),big=Math.random()<.5,f=t[3]==='f';const word=big?(f?'הַגְּדוֹלָה':'הַגָּדוֹל'):(f?'הַקְּטַנָּה':'הַקָּטָן');const q=`גְּעוּ ${t[1]} ${word}`;
      stage.innerHTML=`<p class="q">${q}</p><div class="row center"><button class="btn" id="cs" type="button">⟦volume_up⟧ שמיעה שוב</button></div>
       <div class="opts" style="max-width:420px"><button class="opt" data-b="1" type="button"><span style="font-size:96px">${t[0]}</span></button><button class="opt" data-b="0" type="button"><span style="font-size:40px">${t[0]}</span></button></div><p class="fb" id="cFb"></p>`;
      tapLogic(q,b=>(b.dataset.b==='1')===big,cb);return}
    if(k==='color'){const cs=shuffle(COLORS),tg=cs[0],q=`גְּעוּ בָּעִגּוּל ${tg[2]}`.replace('בָּעִגּוּל הַ','בָּעִגּוּל הַ');
      stage.innerHTML=`<p class="q">${q}</p><div class="row center"><button class="btn" id="cs" type="button">⟦volume_up⟧ שמיעה שוב</button></div>
       <div class="opts" style="max-width:520px">${shuffle(cs).map(c=>`<button class="opt" type="button" data-c="${c[1]}" aria-label="${c[1]}"><span class="dot" style="background:${c[0]}"></span></button>`).join('')}</div><p class="fb" id="cFb"></p>`;
      tapLogic(q,b=>b.dataset.c===tg[1],cb);return}
    if(k==='row'){const ts=shuffle(THINGS).slice(0,3),w=pick([['רִאשׁוֹן',0],['אַחֲרוֹן',2],['בָּאֶמְצַע',1]]);
      const q=w[1]===1?'מָה יֵשׁ בָּאֶמְצַע?':`מָה ${w[0]} בַּשּׁוּרָה?`;
      stage.innerHTML=`<p class="q">${q}</p><p class="center muted small">קוראים את השורה מימין לשמאל, כמו בספר.</p><div class="row center"><button class="btn" id="cs" type="button">⟦volume_up⟧ שמיעה שוב</button></div>
       <div class="opts" style="grid-template-columns:repeat(3,minmax(0,1fr));max-width:480px">${ts.map((t,j)=>`<button class="opt" type="button" data-j="${j}"><span class="e">${t[0]}</span></button>`).join('')}</div><p class="fb" id="cFb"></p>`;
      tapLogic(q,b=>Number(b.dataset.j)===w[1],cb);return}
    if(k==='shelf'){const ts=shuffle(THINGS).slice(0,2),up=Math.random()<.5,q=up?'מָה יֵשׁ לְמַעְלָה?':'מָה יֵשׁ לְמַטָּה?';
      stage.innerHTML=`<p class="q">${q}</p><div class="row center"><button class="btn" id="cs" type="button">⟦volume_up⟧ שמיעה שוב</button></div>
       <div class="shelf"><div class="sh"><button class="opt" type="button" data-u="1" style="min-height:100px"><span class="e">${ts[0][0]}</span></button></div><div class="sh"><button class="opt" type="button" data-u="0" style="min-height:100px"><span class="e">${ts[1][0]}</span></button></div></div><p class="fb" id="cFb"></p>`;
      tapLogic(q,b=>(b.dataset.u==='1')===up,cb);return}
    const t=pick(THINGS),many=Math.random()<.5,a=1+rnd(2),b=5+rnd(3),q=many?'אֵיפֹה יֵשׁ הַרְבֵּה?':'אֵיפֹה יֵשׁ מְעַט?',sides=shuffle([a,b]);
    stage.innerHTML=`<p class="q">${q}</p><div class="row center"><button class="btn" id="cs" type="button">⟦volume_up⟧ שמיעה שוב</button></div>
     <div class="opts" style="max-width:520px">${sides.map(n=>`<button class="opt box" type="button" data-n="${n}">${t[0].repeat(n)}</button>`).join('')}</div><p class="fb" id="cFb"></p>`;
    tapLogic(q,x=>(Number(x.dataset.n)>4)===many,cb);
   }
   function tapLogic(q,isOk,cb){let first=true;const say=()=>speak(q,slow());$('#cs',stage).onclick=say;later(say,250);
    $$('.opt',stage).forEach(b=>b.onclick=()=>{const fb=$('#cFb',stage);if(isOk(b)){b.classList.add('right');$$('.opt',stage).forEach(x=>x.disabled=true);fb.className='fb ok';fb.textContent=pick(PRAISE);later(()=>cb(first),1100)}
      else{first=false;b.classList.add('wrong','shake');later(()=>b.classList.remove('wrong','shake'),600);fb.className='fb no';fb.textContent=pick(RETRY)}})}
   function dir(cb){
    const lv=o.lv||1,items=shuffle(THINGS).slice(0,6),n=lv===4?2:lv,tg=items.slice(0,n);let text;
    if(lv===4){const [a,b]=tg;text=pick([`גְּעוּ ${b[1]}, אֲבָל קֹדֶם ${a[1]}.`,`לִפְנֵי שֶׁנּוֹגְעִים ${b[1]}, גְּעוּ ${a[1]}.`,`גְּעוּ ${b[1]} אַחֲרֵי שֶׁתִּגְּעוּ ${a[1]}.`])}
    else text='גְּעוּ '+tg.map(x=>x[1]).join(n===2?', וְאַחַר כָּךְ ':', אַחַר כָּךְ ').replace(/, אַחַר כָּךְ ([^,]+)$/,', וּבַסּוֹף $1')+'.';
    let step=0,first=true;
    stage.innerHTML=`<p class="q">מקשיבים להוראה, ונוגעים בתמונות לפי הסדר.</p><div class="row center"><button class="btn pri" id="dS" type="button">⟦volume_up⟧ שמיעת ההוראה</button></div>
     <div class="opts" style="grid-template-columns:repeat(3,minmax(0,1fr));max-width:480px">${items.map((x,j)=>`<button type="button" class="opt" data-j="${j}"><span class="e">${x[0]}</span></button>`).join('')}</div>
     <p class="fb" id="dF"></p><details class="adult"><summary>למבוגר: ההוראה</summary><span class="hw">${text}</span></details>`;
    const say=()=>speak(text,slow());$('#dS').onclick=say;later(say,250);
    $$('.opt',stage).forEach(b=>b.onclick=()=>{const it=items[Number(b.dataset.j)],fb=$('#dF');
      if(it===tg[step]){b.classList.add('right');b.disabled=true;b.insertAdjacentHTML('beforeend',`<span class="ord">${step+1}</span>`);step++;
        if(step===n){$$('.opt',stage).forEach(x=>x.disabled=true);fb.className='fb ok';fb.textContent=pick(PRAISE);later(()=>cb(first),1300)}}
      else{first=false;b.classList.add('wrong','shake');later(()=>b.classList.remove('wrong','shake'),600);fb.className='fb no';fb.textContent='מקשיבים שוב להוראה.';later(say,700)}});
   }
  }},

 grammar:{t:'דקדוק',label:o=>({plural:'יחיד ורבים',gender:'זכר ונקבה'})[o.mode],key:o=>o.mode,
  run(stage,o,api){
   const N=o.n,PL=freshList('plural',PLURAL);let i=0,p=null;next();
   function next(){
    if(i>=N)return api.end();api.round(i,N);let html,prompt,ans;p=null;
    if(o.mode==='plural'){p=PL[i%PL.length];
      prompt=`כָּאן יֵשׁ ${p[0]} ${p[3]==='f'?'אַחַת':'אֶחָד'}. וְכָאן יֵשׁ הַרְבֵּה…`;ans=p[1];
      html=`<div class="opts" style="max-width:560px"><div class="box" style="cursor:default;font-size:64px">${p[2]}</div><div class="box" style="cursor:default;font-size:30px">${p[2].repeat(5)}</div></div>
        ${p[4]?'<p class="center muted small">שימו לב: מילה שהרבים שלה לא לפי הכלל הרגיל.</p>':''}`}
    else{const ms=THINGS.filter(x=>x[3]==='m'),fs=THINGS.filter(x=>x[3]==='f'),a=pick(ADJ),m=pick(ms),f=pick(fs),fFirst=Math.random()<.5;
      const A=fFirst?[f,a[1]]:[m,a[0]],B=fFirst?[m,a[0]]:[f,a[1]];
      prompt=`${A[0][2]} ${A[1]}, וְ${B[0][2]}…`;ans=`${B[0][2]} ${B[1]}`;
      html=`<div class="opts" style="max-width:560px"><div class="box" style="cursor:default;font-size:64px">${A[0][0]}</div><div class="box" style="cursor:default;font-size:64px">${B[0][0]}</div></div>`}
    stage.innerHTML=`<p class="q">${prompt}</p>${html}
      <div class="row center"><button class="btn" id="gS" type="button">⟦volume_up⟧ שמיעה</button><button class="btn" id="gA" type="button">הצגת התשובה</button></div>
      <p class="word center" id="gAns" hidden style="font-size:2rem">${ans}</p>
      <p class="center muted small">הילד משלים את המשפט בקול, והמבוגר מסמן:</p><div id="gM"></div>`;
    const say=()=>speak(prompt,slow());$('#gS').onclick=say;later(say,250);
    $('#gA').onclick=()=>{$('#gAns').hidden=false;speak(ans)};
    marker($('#gM'),r=>{if(p)used('plural',p,r===1);api.score(r);$('#gAns').hidden=false;if(r<1)speak(ans);i++;later(next,r===1?600:1600)});
   }
  }},

 story:{t:'סיפור',label:o=>({seq:'סדר וסיפור',retell:'שמיעה וסיפור מחדש'})[o.mode],key:o=>o.mode,
  run(stage,o,api){
   if(o.mode==='retell')return retellRun(stage,api,nextStory('retell'));
   const N=Math.min(o.n,4),Q=freshList('seq',SEQS);let i=0;next();
   function next(){
    if(i>=N)return api.end();api.round(i,N);const T=Q[i%Q.length];const K=T.s.length;
    const cards=shuffle(T.s.map((s,j)=>({s,j})));const slots=new Array(K).fill(null);let first=true,done=false;
    stage.innerHTML=`<p class="q">${T.t}: מה קרה קודם, ומה אחר כך?</p><p class="center muted small">נוגעים בתמונות לפי הסדר. כל תמונה משמיעה את המשפט שלה.</p>
      <div class="slots" id="qS"></div><div class="opts" id="qC" style="grid-template-columns:repeat(${Math.min(4,K)},minmax(0,1fr))"></div>
      <div class="row center"><button class="btn good" id="qK" type="button" disabled>בדיקה</button></div><p class="fb" id="qF"></p><div id="qE"></div>`;
    draw();
    function draw(){
     $('#qS').innerHTML=slots.map((c,j)=>`<button type="button" class="slot${c?' full':''}" data-j="${j}"><span class="sn">${j+1}</span>${c?c.s[0]:''}</button>`).join('');
     $('#qC').innerHTML=cards.map((c,j)=>`<button type="button" class="opt" data-j="${j}" ${slots.includes(c)||done?'disabled style="opacity:.3"':''}><span class="e">${c.s[0]}</span></button>`).join('');
     $('#qK').disabled=done||slots.includes(null);
     $$('#qC .opt').forEach(b=>b.onclick=()=>{const c=cards[Number(b.dataset.j)],j=slots.indexOf(null);if(j<0)return;slots[j]=c;speak(c.s[1]);$('#qF').textContent='';draw()});
     $$('#qS .slot').forEach(b=>b.onclick=()=>{if(done)return;const j=Number(b.dataset.j);if(slots[j]){slots[j]=null;draw()}});
    }
    $('#qK').onclick=async()=>{const wrong=slots.map((c,j)=>c.j!==j);
     if(wrong.some(Boolean)){first=false;$('#qF').className='fb no';$('#qF').textContent='עוד לא. התמונות באדום לא במקומן: מקישים עליהן כדי להוציא.';speak('עוֹד לֹא. נוֹגְעִים בַּתְּמוּנוֹת הָאֲדֻמּוֹת, וּמְנַסִּים שׁוּב.');draw();$$('#qS .slot').forEach((b,j)=>{if(wrong[j])b.classList.add('w')});return}
     done=true;draw();$$('#qS .slot').forEach(b=>b.classList.add('r'));$('#qF').className='fb ok';$('#qF').textContent=pick(PRAISE);
     $('#qE').innerHTML=`<ol class="hw" style="font-size:1.2rem;display:grid;gap:4px">${T.s.map(s=>`<li>${s[0]} ${s[1]}</li>`).join('')}</ol>
       ${soloKid()?'':'<p class="note">עכשיו הילד מספר לבד, לפי התמונות: קֹדֶם… אַחַר כָּךְ… בַּסּוֹף…</p>'}<div class="row center"><button class="btn pri lg" id="qN" type="button">${soloKid()?'<span class="hw">הָלְאָה</span> ⟦arrow_back⟧':'הילד סיפר. הלאה'}</button></div>`;
     $('#qN').onclick=()=>{used('seq',T,first);api.score(first?1:.5);i++;next()};
     const me=RUN.tok;for(const s of T.s){if(RUN.tok!==me)return;await speak(s[1],{queue:true});await sleep(250)}};
   }
  }},

 fluency:{t:'שטף ודיבור רגוע',label:o=>({breath:'נשימה רגועה',onset:'התחלה רכה',turtle:'דיבור צב',talk:'שיחה רגועה'})[o.mode],key:o=>o.mode,
  run(stage,o,api){
   if(o.mode==='breath'){
    const C=5;let c=0;api.round(0,C);
    stage.innerHTML=`<p class="q">נושמים לאט, ביחד עם העיגול.</p><div class="breath wait" id="br">מוכנים?</div><p class="center muted" id="brT"></p>
      <div class="row center"><button class="btn pri lg" id="brGo" type="button">להתחיל</button></div>`;
    $('#brGo').onclick=async e=>{e.currentTarget.hidden=true;const b=$('#br'),me=RUN.tok;b.classList.remove('wait');
      const phase=async(txt,scale,ms)=>{if(RUN.tok!==me)return false;b.textContent=txt;b.style.transition=`transform ${ms}ms ease-in-out`;b.style.transform=`scale(${scale})`;await sleep(ms);return RUN.tok===me};
      for(c=0;c<C;c++){api.round(c,C);$('#brT').textContent=`נשימה ${c+1} מתוך ${C}`;
        if(!await phase('שואפים באף…',1,3500))return;if(!await phase('מחזיקים רגע',1,1200))return;if(!await phase('נושפים לאט בפה…',.55,4500))return}
      api.score(1);api.end()};return}
   const N=o.n,FL=o.mode==='onset'?freshList('onset',ONSET):o.mode==='turtle'?freshList('fsent',FSENT).slice(0,N).sort((a,b)=>a.length-b.length):freshList('talk',QUESTIONS);let i=0;next();
   function next(){
    if(i>=N)return api.end();api.round(i,N);
    if(o.mode==='onset'){const w=FL[i%FL.length];used('onset',w);
      stage.innerHTML=`<div class="pcard"><div class="word">${w}</div></div><p class="note" style="max-width:520px;margin-inline:auto">נושפים קצת אוויר, ומתחילים את המילה רך ולאט, כאילו היא מתחילה ב"הַ…" שקטה. הקול נכנס בעדינות.</p>
        <div class="row center"><button class="btn" id="fS" type="button">⟦volume_up⟧ דוגמה</button></div><p class="center muted small">המבוגר מסמן: התחלה רכה ורגועה?</p><div id="fM"></div>`;
      $('#fS').onclick=()=>speak(w,{rate:.6});marker($('#fM'),p=>{api.score(p);i++;later(next,500)},['רך ורגוע','בערך','קשה עדיין'])}
    else if(o.mode==='turtle'){const s=FL[i%FL.length];used('fsent',s);
      const sy=s.split(' ').map(w=>syllables(w));
      stage.innerHTML=`<div class="pcard"><div class="pic" style="font-size:64px">🐢</div><div class="word syl" id="tS" style="font-size:clamp(26px,5vw,40px);text-align:center">${sy.map(w=>w.map(x=>`<span>${x}</span>`).join('')).join(' ')}</div></div>
        <div class="row center"><button class="btn pri" id="tGo" type="button">⟦play_arrow⟧ מדברים יחד עם הצב</button><label class="row small">קצב <select id="tR" style="width:auto"><option value="900">צב 🐢</option><option value="650">רגיל</option></select></label></div>
        <p class="center muted small">כל הברה נדלקת, וקוראים או אומרים אותה בדיוק בקצב, ארוך ורך, בלי לעצור בין המילים.</p><div id="fM"></div>`;
      $('#tGo').onclick=async()=>{const me=RUN.tok,sp=$$('#tS span'),ms=Number($('#tR').value);for(const x of sp){if(RUN.tok!==me)return;sp.forEach(y=>y.classList.remove('on'));x.classList.add('on');await sleep(ms)}sp.forEach(y=>y.classList.remove('on'))};
      marker($('#fM'),p=>{api.score(p);i++;later(next,500)},['חלק ורגוע','בערך','קשה עדיין'])}
    else{const q=FL[i%FL.length];used('talk',q);
      stage.innerHTML=`<div class="pcard"><div class="pic" style="font-size:64px">💬</div><p class="q">${q}</p></div><p class="note" style="max-width:520px;margin-inline:auto">המבוגר שואל, מחכה בסבלנות ומקשיב. הילד עונה בדיבור צב: לאט, רך, עם נשימה בין משפטים.</p>
        <div class="row center"><button class="btn" id="fS" type="button">⟦volume_up⟧ השאלה</button></div><div id="fM"></div>`;
      $('#fS').onclick=()=>speak(q,slow());later(()=>speak(q,slow()),250);marker($('#fM'),p=>{api.score(p);i++;later(next,500)},['רגוע וחלק','בערך','קשה עדיין'])}
   }
  }},

 social:{t:'תקשורת חברתית',label:o=>({feel:'רגשות',say:'מה אומרים?'})[o.mode],key:o=>o.mode,
  run(stage,o,api){
   const N=o.n,k=o.mode==='feel'?'sits':'says',L=freshList(k,o.mode==='feel'?SITS:SAYS);let i=0;next();
   function next(){
    if(i>=N)return api.end();api.round(i,N);const s=L[i%L.length];
    if(o.mode==='feel'){
      choice(stage,{q:s[0],say:()=>speak(s[0],slow()),opts:FEEL.map(f=>({e:f[0],label:f[1],ok:s[1].includes(f[0])})),
        after:()=>{const n=document.createElement('p');n.className='note';n.textContent='דברו יחד: למה הוא מרגיש כך? ומה אפשר לעשות או להגיד?';$('#cFb',stage).after(n)}},f=>{used(k,s,f);api.score(f?1:0);i++;later(next,1200)});}
    else{const opts=shuffle(s[1].map((t,j)=>({text:t,label:t,ok:j===0})));
      choice(stage,{q:s[0],cls:'txt',opts,say:()=>{const me=RUN.tok;(async()=>{await sayAll([s[0]],null,me);await sleep(300);await sayAll(opts.map(x=>x.text),$$('.opt',stage),me)})()}},
        f=>{used(k,s,f);api.score(f?1:0);i++;later(next,400)});}
   }
  }}
};
/* story questions: one story, then its questions */
const nextStory=k=>{const T=freshList(k,STORIES)[0];used(k,T);return T};
function storyQ(stage,o,api,T){
  T=T||nextStory('story');let qi=0;
  stage.innerHTML=`<div class="card stack"><h3 class="hw">${T.t}</h3><p class="muted">מקשיבים טוב לסיפור, ואחר כך עונים על שאלות. הסיפור לא כתוב: מקשיבים.</p>
    <div class="row"><button class="btn pri lg" id="sH" type="button">⟦volume_up⟧ שמיעת הסיפור</button><button class="btn lg" id="sGo" type="button">לשאלות</button></div>
    <details class="adult"><summary>למבוגר: הסיפור</summary><p class="hw" style="font-size:1.2rem">${T.x}</p></details></div><div id="sQ"></div>`;
  $('#sH').onclick=()=>speak(T.x,slow());later(()=>speak(T.x,slow()),300);
  $('#sGo').onclick=e=>{e.currentTarget.hidden=true;ask()};
  function ask(){
    if(qi>=T.q.length)return api.end();api.round(qi,T.q.length);
    const [q,os]=T.q[qi];
    choice($('#sQ'),{q,say:()=>speak(q),opts:shuffle(os.map((x,j)=>({e:x[0],label:x[1],ok:j===0})))},f=>{api.score(f?1:0);qi++;ask()});
  }
}

/* ---------- retelling, with an optional recording the AI checks ---------- */
const RETELL_PARTS=[['מִי','מי היה בסיפור','who'],['אֵיפֹה / מָתַי','איפה או מתי זה קרה','where'],['מָה קָרָה','מה קרה (הבעיה או האירוע)','what'],['סוֹף','איך זה נגמר','end'],['סֵדֶר','סיפר לפי הסדר','order']];
function retellRun(stage,api,T){
  api.round(0,1);
  const mic=!!(HUB&&HUB.listen&&HUB.listen.ok());
  stage.innerHTML=`<div class="card stack"><h3 class="hw" id="rT"></h3><p class="muted">מקשיבים לסיפור. אחר כך הילד מספר אותו במילים שלו${mic?', התוכנה רושמת את מה שהוא אומר,':''} והמבוגר מסמן מה הוא כלל.</p>
      <div class="row"><button class="btn pri" id="rH" type="button">⟦volume_up⟧ שמיעת הסיפור</button></div>
      <details class="adult"><summary>למבוגר: הסיפור</summary><p class="hw" id="rX" style="font-size:1.2rem"></p></details></div>
    ${mic?`<div class="card stack"><div class="row"><button class="btn sun lg" id="rRec" type="button">⟦mic⟧ הילד מספר: להקליט</button><span class="small muted" id="rSt" role="status"></span></div>
      <p class="hw" id="rTx" style="font-size:1.25rem;min-height:1.6em;margin:0"></p>
      <div class="row"><button class="btn pri" id="rAI" type="button" hidden>⟦auto_awesome⟧ בדיקה של הסיפור</button></div><div id="rFb" class="stack" style="gap:8px"></div></div>`:''}
    <div class="card stack"><h3>מה הילד כלל בסיפור?</h3><div class="stack" style="gap:8px">${RETELL_PARTS.map((p,j)=>`<label class="row" style="gap:10px;cursor:pointer"><input type="checkbox" data-j="${j}" style="width:22px;height:22px"> <b class="hw">${p[0]}</b><span class="muted">${p[1]}</span></label>`).join('')}</div>
      <button class="btn good lg" id="rDone" type="button">סיים לספר</button></div>`;
  $('#rT').textContent=T.t;$('#rX').textContent=T.x;
  $('#rH').onclick=()=>speak(T.x,slow());later(()=>speak(T.x,slow()),300);
  const boxes=$$('input[type=checkbox]',stage);let on=false,said='';
  if(mic){
    const rec=$('#rRec'),st=$('#rSt'),tx=$('#rTx'),ai=$('#rAI'),fb=$('#rFb');
    const stopRec=()=>{on=false;rec.textContent='⟦mic⟧ הקלטה מחדש';st.textContent='';
      return HUB.listen.stop().then(t=>{said=(t||said||'').trim();tx.textContent=said||'לא נשמע דיבור. אפשר לנסות שוב, קרוב יותר למכשיר.';ai.hidden=!(said&&HUB.ai.ok())})};
    rec.onclick=()=>{
      if(on){stopRec();return}
      hush();said='';tx.textContent='';fb.innerHTML='';ai.hidden=true;
      const ok=HUB.listen.start({onText:t=>{said=t;tx.textContent=t},onEnd:()=>{if(on)stopRec()}});
      if(!ok){toast('המיקרופון לא זמין כאן. המבוגר מסמן לבד.',3500);return}
      on=true;rec.textContent='⟦stop⟧ סיום הסיפור';st.textContent='מקשיב…';
    };
    ai.onclick=async()=>{
      ai.disabled=true;fb.innerHTML='<p class="muted">⟦auto_awesome⟧ בודק את הסיפור…</p>';
      try{
        const r=await HUB.ai.retellCheck({title:T.t,story:T.x,retelling:said});
        RETELL_PARTS.forEach((p,j)=>{boxes[j].checked=!!(r.elements&&r.elements[p[2]])});
        fb.innerHTML='<div class="note"><b>מה הבדיקה מצאה</b><p class="g1"></p><p class="g2"></p></div><p class="small muted">הבדיקה מסמנת לפי מה שנרשם. אם המיקרופון לא קלט מילה, המבוגר מתקן את הסימון.</p>';
        $('.g1',fb).textContent=r.praise||'';$('.g2',fb).textContent=r.tip?('הצעה: '+r.tip):'';
      }catch(e){fb.innerHTML='<p class="fb no"></p>';$('p',fb).textContent=HUB.ai.errText(e)}
      finally{ai.disabled=false}
    };
  }
  $('#rDone').onclick=()=>{if(on)HUB.listen.stop();const c=boxes.filter(b=>b.checked).length;for(let j=0;j<RETELL_PARTS.length;j++)api.score(j<c?1:0);api.end()};
}

/* ---------- practice the AI made in the shell ---------- */
function sndLetters(id){
  const s=SND[id];if(!s)return [];const set=new Set();
  ['i','m','f'].forEach(p=>s[p].forEach(w=>{const m=w[0].match(/\[([^\]]+)\]/);if(m){const L=m[1].replace(/[֑-ׇ]/g,'')[0];if(L)set.add(L)}}));
  const fin={'כ':'ך','מ':'ם','נ':'ן','פ':'ף','צ':'ץ'};[...set].forEach(L=>{if(fin[L])set.add(fin[L])});
  return [...set];
}
function markTarget(w,letters){
  if(!letters.length)return esc(w);
  try{return clusters(w).map(c=>letters.includes(c.l)?`<span class="tgt">${esc(c.t)}</span>`:esc(c.t)).join('')}catch(e){return esc(w)}
}
function customWords(stage,o,api){
  const W=(o.words||[]).filter(x=>x&&typeof x.w==='string'&&x.w.trim()).slice(0,30),L=sndLetters(o.snd);let i=0;next();
  function next(){
    if(i>=W.length)return api.end();api.round(i,W.length);const x=W[i];
    stage.innerHTML=`<div class="pcard"><div class="pic">${photo(x.img)?`<img class="phimg" src="${x.img}" alt="">`:esc(x.e||'🗣️')}</div><div class="word">${markTarget(x.w,L)}</div>
      <div class="row center"><button class="btn" id="cSay" type="button">⟦volume_up⟧ איך אומרים</button></div></div><div id="cMk"></div>`;
    $('#cSay').onclick=()=>speak(x.w,slow());
    marker($('#cMk'),p=>{api.score(p);i++;next()});
  }
}
/* a photo taken by the family: only pictures made inside the program */
function photo(s){return typeof s==='string'&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/=]+$/.test(s)}
/* hear a word, find its photo among three */
function customFind(stage,o,api){
  const W=(o.words||[]).filter(x=>x&&typeof x.w==='string'&&x.w.trim()&&photo(x.img)).slice(0,30);
  if(W.length<2)return api.end();const N=Math.min(o.n||10,W.length*2);let i=0,last=null;next();
  function next(){
    if(i>=N)return api.end();api.round(i,N);
    let x;do{x=pick(W)}while(W.length>1&&x===last);last=x;
    const others=shuffle(W.filter(y=>y!==x)).slice(0,2);
    choice(stage,{q:'אֵיפֹה '+esc(x.w)+'?',say:()=>speak('אֵיפֹה '+x.w+'?'),
      opts:shuffle([x,...others].map(y=>({e:`<img class="phimg sm" src="${y.img}" alt="">`,label:y.w,ok:y===x})))},
      f=>{api.score(f?1:0);i++;next()});
  }
}
function customStory(stage,o,api){
  const Q=(o.questions||[]).filter(q=>q&&q.q&&Array.isArray(q.options)&&q.options.length>1).slice(0,6);let qi=0;
  stage.innerHTML=`<div class="card stack"><h3 class="hw" id="sT"></h3><p class="muted">מקשיבים טוב לסיפור, ואחר כך עונים על שאלות.</p>
    <div class="row"><button class="btn pri lg" id="sH" type="button">⟦volume_up⟧ שמיעת הסיפור</button><button class="btn lg" id="sGo" type="button">לשאלות</button></div>
    <details class="adult"><summary>למבוגר: הסיפור</summary><p class="hw" id="sX" style="font-size:1.2rem"></p></details></div><div id="sQ"></div>`;
  $('#sT').textContent=o.title||'';$('#sX').textContent=o.text||'';
  $('#sH').onclick=()=>speak(o.text,slow());later(()=>speak(o.text,slow()),300);
  $('#sGo').onclick=e=>{e.currentTarget.hidden=true;ask()};
  function ask(){
    if(qi>=Q.length)return api.end();api.round(qi,Q.length);const q=Q[qi],right=Math.max(0,Math.min(q.options.length-1,Number(q.answer)||0));
    choice($('#sQ'),{q:esc(q.q),say:()=>speak(q.q),cls:'txt',opts:shuffle(q.options.map((t,j)=>({text:esc(String(t)),label:String(t),ok:j===right})))},f=>{api.score(f?1:0);qi++;ask()});
  }
}
ACTS.custom={t:'תרגול מותאם',label:o=>String(o.title||''),key:()=>'custom',
  run(stage,o,api){
    if(o.kind==='words')return customWords(stage,o,api);
    if(o.kind==='find')return customFind(stage,o,api);
    if(o.kind==='story')return customStory(stage,o,api);
    if(o.kind==='retell')return retellRun(stage,api,{t:String(o.title||''),x:String(o.text||'')});
    api.end();
  }};

/* ---------- what the shell can ask of this world ---------- */
let PENDING=null;
VIEWS.play=m=>{const p=PENDING;PENDING=null;if(p&&ACTS[p.act])startSession(p.act,p.opt,p.hw);else VIEWS.home(m)};
function goPlay(act,opt){PENDING={act,opt};if(location.hash==='#play')route();else location.hash='#play'}
function speakSummary(id){
  const k=STORE.kids[id];if(!k)return null;const s=k.st,w=weekDays();
  const done=hid=>new Set(s.hw.log.filter(l=>l.id===hid&&w.includes(l.d)).map(l=>l.d)).size;
  return {world:'מדברים בקלות',age:k.age||'',sessions:s.sess.length,sessionsThisWeek:s.sess.filter(x=>w.includes(x.d)).length,
    accuracyByArea:AREAS.filter(A=>s.stats[A.a]&&s.stats[A.a].t).map(A=>({area:A.t,pct:Math.round(100*s.stats[A.a].c/s.stats[A.a].t),items:s.stats[A.a].t})),
    articulation:SOUNDS.filter(x=>s.artic[x.id]).map(x=>{const a=s.artic[x.id];return {sound:x.name,level:a.lvl+'. '+LEVELS[a.lvl-1].t,recentPct:a.h.slice(-3).map(h=>h.p)}}),
    soundCheck:s.probe?{date:s.probe.d,missed:SOUNDS.filter(x=>(s.probe.r[x.id]||[]).some(v=>v===0)).map(x=>x.name)}:null,
    homework:s.hw.items.map(it=>({task:hwLabel(it),perWeek:it.freq||3,doneThisWeek:done(it.id)})),
    recent:s.sess.slice(-8).map(x=>({date:x.d,task:(ACTS[x.a]||{}).t||x.a,detail:x.l,pct:x.t?x.p:null})),
    notes:s.hw.notes.slice(-3).map(n=>n.t)};
}
const HUB_API={
  onRoster(){hubSync();renderWho();route()},
  onShow(){},
  onHide(){stopAll()},
  summary:speakSummary,
  say:t=>speak(String(t||'')),
  hush,
  catalog:()=>({sounds:SOUNDS.map(s=>({id:s.id,name:s.name,L:s.L})),levels:LEVELS.map(L=>({n:L.n,t:L.t})),
    modes:Object.fromEntries(Object.entries(MODES).map(([a,ms])=>[a,ms.map(x=>({id:x[0],t:x[1],d:x[2]}))])),areas:AREAS.map(A=>({id:A.a,t:A.t}))}),
  start(act,opt){if(ACTS[act])goPlay(act,Object.assign({},opt))},
  addHomework(kidId,item){
    const k=STORE.kids[kidId];if(!k||!item||!ACTS[item.act])return false;
    k.st.hw.items.push({id:newId('h'),act:item.act,opt:JSON.parse(JSON.stringify(item.opt||{})),freq:Math.max(1,Math.min(7,Number(item.freq)||3)),note:String(item.note||'').slice(0,80),from:today()});
    save(kidId);if(kidId===STORE.cur&&['home','homework'].includes((location.hash||'#home').slice(1)))route();return true;
  },
  sound(id){if(!SND[id])return;OPEN_SND=id;this.open('artic')},
  settings(){this.open('kids')},
  /* a child is deleted, and may come back */
  takeOut(id){const k=STORE.kids[id];return k?JSON.parse(JSON.stringify(k)):null},
  putBack(id,k){if(!k)return;k.st=fill(k.st);STORE.kids[id]=k;if(!STORE.order.includes(id))STORE.order.push(id);save(id)},
  open(v){if(!VIEWS[v])v='home';if(location.hash==='#'+v)route();else location.hash='#'+v}
};
