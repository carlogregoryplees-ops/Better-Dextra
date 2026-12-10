/* Dextra – Weer (en nieuws ophalen) en de kledingtip.
   Gewoon script (geen module): alles deelt één gemeenschappelijke ruimte, zie index.html. */
async function loadWx(){try{var a=await Promise.all([api("/api/weer?place="+S.place),api("/api/regen?place="+S.place)]);WX={weer:a[0],regen:a[1].data,at:new Date().toLocaleTimeString("nl-BE"),place:S.place};AG[3].on=true}catch(e){WX={err:(e&&e.message)||"niet bereikbaar"};AG[3].on=false}var i=$("#inp");if(tab==="Dextra"&&!busy&&(!i||!i.value))render()}
async function loadNews(){return pullNews(true,false)}
async function pullNews(live,quiet){if(!quiet){busy=true;render()}
 try{var r=await api("/api/nieuws"+(live?"?live=1":""));AG[1].on=true;S.news={items:r.items||[],summary:r.summary||"",words:r.words||[],at:r.at||Date.now(),datum:r.datum||""};try{localStorage.setItem("dextra",SJ())}catch(e){}}
 catch(e){AG[1].on=false;if(!quiet)S.news={items:[],summary:"Nieuws-agent: "+((e&&e.message)||"niet bereikbaar"),words:[]}}
 if(!quiet)busy=false;var i=$("#inp");if(!busy&&(!i||!i.value))render()}
function toggle(opts,cur2,fn){return el("div",{cls:"seg"},opts.map(function(o){return el("button",{cls:cur2===o[0]?"on":"",text:o[1],onclick:function(){fn(o[0])}})}))}
function setv(k,v){S[k]=v;save();theme();render()}
var LV=[["LICHT",.5],["MATIG",2.5],["ZWAAR",7.5]],YM=8;
function ry(v,H){return H*(1-Math.sqrt(Math.min(v,YM)/YM))}
function rcls(v){return v<.1?"droog":v<.5?"miezer":v<2.5?"licht":v<7.5?"matig":"zwaar"}
function smooth(p,H){var d="M"+p[0][0]+","+p[0][1],cl=function(y){return Math.min(H,Math.max(0,y))};for(var i=0;i<p.length-1;i++){var p0=p[i-1]||p[i],p1=p[i],p2=p[i+1],p3=p[i+2]||p2;d+="C"+(p1[0]+(p2[0]-p0[0])/6)+","+cl(p1[1]+(p2[1]-p0[1])/6)+","+(p2[0]-(p3[0]-p1[0])/6)+","+cl(p2[1]-(p3[1]-p1[1])/6)+","+p2[0]+","+p2[1]}return d}
function rainSum(d){var nl=S.lang==="nl",f=-1,l=d.length-1,i,mx=0;for(i=0;i<d.length;i++){if(d[i].mmh>=.1&&f<0)f=i;mx=Math.max(mx,d[i].mmh)}if(f<0)return nl?"Droog tot "+d[l].time+".":"Dry until "+d[l].time+".";while(l>=0&&d[l].mmh<.1)l--;return (f===0?(nl?"Het regent nu":"Raining now"):(nl?"Regen vanaf ":"Rain from ")+d[f].time)+(l<d.length-1?(nl?", droog vanaf ":", dry from ")+d[l+1].time:(nl?", nog niet droog aan het einde van de voorspelling":""))+" (max "+mx+" mm/u)."}
function rainChart(d){var W=600,H=150,L=56,n=d.length,bx=function(i){return n>1?i*(W-L)/(n-1):0},ns="http://www.w3.org/2000/svg",wrap=el("div",{style:"margin:10px 0"}),tip=el("div",{cls:"sub",style:"min-height:24px",text:S.lang==="nl"?"Neerslag komende 2 uur in "+S.place+". Tik of beweeg over de grafiek.":"Rain next 2 hours in "+S.place+". Tap or hover the chart."}),s=document.createElementNS(ns,"svg");
 s.setAttribute("viewBox","0 0 "+W+" "+(H+22));s.style.width="100%";s.style.touchAction="pan-y";
 function mk(tag,a,txt){var e=document.createElementNS(ns,tag);for(var k in a)e.setAttribute(k,a[k]);if(txt!=null)e.textContent=txt;s.appendChild(e);return e}
 LV.forEach(function(l){var y=ry(l[1],H);mk("line",{x1:0,x2:W-L,y1:y,y2:y,style:"stroke:var(--line);stroke-dasharray:3 4"});mk("text",{x:W-L+6,y:y+4,"font-size":10,style:"fill:var(--mute)"},l[0])});
 var pts=d.map(function(x,i){return[bx(i),ry(x.mmh,H)]}),ln=smooth(pts,H);
 mk("path",{d:ln+"L"+bx(n-1)+","+H+"L0,"+H+"Z",style:"fill:var(--acc);fill-opacity:.35"});mk("path",{d:ln,style:"fill:none;stroke:var(--acc);stroke-width:2"});
 d.forEach(function(x,i){if(/:(00|30)$/.test(x.time)){mk("line",{x1:bx(i),x2:bx(i),y1:H,y2:H+4,style:"stroke:var(--mute)"});mk("text",{x:bx(i),y:H+16,"font-size":10,"text-anchor":"middle",style:"fill:var(--mute)"},x.time)}});
 mk("line",{x1:0,x2:0,y1:0,y2:H,style:"stroke:var(--acc2);stroke-width:1.5"});mk("text",{x:5,y:12,"font-size":11,style:"fill:var(--acc2)"},"NU");
 var cu=mk("line",{x1:0,x2:0,y1:0,y2:H,style:"stroke:var(--ink);stroke-opacity:.5;display:none"}),dot=mk("circle",{r:4,cx:0,cy:0,style:"fill:var(--acc);display:none"});
 function mv(ev){var r=s.getBoundingClientRect(),t0=ev.touches?ev.touches[0]:ev,px=(t0.clientX-r.left)/r.width*W,i=Math.max(0,Math.min(n-1,Math.round(px/((W-L)/Math.max(1,n-1)))));cu.setAttribute("x1",bx(i));cu.setAttribute("x2",bx(i));cu.style.display="";dot.setAttribute("cx",bx(i));dot.setAttribute("cy",pts[i][1]);dot.style.display="";tip.textContent=d[i].time+": "+d[i].mmh+" mm/u ("+rcls(d[i].mmh)+")"}
 s.addEventListener("mousemove",mv);s.addEventListener("touchmove",mv);s.addEventListener("click",mv);
 wrap.appendChild(s);wrap.appendChild(tip);return wrap}
