/* Dextra – Rekenwerk zonder bijwerkingen: studieplanner, geld, kledingtip, toetsen/examens en stand.
   Deze functies lezen niets uit S, de klok of de pagina. Alles komt binnen als parameter, zodat de tests
   (map test/, met "node --test") ze rechtstreeks kunnen controleren. De app roept ze aan via kleine
   doorgeefluiken (bv. stPlan() in study.js) die S en de context c meegeven.
   c = {today:"JJJJ-MM-DD", now:minuten sinds middernacht, lang:"nl"|"en", hol:HOL, fd:FD, uid:functie}  */
var Logic=(function(){
var EXRX=/exam/i,TSRX=/toets|test|overhoring|proefwerk|exam/i;
function L(c,a,b){return(c&&c.lang||"nl")==="nl"?a:b}
function cap(s){s=String(s||"");return s.charAt(0).toUpperCase()+s.slice(1)}
/* ---------- datums ---------- */
function iso(d){var m=d.getMonth()+1,x=d.getDate();return d.getFullYear()+"-"+(m<10?"0":"")+m+"-"+(x<10?"0":"")+x}
function addD(d,n){return new Date(d.getFullYear(),d.getMonth(),d.getDate()+n,12)}
function dAdd(k,n){return iso(addD(new Date(k+"T12:00:00"),n))}
function dDiff(a,b){return Math.round((new Date(a+"T12:00:00")-new Date(b+"T12:00:00"))/864e5)}
function monday(k){var d=new Date(k+"T12:00:00"),w=(d.getDay()+6)%7;return dAdd(k,-w)}
function holOn(k,HOL,FD){var i;HOL=HOL||[];FD=FD||[];for(i=0;i<HOL.length;i++)if(k>=HOL[i][1]&&k<=HOL[i][2])return{n:HOL[i][0],v:1,a:HOL[i][1],e:HOL[i][2]};for(i=0;i<FD.length;i++)if(k>=FD[i][1]&&k<=FD[i][2])return{n:FD[i][0],v:0,a:FD[i][1],e:FD[i][2]};return null}
function freeDay(k,c){var d=new Date(k+"T12:00:00").getDay();return d===0||d===6||!!holOn(k,c&&c.hol,c&&c.fd)}
function hhm(s){return /^\d\d:\d\d$/.test(s||"")?(+s.slice(0,2))*60+(+s.slice(3)):null}
function m2h(m){m=Math.max(0,Math.min(1439,Math.round(m)));var h=Math.floor(m/60),x=m%60;return(h<10?"0":"")+h+":"+(x<10?"0":"")+x}

/* ---------- toetsen, examens en deadlines; stand van Dextra ---------- */
// st = de toestand (events, tasks, study), days = hoeveel dagen vooruit kijken
function upcoming(st,days,c){var td=c.today,lim=dAdd(td,days),out=[];
 (st.events||[]).forEach(function(e){if(e.date>=td&&e.date<=lim&&TSRX.test(e.title))out.push({t:e.title,date:e.date,k:EXRX.test(e.title)?"ex":"ts"})});
 (st.study&&st.study.exams||[]).forEach(function(x){if(x.date>=td&&x.date<=lim&&!out.some(function(o){return o.date===x.date&&o.t.toLowerCase().indexOf(x.subj.toLowerCase())>=0}))out.push({t:L(c,"Examen ","Exam ")+x.subj,date:x.date,k:"ex"})});
 (st.tasks||[]).forEach(function(x){if(!x.done&&x.due&&x.due<=lim)out.push({t:x.title,date:x.due,k:TSRX.test(x.title)?(EXRX.test(x.title)?"ex":"ts"):"dl"})});
 var t0=new Date(td+"T12:00:00");out.forEach(function(o){o.n=Math.round((new Date(o.date+"T12:00:00")-t0)/864e5)});
 out.sort(function(a,b){return a.date<b.date?-1:a.date>b.date?1:0});return out}
function effMode(st,c){if(st.mode&&st.mode!=="auto")return st.mode;var u=upcoming(st,14,c);if(u.some(function(o){return o.k==="ex"&&o.n>=0}))return"serieus";if(u.some(function(o){return o.k==="ts"&&o.n>=0&&o.n<=5}))return"coach";return"sarcastisch"}

/* ---------- kledingtip ---------- */
// wear = instellingen (dep, ret, lead, mode), ev = afspraken van die dag (zoals evOn(k) ze geeft)
function wearTimes(k,wear,ev,c){var w=wear||{};ev=(ev||[]).filter(function(e){return hhm(e.time)!=null});
 if(ev.length){var en=0;ev.forEach(function(e){var a=hhm(e.time),b=hhm(e.end);en=Math.max(en,b!=null&&b>a?b:a+60)});return{dep:hhm(ev[0].time)-(+w.lead||30),ret:en,src:"agenda"}}
 if(!freeDay(k,c))return{dep:hhm(w.dep)||450,ret:hhm(w.ret)||990,src:"school"};
 return{dep:600,ret:1020,src:"vrij"}}
// gevoelstemperatuur (windchill) bij t <= 10° en wind >= 5 km/u
function feels(t,w){return t!=null&&w!=null&&t<=10&&w>=5?13.12+.6215*t-11.37*Math.pow(w,.16)+.3965*t*Math.pow(w,.16):t}
// U = weer per uur [{k:"JJJJ-MM-DDTHH:..", temp, w (wind km/u), wet}]
function wearTip(k,U,wear,ev,c){U=U||[];var day=U.filter(function(u){return u.k&&u.k.slice(0,10)===k&&u.temp!=null});if(!day.length)return null;
 var tm=wearTimes(k,wear,ev,c),R=Math.round,today=k===c.today,nm=c.now;
 function at(m){var h=Math.floor(m/60),b=null;day.forEach(function(u){var d=Math.abs(+u.k.slice(11,13)-h);if(!b||d<b.d)b={u:u,d:d}});return b&&b.d<=2?b.u:null}
 function wetNear(m){var a=Math.floor((m-30)/60),z=Math.floor((m+60)/60);return day.some(function(u){var h=+u.k.slice(11,13);return h>=a&&h<=z&&u.wet})}
 var dep=today&&tm.dep<nm-30?null:at(tm.dep),ret=today&&tm.ret<nm-30?null:at(tm.ret);if(!dep&&!ret)return null;
 var pts=[dep,ret].filter(Boolean),fl=pts.map(function(u){return feels(u.temp,u.w)}),lo=Math.min.apply(null,fl),wind=Math.max.apply(null,pts.map(function(u){return u.w||0}));
 var vrij=tm.src==="vrij",dl=[];
 function one(u,m,first){var f=feels(u.temp,u.w),s=(vrij?L(c,"om ","at ")+m2h(m):(first?L(c,"vertrek ","leaving "):L(c,"terug ","back "))+m2h(m))+" "+R(u.temp)+"°";if(R(f)<=R(u.temp)-2)s+=L(c," (voelt als "," (feels like ")+R(f)+"°)";return s}
 if(dep)dl.push(one(dep,tm.dep,true));if(ret)dl.push(one(ret,tm.ret,false));
 var coat=lo<=0?L(c,"winterjas, muts en handschoenen","winter coat, hat and gloves"):lo<=5?L(c,"winterjas","winter coat"):lo<=10?L(c,"warme jas","warm jacket"):lo<=15?L(c,"jas of dikke trui","jacket or thick jumper"):lo<=20?L(c,"licht jasje of trui","light jacket or jumper"):L(c,"t-shirtweer","T-shirt weather");
 var adv=cap(coat),short=[cap(coat)];
 if(dep&&ret&&ret.temp-dep.temp>=6){adv+=L(c,", met een laag die uit kan: het wordt "+R(ret.temp-dep.temp)+"° warmer",", with a layer you can take off: it gets "+R(ret.temp-dep.temp)+"° warmer");short.push(L(c,"laag die uit kan","removable layer"))}
 else if(dep&&ret&&dep.temp-ret.temp>=6){adv+=L(c,", en neem iets extra mee voor de terugweg",", and bring something extra for the way back");short.push(L(c,"extra laag voor later","extra layer for later"))}
 var bike=(wear||{}).mode==="fiets",wd=dep&&wetNear(tm.dep),wr=ret&&wetNear(tm.ret),rain="";
 if(wd||wr){var when=wd&&wr?L(c,"bij vertrek en terugkomst","going and coming back"):wd?L(c,"bij vertrek","when you leave"):L(c,"op de terugweg","on the way back");if(vrij)when=L(c,"vandaag","today");
  rain=L(c,"Regen "+when+": ","Rain "+when+": ")+(bike?L(c,"regenjas en regenbroek.","rain jacket and rain trousers."):L(c,"neem uw regenjas of paraplu mee.","take your rain jacket or umbrella."));short.push(bike?L(c,"☔ regenkledij","☔ rain gear"):L(c,"☔ regenjas","☔ rain jacket"))}
 var wn=wind>=40?(bike?L(c,"Veel wind ("+R(wind)+" km/u): reken op extra fietstijd.","Strong wind ("+R(wind)+" km/h): allow extra cycling time."):L(c,"Veel wind ("+R(wind)+" km/u).","Strong wind ("+R(wind)+" km/h).")):"";
 return{txt:cap(dl.join(", "))+". "+adv+"."+(rain?" "+rain:"")+(wn?" "+wn:""),short:short.join(" · "),src:tm.src}}

/* ---------- studieplanner ---------- */
// st = S.study: {exams, sess, off, cap:{wd,we}, tight, ran}
function stParts(raw,c){var s=String(raw||"").trim();if(/^\d+$/.test(s)){var n=Math.min(30,Math.max(1,+s)),o=[];for(var i=1;i<=n;i++)o.push(L(c,"Deel ","Part ")+i);return o}
 return s.split(/\n|;|,/).map(function(x){return x.trim()}).filter(Boolean).slice(0,30)}
function stItems(x,c){var o=[],n=x.parts.length,half=Math.ceil(n/2);
 x.parts.forEach(function(p,i){o.push({key:"p"+i,t:p,min:+x.min||45});if(n>=4&&i===half-1)o.push({key:"m",t:L(c,"Herhaling eerste helft","Review first half"),min:Math.max(30,Math.round((+x.min||45)*0.75/5)*5),rev:1})});
 o.push({key:"f",t:L(c,"Alles herhalen","Review everything"),min:Math.max(45,+x.min||45),rev:1,fin:1});return o}
// Studietijd voor dag k: schooldag 90 min, vrije dag 180 min (instelbaar), vrijgemaakte dag 0,
// vandaag nooit na 22:00, en een examendag de helft.
function stCap(st,k,c){var cp=st.cap||{},base=freeDay(k,c)?(+cp.we||180):(+cp.wd||90);if((st.off||[]).indexOf(k)>=0)return 0;if(k===c.today)base=Math.min(base,Math.max(0,22*60-c.now));
 if(st.exams.some(function(x){return x.date===k}))base=Math.round(base*0.5);return base}
// Bouwt alles wat nog niet af is opnieuw op vanaf vandaag. Afgevinkte sessies blijven staan. Gemiste sessies schuiven zo vanzelf door.
// Past st aan (zoals vroeger) en geeft st terug.
function stPlan(st,c){var td=c.today,load={},keep=st.sess.filter(function(s){return s.done}),out=keep.slice(),tight={};
 keep.forEach(function(s){if(s.date>=td)load[s.date]=(load[s.date]||0)+s.min});
 function free(k){return stCap(st,k,c)-(load[k]||0)}
 st.exams.filter(function(x){return x.date>td}).sort(function(a,b){return a.date<b.date?-1:1}).forEach(function(x){
  var doneK={};keep.forEach(function(s){if(s.ex===x.id)doneK[s.key]=1});
  var todo=stItems(x,c).filter(function(it){return!doneK[it.key]});if(!todo.length)return;
  var d0=x.start&&x.start>td?x.start:td,last=dAdd(x.date,-1);if(keep.some(function(s){return s.ex===x.id&&s.date===td})&&d0===td)d0=dAdd(td,1);if(d0>last)d0=last;
  var body=todo.filter(function(it){return!it.fin}),fin=todo.filter(function(it){return it.fin})[0];
  var dEnd=fin&&dDiff(last,d0)>=1?dAdd(last,-1):last,span=dDiff(dEnd,d0)+1,prev=d0;
  function put(it,from,to){var k=from;while(k<=to){if(free(k)>=it.min*0.8)break;k=dAdd(k,1)}
   if(k>to){var b=null,j=from;while(j<=to){if(!b||free(j)>free(b))b=j;j=dAdd(j,1)}k=b||to;tight[x.id]=1}
   load[k]=(load[k]||0)+it.min;out.push({id:x.id+"|"+it.key,ex:x.id,key:it.key,t:it.t,min:it.min,date:k,done:false,rev:it.rev||0});return k}
  body.forEach(function(it,i){var tg=dAdd(d0,Math.floor(i*span/body.length));if(tg<prev)tg=prev;prev=put(it,tg,dEnd)});
  if(fin)put(fin,last,last)});
 var gone={};st.exams.forEach(function(x){gone[x.id]=dDiff(td,x.date)>30});
 st.sess=out.filter(function(s){return!gone[s.ex]});st.exams=st.exams.filter(function(x){return!gone[x.id]});
 st.tight=Object.keys(tight);st.off=(st.off||[]).filter(function(k){return k>=td});st.ran=td;return st}
function stAddExam(st,subj,date,parts,min,start,c){if(!subj||!/^\d{4}-\d\d-\d\d$/.test(date||""))return null;var p=Array.isArray(parts)?parts.map(String).filter(Boolean):stParts(parts,c);if(!p.length)p=[L(c,"Leerstof","Material")];
 var ex=st.exams.filter(function(x){return x.subj.toLowerCase()===String(subj).toLowerCase()&&x.date===date})[0];
 if(ex){ex.parts=p;ex.min=+min||ex.min||45;if(start)ex.start=start}else{ex={id:(c.uid?c.uid():Date.now().toString(36)+Math.random().toString(36).slice(2,6)),subj:String(subj).trim(),date:date,parts:p,min:+min||45,start:start||(dAdd(date,-14)>c.today?dAdd(date,-14):"")};st.exams.push(ex)}
 stPlan(st,c);return ex}

/* ---------- geld ---------- */
// M = S.money: {setup, since, inc, fix, goals, tx}
function perM(x){return x.per==="w"?x.amt*52/12:x.amt}
function mElapsed(start,today){return Math.max(0,dDiff(today,start)/30.44)}
function gLeft(g){return Math.max(0,g.amt-(g.saved||0))}
function gMonthsLeft(g,today){return Math.max(0.25,g.months-mElapsed(g.start,today))}
function gPerM(g,today){return gLeft(g)?gLeft(g)/gMonthsLeft(g,today):0}
// Weekbudget = (inkomen − vaste kosten − sparen per maand) × 12/52.
// Overschot van vorige week telt niet mee; te veel uitgegeven gaat er af, maar hoogstens een half weekbudget.
// Extra inkomen deze week komt erbij.
function mCalc(M,today){var inc=M.inc.reduce(function(a,x){return a+perM(x)},0),fix=M.fix.reduce(function(a,x){return a+perM(x)},0),sav=M.goals.reduce(function(a,g){return a+gPerM(g,today)},0);
 var td=today,mo=monday(td),su=dAdd(mo,6),pmo=dAdd(mo,-7),wk=(inc-fix-sav)*12/52;
 function sum(a,b,k){return M.tx.filter(function(t){return t.d>=a&&t.d<=b&&(k?t.k===k:t.k!=="in")}).reduce(function(s,t){return s+t.amt},0)}
 var spent=sum(mo,su),extra=sum(mo,su,"in"),pSpent=sum(pmo,dAdd(mo,-1)),pExtra=sum(pmo,dAdd(mo,-1),"in"),carry=M.since&&M.since<mo?Math.max(-Math.max(0,wk)*0.5,Math.min(0,wk+pExtra-pSpent)):0;
 var budget=Math.round((wk+carry+extra)*100)/100,left=budget-spent,days=7-dDiff(td,mo);
 return{inc:inc,fix:fix,sav:sav,free:inc-fix,wk:wk,carry:carry,extra:extra,spent:spent,budget:budget,left:left,days:days,perDay:left>0?left/days:0,mo:mo,pLeft:M.since&&M.since<mo?wk+pExtra-pSpent:null}}
function mCats(M,weeks,today){var a=dAdd(monday(today),-7*(weeks-1)),o={};M.tx.forEach(function(t){if(t.k!=="in"&&t.d>=a)o[t.c||"ander"]=(o[t.c||"ander"]||0)+t.amt});return Object.keys(o).map(function(k){return{c:k,amt:o[k]}}).sort(function(x,y){return y.amt-x.amt})}
function mWeeks(M,n,today){var o=[],mo=monday(today);for(var i=1;i<=n;i++){var a=dAdd(mo,-7*i),b=dAdd(a,6);if(M.since&&b<M.since)break;o.push(M.tx.filter(function(t){return t.k!=="in"&&t.d>=a&&t.d<=b}).reduce(function(s,t){return s+t.amt},0))}return o}
// Drie scenario's voor een spaardoel: hoe snel, en wat blijft er dan per week over om uit te geven.
function mScen(M,amt,other,c){var F=mCalc(M,c.today),free=F.free-(other||0),o=[];if(free<=0||!(amt>0))return{free:free,list:[]};
 [[0.6,L(c,"Snel","Fast")],[0.4,L(c,"Gebalanceerd","Balanced")],[0.25,L(c,"Rustig","Relaxed")]].forEach(function(p){var m=Math.max(1,Math.ceil(amt/(free*p[0])));o.push({lab:p[1],months:m,perW:(free-amt/m)*12/52})});
 return{free:free,list:o.filter(function(x,i){return!i||x.months!==o[i-1].months})}}

return{L:L,cap:cap,iso:iso,addD:addD,dAdd:dAdd,dDiff:dDiff,monday:monday,holOn:holOn,freeDay:freeDay,hhm:hhm,m2h:m2h,
 upcoming:upcoming,effMode:effMode,wearTimes:wearTimes,feels:feels,wearTip:wearTip,
 stParts:stParts,stItems:stItems,stCap:stCap,stPlan:stPlan,stAddExam:stAddExam,
 perM:perM,mElapsed:mElapsed,gLeft:gLeft,gMonthsLeft:gMonthsLeft,gPerM:gPerM,mCalc:mCalc,mCats:mCats,mWeeks:mWeeks,mScen:mScen};
})();
if(typeof module==="object"&&module.exports)module.exports=Logic;
