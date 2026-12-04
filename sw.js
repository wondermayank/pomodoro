const C='lofi-v12',F=['./','index.html','offline.html','download.html','terms.html','privacy.html','wheel.html','manifest.json','icon.png','icon-192.png'],
M=[...['paper','book','laptopbooks','laptop','ready','break','rest','nap'].flatMap(n=>['videos/'+n+'.mp4','videos/'+n+'.jpg']),
 ...['angry','blush','cheer','cry','excited','flirty','hello','idea','sleep','smile','type','wave','zzz'].map(n=>'sticker/tiny-'+n+'.webp')];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>Promise.all([c.addAll(F),...M.map(u=>c.add(u).catch(()=>{}))])))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>clients.claim())));
async function media(r){const c=await caches.open(C);let m=await c.match(r.url);
 if(!m){m=await fetch(r.url);if(m.ok)await c.put(r.url,m.clone())}
 const rg=r.headers.get('range');if(!rg||m.status!==200)return m;
 const b=await m.blob(),[s,e]=rg.replace('bytes=','').split('-'),st=+s,en=e?+e:b.size-1;
 return new Response(b.slice(st,en+1),{status:206,headers:{'Content-Type':m.headers.get('Content-Type')||'video/mp4','Content-Range':`bytes ${st}-${en}/${b.size}`,'Content-Length':en-st+1}})}
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);
 if(r.method!=='GET'||u.origin!==location.origin||u.pathname.startsWith('/apk/'))return;
 if(u.pathname.includes('/videos/')){e.respondWith(media(r).catch(()=>caches.match(r.url)));return}
 e.respondWith(fetch(r).then(x=>{const k=x.clone();caches.open(C).then(c=>c.put(r,k));return x}).catch(()=>caches.match(r,{ignoreSearch:true})))});
