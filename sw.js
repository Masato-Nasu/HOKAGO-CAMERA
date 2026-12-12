const CACHE_NAME='hokago-camera-v17-security1';
const scope=new URL(self.registration.scope),root=scope.href;
const assets=['./','./manifest.webmanifest','./icon-192.png','./icon-512.png','./apple-touch-icon.png','./favicon-32.png'].map(p=>new URL(p,scope).href);
const allowed=new Set(assets);
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(CACHE_NAME);
 for(const url of assets){
  const res=await fetch(new Request(url,{cache:'reload',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer'}));
  if(!res.ok||res.redirected||((res.headers.get('content-type')||'').includes('text/html')!==(url===root)))throw Error('Public app asset unavailable');
  await cache.put(url,res);
 }
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith('hokago-camera-')&&key!==CACHE_NAME)await caches.delete(key);
})()));
self.addEventListener('fetch',e=>{
 const req=e.request,url=new URL(req.url);
 if(req.method!=='GET'||req.headers.has('Authorization')||url.origin!==scope.origin)return;
 if(req.mode==='navigate'){
  if(url.pathname!==scope.pathname&&url.pathname!==new URL('index.html',scope).pathname)return;
  e.respondWith((async()=>{try{return await fetch(req,{cache:'no-store'})}catch{return (await(await caches.open(CACHE_NAME)).match(root))||Response.error()}})());return;
 }
 if(!allowed.has(url.href))return;
 e.respondWith((async()=>{const cache=await caches.open(CACHE_NAME);return (await cache.match(url.href))||fetch(req)})());
});
