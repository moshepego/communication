from pathlib import Path as P
from zipfile import ZipFile,ZIP_DEFLATED
f=P('output/pilot.html').read_text()
s=f[:f.index('<main>')].replace('התנסות משפחתית','סיכום למנחה')+'''<main><section><h1>סיכום למנחה</h1><p>בחרו רק קובצי JSON שנמסרו בהסכמה. בחרו קובץ אחד לכל התנסות. העיבוד מתבצע בדפדפן בלבד. בחירה חדשה מחליפה את הדוח הקודם.</p><div class="controls"><label>קובצי התנסות<input type="file" style="width:100%;height:auto" accept=".json" multiple></label></div><div id="out" role="status"></div></section></main><script>
'''+f[f.index('const pairs='):f.index('let state=')]+'''
let batch=0
document.querySelector('input').onchange=async e=>{
 const run=++batch,files=[...e.target.files],out=document.querySelector('#out')
 out.textContent='קוראים את הקבצים…'
 let valid=[],duplicates=0,seen=new Set()
 for(const file of files){
  try{
   if(file.size>30000)continue
   const x=JSON.parse(await file.text())
   if(x.version!=='pilot-1'||x.mode!=='התנסות'||![0,1].includes(x.group)||!Array.isArray(x.items)||x.items.length>12||x.completed!==(x.items.length===12))continue
   if(!x.items.every((a,i)=>a.round===(i<6?1:2)&&a.word===pairs[i%6][i<6?x.group:1-x.group]&&outcomes.includes(a.result)))continue
   if(!Array.isArray(x.feedback)||x.feedback.length!==3||!x.feedback.every((a,i)=>a[0]===feedback[i][0]&&[...feedback[i].slice(1),'ללא תשובה'].includes(a[1])))continue
   const sig=JSON.stringify([x.group,x.items.map(a=>a.result),x.feedback.map(a=>a[1])])
   if(seen.has(sig))duplicates++
   seen.add(sig);valid.push(x)
  }catch{}
 }
 if(run!==batch)return
 const complete=valid.filter(x=>x.completed).length
 out.innerHTML='<h2>סבבים שהסתיימו במלואם · '+complete+' מתוך '+valid.length+'</h2><p>סיום מוקדם · '+(valid.length-complete)+' | קבצים שנפסלו · '+(files.length-valid.length)+'</p>'+
 (duplicates?'<p class="note">נמצאו '+duplicates+' דוחות עם תשובות זהות לדוח אחר. כולם נספרו. ודאו שלא בחרתם עותקים כפולים.</p>':'')+
 feedback.map(([q,...opts],i)=>'<h2>'+q+'</h2><p>'+[...opts,'ללא תשובה'].map(o=>o+' · '+valid.filter(x=>x.feedback[i][1]===o).length).join('<br>')+'</p>').join('')+
 [1,2].map(r=>'<h2>סבב '+r+' · סימונים</h2><p>'+outcomes.map(o=>o+' · '+valid.flatMap(x=>x.items).filter(a=>a.round===r&&a.result===o).length).join(' / ')+'</p>').join('')+
 '<p>הסיכום כולל רק קבצים שנבחרו. התנסות שננטשה ללא ייצוא אינה נספרת. אין להסיק מכאן שיעור הצלחה טיפולי.</p><button onclick="print()">הדפסת דוח</button>'
}
</script></html>'''
P('output/summary.html').write_text(s)
for name,files in [('pilot-kit',['pilot.html','summary.html','pilot-guide.txt']),('family-kit',['index.html','pilot.html','summary.html','pilot-guide.txt','reading.html'])]:
 if name=='family-kit':
  with ZipFile('output/family-kit.zip') as z:old={x:z.read(x) for x in z.namelist() if x not in files}
 else:old={}
 with ZipFile('output/'+name+'.zip','w',ZIP_DEFLATED) as z:
  for x in files:z.write('output/'+x,x)
  for x,v in old.items():z.writestr(x,v)
