
/* ============================================================
   More practice: added after the views, so each area gains new modes.
   Every new mode works with the content below, without the AI;
   inside the shared program the AI can also listen and check.
   ============================================================ */
function addModes(act,modes,runners){
  MODES[act].push(...modes);
  const A=ACTS[act],run0=A.run,lab0=A.label;
  A.run=function(stage,o,api){const f=runners[o.mode];return f?f(stage,o,api):run0.call(this,stage,o,api)};
  A.label=o=>{const m=modes.find(x=>x[0]===o.mode);return m?m[1]:lab0(o)};
}
const hasMic=()=>!!(HUB&&HUB.listen&&HUB.listen.ok());
const aiOn=()=>!!(HUB&&HUB.ai&&HUB.ai.ok());
/* record what the child says, and (if the AI is there) let it check */
function voiceBox(host,{kind,ctx,onAI}){
  if(!hasMic()){host.innerHTML='';return}
  host.innerHTML=`<div class="card stack" style="gap:10px"><div class="row"><button class="btn sun" type="button" data-r>⟦mic⟧ להקליט את התשובה</button><span class="small muted" data-st role="status"></span></div>
    <p class="hw" data-tx style="font-size:1.2rem;min-height:1.4em;margin:0"></p>
    <div class="row"><button class="btn pri" type="button" data-ai hidden>⟦auto_awesome⟧ בדיקה</button></div><div data-fb class="stack" style="gap:6px"></div></div>`;
  const rec=$('[data-r]',host),st=$('[data-st]',host),tx=$('[data-tx]',host),ai=$('[data-ai]',host),fb=$('[data-fb]',host);let on=false,said='';
  const stop=()=>{on=false;rec.textContent='⟦mic⟧ הקלטה מחדש';st.textContent='';
    return HUB.listen.stop().then(t=>{said=(t||said||'').trim();tx.textContent=said||'לא נשמע דיבור. אפשר לנסות שוב.';ai.hidden=!(said&&aiOn())})};
  rec.onclick=()=>{if(on){stop();return}hush();said='';tx.textContent='';fb.innerHTML='';ai.hidden=true;
    const ok=HUB.listen.start({onText:t=>{said=t;tx.textContent=t},onEnd:()=>{if(on)stop()}});
    if(!ok){toast('המיקרופון לא זמין כאן.',3000);return}on=true;rec.textContent='⟦stop⟧ סיום';st.textContent='מקשיב…'};
  ai.onclick=async()=>{ai.disabled=true;fb.innerHTML='<p class="muted">⟦auto_awesome⟧ בודק…</p>';
    try{const r=await HUB.ai.check(kind,Object.assign({said},ctx));fb.innerHTML='<div class="note"><p data-a></p><p data-b></p><p data-c></p></div>';
      $('[data-a]',fb).textContent=r.praise||'';$('[data-b]',fb).textContent=r.tip?'הצעה: '+r.tip:'';$('[data-c]',fb).textContent=r.better?'אפשר גם לומר: '+r.better:'';
      if(onAI)onAI(r)}
    catch(e){fb.innerHTML='<p class="fb no"></p>';$('p',fb).textContent=HUB.ai.errText(e)}
    finally{ai.disabled=false}};
  return {stop:()=>{if(on)HUB.listen.stop()}};
}
const timerTxt=(left,c)=>{const p=$('#pTxt');if(p)p.textContent=`⟦timer⟧ ${left} שניות · ${c} נכונות`};

/* ---------- words: "מה אני?" riddles ---------- */
const RIDDLES=[
 ['🐘','פִּיל',['אֲנִי חַיָּה גְּדוֹלָה מְאֹד.','יֵשׁ לִי אָזְנַיִם גְּדוֹלוֹת.','יֵשׁ לִי חֶדֶק אָרֹךְ.']],
 ['🍌','בַּנָּנָה',['אֲנִי פְּרִי.','אֲנִי צָהֹב וְאָרֹךְ.','מְקַלְּפִים אוֹתִי לִפְנֵי שֶׁאוֹכְלִים.']],
 ['☂️','מִטְרִיָּה',['פּוֹתְחִים אוֹתִי בַּחוּץ.','צְרִיכִים אוֹתִי בַּחֹרֶף.','אֲנִי שׁוֹמֶרֶת עָלֶיךָ מִן הַגֶּשֶׁם.']],
 ['🕯️','נֵר',['אֲנִי דּוֹלֵק וּמֵאִיר.','יֵשׁ לִי פְּתִיל.','מַדְלִיקִים אוֹתִי בַּחֲנֻכָּה.']],
 ['🐄','פָּרָה',['אֲנִי חַיָּה שֶׁגָּרָה בָּרֶפֶת.','אֲנִי אוֹמֶרֶת מוּ.','אֲנִי נוֹתֶנֶת חָלָב.']],
 ['🚒','כַּבָּאִית',['אֲנִי מְכוֹנִית גְּדוֹלָה וַאֲדֻמָּה.','יֵשׁ לִי סֻלָּם אָרֹךְ.','אֲנִי מְכַבָּה שְׂרֵפוֹת.']],
 ['✏️','עִפָּרוֹן',['אֲנִי אָרֹךְ וְדַק.','מְחַדְּדִים אוֹתִי.','כּוֹתְבִים וּמְצַיְּרִים בִּי.']],
 ['🔑','מַפְתֵּחַ',['אֲנִי קָטָן וְעָשׂוּי מִמַּתֶּכֶת.','שׁוֹמְרִים אוֹתִי בַּכִּיס.','פּוֹתְחִים בִּי אֶת הַדֶּלֶת.']],
 ['🐢','צָב',['אֲנִי הוֹלֵךְ לְאַט לְאַט.','יֵשׁ לִי שִׁרְיוֹן עַל הַגַּב.','אֲנִי מַכְנִיס אֶת הָרֹאשׁ פְּנִימָה.']],
 ['🌙','יָרֵחַ',['רוֹאִים אוֹתִי בַּשָּׁמַיִם.','אֲנִי מֵאִיר בַּלַּיְלָה.','לִפְעָמִים אֲנִי עָגֹל, וְלִפְעָמִים דַּק.']],
 ['🍎','תַּפּוּחַ',['אֲנִי פְּרִי עָגֹל.','אֲנִי אָדֹם אוֹ יָרֹק.','בְּרֹאשׁ הַשָּׁנָה טוֹבְלִים אוֹתִי בִּדְבַשׁ.']],
 ['🐝','דְּבוֹרָה',['אֲנִי קְטַנָּה וְעָפָה.','אֲנִי מְזַמְזֶמֶת.','אֲנִי עוֹשָׂה דְּבַשׁ.']],
 ['🚂','רַכֶּבֶת',['יֵשׁ לִי הַרְבֵּה קְרוֹנוֹת.','אֲנִי נוֹסַעַת עַל פַּסִּים.','אֲנִי עוֹצֶרֶת בַּתַּחֲנָה.']],
 ['🪑','כִּסֵּא',['יֵשׁ לִי אַרְבַּע רַגְלַיִם, אֲבָל אֲנִי לֹא הוֹלֵךְ.','אֲנִי עוֹמֵד לְיַד הַשֻּׁלְחָן.','יוֹשְׁבִים עָלַי.']],
 ['📖','סֵפֶר',['יֵשׁ לִי הַרְבֵּה דַּפִּים.','יֵשׁ בִּי אוֹתִיּוֹת וּמִלִּים.','קוֹרְאִים בִּי וְלוֹמְדִים.']],
 ['🦁','אַרְיֵה',['אֲנִי חַיָּה חֲזָקָה.','יֵשׁ לִי רַעְמָה.','קוֹרְאִים לִי מֶלֶךְ הַחַיּוֹת.']]
];
function riddleRun(stage,o,api){
  const N=Math.min(o.n,10),order=freshList('riddle',RIDDLES);let i=0;next();
  function next(){
    if(i>=N)return api.end();api.round(i,N);const R=order[i%order.length];let shown=1;
    const opts=shuffle([R,...shuffle(RIDDLES.filter(x=>x!==R)).slice(0,3)]);
    stage.innerHTML=`<div class="pcard"><div class="pic" style="font-size:64px">❓</div><p class="q">מָה אֲנִי?</p><div class="stack" id="rC" style="gap:6px;text-align:center"></div>
      <div class="row center"><button class="btn" id="rMore" type="button">⟦lightbulb⟧ עוד רמז</button><button class="btn" id="rSay" type="button">⟦volume_up⟧ שמיעה שוב</button></div></div><div id="rQ"></div>`;
    const draw=()=>{$('#rC').innerHTML=R[2].slice(0,shown).map(c=>`<p class="hw" style="font-size:1.3rem;margin:0">${esc(c)}</p>`).join('');$('#rMore').hidden=shown>=3};
    const say=()=>speak(R[2].slice(0,shown).join(' '),slow());
    $('#rMore').onclick=()=>{shown++;draw();speak(R[2][shown-1],slow())};$('#rSay').onclick=say;draw();later(say,300);
    let first=true;
    $('#rQ').innerHTML=`<div class="opts">${opts.map((x,j)=>`<button type="button" class="opt" data-j="${j}" aria-label="${esc(x[1])}"><span class="e">${x[0]}</span></button>`).join('')}</div><p class="fb" id="rFb" aria-live="polite"></p>`;
    $$('#rQ .opt').forEach(b=>b.onclick=()=>{const x=opts[Number(b.dataset.j)],fb=$('#rFb');
      if(x===R){b.classList.add('right');$$('#rQ .opt').forEach(y=>y.disabled=true);fb.className='fb ok';fb.textContent=pick(PRAISE)+' זֶה '+R[1]+'!';speak('נָכוֹן! זֶה '+R[1]);
        used('riddle',R,first);api.score(first?(shown<=2?1:.5):0);i++;later(next,1800)}
      else{first=false;logMiss({label:R[1]},{label:x[1]});b.classList.add('wrong','shake');b.disabled=true;fb.className='fb no';fb.textContent=shown<3?'לֹא בְּדִיּוּק. הִנֵּה עוֹד רֶמֶז.':pick(RETRY);
        if(shown<3){shown++;draw();speak(R[2][shown-1],slow())}}});
  }
}

