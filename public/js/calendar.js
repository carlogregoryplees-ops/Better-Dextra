/* Dextra – Agenda: kalenderwidget en kalender in iPhone-stijl.
   Gewoon script (geen module): alles deelt één gemeenschappelijke ruimte, zie index.html. */
/* ---------- kalenderwidget ---------- */
function wCal(){var w=$("#wCal");w.textContent="";var n=new Date(),td=iso(n);
 w.appendChild(el("div",{cls:"wlab"},[ic("cal"),el("span",{text:mName(n)+" "+n.getFullYear()})]));
 w.appendChild(el("div",{cls:"expand"},[ic("grow")]));
 w.appendChild(el("div",{cls:"cw-top"},[el("span",{cls:"cw-big",text:String(n.getDate())}),el("span",{cls:"cw-wd",text:df(td,{weekday:"long"})})]));
 var g=el("div",{cls:"mg"});WDN().forEach(function(d){g.appendChild(el("div",{cls:"h",text:d.charAt(0).toUpperCase()}))});
 var first=new Date(n.getFullYear(),n.getMonth(),1,12),o=(first.getDay()+6)%7,start=addD(first,-o),cnt=Math.ceil((o+new Date(n.getFullYear(),n.getMonth()+1,0).getDate())/7)*7;
 for(var i=0;i<cnt;i++)(function(d){var k=iso(d),ho=holOn(k),c=el("div",{cls:"d"+(k===td?" t":"")+(d.getMonth()!==n.getMonth()?" o":"")+(ho&&ho.v?" v":""),title:df(k,{weekday:"long",day:"numeric",month:"long"})+(ho?" · "+ho.n:"")},[el("span",{text:String(d.getDate())})]);
  if(evOn(k).length)c.appendChild(el("i"));c.addEventListener("click",function(e){e.stopPropagation();openFull("cal",w,{day:k})});g.appendChild(c)})(addD(start,i));
 w.appendChild(g);
 var nm=nowMin(),up=evOn(td).filter(function(e){var s=mins(e.time);return s==null||(mins(e.end)||s+60)>=nm}),tm=false;if(!up.length){up=evOn(iso(addD(n,1)));tm=true}
 var ev=el("div",{cls:"cw-ev"});
 if(!up.length)ev.appendChild(el("div",{cls:"sub",style:"font-size:13px",text:L("Niets meer gepland","Nothing else planned")}));
 up.slice(0,3).forEach(function(e){ev.appendChild(el("div",{cls:"evl"+(e.rid?" rec":"")},[el("b"),el("div",{style:"min-width:0"},[el("div",{cls:"tt",text:e.title}),el("small",{text:(tm?L("Morgen","Tomorrow")+" · ":"")+(e.time?e.time+(e.end?" – "+e.end:""):L("hele dag","all day"))})])]))});
 w.appendChild(ev);w.onclick=function(){openFull("cal",w)}}

/* ---------- KALENDER in iPhone-stijl ---------- */
var C={vm:null,sel:null,mode:"month"},HH=56;
FV.cal=function(fin,opt){C.sel=opt.day||todayK();var sd=pd(C.sel);C.vm=new Date(sd.getFullYear(),sd.getMonth(),1,12);var st=el("div",{cls:"stage",id:"stage"});fin.appendChild(st);
 if(opt.day){C.mode="day";st.appendChild(dayLayer());setTimeout(scrollTl,30)}else{C.mode="month";st.appendChild(monthLayer())}}
