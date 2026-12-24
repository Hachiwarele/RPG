importScripts('./cache-index.js');

const scope=self.registration.scope;
const prefix='legacy-flame:'+scope+':';
const version=prefix+self.FLAME_CACHE.version;
const INDEX=new URL('index.html',scope).href;
self.addEventListener('install',event=>{
  const assets=self.FLAME_CACHE.assets.map(({path,integrity})=>{
    const url=new URL(path,scope);
    url.searchParams.set('build',self.FLAME_CACHE.version);
    return new Request(url,{cache:'reload',integrity});
  });
  event.waitUntil(caches.open(version).then(cache=>cache.addAll(assets)));
});
self.addEventListener('activate',event=>{
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==version).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
async function rangeResponse(response,range){
  const bytes=await response.arrayBuffer();
  const match=/^bytes=(\d*)-(\d*)$/.exec(range);
  if(!match||!match[1]&&!match[2])return new Response(null,{status:416,headers:{'Content-Range':`bytes */${bytes.byteLength}`}});
  const last=bytes.byteLength-1;
  const start=match[1]?Number(match[1]):Math.max(0,last-Number(match[2])+1);
  const end=match[1]&&match[2]?Math.min(last,Number(match[2])):last;
  if(start>last||end<start)return new Response(null,{status:416,headers:{'Content-Range':`bytes */${bytes.byteLength}`}});
  return new Response(bytes.slice(start,end+1),{status:206,headers:{
    'Content-Range':`bytes ${start}-${end}/${bytes.byteLength}`,
    'Content-Length':String(end-start+1),'Accept-Ranges':'bytes',
    'Content-Type':response.headers.get('Content-Type')??'audio/mpeg',
  }});
}
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET'||!event.request.url.startsWith(scope))return;
  event.respondWith((async()=>{
    const cache=await caches.open(version);
    const match=await cache.match(event.request.mode==='navigate'?INDEX:event.request,{ignoreSearch:true});
    if(match){
      const range=event.request.headers.get('Range');
      return range?rangeResponse(match,range):match;
    }
    return fetch(event.request);
  })());
});
