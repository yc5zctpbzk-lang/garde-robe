const C='gr-v16',CDN='https://www.gstatic.com/firebasejs/',V=CDN+'13.5.1/';
const SHELL=['./','index.html','echo.html','manifest.webmanifest','icon-192.png'];
/* On reprend les images déjà en cache dans l'ancienne version : elles restent visibles hors connexion. */
async function keep(c){for(const k of await caches.keys()){if(k===C||!k.startsWith('gr-'))continue;const o=await caches.open(k);
 for(const r of await o.keys()){if(!/\.(jpe?g|png|webp)$/i.test(new URL(r.url).pathname))continue;const x=await o.match(r);if(x)await c.put(r,x)}}}
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(async c=>{await c.addAll(SHELL);await keep(c).catch(()=>{});
 await Promise.all(['app','auth','firestore'].map(x=>c.add(V+'firebase-'+x+'.js').catch(()=>{})))}))});
self.addEventListener('activate',e=>{e.waitUntil(clean().then(()=>self.clients.claim()))});
const hit=r=>caches.open(C).then(c=>c.match(r)),clean=()=>caches.keys().then(k=>Promise.all(k.filter(x=>x!==C&&x.startsWith('gr-')).map(x=>caches.delete(x))));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
 if(r.url.startsWith(CDN)){e.respondWith(hit(r.url).then(m=>m||fetch(r).then(x=>{if(x.ok){const y=x.clone();caches.open(C).then(c=>c.put(r.url,y))}return x})));return}
 /* /__/ = page de connexion Google de Firebase : jamais en cache */
 if(u.origin!==location.origin||u.pathname.startsWith('/__/')||u.pathname.endsWith('/widget.js')||/\.(mp3|mp4)$/.test(u.pathname))return;
 if(r.mode==='navigate'&&u.pathname.endsWith('/echo.html')){e.respondWith(fetch(r).then(x=>{if(x.ok){const y=x.clone();caches.open(C).then(c=>c.put('echo.html',y))}return x}).catch(()=>hit('echo.html')));return}
 if(r.mode==='navigate'){e.waitUntil(clean());e.respondWith(fetch(r).then(x=>{if(x.ok&&!x.redirected&&/\/(index\.html)?$/.test(u.pathname)){const y=x.clone();caches.open(C).then(c=>c.put('index.html',y))}return x}).catch(()=>hit('index.html')));return}
 e.respondWith(hit(r).then(m=>m||fetch(r).then(x=>{if(x.ok){const y=x.clone();caches.open(C).then(c=>c.put(r,y))}return x})))});
