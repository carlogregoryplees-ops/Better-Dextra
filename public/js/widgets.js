/* Dextra – Raster met kleine widgets en hun volledige schermen.
   Gewoon script (geen module): alles deelt één gemeenschappelijke ruimte, zie index.html. */
/* ---------- raster met kleine widgets ---------- */
function grid(){var g=$("#grid"),ids=[];
 function put(id,wide,fill,kind){var e=document.getElementById(id);if(!e)e=el("article",{cls:"w"+(wide?" wide":""),id:id});e.textContent="";e.appendChild(el("div",{cls:"expand"},[ic("grow")]));fill(e);e.onclick=function(){openFull(kind,e)};g.appendChild(e);ids.push(id)}
 var h=holOn(todayK()),wd=new Date().getDay();
 if(h&&h.v)put("wVac",true,fVac,"vac");
 put("wBrief",true,fBrief,"brief");put("wHeads",false,fHeads,"heads");put("wWx",false,fWx,"wx");
 put("wNews",true,fNews,"news");put("wIdeas",false,fIdeas,"ideas");put("wClock",false,fClock,"clock");
 put("wStudy",false,fStudy,"study");put("wMoney",false,fMoney,"money");
 if((wd===0||wd===6||inVac())&&projects().length)put("wLeft",false,fLeft,"left");
 [].slice.call(g.children).forEach(function(c){if(ids.indexOf(c.id)<0&&c!==F.src)c.remove()});tickClocks()}
function wlab(icon,txt,n){return el("div",{cls:"wlab"},[ic(icon),el("span",{text:txt}),n!=null?el("span",{cls:"n",text:String(n)}):null])}
function fBrief(e){e.appendChild(wlab("brief",bk==="e"?t("gen2"):t("gen")));e.appendChild(el("div",{cls:"wtxt",text:briefText(bk)}))}
function headsList(){var u=upcoming(14),tm=iso(new Date(Date.now()+864e5)),te=evOn(tm).filter(function(e){return!TSRX.test(e.title)}).slice(0,3).map(function(e){return{t:(e.time?e.time+" ":"")+e.title,date:tm,n:1,k:"ev"}});return u.concat(te)}
function kName(k){return{ex:L("Examen","Exam"),ts:L("Toets","Test"),dl:"Deadline",ev:L("Agenda","Calendar")}[k]}
function whenTxt(o){return o.n<0?L("te laat","overdue"):o.n===0?L("vandaag","today"):o.n===1?L("morgen","tomorrow"):L("over "+o.n+" dagen","in "+o.n+" days")}
function fHeads(e){var l=headsList().filter(function(o){return o.n<=7});e.appendChild(wlab("bell",L("Let op","Heads-up")));
 if(!l.length){e.appendChild(el("div",{cls:"big",text:"✓"}));e.appendChild(el("div",{cls:"sub",style:"font-size:13.5px",text:L("Niets dringends deze week","Nothing urgent this week")}));return}
 e.appendChild(el("div",{cls:"big",text:String(l.length)}));var b=el("div",{cls:"wl"});l.slice(0,2).forEach(function(o){b.appendChild(el("div",{},[el("b",{text:o.t,style:"font-weight:500"}),el("small",{text:whenTxt(o)})]))});e.appendChild(b)}
function fWx(e){e.appendChild(wlab("sun",L("Weer","Weather")+" · "+S.place));
 if(WX.err){e.appendChild(el("p",{cls:"sub",style:"font-size:13px",text:"Weer-agent: "+WX.err}));return}
 if(!WX.weer){e.appendChild(el("div",{cls:"big dots",text:"…"}));return}
 var nu=WX.weer.nu||{},d=(WX.weer.dagen||[])[0],R=function(x){return x==null?"?":Math.round(x)};
 e.appendChild(el("div",{cls:"big",text:(d?ico(d)+" ":"")+R(nu.temp)+"°"}));
 e.appendChild(el("div",{style:"font-size:13.5px;margin-top:4px",text:cap(nu.omschr||"")}));
 if(d)e.appendChild(el("div",{cls:"sub",style:"font-size:13px",text:"↑ "+R(d.tmax)+"°  ↓ "+R(d.tmin)+"°  💧 "+(d.regen!=null?d.regen+"%":"?")}));
 var wt=wearTip(bk==="e"?iso(new Date(Date.now()+864e5)):todayK());if(wt)e.appendChild(el("div",{style:"font-size:13px;margin-top:4px",text:"🧥 "+(bk==="e"?L("Morgen: ","Tomorrow: "):"")+wt.short}));
 if(WX.regen&&WX.regen.length)e.appendChild(el("div",{cls:"foot",text:rainSum(WX.regen)}))}