function monthLayer(){var Ly=el("div",{cls:"layer",id:"monthL"}),vm=C.vm,td=todayK();
 Ly.appendChild(el("div",{cls:"fbar",style:"padding-bottom:4px"},[el("div",{style:"flex:1"}),el("button",{cls:"link",onclick:function(){var n=new Date();C.vm=new Date(n.getFullYear(),n.getMonth(),1,12);C.sel=td;swapMonth(0)}},[document.createTextNode(L("Vandaag","Today"))]),el("button",{cls:"circ",title:L("Nieuwe activiteit","New event"),onclick:function(){addSheet(C.sel)}},[ic("plus")]),closeBtn()]));
 Ly.appendChild(el("div",{cls:"mhead"},[el("h1",{},[el("span",{text:mName(vm)}),document.createTextNode(" "+vm.getFullYear())]),
  el("button",{cls:"circ",title:L("Vorige maand","Previous month"),onclick:function(){C.vm=new Date(vm.getFullYear(),vm.getMonth()-1,1,12);swapMonth(-1)}},[ic("back")]),
  el("button",{cls:"circ r",title:L("Volgende maand","Next month"),onclick:function(){C.vm=new Date(vm.getFullYear(),vm.getMonth()+1,1,12);swapMonth(1)}},[ic("back")])]));
 Ly.appendChild(el("div",{cls:"wdr"},WDN().map(function(d){return el("div",{text:d})})));
 var g=el("div",{cls:"mgrid"}),o=(vm.getDay()+6)%7,start=addD(vm,-o),cnt=Math.ceil((o+new Date(vm.getFullYear(),vm.getMonth()+1,0).getDate())/7)*7;
 for(var i=0;i<cnt;i++)(function(d){var k=iso(d),l=allOn(k),wd=d.getDay(),c=el("div",{cls:"mc"+(k===td?" t":"")+(k===C.sel?" s":"")+(d.getMonth()!==vm.getMonth()?" o":"")+(wd===0||wd===6?" we":""),"data-k":k},[el("div",{cls:"nm",text:String(d.getDate())})]);
  var dots=el("div",{cls:"dots2"});l.slice(0,3).forEach(function(e){dots.appendChild(el("i",{cls:e.hol?"h":""}))});c.appendChild(dots);
  var pl=el("div",{cls:"pills"});l.slice(0,3).forEach(function(e){pl.appendChild(el("div",{cls:"pl"+(e.hol?" h":""),text:(e.time?e.time+" ":"")+e.title}))});if(l.length>3)pl.appendChild(el("div",{cls:"sub",style:"font-size:11px;padding-left:4px",text:"+"+(l.length-3)+L(" meer"," more")}));c.appendChild(pl);
  c.addEventListener("click",function(){toDay(k,c)});g.appendChild(c)})(addD(start,i));
 Ly.appendChild(g);
 var sx=null;g.addEventListener("touchstart",function(e){sx=e.touches[0].clientX},{passive:true});
 g.addEventListener("touchend",function(e){if(sx==null)return;var dx=e.changedTouches[0].clientX-sx;sx=null;if(Math.abs(dx)>60){C.vm=new Date(vm.getFullYear(),vm.getMonth()+(dx<0?1:-1),1,12);swapMonth(dx<0?1:-1)}});
 return Ly}
function swapMonth(dir){var st=$("#stage"),old=$("#monthL"),n=monthLayer();if(!st)return;
 n.style.transition="none";n.style.transform="translateX("+(dir*30)+"px)";n.style.opacity="0";st.appendChild(n);
 if(old){old.removeAttribute("id");old.style.opacity="0";old.style.transform="translateX("+(-dir*30)+"px)";setTimeout(function(){old.remove()},350)}
 void n.offsetWidth;n.style.transition="";n.style.transform="";n.style.opacity=""}
function toDay(k,cell){var st=$("#stage"),m=$("#monthL"),sr=st.getBoundingClientRect(),cr=cell.getBoundingClientRect();
 C.sel=k;C.mode="day";cell.classList.add("pressed");var org=(cr.left-sr.left+cr.width/2)+"px "+(cr.top-sr.top+cr.height/2)+"px";
 m.style.transformOrigin=org;m.removeAttribute("id");var d=dayLayer();d.classList.add("enter");d.style.transformOrigin=org;st.appendChild(d);scrollTl();
 void d.offsetWidth;m.classList.add("zoom");d.classList.remove("enter");setTimeout(function(){m.remove()},470)}
function toMonth(){var st=$("#stage"),d=$("#dayL"),sel=pd(C.sel);if(!st||!d)return;C.vm=new Date(sel.getFullYear(),sel.getMonth(),1,12);C.mode="month";
 d.removeAttribute("id");var m=monthLayer();m.style.transition="none";st.insertBefore(m,d);
 var cell=m.querySelector('[data-k="'+C.sel+'"]'),sr=st.getBoundingClientRect();
 if(cell){var cr=cell.getBoundingClientRect(),org=(cr.left-sr.left+cr.width/2)+"px "+(cr.top-sr.top+cr.height/2)+"px";m.style.transformOrigin=org;d.style.transformOrigin=org}
 m.classList.add("zoom");void m.offsetWidth;m.style.transition="";d.classList.add("enter");m.classList.remove("zoom");setTimeout(function(){d.remove()},470)}
