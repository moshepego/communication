/* ============================================================
   17. Expand the sentence: the child says a little, the adult answers with a little more.
   Hearing one's own sentence returned fuller and correct is one of the best supported ways to grow grammar.
   ============================================================ */
const EX={said:'',out:null};
const EX_SCHEMA={type:'object',additionalProperties:false,required:['echo','items','ask'],properties:{echo:{type:'string'},items:{type:'array',items:{type:'object',additionalProperties:false,required:['how','text'],properties:{how:{type:'string'},text:{type:'string'}}}},ask:{type:'string'}}};
function tabExpand(t){
  t.innerHTML=`<div class="card stack"><h2>להרחיב את המשפט</h2><p class="muted" style="margin:0">הילד אומר משפט קצר, ואתם מחזירים לו אותו קצת יותר מלא. לא מתקנים ולא מבקשים לחזור. פשוט אומרים, בחום, וממשיכים לדבר.</p>
    <div class="row">${listen.ok()?'<button class="btn sun lg" id="exM" type="button">⟦mic⟧ מה הילד אמר</button>':''}<input type="text" id="exT" maxlength="200" placeholder="למשל: כלב רץ" aria-label="מה הילד אמר" style="flex:1 1 220px"></div><p class="small muted" id="exS" role="status" style="margin:0"></p>
    <div class="row"><button class="btn pri lg" id="exG" type="button" ${aiOk()?'':'disabled'}>⟦potted_plant⟧ איך להרחיב?</button>${aiOk()?'':'<span class="small muted">ההצעות צריכות AI. הדוגמאות כאן למטה עובדות תמיד.</span>'}</div><div id="exO" class="stack"></div></div>
    <div class="card stack"><h3>ארבע דרכים להרחיב: "כלב רץ"</h3><div class="agrid" id="exW"></div><p class="small muted" style="margin:0">מוסיפים רק מילה או שתיים. חמש דקות ביום, בזמן משחק או ארוחה, הן זמן מצוין.</p></div>`;
  $('#exT').value=EX.said;$('#exT').oninput=e=>{EX.said=e.target.value};micInto($('#exM'),$('#exT'),$('#exS'),s=>{EX.said=s});
  [['🧱','מַשְׁלִימִים','הַכֶּלֶב רָץ.'],['🎨','מוֹסִיפִים אֵיךְ','הַכֶּלֶב הַגָּדוֹל רָץ מַהֵר.'],['📍','מוֹסִיפִים אֵיפֹה','הַכֶּלֶב רָץ בַּגִּנָּה.'],['🔗','מוֹסִיפִים לָמָּה','הַכֶּלֶב רָץ כִּי הוּא רוֹאֶה כַּדּוּר.']].forEach(([e,h,s])=>{
    const c=el('button','acell');c.type='button';c.innerHTML='<span class="e" aria-hidden="true"></span><small></small><b></b>';$('.e',c).textContent=e;$('small',c).textContent=h;$('b',c).textContent=s;c.onclick=()=>sayIt(s);$('#exW').appendChild(c)});
  const draw=()=>{const O=$('#exO');O.innerHTML='';if(!EX.out)return;const r=EX.out;[{how:'להחזיר נכון',text:r.echo},...r.items].filter(x=>x&&x.text).slice(0,4).forEach(x=>{const d=el('div','row note');d.appendChild(el('span','small muted',x.how));const b=el('b','grow',x.text);b.style.flex='1';b.style.fontSize='1.25rem';d.appendChild(b);btnIn(d,'⟦volume_up⟧','sm',()=>sayIt(x.text)).setAttribute('aria-label','שמיעה');O.appendChild(d)});
    if(r.ask)O.appendChild(el('p',null,'⟦chat_bubble⟧ ואפשר לשאול: '+r.ask))};draw();
  $('#exG').onclick=async()=>{const b=$('#exG');if(LISTEN.s&&LISTEN.s.on){const s=await listen.stop();if(s)EX.said=s}const said=EX.said.trim();if(!said){toast('כתבו מה הילד אמר.');return}busy(b,true,'חושב…');
    try{const r=await aiJSON(`הורה רוצה להרחיב משפט שילד אמר (recast ו־expansion). ${ageLine()}
הילד אמר: "${said}"
echo: אותו משפט, בעברית תקינה ובניקוד מלא, בלי להוסיף תוכן. items: שלוש הרחבות, כל אחת מוסיפה מילה או שתיים בלבד לעומת echo ונשארת קרובה למילים של הילד, בניקוד מלא. how: מה נוסף, עד 3 מילים (למשל: איפה, איך, למה). ask: שאלה פתוחה קצרה אחת להמשך השיחה, בניקוד מלא.`,EX_SCHEMA);
      if(EX.said.trim()===said){EX.out={echo:String(r.echo||''),items:(r.items||[]).slice(0,3).map(x=>({how:String(x.how||'').slice(0,30),text:String(x.text||'').slice(0,160)})),ask:String(r.ask||'').slice(0,160)};if(t.isConnected&&$('#exO'))draw()}}
    catch(e){toast(errText(e),4000)}finally{busy(b,false)}};
}
TOOLS.splice(TOOLS.findIndex(x=>x.id==='together')+1,0,{id:'expand',grp:'practice',g:'g4',ic:'⟦potted_plant⟧',t:'להרחיב את המשפט',d:'הילד אומר "כלב רץ", ואתם מקבלים משפט קצת יותר מלא להחזיר לו. כך השפה גדלה בשיחה רגילה.'});
NO_AI_OK.add('expand');TABFN.expand=tabExpand;
