/* ============================================================
   16. What does the child need? Unclear speech, a gesture and the situation -> a few guesses in pictures.
   Every confirmed guess goes to the child's own dictionary, so the next time it is recognized first.
   Works without AI and without internet; the AI adds guesses that fit the situation.
   ============================================================ */
/* id, picture, what the child would say, yes/no question, words that point to it, situations and signs that raise it */
const NEEDS=[
 ['water','💧','אֲנִי רוֹצֶה לִשְׁתּוֹת.','אַתָּה רוֹצֶה לִשְׁתּוֹת?','מים לשתות צמא שתיה מיץ כוס בקבוק','meal out hot'],
 ['food','🍽️','אֲנִי רָעֵב.','אַתָּה רָעֵב?','אוכל לאכול רעב לחם ביס במבה','meal'],
 ['more','➕','אֲנִי רוֹצֶה עוֹד.','אַתָּה רוֹצֶה עוֹד?','עוד עוד-פעם שוב','meal play'],
 ['stop','✋','דַּי, אֲנִי לֹא רוֹצֶה.','אַתָּה לֹא רוֹצֶה?','די לא מספיק תפסיק','cry angry push'],
 ['toilet','🚽','אֲנִי צָרִיךְ לַשֵּׁרוּתִים.','אַתָּה צָרִיךְ לַשֵּׁרוּתִים?','פיפי שירותים נוחיות','move out'],
 ['tired','😴','אֲנִי עָיֵף.','אַתָּה עָיֵף?','עייף לישון מיטה שמיכה מוצץ','sleep cry'],
 ['pain','🤕','כּוֹאֵב לִי.','כּוֹאֵב לְךָ?','כואב איי אוי בטן ראש אוזן שן','cry hold'],
 ['help','🤲','אֲנִי צָרִיךְ עֶזְרָה.','אַתָּה צָרִיךְ עֶזְרָה?','עזרה תעזור תפתח לפתוח קשה','play pull angry'],
 ['father','👨','אֲנִי רוֹצֶה שֶׁאַבָּא יָבוֹא.','אַתָּה רוֹצֶה אֶת אַבָּא?','אבא טאטע','cry pull sleep'],
 ['hug','🤗','אֲנִי רוֹצֶה חִבּוּק.','אַתָּה רוֹצֶה חִבּוּק?','חיבוק ידיים להרים','cry pull sleep'],
 ['play','🧩','אֲנִי רוֹצֶה לְשַׂחֵק.','אַתָּה רוֹצֶה לְשַׂחֵק?','לשחק משחק קוביות כדור','play point'],
 ['out','🌳','אֲנִי רוֹצֶה לָצֵאת הַחוּצָה.','אַתָּה רוֹצֶה לָצֵאת הַחוּצָה?','לצאת החוצה גינה טיול דלת','pull point'],
 ['book','📖','אֲנִי רוֹצֶה סִפּוּר.','אַתָּה רוֹצֶה סִפּוּר?','ספר סיפור לקרוא','sleep play'],
 ['home','🏠','אֲנִי רוֹצֶה הַבַּיְתָה.','אַתָּה רוֹצֶה הַבַּיְתָה?','הביתה בית ללכת','out cheder cry'],
 ['cold','🥶','קַר לִי.','קַר לְךָ?','קר סוודר מעיל','out sleep'],
 ['hot','🥵','חַם לִי.','חַם לְךָ?','חם מזגן מאוורר','out hot'],
 ['noise','🙉','רוֹעֵשׁ לִי.','רוֹעֵשׁ לְךָ מִדַּי?','רעש רועש שקט אוזניים','ears cheder out'],
 ['scared','😨','אֲנִי מְפַחֵד.','אַתָּה מְפַחֵד?','מפחד פחד חושך','cry sleep hold'],
 ['wait','⏳','אֲנִי צָרִיךְ הַפְסָקָה.','אַתָּה צָרִיךְ הַפְסָקָה?','הפסקה רגע לנוח','cheder angry'],
 ['lost','🔎','אֲנִי מְחַפֵּשׂ מַשֶּׁהוּ.','אַתָּה מְחַפֵּשׂ מַשֶּׁהוּ?','איפה חסר נעלם מחפש','point angry']
].map(n=>({id:n[0],e:n[1],say:n[2],q:n[3],w:n[4].split(' '),c:n[5].split(' ')}));
const ND_WHERE=[['meal','🍽️ בארוחה'],['play','🧩 במשחק'],['sleep','🌙 לפני השינה'],['cheder','🏫 בחדר'],['out','🌳 בחוץ'],['hot','☀️ חם היום']];
const ND_SIGN=[['point','👉 מצביע'],['pull','🫴 מושך ביד'],['cry','😢 בוכה'],['angry','😠 כועס'],['push','✋ דוחף'],['hold','🤕 מחזיק מקום בגוף'],['ears','🙉 מכסה אוזניים'],['move','🦶 לא עומד במקום']];
/* sounds that children often swap count as the same: ק/ט, ג/ד, ס/ש/צ, ר/ל/י; weak letters drop */
const softW=w=>plainW(w).replace(/[קכטתגד]/g,'ט').replace(/[סשצז]/g,'ס').replace(/[רלי]/g,'ל').replace(/[בפו]/g,'ב').replace(/[אהעח]/g,'').replace(/(.)\1+/g,'$1');
function soundsLike(a,b){const x=plainW(a),y=plainW(b);if(!x||!y)return 0;if(x===y)return 1;
  const s=softW(a),t=softW(b),soft=s.length>1&&t.length>1?simW(s,t)*.88:0;
  const part=x.length>1&&y.length>2&&(y.startsWith(x)||y.endsWith(x))?.7:0;return Math.max(simW(x,y),soft,part)}