function dayLayer(){var Ly=el("div",{cls:"layer",id:"dayL"}),k=C.sel,sd=pd(k),td=todayK();
 Ly.appendChild(el("div",{cls:"fbar",style:"padding-bottom:6px"},[el("button",{cls:"link",onclick:toMonth},[ic("back"),document.createTextNode(mName(sd))]),el("div",{style:"flex:1"}),
  k!==td?el("button",{cls:"link",onclick:function(){setDay(td)}},[document.createTextNode(L("Vandaag","Today"))]):null,
  el("button",{cls:"circ",title:L("Nieuwe activiteit","New event"),onclick:function(){addSheet(C.sel)}},[ic("plus")]),closeBtn()]));
 var mon=addD(sd,-((sd.getDay()+6)%7)),ws=el("div",{cls:"ws"});
 ws.appendChild(el("div"));WDN().forEach(function(d){ws.appendChild(el("div",{cls:"wd",text:d}))});ws.appendChild(el("div"));
 ws.appendChild(el("button",{cls:"arr",text:"‹",title:L("Vorige week","Previous week"),onclick:function(){setDay(iso(addD(sd,-7)))}}));
 for(var i=0;i<7;i++)(function(d){var dk=iso(d),l=allOn(dk),c=el("div",{cls:"c"+(dk===td?" t":"")+(dk===k?" s":"")},[el("div",{cls:"wn",text:String(d.getDate())}),el("div",{cls:"dt",style:l.length?"background:"+(l.some(function(e){return!e.hol})?"var(--acc)":"var(--acc2)"):""})]);
  c.addEventListener("click",function(){setDay(dk)});ws.appendChild(c)})(addD(mon,i));
 ws.appendChild(el("button",{cls:"arr",text:"›",title:L("Volgende week","Next week"),onclick:function(){setDay(iso(addD(sd,7)))}}));
 Ly.appendChild(ws);
 var all=allOn(k),timed=all.filter(function(e){return!e.hol&&mins(e.time)!=null}),untimed=all.filter(function(e){return e.hol||mins(e.time)==null});
 Ly.appendChild(el("div",{cls:"dtitle"},[document.createTextNode(df(k,{weekday:"long",day:"numeric",month:"long",year:"numeric"})),all.length?el("span",{cls:"sub",style:"font-weight:400",text:"· "+all.length+" "+(all.length===1?"item":"items")}):null]));
 if(untimed.length){var ad=el("div",{cls:"allday"});untimed.forEach(function(e){ad.appendChild(el("div",{cls:"pl"+(e.hol?" h":""),text:(e.hol?(e.v?"🌴 ":"🎉 "):"☀ ")+e.title,onclick:function(){evSheet(e)}}))});Ly.appendChild(ad)}
 var tl=el("div",{cls:"tl",id:"tl"}),inn=el("div",{cls:"tlin",style:"height:"+(24*HH)+"px"});
 for(var hr=0;hr<24;hr++)inn.appendChild(el("div",{cls:"hr",style:"top:"+hr*HH+"px"},[el("span",{text:(hr<10?"0":"")+hr+":00"})]));
 var lay=timed.map(function(e){var s=mins(e.time),en=mins(e.end);if(en==null||en<=s)en=s+60;return{e:e,s:s,en:Math.min(en,1440)}});
 layout(lay).forEach(function(o){var top=o.s/60*HH,ht=Math.max(24,(o.en-o.s)/60*HH-2),wp=100/o.n;
  inn.appendChild(el("div",{cls:"blk"+(o.e.rid?" rec":""),style:"top:"+top+"px;height:"+ht+"px;left:calc("+(o.col*wp)+"% + 2px);width:calc("+wp+"% - 6px)",onclick:function(){evSheet(o.e)}},[el("b",{text:o.e.title}),ht>40?el("small",{text:o.e.time+(o.e.end?" – "+o.e.end:"")+(o.e.place?" · "+o.e.place:"")+(o.e.rid?" · ↻":"")}):null]))});
 if(k===td)inn.appendChild(el("div",{cls:"now",style:"top:"+(nowMin()/60*HH)+"px"}));
 if(!all.length)tl.appendChild(el("div",{cls:"emptyc",text:L("Niets gepland 🌿","Nothing planned 🌿")}));
 tl.appendChild(inn);Ly.appendChild(tl);
 var sx=null;tl.addEventListener("touchstart",function(e){sx=e.touches[0].clientX},{passive:true});
 tl.addEventListener("touchend",function(e){if(sx==null)return;var dx=e.changedTouches[0].clientX-sx;sx=null;if(Math.abs(dx)>70)setDay(iso(addD(sd,dx<0?1:-1)))});
 return Ly}
