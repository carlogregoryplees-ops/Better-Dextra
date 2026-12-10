/* Dextra – Instellingen, geheugen, woordenboek, versie en zoeken.
   Gewoon script (geen module): alles deelt één gemeenschappelijke ruimte, zie index.html. */
var MCATS=[["persoon","Persoonlijk","Personal"],["mensen","Mensen","People"],["school","School en examens","School and exams"],["band","Muziek en band","Music and band"],["project","Projecten en idee\u00ebn","Projects and ideas"],["voorkeur","Voorkeuren","Preferences"],["overig","Overig","Other"]];
var MRX={band:/band|gitar|bass|zang|drum|muziek|concert|repetitie|song|lied/i,mensen:/vriend|familie|mama|papa|moeder|vader|broer|zus|oma|opa|ouders|collega|stagiair|leraar|juf|meester/i,school:/exam|toets|test|school|\bles\b|lessen|huiswerk|wiskunde|deadline|smartschool|proefwerk|\bvakken?\b/i,project:/idee|\bapp\b|project|dextra|\bspel|kazou|bouw|eiland/i,voorkeur:/voorkeur|\bwil\b|wilt|graag|altijd|nooit|stijl|spreek|noem/i,persoon:/woont|woon|geboren|verjaar|hobby|favoriet|houdt van|heet\b|jaar oud|leeft/i};
function memCat(x){var c=S.mc[x];if(c&&MCATS.some(function(m){return m[0]===c}))return c;var o=["band","mensen","school","project","voorkeur","persoon"];for(var i=0;i<o.length;i++)if(MRX[o[i]].test(x))return o[i];return"overig"}
var DCATS=[["vak","Vakken","Subjects"],["mond","Mondelinge examens","Oral exams"],["overig","Overig","Other"]];
var DRX=/economie|engels|frans|geschiedenis|nederlands|wiskunde|natuurwetenschappen|aardrijkskunde|godsdienst|biologie|fysica|chemie|duits|muziek|lichamelijke|informatica|techniek|latijn/i;
function dictCat(d){var c=S.dc[d.a];if(c&&DCATS.some(function(m){return m[0]===c}))return c;if(/mondeling|oral/i.test(d.m||""))return"mond";if(DRX.test(d.m||""))return"vak";return"overig"}
function openDict(){dictPanel();$("#dictp").classList.add("open")}
function dictPanel(){var p=$("#dictp"),nl=S.lang==="nl",old=$("#dq"),qv=old?old.value:"",st=p.scrollTop;
 function lab(m){return nl?m[1]:m[2]}
 p.textContent="";
 p.appendChild(el("div",{cls:"top"},[el("h2",{text:t("dict")}),el("button",{cls:"ghost",text:"\u2715",onclick:function(){p.classList.remove("open")}})]));
 p.appendChild(el("p",{cls:"sub",style:"margin:6px 0 12px;font-size:13px",text:(nl?"Afkortingen die Dextra begrijpt. Aantal: ":"Abbreviations Dextra understands. Count: ")+S.dict.length}));
 var da=el("input",{placeholder:t("abbr"),style:"width:92px"}),dm=el("input",{placeholder:t("mean"),style:"flex:1;min-width:120px"}),
  ds=el("select",{},[el("option",{value:"auto",text:"Auto"})].concat(DCATS.map(function(c){return el("option",{value:c[0],text:lab(c)})})));
 function addd(){var a=da.value.trim();if(!a)return;S.dict.push({a:a,m:dm.value.trim()});if(ds.value!=="auto")S.dc[a]=ds.value;save();dictPanel()}
 dm.addEventListener("keydown",function(e){if(e.key==="Enter")addd()});
 p.appendChild(el("div",{cls:"row",style:"margin:0 0 6px"},[da,dm,ds,el("button",{cls:"btn",text:"+",onclick:addd})]));
 var q=el("input",{id:"dq",placeholder:nl?"Zoek in woordenboek\u2026":"Search dictionary\u2026",style:"width:100%;margin:6px 0 4px"}),lst=el("div",{});q.value=qv;
 function draw(){lst.textContent="";var s=q.value.trim().toLowerCase(),shown=0;
  DCATS.forEach(function(m){
   var it=S.dict.map(function(d,n){return{d:d,n:n}}).filter(function(o){return dictCat(o.d)===m[0]&&(!s||(o.d.a+" "+o.d.m).toLowerCase().indexOf(s)>=0)});
   it.sort(function(x,y){return String(x.d.a).localeCompare(String(y.d.a),"nl",{numeric:true})});
   if(!it.length)return;shown+=it.length;
   var box=el("details",{cls:"mcat",open:""},[el("summary",{},[el("b",{text:lab(m)}),el("span",{cls:"n",text:String(it.length)})])]);
   it.forEach(function(o){
    var sel=el("select",{cls:"msel",title:nl?"Verplaats naar":"Move to",onchange:function(){S.dc[o.d.a]=sel.value;save();dictPanel()}},DCATS.map(function(c){return el("option",{value:c[0],text:lab(c)})}));sel.value=dictCat(o.d);
    box.appendChild(el("div",{cls:"li",style:"align-items:flex-start"},[el("span",{},[el("b",{text:o.d.a}),document.createTextNode("  "+o.d.m)]),sel,
     el("button",{cls:"x1",text:"\u270e",onclick:function(){var a=prompt(t("abbr"),o.d.a);if(a===null||!a.trim())return;var mm=prompt(t("mean"),o.d.m);if(mm===null)return;a=a.trim();var c=S.dc[o.d.a];delete S.dc[o.d.a];if(c)S.dc[a]=c;S.dict[o.n]={a:a,m:mm.trim()};save();dictPanel()}}),
     el("button",{cls:"x1",text:"\u2715",onclick:function(){S.dict.splice(o.n,1);if(!S.dict.some(function(x){return x.a===o.d.a}))delete S.dc[o.d.a];save();dictPanel()}})]))});
   lst.appendChild(box)});
  if(!shown)lst.appendChild(el("p",{cls:"sub",text:S.dict.length?(nl?"Niets gevonden.":"Nothing found."):(nl?"Nog geen afkortingen.":"No abbreviations yet.")}))}
 q.addEventListener("input",draw);p.appendChild(q);p.appendChild(lst);draw();p.scrollTop=st}
