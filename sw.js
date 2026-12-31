const C='shopnip-v187c',SHELL=['/','/index.html','/boot.js','/native.js','/style.css','/welcome.css','/premium.css','/shops-browse.css','/shop-premium.css','/food.css','/food.js','/hubs.js','/config.js','/app.js','/cats.js','/master-cats.js','/pay.js','/hours-core.js','/hours.js','/uk-gate.js','/src.js','/p2.js','/addr.js','/p3.js','/doorpin.js','/menu.js','/ninja.js','/wallet.js','/p4.js','/p5.js','/p6.js','/p7.js','/p8.js','/voice-parse.js','/assistant.js','/assistant.css','/p16.js','/p22.js','/p25.js','/p26.js','/p28.js','/rewards.js','/p29.js','/p30.js','/social.js','/depts.js','/brands.js','/home.js','/welcome.js','/shops-browse.js','/audit.js','/area.js','/badges.js','/footer.js','/p32.js','/p33.js','/rel.js','/desk.js','/lp.js','/snappy.js','/p0.js','/track.js','/update.js','/offline.html','/manifest.json','/icon-192.png','/favicon.svg','/favicon-32.png','/assets/badges/google-play.png','/assets/badges/app-store.svg'];
const STATIC_RE=/\.(?:js|css|png|jpg|jpeg|webp|svg|woff2|ico|json)$/i;
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(SHELL)))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))));self.clients.claim()});
self.addEventListener('message',e=>{if(e.data&&e.data.type==='SKIP_WAITING')self.skipWaiting()});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);
 if(e.request.method!=='GET'||u.origin!==location.origin)return;
 if(/^\/(sitemap\.xml|robots\.txt|llms\.txt|version\.json|sw\.js)$/.test(u.pathname)){
  e.respondWith(fetch(e.request,{cache:'no-store'}).catch(()=>caches.match(e.request)));
  return;
 }
 if(e.request.mode==='navigate'){e.respondWith(fetch(e.request).catch(()=>caches.match(e.request).then(r=>r||caches.match('/index.html')).then(r=>r||caches.match('/offline.html'))));return}
 if(STATIC_RE.test(u.pathname)){
  e.respondWith(caches.match(e.request).then(cached=>{
   const net=fetch(e.request).then(r=>{if(r.ok){const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp))}return r}).catch(()=>cached);
   return cached||net;
  }));
  return;
 }
 e.respondWith(fetch(e.request).then(r=>{if(r.ok){const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp))}return r}).catch(()=>caches.match(e.request)))});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>{const w=l.find(c=>'focus' in c);if(w){w.navigate&&w.navigate('/orders');return w.focus()}return clients.openWindow('/orders')}))});
