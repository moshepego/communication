// The site without a connection. The page always comes fresh from the net when there is one;
// the saved copy is used only when the net does not answer. Fonts never change, so they come from the copy.
const NAME='medabrim-korim-1',PAGE='./',FILES=[PAGE,'manifest.webmanifest','icons/icon-192.png','icons/icon-512.png'];
const FONT=/^https:\/\/fonts\.(googleapis|gstatic)\.com\//;
const font=async u=>{const c=await caches.open(NAME),h=await c.match(u);if(h)return h;const r=await fetch(u,{mode:'cors',credentials:'omit'});if(r.ok)await c.put(u,r.clone());return r};
self.addEventListener('install',e=>e.waitUntil(caches.open(NAME).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('medabrim-korim-')&&k!==NAME)await caches.delete(k);await self.clients.claim()})()));
self.addEventListener('message',e=>{if(e.data&&Array.isArray(e.data.keep))e.waitUntil(Promise.all(e.data.keep.filter(u=>FONT.test(u)).map(u=>font(u).catch(()=>{}))))});
self.addEventListener('fetch',e=>{
  const q=e.request;if(q.method!=='GET')return;
  if(FONT.test(q.url)){e.respondWith(font(q.url));return}
  const u=new URL(q.url);if(u.origin!==location.origin)return;
  const home=new URL(PAGE,self.registration.scope).pathname,main=u.pathname===home||u.pathname===home+'index.html';
  if(!main&&!FILES.some(f=>new URL(f,self.registration.scope).pathname===u.pathname))return;
  const key=main?PAGE:q.url;
  e.respondWith((async()=>{
    const c=await caches.open(NAME),net=fetch(q).then(async r=>{if(r.ok)await c.put(key,r.clone());return r});
    e.waitUntil(net.catch(()=>{}));
    const old=await c.match(key);if(!old)return net;
    /* a weak connection must not keep a child waiting: after four seconds, the saved copy */
    return Promise.race([net.then(r=>r.ok?r:old,()=>old),new Promise(r=>setTimeout(()=>r(old),4000))]);
  })());
});
