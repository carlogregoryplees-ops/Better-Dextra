/* Dextra – Mail: widget, filters en mail openen.
   Gewoon script (geen module): alles deelt één gemeenschappelijke ruimte, zie index.html. */
/* ---------- mailwidget ---------- */
var MX={items:[],accs:[],fouten:[],at:0,err:""},mailSel=null,mailAll=false;
function mailHit(list,m){var h=((m.van||"")+" "+(m.adres||"")).toLowerCase();return list.some(function(k){k=String(k).toLowerCase().trim();return k&&h.indexOf(k)>=0})}
function isImp(m){return mailHit(S.mailImp,m)}
function isIgn(m){return !isImp(m)&&mailHit(S.mailIgn,m)}
function mailAccOk(m){var a=S.mailAcc||"all";return a==="all"||m.acc===a||!MX.accs.some(function(x){return x.id===a})}
function mailVis(){return MX.items.filter(function(m){return mailAccOk(m)&&(mailAll||!isIgn(m))})}
function mailFmt(d){if(!d)return"";var x=new Date(d),td=iso(new Date());return iso(x)===td?x.toLocaleTimeString("nl-BE",{hour:"2-digit",minute:"2-digit"}):x.toLocaleDateString(S.lang==="nl"?"nl-BE":"en-GB",{day:"numeric",month:"short"})}
function mailCtx(){if(!MX.accs.length)return "not connected.";var v=MX.items.filter(function(m){return !isIgn(m)}).slice(0,12);return "connected ("+MX.accs.map(function(a){return a.naam}).join(", ")+", read-only). Latest mails, newest first: "+JSON.stringify(v.map(function(m){return{from:m.van,address:m.adres,subject:m.onderwerp,date:m.datum,read:m.gelezen,important:isImp(m),preview:m.preview}}))+". Important sender keywords (match name or address): "+JSON.stringify(S.mailImp)+". Ignored sender keywords: "+JSON.stringify(S.mailIgn)+". You can only read mail: you cannot send, delete or move it."}
function mailBrief(){if(!MX.accs.length)return "";var nl=S.lang==="nl",since=Date.now()-864e5,v=MX.items.filter(function(m){return !isIgn(m)&&!m.gelezen&&m.datum&&new Date(m.datum)>since}),imp=v.filter(function(m){return isImp(m)});
 if(!v.length)return nl?"Mail: geen nieuwe ongelezen mails.":"Mail: no new unread mail.";
 return "Mail: "+v.length+(nl?" ongelezen":" unread")+(imp.length?(nl?", belangrijk: ":", important: ")+imp.slice(0,3).map(function(m){return m.van+" ("+m.onderwerp+")"}).join("; "):"")+"."}
async function loadMail(live){try{var r=await api("/api/mail"+(live?"?live=1":""));MX={items:r.items||[],accs:r.accounts||[],fouten:r.fouten||[],at:r.at||Date.now(),err:""};AG[2].on=MX.accs.length>0}catch(e){MX.err=(e&&e.message)||"niet bereikbaar"}
 var ii=$("#inp");if(!busy&&(!ii||!ii.value)){wMail();if(F.kind==="mail")refreshFull(true)}}
