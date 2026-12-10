/* Dextra – Geld: inkomen, vaste kosten, spaardoelen, weekbudget en advies.
   Gewoon script (geen module): alles deelt één gemeenschappelijke ruimte, zie index.html. */
/* ---------- geld: inkomen, vaste kosten, spaardoelen, weekbudget en advies ---------- */
var MCAT=[["eten","Eten en drinken","Food and drinks"],["uit","Uitgaan","Going out"],["kled","Kleding","Clothes"],["game","Games en apps","Games and apps"],["verv","Vervoer","Transport"],["cad","Cadeaus","Gifts"],["school","School","School"],["ander","Andere","Other"]];
function catN(k){for(var i=0;i<MCAT.length;i++)if(MCAT[i][0]===k)return L(MCAT[i][1],MCAT[i][2]);return L("Andere","Other")}
function eur(x){var n=Math.round((+x||0)*100)/100,neg=n<0,a=Math.abs(n),s=a%1?a.toFixed(2).replace(".",","):String(a);return(neg?"−":"")+"€"+s}
function pAmt(v){var n=parseFloat(String(v==null?"":v).replace(/[€\s]/g,"").replace(",","."));return isFinite(n)?Math.round(n*100)/100:NaN}
function perM(x){return x.per==="w"?x.amt*52/12:x.amt}
function monday(k){var d=new Date(k+"T12:00:00"),w=(d.getDay()+6)%7;return dAdd(k,-w)}
function mElapsed(start){return Math.max(0,dDiff(todayK(),start)/30.44)}
function gLeft(g){return Math.max(0,g.amt-(g.saved||0))}
function gMonthsLeft(g){return Math.max(0.25,g.months-mElapsed(g.start))}
function gPerM(g){return gLeft(g)?gLeft(g)/gMonthsLeft(g):0}
function mCalc(){var M=S.money,inc=M.inc.reduce(function(a,x){return a+perM(x)},0),fix=M.fix.reduce(function(a,x){return a+perM(x)},0),sav=M.goals.reduce(function(a,g){return a+gPerM(g)},0);
 var td=todayK(),mo=monday(td),su=dAdd(mo,6),pmo=dAdd(mo,-7),wk=(inc-fix-sav)*12/52;
 function sum(a,b,k){return M.tx.filter(function(t){return t.d>=a&&t.d<=b&&(k?t.k===k:t.k!=="in")}).reduce(function(s,t){return s+t.amt},0)}
 var spent=sum(mo,su),extra=sum(mo,su,"in"),pSpent=sum(pmo,dAdd(mo,-1)),pExtra=sum(pmo,dAdd(mo,-1),"in"),carry=M.since&&M.since<mo?Math.max(-Math.max(0,wk)*0.5,Math.min(0,wk+pExtra-pSpent)):0;
 var budget=Math.round((wk+carry+extra)*100)/100,left=budget-spent,days=7-dDiff(td,mo);
 return{inc:inc,fix:fix,sav:sav,free:inc-fix,wk:wk,carry:carry,extra:extra,spent:spent,budget:budget,left:left,days:days,perDay:left>0?left/days:0,mo:mo,pLeft:M.since&&M.since<mo?wk+pExtra-pSpent:null}}
function mCats(weeks){var a=dAdd(monday(todayK()),-7*(weeks-1)),o={};S.money.tx.forEach(function(t){if(t.k!=="in"&&t.d>=a)o[t.c||"ander"]=(o[t.c||"ander"]||0)+t.amt});return Object.keys(o).map(function(k){return{c:k,amt:o[k]}}).sort(function(x,y){return y.amt-x.amt})}
function mWeeks(n){var o=[],mo=monday(todayK());for(var i=1;i<=n;i++){var a=dAdd(mo,-7*i),b=dAdd(a,6);if(S.money.since&&b<S.money.since)break;o.push(S.money.tx.filter(function(t){return t.k!=="in"&&t.d>=a&&t.d<=b}).reduce(function(s,t){return s+t.amt},0))}return o}
// Drie scenario's voor een spaardoel: hoe snel, en wat blijft er dan per week over om uit te geven.
function mScen(amt,other){var F=mCalc(),free=F.free-(other||0),o=[];if(free<=0||!(amt>0))return{free:free,list:[]};
 [[0.6,L("Snel","Fast")],[0.4,L("Gebalanceerd","Balanced")],[0.25,L("Rustig","Relaxed")]].forEach(function(p){var m=Math.max(1,Math.ceil(amt/(free*p[0])));o.push({lab:p[1],months:m,perW:(free-amt/m)*12/52})});
 return{free:free,list:o.filter(function(x,i){return!i||x.months!==o[i-1].months})}}
