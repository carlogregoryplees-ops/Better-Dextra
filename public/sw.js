self.addEventListener("install",function(){self.skipWaiting()});
self.addEventListener("activate",function(e){e.waitUntil(self.clients.claim())});
self.addEventListener("fetch",function(e){if(e.request.method!=="GET")return;e.respondWith(fetch(e.request))});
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