function ico(d){var r=d.regen||0,z=d.zon||0;return r>=60?"\ud83c\udf27\ufe0f":r>=30?"\ud83c\udf26\ufe0f":z>=60?"\u2600\ufe0f":z>=30?"\u26c5":"\u2601\ufe0f"}
var DX=null;function dragx(e){e.style.cursor="grab";e.addEventListener("mousedown",function(ev){DX={e:e,x:ev.clientX,s:e.scrollLeft};e.style.cursor="grabbing"})}
function hourBlock(){var nl=S.lang==="nl",u=(WX.weer&&WX.weer.uren)||[],box=el("div",{style:"margin-top:10px"});
 if(!u.length)return box;
 if(WX.weer.samenvatting)box.appendChild(el("p",{style:"margin:6px 0;font-weight:500",text:WX.weer.samenvatting}));
 var st=el("div",{cls:"hs",style:"display:flex;gap:6px;overflow-x:auto;padding:4px 0 8px"});dragx(st);box.appendChild(el("div",{cls:"row",style:"justify-content:space-between;margin-top:6px"},[el("span",{cls:"sub",style:"font-size:12px",text:nl?"Per uur":"Hourly"}),el("div",{cls:"row",style:"gap:6px"},[el("button",{cls:"ghost",text:"\u2039",style:"padding:2px 14px",onclick:function(){st.scrollBy({left:-st.clientWidth*.8,behavior:"smooth"})}}),el("button",{cls:"ghost",text:"\u203a",style:"padding:2px 14px",onclick:function(){st.scrollBy({left:st.clientWidth*.8,behavior:"smooth"})}})])]));
 u.slice(0,24).forEach(function(h){st.appendChild(el("div",{cls:"day",style:"min-width:62px;flex:none;text-align:center;padding:8px 4px;min-height:0"+(h.wet?";border-color:var(--acc2)":"")},[el("div",{cls:"sub",style:"font-size:11px",text:(h.dag==="morgen"?(nl?"mo ":"tm "):"")+h.time}),el("div",{style:"font-size:20px",text:h.wet?"\ud83c\udf27\ufe0f":"\u2601\ufe0f"}),el("b",{text:h.temp!=null?Math.round(h.temp)+"\u00b0":"?"}),el("div",{cls:"sub",style:"font-size:11px;min-height:16px",text:h.wet?h.mm+" mm":""})]))});
 box.appendChild(st);
 var bs=(WX.weer.bronnen||[]).map(function(b){return(b.ok?"\u2713 ":"\u2717 ")+b.naam+(b.n?" ("+b.n+" "+(nl?"modellen":"models")+")":"")}).join("   ");
 box.appendChild(el("p",{cls:"sub",style:"font-size:12px;margin:0",text:(nl?"Bronnen: ":"Sources: ")+bs}));
 return box}
