/* Dextra – Basis: vaste lijsten, vertalingen, de toestand S, opslaan/synchroniseren en kleine hulpfuncties.
   Gewoon script (geen module): alles deelt één gemeenschappelijke ruimte, zie index.html. */
var TZ=[["België","Europe/Brussels"],["Verenigd Koninkrijk","Europe/London"],["VS (New York)","America/New_York"],["VS (Los Angeles)","America/Los_Angeles"],["Japan","Asia/Tokyo"],["Australië","Australia/Sydney"],["Turkije","Europe/Istanbul"],["Marokko","Africa/Casablanca"]];
var PL={Mol:[51.19,5.11,"2400"],Geel:[51.16,4.99,"2440"],Hulshout:[51.06,4.79,"2235"]};
var AG=[{name:"Agenda-agent",job:"beheert de agenda, voegt toe en past aan",on:true},{name:"Nieuws-agent",job:"zoekt economienieuws met bronlink",on:false},{name:"Mail-agent",job:"leest iCloud en Gmail (alleen lezen), markeert belangrijke afzenders en negeert de rest",on:false},{name:"Weer-agent",job:"vergelijkt Buienradar, Open-Meteo en MET Norway voor weer per uur, met kledingtip",on:false},{name:"Studie-agent",job:"verdeelt leerstof over de dagen voor een examen en schuift gemiste sessies door",on:true},{name:"Geld-agent",job:"houdt uitgaven en spaardoelen bij, rekent het weekbudget uit en geeft advies",on:true}];
var T={nl:{Dextra:"Dextra",Nieuws:"Nieuws",Taken:"Taken",Mail:"Mail",Agenda:"Agenda",ask:"Vraag het aan Dextra…",set:"Instellingen",save:"Bewaar",lang:"Taal",tone:"Stijl",dry:"Droog",loose:"Persoonlijk",theme:"Thema",auto:"Auto",light:"Licht",dark:"Donker",agents:"Agents",noag:"Geen extra agents. Vraag Dextra om er een te maken.",dict:"Woordenboek",abbr:"Afkorting",mean:"Betekenis",add:"Toevoegen",sync:"Synchroniseer",notes:"Notities voor Claude",copy:"Kopieer lijst",brief:"Briefing",gen:"Ochtendbriefing",gen2:"Avondbriefing",task:"Nieuwe taak",school:"School",priv:"Privé",week:"Week",month:"Maand",mailt:"Mail is nog niet gekoppeld. Dat doen we samen in een volgende stap.",ev:"Titel",think:"Dextra denkt na…",att:"Bijlage",mem:"Onthouden",files:"bestand(en) toegevoegd",sr:"Zon op",ss:"Zon onder",newc:"＋ Nieuwe chat",chats:"Chats",del:"Chat verwijderen?"},
en:{Dextra:"Dextra",Nieuws:"News",Taken:"Tasks",Mail:"Mail",Agenda:"Calendar",ask:"Ask Dextra…",set:"Settings",save:"Save",lang:"Language",tone:"Style",dry:"Dry",loose:"Personal",theme:"Theme",auto:"Auto",light:"Light",dark:"Dark",agents:"Agents",noag:"No extra agents. Ask Dextra to create one.",dict:"Dictionary",abbr:"Abbreviation",mean:"Meaning",add:"Add",sync:"Sync",notes:"Notes for Claude",copy:"Copy list",brief:"Briefing",gen:"Morning briefing",gen2:"Evening briefing",task:"New task",school:"School",priv:"Private",week:"Week",month:"Month",mailt:"Mail is not connected yet. We will do that together in a later step.",ev:"Title",think:"Dextra is thinking…",att:"Attachment",mem:"Remember",files:"file(s) attached",sr:"Sunrise",ss:"Sunset",newc:"＋ New chat",chats:"Chats",del:"Delete chat?"}};
var SUG={nl:["Wat staat er vandaag op het programma?","Voeg iets toe aan mijn agenda","Hoe is het weer vandaag?"],en:["What is on the schedule today?","Add something to my calendar","How is the weather today?"]};
var X={nl:{Geheugen:"Geheugen",overview:"Overzicht",stand:"Stand",m_sarcastisch:"Sarcastisch",m_serieus:"Serieus",m_coach:"Coach",keepc:"Chat bewaren",reply:"Antwoord op dit bericht",due:"Deadline",ideas:"Ideeën voor Claude",vault:"Spelideeënkluis",push:"Meldingen"},en:{Geheugen:"Memory",overview:"Overview",stand:"Mode",m_sarcastisch:"Sarcastic",m_serieus:"Serious",m_coach:"Coach",keepc:"Keep chat",reply:"Reply to this message",due:"Deadline",ideas:"Ideas for Claude",vault:"Game vault",push:"Notifications"}};
for(var XL in X)for(var XK in X[XL])T[XL][XK]=X[XL][XK];
var CV="2026-12-10d";
var HOL=[["Herfstvakantie","2026-11-02","2026-11-08"],["Kerstvakantie","2026-12-21","2027-01-03"],["Krokusvakantie","2027-02-08","2027-02-14"],["Paasvakantie","2027-03-29","2027-04-11"],["Zomervakantie","2027-07-01","2027-08-31"]];
var FD=[["Wapenstilstand","2026-11-11","2026-11-11"],["Dag van de Arbeid","2027-05-01","2027-05-01"],["Hemelvaart en brugdag","2027-05-06","2027-05-07"],["Pinkstermaandag","2027-05-17","2027-05-17"]];
var MODEP={sarcastisch:"Tone: dry, concise, deadpan wit and light sarcasm. Wit comes from understatement and precise wording.",serieus:"Tone: serious, calm and focused. No jokes, no sarcasm, no small talk. Short and concrete.",coach:"Tone: encouraging coach. Practical and warm. Propose one small concrete next step (a short study task when a test is near, a project step during holidays). Light humour is allowed."};
var SEED=[
{title:"Één-tegen-allen",dur:"30 min",size:"leefgroep (±19-20)",age:"11-12",tags:["jeugdbeweging","leefgroep tegen leiding"],rules:"De hele leefgroep speelt tegen de leiding. Samen werken ze een lijst met opdrachten af binnen een tijdslimiet.",note:"Dag 1, 30 minuten."},
{title:"Homo Universalis",size:"±20",age:"11-12",tags:["afvalspel","rondes"],mat:"pingpongballen (ronde 2)",rules:"10 rondes. Na elke ronde vallen 2 deelnemers af, zonder puntensysteem.\nRonde 2, Paard en ruiter: op signaal stijgt de ruiter af, loopt een ronde, kruipt door de benen van het paard en pakt een pingpongbal. Het duo zonder bal valt af."},
{title:"Dat is niet eerlijk",tags:["teams","geparkeerd"],rules:"Twee teams: 'met' en 'zonder'. Het team 'met' krijgt bij elk minispel een voorwerp, soms een voordeel, soms niet. Een ronde winnen geeft 5 punten. Klagen dat het niet eerlijk is kost een punt.",note:"Voorlopig geparkeerd. Alternatief gezocht voor het 2u30-blok."},
{title:"Dikke Berta",tags:["ruige spelen"],note:"Onderdeel van de ruige spelen (2u30-blok). Regels nog in te vullen."},
{title:"Krokodillengevecht",tags:["ruige spelen","minitoernooi"],note:"Minitoernooi binnen de ruige spelen. Regels nog in te vullen."},
{title:"4-teamsspel",dur:"90 min",size:"±20",age:"11-12",theme:"4 rijken of 4 stammen",tags:["vaardigheden","namiddag","4 teams"],rules:"Vier teams doen vaardigheidsopdrachten tegen elkaar.",note:"Inkleding: 4 rijken, met 4 stammen als alternatief. Regels nog uit te werken."},
{title:"Het Gildentoernooi",tags:["geparkeerd"],note:"Concept geparkeerd, nog uit te werken."}
];
var EXRX=/exam/i,TSRX=/toets|test|overhoring|proefwerk|exam/i,DNN=["zo","ma","di","wo","do","vr","za"];
var NEEDC={study_exam:1,event:1,recurring:1,memory:1,"delete":1,delete_task:1};
var home=true,quote=null,selTxt="",SQ="",vq="",vform=null,cmb=[],cres=null,newVer="",vNote="";
function uid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,6)}
function bd(ts){return new Date(ts).toLocaleDateString("sv-SE",{timeZone:"Europe/Brussels"})}
function holOn(k){var i;for(i=0;i<HOL.length;i++)if(k>=HOL[i][1]&&k<=HOL[i][2])return{n:HOL[i][0],v:1,a:HOL[i][1],e:HOL[i][2]};for(i=0;i<FD.length;i++)if(k>=FD[i][1]&&k<=FD[i][2])return{n:FD[i][0],v:0,a:FD[i][1],e:FD[i][2]};return null}
function inVac(k){var h=holOn(k||iso(new Date()));return!!(h&&h.v)}
function upcoming(days){var now=new Date(),td=iso(now),lim=iso(new Date(now.getTime()+days*864e5)),out=[];
 S.events.forEach(function(e){if(e.date>=td&&e.date<=lim&&TSRX.test(e.title))out.push({t:e.title,date:e.date,k:EXRX.test(e.title)?"ex":"ts"})});
 (S.study&&S.study.exams||[]).forEach(function(x){if(x.date>=td&&x.date<=lim&&!out.some(function(o){return o.date===x.date&&o.t.toLowerCase().indexOf(x.subj.toLowerCase())>=0}))out.push({t:L("Examen ","Exam ")+x.subj,date:x.date,k:"ex"})});
 S.tasks.forEach(function(x){if(!x.done&&x.due&&x.due<=lim)out.push({t:x.title,date:x.due,k:TSRX.test(x.title)?(EXRX.test(x.title)?"ex":"ts"):"dl"})});
 var t0=new Date(td+"T12:00:00");out.forEach(function(o){o.n=Math.round((new Date(o.date+"T12:00:00")-t0)/864e5)});
 out.sort(function(a,b){return a.date<b.date?-1:a.date>b.date?1:0});return out}
