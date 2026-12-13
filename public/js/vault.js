/* Dextra – Spelideeënkluis.
   Gewoon script (geen module): alles deelt één gemeenschappelijke ruimte, zie index.html. */
function keepRender(){var i=$("#inp"),v=i?i.value:"";render();var j=$("#inp");if(j){if(v){j.value=v;j.style.height="auto";j.style.height=Math.min(j.scrollHeight,180)+"px"}j.focus()}}
function toImg(f){return new Promise(function(res,rej){var u=URL.createObjectURL(f),im=new Image();im.onload=function(){var M=1280,s=Math.min(1,M/Math.max(im.width,im.height)),w=Math.max(1,Math.round(im.width*s)),h=Math.max(1,Math.round(im.height*s)),c=document.createElement("canvas");c.width=w;c.height=h;var g=c.getContext("2d");g.fillStyle="#fff";g.fillRect(0,0,w,h);g.drawImage(im,0,0,w,h);var d=c.toDataURL("image/jpeg",.85),s2=Math.min(1,160/Math.max(w,h)),c2=document.createElement("canvas");c2.width=Math.max(1,Math.round(w*s2));c2.height=Math.max(1,Math.round(h*s2));c2.getContext("2d").drawImage(im,0,0,c2.width,c2.height);URL.revokeObjectURL(u);res({mime:"image/jpeg",data:d.split(",")[1],thumb:c2.toDataURL("image/jpeg",.6)})};im.onerror=function(){URL.revokeObjectURL(u);rej(new Error("afbeelding niet leesbaar"))};im.src=u})}
function projects(){var L=[];S.ideas.forEach(function(i){if(i.c&&!i.d)L.push(i.t)});S.vault.forEach(function(g){if(g.wip)L.push(g.title)});S.tasks.forEach(function(x){if(!x.done&&x.kind==="private")L.push(x.title)});return L}
function gameFields(g){return[g.title,g.theme,(g.tags||[]).join(" "),g.rules,g.mat,g.note,g.dur,ficheText(ficheFor(g))].join(" ").toLowerCase()}
async function combine(wish){var sel=S.vault.filter(function(g){return cmb.indexOf(g.id)>=0});cres={busy:true};render();
 var p="You help Carlo design games for children's holiday camps (Kazou, Flanders, ages 11-12, groups of about 20). Combine the following existing games into ONE new, cohesive game, not a list of both. Use only what is given about the source games and do not invent facts about them. Wish: "+(wish||"none")+". Source games: "+JSON.stringify(sel.map(function(g){return{title:g.title,dur:g.dur,rules:g.rules,mat:g.mat,theme:g.theme,note:g.note,tags:g.tags}}))+". Answer ONLY with JSON: {\"title\":string,\"dur\":string,\"size\":string,\"age\":string,\"theme\":string,\"tags\":[string],\"mat\":string,\"rules\":string (clear numbered steps),\"note\":string (one optional twist or variant)}. Write all values in Dutch.";
 try{var r=await ask(p,[]);cres={game:pj(r.text)}}catch(e){cres={err:errMsg(e)}}render()}
async function importFiche(f){if(!f)return;var imgs=[],txt="";
 try{if(f.type.indexOf("image/")===0)imgs.push(await toImg(f));else txt=(await f.text()).slice(0,8000)}catch(e){vNote=errMsg(e);render();return}
 vNote=S.lang==="nl"?"Dextra leest de spelfiche…":"Dextra is reading the game sheet…";render();
 var p="Read this game sheet (spelfiche) for a Flemish youth-camp game and extract it. Use ONLY what is on the sheet, leave a field empty if it is not stated, never invent. Answer ONLY with JSON: {\"title\":string,\"dur\":string,\"size\":string,\"age\":string,\"theme\":string,\"tags\":[string],\"mat\":string,\"rules\":string,\"note\":string}. Write in Dutch."+(txt?" Sheet text: "+txt:"");
 try{var r=await ask(p,imgs),g=pj(r.text);g.rules=rtxt(g.rules);g.mat=rtxt(g.mat);g.note=rtxt(g.note);vform=g;vNote=S.lang==="nl"?"Controleer de velden en bewaar.":"Check the fields and save."}catch(e){vNote=errMsg(e)}render()}