const ND={said:'',where:'',sign:[],out:null,skip:[],busy:false};
const needX=()=>{const k=xk();if(!k.need||!Array.isArray(k.need.dict))k.need={dict:[],log:[]};return k.need};
function dictHits(said){const N=needX(),s=said.trim();if(!s)return [];
  const sc=d=>Math.max(soundsLike(s.replace(/\s+/g,''),d.s.replace(/\s+/g,'')),...s.split(/\s+/).map(w=>soundsLike(w,d.s)*.95));
  return N.dict.map(d=>({d,v:sc(d)})).filter(x=>x.v>=.62).sort((a,b)=>b.v-a.v||b.d.n-a.d.n).map(x=>({e:x.d.e,say:x.d.say,q:x.d.q,why:'כך זה היה בפעם הקודמת',known:true}))}
function ruleHits(said,where,sign){const words=said.trim().split(/\s+/).filter(Boolean),log=needX().log;
  return NEEDS.map(n=>{const snd=words.length?Math.max(...words.flatMap(w=>n.w.map(v=>soundsLike(w,v)))):0;
    let v=snd>=.6?snd*3:0;if(where&&n.c.includes(where))v+=.7;v+=sign.filter(s=>n.c.includes(s)).length*.8;v+=Math.min(.6,log.filter(l=>l.say===n.say).length*.1);
    return {v,x:{e:n.e,say:n.say,q:n.q,why:snd>=.6?'נשמע דומה':where||sign.length?'מתאים למצב':''}}}).filter(r=>r.v>=.6).sort((a,b)=>b.v-a.v).map(r=>r.x)}