function mJudge(perW){return perW<0?{c:"var(--red)",t:L("Niet haalbaar met dit inkomen","Not possible with this income")}:perW<10?{c:"var(--red)",t:L("Erg krap","Very tight")}:perW<20?{c:"#C0794F",t:L("Krap maar mogelijk","Tight but possible")}:{c:"var(--ok)",t:L("Haalbaar","Doable")}}
function mSpend(amt,what,cat,k,d){amt=pAmt(amt);if(!(amt>0))return null;var t={id:uid(),d:d||todayK(),amt:amt,n:String(what||"").trim().slice(0,60),c:MCAT.some(function(x){return x[0]===cat})?cat:"ander",k:k==="in"?"in":"uit"};S.money.tx.push(t);var lim=dAdd(todayK(),-400);S.money.tx=S.money.tx.filter(function(x){return x.d>=lim});return t}
function mGuessCat(s){s=String(s||"").toLowerCase();return/frit|friet|pizza|burger|mcdo|snack|eten|drank|drink|cola|koffie|lunch|broodje|bk|kebab|ijs|snoep|chips/.test(s)?"eten":/cinema|bioscoop|kino|feest|fuif|café|cafe|concert|uitgaan|bowling/.test(s)?"uit":/kleren|kleding|schoen|broek|trui|jas|shirt|hoodie/.test(s)?"kled":/game|steam|playstation|xbox|nintendo|app|spotify|netflix|skin|v-bucks|robux/.test(s)?"game":/bus|trein|de lijn|nmbs|tank|benzine|fiets/.test(s)?"verv":/cadeau|kado|gift/.test(s)?"cad":/school|boek|schrift|rekenmachine/.test(s)?"school":"ander"}
function mCtx(){var M=S.money;if(!M.setup)return "Money: not set up yet (Carlo can set it up in the Geld widget).";var F=mCalc();
 return "Money (computed by the app, in euro; use these numbers, do not recompute): weekly spending budget "+F.budget.toFixed(2)+", spent this week "+F.spent.toFixed(2)+", left this week "+F.left.toFixed(2)+" for "+F.days+" day(s) incl. today ("+F.perDay.toFixed(2)+" per day). Monthly income "+F.inc.toFixed(2)+", fixed costs "+F.fix.toFixed(2)+", saving "+F.sav.toFixed(2)+" per month. Goals: "+JSON.stringify(M.goals.map(function(g){return{name:g.n,target:g.amt,saved:g.saved||0,months_left:Math.round(gMonthsLeft(g)*10)/10}}))+". Spending by category last 4 weeks: "+JSON.stringify(mCats(4).map(function(x){return[catN(x.c),Math.round(x.amt*100)/100]}))+"."}
function fMoney(e){var M=S.money;e.appendChild(wlab("coin",L("Geld","Money")));
 if(!M.setup){e.appendChild(el("div",{cls:"big",text:"€"}));e.appendChild(el("div",{cls:"sub",style:"font-size:13.5px",text:L("Stel uw budget in: inkomen, vaste kosten en wat u wilt sparen.","Set up your budget: income, fixed costs and savings.")}));return}
 var F=mCalc();e.appendChild(el("div",{cls:"big",style:F.left<0?"color:var(--red)":"",text:eur(F.left)}));
 e.appendChild(el("div",{cls:"sub",style:"font-size:13px",text:F.left>=0?L("over deze week · ","left this week · ")+eur(F.perDay)+L("/dag","/day"):L("over budget deze week","over budget this week")}));
 e.appendChild(el("div",{cls:"bar",style:"margin-top:8px"},[el("i",{style:"width:"+Math.min(100,F.budget>0?Math.round(100*F.spent/F.budget):100)+"%"+(F.left<0?";background:var(--red)":"")})]));
 var g=M.goals[0];if(g)e.appendChild(el("div",{cls:"foot",text:g.n+": "+eur(g.saved||0)+" / "+eur(g.amt)}))}
