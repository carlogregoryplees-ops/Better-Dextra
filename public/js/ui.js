/* Dextra – Schermopbouw: volledig scherm, bovenbalk, briefingkaart en begroeting.
   Gewoon script (geen module): alles deelt één gemeenschappelijke ruimte, zie index.html. */
/* ---------- widget vergroten tot volledig scherm ---------- */
var F={kind:null,src:null,opt:{},closing:false},FV={};
function srcR(src){var r=src&&document.body.contains(src)?src.getBoundingClientRect():null;if(!r||!r.width)return{top:innerHeight/2-30,left:innerWidth/2-30,width:60,height:60};return r}
function fClip(src){var ok=src&&document.body.contains(src),r=srcR(src),br=ok?getComputedStyle(src).borderTopLeftRadius:"30px",n=parseFloat(br)||0;if(/%$/.test(br))n=Math.min(r.width,r.height)*n/100;
 return "inset("+Math.round(r.top)+"px "+Math.round(innerWidth-r.left-r.width)+"px "+Math.round(innerHeight-r.top-r.height)+"px "+Math.round(r.left)+"px round "+Math.round(n)+"px)"}
var FULL="inset(0px 0px 0px 0px round 0px)";
function openFull(kind,src,opt){if(F.closing)return;if(F.kind){switchFull(kind,src,opt);return}
 closeSheet();var f=$("#full");
 F.kind=kind;F.src=src;F.opt=opt||{};
 if(kind==="chat")hero();
 f.style.transition="none";f.classList.remove("shown");f.style.clipPath=fClip(src);f.style.display="block";
 renderFull();
 src.classList.add("hid");document.body.classList.add("lock");
 void f.offsetWidth;f.style.transition="";
 requestAnimationFrame(function(){f.style.clipPath=FULL;setTimeout(function(){f.classList.add("shown")},80)});
 setTimeout(function(){if(F.kind!==kind)return;if(F.opt.after){var a=F.opt.after;F.opt.after=null;a()}if(kind==="chat"){var i=$("#inp");if(i)i.focus()}},440)}
function closeFull(){if(!F.kind||F.closing)return;closeSheet();F.closing=true;var f=$("#full"),src=F.src,k=F.kind;
 f.classList.remove("shown");
 setTimeout(function(){if(k==="chat")hero();f.style.clipPath=fClip(src)},70);
 setTimeout(function(){f.style.display="none";$("#fin").textContent="";if(src)src.classList.remove("hid");document.body.classList.remove("lock");F.kind=null;F.closing=false;render()},70+430)}
function switchFull(kind,src,opt){if(F.closing)return;closeSheet();var fin=$("#fin");fin.style.opacity="0";
 setTimeout(function(){var was=F.kind;if(F.src)F.src.classList.remove("hid");F.kind=kind;F.src=src||F.src;F.opt=opt||{};F.src.classList.add("hid");if(was==="chat"||kind==="chat")hero();renderFull();fin.style.opacity="";if(F.opt.after){var a=F.opt.after;F.opt.after=null;setTimeout(a,60)}},170)}
function renderFull(){var fin=$("#fin");fin.textContent="";FV[F.kind](fin,F.opt)}
function keepInp(fn){var a=$("#inp"),v=a?a.value:null,foc=a&&document.activeElement===a;fn();var b=$("#inp");if(b&&b!==a&&v!==null){b.value=v;b.style.height="auto";b.style.height=Math.min(b.scrollHeight,180)+"px";if(foc)b.focus()}}
function refreshFull(force){if(!F.kind||F.closing)return;var a=document.activeElement;
 if(!force&&a&&$("#full").contains(a)&&a.id!=="inp"&&/INPUT|TEXTAREA|SELECT/.test(a.tagName))return;
 if(F.kind==="cal"){refreshCal();return}
 keepInp(function(){var b=$("#fin .fbody"),st=b?b.scrollTop:0;renderFull();b=$("#fin .fbody");if(b)b.scrollTop=st});
 var m=$("#fin .msgs");if(m)m.scrollTop=m.scrollHeight}
function closeBtn(){return el("button",{cls:"circ",title:L("Sluiten","Close"),onclick:closeFull},[ic("x")])}
function fbar(title,extra){return el("div",{cls:"fbar"},[el("h1",{text:title})].concat(extra||[]).concat([closeBtn()]))}
function fbody(fin,cls){var b=el("div",{cls:"fbody"}),w=el("div",{cls:"wrap "+(cls||"")});b.appendChild(w);fin.appendChild(b);return w}

