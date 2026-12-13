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
 var ii=$("#inp");if(!busy&&(!ii||!ii.value)){wMail();if(F.kind==="mail"&&!mailSel)refreshFull(true)}}
function wMail(){var w=$("#wMail");if(!w)return;w.textContent="";
 w.appendChild(el("div",{cls:"wlab"},[ic("mail"),el("span",{text:t("Mail")+(S.mailAcc&&S.mailAcc!=="all"&&MX.accs.length>1?" · "+(S.mailAcc==="icloud"?"iCloud":"Gmail"):"")}),MX.accs.length?el("span",{cls:"n",text:String(mailVis().filter(function(m){return!m.gelezen}).length)}):null]));w.appendChild(el("div",{cls:"expand"},[ic("grow")]));
 if(MX.accs.length){var v=mailVis().slice(0,5);w.appendChild(el("div",{cls:"mlist"},v.length?v.map(function(m){return el("div",{},[el("i",{cls:"mdot"+(m.gelezen?" r":"")}),el("b",{text:(isImp(m)?"★ ":"")+m.van}),el("span",{text:(m.bijlagen?"📎 ":"")+m.onderwerp})])}):[el("span",{text:L("Geen mails.","No mail.")})]))}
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
/* ---------- mail lezen: opgebouwd zoals Gmail / iCloud Mail ---------- */
var mailDet=false,mailBlobs={},mbQ=[],mbN=0;
function mailSize(n){n=+n||0;return n<1024?n+" B":n<1048576?Math.max(1,Math.round(n/1024))+" kB":(n/1048576).toFixed(1).replace(".",",")+" MB"}
function mailLong(d){if(!d)return"";return new Date(d).toLocaleString(S.lang==="nl"?"nl-BE":"en-GB",{weekday:"short",day:"numeric",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit"})}
function mailAgo(d){if(!d)return"";var s=(Date.now()-new Date(d))/1000,nl=S.lang==="nl";if(s<60)return nl?"zonet":"just now";if(s<3600)return Math.round(s/60)+(nl?" min. geleden":" min ago");if(s<86400)return Math.round(s/3600)+(nl?" uur geleden":" h ago");var n=Math.round(s/86400);return n+(nl?(n===1?" dag geleden":" dagen geleden"):(n===1?" day ago":" days ago"))}
/* Ronde letter met een vaste kleur per afzender, zoals in Gmail. */
function mailAv(m,big){var nm=String(m.van||m.adres||"?").replace(/^[^0-9A-Za-zÀ-ÿ]+/,""),a=String(m.adres||nm),h=0;for(var i=0;i<a.length;i++)h=(h*31+a.charCodeAt(i))%360;return el("div",{cls:"mav"+(big?" lg":""),style:"background:hsl("+h+" 32% 42%)",text:(nm[0]||"?").toUpperCase()})}
/* "Carlo <c@x.be>, Lotte <l@x.be>" → ["Carlo","Lotte"] */
function mailNames(s){return(String(s||"").match(/(?:"[^"]*"|[^,])+/g)||[]).map(function(p){p=p.trim();var m=p.match(/^"?([^"<]*?)"?\s*<([^>]+)>/);return m?(m[1].trim()||m[2]):p}).filter(Boolean)}
function mailExt(a){var m=String(a.naam||"").match(/\.([a-z0-9]{1,5})$/i);return(m?m[1]:(a.type||"").split("/")[1]||"?").slice(0,4).toUpperCase()}
function mailIsImg(a){return /^image\/(jpeg|png|gif|webp|bmp)$/.test(a.type||"")}
/* Bijlage ophalen als blob (met PIN). Max. 2 tegelijk, en elke bijlage maar één keer. */
function mailBlob(m,a){var k=m.acc+"|"+m.uid+"|"+a.part;if(mailBlobs[k])return mailBlobs[k];
 var p=new Promise(function(ok,no){mbQ.push(function(){return fetch("/api/mail/part?acc="+encodeURIComponent(m.acc)+"&uid="+m.uid+"&part="+encodeURIComponent(a.part),{headers:{"x-pin":pin()}}).then(function(r){if(!r.ok)return r.json().catch(function(){return{}}).then(function(j){throw new Error(j.error||("status "+r.status))});return r.blob()}).then(function(b){ok(URL.createObjectURL(b))},function(e){delete mailBlobs[k];no(e)})});mbRun()});
 mailBlobs[k]=p;return p}
function mbRun(){while(mbN<2&&mbQ.length){var j=mbQ.shift();mbN++;j().then(function(){mbN--;mbRun()},function(){mbN--;mbRun()})}}
function mailErr(e){alert(L("Kon de bijlage niet openen: ","Could not open the attachment: ")+((e&&e.message)||""))}
function mailDl(m,a){mailBlob(m,a).then(function(u){var x=el("a",{href:u,download:a.naam});document.body.appendChild(x);x.click();x.remove()}).catch(mailErr)}
function mailOpenAtt(m,a){if(mailIsImg(a)){var im=(m.bijlagen||[]).filter(mailIsImg);mailLight(m,im,im.indexOf(a));return}
 if(a.type==="application/pdf"){var w=window.open("","_blank");mailBlob(m,a).then(function(u){if(w)w.location.href=u;else mailDl(m,a)}).catch(function(e){if(w)w.close();mailErr(e)});return}
 mailDl(m,a)}
/* Foto's groot bekijken, met pijltjes naar de volgende (zoals de fotoweergave in Mail). */
function mailLight(m,list,i){var ov=el("div",{cls:"mlight"}),cur=Math.max(0,i);
 function close(){ov.remove();document.removeEventListener("keydown",key,true)}
 function go(d){cur=(cur+d+list.length)%list.length;show()}
 function key(e){if(e.key==="Escape"){e.stopPropagation();close()}else if(e.key==="ArrowRight"&&list.length>1)go(1);else if(e.key==="ArrowLeft"&&list.length>1)go(-1)}
 function show(){var x=list[cur];ov.textContent="";var im=el("img",{alt:x.naam});mailBlob(m,x).then(function(u){im.src=u}).catch(mailErr);
  ov.appendChild(el("div",{cls:"mlbar"},[el("span",{cls:"mlname",text:x.naam+(list.length>1?"  ·  "+(cur+1)+"/"+list.length:"")}),el("button",{cls:"ghost",text:"⬇ "+L("Bewaren","Save"),onclick:function(){mailDl(m,x)}}),el("button",{cls:"circ",title:L("Sluiten","Close"),onclick:close},[ic("x")])]));
  ov.appendChild(el("div",{cls:"mlimg",onclick:function(e){if(e.target===this)close()}},[im]));
  if(list.length>1){ov.appendChild(el("button",{cls:"mlnav l",text:"‹",onclick:function(){go(-1)}}));ov.appendChild(el("button",{cls:"mlnav r",text:"›",onclick:function(){go(1)}}))}}
 document.addEventListener("keydown",key,true);document.body.appendChild(ov);show()}
/* HTML-mail veilig tonen: in een afgesloten kader zonder scripts, met de eigen opmaak van de afzender. */
var mailFH={};
function mailFrame(html,key){
 var f=el("iframe",{style:mailFH[key]?"height:"+mailFH[key]+"px":null,cls:"mframe",sandbox:"allow-same-origin allow-popups allow-popups-to-escape-sandbox",referrerpolicy:"no-referrer",title:L("Inhoud van de mail","Mail content")});
 var clean=String(html).replace(/<script[\s\S]*?<\/script\s*>/gi,"").replace(/<script\b[^>]*>/gi,"").replace(/<(meta)\b[^>]*http-equiv[^>]*>/gi,"").replace(/<base\b[^>]*>/gi,"").replace(/<\/?(iframe|frame|frameset|object|embed|form)\b[^>]*>/gi,"");
 f.srcdoc='<!DOCTYPE html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src data: https: http:; style-src \'unsafe-inline\' https: http:; font-src data: https:; media-src data: https:"><base target="_blank"><style>html,body{margin:0}body{box-sizing:border-box;padding:18px;font:15px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;color:#202124;background:#fff;overflow-wrap:break-word;transform-origin:0 0}img{max-width:100%;height:auto}pre{white-space:pre-wrap}blockquote{margin:0 0 0 .8ex;border-left:2px solid #ccc;padding-left:1ex;color:#555}a{color:#1a5fb4}</style>'+clean;
 /* Brede nieuwsbrieven (600px+) passend verkleinen op een smal scherm, en de hoogte aanpassen aan de inhoud. */
 function fit(){var d;try{d=f.contentDocument}catch(e){return}if(!d||!d.body)return;var b=d.body,de=d.documentElement;
  b.style.transform="";b.style.width="";de.style.overflow="hidden";
  var cw=f.clientWidth||1,sw=Math.max(b.scrollWidth,de.scrollWidth),z=sw>cw+2?cw/sw:1;
  if(z<1){b.style.width=sw+"px";b.style.transform="scale("+z+")"}
  mailFH[key]=Math.ceil(b.offsetHeight*z)+2;f.style.height=mailFH[key]+"px"}
 f.addEventListener("load",function(){fit();var d=f.contentDocument;if(!d)return;Array.prototype.forEach.call(d.images,function(i){if(!i.complete)i.addEventListener("load",fit)});setTimeout(fit,400);setTimeout(fit,1500)});
 if(window.ResizeObserver){var lw=0;new ResizeObserver(function(){if(f.clientWidth!==lw){lw=f.clientWidth;fit()}}).observe(f)}
 return f}
/* Gewone-tekstmail: links klikbaar, geciteerde regels (>) wat lichter. */
function mailPlain(txt){var box=el("div",{cls:"mtxt"});
 String(txt).split("\n").forEach(function(line,i){if(i)box.appendChild(document.createTextNode("\n"));var q=/^\s*>/.test(line),host=q?el("span",{cls:"mq"}):box;
  line.split(/(https?:\/\/[^\s<>"]+[^\s<>".,;:!?)\]])/).forEach(function(p,j){host.appendChild(j%2?el("a",{href:p,target:"_blank",rel:"noopener noreferrer",text:p}):document.createTextNode(p))});if(q)box.appendChild(host)});
 return box}
function mailAttBox(m){var a=m.bijlagen||[];if(!a.length)return null;
 return el("div",{cls:"matwrap"},[el("div",{cls:"matT"},[el("span",{text:"📎 "+a.length+" "+(a.length===1?L("bijlage","attachment"):L("bijlagen","attachments"))})]),
  el("div",{cls:"matts"},a.map(function(x){var img=mailIsImg(x),th=el("div",{cls:"mthumb"+(img?" img":"")},[el("span",{cls:"mext",text:img?"…":mailExt(x)})]);
   if(img)mailBlob(m,x).then(function(u){th.textContent="";th.appendChild(el("img",{src:u,alt:x.naam}))}).catch(function(){th.textContent="";th.appendChild(el("span",{cls:"mext",text:mailExt(x)}))});
   return el("div",{cls:"matt",title:x.naam,onclick:function(){mailOpenAtt(m,x)}},[th,el("div",{cls:"mattn"},[el("div",{cls:"mattx"},[el("b",{text:x.naam}),el("span",{cls:"sub",text:mailExt(x)+" · "+mailSize(x.grootte)})]),el("button",{cls:"mdl",title:L("Downloaden","Download"),text:"⬇",onclick:function(e){e.stopPropagation();mailDl(m,x)}})])])}))])}
function mailOpen(m){mailSel=Object.assign({},m,{text:null,html:"",plain:"",bijlagen:null});mailDet=false;refreshFull(true);
 api("/api/mail/read?acc="+encodeURIComponent(m.acc)+"&uid="+m.uid).then(function(r){if(mailSel&&mailSel.uid===m.uid&&mailSel.acc===m.acc){mailSel=r;refreshFull(true)}}).catch(function(e){if(mailSel&&mailSel.uid===m.uid&&mailSel.acc===m.acc){mailSel.text=L("Kon de mail niet laden: ","Could not load the mail: ")+((e&&e.message)||"");mailSel.err=true;refreshFull(true)}})}
function mailView(w){var m=mailSel,imp=isImp(m),ign=isIgn(m),nl=S.lang==="nl",ready=m.text!=null&&!m.err;
 /* bovenbalk: terug links, acties rechts (zoals de werkbalk in Gmail) */
 w.appendChild(el("div",{cls:"mtop"},[el("button",{cls:"ghost",text:"‹ "+L("Terug","Back"),onclick:function(){mailSel=null;refreshFull(true)}}),el("span",{style:"flex:1"}),
  ready?el("button",{cls:"btn",style:"padding:8px 14px",text:"✨ "+L("Vraag Dextra","Ask Dextra"),onclick:function(){var at=(m.bijlagen||[]).map(function(a){return a.naam}).join(", ");files.push(new File([L("Mail van ","Mail from ")+m.van+" <"+m.adres+">\n"+L("Onderwerp: ","Subject: ")+m.onderwerp+"\n"+L("Datum: ","Date: ")+m.datum+(at?"\n"+L("Bijlagen: ","Attachments: ")+at:"")+"\n\n"+m.text],"mail.txt",{type:"text/plain"}));closeFull();send(L("Vat deze mail kort samen en zeg of ik iets moet doen.","Summarise this mail briefly and tell me if I need to do anything."))}}):null,
  el("button",{cls:"ghost",title:ign?L("Niet meer negeren","Stop ignoring"):L("Negeer afzender","Ignore sender"),text:ign?L("Niet negeren","Unignore"):"🚫",onclick:function(){mailToggle("mailIgn",m)}})]));
 /* onderwerp + label van het account + ster */
 w.appendChild(el("div",{cls:"msubj"},[el("h2",{},[document.createTextNode(m.onderwerp+" "),el("span",{cls:"mlabel",text:m.bron||""})]),
  el("button",{cls:"mstar"+(imp?" on":""),title:L("Belangrijke afzender","Important sender"),text:imp?"★":"☆",onclick:function(){mailToggle("mailImp",m)}})]));
 /* afzender: letter, naam, adres, datum; daaronder "aan …" met uitklapbare details */
 var to=mailNames(m.aan),cc=mailNames(m.cc);
 var who=el("div",{cls:"mfrom"},[mailAv(m,true),el("div",{cls:"mfromt"},[
   el("div",{cls:"mfrom1"},[el("b",{text:m.van}),el("span",{cls:"sub madr",text:"<"+m.adres+">"}),el("span",{style:"flex:1"}),el("span",{cls:"sub mwhen",title:mailLong(m.datum),text:mailFmt(m.datum)+" ("+mailAgo(m.datum)+")"})]),
   (to.length||cc.length)?el("button",{cls:"mto",onclick:function(){mailDet=!mailDet;refreshFull(true)}},[el("span",{text:L("aan ","to ")+to.join(", ")+(cc.length?", cc: "+cc.join(", "):"")}),el("span",{text:mailDet?" ▴":" ▾"})]):null])]);
 w.appendChild(who);
 if(mailDet){var rows=[[L("van","from"),m.van+" <"+m.adres+">"],[L("aan","to"),m.aan],["cc",m.cc],[L("antwoord aan","reply-to"),m.antwoordAan],[L("datum","date"),mailLong(m.datum)],[L("account","account"),(m.bron||"")+(nl?" · Postvak IN":" · Inbox")]].filter(function(r){return r[1]});
  w.appendChild(el("div",{cls:"mdet"},rows.map(function(r){return el("div",{},[el("span",{cls:"sub",text:r[0]+":"}),el("span",{text:r[1]})])})))}
 /* inhoud */
 if(m.text==null)w.appendChild(el("div",{cls:"mtxt mload"},[el("div"),el("div"),el("div")]));
 else if(m.err)w.appendChild(el("div",{cls:"mtxt",text:m.text}));
 else if(m.html)w.appendChild(el("div",{cls:"mbody"},[mailFrame(m.html,m.acc+"|"+m.uid)]));
 else w.appendChild(mailPlain(m.plain||m.text||L("(Geen tekst gevonden in deze mail.)","(No text found in this mail.)")));
 /* bijlagen onderaan, zoals in Gmail */
 if(ready){var ab=mailAttBox(m);if(ab)w.appendChild(ab);
  /* antwoorden/doorsturen gebeurt in uw eigen mail-app: Dextra zelf verstuurt nooit iets */
  var subj=function(p){return encodeURIComponent((new RegExp("^"+p,"i").test(m.onderwerp)?"":p+" ")+m.onderwerp)};
  var fw=encodeURIComponent("\n\n---------- "+L("Doorgestuurd bericht","Forwarded message")+" ----------\n"+L("Van: ","From: ")+m.van+" <"+m.adres+">\n"+L("Datum: ","Date: ")+mailLong(m.datum)+"\n"+L("Onderwerp: ","Subject: ")+m.onderwerp+"\n\n"+String(m.text||"").slice(0,1500));
  w.appendChild(el("div",{cls:"mreply"},[el("a",{cls:"ghost",href:"mailto:"+encodeURIComponent(m.antwoordAan&&/@/.test(m.antwoordAan)?(m.antwoordAan.match(/<([^>]+)>/)||[0,m.antwoordAan])[1].trim():m.adres)+"?subject="+subj("Re:"),text:"↩ "+L("Beantwoorden","Reply")}),el("a",{cls:"ghost",href:"mailto:?subject="+subj("Fwd:")+"&body="+fw,text:"↪ "+L("Doorsturen","Forward")})]))}}
FV.mail=function(fin){fin.appendChild(fbar(t("Mail")));var w=fbody(fin,"narrow");
 if(!MX.accs.length){mailSetup(w);return}
 if(mailSel){mailView(w);return}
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
 /* lijst zoals Gmail: letter, afzender en tijd, onderwerp, voorproefje en bijlagen als kleine labels */
 w.appendChild(el("div",{cls:"grp mrows"},v.length?v.map(function(m){var ign=isIgn(m),nb=m.bijlagen||0;return el("div",{cls:"mrow"+(m.gelezen?"":" unread"),style:ign?"opacity:.5":"",onclick:function(){mailOpen(m)}},[
   mailAv(m),
   el("div",{style:"flex:1;min-width:0"},[el("div",{cls:"mr1"},[el("b",{text:(isImp(m)?"★ ":"")+m.van}),nb?el("span",{cls:"mclip",title:nb+" "+L("bijlage(n)","attachment(s)"),text:"📎"}):null,el("span",{cls:"sub mtime",text:((S.mailAcc||"all")==="all"&&MX.accs.length>1?m.bron+" · ":"")+mailFmt(m.datum)})]),el("div",{cls:"mr2",text:m.onderwerp}),el("div",{cls:"sub mr3",text:m.preview}),
    nb?el("div",{cls:"mchips"},(m.bijlagenNamen||[]).map(function(n){return el("span",{cls:"mchip",text:n})}).concat(nb>(m.bijlagenNamen||[]).length?[el("span",{cls:"sub",style:"font-size:12px",text:"+"+(nb-(m.bijlagenNamen||[]).length)})]:[])):null])])}):[el("div",{cls:"srow"},[el("span",{text:L("Geen mails.","No mail.")})])]));mailFilters(w)}