var MW=null,MQ={};
function mWizard(step){MW={step:step||1};refreshFull(true)}
FV.money=function(fin){fin.appendChild(fbar(L("Geld","Money")));var w=fbody(fin,"narrow"),M=S.money;
 if(!M.setup||MW){mWiz(w);return}
 var F=mCalc();
 // deze week
 var c=el("div",{cls:"card"});c.appendChild(el("div",{cls:"sub",style:"font-size:13px",text:L("Deze week (ma tot zo)","This week (Mon to Sun)")}));
 c.appendChild(el("div",{style:"font:600 36px/1.1 Fraunces,Georgia,serif;margin:6px 0;"+(F.left<0?"color:var(--red)":""),text:eur(F.left)+L(" over"," left")}));
 c.appendChild(el("div",{cls:"bar"},[el("i",{style:"width:"+Math.min(100,F.budget>0?Math.round(100*F.spent/F.budget):100)+"%"+(F.left<0?";background:var(--red)":"")})]));
 var ln=[L("Uitgegeven ","Spent ")+eur(F.spent)+L(" van "," of ")+eur(F.budget)];if(F.left>0)ln.push(eur(F.perDay)+L(" per dag tot zondag"," per day until Sunday"));
 c.appendChild(el("div",{cls:"sub",style:"font-size:13.5px",text:ln.join(" · ")}));
 if(F.carry<0)c.appendChild(el("p",{style:"margin:8px 0 0;font-size:13.5px",text:L("Vorige week ging u over het budget. Daarom gaat er deze week "+eur(-F.carry)+" af (hoogstens de helft van een weekbudget).","Last week you went over budget, so "+eur(-F.carry)+" comes off this week (at most half a weekly budget).")}));
 if(F.extra>0)c.appendChild(el("p",{style:"margin:8px 0 0;font-size:13.5px",text:L("Extra inkomen deze week: "+eur(F.extra)+". Tip: zet de helft opzij.","Extra income this week: "+eur(F.extra)+". Tip: put half aside.")}));
 if(F.pLeft>0&&M.goals.length&&M.lastPut!==F.mo)c.appendChild(el("div",{cls:"row",style:"margin-top:10px"},[el("span",{style:"font-size:13.5px",text:L("Vorige week bleef er "+eur(F.pLeft)+" over.","Last week "+eur(F.pLeft)+" was left over.")}),el("button",{cls:"ghost",text:L("Zet opzij voor ","Put aside for ")+M.goals[0].n,onclick:function(){M.goals[0].saved=Math.round(((M.goals[0].saved||0)+F.pLeft)*100)/100;M.lastPut=F.mo;save();render();refreshFull(true);toast(eur(F.pLeft)+L(" opzij gezet"," put aside"))}})]));
 if(F.wk<=0)c.appendChild(el("p",{style:"margin:8px 0 0;color:var(--red);font-size:13.5px",text:L("Uw vaste kosten en spaardoelen zijn samen hoger dan uw inkomen. Pas het plan aan.","Fixed costs and savings exceed your income. Adjust the plan.")}));
 w.appendChild(c);
 // snel toevoegen
 var am=el("input",{type:"text",inputmode:"decimal",placeholder:"€",style:"width:90px",value:MQ.am||""}),wh=el("input",{type:"text",placeholder:L("Waaraan?","What for?"),value:MQ.wh||""}),
  ca=el("select",{},MCAT.map(function(x){return el("option",{value:x[0],text:L(x[1],x[2])})}));ca.value=MQ.ca||"eten";
 am.addEventListener("input",function(){MQ.am=am.value});wh.addEventListener("input",function(){MQ.wh=wh.value;if(!MQ.caSet){ca.value=mGuessCat(wh.value);MQ.ca=ca.value}});ca.addEventListener("change",function(){MQ.ca=ca.value;MQ.caSet=1});
 function addTx(k){var t=mSpend(am.value,wh.value,ca.value,k);if(!t){toast(L("Geef een bedrag in","Enter an amount"));am.focus();return}MQ={};save();render();refreshFull(true);
  var F2=mCalc();toast((k==="in"?"+ ":"− ")+eur(t.amt)+(k==="in"?"":" · "+L("nog ","left ")+eur(F2.left)),function(){S.money.tx=S.money.tx.filter(function(x){return x!==t});save();render();refreshFull(true)});var a2=$("#fin .addrow input");if(a2)a2.focus()}
 am.addEventListener("keydown",function(e){if(e.key==="Enter")addTx("uit")});wh.addEventListener("keydown",function(e){if(e.key==="Enter")addTx("uit")});
 w.appendChild(el("div",{cls:"addrow"},[am,wh,ca,el("button",{cls:"btn",text:L("Uitgave","Expense"),onclick:function(){addTx("uit")}}),el("button",{cls:"ghost",text:L("Inkomen","Income"),onclick:function(){addTx("in")}})]));
 w.appendChild(el("p",{cls:"sub",style:"font-size:13px;margin:-8px 0 6px",text:L("Of zeg het in de chat: \"12 euro aan de cinema\".","Or tell the chat: \"12 euros at the cinema\".")}));
 // lijst deze week
 var wt=M.tx.filter(function(t){return t.d>=F.mo}).sort(function(a,b){return a.d<b.d?1:-1});
 if(wt.length){w.appendChild(el("h3",{cls:"h3s",text:L("Deze week","This week")}));wt.forEach(function(t){w.appendChild(el("div",{cls:"trow"},[el("span",{cls:"tt"},[el("span",{text:t.n||catN(t.c)}),el("small",{cls:"sub",style:"margin-left:8px",text:dn(t.d)+(t.k==="in"?"":" · "+catN(t.c))})]),el("b",{style:"font-weight:500;"+(t.k==="in"?"color:var(--ok)":""),text:(t.k==="in"?"+":"−")+eur(t.amt).replace("−","")}),
  el("button",{cls:"x1",text:"✕",onclick:function(){var ix=M.tx.indexOf(t);M.tx.splice(ix,1);save();render();refreshFull(true);toast(L("Verwijderd","Deleted"),function(){M.tx.splice(ix,0,t);save();render();refreshFull(true)})}})]))})}
 // waar gaat het naartoe
 var cs=mCats(4),tot=cs.reduce(function(a,x){return a+x.amt},0);
 if(cs.length){w.appendChild(el("h3",{cls:"h3s",text:L("Waar gaat uw geld naartoe? (4 weken)","Where does your money go? (4 weeks)")}));
  cs.forEach(function(x){w.appendChild(el("div",{cls:"mcat"},[el("span",{text:catN(x.c)}),el("div",{cls:"bar"},[el("i",{style:"width:"+Math.round(100*x.amt/cs[0].amt)+"%"})]),el("b",{text:eur(x.amt)+" · "+Math.round(100*x.amt/tot)+"%"})]))})}
 var ws=mWeeks(4);if(ws.length){var over=ws.filter(function(x){return x>F.wk}).length,avg=ws.reduce(function(a,x){return a+x},0)/ws.length;
  w.appendChild(el("p",{cls:"sub",style:"font-size:13.5px",text:L("Gemiddeld "+eur(avg)+" per week uitgegeven, budget "+eur(F.wk)+". "+over+" van de laatste "+ws.length+" weken boven budget.","Average "+eur(avg)+" spent per week, budget "+eur(F.wk)+". "+over+" of the last "+ws.length+" weeks over budget.")}))}
 // spaardoelen
 w.appendChild(el("h3",{cls:"h3s",text:L("Spaardoelen","Savings goals")}));
 if(!M.goals.length)w.appendChild(el("p",{cls:"sub",text:L("Nog geen spaardoel.","No savings goal yet.")}));
 M.goals.forEach(function(g){var el2=mElapsed(g.start),exp=Math.min(g.amt,g.amt*el2/g.months),diff=(g.saved||0)-exp,pi=el("input",{type:"text",inputmode:"decimal",placeholder:"€",style:"width:80px"});
  w.appendChild(el("div",{cls:"card",style:"padding:14px 16px;margin:10px 0"},[el("div",{cls:"row",style:"justify-content:space-between"},[el("b",{text:g.n}),el("span",{cls:"sub",style:"font-size:13px",text:eur(g.saved||0)+" / "+eur(g.amt)})]),
   el("div",{cls:"bar"},[el("i",{style:"width:"+Math.min(100,Math.round(100*(g.saved||0)/g.amt))+"%;background:var(--ok)"})]),
   el("div",{cls:"sub",style:"font-size:13px",text:gLeft(g)?L("Nog "+eur(gLeft(g))+" in "+Math.max(1,Math.round(gMonthsLeft(g)*10)/10)+" maand(en): "+eur(gPerM(g))+" per maand, "+eur(gPerM(g)*12/52)+" per week. ","Still "+eur(gLeft(g))+" in "+Math.round(gMonthsLeft(g)*10)/10+" month(s): "+eur(gPerM(g))+"/month. ")+(Math.abs(diff)<1?L("Op schema.","On track."):diff>0?L(eur(diff)+" voor op schema.",eur(diff)+" ahead."):L(eur(-diff)+" achter op schema.",eur(-diff)+" behind.")):L("Doel bereikt! 🎉","Goal reached! 🎉")}),
   el("div",{cls:"row",style:"margin-top:8px"},[pi,el("button",{cls:"ghost",text:L("Opzij gezet","Put aside"),onclick:function(){var v=pAmt(pi.value);if(!(v>0)){pi.focus();return}g.saved=Math.round(((g.saved||0)+v)*100)/100;save();render();refreshFull(true);toast(eur(v)+L(" bij "," added to ")+g.n)}}),
    el("button",{cls:"x1",style:"margin-left:auto",title:L("Doel verwijderen","Delete goal"),text:"✕",onclick:function(){var ix=M.goals.indexOf(g);M.goals.splice(ix,1);save();render();refreshFull(true);toast(L("Doel verwijderd","Goal deleted"),function(){M.goals.splice(ix,0,g);save();render();refreshFull(true)})}})])]))});
 // advies
 w.appendChild(el("h3",{cls:"h3s",text:L("Advies","Advice")}));
 if(M.adv&&M.adv.t)w.appendChild(el("div",{cls:"card",style:"white-space:pre-wrap"},[el("div",{cls:"sub",style:"font-size:12.5px;margin-bottom:6px",text:L("Dextra, ","Dextra, ")+new Date(M.adv.at).toLocaleDateString(loc(),{day:"numeric",month:"short"})}),document.createTextNode(M.adv.t)]));
 w.appendChild(el("div",{cls:"row"},[el("button",{cls:"btn"+(MQ.busy?" dots":""),text:MQ.busy?L("Dextra denkt na","Dextra is thinking"):L("Vraag advies aan Dextra","Ask Dextra for advice"),onclick:mAdvice}),el("button",{cls:"ghost",text:L("Plan aanpassen","Adjust plan"),onclick:function(){mWizard(1)}})]))}
