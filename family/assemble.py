from pathlib import Path as P
s=P('work/hub').read_text()
s=s.replace("['speak','read','kids','ai','today','progress']","['speak','read','kids','ai','today','progress','family']").replace("const prev=ROUTE.r;","family.leave();const prev=ROUTE.r;")
s=s.replace("if(ROUTE.r==='home')viewHome(v);","if(ROUTE.r==='family'){if(fresh||v.dataset.family!==R.cur||!v.querySelector('.family')){family.stop();family.draw();v.dataset.family=R.cur}}else if(ROUTE.r==='home')viewHome(v);")
s=s.replace('function removeKid(id){','function removeKid(id){family.remove(id);try{localStorage.removeItem("journey-1-"+id)}catch{}')
s=s.replace('במה מתרגלים היום? בוחרים עולם:', 'אפשר להתחיל ביחד או לבחור עולם לתרגול.')
s=s.replace('<div class="doors">','''<div class="familyRibbon"><div><b>תרגול משפחתי</b><div>${family.homePrompt()}</div></div><a class="btn" href="#/family">בוחרים מטרה ←</a><a class="btn" href="pilot.html">התנסות מודרכת</a><a class="btn" href="journey.html#${encodeURIComponent(R.cur)}">המסע של נוּר</a></div><div class="doors">''')
s=s.replace("loadR();\nwindow.addEventListener('hashchange',route);",P('work/family.js').read_text()+"\nloadR();\nwindow.addEventListener('hashchange',route);")
s=s.replace('</style>',''' .fSelect{display:block;width:100%;font:inherit;padding:12px;border:1px solid #acc3d3;background:white;border-radius:12px;margin-top:5px}.family.fLarge .fStim{font-size:clamp(38px,7vw,74px);line-height:1.9;word-spacing:.24em}.familyRibbon{position:relative;background:#e4fbf3;color:#113c50;border-radius:22px;padding:18px 24px;margin-top:22px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}.familyRibbon b{font-size:1.3rem}.familyRibbon .btn{background:#125c53;color:white;border:0}
.family{max-width:890px;margin:auto;display:grid;gap:20px;line-height:1.6}.family>*{min-width:0}.fGrid{display:grid;grid-template-columns:1fr 1fr;gap:16px}.fGrid article{display:flex;flex-direction:column;gap:12px}.fGrid p{flex:1}.fNote{padding:18px;background:#eef6fc;border-radius:15px}.family summary{font-weight:bold;cursor:pointer}.family progress{width:100%;accent-color:#107860}.fStim{font:bold clamp(32px,5vw,58px)/1.55 Arial;background:#fff2cf;border-radius:25px;padding:30px 10px;text-align:center}.family input{max-width:100%;padding:10px;font:inherit}.family .row{flex-wrap:wrap}
@media(max-width:650px){.fGrid{grid-template-columns:1fr}.family{padding:14px!important}.family h1{font-size:1.6rem}}
@media print{body:has(.family) *{visibility:hidden}.family,.family *{visibility:visible!important}.family{position:absolute;inset:0;display:block;box-shadow:none}.family .noPrint,.family .noPrint *{display:none!important}.fNote{break-inside:avoid}}
</style>''',1)
s=s.replace('<div class="row noPrint"><a href="#/">חזרה לבית</a>', '<div class="row noPrint"><a href="#/">חזרה לבית</a> · <a href="family-kit.zip" download>הורדת התוכנה</a>')
s=s.replace('<div id="hExtra">','<div id="hExtra">')
s=s.replace('initAI();initListen();initCloud();',"""initAI();initListen();initCloud();
document.addEventListener('click',e=>{
 const a=e.target.closest('a[href="#/ai"],a[href^="#/ai/"]')
 if(a&&!sessionStorage.getItem('privacy-read')){
 if(!confirm('חלק מהכלים החכמים משתמשים בשירות חיצוני ועשויים להעביר מידע מהפרופיל ומהתרגול. השתמשו בכינוי והימנעו מפרטים מזהים. להמשיך לכלים?')){e.preventDefault();return}
 sessionStorage.setItem('privacy-read','1')
 }
},true)""")
P('output/index.html').write_text(s)
from zipfile import ZipFile, ZIP_DEFLATED
with ZipFile('output/family-kit.zip','w',ZIP_DEFLATED) as z:
 for f in ['index.html','reading.html']:z.write('output/'+f,f)
 z.write('work/guide.txt','README.txt')
 for f in ['assemble.py','family.js','hub','qa.py','flow.py','status.md','guide.txt']:z.write('work/'+f,'work/'+f)
 z.write('output/reading.html','output/reading.html')