/* ---------- words: describe a thing ---------- */
const DESC_F=[['צֶבַע','אֵיזֶה צֶבַע הוּא?'],['צוּרָה וְגֹדֶל','מָה הַצּוּרָה וְהַגֹּדֶל שֶׁלּוֹ?'],['מָה עוֹשִׂים בּוֹ','מָה עוֹשִׂים בּוֹ, אוֹ מָה הוּא עוֹשֶׂה?'],['אֵיפֹה מוֹצְאִים','אֵיפֹה מוֹצְאִים אוֹתוֹ?'],['קְבוּצָה','לְאֵיזוֹ קְבוּצָה הוּא שַׁיָּךְ?']];
function describeRun(stage,o,api){
  const pool=shuffle([...RIDDLES.map(r=>[r[1],r[0]]),...VOCAB.map(v=>[v[0],v[1]])]),N=Math.min(o.n,6);let i=0,vb=null;next();
  function next(){
    if(vb)vb.stop();if(i>=N)return api.end();api.round(i,N);const T=pool[i];
    stage.innerHTML=`<div class="pcard"><div class="pic">${T[1]}</div><div class="word">${esc(T[0])}</div><p class="q">סַפְּרוּ לִי עַל זֶה</p></div>
      <p class="center muted small">הילד מתאר במילים שלו. אם הוא נתקע, מקישים על שאלה כדי לעזור. המבוגר מסמן כל דבר שהילד אמר.</p>
      <div class="stack" style="gap:8px;max-width:560px;margin-inline:auto;width:100%">${DESC_F.map((f,j)=>`<div class="row" style="justify-content:space-between;gap:8px"><label class="row" style="gap:10px;cursor:pointer"><input type="checkbox" data-j="${j}" style="width:22px;height:22px"> <b class="hw">${f[0]}</b></label><button class="btn sm" type="button" data-q="${j}">⟦volume_up⟧ לשאול</button></div>`).join('')}</div>
      <div id="dV"></div><div class="row center"><button class="btn good lg" id="dDone" type="button">הבא</button></div>`;
    const boxes=$$('input[type=checkbox]',stage);
    $$('[data-q]',stage).forEach(b=>b.onclick=()=>speak(DESC_F[Number(b.dataset.q)][1]));
    later(()=>speak('סַפְּרוּ לִי עַל '+T[0]),300);
    vb=voiceBox($('#dV'),{kind:'describe',ctx:{thing:T[0]},onAI:r=>{const f=r.features||{};['color','shape','use','place','group'].forEach((k,j)=>{if(f[k])boxes[j].checked=true})}});
    $('#dDone').onclick=()=>{const c=boxes.filter(b=>b.checked).length;api.score(Math.min(1,c/4));i++;next()};
  }
}

/* ---------- words: opposites and alike words, against the clock ---------- */
const OPP=[['גָּדוֹל','קָטָן'],['חַם','קַר'],['אָרֹךְ','קָצָר'],['מָלֵא','רֵיק'],['פָּתוּחַ','סָגוּר'],['לְמַעְלָה','לְמַטָּה'],['יוֹם','לַיְלָה'],['שָׂמֵחַ','עָצוּב'],
 ['מָהִיר','אִטִּי'],['כָּבֵד','קַל'],['רָטֹב','יָבֵשׁ'],['נָקִי','מְלֻכְלָךְ'],['חָדָשׁ','יָשָׁן'],['רָחוֹק','קָרוֹב'],['גָּבוֹהַּ','נָמוּךְ'],['בַּחוּץ','בִּפְנִים'],['רַךְ','קָשֶׁה'],['חָזָק','חַלָּשׁ'],['רָעֵב','שָׂבֵעַ'],['עָבֶה','דַּק']];