function wMail(){var w=$("#wMail");if(!w)return;w.textContent="";
 w.appendChild(el("div",{cls:"wlab"},[ic("mail"),el("span",{text:t("Mail")+(S.mailAcc&&S.mailAcc!=="all"&&MX.accs.length>1?" · "+(S.mailAcc==="icloud"?"iCloud":"Gmail"):"")}),MX.accs.length?el("span",{cls:"n",text:String(mailVis().filter(function(m){return!m.gelezen}).length)}):null]));w.appendChild(el("div",{cls:"expand"},[ic("grow")]));
 if(MX.accs.length){var v=mailVis().slice(0,5);w.appendChild(el("div",{cls:"mlist"},v.length?v.map(function(m){return el("div",{},[el("i",{cls:"mdot"+(m.gelezen?" r":"")}),el("b",{text:(isImp(m)?"★ ":"")+m.van}),el("span",{text:m.onderwerp})])}):[el("span",{text:L("Geen mails.","No mail.")})]))}
 else{w.appendChild(el("div",{cls:"mailempty"},[el("div",{cls:"env",text:"✉️"}),el("b",{text:L("Nog niet gekoppeld","Not connected yet")}),el("p",{cls:"sub",text:L("Open dit vak voor de stappen om iCloud of Gmail te koppelen.","Open this card for the steps to connect iCloud or Gmail.")})]));
  w.appendChild(el("div",{cls:"skel"},[1,2,3].map(function(){return el("div",{},[el("i"),el("b")])})))}
 w.onclick=function(){mailSel=null;openFull("mail",w)}}
function mailSetup(w){
 w.appendChild(el("div",{style:"text-align:center;margin:24px 0 18px"},[el("div",{style:"font-size:64px",text:"📬"}),el("h2",{text:L("Mail koppelen","Connect mail"),style:"margin-top:8px"}),el("p",{cls:"sub",text:L("Dextra leest uw mail alleen. Hij kan niets versturen, verwijderen of als gelezen markeren.","Dextra only reads your mail. It cannot send, delete or mark anything as read.")})]));
 [["iCloud",[L("Ga naar account.apple.com en meld u aan.","Go to account.apple.com and sign in."),L("Kies Inloggen en beveiliging, dan App-specifieke wachtwoorden.","Choose Sign-In and Security, then App-Specific Passwords."),L("Maak er een met de naam Dextra en kopieer het.","Create one named Dextra and copy it."),L("Cloudflare: Workers, better-dextra, Settings, Variables and Secrets. Voeg twee secrets toe: ICLOUD_USER (uw iCloud-mailadres) en ICLOUD_PASS (het app-wachtwoord).","Cloudflare: Workers, better-dextra, Settings, Variables and Secrets. Add two secrets: ICLOUD_USER (your iCloud address) and ICLOUD_PASS (the app password).")]],
  ["Gmail",[L("Zet tweestapsverificatie aan op myaccount.google.com, onder Beveiliging.","Turn on 2-Step Verification at myaccount.google.com, under Security."),L("Ga naar myaccount.google.com/apppasswords, maak een wachtwoord met de naam Dextra en kopieer het.","Go to myaccount.google.com/apppasswords, create a password named Dextra and copy it."),L("Cloudflare: voeg GMAIL_USER (uw Gmail-adres) en GMAIL_PASS (het app-wachtwoord, zonder spaties) toe als secrets.","Cloudflare: add GMAIL_USER (your Gmail address) and GMAIL_PASS (the app password, no spaces) as secrets.")]]].forEach(function(b){
  w.appendChild(el("div",{cls:"grpT",text:b[0]}));w.appendChild(el("div",{cls:"grp"},b[1].map(function(x,i){return el("div",{cls:"srow"},[el("div",{cls:"ico",style:"background:var(--acc2)",text:String(i+1)}),el("span",{cls:"lb",text:x})])})))});
 w.appendChild(el("p",{cls:"sub",text:L("Daarna: druk hieronder op Opnieuw proberen. Uw wachtwoord staat nooit in de app of in de code.","Then press Try again below. Your password is never stored in the app or the code.")}));
 if(MX.fouten.length||MX.err)w.appendChild(el("p",{cls:"sub",style:"color:var(--acc)",text:(MX.fouten.concat(MX.err?[MX.err]:[])).join(" · ")}));
 w.appendChild(el("button",{cls:"btn",text:L("Opnieuw proberen","Try again"),onclick:function(){loadMail(true)}}))}
function mailToggle(list,m){var a=S[list],o=S[list==="mailImp"?"mailIgn":"mailImp"];
 if(mailHit(a,m))S[list]=a.filter(function(k){return !mailHit([k],m)});
 else{a.push(m.adres);S[list==="mailImp"?"mailIgn":"mailImp"]=o.filter(function(k){return !mailHit([k],m)})}
 save();wMail();refreshFull(true)}