/* ---------- spellenkluis ---------- */
function gameCard(g,selMode){var c=el("div",{cls:"gc"+(selMode&&cmb.indexOf(g.id)>=0?" sel":"")},[el("h3",{text:g.title}),el("div",{cls:"meta"},[g.dur?el("span",{cls:"tag p",text:"⏱ "+g.dur}):null,g.size?el("span",{cls:"tag",text:"👥 "+g.size}):null,g.age?el("span",{cls:"tag",text:g.age+L(" jaar"," yrs")}):null,ficheFor(g)?el("span",{cls:"tag",text:"📄 "+L("fiche","sheet")}):null]),el("div",{cls:"sub clamp",style:"font-size:13px",text:g.rules||g.note||""}),el("div",{cls:"meta",style:"margin-top:auto"},(g.tags||[]).slice(0,3).map(function(x){return el("span",{cls:"tag",text:x})}))]);
 if(selMode)c.appendChild(el("span",{cls:"chk"}));else if(g.wip)c.appendChild(el("span",{cls:"wip",title:L("Af te werken","Unfinished")}));return c}
function wVault(){var w=$("#wVault");w.textContent="";
 w.appendChild(el("div",{cls:"wlab"},[ic("game"),el("span",{text:L("Kazou-spellen","Kazou games")}),el("span",{cls:"n",text:String(S.vault.length)})]));
 w.appendChild(el("div",{cls:"expand"},[ic("grow")]));
 var s=el("div",{cls:"gs"});S.vault.forEach(function(g){var c=gameCard(g,false);c.addEventListener("click",function(e){e.stopPropagation();openFull("vault",w,{after:function(){gameSheet(g)}})});s.appendChild(c)});
 if(!S.vault.length)s.appendChild(el("p",{cls:"sub",text:L("Nog geen spellen. Tik om er een toe te voegen.","No games yet. Tap to add one.")}));
 w.appendChild(s);w.onclick=function(){openFull("vault",w)};$("#vAll").onclick=function(){openFull("vault",w)}}
var VT="",VSEL=false;
FV.vault=function(fin){var fi=el("input",{type:"file",accept:"image/*,.txt",style:"display:none",onchange:function(){importFiche(this.files[0])}});
 fin.appendChild(fbar(L("Spellenkluis","Game vault"),[el("button",{cls:"pill"+(VSEL?" on":""),onclick:function(){VSEL=!VSEL;if(!VSEL)cmb=[];refreshFull(true)}},[el("span",{text:VSEL?L("Klaar","Done"):"✨ "+L("Combineer","Combine")})]),el("button",{cls:"circ",title:L("Spelfiche inlezen","Read game sheet"),onclick:function(){fi.click()}},[ic("clip")]),fi,el("button",{cls:"circ",title:L("Nieuw spel","New game"),onclick:function(){vform={title:"",tags:[]};formSheet()}},[ic("plus")])]));
 var w=fbody(fin,"wide"),q=el("input",{type:"text",placeholder:"🔍 "+L("Zoek in je spellen…","Search your games…"),style:"width:100%"});q.value=vq;w.appendChild(q);
 if(vNote&&SH!=="form")w.appendChild(el("p",{cls:"note",style:"margin-top:12px",text:vNote}));
 if(VSEL)w.appendChild(el("p",{cls:"note",style:"margin-top:12px",text:L("Kies twee of meer spellen. Dextra maakt er één nieuw spel van.","Pick two or more games. Dextra turns them into one new game.")}));
 if(cres)w.appendChild(resBox());
 var tags=[];S.vault.forEach(function(g){(g.tags||[]).forEach(function(x){if(tags.indexOf(x)<0)tags.push(x)})});if(VT&&tags.indexOf(VT)<0)VT="";
 var tb=el("div",{cls:"tagbar"}),grid=el("div",{cls:"ggrid"});w.appendChild(tb);w.appendChild(grid);
 function draw(){tb.textContent="";[""].concat(tags).forEach(function(x){tb.appendChild(el("button",{cls:VT===x?"on":"",text:x||L("Alles","All"),onclick:function(){VT=x;draw()}}))});
  grid.textContent="";var s=vq.trim().toLowerCase(),l=S.vault.filter(function(g){return(!VT||(g.tags||[]).indexOf(VT)>=0)&&(!s||gameFields(g).indexOf(s)>=0)});
  if(!l.length)grid.appendChild(el("p",{cls:"sub",text:L("Niets gevonden.","Nothing found.")}));
  l.forEach(function(g){var c=gameCard(g,VSEL);c.addEventListener("click",function(){if(VSEL){var i=cmb.indexOf(g.id);if(i<0)cmb.push(g.id);else cmb.splice(i,1);refreshFull(true)}else gameSheet(g)});grid.appendChild(c)})}
 q.addEventListener("input",function(){vq=q.value;draw()});draw();
 if(VSEL&&!(cres&&cres.busy)){var wi=el("input",{type:"text",placeholder:L("Thema, duur of wens (optioneel)","Theme, duration or wish (optional)")});
  w.appendChild(el("div",{cls:"cbar"},[el("b",{text:cmb.length+L(" gekozen"," chosen")}),wi,el("button",{cls:"btn",text:L("Combineer","Combine"),style:cmb.length<2?"opacity:.4;pointer-events:none":"",onclick:function(){combine(wi.value)}})]))}
 if(vform&&SH!=="form")setTimeout(formSheet,30)}