function layout(a){a.sort(function(x,y){return x.s-y.s});var cl=[],ends=[],cEnd=-1;
 function flush(){var n=1;cl.forEach(function(o){n=Math.max(n,o.col+1)});cl.forEach(function(o){o.n=n});cl=[];ends=[]}
 a.forEach(function(o){if(cl.length&&o.s>=cEnd){flush();cEnd=-1}var c=-1;for(var i=0;i<ends.length;i++)if(ends[i]<=o.s){c=i;break}if(c<0){c=ends.length;ends.push(o.en)}else ends[c]=o.en;o.col=c;cl.push(o);cEnd=Math.max(cEnd,o.en)});
 if(cl.length)flush();return a}
function scrollTl(){var tl=$("#tl");if(!tl)return;var l=evOn(C.sel).filter(function(e){return mins(e.time)!=null}),f=l.length?mins(l[0].time)/60-1:7.5;if(C.sel===todayK())f=Math.min(f,new Date().getHours()-1.5);tl.scrollTop=Math.max(0,f)*HH}
function setDay(k){if(C.mode!=="day")return;var st=$("#stage"),old=$("#dayL"),dir=k>C.sel?1:-1;C.sel=k;var n;if(old)old.removeAttribute("id");n=dayLayer();
 n.style.transition="none";n.style.opacity="0";n.style.transform="translateX("+(dir*24)+"px)";st.appendChild(n);scrollTl();
 if(old){old.style.opacity="0";setTimeout(function(){old.remove()},300)}
 void n.offsetWidth;n.style.transition="";n.style.opacity="";n.style.transform=""}
function refreshCal(){var st=$("#stage");if(!st)return;var cur0=C.mode==="day"?$("#dayL"):$("#monthL");if(!cur0)return;var tl=$("#tl"),keep=tl?tl.scrollTop:0;cur0.removeAttribute("id");
 var n=C.mode==="day"?dayLayer():monthLayer();n.style.transition="none";st.replaceChild(n,cur0);var t2=$("#tl");if(t2)t2.scrollTop=keep}