function wxCard(){var nl=S.lang==="nl",wk=S.wv==="week",c=el("div",{cls:"card"},[el("div",{cls:"top"},[el("h3",{text:nl?"Weer":"Weather"}),toggle([["dag",nl?"Dag":"Day"],["week","Week"]],wk?"week":"dag",function(v){S.wv=v;save();render()})])]);
 if(WX.err){c.appendChild(el("p",{cls:"sub",text:"Weer-agent: "+WX.err}));return c}
 if(!WX.weer&&!WX.regen){c.appendChild(el("p",{cls:"sub",text:"\u2026"}));return c}
 var dg=(WX.weer&&WX.weer.dagen)||[],nu=WX.weer&&WX.weer.nu,rg=WX.regen,R=function(x){return x==null?"?":Math.round(x)};
 if(!wk){
  var row=el("div",{cls:"row",style:"gap:18px;margin:12px 0 4px;font-size:16px"});
  if(rg&&rg[0]){row.appendChild(el("span",{text:"\ud83d\udd52 "+rg[0].time}));row.appendChild(el("span",{text:"\ud83d\udca7 "+rg[0].mmh+" mm/u"}))}
  if(nu&&nu.temp!=null)row.appendChild(el("span",{text:"\ud83c\udf21\ufe0f "+R(nu.temp)+"\u00b0"+(nu.omschr?" "+nu.omschr.toLowerCase():"")}));
  c.appendChild(row);
  if(dg[0])c.appendChild(el("p",{cls:"sub",style:"margin:4px 0",text:(nl?"Vandaag ":"Today ")+R(dg[0].tmin)+(nl?" tot ":" to ")+R(dg[0].tmax)+"\u00b0, "+(nl?"regenkans ":"rain ")+(dg[0].regen!=null?dg[0].regen+"%":"?")}));
  if(rg&&rg.length){c.appendChild(el("p",{style:"margin:8px 0 0;font-weight:500",text:rainSum(rg)}));c.appendChild(rainChart(rg))}
  c.appendChild(hourBlock());
 }else{
  var gr=el("div",{cls:"row",style:"margin:12px 0;align-items:stretch"});
  dg.forEach(function(d){gr.appendChild(el("div",{cls:"day",style:"min-width:104px;flex:1;text-align:center;padding:10px 6px"},[el("b",{text:dn(d.day)}),el("div",{text:ico(d),style:"font-size:28px;margin:4px 0"}),el("div",{style:"font-weight:500",text:R(d.tmax)+"\u00b0 / "+R(d.tmin)+"\u00b0"}),el("div",{cls:"sub",text:(nl?"regen ":"rain ")+(d.regen!=null?d.regen+"%":"?")}),(d.mmmax!=null&&d.mmmax>0)?el("div",{cls:"sub",text:(d.mmmin||0)+"\u2013"+d.mmmax+" mm"}):null,d.omschr?el("div",{cls:"sub",style:"font-size:11px;margin-top:2px",text:d.omschr}):null]))});
  c.appendChild(gr)}
 var r=(WX.weer&&WX.weer.rapport)||{};
 if(r.summary)c.appendChild(el("p",{style:"margin:10px 0 6px",text:r.summary}));
 if(r.text&&r.text!==r.summary)c.appendChild(el("details",{style:"margin-bottom:10px"},[el("summary",{cls:"sub",text:nl?"Volledig weerbericht":"Full report",style:"cursor:pointer"}),el("p",{cls:"sub",text:r.text,style:"font-size:13px"})]));
 c.appendChild(el("a",{href:"https://www.buienradar.nl/",target:"_blank",rel:"noopener",text:"Bron: Buienradar \u2197",style:"color:var(--acc);font-size:13px"}));return c}
/* ---------- kledingtip: temperatuur bij vertrek en terugkomst ---------- */
function hhm(s){return /^\d\d:\d\d$/.test(s||"")?(+s.slice(0,2))*60+(+s.slice(3)):null}
function m2h(m){m=Math.max(0,Math.min(1439,Math.round(m)));var h=Math.floor(m/60),x=m%60;return(h<10?"0":"")+h+":"+(x<10?"0":"")+x}
function freeDay(k){var d=new Date(k+"T12:00:00").getDay();return d===0||d===6||!!holOn(k)}
function wearTimes(k){var w=S.wear,ev=evOn(k).filter(function(e){return hhm(e.time)!=null});
 if(ev.length){var en=0;ev.forEach(function(e){var a=hhm(e.time),b=hhm(e.end);en=Math.max(en,b!=null&&b>a?b:a+60)});return{dep:hhm(ev[0].time)-(+w.lead||30),ret:en,src:"agenda"}}
 if(!freeDay(k))return{dep:hhm(w.dep)||450,ret:hhm(w.ret)||990,src:"school"};
 return{dep:600,ret:1020,src:"vrij"}}
