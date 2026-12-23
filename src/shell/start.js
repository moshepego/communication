
/* ============================================================
   Start
   ============================================================ */
loadR();
window.addEventListener('hashchange',route);
makeFrames();
route();
initAI();initListen();initCloud();