function mailFilters(w){var nl=S.lang==="nl";
 w.appendChild(el("div",{cls:"grpT",text:L("Filters","Filters")}));
 var g=el("div",{cls:"grp"});
 [["mailImp","★ "+L("Belangrijk","Important"),L("Altijd bovenaan en in de briefing.","Always on top and in the briefing.")],["mailIgn",L("Negeren","Ignore"),L("Verborgen, telt niet mee in de briefing.","Hidden, not counted in the briefing.")]].forEach(function(f){
  var inp=el("input",{type:"text",placeholder:L("Naam of adres, bv. 2dehands","Name or address, e.g. 2dehands"),style:"flex:1;min-width:0"});
  var add=function(){var v=inp.value.trim();if(!v)return;var lo=v.toLowerCase();if(!S[f[0]].some(function(k){return String(k).toLowerCase()===lo}))S[f[0]].push(v);var oth=f[0]==="mailImp"?"mailIgn":"mailImp";S[oth]=S[oth].filter(function(k){return String(k).toLowerCase()!==lo});save();wMail();refreshFull(true)};
  inp.onkeydown=function(e){if(e.key==="Enter"){e.preventDefault();add()}};
  g.appendChild(el("div",{cls:"srow",style:"flex-direction:column;align-items:stretch;gap:8px"},[
   el("div",{},[el("b",{text:f[1]}),el("span",{cls:"sub",style:"margin-left:8px;font-size:13px",text:f[2]})]),
   el("div",{style:"display:flex;flex-wrap:wrap;gap:6px"},S[f[0]].length?S[f[0]].map(function(k){return el("button",{cls:"ghost",style:"padding:5px 10px;font-size:13px",title:L("Verwijderen","Remove"),text:k+"  ✕",onclick:function(){S[f[0]]=S[f[0]].filter(function(x){return x!==k});save();wMail();refreshFull(true)}})}):[el("span",{cls:"sub",style:"font-size:13px",text:L("Nog niets.","Nothing yet.")})]),
   el("div",{style:"display:flex;gap:8px"},[inp,el("button",{cls:"btn",style:"padding:8px 14px",text:L("Toevoegen","Add"),onclick:add})])]))});
 w.appendChild(g)}
function mailOpen(m){mailSel=Object.assign({},m,{text:null});refreshFull(true);
 api("/api/mail/read?acc="+encodeURIComponent(m.acc)+"&uid="+m.uid).then(function(r){if(mailSel&&mailSel.uid===m.uid&&mailSel.acc===m.acc){mailSel=r;refreshFull(true)}}).catch(function(e){if(mailSel&&mailSel.uid===m.uid&&mailSel.acc===m.acc){mailSel.text=L("Kon de mail niet laden: ","Could not load the mail: ")+((e&&e.message)||"");mailSel.err=true;refreshFull(true)}})}