function resBox(){var b=el("div",{cls:"card",style:"margin-top:14px;border:2px solid var(--acc2)"});
 if(cres.busy){b.appendChild(el("p",{cls:"sub dots",text:L("Dextra combineert de spellen…","Dextra is combining the games…")}));return b}
 if(cres.err){b.appendChild(el("p",{text:cres.err}));b.appendChild(el("button",{cls:"ghost",text:"OK",onclick:function(){cres=null;refreshFull(true)}}));return b}
 var g=cres.game;b.appendChild(el("div",{cls:"wlab",text:"✨ "+L("Nieuw gecombineerd spel","New combined game")}));b.appendChild(el("h3",{text:g.title||L("Nieuw spel","New game"),style:"font-size:22px;margin-top:6px"}));
 b.appendChild(el("p",{cls:"sub",style:"margin:4px 0",text:[g.dur,g.size,g.age,g.theme].filter(Boolean).join(" · ")}));
 b.appendChild(el("p",{style:"white-space:pre-wrap;margin:6px 0",text:rtxt(g.rules)}));
 if(g.mat)b.appendChild(el("p",{cls:"sub",text:L("Materiaal: ","Materials: ")+rtxt(g.mat)}));
 if(g.note)b.appendChild(el("p",{cls:"sub",text:"Variant: "+rtxt(g.note)}));
 b.appendChild(el("div",{cls:"row",style:"margin-top:8px"},[el("button",{cls:"btn",text:L("Bewaar in kluis","Save to vault"),onclick:function(){S.vault.unshift({id:uid(),title:g.title||"Nieuw spel",dur:g.dur||"",size:g.size||"",age:g.age||"",theme:g.theme||"",tags:(Array.isArray(g.tags)?g.tags:[]).concat(["gecombineerd"]),mat:rtxt(g.mat),rules:rtxt(g.rules),note:rtxt(g.note),wip:true,ts:Date.now()});cres=null;cmb=[];VSEL=false;save();render();toast(L("Bewaard in de kluis","Saved to the vault"))}}),el("button",{cls:"ghost",text:L("Weg ermee","Discard"),onclick:function(){cres=null;refreshFull(true)}})]));return b}
