// Genera www/sw.js. Ejecutar después de cada cambio en www para que los celulares reciban la versión nueva.
import fs from 'fs';import crypto from 'crypto';const w=new URL('../www/',import.meta.url);
const files=fs.readdirSync(w).filter(f=>f!=='sw.js'&&!f.startsWith('.')).sort(),x=crypto.createHash('sha256');files.forEach(f=>x.update(f).update(fs.readFileSync(new URL(f,w))));
fs.writeFileSync(new URL('sw.js',w),`const V='dominio-${x.digest('hex').slice(0,12)}',FILES=${JSON.stringify(['./',...files])};
addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>skipWaiting())));
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('dominio-')&&n!==V).map(n=>caches.delete(n)))).then(()=>clients.claim())));
addEventListener('fetch',e=>{if(e.request.method==='GET'&&new URL(e.request.url).origin===location.origin)e.respondWith(caches.open(V).then(c=>c.match(e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)))});
`);console.log('sw.js listo');
