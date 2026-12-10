/* Dextra – Opstarten: alles tekenen, knoppen koppelen, gegevens laden en timers starten. Laadt als laatste..
   Gewoon script (geen module): alles deelt één gemeenschappelijke ruimte, zie index.html. */
/* ---------- alles tekenen ---------- */
function render(){keepInp(function(){document.documentElement.lang=S.lang;topbar();labels();hero();wCal();wMail();wVault();wTasks();grid();if(F.kind)refreshFull()});var hm=$("#chatCol .msgs");if(hm)hm.scrollTop=hm.scrollHeight}
$("#searchBtn").appendChild(ic("search"));$("#histBtn").appendChild(ic("hist"));$("#gearBtn").appendChild(ic("gear"));
$("#gearBtn").onclick=function(){openFull("set",$("#gearBtn"))};
$("#searchBtn").onclick=function(){openFull("search",$("#searchBtn"))};
$("#histBtn").onclick=histSheet;
$("#wx").onclick=function(){openFull("wx",$("#wx"))};
$("#brand").onclick=function(){if(F.kind)closeFull();else window.scrollTo({top:0,behavior:"smooth"})};
$("#newver").onclick=function(){location.reload()};
document.addEventListener("keydown",function(e){if(e.key!=="Escape")return;if($("#memp").classList.contains("open")){$("#memp").classList.remove("open");return}if($("#dictp").classList.contains("open")){$("#dictp").classList.remove("open");return}if(SH){closeSheet();return}if(F.kind==="cal"&&C.mode==="day"){toMonth();return}closeFull()});

try{var ls=localStorage.getItem("dextra");if(ls)merge(JSON.parse(ls))}catch(e){}
fixup();openToday();theme();render();setInterval(theme,6e4);
(async function(){var bt=setTimeout(function(){try{showBrief()}catch(e){}},6000);try{var r=await api("/api/state");if(r&&r.state){if(!r.state.seeded)S.seeded={};merge(r.state);clearTimeout(bt);setTimeout(function(){try{showBrief()}catch(e){}},1500);if(!cur)openToday();try{localStorage.setItem("dextra",SJ())}catch(e){}theme();var ii=$("#inp");if(!busy&&(!ii||!ii.value))render()}}catch(e){}mkGot();track();loadWx();pullNews(false,true);loadMail(false);try{var st=await api("/api/status");if(st.versie&&st.versie!==CV){newVer=st.versie;var i3=$("#inp");if(!busy&&(!i3||!i3.value))render()}}catch(e){}})();
setInterval(loadWx,3e5);setInterval(function(){loadMail(false)},3e5);
setInterval(function(){try{showBrief();var h=bHour(),b=$("#bline");if((h>=20&&h<22)||(b&&b.firstChild))eveLine()}catch(e){}},6e4);setTimeout(function(){try{eveLine()}catch(e){}},5000);
setInterval(function(){pullNews(false,true)},6e5);
document.addEventListener("paste",function(e){var it=e.clipboardData&&e.clipboardData.items;if(!it)return;var got=false;for(var i=0;i<it.length;i++){if(it[i].kind==="file"&&it[i].type.indexOf("image/")===0){var f=it[i].getAsFile();if(f){files.push(f);got=true}}}if(got){e.preventDefault();tab="Dextra";keepRender()}});
document.addEventListener("dragover",function(e){e.preventDefault()});
document.addEventListener("drop",function(e){e.preventDefault();var fl=e.dataTransfer&&e.dataTransfer.files;if(fl&&fl.length){files=files.concat([].slice.call(fl));tab="Dextra";keepRender()}});
document.addEventListener("mousemove",function(ev){if(DX)DX.e.scrollLeft=DX.s-(ev.clientX-DX.x)});
document.addEventListener("mouseup",function(){if(DX){DX.e.style.cursor="grab";DX=null}});
function goLink(u){if(String(u).indexOf("briefing")<0)return;if(briefDue()){showBrief();try{history.replaceState(null,"","/")}catch(e){}return}bk="m";SQ="";render();setTimeout(function(){var w=$("#wBrief");if(!w)return;if(F.kind)switchFull("brief",w);else openFull("brief",w)},400);try{history.replaceState(null,"","/")}catch(e){}}
if(location.search&&location.search.indexOf("open=briefing")>=0)goLink("briefing");
if("serviceWorker" in navigator)navigator.serviceWorker.addEventListener("message",function(e){if(e.data&&e.data.go)goLink(e.data.go)});
(async function(){try{if(localStorage.getItem("dpush")==="1"&&"serviceWorker" in navigator&&typeof Notification!=="undefined"&&Notification.permission==="granted"){var reg=await navigator.serviceWorker.ready,sb=await reg.pushManager.getSubscription();if(sb)await api("/api/push/sub",{method:"POST",body:JSON.stringify({endpoint:sb.endpoint,keys:sb.toJSON().keys})});else await enablePush()}}catch(e){}})();
if("serviceWorker" in navigator)navigator.serviceWorker.register("/sw.js").catch(function(){});
document.addEventListener("visibilitychange",function(){if(!document.hidden)track()});