function openMem(){memPanel();$("#memp").classList.add("open")}
function memPanel(){var p=$("#memp"),nl=S.lang==="nl",old=$("#mq"),qv=old?old.value:"",st=p.scrollTop;
 function lab(m){return nl?m[1]:m[2]}
 p.textContent="";
 p.appendChild(el("div",{cls:"top"},[el("h2",{text:t("Geheugen")}),el("button",{cls:"ghost",text:"\u2715",onclick:function(){p.classList.remove("open")}})]));
 p.appendChild(el("p",{cls:"sub",style:"margin:6px 0 12px;font-size:13px",text:(nl?"Dextra onthoudt enkel wat u bevestigt. Aantal: ":"Dextra only remembers what you confirm. Count: ")+S.mem.length}));
 var ni=el("input",{placeholder:nl?"Iets onthouden\u2026":"Remember something\u2026",style:"flex:1;min-width:0"}),
  ns=el("select",{},[el("option",{value:"auto",text:"Auto"})].concat(MCATS.map(function(c){return el("option",{value:c[0],text:lab(c)})})));
 function addm(){var v=ni.value.trim();if(!v)return;S.mem.push(v);S.mem=S.mem.slice(-40);if(ns.value!=="auto")S.mc[v]=ns.value;save();memPanel()}
 ni.addEventListener("keydown",function(e){if(e.key==="Enter")addm()});
 p.appendChild(el("div",{cls:"row",style:"margin:0 0 6px"},[ni,ns,el("button",{cls:"btn",text:t("add"),onclick:addm})]));
 var q=el("input",{id:"mq",placeholder:nl?"Zoek in geheugen\u2026":"Search memory\u2026",style:"width:100%;margin:6px 0 4px"}),lst=el("div",{});q.value=qv;
 function draw(){lst.textContent="";var s=q.value.trim().toLowerCase(),shown=0;
  MCATS.forEach(function(m){
   var it=S.mem.map(function(x,n){return{x:x,n:n}}).filter(function(o){return memCat(o.x)===m[0]&&(!s||o.x.toLowerCase().indexOf(s)>=0)});
   if(!it.length)return;shown+=it.length;
   var d=el("details",{cls:"mcat",open:""},[el("summary",{},[el("b",{text:lab(m)}),el("span",{cls:"n",text:String(it.length)})])]);
   it.forEach(function(o){
    var sel=el("select",{cls:"msel",title:nl?"Verplaats naar":"Move to",onchange:function(){S.mc[o.x]=sel.value;save();memPanel()}},MCATS.map(function(c){return el("option",{value:c[0],text:lab(c)})}));sel.value=memCat(o.x);
    d.appendChild(el("div",{cls:"li",style:"align-items:flex-start"},[el("span",{text:o.x}),sel,
     el("button",{cls:"x1",text:"\u270e",onclick:function(){var v=prompt(nl?"Aanpassen":"Edit",o.x);if(v!==null&&v.trim()){v=v.trim();var c=S.mc[o.x];delete S.mc[o.x];if(c)S.mc[v]=c;S.mem[o.n]=v;save();memPanel()}}}),
     el("button",{cls:"x1",text:"\u2715",onclick:function(){S.mem.splice(o.n,1);if(S.mem.indexOf(o.x)<0)delete S.mc[o.x];save();memPanel()}})]))});
   lst.appendChild(d)});
  if(!shown)lst.appendChild(el("p",{cls:"sub",text:S.mem.length?(nl?"Niets gevonden.":"Nothing found."):(nl?"Nog niets onthouden.":"Nothing remembered yet.")}))}
 q.addEventListener("input",draw);p.appendChild(q);p.appendChild(lst);draw();p.scrollTop=st}