async function mAdvice(){if(MQ.busy)return;MQ.busy=1;refreshFull(true);var F=mCalc(),M=S.money;
 var p=persona()+"\n\nCarlo asks for honest, practical budgeting advice. He is a secondary-school student in Belgium and knows he tends to spend money too fast. Data computed by the app (euro, trust these numbers): "+JSON.stringify({income_per_month:F.inc,income:M.inc.map(function(x){return{name:x.n,amount:x.amt,per:x.per==="w"?"week":"month"}}),fixed_costs:M.fix.map(function(x){return{name:x.n,amount:x.amt,per:x.per==="w"?"week":"month"}}),weekly_budget:Math.round(F.wk*100)/100,this_week:{spent:F.spent,left:F.left,days_left:F.days},last_weeks_spent:mWeeks(6),by_category_4_weeks:mCats(4).map(function(x){return{cat:catN(x.c),amt:Math.round(x.amt*100)/100}}),goals:M.goals.map(function(g){return{name:g.n,target:g.amt,saved:g.saved||0,months_left:Math.round(gMonthsLeft(g)*10)/10,needed_per_week:Math.round(gPerM(g)*12/52*100)/100}})})+"\n\nWrite 3 to 5 short, concrete points in plain text (no markdown headers, no JSON), each with euro amounts from the data. Name the category that costs the most and one realistic way to spend less on it. Say plainly whether the savings goal is on track and what he should change if not. Give one simple habit for the rest of this week. Only budgeting and saving: no investment, loan or crypto advice. Never invent numbers that are not in the data.";
 try{var r=await ask(p,[]);var tx=String(r.text||"").replace(/```[a-z]*|```/g,"").trim();if(/^\{/.test(tx)){try{var j=JSON.parse(tx);tx=j.reply||tx}catch(e){}}M.adv={t:nofill(tx),at:Date.now()};save()}catch(e){toast(errMsg(e))}
 MQ.busy=0;refreshFull(true)}
function mWiz(w){var M=S.money,st=MW||(MW={step:1}),nl=S.lang==="nl",steps=[L("Inkomen","Income"),L("Vaste kosten","Fixed costs"),L("Spaardoel","Savings goal")];
 w.appendChild(el("div",{cls:"row",style:"margin-bottom:6px"},steps.map(function(s,i){return el("span",{cls:"pill"+(st.step===i+1?" on":""),text:(i+1)+". "+s})})));
 function list(arr,ph){var box=el("div");arr.forEach(function(x,i){box.appendChild(el("div",{cls:"trow"},[el("span",{cls:"tt",text:x.n}),el("b",{style:"font-weight:500",text:eur(x.amt)+(x.per==="w"?L(" /week"," /week"):L(" /maand"," /month"))}),el("button",{cls:"x1",text:"✕",onclick:function(){arr.splice(i,1);save();refreshFull(true)}})]))});
  var n=el("input",{type:"text",placeholder:ph}),a=el("input",{type:"text",inputmode:"decimal",placeholder:"€",style:"width:90px"}),pr=el("select",{},[el("option",{value:"m",text:L("per maand","per month")}),el("option",{value:"w",text:L("per week","per week")})]);
  function go(){var v=pAmt(a.value);if(!n.value.trim()||!(v>0)){(n.value.trim()?a:n).focus();return}arr.push({id:uid(),n:n.value.trim(),amt:v,per:pr.value});save();refreshFull(true);var f=$("#fin .addrow input");if(f)f.focus()}
  [n,a].forEach(function(x){x.addEventListener("keydown",function(e){if(e.key==="Enter")go()})});
  box.appendChild(el("div",{cls:"addrow",style:"margin-top:10px"},[n,a,pr,el("button",{cls:"btn",text:t("add"),onclick:go})]));return box}
 function nav(back,next,label){return el("div",{cls:"row",style:"margin-top:18px"},[back?el("button",{cls:"ghost",text:L("Terug","Back"),onclick:function(){st.step--;refreshFull(true)}}):null,el("button",{cls:"btn",text:label||L("Volgende","Next"),onclick:next}),M.setup?el("button",{cls:"x1",text:L("Annuleren","Cancel"),onclick:function(){MW=null;refreshFull(true)}}):null])}
 if(st.step===1){w.appendChild(el("h3",{cls:"h3s",text:L("Wat krijgt of verdient u?","What do you get or earn?")}));w.appendChild(el("p",{cls:"sub",text:L("Bv. zakgeld, studentenjob, babysitten. Vul een gemiddelde in als het wisselt.","E.g. pocket money, student job. Use an average if it varies.")}));
  w.appendChild(list(M.inc,L("Bron, bv. zakgeld","Source, e.g. pocket money")));w.appendChild(nav(false,function(){if(!M.inc.length){toast(L("Voeg minstens één inkomen toe","Add at least one income"));return}st.step=2;refreshFull(true)}))}
 if(st.step===2){var F=mCalc();w.appendChild(el("h3",{cls:"h3s",text:L("Wat moet u elke maand of week betalen?","What do you pay every month or week?")}));w.appendChild(el("p",{cls:"sub",text:L("Bv. gsm-abonnement, Spotify, busabonnement. Wat u niet zelf betaalt, laat u weg.","E.g. phone plan, Spotify. Leave out what you don't pay yourself.")}));
  w.appendChild(list(M.fix,L("Kost, bv. gsm-abonnement","Cost, e.g. phone plan")));
  w.appendChild(el("p",{style:"font-size:14px",text:L("Inkomen "+eur(F.inc)+" per maand, vaste kosten "+eur(F.fix)+". Vrij te besteden: "+eur(F.free)+" per maand ("+eur(F.free*12/52)+" per week).","Income "+eur(F.inc)+"/month, fixed costs "+eur(F.fix)+". Free: "+eur(F.free)+"/month.")}));
  w.appendChild(nav(true,function(){st.step=3;refreshFull(true)}))}
 if(st.step===3){var other=M.goals.reduce(function(a,g){return a+gPerM(g)},0);w.appendChild(el("h3",{cls:"h3s",text:L("Waarvoor wilt u sparen?","What do you want to save for?")}));
  var gn=el("input",{type:"text",placeholder:L("Doel, bv. nieuwe laptop","Goal, e.g. new laptop"),value:st.gn||""}),ga=el("input",{type:"text",inputmode:"decimal",placeholder:L("Bedrag €","Amount €"),style:"width:110px",value:st.ga||""}),gm=el("input",{type:"number",min:"1",max:"60",placeholder:L("maanden","months"),style:"width:100px",value:st.gm||""}),box=el("div");
  function upd(){st.gn=gn.value;st.ga=ga.value;st.gm=gm.value;box.textContent="";var a=pAmt(ga.value);if(!(a>0))return;var sc=mScen(a,other);
   if(sc.free<=0){box.appendChild(el("p",{style:"color:var(--red)",text:L("Na uw vaste kosten"+(other?" en andere doelen":"")+" blijft er niets over om te sparen. Verlaag eerst een vaste kost of verhoog uw inkomen.","Nothing left to save after your fixed costs. Lower a cost or raise income first.")}));return}
   box.appendChild(el("p",{cls:"sub",style:"font-size:13.5px",text:L("Dextra rekende drie tempo's uit. Kies er één of vul zelf het aantal maanden in.","Dextra worked out three speeds. Pick one or enter the months yourself.")}));
   sc.list.forEach(function(o){var j=mJudge(o.perW);box.appendChild(el("button",{cls:"scen"+(+gm.value===o.months?" on":""),onclick:function(){gm.value=o.months;upd()}},[el("b",{text:o.lab+": "+o.months+L(" maand"+(o.months>1?"en":"")," month"+(o.months>1?"s":""))}),el("span",{text:eur(a/o.months)+L(" sparen per maand · "," saved per month · ")+eur(o.perW)+L(" per week om uit te geven"," per week to spend")}),el("small",{style:"color:"+j.c,text:j.t})]))});
   var m=+gm.value;if(m>0){var perW=(sc.free-a/m)*12/52,j=mJudge(perW);box.appendChild(el("div",{cls:"card",style:"margin-top:12px"},[el("b",{text:L("Uw keuze: ","Your choice: ")+eur(a)+L(" in "," in ")+m+L(" maand(en)"," month(s)")}),el("div",{text:L("U spaart "+eur(a/m)+" per maand ("+eur(a/m*12/52)+" per week) en houdt "+eur(perW)+" per week over om uit te geven.","You save "+eur(a/m)+" per month and keep "+eur(perW)+" per week to spend.")}),el("div",{style:"color:"+j.c+";font-weight:500;margin-top:4px",text:j.t+(perW<10&&perW>=0?L(". Overweeg een maand langer.",". Consider one more month."):"")})]))}}
  [gn,ga,gm].forEach(function(x){x.addEventListener("input",upd)});
  w.appendChild(el("div",{cls:"addrow"},[gn,ga,gm]));w.appendChild(box);upd();
  w.appendChild(nav(true,function(){var a=pAmt(ga.value),m=+gm.value;if(gn.value.trim()||a>0){if(!gn.value.trim()||!(a>0)||!(m>0)){toast(L("Vul doel, bedrag en aantal maanden in, of laat alles leeg","Fill in goal, amount and months, or leave all empty"));return}M.goals.push({id:uid(),n:gn.value.trim(),amt:a,months:m,start:todayK(),saved:0})}
   if(!M.setup){M.setup=true;M.since=todayK()}MW=null;save();render();refreshFull(true);toast(L("Budget ingesteld","Budget set"))},L("Bewaar plan","Save plan")));
  if(M.goals.length)w.appendChild(el("p",{cls:"sub",style:"font-size:13px",text:L("Huidige doelen: ","Current goals: ")+M.goals.map(function(g){return g.n+" ("+eur(g.amt)+")"}).join(", ")}))}}
