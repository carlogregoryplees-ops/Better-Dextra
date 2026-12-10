/* Dextra – Studieplanner.
   Gewoon script (geen module): alles deelt één gemeenschappelijke ruimte, zie index.html. */
/* ---------- studieplanner ---------- */
function dAdd(k,n){return Logic.dAdd(k,n)}
function dDiff(a,b){return Logic.dDiff(a,b)}
function stParts(raw){return Logic.stParts(raw,lc())}
function stItems(x){return Logic.stItems(x,lc())}
function stCap(k){return Logic.stCap(S.study,k,lc())}
// Bouwt alles wat nog niet af is opnieuw op vanaf vandaag. Afgevinkte sessies blijven staan. Gemiste sessies schuiven zo vanzelf door.
function stPlan(){Logic.stPlan(S.study,lc())}
function stDaily(){var td=todayK(),st=S.study;if(st.ran===td||!st.exams.length)return;var miss=st.sess.filter(function(s){return!s.done&&s.date<td}).length;stPlan();save();
 if(miss)setTimeout(function(){toast(L(miss+(miss===1?" gemiste studiesessie":" gemiste studiesessies")+" opnieuw ingepland",miss+" missed study session"+(miss===1?"":"s")+" rescheduled"))},1500)}
function stOn(k){return S.study.sess.filter(function(s){return s.date===k}).sort(function(a,b){return a.done-b.done||a.ex.localeCompare(b.ex)})}
function stEx(id){for(var i=0;i<S.study.exams.length;i++)if(S.study.exams[i].id===id)return S.study.exams[i];return{subj:"?"}}
function stProg(x){var all=stItems(x).length,d=S.study.sess.filter(function(s){return s.ex===x.id&&s.done}).length;return{d:d,all:all}}
function stAddExam(subj,date,parts,min,start){return Logic.stAddExam(S.study,subj,date,parts,min,start,lc())}
function stDone(s,v){s.done=v;if(v&&s.date>todayK())s.date=todayK();stPlan();save();render();refreshFull(true)}
function stLine(k){var l=stOn(k).filter(function(s){return!s.done});return l.length?l.map(function(s){return stEx(s.ex).subj+" "+s.t+" ("+s.min+" min)"}).join(", "):""}
function stCtx(){var td=todayK(),st=S.study;if(!st.exams.length)return "Study planner: no exams planned yet.";
 return "Study planner (computed by the app; sessions are rescheduled automatically when missed): exams "+JSON.stringify(st.exams.map(function(x){var p=stProg(x);return{subject:x.subj,date:x.date,days_left:dDiff(x.date,td),done:p.d+"/"+p.all,tight:st.tight.indexOf(x.id)>=0}}))+". Sessions next 7 days: "+JSON.stringify(st.sess.filter(function(s){return s.date>=td&&s.date<=dAdd(td,6)}).map(function(s){return{date:s.date,subject:stEx(s.ex).subj,part:s.t,min:s.min,done:s.done}}))+"."}
function fStudy(e){var td=todayK(),l=stOn(td),open=l.filter(function(s){return!s.done}),mins=open.reduce(function(a,s){return a+s.min},0);e.appendChild(wlab("book",L("Studeren","Study"),S.study.exams.filter(function(x){return x.date>=td}).length||null));
 if(!S.study.exams.length){e.appendChild(el("div",{cls:"big",text:"+"}));e.appendChild(el("div",{cls:"sub",style:"font-size:13.5px",text:L("Plan een examen en Dextra verdeelt de leerstof.","Add an exam and Dextra spreads the material.")}));return}
 e.appendChild(el("div",{cls:"big",text:l.length&&!open.length?"✓":mins?mins+"′":"–"}));
 var b=el("div",{cls:"wl"});if(!l.length)b.appendChild(el("div",{cls:"sub",text:L("Vandaag niets gepland","Nothing planned today")}));open.slice(0,2).forEach(function(s){b.appendChild(el("div",{},[el("b",{text:stEx(s.ex).subj,style:"font-weight:500"}),el("small",{text:s.t})]))});if(l.length&&!open.length)b.appendChild(el("div",{cls:"sub",text:L("Alles voor vandaag gedaan","All done for today")}));e.appendChild(b)}