function verSec(){var nl=S.lang==="nl",box=el("div",{}),tx=el("p",{cls:"sub",style:"margin:6px 0",text:(nl?"Versie ":"Version ")+CV});
 box.appendChild(el("h3",{text:"Versie"}));box.appendChild(tx);
 api("/api/status").then(function(j){if(j.versie&&j.versie!==CV)tx.textContent=nl?"Er zijn nieuwe wijzigingen ("+j.versie+"). Ververs om ze te laden.":"New changes available ("+j.versie+"). Refresh to load them.";else tx.textContent=(nl?"U heeft de laatste versie (":"You have the latest version (")+CV+")."}).catch(function(){});
 box.appendChild(el("button",{cls:"btn",text:"⟳ "+t("sync"),onclick:function(){location.reload()}}));return box}
/* ---------- instellingen ---------- */
function panel(){if(F.kind==="set")refreshFull(true)}
FV.set=function(fin){fin.appendChild(fbar(t("set")));var w=fbody(fin,"narrow");
 function grp(title,rows,pad){w.appendChild(el("div",{cls:"grpT",text:title}));w.appendChild(el("div",{cls:"grp"+(pad?" pad":"")},rows))}
 function row(icon,col,label,ctl,onclick,sub){return el("div",{cls:"srow"+(onclick?" nav":""),onclick:onclick||null},[el("div",{cls:"ico",style:"background:"+col,text:icon}),el("div",{cls:"lb"},[el("div",{text:label}),sub?el("div",{cls:"sub",style:"font-size:12.5px",text:sub}):null]),ctl||null])}
 grp(L("Uiterlijk","Appearance"),[row("🎨","#8E5A7A",t("theme"),toggle([["auto",t("auto")],["light",t("light")],["dark",t("dark")]],S.theme,function(v){S.theme=v;save();theme();refreshFull(true)}),null,S.theme==="auto"?L("Donker na zonsondergang, licht na zonsopgang","Dark after sunset, light after sunrise"):""),
  row("🌐","#3E7CB1",t("lang"),toggle([["nl","Nederlands"],["en","English"]],S.lang,function(v){setv("lang",v)}))]);
 grp("Dextra",[row("💬","#4D243D",t("tone"),toggle([["auto","Auto"],["sarcastisch",t("m_sarcastisch")],["serieus",t("m_serieus")],["coach",t("m_coach")]],S.mode,function(v){S.mode=v;save();hero();refreshFull(true)}),null,t("stand")+": "+modeLabel()),
  row("📍","#C0794F",L("Locatie","Location"),toggle(Object.keys(PL).map(function(k){return[k,k]}),S.place,function(v){S.place=v;WX={};save();theme();loadWx();render()}))]);
 grp(L("Kledingtip","Clothing tip"),[row("🧥","#C0794F",L("Naar school","To school"),toggle([["fiets",L("Fiets","Bike")],["bus","Bus"],["voet",L("Te voet","Walk")]],S.wear.mode,function(v){S.wear.mode=v;save();render();refreshFull(true)}),null,L("Bij regen op de fiets raadt Dextra regenkledij aan","With rain on the bike Dextra suggests rain gear")),
  row("🕖","#3E7CB1",L("Vertrek en terug","Leave and return"),el("span",{cls:"row"},["dep","ret"].map(function(k){var x=el("input",{type:"time",value:S.wear[k]});x.addEventListener("change",function(){if(/^\d\d:\d\d$/.test(x.value)){S.wear[k]=x.value;save();render()}});return x})),null,L("Op schooldagen zonder tijden in de agenda. Met afspraken rekent Dextra vanaf de eerste afspraak.","On school days without times in the calendar. With appointments Dextra uses the first one."))]);
 grp(L("Gegevens","Data"),[row("🧠","#7A5C9E",t("Geheugen"),el("span",{cls:"cnt",text:String(S.mem.length)}),openMem),row("📖","#3E9B5B",t("dict"),el("span",{cls:"cnt",text:String(S.dict.length)}),openDict),row("🤖","#5E6B78",t("agents"),el("span",{cls:"cnt",text:String(AG.length+S.agents.length)}),agentsSheet),row("🗂","#B07A3E",t("chats"),el("span",{cls:"cnt",text:String(S.chats.length)}),histSheet)]);
 grp(t("push"),[pushSec()],true);
 grp(L("Geld beveiligen","Protect money"),[mkSec()],true);
 grp(L("Versie","Version"),[verSec()],true)}
