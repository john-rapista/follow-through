/* One offline helper for all three apps. Newest version first, saved copy when offline or slow, pictures from the saved copy. */
const C='ft-suite-50',PICS='ft-suite-pics-1';
const F=['./','index.html','app.css','core.js','app.js','ideas.js','family.css','family.js','motion.js','sync.js','discover.js','look.js','lock.js','open.js','draft.js','remind.js','widgets.js','badge-96.png','text.woff2','loaded.html','library.js','foods.js','howto.json','money.html','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png','t0.webp','t1.webp','t2.webp','t3.webp','t4.webp'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(u=>new Request(u,{cache:'reload'})))))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('ft-suite-')&&x!==C&&x!==PICS).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==location.origin)return;
 if(/\/d\d+\.webp$/.test(u.pathname))return e.respondWith(caches.open(PICS).then(async c=>{const h=await c.match(r);if(h)return h;const n=await fetch(r);if(n.ok)c.put(r,n.clone());return n}));
 e.respondWith((async()=>{const c=await caches.open(C),old=await c.match(r,{ignoreSearch:true});
  const net=fetch(r.url,{cache:'no-cache'}).then(x=>{if(x.ok)c.put(r,x.clone());return x});
  if(!old)return net;net.catch(()=>{});
  return Promise.race([net.catch(()=>old),new Promise(k=>setTimeout(()=>k(old),2500))])})())});

/* reminders */
self.addEventListener('push',e=>{let m={};try{m=e.data.json()}catch(x){}e.waitUntil(self.registration.showNotification(m.title||'Janus',{body:m.body||'',icon:'icon-192.png',badge:'badge-96.png',tag:m.key||'ft',silent:false,data:{url:m.url||'./'}}))});
self.addEventListener('notificationclick',e=>{e.notification.close();const u=new URL(e.notification.data&&e.notification.data.url||'./',self.registration.scope).href;if(!u.startsWith(self.registration.scope))return;
 e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(async l=>{const c=l.find(x=>x.url.startsWith(self.registration.scope));if(c){try{await c.focus();const n=await c.navigate(u);if(n)return}catch(x){}}return self.clients.openWindow(u)}))});