/* ---------- bovenbalk ---------- */
function topbar(){var w=$("#wx"),nu=WX.weer&&WX.weer.nu,d0=WX.weer&&WX.weer.dagen&&WX.weer.dagen[0];w.textContent="";
 w.appendChild(el("span",{text:d0?ico(d0):"⛅"}));w.appendChild(el("b",{text:nu&&nu.temp!=null?Math.round(nu.temp)+"°":"–"}));w.appendChild(el("span",{cls:"plc sub",text:S.place}));
 w.title=L("Weer","Weather");$("#searchBtn").title=L("Zoeken","Search");$("#histBtn").title=t("chats");$("#gearBtn").title=t("set");
 var nv=$("#newver");nv.style.display=newVer?"":"none";nv.textContent=L("Nieuwe versie beschikbaar · tik om te verversen","New version available · tap to refresh")}
function labels(){$("#hVault").textContent=L("Spellenkluis","Game vault");$("#hTasks").textContent=t("Taken");$("#hMore").textContent=L("Vandaag en meer","Today and more");
 $("#vAll").textContent=$("#tAll").textContent=L("Alles bekijken ›","See all ›");$("#hint").textContent=L("↓ scroll voor je spellen, taken en meer","↓ scroll for games, tasks and more")}

/* ---------- hero: begroeting en chat ---------- */
function bHour(){return +new Date().toLocaleString("en-GB",{hour:"2-digit",hour12:false,timeZone:"Europe/Brussels"})}
function bToday(){return new Date().toLocaleDateString("en-CA",{timeZone:"Europe/Brussels"})}
function briefNode(k){var g=el("div",{cls:"bl"});
 briefText(k).split("\n").forEach(function(line,i){if(i===0)line=line.replace(/^(Goedemorgen|Goedenavond|Good morning|Good evening) Carlo\.\s*/,"");
  var m=line.match(/^([A-Za-zÀ-ÿ]{3,12}):\s([\s\S]*)$/);
  if(m){g.appendChild(el("b",{text:m[1]}));g.appendChild(el("span",{text:m[2]}))}else if(line.trim())g.appendChild(el("span",{cls:"bx",text:line}))});
 return g}
var BO=null,BOt=null;
function briefDue(){var h=bHour();return h>=6&&h<10&&S.briefSeen!==bToday()}
function briefCard(){var c=el("div",{cls:"bcard"},[
  el("div",{cls:"sub",style:"font-size:13px;letter-spacing:.08em;text-transform:uppercase;margin-bottom:8px",text:L("Ochtendbriefing","Morning briefing")+" · "+new Date().toLocaleDateString(loc(),{weekday:"long",day:"numeric",month:"long",timeZone:"Europe/Brussels"})}),
  el("h2",{text:L("Goedemorgen, Carlo.","Good morning, Carlo.")}),briefNode("m"),
  el("button",{cls:"btn",text:L("Gelezen","Got it"),onclick:closeBrief})]);return c}
function showBrief(){if(BO||!briefDue())return;bk="m";BO=el("div",{id:"bov"},[briefCard()]);document.body.appendChild(BO);
 requestAnimationFrame(function(){requestAnimationFrame(function(){if(BO)BO.classList.add("on")})});
 BOt=setInterval(function(){if(!BO)return;if(S.briefSeen===bToday()){var z=BO;BO=null;clearInterval(BOt);z.remove();return}var c=BO.querySelector(".bcard"),n=briefNode("m"),o=c&&c.querySelector(".bl");if(o&&o.textContent!==n.textContent)c.replaceChild(n,o)},2000)}
function closeBrief(){if(!BO)return;S.briefSeen=bToday();save();clearInterval(BOt);bk="m";try{grid()}catch(e){}
 var o=BO,c=o.querySelector(".bcard"),w=$("#wBrief"),cr=c.getBoundingClientRect(),r=w&&w.getBoundingClientRect();BO=null;
 c.style.transition="transform .6s cubic-bezier(.5,0,.2,1),opacity .6s";
 if(r&&r.top<innerHeight&&r.bottom>0){c.style.transform="translate("+(r.left+r.width/2-cr.left-cr.width/2)+"px,"+(r.top+r.height/2-cr.top-cr.height/2)+"px) scale("+Math.max(.15,Math.min(r.width/cr.width,r.height/cr.height))+")"}
 else c.style.transform="translateY("+Math.round(innerHeight*.6)+"px) scale(.25)";
 c.style.opacity="0";o.classList.remove("on");
 setTimeout(function(){o.remove();var ww=$("#wBrief");if(ww){ww.classList.add("bpulse");setTimeout(function(){ww.classList.remove("bpulse")},1700)}},620)}
function eveLine(){var b=$("#bline");if(!b)return;b.textContent="";var h=bHour();if(h>=20&&h<22)b.appendChild(briefNode("e"))}
function hero(){$("#greet").textContent=greet();eveLine();var ho=holOn(todayK());
 $("#dline").textContent=cap(new Date().toLocaleDateString(loc(),{weekday:"long",day:"numeric",month:"long",timeZone:"Europe/Brussels"}))+(ho?" · "+ho.n:"")+" · "+t("stand")+": "+modeLabel();
 var c=$("#chatCol");c.textContent="";if(F.kind==="chat"&&!F.closing)return;chatBox(c,false)}