function agentsSheet(){openSheet("agents",function(s){s.appendChild(el("h2",{text:t("agents")}));
 AG.forEach(function(a){s.appendChild(el("div",{cls:"kv"},[el("span",{style:"color:"+(a.on?"var(--ok)":"var(--mute)"),text:a.on?"●":"○"}),el("span",{cls:"v"},[el("b",{text:a.name}),el("div",{cls:"sub",style:"font-size:13px",text:a.job})])]))});
 if(!S.agents.length)s.appendChild(el("p",{cls:"sub",text:t("noag")}));
 S.agents.forEach(function(a,i){s.appendChild(el("div",{cls:"kv"},[el("span",{text:"✦"}),el("span",{cls:"v"},[el("b",{text:a.name}),el("div",{cls:"sub",style:"font-size:13px",text:a.job||""})]),el("button",{cls:"x1",text:"✕",onclick:function(){S.agents.splice(i,1);save();agentsSheet();refreshFull(true)}})]))})})}

/* ---------- zoeken ---------- */
FV.search=function(fin){var inp=el("input",{type:"search",id:"sq",placeholder:L("Zoeken in Dextra…","Search Dextra…")});inp.value=SQ;
 fin.appendChild(el("div",{cls:"fbar"},[el("div",{cls:"sbox"},[ic("search"),inp]),closeBtn()]));var res=fbody(fin,"narrow sres");
 function run(){SQ=inp.value;res.textContent="";var q=SQ.trim().toLowerCase();if(q)res.appendChild(searchResults(q));else res.appendChild(el("p",{cls:"sub",style:"text-align:center;margin-top:40px",text:L("Zoek in chats, taken, agenda, geheugen, ideeën, spellen en nieuws.","Search chats, tasks, calendar, memory, ideas, games and news.")}))}
 inp.addEventListener("input",run);run();setTimeout(function(){inp.focus()},450)}
function searchResults(q){var box=el("div",{}),n=0;
 function has(s){return String(s||"").toLowerCase().indexOf(q)>=0}
 function grp(title,items){if(!items.length)return;n+=items.length;box.appendChild(el("h3",{text:title}));items.slice(0,8).forEach(function(x){box.appendChild(el("div",{cls:"li",onclick:x.go},[el("span",{text:x.t}),x.s?el("small",{cls:"sub",text:x.s}):null]))})}
 var ch=[];S.chats.forEach(function(c){var hit=null;c.m.forEach(function(x){if(!hit&&has(x.t))hit=x});if(has(c.title)||hit)ch.push({t:c.title||"Chat",s:hit?String(hit.t).slice(0,60):"",go:function(){cur=c.id;home=false;SQ="";closeFull()}})});
 grp(t("chats"),ch);
 grp(t("Taken"),S.tasks.filter(function(x){return has(x.title)}).map(function(x){return{t:x.title,s:x.due?dn(x.due):"",go:function(){switchFull("tasks",$("#wTasks"))}}}));
 grp(t("Agenda"),S.events.filter(function(e){return has(e.title)||has(e.place)}).map(function(e){return{t:e.title,s:dn(e.date),go:function(){switchFull("cal",$("#wCal"),{day:e.date})}}}).concat(S.rec.filter(function(r){return has(r.title)}).map(function(r){return{t:r.title,s:L("wekelijks","weekly"),go:function(){switchFull("cal",$("#wCal"))}}})));
 grp(t("Geheugen"),S.mem.filter(has).map(function(x){return{t:x,go:openMem}}).concat(S.dict.filter(function(d){return has(d.a)||has(d.m)}).map(function(d){return{t:d.a+" = "+d.m,go:openDict}})));
 grp(t("ideas"),S.ideas.filter(function(i){return has(i.t)}).map(function(i){return{t:i.t,s:i.d?L("gedaan","done"):"",go:function(){switchFull("ideas",$("#wIdeas"))}}}));
 grp(L("Spellenkluis","Game vault"),S.vault.filter(function(g){return gameFields(g).indexOf(q)>=0}).map(function(g){return{t:g.title,s:[g.dur,g.theme].filter(Boolean).join(" · "),go:function(){switchFull("vault",$("#wVault"),{after:function(){gameSheet(g)}})}}}));
 grp(t("Nieuws"),((S.news&&S.news.items)||[]).filter(function(x){return has(x.title)||has(x.summary)}).map(function(x){return{t:x.title,s:x.source||"",go:function(){if(/^https:\/\//.test(x.url))window.open(x.url,"_blank")}}}));
 if(!n)box.appendChild(el("p",{cls:"sub",style:"text-align:center;margin-top:30px",text:L("Niets gevonden.","Nothing found.")}));return box}