const SYN=[['שָׂמֵחַ','עַלִּיז'],['מָהִיר','זָרִיז'],['יָפֶה','נָאֶה'],['קָטָן','זָעִיר'],['חָכָם','נָבוֹן'],['הִסְתַּכֵּל','הִבִּיט'],['עָצוּב','עָגוּם'],['אָמִיץ','גִּבּוֹר'],['מַתָּנָה','שַׁי'],['חָבֵר','רֵעַ'],['כָּעַס','רָגַז'],['שֶׁקֶט','דְּמָמָה']];
function timedRun(kind){
  return (stage,o,api)=>{
    const L=kind==='opp'?OPP:SYN,LV=ladder('words',o),T=60;let left=T,c=0,n=0,last=null,over=false;
    const tick=()=>{if(!api.alive())return;left--;timerTxt(left,c);if(left<=0){over=true;return api.end()}later(tick,1000)};
    stage.innerHTML=`<div class="card center stack" style="justify-items:center"><div class="pic" style="font-size:64px">⏱️</div><h3>${kind==='opp'?'הֲפָכִים':'מִלִּים דּוֹמוֹת'}: דַּקָּה אַחַת</h3>
      <p class="muted">${kind==='opp'?'שומעים מילה ובוחרים את ההפך שלה.':'שומעים מילה ובוחרים מילה שאומרת כמעט אותו דבר.'} כמה תספיקו בדקה?</p><button class="btn pri lg" id="tGo" type="button">⟦play_arrow⟧ מתחילים</button></div>`;
    $('#tGo').onclick=()=>{timerTxt(left,c);later(tick,1000);next()};
    function next(){
      if(over||!api.alive())return;const P=pick(L.filter(x=>x!==last));last=P;const flip=kind==='opp'&&Math.random()<.5,w=flip?P[1]:P[0],ans=flip?P[0]:P[1];
      const wrong=shuffle(L.filter(x=>x!==P)).slice(0,LV.n).map(x=>x[Math.random()<.5?0:1]);
      const q=kind==='opp'?`מָה הַהֵפֶךְ שֶׁל ${w}?`:`מָה דּוֹמֶה לְ${w}?`;
      choice(stage,{q,say:()=>speak(q),cls:'txt',opts:shuffle([{text:ans,label:ans,ok:true},...wrong.map(x=>({text:x,label:x,ok:false}))])},f=>{if(over)return;LV.mark(f);n++;if(f)c++;api.score(f?1:0);timerTxt(left,c);next()});
    }
  };
}

/* ---------- listen: hearing memory, longer and shorter by itself ---------- */
function memoryRun(stage,o,api){
  const X=S.x||(S.x={});let L=Math.max(2,Math.min(6,X.memL||2)),ok2=0;const N=Math.min(o.n,8);let i=0;next();
  function next(){
    if(i>=N){X.memL=L;save();return api.end()}api.round(i,N);
    const items=shuffle(VOCAB).slice(0,Math.min(8,L+3)),seq=items.slice(0,L),grid=shuffle(items);let pos=0,bad=false;
    stage.innerHTML=`<div class="card center stack" style="justify-items:center"><p class="q">מַקְשִׁיבִים טוֹב: ${L} מִלִּים</p><p class="muted">אחר כך מקישים על התמונות לפי הסדר ששמעתם.</p>
      <div class="row center"><button class="btn pri lg" id="mGo" type="button">⟦volume_up⟧ שמיעה</button></div></div><div class="opts" id="mG" hidden>${grid.map((x,j)=>`<button type="button" class="opt" data-j="${j}" aria-label="${esc(x[0])}" style="position:relative"><span class="e">${x[1]}</span></button>`).join('')}</div><p class="fb" id="mFb" aria-live="polite"></p>`;
    $('#mGo').onclick=async e=>{e.currentTarget.disabled=true;const me=RUN.tok;hush();
      for(const w of seq){if(RUN.tok!==me)return;await speak(w[0],{queue:true,rate:slow().rate});await sleep(550)}
      if(RUN.tok!==me)return;$('#mG').hidden=false};
    $$('#mG .opt').forEach(b=>b.onclick=()=>{if(bad||pos===seq.length)return;const x=grid[Number(b.dataset.j)],fb=$('#mFb');
      if(x===seq[pos]){b.classList.add('right');b.disabled=true;const s=document.createElement('span');s.className='ord';s.textContent=String(pos+1);b.appendChild(s);pos++;
        if(pos===seq.length){fb.className='fb ok';fb.textContent=pick(PRAISE);api.score(1);ok2++;if(ok2>=2&&L<6){L++;ok2=0;fb.textContent+=' עכשיו ננסה עוד מילה אחת.'}i++;later(next,1500)}}
      else{bad=true;b.classList.add('wrong','shake');logMiss({label:seq[pos][0]},{label:x[0]});fb.className='fb no';fb.textContent='הַסֵּדֶר הָיָה: '+seq.map(w=>w[0]).join(', ');
        api.score(0);ok2=0;if(L>2)L--;i++;later(next,2600)}});
  }
}