function feels(t,w){return t!=null&&w!=null&&t<=10&&w>=5?13.12+.6215*t-11.37*Math.pow(w,.16)+.3965*t*Math.pow(w,.16):t}
function wearTip(k){var U=(WX.weer&&WX.weer.uren)||[],day=U.filter(function(u){return u.k&&u.k.slice(0,10)===k&&u.temp!=null});if(!day.length)return null;
 var tm=wearTimes(k),nl=S.lang==="nl",R=Math.round,today=k===todayK(),nm=nowMin();
 function at(m){var h=Math.floor(m/60),b=null;day.forEach(function(u){var d=Math.abs(+u.k.slice(11,13)-h);if(!b||d<b.d)b={u:u,d:d}});return b&&b.d<=2?b.u:null}
 function wetNear(m){var a=Math.floor((m-30)/60),z=Math.floor((m+60)/60);return day.some(function(u){var h=+u.k.slice(11,13);return h>=a&&h<=z&&u.wet})}
 var dep=today&&tm.dep<nm-30?null:at(tm.dep),ret=today&&tm.ret<nm-30?null:at(tm.ret);if(!dep&&!ret)return null;
 var pts=[dep,ret].filter(Boolean),fl=pts.map(function(u){return feels(u.temp,u.w)}),lo=Math.min.apply(null,fl),wind=Math.max.apply(null,pts.map(function(u){return u.w||0}));
 var vrij=tm.src==="vrij",dl=[];
 function one(u,m,first){var f=feels(u.temp,u.w),s=(vrij?L("om ","at ")+m2h(m):(first?L("vertrek ","leaving "):L("terug ","back "))+m2h(m))+" "+R(u.temp)+"°";if(R(f)<=R(u.temp)-2)s+=L(" (voelt als "," (feels like ")+R(f)+"°)";return s}
 if(dep)dl.push(one(dep,tm.dep,true));if(ret)dl.push(one(ret,tm.ret,false));
 var coat=lo<=0?L("winterjas, muts en handschoenen","winter coat, hat and gloves"):lo<=5?L("winterjas","winter coat"):lo<=10?L("warme jas","warm jacket"):lo<=15?L("jas of dikke trui","jacket or thick jumper"):lo<=20?L("licht jasje of trui","light jacket or jumper"):L("t-shirtweer","T-shirt weather");
 var adv=cap(coat),short=[cap(coat)];
 if(dep&&ret&&ret.temp-dep.temp>=6){adv+=L(", met een laag die uit kan: het wordt "+R(ret.temp-dep.temp)+"° warmer",", with a layer you can take off: it gets "+R(ret.temp-dep.temp)+"° warmer");short.push(L("laag die uit kan","removable layer"))}
 else if(dep&&ret&&dep.temp-ret.temp>=6){adv+=L(", en neem iets extra mee voor de terugweg",", and bring something extra for the way back");short.push(L("extra laag voor later","extra layer for later"))}
 var bike=S.wear.mode==="fiets",wd=dep&&wetNear(tm.dep),wr=ret&&wetNear(tm.ret),rain="";
 if(wd||wr){var when=wd&&wr?L("bij vertrek en terugkomst","going and coming back"):wd?L("bij vertrek","when you leave"):L("op de terugweg","on the way back");if(vrij)when=L("vandaag","today");
  rain=L("Regen "+when+": ","Rain "+when+": ")+(bike?L("regenjas en regenbroek.","rain jacket and rain trousers."):L("neem uw regenjas of paraplu mee.","take your rain jacket or umbrella."));short.push(bike?L("☔ regenkledij","☔ rain gear"):L("☔ regenjas","☔ rain jacket"))}
 var wn=wind>=40?(bike?L("Veel wind ("+R(wind)+" km/u): reken op extra fietstijd.","Strong wind ("+R(wind)+" km/h): allow extra cycling time."):L("Veel wind ("+R(wind)+" km/u).","Strong wind ("+R(wind)+" km/h).")):"";
 return{txt:cap(dl.join(", "))+". "+adv+"."+(rain?" "+rain:"")+(wn?" "+wn:""),short:short.join(" · "),src:tm.src}}
function wearLine(k,pre){var w=wearTip(k);return w?(pre||L("Kleding: ","Clothing: "))+w.txt:""}