function effMode(){if(S.mode&&S.mode!=="auto")return S.mode;var u=upcoming(14);if(u.some(function(o){return o.k==="ex"&&o.n>=0}))return"serieus";if(u.some(function(o){return o.k==="ts"&&o.n>=0&&o.n<=5}))return"coach";return"sarcastisch"}
function modeLabel(){return t("m_"+effMode())+(S.mode==="auto"?" (auto)":"")}
function openToday(){var d=bd(Date.now()),best=null;S.chats.forEach(function(c){if(c.m&&c.m.length&&bd(c.ts)===d&&(!best||c.ts>best.ts))best=c});if(best)cur=best.id}
function track(){try{stDaily()}catch(e){}var n=new Date(),k=iso(n);if(S.lastOpen!==k){S.lastOpen=k;S.opens[k]=n.getHours()*60+n.getMinutes();var ks=Object.keys(S.opens).sort();while(ks.length>21)delete S.opens[ks.shift()];save()}}
function fixup(){
 if(!S.mc)S.mc={};if(!S.dc)S.dc={};if(!S.ideas)S.ideas=[];if(!S.mailImp)S.mailImp=[];if(!S.mailIgn)S.mailIgn=[];if(!S.vault)S.vault=[];if(!S.seeded)S.seeded={};if(!S.opens)S.opens={};if(!S.pn)S.pn=JSON.parse(JSON.stringify(D.pn));if(!S.pn.v){if(!S.pn.bt||S.pn.bt==="07:00")S.pn.bt="06:30";if(!S.pn.max||S.pn.max<5)S.pn.max=5;if(!S.pn.et)S.pn.et="20:00";S.pn.v=2;save()}
 (S.notes||[]).forEach(function(n){if(n&&!S.ideas.some(function(i){return i.t===n}))S.ideas.push({id:uid(),t:n,ts:Date.now(),c:false,d:false})});S.notes=[];
 if(!S.seeded.concert){S.seeded.concert=1;if(!S.events.some(function(e){return e.date==="2027-04-17"&&/concert/i.test(e.title)}))S.events.push({title:"Jaarlijks concert",date:"2027-04-17",time:"",end:"",place:""})}
 if(!S.seeded.vault){S.seeded.vault=1;SEED.forEach(function(g){if(!S.vault.some(function(v){return v.title===g.title}))S.vault.push(Object.assign({id:uid(),tags:[],mat:"",rules:"",note:"",dur:"",size:"",age:"",theme:"",wip:false,ts:Date.now()},g))})}
 var lim=Date.now()-7*864e5;S.chats=S.chats.filter(function(c){return c.keep||c.ts>lim});
 if(!S.wear)S.wear=JSON.parse(JSON.stringify(D.wear));if(!S.study)S.study=JSON.parse(JSON.stringify(D.study));["exams","sess","off","tight"].forEach(function(k){if(!S.study[k])S.study[k]=[]});if(!S.study.cap)S.study.cap={wd:90,we:180};
 if(!S.money)S.money=JSON.parse(JSON.stringify(D.money));["inc","fix","goals","tx"].forEach(function(k){if(!S.money[k])S.money[k]=[]});
 if(["auto","sarcastisch","serieus","coach"].indexOf(S.mode)<0)S.mode="auto"}