FV.mail=function(fin){fin.appendChild(fbar(t("Mail")));var w=fbody(fin,"narrow");
 if(!MX.accs.length){mailSetup(w);return}
 if(mailSel){var m=mailSel,imp=isImp(m),ign=isIgn(m);
  w.appendChild(el("button",{cls:"ghost",text:"‹ "+L("Terug","Back"),onclick:function(){mailSel=null;refreshFull(true)}}));
  w.appendChild(el("h2",{text:m.onderwerp,style:"margin:14px 0 4px"}));
  w.appendChild(el("p",{cls:"sub",text:m.van+" <"+m.adres+"> · "+mailFmt(m.datum)+" · "+m.bron}));
  w.appendChild(el("div",{cls:"row",style:"flex-wrap:wrap;gap:8px;margin-top:10px"},[
   m.text&&!m.err?el("button",{cls:"btn",text:L("Vraag Dextra","Ask Dextra"),onclick:function(){files.push(new File([L("Mail van ","Mail from ")+m.van+" <"+m.adres+">\n"+L("Onderwerp: ","Subject: ")+m.onderwerp+"\n"+L("Datum: ","Date: ")+m.datum+"\n\n"+m.text],"mail.txt",{type:"text/plain"}));closeFull();send(L("Vat deze mail kort samen en zeg of ik iets moet doen.","Summarise this mail briefly and tell me if I need to do anything."))}}):null,
   el("button",{cls:"ghost",text:(imp?"★ ":"☆ ")+L("Belangrijke afzender","Important sender"),onclick:function(){mailToggle("mailImp",m)}}),
   el("button",{cls:"ghost",text:(ign?L("Niet meer negeren","Stop ignoring"):L("Negeer afzender","Ignore sender")),onclick:function(){mailToggle("mailIgn",m)}})]));
  w.appendChild(el("div",{cls:"mtxt",text:m.text==null?L("Laden…","Loading…"):(m.text||L("(Geen tekst gevonden in deze mail.)","(No text found in this mail.)"))}));return}
 if(MX.accs.length>1){var cur=S.mailAcc||"all";
  w.appendChild(el("div",{style:"display:inline-flex;gap:4px;padding:4px;border-radius:14px;background:var(--bg);margin:6px 0 4px"},[["all",L("Alles","All")],["icloud","iCloud"],["gmail","Gmail"]].map(function(o){var n=MX.items.filter(function(m){return(o[0]==="all"||m.acc===o[0])&&!m.gelezen&&!isIgn(m)}).length;
   return el("button",{cls:cur===o[0]?"btn":"ghost",style:"padding:7px 16px;border:none"+(cur===o[0]?"":";background:transparent"),text:o[1]+(n?" ("+n+")":""),onclick:function(){S.mailAcc=o[0];save();wMail();refreshFull(true)}})})))}
 w.appendChild(el("div",{cls:"row",style:"flex-wrap:wrap;gap:8px;margin:6px 0 14px;align-items:center"},[
  el("button",{cls:"ghost",text:"↻ "+L("Vernieuwen","Refresh"),onclick:function(){loadMail(true)}}),
  el("button",{cls:"ghost",text:mailAll?L("Verberg genegeerde","Hide ignored"):L("Toon genegeerde","Show ignored"),onclick:function(){mailAll=!mailAll;refreshFull(true)}}),
  el("button",{cls:"ghost",text:L("Filters ↓","Filters ↓"),onclick:function(){var x=$("#fin .fbody");if(x)x.scrollTop=x.scrollHeight}}),
  el("span",{cls:"sub",text:MX.accs.map(function(a){return a.naam+(a.ok?" ✓":" ✕")}).join("  ")})]));
 if(MX.fouten.length)w.appendChild(el("p",{cls:"sub",style:"color:var(--acc)",text:MX.fouten.join(" · ")}));
 var v=mailVis().slice().sort(function(a,b){return(isImp(b))-(isImp(a))});
 w.appendChild(el("div",{cls:"grp"},v.length?v.map(function(m){var ign=isIgn(m);return el("div",{cls:"srow nav",style:ign?"opacity:.5":"",onclick:function(){mailOpen(m)}},[
   el("i",{cls:"mdot"+(m.gelezen?" r":"")}),
   el("div",{style:"flex:1;min-width:0"},[el("div",{style:"display:flex;gap:8px"},[el("b",{style:"flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis",text:(isImp(m)?"★ ":"")+m.van}),el("span",{cls:"sub",style:"font-size:13px",text:((S.mailAcc||"all")==="all"&&MX.accs.length>1?m.bron+" · ":"")+mailFmt(m.datum)})]),el("div",{style:"white-space:nowrap;overflow:hidden;text-overflow:ellipsis",text:m.onderwerp}),el("div",{cls:"sub",style:"font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis",text:m.preview})])])}):[el("div",{cls:"srow"},[el("span",{text:L("Geen mails.","No mail.")})])]));mailFilters(w)}