var SF={};
FV.study=function(fin){fin.appendChild(fbar(L("Studieplanner","Study planner")));var w=fbody(fin,"narrow"),st=S.study,td=todayK(),nl=S.lang==="nl";
 function sRow(s,showDay){var x=stEx(s.ex),r=el("div",{cls:"trow"+(s.done?" dn":"")},[el("button",{cls:"ck"+(s.done?" on":""),title:L("Afvinken","Tick off"),onclick:function(){stDone(s,!s.done)}}),el("span",{cls:"tt"},[el("b",{text:x.subj,style:"font-weight:500"}),document.createTextNode(" · "+s.t)]),el("small",{cls:"sub",text:(showDay?dn(s.date)+" · ":"")+s.min+" min"+(s.rev?L(" · herhaling"," · review"):"")})]);return r}
 // vandaag
 var tl=stOn(td);w.appendChild(el("h3",{cls:"h3s",style:"margin-top:4px",text:L("Vandaag","Today")}));
 if((st.off||[]).indexOf(td)>=0)w.appendChild(el("p",{cls:"sub",text:L("Vandaag staat op vrij. Uw sessies zijn verschoven.","Today is marked off. Your sessions were moved.")}));
 else if(!tl.length)w.appendChild(el("p",{cls:"sub",text:st.exams.length?L("Niets gepland voor vandaag.","Nothing planned today."):L("Nog geen examens. Voeg er hieronder een toe.","No exams yet. Add one below.")}));
 tl.forEach(function(s){w.appendChild(sRow(s))});
 if(tl.some(function(s){return!s.done}))w.appendChild(el("div",{cls:"row",style:"margin-top:10px"},[el("button",{cls:"ghost",text:L("Vandaag lukt niet","Can't today"),onclick:function(){st.off=(st.off||[]).concat([td]);stPlan();save();render();refreshFull(true);toast(L("Verschoven naar de volgende dagen","Moved to the next days"),function(){st.off=st.off.filter(function(k){return k!==td});stPlan();save();render();refreshFull(true)})}})]));
 // komende dagen
 var nx=[];for(var i=1;i<=7;i++){var k=dAdd(td,i),l=stOn(k);if(l.length)nx.push([k,l])}
 if(nx.length){w.appendChild(el("h3",{cls:"h3s",text:L("Komende dagen","Coming days")}));nx.forEach(function(p){var m=p[1].reduce(function(a,s){return a+s.min},0);w.appendChild(el("div",{cls:"grpT",style:"margin:14px 0 2px",text:dn(p[0])+" · "+m+" min"}));p[1].forEach(function(s){w.appendChild(sRow(s))})})}
 // examens
 var up=st.exams.filter(function(x){return x.date>=td}).sort(function(a,b){return a.date<b.date?-1:1});
 if(up.length){w.appendChild(el("h3",{cls:"h3s",text:L("Examens","Exams")}));up.forEach(function(x){var p=stProg(x),n=dDiff(x.date,td),tg=st.tight.indexOf(x.id)>=0;
  w.appendChild(el("div",{cls:"card",style:"padding:14px 16px;margin:10px 0"},[el("div",{cls:"row",style:"justify-content:space-between"},[el("b",{text:x.subj}),el("span",{cls:"sub",style:"font-size:13px",text:dn(x.date)+" · "+(n===0?L("vandaag","today"):n===1?L("morgen","tomorrow"):L("over "+n+" dagen","in "+n+" days"))})]),
   el("div",{cls:"bar"},[el("i",{style:"width:"+Math.round(100*p.d/p.all)+"%"})]),
   el("div",{cls:"row",style:"justify-content:space-between;font-size:13px"},[el("span",{cls:"sub",text:p.d+"/"+p.all+L(" sessies gedaan"," sessions done")}),tg?el("span",{style:"color:var(--red)",text:L("Krap: te weinig tijd, start vroeger of studeer langer per dag","Tight: start earlier or study longer per day")}):null,
    el("button",{cls:"x1",title:L("Examen verwijderen","Delete exam"),text:"✕",onclick:function(){var ix=st.exams.indexOf(x),ss=st.sess.slice();st.exams.splice(ix,1);st.sess=st.sess.filter(function(s){return s.ex!==x.id});stPlan();save();render();refreshFull(true);toast(L("Examen verwijderd","Exam deleted"),function(){st.exams.splice(ix,0,x);st.sess=ss;stPlan();save();render();refreshFull(true)})}})]),
   el("details",{style:"margin-top:6px"},[el("summary",{cls:"sub",style:"cursor:pointer;font-size:13px",text:L("Leerstof en planning","Material and schedule")})].concat(st.sess.filter(function(s){return s.ex===x.id}).sort(function(a,b){return a.date<b.date?-1:1}).map(function(s){return el("div",{cls:"sub",style:"font-size:13px;padding:2px 0",text:(s.done?"✓ ":"○ ")+dn(s.date)+" · "+s.t+" · "+s.min+" min"})})))]))})}
 // toevoegen
 w.appendChild(el("h3",{cls:"h3s",text:L("Examen toevoegen","Add exam")}));
 var cand=S.events.filter(function(e){return e.date>td&&e.date<=dAdd(td,90)&&!st.exams.some(function(x){return x.date===e.date&&e.title.toLowerCase().indexOf(x.subj.toLowerCase())>=0})}).sort(function(a,b){return a.date<b.date?-1:1}).slice(0,12);
 var su=el("input",{type:"text",placeholder:L("Vak, bv. Wiskunde","Subject, e.g. Maths"),value:SF.su||""}),da=el("input",{type:"date",value:SF.da||""}),
  pa=el("textarea",{rows:"3",placeholder:L("Leerstof: één deel per regel of met komma's (H1, H2, H3), of gewoon een aantal (5)","Material: one part per line or comma-separated (Ch1, Ch2), or just a number (5)")}),
  mi=el("input",{type:"number",min:"15",max:"180",step:"5",value:SF.mi||"45",style:"width:90px"}),sa=el("input",{type:"date",value:SF.sa||""});
 pa.value=SF.pa||"";[su,da,pa,mi,sa].forEach(function(x,j){x.addEventListener("input",function(){SF[["su","da","pa","mi","sa"][j]]=x.value})});
 if(cand.length){w.appendChild(el("div",{cls:"sub",style:"font-size:13px;margin:6px 0",text:L("Uit uw agenda:","From your calendar:")}));w.appendChild(el("div",{cls:"row",style:"margin-bottom:10px"},cand.map(function(e){return el("button",{cls:"pill",text:e.title+" · "+dn(e.date),onclick:function(){SF.su=e.title.replace(/^(examen|exam|toets|test)\s*:?\s*/i,"");SF.da=e.date;refreshFull(true);setTimeout(function(){var p2=$("#fin textarea");if(p2)p2.focus()},60)}})})))}
 function go(){var ex=stAddExam(su.value.trim(),da.value,pa.value,mi.value,sa.value);if(!ex){toast(L("Vul minstens het vak en de datum in","Fill in at least subject and date"));return}SF={};save();render();refreshFull(true);toast(L("Studieplan gemaakt voor ","Study plan made for ")+ex.subj)}
 w.appendChild(el("div",{cls:"stf"},[su,da,pa,el("label",{cls:"sub"},[document.createTextNode(L("Minuten per deel ","Minutes per part ")),mi]),el("label",{cls:"sub"},[document.createTextNode(L("Beginnen op (leeg = 14 dagen ervoor) ","Start on (empty = 14 days before) ")),sa]),el("button",{cls:"btn",text:L("Plan","Plan"),onclick:go})]));
 // instellingen
 var c=st.cap||(st.cap={wd:90,we:180});function num(key){var x=el("input",{type:"number",min:"0",max:"600",step:"15",value:String(c[key]),style:"width:80px"});x.addEventListener("change",function(){c[key]=Math.max(0,+x.value||0);stPlan();save();render();refreshFull(true)});return x}
 w.appendChild(el("details",{style:"margin-top:22px"},[el("summary",{cls:"sub",style:"cursor:pointer",text:L("Hoeveel tijd per dag?","How much time per day?")}),el("div",{cls:"stf",style:"margin-top:10px"},[el("label",{cls:"sub"},[document.createTextNode(L("Schooldag (min) ","School day (min) ")),num("wd")]),el("label",{cls:"sub"},[document.createTextNode(L("Vrije dag (min) ","Day off (min) ")),num("we")]),el("p",{cls:"sub",style:"font-size:13px;margin:0",text:L("Op een examendag plant Dextra de helft. Gemiste sessies schuiven elke dag vanzelf door.","On an exam day Dextra plans half. Missed sessions move on by themselves every day.")})])]))}