function fNews(e){var it=(S.news&&S.news.items)||[];e.appendChild(wlab("news",t("Nieuws"),it.length||null));
 if(!it.length){e.appendChild(el("p",{cls:"sub",style:"font-size:13.5px",text:L("Nog geen nieuws opgehaald.","No news yet.")}));return}
 var b=el("div",{cls:"nwi"});it.slice(0,3).forEach(function(n){b.appendChild(el("div",{},[el("b",{text:n.title}),el("small",{text:n.source||""})]))});e.appendChild(b)}
function fIdeas(e){var o=S.ideas.filter(function(i){return!i.d});e.appendChild(wlab("bulb",L("Ideeën","Ideas")));e.appendChild(el("div",{cls:"big",text:String(o.length)}));
 var b=el("div",{cls:"wl"});o.slice(-2).reverse().forEach(function(i){b.appendChild(el("div",{text:(i.c?"☑ ":"• ")+i.t}))});if(!o.length)b.appendChild(el("div",{cls:"sub",text:L("Nog geen ideeën","No ideas yet")}));e.appendChild(b)}
function tzName(z){for(var i=0;i<TZ.length;i++)if(TZ[i][1]===z)return TZ[i][0];return z}
function fClock(e){var sn=sun();e.appendChild(wlab("clock",tzName(S.tz)));e.appendChild(el("div",{cls:"big","data-clock":S.tz,style:"font-variant-numeric:tabular-nums"}));
 e.appendChild(el("div",{cls:"foot",text:"🌅 "+fmt(sn.rise,"Europe/Brussels")+"   🌇 "+fmt(sn.set,"Europe/Brussels")}))}
function fVac(e){var h=holOn(todayK());e.appendChild(wlab("palm",h.n));e.appendChild(el("div",{cls:"big",style:"font-size:28px",text:L("Vakantie! 🌴","Holiday! 🌴")}));e.appendChild(el("div",{cls:"sub",style:"font-size:13.5px;margin-top:4px",text:L("Tot en met ","Until ")+dn(h.e)}));var p=projects();if(p.length)e.appendChild(el("div",{cls:"foot",text:L("Op uw lijst: ","On your list: ")+p.slice(0,3).join(", ")}))}
function fLeft(e){var l=projects();e.appendChild(wlab("box",L("Wat liet u liggen?","Left unfinished?"),l.length));var b=el("div",{cls:"wl"});l.slice(0,4).forEach(function(x){b.appendChild(el("div",{text:"• "+x}))});e.appendChild(b)}
function tickClocks(){[].forEach.call(document.querySelectorAll("[data-clock]"),function(c){try{c.textContent=new Date().toLocaleTimeString("nl-BE",c.getAttribute("data-sec")?{timeZone:c.getAttribute("data-clock")}:{timeZone:c.getAttribute("data-clock"),hour:"2-digit",minute:"2-digit"})}catch(e){}})}
setInterval(tickClocks,1000);

/* ---------- volledige schermen van de kleine widgets ---------- */
FV.brief=function(fin){fin.appendChild(fbar(t("brief")));var w=fbody(fin,"narrow");
 w.appendChild(toggle([["m",t("gen")],["e",t("gen2")]],bk,function(v){bk=v;grid();refreshFull(true)}));
 w.appendChild(el("div",{cls:"card",style:"font-size:16px;white-space:pre-wrap;line-height:1.7"},[document.createTextNode(briefText(bk))]));
 w.appendChild(el("button",{cls:"btn",text:"💬 "+L("Bespreek met Dextra","Discuss with Dextra"),onclick:function(){var tx=briefText(bk);closeFull();setTimeout(function(){send(L("Hier is mijn briefing. Wat zijn de belangrijkste aandachtspunten?\n\n","Here is my briefing. What are the key points?\n\n")+tx)},700)}}))}
FV.heads=function(fin){fin.appendChild(fbar(L("Let op","Heads-up")));var w=fbody(fin,"narrow"),l=headsList();
 w.appendChild(el("p",{cls:"sub",text:L("Toetsen, examens en deadlines voor de komende 14 dagen, plus wat er morgen in uw agenda staat.","Tests, exams and deadlines for the next 14 days, plus tomorrow's calendar.")}));
 if(!l.length)w.appendChild(el("div",{style:"text-align:center;margin:40px 0"},[el("div",{style:"font-size:54px",text:"🎉"}),el("p",{cls:"sub",text:L("Niets dringends. Geniet ervan.","Nothing urgent. Enjoy.")})]));
 l.forEach(function(o){w.appendChild(el("div",{cls:"hk",onclick:function(){switchFull("cal",$("#wCal"),{day:o.date})}},[el("span",{cls:"kb"+(o.k==="ex"?" ex":""),text:kName(o.k)}),el("span",{text:o.t}),el("small",{cls:"sub",text:whenTxt(o)+" · "+dn(o.date)})]))})}