const NEED_SCHEMA={type:'object',additionalProperties:false,required:['guesses'],properties:{guesses:{type:'array',items:{type:'object',additionalProperties:false,required:['say','q','e','why'],properties:{say:{type:'string'},q:{type:'string'},e:{type:'string'},why:{type:'string'}}}}}};
function needMerge(...lists){const seen=new Set(ND.skip),out=[];lists.flat().forEach(g=>{const k=plainW(g.say);if(!k||seen.has(k))return;seen.add(k);out.push(g)});return out.slice(0,4)}
async function needGo(t){
  const said=ND.said,kid=R.cur,base=[dictHits(said),ruleHits(said,ND.where,ND.sign)];
  ND.out=needMerge(...base);ND.busy=aiOk();tabNeed(t);if(!aiOk())return;
  const lab=(L,ids)=>L.filter(x=>ids.includes(x[0])).map(x=>x[1].replace(/^\S+\s/,'')).join(', ');
  try{const r=await aiJSON(`ילד שדיבורו לא ברור מנסה לבקש או לומר משהו. עזור למבוגר לנחש למה הוא מתכוון. ${ageLine()}
מה שנשמע (תמלול, אולי משובש או חלקי): "${said.slice(0,200)||'לא נשמעה מילה'}"
המצב: ${lab(ND_WHERE,[ND.where])||'לא צוין'}. סימנים: ${lab(ND_SIGN,ND.sign)||'לא צוינו'}. השעה: ${new Date().getHours()}:00.
${needX().dict.length?'מילים שכבר ידוע מה הילד מתכוון בהן: '+needX().dict.slice(-25).map(d=>`"${d.s}" = ${d.say}`).join('; ')+'\n':''}${ND.skip.length?'כבר נשללו: '+ND.skip.join(', ')+'\n':''}חשוב על החלפות צלילים נפוצות אצל ילדים (ק→ט, ג→ד, ש→ס, ר→ל/י), על השמטת הברות ועל המצב.
guesses: עד 4 ניחושים שונים זה מזה, מהסביר ביותר. say: המשפט הקצר שהילד היה אומר, בלשון זכר ובניקוד מלא. q: שאלת כן או לא קצרה לילד, בניקוד מלא. e: אמוג'י אחד ברור (חפץ, פעולה, ילד או בעל חיים; בלי נשים). why: עד 6 מילים למבוגר, למה זה סביר. בלי אבחון.`,NEED_SCHEMA);
    if(R.cur!==kid||ND.said!==said)return;
    const ai=(r.guesses||[]).filter(g=>g&&g.say).map(g=>({say:String(g.say).slice(0,80),q:String(g.q||'').slice(0,80),e:safeEmoji(g.e),why:String(g.why||'').slice(0,60)}));
    ND.out=needMerge(base[0],ai,base[1])}
  catch(e){toast(errText(e),3500)}
  ND.busy=false;if(ROUTE.r==='ai'&&t.isConnected&&$('#ndG',t))tabNeed(t);
}
function needYes(t,g){
  const N=needX(),s=ND.said.trim().slice(0,40);
  if(s&&plainW(s)!==plainW(g.say)){let d=N.dict.find(x=>plainW(x.s)===plainW(s));if(d&&d.say!==g.say){N.dict.splice(N.dict.indexOf(d),1);d=null}
    if(d)d.n++;else N.dict.push({s,say:g.say,q:g.q||'',e:g.e,n:1});N.dict=N.dict.slice(-150)}
  N.log.push({d:dkey(),say:g.say,e:g.e});N.log=N.log.slice(-400);saveX();
  ND.done=g;ND.out=null;ND.skip=[];tabNeed(t);sayIt(g.say);
}
function tabNeed(t){
  const N=needX(),mic=listen.ok(),D=ND.done,k=curKid();
  t.innerHTML=`<div class="card stack"><h2>מה הילד צריך?</h2><p class="muted" style="margin:0">הילד אומר משהו לא ברור? מקליטים או כותבים מה שמעתם, מסמנים מה קורה, ומקבלים ניחושים בתמונות. כל אישור נשמר במילון של הילד.</p>
    <div class="row">${mic?'<button class="btn sun lg" id="ndM" type="button">⟦mic⟧ להקשיב לילד</button>':''}<input type="text" id="ndT" maxlength="120" placeholder="מה שמעתם? גם חצי מילה, למשל: טו" style="flex:1 1 200px" aria-label="מה שמעתם"></div><p class="small muted" id="ndS" role="status" style="margin:0"></p>
    <div class="chips" id="ndW" role="group" aria-label="איפה">${ND_WHERE.map(x=>`<button type="button" class="chip" data-w="${x[0]}" aria-pressed="${ND.where===x[0]}">${x[1]}</button>`).join('')}</div>
    <div class="chips" id="ndB" role="group" aria-label="מה רואים">${ND_SIGN.map(x=>`<button type="button" class="chip" data-s="${x[0]}" aria-pressed="${ND.sign.includes(x[0])}">${x[1]}</button>`).join('')}</div>
    <div class="row"><button class="btn pri lg" id="ndGo" type="button">⟦auto_awesome⟧ מה הוא רוצה לומר?</button></div><div id="ndG" class="stack"></div></div>
    <div id="ndD"></div>`;
  $('#ndT').value=ND.said;$('#ndT').oninput=e=>{ND.said=e.target.value};
  if(mic)micInto($('#ndM'),$('#ndT'),$('#ndS'),s=>{ND.said=s});
  $$('#ndW .chip').forEach(c=>c.onclick=()=>{ND.where=ND.where===c.dataset.w?'':c.dataset.w;$$('#ndW .chip').forEach(z=>z.setAttribute('aria-pressed',String(z.dataset.w===ND.where)))});
  $$('#ndB .chip').forEach(c=>c.onclick=()=>{const s=c.dataset.s,on=!ND.sign.includes(s);ND.sign=on?ND.sign.concat(s):ND.sign.filter(z=>z!==s);c.setAttribute('aria-pressed',String(on))});
  $('#ndGo').onclick=async()=>{if(LISTEN.s&&LISTEN.s.on){const s=await listen.stop();if(s)ND.said=s}ND.said=ND.said.trim();
    if(!ND.said&&!ND.where&&!ND.sign.length){toast('כתבו מה שמעתם, או סמנו מה קורה.');return}ND.skip=[];ND.done=null;needGo(t)};
  const G=$('#ndG');
  if(ND.out){
    if(ND.out.length){G.appendChild(el('h3',null,'שואלים את הילד, תמונה אחרי תמונה:'));const g=el('div','agrid');G.appendChild(g);
      ND.out.forEach(x=>{const c=el('div','acell nd');c.innerHTML='<button type="button" class="ndq"><span class="e" aria-hidden="true"></span><b></b><small></small></button>';$('.e',c).textContent=x.e;$('b',c).textContent=x.q||x.say;$('small',c).textContent=x.why||'';
        $('button',c).onclick=()=>sayIt(x.q||x.say);btnIn(c,'⟦thumb_up⟧ כן, זה!','sm pri',()=>needYes(t,x));g.appendChild(c)})}
    else if(!ND.busy)G.appendChild(el('p','muted','אין עדיין ניחוש. אפשר לסמן מה קורה, או לכתוב כאן למטה מה הוא רצה, והתוכנה תזכור.'));
    if(ND.busy){const p=el('p','muted');p.innerHTML='<span class="spin" aria-hidden="true"></span> ה-AI מחפש עוד אפשרויות…';G.appendChild(p)}
    else{const r=el('div','row');if(ND.out.length)btnIn(r,'⟦thumb_down⟧ שום דבר מאלה','',()=>{ND.skip=ND.skip.concat(ND.out.map(x=>plainW(x.say)));needGo(t)});
      btnIn(r,'⟦grid_view⟧ ללוח התקשורת','',()=>{location.hash='#/ai/aac'});G.appendChild(r);
      const f=el('div','row');f.innerHTML='<input type="text" id="ndX" maxlength="60" placeholder="מצאתם? כותבים מה הוא רצה, למשל: אֲנִי רוֹצֶה בָּנָנָה" style="flex:1 1 220px" aria-label="מה הוא רצה"><button class="btn" type="button" id="ndXs">לזכור</button>';G.appendChild(f);
      $('#ndXs').onclick=()=>{const v=$('#ndX').value.trim();if(!v){$('#ndX').focus();return}needYes(t,{say:v,q:'',e:'💬'})}}}
  if(D){const b=el('div','note stack');b.innerHTML='<p style="margin:0;font-size:1.5rem"><span class="e"></span> <b></b></p><p class="small" style="margin:0">עונים לבקשה מיד. אחר כך אומרים את המשפט לאט ומחכים רגע. לא חייבים לדרוש חזרה.</p>';$('.e',b).textContent=D.e;$('b',b).textContent=D.say;
    if(D.say===NEEDS.find(n=>n.id==='pain').say)b.appendChild(el('p','small','אם הכאב חזק, נמשך או מדאיג, פונים לרופא.'));
    const r=el('div','row');btnIn(r,'⟦volume_up⟧ שמיעת המשפט','',()=>sayIt(D.say));
    const sp=W.speak.api;if(sp)btnIn(r,'⟦target⟧ לתרגל את המשפט','',()=>{sp.start('custom',{kind:'words',title:'לבקש במילים',words:[{w:D.say.replace(/[.?!]$/,''),e:D.e}]});location.hash='#/speak'});
    btnIn(r,'בקשה חדשה','pri',()=>{ND.said='';ND.sign=[];ND.done=null;tabNeed(t)});b.appendChild(r);G.appendChild(b)}
  if((ND.out||D)&&G.getBoundingClientRect().top>innerHeight*.55)G.scrollIntoView({behavior:'smooth',block:'start'});
  const H=$('#ndD');
  if(N.dict.length||N.log.length){const c=el('div','card stack');c.appendChild(el('h3',null,'⟦import_contacts⟧ המילון של '+(k?k.name:'הילד')));
    const top={};N.log.forEach(l=>{(top[l.say]=top[l.say]||{e:l.e,n:0}).n++});const T=Object.entries(top).sort((a,b)=>b[1].n-a[1].n).slice(0,3);
    if(N.log.length>=3)c.appendChild(el('p',null,'הבקשות הנפוצות: '+T.map(([s,x])=>x.e+' '+s.replace(/\.$/,'')+' ('+x.n+')').join(' · ')+'. כדאי לתרגל אותן ראשונות.'));
    N.dict.slice().reverse().slice(0,30).forEach(d=>{const r=el('div','row nddict');r.appendChild(el('b',null,'"'+d.s+'"'));r.appendChild(el('span','grow','= '+d.e+' '+d.say));const x=btnIn(r,'⟦close⟧','sm',()=>{N.dict.splice(N.dict.indexOf(d),1);saveX();tabNeed(t)});if(x&&x.setAttribute)x.setAttribute('aria-label','מחיקה: '+d.s);c.appendChild(r)});
    H.appendChild(c)}
}
TOOLS.splice(TOOLS.findIndex(x=>x.id==='aac'),0,{id:'need',grp:'aids',g:'g3',ic:'⟦volunteer_activism⟧',t:'מה הילד צריך?',d:'הילד אמר משהו לא ברור? התוכנה מנחשת בתמונות למה הוא מתכוון, ולומדת את המילים שלו.'});
NO_AI_OK.add('need');TABFN.need=tabNeed;