/* ---------- understand: who, what, where, why ---------- */
const WH=[
 ['👦🍎🌳','יוֹסִי אוֹכֵל תַּפּוּחַ בַּגִּנָּה, כִּי הוּא רָעֵב.',[['מִי אוֹכֵל?','יוֹסִי','אַבָּא','הֶחָתוּל'],['מָה הוּא אוֹכֵל?','תַּפּוּחַ','בַּנָּנָה','לֶחֶם'],['אֵיפֹה הוּא אוֹכֵל?','בַּגִּנָּה','בַּמִּטְבָּח','בַּחֶדֶר'],['לָמָּה הוּא אוֹכֵל?','כִּי הוּא רָעֵב','כִּי הוּא עָיֵף','כִּי יוֹרֵד גֶּשֶׁם']]],
 ['👴📖🪑','סַבָּא קוֹרֵא סֵפֶר עַל הַכִּסֵּא, כִּי הוּא אוֹהֵב לִלְמֹד.',[['מִי קוֹרֵא?','סַבָּא','הַיֶּלֶד','הַמְּלַמֵּד'],['מָה סַבָּא קוֹרֵא?','סֵפֶר','מִכְתָּב','שֶׁלֶט'],['אֵיפֹה סַבָּא יוֹשֵׁב?','עַל הַכִּסֵּא','עַל הַמִּטָּה','עַל הָרִצְפָּה'],['לָמָּה סַבָּא קוֹרֵא?','כִּי הוּא אוֹהֵב לִלְמֹד','כִּי הוּא רָעֵב','כִּי הוּא כּוֹעֵס']]],
 ['🐕🦴🏠','הַכֶּלֶב מְחַפֵּשׂ עֶצֶם לְיַד הַבַּיִת, כִּי הוּא רוֹצֶה לֶאֱכֹל.',[['מִי מְחַפֵּשׂ?','הַכֶּלֶב','הֶחָתוּל','הַצִּפּוֹר'],['מָה הַכֶּלֶב מְחַפֵּשׂ?','עֶצֶם','כַּדּוּר','נַעַל'],['אֵיפֹה הוּא מְחַפֵּשׂ?','לְיַד הַבַּיִת','בַּיָּם','עַל הָעֵץ'],['לָמָּה הוּא מְחַפֵּשׂ?','כִּי הוּא רוֹצֶה לֶאֱכֹל','כִּי הוּא רוֹצֶה לִישֹׁן','כִּי קַר לוֹ']]],
 ['👦☂️🌧️','דָּוִד פּוֹתֵחַ מִטְרִיָּה בָּרְחוֹב, כִּי יוֹרֵד גֶּשֶׁם.',[['מִי פּוֹתֵחַ מִטְרִיָּה?','דָּוִד','סַבָּא','הַשָּׁכֵן'],['מָה דָּוִד פּוֹתֵחַ?','מִטְרִיָּה','דֶּלֶת','סֵפֶר'],['אֵיפֹה הוּא?','בָּרְחוֹב','בַּבַּיִת','בַּחֵדֶר'],['לָמָּה הוּא פּוֹתֵחַ מִטְרִיָּה?','כִּי יוֹרֵד גֶּשֶׁם','כִּי חַם','כִּי הוּא עָיֵף']]],
 ['👨🍞🏪','אַבָּא קוֹנֶה חַלּוֹת בַּמַּכֹּלֶת, כִּי מָחָר שַׁבָּת.',[['מִי קוֹנֶה?','אַבָּא','סַבָּא','הַמּוֹכֵר'],['מָה אַבָּא קוֹנֶה?','חַלּוֹת','חָלָב','תַּפּוּחִים'],['אֵיפֹה הוּא קוֹנֶה?','בַּמַּכֹּלֶת','בַּגַּן','בַּחֵדֶר'],['לָמָּה הוּא קוֹנֶה חַלּוֹת?','כִּי מָחָר שַׁבָּת','כִּי קַר','כִּי הוּא עָיֵף']]],
 ['🐦🪺🌳','הַצִּפּוֹר בּוֹנָה קֵן עַל הָעֵץ, כְּדֵי שֶׁיִּהְיֶה לָהּ בַּיִת.',[['מִי בּוֹנָה?','הַצִּפּוֹר','הֶחָתוּל','הַדָּג'],['מָה הַצִּפּוֹר בּוֹנָה?','קֵן','סֻכָּה','גֶּשֶׁר'],['אֵיפֹה הִיא בּוֹנָה?','עַל הָעֵץ','בַּמַּיִם','בַּמִּטְבָּח'],['לָמָּה הִיא בּוֹנָה קֵן?','כְּדֵי שֶׁיִּהְיֶה לָהּ בַּיִת','כִּי הִיא רְעֵבָה','כִּי הִיא עֲצוּבָה']]],
 ['👦🧥🥶','הַיֶּלֶד לוֹבֵשׁ מְעִיל בַּבֹּקֶר, כִּי קַר בַּחוּץ.',[['מִי לוֹבֵשׁ מְעִיל?','הַיֶּלֶד','אַבָּא','סַבָּא'],['מָה הוּא לוֹבֵשׁ?','מְעִיל','כּוֹבַע','נַעֲלַיִם'],['מָתַי הוּא לוֹבֵשׁ מְעִיל?','בַּבֹּקֶר','בַּלַּיְלָה','בַּצָּהֳרַיִם'],['לָמָּה הוּא לוֹבֵשׁ מְעִיל?','כִּי קַר בַּחוּץ','כִּי חַם','כִּי הוּא רָעֵב']]],
 ['👨‍🏫📖👦','הַמְּלַמֵּד מְסַפֵּר סִפּוּר בַּחֵדֶר, כִּי הַיְּלָדִים אוֹהֲבִים לִשְׁמֹעַ.',[['מִי מְסַפֵּר?','הַמְּלַמֵּד','אַבָּא','הַנַּהָג'],['מָה הַמְּלַמֵּד עוֹשֶׂה?','מְסַפֵּר סִפּוּר','שָׁר שִׁיר','אוֹכֵל'],['אֵיפֹה הוּא מְסַפֵּר?','בַּחֵדֶר','בַּגִּנָּה','בָּאוֹטוֹבּוּס'],['לָמָּה הוּא מְסַפֵּר?','כִּי הַיְּלָדִים אוֹהֲבִים לִשְׁמֹעַ','כִּי יוֹרֵד גֶּשֶׁם','כִּי הוּא עָיֵף']]]
];
const whLv=q=>{const w=bare(q[0]).split(' ')[0];return ['מתי','למה','איך'].includes(w)?3:['איפה','לאן','מאיפה','עם','על','אל','כמה','למי','אצל'].includes(w)?2:1};
function whRun(stage,o,api){
  const sc=freshList('wh',WH),LV=ladder('understand',o),N=o.n,missed=new Set();let i=0,at=0,s=null,left=[],fresh=false;next();
  /* the next question that fits the level; a new sentence when this one has no more */
  function take(){const fit=q=>{const l=whLv(q);return LV.n===1?l===1:LV.n===2?l<3:l>1};left=left.filter(fit);
    for(let g=0;!left.length&&g<sc.length;g++){s=sc[at++%sc.length];fresh=true;left=s[2].filter(fit)}return left.shift()}
  function next(){
    if(i>=N)return api.end();api.round(i,N);fresh=false;const q=take();const isNew=fresh;
    const opts=shuffle([{text:q[1],label:q[1],ok:true},{text:q[2],label:q[2],ok:false},{text:q[3],label:q[3],ok:false}]);
    const sayQ=()=>{const me=RUN.tok;(async()=>{if(isNew){await speak(s[1],{queue:true,rate:slow().rate});await sleep(500)}if(RUN.tok===me)speak(q[0])})()};
    choice(stage,{q:'',cls:'txt',opts,say:sayQ},f=>{LV.mark(f);if(f&&!missed.has(s))used('wh',s);else{missed.add(s);used('wh',s,false)}api.score(f?1:0);i++;later(next,300)});
    const top=document.createElement('div');top.className='pcard';top.innerHTML=`<div class="pic" style="font-size:clamp(56px,12vw,90px)">${s[0]}</div><p class="hw" style="font-size:1.3rem;text-align:center;margin:0"></p><p class="q"></p>`;
    $('.hw',top).textContent=s[1];$('.q',top).textContent=q[0];stage.prepend(top);
  }
}

/* ---------- grammar: building sentences ---------- */
const ORDER=['אַבָּא קוֹרֵא סֵפֶר','הַכֶּלֶב רָץ בַּגַּן','אֲנִי אוֹכֵל תַּפּוּחַ אָדֹם','הַיֶּלֶד הוֹלֵךְ לַחֵדֶר','סַבָּא נוֹתֵן לִי סֻכָּרִיָּה','הֶחָתוּל יָשֵׁן עַל הַכִּסֵּא','אֲנַחְנוּ מַדְלִיקִים נֵרוֹת חֲנֻכָּה','הַצִּפּוֹר עָפָה לַשָּׁמַיִם','הַדָּג שׂוֹחֶה בַּיָּם הַגָּדוֹל','אַבָּא בּוֹנֶה סֻכָּה יָפָה'];
const TENSE=[['אֶתְמוֹל אֲנִי ___ תַּפּוּחַ.','אָכַלְתִּי','אוֹכֵל','אֹכַל'],['מָחָר אֲנִי ___ לַחֵדֶר.','אֵלֵךְ','הָלַכְתִּי','לָלֶכֶת'],['עַכְשָׁיו אֲנִי ___ מַיִם.','שׁוֹתֶה','שָׁתִיתִי','אֶשְׁתֶּה'],
 ['אֶתְמוֹל הַיֶּלֶד ___ בַּגַּן.','שִׂחֵק','מְשַׂחֵק','יְשַׂחֵק'],['מָחָר אַבָּא ___ סֵפֶר חָדָשׁ.','יִקְנֶה','קָנָה','לִקְנוֹת'],['עַכְשָׁיו הַתִּינוֹק ___.','בּוֹכֶה','בָּכָה','יִבְכֶּה'],
 ['אֶתְמוֹל אֲנַחְנוּ ___ סֻכָּה.','בָּנִינוּ','בּוֹנִים','נִבְנֶה'],['מָחָר אֲנִי ___ מִכְתָּב לְסַבָּא.','אֶכְתֹּב','כָּתַבְתִּי','לִכְתֹּב']];
const PREP=[['ball','⚽','📦','הַכַּדּוּר','הַקֻּפְסָה',[['on','עַל הַקֻּפְסָה'],['under','מִתַּחַת לַקֻּפְסָה'],['in','בְּתוֹךְ הַקֻּפְסָה'],['by','לְיַד הַקֻּפְסָה']]],
 ['cat','🐈','🪑','הֶחָתוּל','הַכִּסֵּא',[['on','עַל הַכִּסֵּא'],['under','מִתַּחַת לַכִּסֵּא'],['by','לְיַד הַכִּסֵּא']]],
 ['bird','🐦','🌳','הַצִּפּוֹר','הָעֵץ',[['on','עַל הָעֵץ'],['under','מִתַּחַת לָעֵץ'],['by','לְיַד הָעֵץ']]]];