FV.wx=function(fin){var sn=sun();fin.appendChild(fbar(L("Weer","Weather")));var w=fbody(fin);
 w.appendChild(el("div",{cls:"row",style:"justify-content:space-between"},[toggle(Object.keys(PL).map(function(k){return[k,k]}),S.place,function(v){S.place=v;WX={};save();theme();loadWx();render()}),el("span",{cls:"sub",text:"🌅 "+t("sr")+" "+fmt(sn.rise,"Europe/Brussels")+"   🌇 "+t("ss")+" "+fmt(sn.set,"Europe/Brussels")})]));
 w.appendChild(wxCard())}
FV.clock=function(fin){fin.appendChild(fbar(L("Klok","Clock")));var w=fbody(fin,"narrow");
 w.appendChild(el("div",{cls:"bigclock","data-clock":S.tz,"data-sec":"1"}));
 var sl=el("select",{style:"display:block;margin:0 auto 24px",onchange:function(){S.tz=this.value;save();grid();refreshFull(true)}},TZ.map(function(z){return el("option",{value:z[1],text:z[0]})}));sl.value=S.tz;w.appendChild(sl);
 w.appendChild(el("div",{cls:"grpT",text:L("Wereldklok","World clock")}));
 TZ.forEach(function(z){w.appendChild(el("div",{cls:"wc"},[el("span",{text:z[0]}),el("b",{"data-clock":z[1]})]))});tickClocks()}