function gameSheet(g){openSheet("game",function(s){s.appendChild(el("h2",{text:g.title}));s.appendChild(el("div",{cls:"meta",style:"margin:6px 0 10px"},(g.tags||[]).map(function(x){return el("span",{cls:"tag",text:x})}).concat(g.wip?[el("span",{cls:"tag",style:"background:var(--red);color:#fff",text:L("af te werken","unfinished")})]:[])));
 [[L("Duur","Duration"),g.dur],[L("Groep","Group"),g.size],[L("Leeftijd","Age"),g.age],[L("Thema","Theme"),g.theme],[L("Materiaal","Materials"),g.mat],[L("Spelregels","Rules"),g.rules],[L("Notitie","Note"),g.note]].forEach(function(r){if(r[1])s.appendChild(el("div",{cls:"kv"},[el("span",{cls:"k",text:r[0]}),el("span",{cls:"v",text:r[1]})]))});
 var act=el("div",{cls:"act"});s.appendChild(act);var F=ficheFor(g);
 if(F)act.appendChild(el("button",{cls:"pri",text:"📄 "+L("Lees de spelfiche","Read the game sheet"),onclick:function(){ficheSheet(g,F)}}));
 act.appendChild(el("button",{cls:F?"":"pri",text:"✨ "+L("Werk uit met Dextra","Develop with Dextra"),onclick:function(){closeFull();setTimeout(function(){send(L("Help mij het spel '"+g.title+"' verder uit te werken. Wat ik al heb: ","Help me develop the game '"+g.title+"'. What I have: ")+[g.rules,g.note].filter(Boolean).join(" "))},700)}}));
 act.appendChild(el("button",{text:"✎ "+L("Bewerken","Edit"),onclick:function(){vform=JSON.parse(JSON.stringify(g));formSheet()}}));
 act.appendChild(el("button",{text:g.wip?L("◉ Markeer als afgewerkt","◉ Mark as finished"):L("○ Markeer als af te werken","○ Mark as unfinished"),onclick:function(){g.wip=!g.wip;save();render();gameSheet(g)}}));
 act.appendChild(el("button",{cls:"del",text:L("Verwijder spel","Delete game"),onclick:function(){act.textContent="";var bx=el("div",{cls:"act confirm",style:"margin-top:0"},[el("div",{style:"text-align:center;font-weight:500",text:"‘"+g.title+"’ "+L("verwijderen?","delete?")}),el("button",{cls:"delF",text:L("Verwijder","Delete"),onclick:function(){var ix=S.vault.indexOf(g);S.vault.splice(ix,1);cmb=cmb.filter(function(i){return i!==g.id});save();closeSheet();render();toast(L("Spel verwijderd","Game deleted"),function(){S.vault.splice(ix,0,g);save();render()})}}),el("button",{text:L("Annuleer","Cancel"),onclick:closeSheet})]);act.appendChild(bx)}}))})}
function formSheet(){var f=vform;if(!f)return;openSheet("form",function(s){s.appendChild(el("h2",{text:f.id?L("Spel bewerken","Edit game"):L("Nieuw spel","New game")}));if(vNote)s.appendChild(el("p",{cls:"note",text:vNote}));
 var Fm={},box=el("div",{cls:"form"});
 [["title",L("Titel","Title")],["dur",L("Duur","Duration")],["size",L("Groepsgrootte","Group size")],["age",L("Leeftijd","Age")],["theme",L("Thema","Theme")],["tags",L("Tags (met komma's)","Tags (comma separated)")],["mat",L("Materiaal","Materials")]].forEach(function(r){var i=el("input",{type:"text",placeholder:r[1]});i.value=r[0]==="tags"?(f.tags||[]).join(", "):(f[r[0]]||"");Fm[r[0]]=i;box.appendChild(i)});
 var ru=el("textarea",{placeholder:L("Regels","Rules"),rows:"6"}),no=el("input",{type:"text",placeholder:L("Notitie","Note")});ru.value=f.rules||"";no.value=f.note||"";box.appendChild(ru);box.appendChild(no);
 box.appendChild(el("button",{cls:"btn",text:t("save"),onclick:function(){var g={id:f.id||uid(),title:Fm.title.value.trim(),dur:Fm.dur.value.trim(),size:Fm.size.value.trim(),age:Fm.age.value.trim(),theme:Fm.theme.value.trim(),tags:Fm.tags.value.split(",").map(function(x){return x.trim()}).filter(Boolean),mat:Fm.mat.value.trim(),rules:ru.value.trim(),note:no.value.trim(),wip:!!f.wip,ts:f.ts||Date.now()};if(f.fiche)g.fiche=f.fiche;if(!g.title){Fm.title.focus();return}
  var ix=-1;S.vault.forEach(function(x,i){if(x.id===g.id)ix=i});if(ix>=0)S.vault[ix]=g;else S.vault.unshift(g);closeSheet();save();render();toast(L("Bewaard in de kluis","Saved to the vault"))}}));
 s.appendChild(box);if(!f.title)setTimeout(function(){Fm.title.focus()},350)})}

