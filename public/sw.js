/* Bestanden van de app (pagina, /js, /css, iconen, manifest): eerst altijd via het netwerk ophalen
   (met controle op een nieuwere versie) en een kopie bewaren. Zo krijgt de iPhone na een wijziging meteen
   de nieuwe code, en opent de app zonder internet met de laatst bewaarde versie. /api/ komt nooit in de cache. */
var CACHE="dextra-app-1";
self.addEventListener("install",function(){self.skipWaiting()});
self.addEventListener("activate",function(e){e.waitUntil(caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return k!==CACHE}).map(function(k){return caches.delete(k)}))}).catch(function(){}).then(function(){return self.clients.claim()}))});
function appFile(req,u){if(u.origin!==self.location.origin||u.pathname.indexOf("/api/")===0)return false;if(req.mode==="navigate")return u.pathname==="/"||u.pathname==="/index.html";return /^\/(js|css)\//.test(u.pathname)||/^\/(manifest\.json|icon[\w-]*\.(png|svg)|apple-touch-icon\.png)$/.test(u.pathname)}
self.addEventListener("fetch",function(e){if(e.request.method!=="GET")return;var req=e.request,u=new URL(req.url);
  if(!appFile(req,u)){e.respondWith(fetch(req));return}
  var nav=req.mode==="navigate",key=nav?"/":req;
  e.respondWith((nav?fetch(req):fetch(req,{cache:"no-cache"})).then(function(r){if(r&&r.ok&&r.type==="basic"){var c=r.clone();caches.open(CACHE).then(function(ca){return ca.put(key,c)}).catch(function(){})}return r}).catch(function(err){return caches.match(key).then(function(m){if(m)return m;throw err})}))});
function wait(ms){return new Promise(function(r){setTimeout(r,ms)})}
self.addEventListener("push",function(e){e.waitUntil((async function(){
  var title="Dextra",body="U heeft een bericht van Dextra.",tag="dextra",url="/",d=null;
  try{d=e.data?e.data.json():null}catch(x){}
  if(d&&d.body){title=d.title||title;body=d.body;tag=d.tag||tag;url=d.url||url}
  else{
    try{
      var s=await self.registration.pushManager.getSubscription();
      if(s){
        var h=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s.endpoint));
        var id=Array.prototype.map.call(new Uint8Array(h),function(b){return("0"+b.toString(16)).slice(-2)}).join("").slice(0,32);
        for(var i=0;i<3;i++){
          var r=await fetch("/api/hu?e="+id,{cache:"no-store"});
          if(r.ok){var j=await r.json();if(j&&j.body){body=j.body;title=j.title||title;tag=j.tag||tag;url=j.url||url;break}}
          await wait(1200);
        }
      }
    }catch(x){}
  }
  await self.registration.showNotification(title,{body:body,tag:tag,icon:"/icon-192.png",badge:"/icon-192.png",data:{url:url}});
})())});
self.addEventListener("notificationclick",function(e){e.notification.close();var url=(e.notification.data&&e.notification.data.url)||"/";e.waitUntil(self.clients.matchAll({type:"window",includeUncontrolled:true}).then(function(cl){for(var i=0;i<cl.length;i++){if("focus" in cl[i]){cl[i].postMessage({go:url});return cl[i].focus()}}return self.clients.openWindow(url)}))});
function ub(s){s=s.replace(/-/g,"+").replace(/_/g,"/");while(s.length%4)s+="=";var r=atob(s),o=new Uint8Array(r.length);for(var i=0;i<r.length;i++)o[i]=r.charCodeAt(i);return o}
self.addEventListener("pushsubscriptionchange",function(e){e.waitUntil((async function(){try{
  var old=e.oldSubscription&&e.oldSubscription.endpoint,sub=e.newSubscription;
  if(!sub){var k=(await (await fetch("/api/push/pubkey",{cache:"no-store"})).json()).key;sub=await self.registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:ub(k)})}
  if(old&&sub)await fetch("/api/push/resub",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({old:old,endpoint:sub.endpoint,keys:sub.toJSON().keys})})
}catch(x){}})())});