const POSS=[['הַסֵּפֶר שֶׁלִּי','סִפְרִי','סִפְרוֹ','סִפְרְךָ'],['הַבַּיִת שֶׁלָּנוּ','בֵּיתֵנוּ','בֵּיתִי','בֵּיתוֹ'],['הַיָּד שֶׁלּוֹ','יָדוֹ','יָדִי','יָדְךָ'],
 ['הָאָח שֶׁלִּי','אָחִי','אָחִיו','אָחִינוּ'],['הַשֵּׁם שֶׁלְּךָ','שִׁמְךָ','שְׁמִי','שְׁמוֹ'],['הַכֶּלֶב שֶׁלּוֹ','כַּלְבּוֹ','כַּלְבִּי','כַּלְבְּךָ']];
function orderRun(stage,o,api){
  const list=lvPool('order',n=>ORDER.filter(s=>{const c=s.split(' ').length;return n===1?c<4:n===2?c===4:c>4})),LV=ladder('grammar',o,3),N=Math.min(o.n,8);let i=0;next();
  function next(){
    if(i>=N)return api.end();api.round(i,N);const s=list(LV.n),ws=s.split(' ');let tiles=shuffle(ws.map((w,j)=>({w,j})));
    while(ws.length>1&&tiles.every((t,j)=>t.j===j))tiles=shuffle(tiles);
    const put=[];
    stage.innerHTML=`<p class="q">סַדְּרוּ אֶת הַמִּלִּים לְמִשְׁפָּט</p><div class="row center"><button class="btn" id="oSay" type="button">⟦volume_up⟧ שמיעת המשפט</button><button class="btn" id="oUndo" type="button">⟦undo⟧ מחיקה</button></div>
      <div class="tline" id="oLine"></div><div class="tiles2" id="oT"></div><p class="fb" id="oFb" aria-live="polite"></p>`;
    $('#oSay').onclick=()=>speak(s,slow());
    const draw=()=>{$('#oLine').innerHTML=put.map(t=>`<span class="tl on">${esc(t.w)}</span>`).join('')||'<span class="muted small">מקישים על המילים לפי הסדר</span>';
      $('#oT').innerHTML=tiles.map((t,k)=>`<button type="button" class="tl" data-k="${k}" ${put.includes(t)?'disabled':''}>${esc(t.w)}</button>`).join('');
      $$('#oT .tl').forEach(b=>b.onclick=()=>{put.push(tiles[Number(b.dataset.k)]);draw();if(put.length===ws.length)check()})};
    $('#oUndo').onclick=()=>{put.pop();draw()};draw();
    function check(){const ok=put.map(t=>t.w).join(' ')===s,fb=$('#oFb');$('#oUndo').disabled=true;$$('#oT .tl').forEach(b=>b.disabled=true);
      if(ok){fb.className='fb ok';fb.textContent=pick(PRAISE);speak(s)}else{fb.className='fb no';fb.textContent='הַמִּשְׁפָּט הוּא: '+s;speak(s,slow());logMiss({label:s},{label:put.map(t=>t.w).join(' ')})}
      used('order',s,ok);LV.mark(ok);api.score(ok?1:0);i++;later(next,ok?1400:2800)}
  }
}
function pickRun(k,list,make){
  return (stage,o,api)=>{const L=freshList(k,typeof list==='function'?list():list),LV=lvMax('grammar:'+k)?ladder('grammar',o):null,N=Math.min(o.n,L.length*2);let i=0;next();
    function next(){if(i>=N)return api.end();api.round(i,N);const it=L[i%L.length],c=make(it);
      choice(stage,{q:c.q,say:()=>speak(c.say||c.q.replace('___','…'),slow()),cls:'txt',opts:shuffle(LV?c.opts.slice(0,LV.n+1):c.opts),after:()=>{if(c.done)speak(c.done)}},f=>{if(LV)LV.mark(f);used(k,it,f);api.score(f?1:0);i++;later(next,400)});
      if(c.scene){const d=document.createElement('div');d.innerHTML=c.scene;stage.prepend(d.firstChild)}}};
}
const tenseRun=pickRun('tense',TENSE,t=>({q:t[0],opts:[{text:t[1],label:t[1],ok:true},{text:t[2],label:t[2],ok:false},{text:t[3],label:t[3],ok:false}],done:t[0].replace('___',t[1])}));
const possRun=pickRun('poss',POSS,t=>({q:t[0]+' – זֶה…',say:t[0]+'. אֵיךְ אוֹמְרִים אֶת זֶה בְּמִלָּה אַחַת?',opts:[{text:t[1],label:t[1],ok:true},{text:t[2],label:t[2],ok:false},{text:t[3],label:t[3],ok:false}],done:t[0]+': '+t[1]}));
const prepRun=pickRun('prep',()=>PREP.flatMap(p=>p[5].map(x=>[p[0]+x[0],p,x])),([,p,x])=>({
  q:`אֵיפֹה ${p[3]}?`,scene:`<div class="scene sc-${x[0]}" aria-hidden="true"><span class="b">${p[2]}</span><span class="a">${p[1]}</span></div>`,
  opts:p[5].map(y=>({text:y[1],label:y[1],ok:y===x})),done:`${p[3]} ${x[1]}`}));

