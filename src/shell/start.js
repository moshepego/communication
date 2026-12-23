
/* ============================================================
   Start
   ============================================================ */
loadR();
window.addEventListener('hashchange',route);
makeFrames();
route();
initAI();initListen();initCloud();
/* the desktop program wakes its ear in the background, so the first press on the microphone answers quickly */
if(EAR.can)setTimeout(()=>{try{earWorker()}catch(e){}},4000);
