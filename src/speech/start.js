/*SHARED*/

/* ---------- start: always last. The shell asks for the child's data as soon as this world registers ---------- */
loadLocal();hubSync();loadVoices();renderWho();route();initCloud();initTTS();
if(HUB){const n=$('.nl[data-v="kids"]');if(n)n.lastChild.textContent='הגדרות';HUB.register('speak',HUB_API)}
document.getElementById('ttsStop').onclick=()=>hush();