/* ---------- social: role play ---------- */
const ROLES=[
 ['🏪','בַּמַּכֹּלֶת',[['הַמּוֹכֵר','שָׁלוֹם! מָה תִּרְצֶה לִקְנוֹת?','מְבַקְּשִׁים בְּנִימוּס: אֲנִי רוֹצֶה… בְּבַקָּשָׁה'],['הַמּוֹכֵר','הִנֵּה. זֶה עוֹלֶה עֶשֶׂר שְׁקָלִים.','נוֹתְנִים אֶת הַכֶּסֶף וְאוֹמְרִים תּוֹדָה'],['הַמּוֹכֵר','תּוֹדָה רַבָּה, שַׁבָּת שָׁלוֹם!','עוֹנִים לַבְּרָכָה']]],
 ['👨‍🏫','בַּחֵדֶר: לְבַקֵּשׁ עֶזְרָה',[['הַמְּלַמֵּד','מָה קָרָה? אַתָּה צָרִיךְ עֶזְרָה?','אוֹמְרִים מָה לֹא מְבִינִים: לֹא הֵבַנְתִּי אֶת…'],['הַמְּלַמֵּד','בְּוַדַּאי. מָה בְּדִיּוּק לֹא בָּרוּר?','מַסְבִּירִים בְּמִשְׁפָּט אֶחָד'],['הַמְּלַמֵּד','עַכְשָׁיו זֶה בָּרוּר?','עוֹנִים, וְאוֹמְרִים תּוֹדָה']]],
 ['🤝','לְבַקֵּשׁ סְלִיחָה',[['הֶחָבֵר','אַי! דָּרַכְתָּ לִי עַל הָרֶגֶל!','מְבַקְּשִׁים סְלִיחָה'],['הֶחָבֵר','זֶה בְּסֵדֶר. זֶה כְּבָר לֹא כּוֹאֵב.','שׁוֹאֲלִים אִם אֶפְשָׁר לַעֲזֹר']]],
 ['🧩','לְהִצְטָרֵף לַמִּשְׂחָק',[['הֶחָבֵר','אֲנִי בּוֹנֶה מִגְדָּל מִקֻּבִּיּוֹת.','שׁוֹאֲלִים: אֶפְשָׁר לְשַׂחֵק אִתְּךָ?'],['הֶחָבֵר','בְּטַח! מָה נִבְנֶה עַכְשָׁיו?','מַצִּיעִים רַעְיוֹן']]],
 ['☎️','בַּטֶּלֶפוֹן עִם סַבָּא',[['סַבָּא','הַלּוֹ? מִי מְדַבֵּר?','אוֹמְרִים שָׁלוֹם, וּמִי מְדַבֵּר'],['סַבָּא','אֵיךְ הָיָה הַיּוֹם בַּחֵדֶר?','מְסַפְּרִים דָּבָר אֶחָד שֶׁהָיָה'],['סַבָּא','אֵיזֶה יֹפִי! מָתַי תָּבוֹא לְבַקֵּר?','עוֹנִים, וְאוֹמְרִים לְהִתְרָאוֹת']]]
];
function roleRun(stage,o,api){
  const turns=[];freshList('role',ROLES).forEach(r=>r[2].forEach(t=>turns.push([r,t])));const N=Math.min(o.n,turns.length);let i=0,vb=null;next();
  function next(){
    if(vb)vb.stop();if(i>=N)return api.end();api.round(i,N);const [r,t]=turns[i];used('role',r);
    stage.innerHTML=`<div class="pcard"><div class="pic" style="font-size:clamp(56px,12vw,88px)">${r[0]}</div><p class="small muted" style="margin:0">${esc(r[1])}</p>
      <p class="q"><span class="muted"></span> <span class="ln"></span></p><div class="row center"><button class="btn" id="roS" type="button">⟦volume_up⟧ שמיעה שוב</button><button class="btn" id="roH" type="button">⟦lightbulb⟧ רמז</button></div><p class="cue" id="roC" hidden></p></div>
      <p class="center muted small">הילד עונה במילים שלו, כאילו זה קורה באמת. המבוגר מסמן.</p><div id="roV"></div><div id="roM"></div>`;
    $('.q .muted',stage).textContent=t[0]+':';$('.q .ln',stage).textContent=t[1];
    $('#roS').onclick=()=>speak(t[1],slow());later(()=>speak(t[1],slow()),300);
    $('#roH').onclick=()=>{const c=$('#roC');c.hidden=false;c.textContent=t[2];speak(t[2])};
    vb=voiceBox($('#roV'),{kind:'role',ctx:{scene:r[1],other:t[0]+': '+t[1],goal:t[2]}});
    marker($('#roM'),p=>{api.score(p);i++;later(next,500)},['ענה יפה','עם עזרה','עוד לא']);
  }
}

/* ---------- fluency: a meter for the voice and for long breaths ---------- */
function meterRun(stage,o,api){
  const X=S.x||(S.x={}),tasks=[['quiet','דַּבְּרוּ בְּקוֹל שָׁקֵט, כְּמוֹ בַּלַּיְלָה.',.12,.38],['normal','דַּבְּרוּ בְּקוֹל רָגִיל.',.38,.66],['loud','דַּבְּרוּ בְּקוֹל חָזָק, אֲבָל בְּלִי לִצְעֹק.',.66,.92],['long','אִמְרוּ "סססס" אָרֹךְ, כַּמָּה שֶׁאֶפְשָׁר.',.15,1]];
  const N=Math.min(o.n,8);let i=0,an=null,ctx=null;
  stage.innerHTML=`<div class="card center stack" style="justify-items:center"><div class="pic" style="font-size:64px">🎚️</div><h3>מד הקול</h3><p class="muted">הפס מראה כמה חזק הקול. משחקים עם הקול: שקט, רגיל, חזק, וצליל ארוך אחד.</p><button class="btn pri lg" id="mtGo" type="button">⟦mic⟧ להפעיל מיקרופון</button><p class="fb no" id="mtE"></p></div>`;
  $('#mtGo').onclick=async()=>{
    try{const st=await openMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});
      ctx=new (window.AudioContext||window.webkitAudioContext)();const src=ctx.createMediaStreamSource(st);an=ctx.createAnalyser();an.fftSize=1024;src.connect(an);next()}
    catch(e){$('#mtE').textContent='המיקרופון לא נפתח כאן. אפשר לתרגל בלי המד: המבוגר מקשיב ומסמן.';later(()=>{an=null;next()},1500)}};
  const buf=new Float32Array(1024);
  const level=()=>{if(!an)return 0;an.getFloatTimeDomainData(buf);let s=0;for(const v of buf)s+=v*v;const db=20*Math.log10(Math.sqrt(s/buf.length)+1e-9);return Math.max(0,Math.min(1,(db+60)/50))};
  function next(){
    if(i>=N){try{ctx&&ctx.close()}catch(e){}return api.end()}api.round(i,N);const T=tasks[i%tasks.length],long=T[0]==='long';
    const goal=long?Math.min(20,Math.max(4,Math.round((X.sus||4)+1))):2;
    stage.innerHTML=`<div class="pcard"><p class="q">${T[1]}</p>${long?`<p class="muted">המטרה: ${goal} שניות${X.sus?` (השיא שלך: ${X.sus} שניות)`:''}</p>`:''}
      <div class="vm"><i class="zone" style="inset-inline-start:${T[2]*100}%;width:${(T[3]-T[2])*100}%"></i><i class="lvl" id="vmL"></i></div>
      <p class="hw" id="vmT" style="font-size:1.6rem;margin:0">${long?'0.0 שניות':''}</p></div>
      <div class="row center"><button class="btn" id="vmS" type="button">⟦volume_up⟧ ההוראה</button></div>${an?'':'<div id="vmM"></div>'}<p class="fb" id="vmF" aria-live="polite"></p>
      <div class="row center"><button class="btn" id="vmSkip" type="button">דילוג</button></div>`;
    $('#vmS').onclick=()=>speak(T[1]);later(()=>speak(T[1]),200);
    let inZone=0,run=0,best=0,last=performance.now(),done=false;const me=RUN.tok;
    const finish=p=>{if(done)return;done=true;if(long&&best>0){const b=Math.round(best*10)/10;if(b>(X.sus||0)){X.sus=b;save()}}api.score(p);i++;later(next,1300)};
    $('#vmSkip').onclick=()=>finish(0);
    if(!an){marker($('#vmM'),p=>finish(p),['הצליח','בערך','עוד לא']);return}
    (function loop(){if(RUN.tok!==me||done)return;const now=performance.now(),dt=(now-last)/1000;last=now;const v=level();
      $('#vmL').style.width=(v*100)+'%';const z=v>=T[2]&&v<=T[3];$('#vmL').classList.toggle('in',z);
      if(long){run=v>=T[2]?run+dt:0;best=Math.max(best,run);$('#vmT').textContent=run.toFixed(1)+' שניות';if(best>=goal){$('#vmF').className='fb ok';$('#vmF').textContent=pick(PRAISE)+' '+best.toFixed(1)+' שניות!';finish(1);return}}
      else{if(z)inZone+=dt;if(inZone>=2){$('#vmF').className='fb ok';$('#vmF').textContent=pick(PRAISE);finish(1);return}}
      requestAnimationFrame(loop)})();
  }
}