function evSheet(e){openSheet("ev",function(s){
 s.appendChild(el("h2",{text:e.title}));
 s.appendChild(el("div",{cls:"sub",style:"margin-bottom:8px",text:e.hol?df(e.a,{day:"numeric",month:"long"})+(e.e!==e.a?" – "+df(e.e,{day:"numeric",month:"long",year:"numeric"}):""):df(e.date,{weekday:"long",day:"numeric",month:"long",year:"numeric"})}));
 if(e.hol){s.appendChild(el("p",{cls:"sub",text:e.v?L("Schoolvakantie. Die staat vast in uw kalender.","School holiday. It is fixed in your calendar."):L("Vrije dag. Die staat vast in uw kalender.","Day off. It is fixed in your calendar.")}));s.appendChild(el("div",{cls:"act"},[el("button",{text:L("Sluiten","Close"),onclick:closeSheet})]));return}
 var r0=e.rid?S.rec.filter(function(r){return r.id===e.rid})[0]:null;
 s.appendChild(el("div",{cls:"kv"},[el("span",{cls:"k",text:L("Tijd","Time")}),el("span",{cls:"v",text:e.time?e.time+(e.end?" – "+e.end:""):L("Hele dag","All day")})]));
 if(e.place)s.appendChild(el("div",{cls:"kv"},[el("span",{cls:"k",text:L("Locatie","Place")}),el("span",{cls:"v",text:"📍 "+e.place})]));
 if(r0)s.appendChild(el("div",{cls:"kv"},[el("span",{cls:"k",text:L("Herhaling","Repeats")}),el("span",{cls:"v",text:L("Elke ","Every ")+r0.days.map(wkday).join(L(" en "," and "))})]));
 var act=el("div",{cls:"act"});s.appendChild(act);
 act.appendChild(el("button",{text:"💬 "+L("Vraag Dextra om aan te passen","Ask Dextra to change it"),onclick:function(){closeFull();setTimeout(function(){var i=$("#inp");if(i){i.value=L("Pas '"+e.title+"' op "+dn(e.date)+" aan: ","Change '"+e.title+"' on "+dn(e.date)+": ");i.focus();i.setSelectionRange(i.value.length,i.value.length)}},700)}}));
 act.appendChild(el("button",{cls:"del",text:r0?L("Verwijder…","Delete…"):L("Verwijder activiteit","Delete event"),onclick:askDel}));
 function done(undo){save();closeSheet();refreshCal();render();toast("‘"+e.title+"’ "+L("verwijderd","deleted"),function(){undo();save();refreshCal();render()})}
 function askDel(){act.textContent="";var box=el("div",{cls:"act confirm",style:"margin-top:0"});
  box.appendChild(el("div",{style:"text-align:center;font-weight:500;margin-bottom:4px",text:r0?L("Dit is een wekelijkse activiteit. Wat wilt u verwijderen?","This is a weekly event. What do you want to delete?"):"‘"+e.title+"’ "+L("verwijderen?","delete?")}));
  if(r0){box.appendChild(el("button",{cls:"delF",text:L("Alleen deze dag","Only this day"),onclick:function(){r0.skip=(r0.skip||[]).concat([e.date]);done(function(){r0.skip=r0.skip.filter(function(x){return x!==e.date})})}}));
   box.appendChild(el("button",{cls:"del",text:L("Alle herhalingen","All repeats"),onclick:function(){var ix=S.rec.indexOf(r0);S.rec.splice(ix,1);done(function(){S.rec.splice(ix,0,r0)})}}))}
  else box.appendChild(el("button",{cls:"delF",text:L("Verwijder","Delete"),onclick:function(){var ix=e.ix,ob=S.events[ix];if(!ob||ob.title!==e.title||ob.date!==e.date){ix=-1;S.events.forEach(function(x,j){if(ix<0&&x.title===e.title&&x.date===e.date)ix=j});ob=S.events[ix]}if(ix<0||!ob){closeSheet();return}S.events.splice(ix,1);done(function(){S.events.splice(ix,0,ob)})}}));
  box.appendChild(el("button",{text:L("Annuleer","Cancel"),onclick:closeSheet}));act.appendChild(box)}})}
function addSheet(k){openSheet("add",function(s){s.appendChild(el("h2",{text:L("Nieuwe activiteit","New event")}));
 var ti=el("input",{type:"text",placeholder:t("ev")}),dt=el("input",{type:"date",value:k}),a=el("input",{type:"time"}),b=el("input",{type:"time"}),pl=el("input",{type:"text",placeholder:L("Locatie (optioneel)","Place (optional)")}),rp=el("select",{},[el("option",{value:"",text:L("Herhaal niet","Does not repeat")}),el("option",{value:"w",text:L("Elke week","Every week")})]);
 s.appendChild(el("div",{cls:"form"},[ti,dt,el("label",{text:L("Begin en einde (leeg = hele dag)","Start and end (empty = all day)")}),el("div",{cls:"r"},[a,b]),pl,rp,el("button",{cls:"btn",text:t("add"),onclick:function(){var tt=ti.value.trim(),d=dt.value||k;if(!tt){ti.focus();return}
  if(rp.value==="w")S.rec.push({id:uid(),title:tt,days:[pd(d).getDay()],time:a.value,end:b.value,place:pl.value.trim(),from:d});else S.events.push({title:tt,date:d,time:a.value,end:b.value,place:pl.value.trim()});
  save();closeSheet();if(C.mode==="day"&&d!==C.sel)setDay(d);else refreshCal();render();toast(L("Toegevoegd aan uw kalender","Added to your calendar"))}})]));
 setTimeout(function(){ti.focus()},350)})}