/* ---------- spelfiches (uit Drive, zie fiches.js) ---------- */
function fNorm(x){return String(x||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]/g,"")}
function ficheFor(g){if(typeof FICHES==="undefined"||!g)return null;var i;for(i=0;i<FICHES.length;i++)if(g.fiche&&g.fiche===FICHES[i].key)return FICHES[i];var n=fNorm(g.title);for(i=0;i<FICHES.length;i++)if(FICHES[i].match.some(function(m){return fNorm(m)===n}))return FICHES[i];return null}
function ficheText(f){return f?[f.title].concat(f.secs.map(function(x){return x[0]+" "+x[1]})).join(" ").replace(/\*\*/g,""):""}
function ficheLine(l){if(/^### /.test(l))return el("h4",{cls:"fh4",text:l.slice(4)});var m=/^\*\*(.+?)\*\*(.*)$/.exec(l.trim());if(m)return el("p",{cls:"fl"},[el("strong",{text:m[1]}),document.createTextNode(m[2])]);return el("p",{cls:"fl"+(/^\s+/.test(l)?" in":""),text:l.trim()})}
function ficheSheet(g,f){openSheet("fiche",function(s){s.appendChild(el("button",{cls:"ghost",style:"margin-bottom:8px",text:"← "+g.title,onclick:function(){gameSheet(g)}}));
 s.appendChild(el("h2",{text:f.title}));s.appendChild(el("p",{cls:"sub",style:"margin:0 0 10px",text:L("Spelfiche, overgenomen uit Google Drive","Game sheet, copied from Google Drive")}));
 f.rows.forEach(function(r){s.appendChild(el("div",{cls:"kv"},[el("span",{cls:"k",text:r[0]}),el("span",{cls:"v",text:r[1]})]))});
 f.secs.forEach(function(x){var b=el("div",{cls:"fsec"},[el("h3",{cls:"fh3",text:x[0]})]);x[1].split("\n").forEach(function(l){if(l.trim())b.appendChild(ficheLine(l));else b.appendChild(el("div",{cls:"fgap"}))});s.appendChild(b)});
 var act=el("div",{cls:"act"});s.appendChild(act);
 act.appendChild(el("button",{text:"↗ "+L("Open het origineel in Drive","Open the original in Drive"),onclick:function(){window.open(f.src,"_blank","noopener")}}));
 if(f.src2)act.appendChild(el("button",{text:"↗ "+L("Open de opdrachtenlijst in Drive","Open the task list in Drive"),onclick:function(){window.open(f.src2,"_blank","noopener")}}));
 act.appendChild(el("button",{text:"← "+L("Terug naar het spel","Back to the game"),onclick:function(){gameSheet(g)}}))})}
function seedFiches(){if(typeof FICHES==="undefined")return false;var ch=false;FICHES.forEach(function(f){if(!f.add||S.seeded["f_"+f.key])return;S.seeded["f_"+f.key]=1;ch=true;if(S.vault.some(function(v){return fNorm(v.title)===fNorm(f.title)}))return;
  var row=function(k){var r=f.rows.filter(function(x){return x[0]===k})[0];return r?r[1]:""},sec=function(k){var r=f.secs.filter(function(x){return x[0]===k})[0];return r?r[1].replace(/\*\*/g,""):""};
  S.vault.push({id:uid(),title:f.title,dur:row("Spelduur"),size:row("Deelnemers"),age:row("Leeftijd"),theme:"",tags:f.add.concat(["spelfiche"]),mat:sec("Materiaal"),rules:sec("Uitleg")||sec("Spellen"),note:L("De volledige spelfiche staat onder 📄 Lees de spelfiche.","The full game sheet is under 📄 Read the game sheet."),fiche:f.key,wip:false,ts:Date.now()})});return ch}