/* ---------- fluency: the melody of the voice (question goes up, telling goes down) ---------- */
/* the pitch of one frame in Hz, or 0 when there is no clear voice: normalized autocorrelation (McLeod) */
function pitchOf(b,rate){
  const n=b.length;let e=0;for(const v of b)e+=v*v;if(Math.sqrt(e/n)<.006)return 0;
  const lo=Math.floor(rate/650),hi=Math.min(n>>1,Math.ceil(rate/75)),d=new Float32Array(hi+2);
  for(let t=lo-1;t<=hi+1;t++){let ac=0,m=0;for(let i=0;i<n-t;i++){ac+=b[i]*b[i+t];m+=b[i]*b[i]+b[i+t]*b[i+t]}d[t]=m?2*ac/m:0}
  let top=0;for(let t=lo;t<=hi;t++)if(d[t]>top)top=d[t];if(top<.75)return 0;
  for(let t=lo;t<=hi;t++)if(d[t]>=top*.93&&d[t]>=d[t-1]&&d[t]>=d[t+1]){const den=d[t-1]-2*d[t]+d[t+1];return rate/(t+(den?(d[t-1]-d[t+1])/(2*den):0))}
  return 0;
}
/* how many semitones the voice went up (+) or down (-): the whole way for a siren, the ending for a sentence */
function melodyMove(hz,siren){
  const st=hz.map(h=>12*Math.log2(h/100)),n=st.length;if(n<8)return null;
  const sm=st.map((v,i)=>{const w=st.slice(Math.max(0,i-2),i+3).sort((x,y)=>x-y);return w[w.length>>1]});
  const med=(x,y)=>{const w=sm.slice(Math.floor(n*x),Math.max(Math.floor(n*x)+1,Math.ceil(n*y))).sort((p,q)=>p-q);return w[w.length>>1]};
  return siren?med(.8,1)-med(0,.2):med(.85,1)-med(.3,.7);
}
const MELODY=[['up',1,'😮','אוֹאָה!','הַקּוֹל עוֹלֶה, כְּמוֹ מַדְרֵגוֹת לְמַעְלָה.'],['down',1,'🛝','אָאָאוֹ…','הַקּוֹל יוֹרֵד, כְּמוֹ מַגְלֵשָׁה.'],
 ['up',0,'🏠','אַבָּא בַּבַּיִת?','שׁוֹאֲלִים: הַקּוֹל עוֹלֶה בַּסּוֹף.'],['down',0,'🏠','אַבָּא בַּבַּיִת.','מְסַפְּרִים: הַקּוֹל יוֹרֵד בַּסּוֹף.'],
 ['up',0,'🐕','הַכֶּלֶב יָשֵׁן?','שׁוֹאֲלִים: הַקּוֹל עוֹלֶה בַּסּוֹף.'],['down',0,'🐕','הַכֶּלֶב יָשֵׁן.','מְסַפְּרִים: הַקּוֹל יוֹרֵד בַּסּוֹף.'],
 ['up',0,'🍎','רוֹצִים תַּפּוּחַ?','שׁוֹאֲלִים: הַקּוֹל עוֹלֶה בַּסּוֹף.'],['down',0,'🍎','רוֹצִים תַּפּוּחַ.','מְסַפְּרִים: הַקּוֹל יוֹרֵד בַּסּוֹף.'],
 ['up',0,'🚌','הָאוֹטוֹבּוּס הִגִּיעַ?','שׁוֹאֲלִים: הַקּוֹל עוֹלֶה בַּסּוֹף.'],['down',0,'🚌','הָאוֹטוֹבּוּס הִגִּיעַ.','מְסַפְּרִים: הַקּוֹל יוֹרֵד בַּסּוֹף.']];
function melodyRun(stage,o,api){
  const N=Math.min(o.n,MELODY.length);let i=0,ctx=null,an=null;
  stage.innerHTML=`<div class="card center stack" style="justify-items:center"><div class="pic" style="font-size:64px">🎶</div><h3>נגינת הקול</h3><p class="muted">כששואלים, הקול עולה בסוף. כשמספרים, הוא יורד. הקו על המסך מצייר את הקול שלכם.</p><button class="btn pri lg" id="mlGo" type="button">⟦mic⟧ להפעיל מיקרופון</button><p class="fb no" id="mlE"></p></div>`;
  $('#mlGo').onclick=async()=>{
    try{const st=await openMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});
      ctx=new (window.AudioContext||window.webkitAudioContext)();an=ctx.createAnalyser();an.fftSize=2048;ctx.createMediaStreamSource(st).connect(an);next()}
    catch(e){$('#mlE').textContent='המיקרופון לא נפתח כאן. אפשר לתרגל בלי הציור: המבוגר מקשיב ומסמן.';later(()=>{an=null;next()},1500)}};
  /* a humming example that glides the right way */
  function hum(up){try{const c=ctx||(ctx=new (window.AudioContext||window.webkitAudioContext)()),t=c.currentTime,os=c.createOscillator(),g=c.createGain();
    os.type='triangle';os.frequency.setValueAtTime(up?200:330,t);os.frequency.setValueAtTime(up?200:330,t+.35);os.frequency.exponentialRampToValueAtTime(up?360:180,t+1.1);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.22,t+.06);g.gain.setValueAtTime(.22,t+1);g.gain.linearRampToValueAtTime(0,t+1.2);os.connect(g).connect(c.destination);os.start(t);os.stop(t+1.25)}catch(e){}}
  function next(){
    if(i>=N){try{ctx&&ctx.close()}catch(e){}return api.end()}api.round(i,N);const T=MELODY[i],up=T[0]==='up',me=RUN.tok;let tries=0,busy=false,done=false;
    stage.innerHTML=`<div class="pcard"><div class="pic">${T[2]}</div><div class="word">${T[3]}</div><p class="q">${up?'⤴️':'⤵️'} ${T[4]}</p>
      <canvas id="mlC" width="640" height="170" dir="ltr" role="img" aria-label="ציור של גובה הקול" style="width:100%;max-width:640px;background:var(--card,#fff);border-radius:14px;border:1px solid var(--line,#ddd)" ${an?'':'hidden'}></canvas></div>
      <p class="fb" id="mlF" aria-live="polite"></p><div class="row center"><button class="btn" id="mlS" type="button">⟦music_note⟧ שמיעת המנגינה</button>${an?'<button class="btn pri lg" id="mlR" type="button">⟦mic⟧ אני אומר</button>':''}<button class="btn" id="mlK" type="button">דילוג</button></div><div id="mlM"></div>`;
    const F=$('#mlF'),finish=p=>{if(done)return;done=true;api.score(p);i++;later(next,1500)};
    $('#mlS').onclick=()=>{if(!busy)hum(up)};$('#mlK').onclick=()=>{if(done)return;done=true;i++;next()};
    if(!an){marker($('#mlM'),finish,['הצליח','בערך','עוד לא']);return}
    const cv=$('#mlC'),g=cv.getContext('2d'),ink=getComputedStyle(cv).color;
    const draw=(hz,W)=>{g.clearRect(0,0,640,170);if(!hz.length)return;const s=hz.map(h=>Math.log2(h[1]/90)/Math.log2(7));g.strokeStyle=ink;g.lineWidth=7;g.lineCap=g.lineJoin='round';g.beginPath();
      hz.forEach((h,k)=>{const x=12+616*Math.min(1,h[0]/W),y=158-146*Math.max(0,Math.min(1,s[k]));if(!k||h[0]-hz[k-1][0]>.25)g.moveTo(x,y);else g.lineTo(x,y)});g.stroke()};
    $('#mlR').onclick=()=>{if(busy||done)return;busy=true;hush();if(ctx.state==='suspended')ctx.resume();
      F.className='fb';F.textContent='מקשיב…';$('#mlR').disabled=true;const buf=new Float32Array(2048),hz=[],t0=performance.now();let lastV=0;
      (function loop(){if(RUN.tok!==me||done)return;const t=(performance.now()-t0)/1000;an.getFloatTimeDomainData(buf);const h=pitchOf(buf,ctx.sampleRate);
        if(h){hz.push([t,h]);lastV=t}draw(hz.map(x=>[x[0]-hz[0][0],x[1]]),3);
        if(t>7||(hz.length>=8&&t-lastV>.7)){busy=false;$('#mlR').disabled=false;judge(hz.map(x=>x[1]));return}
        requestAnimationFrame(loop)})()};
    function judge(hz){const mv=melodyMove(hz,!!T[1]);
      if(mv===null){F.className='fb no';F.textContent='לא שמעתי מספיק. מתקרבים למיקרופון ומנסים שוב.';return}
      tries++;if(up?mv>=2:mv<=-1){F.className='fb ok';F.textContent=pick(PRAISE)+(up?' הקול עלה!':' הקול ירד!');return finish(tries===1?1:.5)}
      F.className='fb no';if(tries>=3){F.textContent='ניסיון יפה! ממשיכים הלאה.';return finish(.25)}
      F.textContent=up?'עכשיו הקול לא עלה. שומעים את המנגינה, ומנסים שוב גבוה יותר בסוף.':'עכשיו הקול לא ירד. שומעים את המנגינה, ומנסים שוב נמוך יותר בסוף.';later(()=>{if(!busy&&!done)hum(up)},900)}
  }
}

