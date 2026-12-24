/* the same small helpers for the shell and both worlds: build.py puts this file where a page says SHARED.
   On a phone the exercise comes first: a long introduction folds to two lines, and a choice of many becomes chips. */
function tidyPhone(){
  document.querySelectorAll('.seg:not([data-n])').forEach(s=>{const n=s.querySelectorAll('button').length;if(!n)return;s.dataset.n=n;s.classList.toggle('many',n>3||(s.firstElementChild&&s.lastElementChild.offsetTop>s.firstElementChild.offsetTop+8))});
  const p=document.querySelector('.vh p:not([data-f])');if(!p||!p.offsetHeight)return;p.dataset.f='1';
  if(innerWidth>600||p.offsetHeight<parseFloat(getComputedStyle(p).lineHeight)*2.6)return;
  p.classList.add('fold');const b=document.createElement('button');b.type='button';b.className='more';b.textContent='עוד';b.setAttribute('aria-label','לקרוא את כל ההסבר');p.after(b);
  b.onclick=()=>{p.classList.remove('fold');b.remove()};
}
new MutationObserver(tidyPhone).observe(document.querySelector('#view')||document.querySelector('#main'),{childList:true,subtree:true});