var D={wear:{dep:"07:30",ret:"16:30",lead:30,mode:"bus"},study:{exams:[],sess:[],off:[],cap:{wd:90,we:180},tight:[],ran:""},money:{setup:false,since:"",lastPut:"",inc:[],fix:[],goals:[],tx:[],adv:null},mailImp:[],mailIgn:[],mailAcc:"all",briefSeen:"",mc:{},dc:{},lang:"nl",tone:"dry",theme:"auto",place:"Mol",tz:"Europe/Brussels",cal:"month",tasks:[],events:[],dict:[],mem:[],notes:[],agents:[],chat:[],chats:[],brief:null,news:null,wv:"dag",rec:[],mode:"auto",ideas:[],vault:[],seeded:{},opens:{},lastOpen:"",pn:{on:true,brief:true,bt:"06:30",et:"20:00",evb:true,rain:true,wake:true,prep:true,dl:true,ideas:true,ev:true,vac:true,max:5,v:2}};
var WX={},S=JSON.parse(JSON.stringify(D)),tab="Dextra",off=0,files=[],busy=false,timer=null,cur=null,selDay=null,bk=(new Date().getHours()<15?"m":"e");
function t(k){return T[S.lang][k]||k}
function $(s,r){return (r||document).querySelector(s)}
function el(tag,p,kids){var e=document.createElement(tag);for(var k in (p||{})){if(p[k]==null)continue;if(k==="text")e.textContent=p[k];else if(k.slice(0,2)==="on")e.addEventListener(k.slice(2),p[k]);else if(k==="cls")e.className=p[k];else if(p[k]!==null)e.setAttribute(k,p[k])}(kids||[]).forEach(function(c){if(c)e.appendChild(c)});return e}
function iso(d){var m=d.getMonth()+1,x=d.getDate();return d.getFullYear()+"-"+(m<10?"0":"")+m+"-"+(x<10?"0":"")+x}
function pin(){var p=localStorage.getItem("dpin");if(!p){p=prompt("PIN voor Dextra");if(p)localStorage.setItem("dpin",p)}return p||""}
async function api(path,opt){opt=opt||{};opt.headers=Object.assign({"x-pin":pin(),"content-type":"application/json"},opt.headers||{});var r=await fetch(path,opt),j={};try{j=await r.json()}catch(e){}if(r.status===401){localStorage.removeItem("dpin");throw {code:"pin",message:"PIN onjuist"}}if(!r.ok)throw {code:"api",message:j.error||("status "+r.status)};return j}
function SJ(){return JSON.stringify(S,function(k,v){return k==="imgs"?undefined:v})}
function save(){S.chats.sort(function(a,b){return b.ts-a.ts});while(S.chats.length>1&&SJ().length>180000)S.chats.pop();try{localStorage.setItem("dextra",SJ())}catch(e){}clearTimeout(timer);timer=setTimeout(function(){api("/api/state",{method:"PUT",body:SJ()}).catch(function(){})},800)}
function merge(o){for(var k in D)if(o&&o[k]!==undefined)S[k]=o[k];if(S.chat&&S.chat.length){S.chats.push({id:"oud"+Date.now().toString(36),title:"Eerdere chat",ts:Date.now()-1,m:S.chat});S.chat=[]}fixup()}
function curChat(){for(var i=0;i<S.chats.length;i++)if(S.chats[i].id===cur)return S.chats[i];return null}
function msgs(){var c=curChat();return c?c.m:[]}
function sun(){var p=PL[S.place],n=new Date(),y0=new Date(n.getFullYear(),0,0),N=Math.floor((n-y0)/864e5),r=Math.PI/180,B=r*360/365*(N-81),dec=23.44*Math.sin(B)*r,eot=9.87*Math.sin(2*B)-7.53*Math.cos(B)-1.5*Math.sin(B),c=(Math.sin(-.833*r)-Math.sin(p[0]*r)*Math.sin(dec))/(Math.cos(p[0]*r)*Math.cos(dec)),H=Math.acos(Math.max(-1,Math.min(1,c)))/r,noon=720-4*p[1]-eot,mid=Date.UTC(n.getFullYear(),n.getMonth(),n.getDate());return{rise:new Date(mid+(noon-4*H)*6e4),set:new Date(mid+(noon+4*H)*6e4)}}
function fmt(d,tz){return d.toLocaleTimeString(S.lang==="nl"?"nl-BE":"en-GB",{hour:"2-digit",minute:"2-digit",timeZone:tz||S.tz})}
function theme(){var m=S.theme,d=m==="dark";if(m==="auto"){var s=sun(),n=new Date();d=n<s.rise||n>s.set}document.documentElement.setAttribute("data-t",d?"dark":"light")}
function greet(){var h=+new Date().toLocaleString("en-GB",{hour:"2-digit",hour12:false,timeZone:"Europe/Brussels"});var nl=h<6?"Goedenacht":h<12?"Goedemorgen":h<18?"Goedemiddag":"Goedenavond",en=h<6?"Good night":h<12?"Good morning":h<18?"Good afternoon":"Good evening";return (S.lang==="nl"?nl:en)+", Carlo."}
function dn(s){var d=new Date(s);return isNaN(d)?String(s||""):d.toLocaleDateString(S.lang==="nl"?"nl-BE":"en-GB",{weekday:"short",day:"numeric",month:"short"})}
var DAYN={zondag:0,maandag:1,dinsdag:2,woensdag:3,donderdag:4,vrijdag:5,zaterdag:6,sunday:0,monday:1,tuesday:2,wednesday:3,thursday:4,friday:5,saturday:6};
function evOn(k){var out=[],wd=new Date(k+"T12:00:00").getDay();S.events.forEach(function(e,ix){if(e.date===k)out.push({title:e.title,time:e.time,end:e.end,place:e.place,ix:ix})});S.rec.forEach(function(r){if(r.days.indexOf(wd)>=0&&(!r.from||k>=r.from))if(!(r.skip&&r.skip.indexOf(k)>=0))out.push({title:r.title,time:r.time,end:r.end,place:r.place,rid:r.id})});out.sort(function(a,b){return(a.time||"99").localeCompare(b.time||"99")});return out}
/* ================= NIEUWE INTERFACE: een voorblad met widgets ================= */
function L(a,b){return S.lang==="nl"?a:b}
function loc(){return S.lang==="nl"?"nl-BE":"en-GB"}
var SV='<svg class="i" viewBox="0 0 24 24" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">';
var IC={
 book:SV+'<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 21V5M8 7h7"/></svg>',
 coin:SV+'<circle cx="12" cy="12" r="9"/><path d="M15 9.5a3 3 0 0 0-2.5-1.5h-1a2 2 0 0 0 0 4h1a2 2 0 0 1 0 4h-1A3 3 0 0 1 9 14.5M12 6.5v1.5M12 16v1.5"/></svg>',
 cal:SV+'<rect x="3" y="4.5" width="18" height="17" rx="3"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/></svg>',
 mail:SV+'<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3.5 6.5l8.5 6.5 8.5-6.5"/></svg>',
 game:SV+'<rect x="2.5" y="7" width="19" height="11" rx="5"/><path d="M7 10.5v4M5 12.5h4M15.5 11.5h.01M18 13.5h.01"/></svg>',
 task:SV+'<path d="M9 11l3 3 8-8"/><path d="M20 12v6a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3h9"/></svg>',
 x:SV+'<path d="M6 6l12 12M18 6L6 18"/></svg>',
 plus:SV+'<path d="M12 5v14M5 12h14"/></svg>',
 back:SV+'<path d="M15 5l-7 7 7 7"/></svg>',
 grow:SV+'<path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/></svg>',
 search:SV+'<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>',
 hist:SV+'<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/></svg>',
 gear:SV+'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
 news:SV+'<path d="M4 5h13v14H6a2 2 0 0 1-2-2z"/><path d="M17 9h3v8a2 2 0 0 1-2 2"/><path d="M7 9h7M7 13h7M7 17h4"/></svg>',
 bell:SV+'<path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10 20a2 2 0 0 0 4 0"/></svg>',
 bulb:SV+'<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-4 10.5c.8.8 1 1.5 1 2.5h6c0-1 .2-1.7 1-2.5A6 6 0 0 0 12 3z"/></svg>',
 clock:SV+'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
 sun:SV+'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
 brief:SV+'<path d="M12 3v2M5.6 6.6L7 8M3 13h2M19 13h2M17 8l1.4-1.4"/><path d="M7 17a5 5 0 0 1 10 0"/><path d="M3 21h18"/></svg>',
 clip:SV+'<path d="M21 11l-8.5 8.5a5 5 0 0 1-7-7L14 4a3.5 3.5 0 0 1 5 5l-8.5 8.5a2 2 0 0 1-3-3L15 7"/></svg>',
 up:SV+'<path d="M12 19V5M5 12l7-7 7 7"/></svg>',
 refresh:SV+'<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/></svg>',
 palm:SV+'<path d="M12 22V11"/><path d="M12 11C9 6 4 7 3 9c3-1 6 0 9 2zM12 11c3-5 8-4 9-2-3-1-6 0-9 2zM12 11c-1-4-4-7-7-7 2 1 5 3 7 7zM12 11c1-4 4-7 7-7-2 1-5 3-7 7z"/></svg>',
 box:SV+'<path d="M21 8l-9-5-9 5 9 5 9-5z"/><path d="M3 8v8l9 5 9-5V8"/><path d="M12 13v8"/></svg>'
};
function ic(n){var s=document.createElement("span");s.innerHTML=IC[n]||"";return s.firstChild}
function cap(s){s=String(s||"");return s.charAt(0).toUpperCase()+s.slice(1)}
function pd(k){return new Date(k+"T12:00:00")}
function addD(d,n){return new Date(d.getFullYear(),d.getMonth(),d.getDate()+n,12)}
function df(k,o){return cap(pd(k).toLocaleDateString(loc(),o))}
function mins(x){if(!x||!/^\d{1,2}:\d\d/.test(x))return null;var a=x.split(":");return +a[0]*60+ +a[1]}
function mName(d){return cap(d.toLocaleDateString(loc(),{month:"long"}))}
function WDN(){return S.lang==="nl"?["ma","di","wo","do","vr","za","zo"]:["Mon","Tue","Wed","Thu","Fri","Sat","Sun"]}
function nowMin(){var n=new Date();return n.getHours()*60+n.getMinutes()}
function todayK(){return iso(new Date())}
function allOn(k){var l=evOn(k).map(function(o){o.date=k;return o}),h=holOn(k);return h?[{hol:1,title:h.n,v:h.v,a:h.a,e:h.e,date:k}].concat(l):l}
function wkday(d){return new Date(2026,10,1+d).toLocaleDateString(loc(),{weekday:"long"})}

/* ---------- korte meldingen onderaan ---------- */
var TT=null;
function toast(msg,undo){var x=$("#toast");x.textContent="";x.appendChild(el("span",{text:msg}));if(undo)x.appendChild(el("button",{text:L("Ongedaan maken","Undo"),onclick:function(){undo();x.classList.remove("on")}}));x.classList.add("on");clearTimeout(TT);TT=setTimeout(function(){x.classList.remove("on")},undo?5500:2600)}

/* ---------- paneel dat onderaan omhoog schuift ---------- */
var SH=null;
function openSheet(kind,build){var s=$("#sheet");s.textContent="";SH=kind;s.appendChild(el("div",{cls:"grab",onclick:closeSheet}));build(s);$("#bd").classList.add("on");s.classList.add("on");s.scrollTop=0}
function closeSheet(){if(SH==="form"){vform=null;vNote=""}SH=null;$("#sheet").classList.remove("on");$("#bd").classList.remove("on")}
$("#bd").onclick=closeSheet;