/* ---------- AI-made pairs for a confusion the adult chose ---------- */
function customPairs(stage,o,api){
  const P=(o.pairs||[]).filter(p=>p&&p.a&&p.b&&p.a.w&&p.b.w).slice(0,20),N=Math.min(o.n||10,P.length*2);let i=0;next();
  function next(){
    if(i>=N)return api.end();api.round(i,N);const p=P[i%P.length],tg=Math.random()<.5?p.a:p.b;
    if(i%2===0)choice(stage,{q:'מקשיבים טוב: איזו תמונה?',say:()=>speak(tg.w,slow()),opts:shuffle([p.a,p.b]).map(x=>({e:x.e,label:x.w,ok:x===tg}))},f=>{api.score(f?1:0);i++;next()});
    else{stage.innerHTML=`<div class="pcard"><div class="pic">${esc(tg.e)}</div><div class="word">${esc(tg.w)}</div><p class="q">אִמְרוּ אֶת הַמִּלָּה</p>
        <div class="row center"><button class="btn" id="cpS" type="button">⟦volume_up⟧ איך אומרים</button></div></div><p class="center muted small">שימו לב לצליל: ${esc(o.c||'')}</p><div id="cpM"></div>`;
      $('#cpS').onclick=()=>speak(tg.w,slow());marker($('#cpM'),x=>{api.score(x);if(x<1)logMiss({label:tg.w},{label:'(הגייה)'});i++;later(next,500)})}
  }
}
const run0c=ACTS.custom.run;ACTS.custom.run=function(stage,o,api){if(o.kind==='pairs')return customPairs(stage,o,api);return run0c.call(this,stage,o,api)};

/* ---------- the new modes in their areas ---------- */
addModes('words',[['riddle','מה אני?','שומעים רמזים ומנחשים: חידות על חיות, פירות וחפצים.'],['describe','תאר לי','הילד מתאר דבר: צבע, צורה, מה עושים בו, איפה הוא ולאיזו קבוצה שייך.'],
  ['opp','הפכים בדקה','גדול והפך שלו: כמה הפכים תמצאו בדקה?'],['syn','מילים דומות בדקה','שמח ועליז: מילים שאומרות כמעט אותו דבר.']],{riddle:riddleRun,describe:describeRun,opp:timedRun('opp'),syn:timedRun('syn')});
addModes('listen',[['memory','זיכרון שמיעתי','שומעים כמה מילים ומקישים על התמונות לפי הסדר. האורך משתנה לבד.']],{memory:memoryRun});
addModes('understand',[['wh','מי? מה? איפה? למה?','שומעים משפט על תמונה, ועונים על שאלות.']],{wh:whRun});
addModes('grammar',[['order','סדר המילים','מסדרים מילים למשפט נכון.'],['tense','עבר, הווה ועתיד','אתמול, עכשיו ומחר: משלימים את המילה הנכונה.'],
  ['prep','איפה זה?','על, מתחת, בתוך וליד.'],['poss','שלי, שלך, שלו','הספר שלי הוא ספרי: אומרים במילה אחת.']],{order:orderRun,tense:tenseRun,prep:prepRun,poss:possRun});
addModes('social',[['role','משחק תפקידים','במכולת, בחדר, בטלפון עם סבא: הילד עונה במילים שלו.']],{role:roleRun});
addModes('fluency',[['meter','מד קול ונשיפה','פס על המסך מראה כמה חזק הקול, וכמה זמן מחזיקים צליל ארוך.'],['melody','נגינת הקול','שואלים והקול עולה, מספרים והקול יורד. קו על המסך מצייר את הקול.']],{meter:meterRun,melody:melodyRun});
INTRO.words+=' יש כאן גם חידות, תיאור דברים, ומשחקי הפכים ומילים דומות נגד השעון.';

/* ---------- what the shell can read and ask ---------- */
HUB_API.start=(act,opt,hw)=>{if(!ACTS[act])return;PENDING={act,opt:Object.assign({},opt),hw:hw||''};if(location.hash==='#play')route();else location.hash='#play'};
/* is there a voice that can speak Hebrew here? a child alone needs one */
HUB_API.voiced=()=>{if(engine()!=='dev')return true;if(!TTS.voice)loadVoices();return !!TTS.voice};
HUB_API.stickers=id=>{const k=STORE.kids[id||STORE.cur];return k?k.st.stickers.slice():[]};
HUB_API.homeworkDue=id=>{const k=STORE.kids[id||STORE.cur];if(!k)return [];const s=k.st,w=weekDays(),td=today();
  return s.hw.items.map(it=>{const days=new Set(s.hw.log.filter(l=>l.id===it.id&&w.includes(l.d)).map(l=>l.d));
    return {id:it.id,act:it.act,opt:JSON.parse(JSON.stringify(it.opt)),label:hwLabel(it),freq:it.freq||3,doneThisWeek:days.size,doneToday:days.has(td)}})};
/* where the child is in every exercise that has levels, for the shell */
function lvList(s){return Object.keys((s.x||{}).lv||{}).filter(lvMax).map(k=>{const [a,m]=k.split(':'),n=lvOf(k,s);
  return {k,t:((AREAS.find(x=>x.a===a)||{}).t||a)+': '+((MODES[a].find(x=>x[0]===m)||[])[1]||m),n,of:lvMax(k),name:LADDER[k][n-1]}})}
HUB_API.series=id=>{const k=STORE.kids[id||STORE.cur];if(!k)return null;const s=k.st;
  return JSON.parse(JSON.stringify({sessions:s.sess.map(x=>({d:x.d,a:x.a,area:(ACTS[x.a]||{}).t||x.a,l:x.l,p:x.p,t:x.t,hw:!!x.hw})),
    artic:Object.keys(s.artic).map(id=>({sound:SND[id]?SND[id].name:id,lvl:s.artic[id].lvl,h:s.artic[id].h})),
    probe:s.probe||null,errs:(s.errs||[]).slice(-200),sounds:SOUNDS.map(x=>({id:x.id,name:x.name})),hear:((s.x||{}).hear||[]).slice(-60),lv:lvList(s),best:{sustain:(s.x||{}).sus||0,memory:(s.x||{}).memL||0}}))};