FV.news=function(fin){fin.appendChild(fbar(t("Nieuws"),[el("button",{cls:"circ"+(busy?" spin":""),title:L("Ververs nieuws","Refresh news"),onclick:loadNews},[ic("refresh")])]));var w=fbody(fin),nl=S.lang==="nl";
 if(busy)w.appendChild(el("p",{cls:"sub dots",text:t("think")}));
 if(S.news&&S.news.at)w.appendChild(el("p",{cls:"sub",style:"margin:0;font-size:13px",text:L("Bijgewerkt ","Updated ")+new Date(S.news.at).toLocaleString(loc(),{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"})}));
 if(S.news&&S.news.summary)w.appendChild(el("div",{cls:"card"},[el("p",{style:"margin:0",text:S.news.summary})]));
 var it=(S.news&&S.news.items)||[];if(!it.length&&!busy)w.appendChild(el("p",{cls:"sub",text:L("Nog geen nieuws opgehaald. Tik op ververs.","No news yet. Tap refresh.")}));
 it.forEach(function(n){var c=el("div",{cls:"card art"},[el("h3",{text:n.title}),el("div",{cls:"sub",style:"font-size:13px;margin:4px 0 8px"},[el("span",{text:(n.source||"")+(n.date&&!isNaN(new Date(n.date))?" · "+new Date(n.date).toLocaleDateString(loc(),{weekday:"short",day:"numeric",month:"short"}):"")+" · "}),el("a",{href:/^https:\/\//.test(n.url)?n.url:"#",target:"_blank",rel:"noopener",text:(nl?"Lees artikel":"Read article")+" ↗"})]),el("p",{text:n.summary||n.teaser||"",style:"margin:6px 0 10px"})]);
  if(n.words&&n.words.length){c.appendChild(el("div",{cls:"sub",style:"font-size:12px;letter-spacing:.06em;text-transform:uppercase;margin:6px 0",text:nl?"3 begrippen":"3 terms"}));n.words.forEach(function(x){c.appendChild(el("div",{cls:"term"},[el("b",{text:x.word}),el("span",{text:": "+x.explanation})]))})}
  w.appendChild(c)})}
FV.ideas=function(fin){fin.appendChild(fbar(t("ideas")));var w=fbody(fin,"narrow"),open=S.ideas.filter(function(i){return!i.d}),wd=new Date().getDay(),wk=wd===0||wd===6||inVac();
 w.appendChild(el("p",{cls:"sub",style:"margin-top:0",text:wk?L("Vink aan wat Claude mag bouwen.","Tick what Claude may build."):L("Noteer hier ideeën voor Dextra. In het weekend kiest u wat Claude mag bouwen.","Note ideas for Dextra here. At the weekend you choose what Claude may build.")}));
 var inp=el("input",{type:"text",placeholder:L("Een idee voor Dextra…","An idea for Dextra…")});
 function go(){var v=inp.value.trim();if(!v)return;S.ideas.push({id:uid(),t:v,ts:Date.now(),c:false,d:false});save();render();refreshFull(true);toast(L("Idee bewaard","Idea saved"));var ni=$("#fin .addrow input");if(ni)ni.focus()}
 inp.addEventListener("keydown",function(e){if(e.key==="Enter"){e.preventDefault();go()}});
 w.appendChild(el("div",{cls:"addrow"},[inp,el("button",{cls:"btn",text:t("add"),onclick:go})]));
 if(!open.length)w.appendChild(el("p",{cls:"sub",text:L("Nog geen open ideeën.","No open ideas yet.")}));
 open.forEach(function(i){w.appendChild(el("div",{cls:"trow"},[el("button",{cls:"ck"+(i.c?" on":""),onclick:function(){i.c=!i.c;save();render();refreshFull(true)}}),el("span",{cls:"tt",text:i.t}),el("button",{cls:"x1",text:"✕",onclick:function(){var ix=S.ideas.indexOf(i);S.ideas.splice(ix,1);save();render();refreshFull(true);toast(L("Idee verwijderd","Idea deleted"),function(){S.ideas.splice(ix,0,i);save();render();refreshFull(true)})}})]))});
 var ch=open.filter(function(i){return i.c});
 if(ch.length)w.appendChild(el("div",{cls:"row",style:"margin-top:16px"},[el("button",{cls:"btn",text:L("Kopieer gekozen","Copy chosen")+" ("+ch.length+")",onclick:function(){var s=L("Claude, bouw dit in Dextra:\n","Claude, build this in Dextra:\n")+ch.map(function(i,n){return(n+1)+". "+i.t}).join("\n");try{navigator.clipboard.writeText(s);toast(L("Gekopieerd","Copied"))}catch(e){}}}),el("button",{cls:"ghost",text:L("Markeer als gedaan","Mark done"),onclick:function(){ch.forEach(function(i){i.d=true});save();render();refreshFull(true)}})]));
 var dn1=S.ideas.filter(function(i){return i.d});if(dn1.length)w.appendChild(el("details",{style:"margin-top:22px"},[el("summary",{cls:"sub",style:"cursor:pointer",text:L("Gedaan","Done")+" ("+dn1.length+")"})].concat(dn1.map(function(i){return el("div",{cls:"li sub"},[el("span",{text:"✓ "+i.t})])}))))}
FV.vac=function(fin){var h=holOn(todayK())||{n:"",e:todayK(),a:""},td=todayK(),pr=projects();fin.appendChild(fbar(h.n));var w=fbody(fin,"narrow");
 w.appendChild(el("div",{style:"text-align:center;margin:20px 0"},[el("div",{style:"font-size:64px",text:"🌴"}),el("p",{cls:"sub",text:L("Vakantie tot en met ","Holiday until ")+dn(h.e)+"."})]));
 if(h.a===td)w.appendChild(el("p",{text:L("De vakantie is begonnen. Wat wilt u deze dagen doen of afwerken?","The holiday has started. What do you want to do or finish these days?")}));
 if(pr.length){w.appendChild(el("div",{cls:"grpT",text:L("Op uw lijst","On your list")}));w.appendChild(el("div",{cls:"grp"},pr.slice(0,10).map(function(x){return el("div",{cls:"srow"},[el("span",{cls:"lb",text:x})])})))}
 w.appendChild(el("button",{cls:"btn",text:L("Plan de vakantie met Dextra","Plan the holiday with Dextra"),onclick:function(){closeFull();setTimeout(function(){send(L("De vakantie is begonnen. Help mij een plan te maken voor deze dagen, met mijn projecten, ideeën en taken.","The holiday has started. Help me plan these days with my projects, ideas and tasks."))},700)}}))}
FV.left=function(fin){fin.appendChild(fbar(L("Wat liet u liggen?","What did you leave unfinished?")));var w=fbody(fin,"narrow"),l=projects();
 w.appendChild(el("p",{cls:"sub",text:L("Gekozen ideeën, spellen die nog af moeten en privétaken.","Chosen ideas, unfinished games and private tasks.")}));
 w.appendChild(el("div",{cls:"grp"},l.map(function(x){return el("div",{cls:"srow"},[el("span",{cls:"lb",text:x})])})));
 w.appendChild(el("button",{cls:"btn",text:"💬 "+L("Kies er één met Dextra","Pick one with Dextra"),onclick:function(){closeFull();setTimeout(function(){send(L("Dit liet ik liggen: ","I left this unfinished: ")+l.join(", ")+L(". Waar begin ik best mee?",". Where should I start?"))},700)}}))}

