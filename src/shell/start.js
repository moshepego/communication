
/* ============================================================
   Start
   ============================================================ */
/*SHARED*/
loadR();
window.addEventListener('hashchange',route);
makeFrames();
initSite();initKeep();
route();
initAI();initListen();initCloud();
/* the desktop program wakes its ear in the background, so the first press on the microphone answers quickly */
if(EAR.can)setTimeout(()=>{try{earWorker()}catch(e){}},4000);
if(VOICE.can)setTimeout(()=>{try{VOICE.worker()}catch(e){}},800);
