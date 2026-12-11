/* Dextra – Documenten lezen: PDF (ook lange boeken), Word (.docx) en wiskunde tonen met KaTeX.
   Gewoon script (geen module): alles deelt één gemeenschappelijke ruimte, zie index.html.
   Werkwijze voor een lange PDF:
   1. pdf-lib knipt de gekozen pagina's in stukjes van hoogstens 5 pagina's (kleiner als een stuk te zwaar is).
   2. Per stuk leest Gemini alles wat bij de vraag hoort en antwoordt voor ELKE pagina apart, ook lege.
      Ontbreekt een pagina in het antwoord, dan wordt het stuk opnieuw gevraagd of in tweeën gedeeld.
   3. Per stuk volgt een controleronde: wat ontbreekt, wat is fout overgenomen, wat staat er niet.
   4. Pagina's die na alle pogingen niet lukken, staan met naam in het resultaat. Er wordt niets stil overgeslagen.
   5. Heeft Carlo een eigen lijst meegestuurd, dan krijgt elk item uit het boek een oordeel (juist, ontbreekt, verschil). */
var DOC={busy:false,label:"",stop:false},CDN="https://cdn.jsdelivr.net/npm/";
var DOC_CHUNK=5,DOC_MAXB64=4e6,DOC_SMALL=5;

function loadScript(src){return new Promise(function(res,rej){var s=document.createElement("script");s.src=src;s.onload=res;s.onerror=function(){rej(new Error("kon "+src.split("/").slice(-1)[0]+" niet laden"))};document.head.appendChild(s)})}
function loadCss(href){if(document.querySelector('link[href="'+href+'"]'))return;var l=document.createElement("link");l.rel="stylesheet";l.href=href;document.head.appendChild(l)}
var _pdflib=null;function pdfLib(){if(window.PDFLib)return Promise.resolve(window.PDFLib);if(!_pdflib)_pdflib=loadScript(CDN+"pdf-lib@1.17.1/dist/pdf-lib.min.js").then(function(){return window.PDFLib}).catch(function(e){_pdflib=null;throw e});return _pdflib}

function isPdf(f){return f&&(f.type==="application/pdf"||/\.pdf$/i.test(f.name||""))}
function isDocx(f){return f&&(/wordprocessingml/.test(f.type||"")||/\.docx$/i.test(f.name||""))}
function b64(u8){var s="",C=32768;for(var i=0;i<u8.length;i+=C)s+=String.fromCharCode.apply(null,u8.subarray(i,i+C));return btoa(s)}
function sleep(ms){return new Promise(function(r){setTimeout(r,ms)})}

/* ---------- Word: tekst uit word/document.xml halen (een .docx is een zip) ---------- */
async function docxText(f){var u8=new Uint8Array(await f.arrayBuffer()),dv=new DataView(u8.buffer);
 var e=-1;for(var i=u8.length-22;i>=Math.max(0,u8.length-66000);i--)if(dv.getUint32(i,true)===0x06054b50){e=i;break}if(e<0)throw new Error("geen geldig Word-bestand");
 var n=dv.getUint16(e+10,true),off=dv.getUint32(e+16,true),xml=null;
 for(var k=0;k<n;k++){var nl=dv.getUint16(off+28,true),xl=dv.getUint16(off+30,true),cl=dv.getUint16(off+32,true),lo=dv.getUint32(off+42,true),meth=dv.getUint16(off+10,true),csz=dv.getUint32(off+20,true),name=new TextDecoder().decode(u8.subarray(off+46,off+46+nl));
  if(name==="word/document.xml"){var start=lo+30+dv.getUint16(lo+26,true)+dv.getUint16(lo+28,true),raw=u8.subarray(start,start+csz);
   if(meth===0)xml=new TextDecoder().decode(raw);else{var ds=new Blob([raw]).stream().pipeThrough(new DecompressionStream("deflate-raw"));xml=await new Response(ds).text()}break}
  off+=46+nl+xl+cl}
 if(xml==null)throw new Error("geen tekst gevonden in het Word-bestand");
 return xml.replace(/<\/w:p>/g,"\n").replace(/<w:tab\/>/g,"\t").replace(/<(w|m):t[^>]*>([^<]*)<\/\1:t>/g,"\u0001$2\u0002").replace(/<[^>]+>/g,"").replace(/\u0002[^\u0001\n]*/g,"").replace(/\u0001/g,"").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&amp;/g,"&").replace(/\n{3,}/g,"\n\n").trim()}

/* ---------- Wiskunde tonen ---------- */
var _katex=null;
function katexReady(){if(window.renderMathInElement)return Promise.resolve();if(!_katex){loadCss(CDN+"katex@0.16.11/dist/katex.min.css");_katex=loadScript(CDN+"katex@0.16.11/dist/katex.min.js").then(function(){return loadScript(CDN+"katex@0.16.11/dist/contrib/auto-render.min.js")}).catch(function(e){_katex=null;throw e})}return _katex}
function hasMath(s){return/\$[^$\n]+\$|\\\(|\\\[/.test(s||"")}
function mathify(node){katexReady().then(function(){try{renderMathInElement(node,{delimiters:[{left:"$$",right:"$$",display:true},{left:"\\[",right:"\\]",display:true},{left:"$",right:"$",display:false},{left:"\\(",right:"\\)",display:false}],throwOnError:false,ignoredTags:["script","noscript","style","textarea","pre","code","button","small"]})}catch(e){}}).catch(function(){})}

/* ---------- Voortgang ---------- */
function docRefresh(){try{var a=document.activeElement;if(a&&a.id==="inp")keepRender();else render()}catch(e){}}
function docProg(t){DOC.label=t;var d=$("#dprog");if(d){var s=d.querySelector("span");if(s)s.textContent=t}}
var _wake=null;async function wakeOn(){try{if(navigator.wakeLock)_wake=await navigator.wakeLock.request("screen")}catch(e){}}
function wakeOff(){try{if(_wake)_wake.release()}catch(e){}_wake=null}

/* Eén vraag aan de worker, met geduld voor de limieten van het gratis niveau. PIN-fouten stoppen meteen. */
async function docCall(prompt,parts,max){var waits=[8000,25000,60000],last;
 for(var a=0;a<=waits.length;a++){if(DOC.stop)throw new Error("gestopt");
  try{return await api("/api/doc",{method:"POST",body:JSON.stringify({prompt:prompt,files:parts||[],max:max||16000})})}
  catch(e){last=e;if(e&&e.code==="pin")throw e;if(a<waits.length){docProg(DOC.label.replace(/ \(opnieuw.*$/,"")+L(" (opnieuw over "," (retrying in ")+Math.round(waits[a]/1000)+" s)");await sleep(waits[a])}}}
 throw last}

/* ---------- Prompts ---------- */
function exPrompt(task,from,to){var n=to-from+1;return "You are reading an excerpt of a PDF: PDF pages "+from+" to "+to+" ("+n+" page"+(n>1?"s":"")+"; the first page of this excerpt is PDF page "+from+", the next one "+(from+1)+", and so on). The pages may be scanned photos of a book.\nCarlo's task: «"+task+"»\n\nGo through the excerpt page by page, from top to bottom, and list EVERY item on that page that is relevant to the task. Be exhaustive: a missed item is much worse than one extra item. Look everywhere: running text, boxes, frames, margins, tables, figures, summaries, examples, exercises and footnotes.\nCopy each item exactly as printed. Never correct, simplify, merge, complete or invent anything. If something is unreadable, write [onleesbaar] in that spot instead of guessing.\nWrite mathematics in LaTeX between $...$, exactly as in the book (same symbols, same variable names, same form).\nIf the task is about formulas: every formula, identity, rule, property, theorem with a formula and definition with a formula counts, each as a separate item, also when it appears more than once on different pages. Do not list the numeric working of solved examples or exercise answers unless the task asks for them.\nnote = short Dutch label: the name the book gives it, or the topic or paragraph it belongs to; empty if there is none.\nprinted = the page number printed on that page itself, empty if none is visible.\n\nReturn ONLY JSON: {\"pages\":[{\"p\":number,\"printed\":string,\"items\":[{\"t\":string,\"note\":string}]}]}. There must be exactly one entry for EVERY PDF page from "+from+" to "+to+", also for pages with nothing relevant (then items is [])."}
function ckPrompt(task,from,to,pages){var found={};for(var p=from;p<=to;p++)found[p]=(pages[p]?pages[p].items:[]).map(function(x){return x.t});
 return "Second, independent check of PDF pages "+from+" to "+to+" (the first page of this excerpt is PDF page "+from+").\nCarlo's task: «"+task+"»\nA first pass found these items per page: "+JSON.stringify(found)+"\n\nCompare this list carefully with the pages, page by page, line by line. Report:\nmissing = relevant items that are on these pages but not in the list (exactly as printed, maths in LaTeX between $...$);\nwrong = items in the list that differ from what is printed (old = the item exactly as in the list, t = how it is really printed);\nextra = items in the list that are not on that page at all (old = the item exactly as in the list).\nDo not report correct items. Never invent anything. Return ONLY JSON: {\"missing\":[{\"p\":number,\"t\":string,\"note\":string}],\"wrong\":[{\"p\":number,\"old\":string,\"t\":string,\"note\":string}],\"extra\":[{\"p\":number,\"old\":string}]}. Use empty arrays when the list is complete and correct."}
function cmpPrompt(own,batch){return "Carlo made his own list. It is given below and/or in the attachments:\n«"+own+"»\n\nHere are numbered items from his book: "+JSON.stringify(batch.map(function(x){return{i:x.n,t:x.t,name:x.note}}))+"\n\nFor EACH numbered item, decide whether Carlo's list contains it. The same formula written in an equivalent way (terms swapped, rearranged, other notation for the same thing) counts as present. s = \"ok\" when it is present and correct, \"missing\" when it is not in his list, \"different\" when he has it but with a mistake or a real difference. his = his version exactly as he wrote it (LaTeX between $...$) when s is \"different\", else empty. Read his handwriting carefully; if a symbol is unclear, say so in his instead of guessing.\nReturn ONLY JSON: {\"res\":[{\"i\":number,\"s\":\"ok\"|\"missing\"|\"different\",\"his\":string}]} with exactly one entry for EVERY number."}
function extraPrompt(own,list){return "Carlo made his own list. It is given below and/or in the attachments:\n«"+own+"»\n\nThese are ALL items found in the book pages he studies: "+JSON.stringify(list.map(function(x){return x.t}))+"\n\nWhich items in Carlo's list do not occur in the book list at all (not even written differently)? Return ONLY JSON: {\"extra\":[{\"his\":string (as he wrote it, LaTeX between $...$),\"why\":string (short, Dutch)}]}. Empty array if every item of his is in the book list."}
function ansPrompt(task,list,from,to){return "Carlo asked: «"+task+"». The app read PDF pages "+from+" to "+to+" completely and found these items (n, PDF page, text): "+JSON.stringify(list.map(function(x){return[x.n,x.p,x.t,x.note]}))+"\n\nAnswer in "+(S.lang==="nl"?"Dutch (Flemish), formal: address Carlo with u":"English")+", using ONLY these items; mention page numbers. If he asked to extract or list things: do NOT repeat the list, the app shows the full list under your answer; give only a short overview in 1 to 3 sentences (for example per chapter or topic). Never invent anything. Maths in LaTeX between $...$. Return ONLY JSON: {\"reply\":string}"}

/* ---------- Hoofdstuk: lange PDF volledig uitlezen ---------- */
async function pdfPages(f){var PL=await pdfLib(),src=await PL.PDFDocument.load(await f.arrayBuffer(),{ignoreEncryption:true});return{PL:PL,src:src,n:src.getPageCount()}}
async function pdfPart(P,from,to){var d=await P.PL.PDFDocument.create(),ix=[];for(var p=from;p<=to;p++)ix.push(p-1);var pg=await d.copyPages(P.src,ix);pg.forEach(function(x){d.addPage(x)});return b64(await d.save())}
function docRange(f,n){var a=parseInt(f._from,10),b=parseInt(f._to,10);a=a>=1&&a<=n?a:1;b=b>=a&&b<=n?b:n;return{from:a,to:b}}

async function deepRead(task,f,P,own,ownParts,msg){var R=docRange(f,P.n),pages={},failed=[],q=DocLogic.planChunks(R.from,R.to,DOC_CHUNK),done=0,nChunks=0,apiFails=0,lastErr="";
 function up(){msg.t=DocLogic.report({lang:S.lang,list:DocLogic.flatten(pages),failed:failed,from:R.from,to:R.to,chunks:nChunks})+"\n\n"+L("(bezig, nog niet klaar: pagina "+(R.from+done)+" tot "+R.to+" volgen nog)","(working, not finished: pages "+(R.from+done)+" to "+R.to+" still to come)");save();docRefresh()}
 while(q.length){if(DOC.stop)break;var ch=q.shift(),lab=L("Pagina ","Pages ")+ch.from+(ch.to>ch.from?"-"+ch.to:"")+L(" van "," of ")+R.from+"-"+R.to;
  var data;try{docProg(lab+L(": voorbereiden",": preparing"));data=await pdfPart(P,ch.from,ch.to)}catch(e){for(var p0=ch.from;p0<=ch.to;p0++)failed.push({p:p0,why:"knippen mislukt"});done+=ch.to-ch.from+1;continue}
  if(data.length>DOC_MAXB64&&ch.to>ch.from){q=DocLogic.halve(ch).concat(q);continue}
  if(data.length>18e6){failed.push({p:ch.from,why:"pagina te groot"});done++;continue}
  var part=[{mime:"application/pdf",data:data}],got=null,apiErr=false;
  for(var tr=0;tr<2&&!got;tr++){docProg(lab+L(": lezen",": reading")+(tr?L(" (tweede poging)"," (second try)"):""));
   var r;try{r=await docCall(exPrompt(task,ch.from,ch.to),part);apiFails=0}catch(e){if(e&&e.code==="pin")throw e;apiErr=true;lastErr=(e&&e.message)||String(e);break}
   try{var x=DocLogic.parseExtract(r.text,ch.from,ch.to);if(!x.missing.length)got=x}catch(e){}}
  if(DOC.stop)break;
  if(!got&&apiErr){apiFails++;if(apiFails>=2){q.unshift(ch);break}q.unshift(ch);continue}
  if(!got){if(ch.to>ch.from){q=DocLogic.halve(ch).concat(q);continue}failed.push({p:ch.from,why:"lezen mislukt"});done++;up();continue}
  for(var p in got.pages){pages[p]=got.pages[p]}
  try{docProg(lab+L(": controleren",": checking"));var c=await docCall(ckPrompt(task,ch.from,ch.to,pages),part);DocLogic.applyCheck(pages,c.text,ch.from,ch.to)}
  catch(e){if(e&&e.code==="pin")throw e;if(DOC.stop)break;for(var p2=ch.from;p2<=ch.to;p2++)if(pages[p2])pages[p2].nocheck=true}
  for(var p5=ch.from;p5<=ch.to;p5++)if(!pages[p5])pages[p5]={printed:"",items:[]};
  done+=ch.to-ch.from+1;nChunks++;up()}
 var list=DocLogic.flatten(pages),nock=[];for(var p3 in pages)if(pages[p3].nocheck)nock.push(+p3);
 var halted=q.length>0;
 if(halted){q.forEach(function(c2){for(var p4=c2.from;p4<=c2.to;p4++)if(!pages[p4]&&!failed.some(function(z){return z.p===p4}))failed.push({p:p4,why:DOC.stop?"gestopt":"Gemini niet bereikbaar"})})}
 var cmp=null,answer="";
 if(own.has&&list.length&&!DOC.stop&&!halted){cmp={res:{},extra:[]};var B=40;
  for(var i=0;i<list.length;i+=B){var batch=list.slice(i,i+B),ids=batch.map(function(z){return z.n});docProg(L("Vergelijken met uw lijst: ","Comparing with your list: ")+Math.min(i+B,list.length)+"/"+list.length);
   for(var t2=0;t2<2&&ids.length;t2++){try{var rc=await docCall(cmpPrompt(own.text,batch.filter(function(z){return ids.indexOf(z.n)>=0})),ownParts);var pc=DocLogic.parseCompare(rc.text,ids);for(var k in pc.res)cmp.res[k]=pc.res[k];ids=pc.missing}catch(e){if(e&&e.code==="pin")throw e;if(DOC.stop)break}}}
  try{docProg(L("Uw lijst nakijken op extra's","Checking your list for extras"));var re=await docCall(extraPrompt(own.text,list),ownParts);var je=DocLogic.pjson(re.text);cmp.extra=(Array.isArray(je.extra)?je.extra:[]).filter(function(e){return e&&e.his}).map(function(e){return{his:String(e.his),why:String(e.why||"")}})}catch(e){if(e&&e.code==="pin")throw e}}
 else if(list.length&&!DOC.stop&&!halted){try{docProg(L("Antwoord schrijven","Writing the answer"));var ra=await docCall(ansPrompt(task,list,R.from,R.to),[],4000);answer=String(DocLogic.pjson(ra.text).reply||"")}catch(e){if(e&&e.code==="pin")throw e}}
 var txt=DocLogic.report({lang:S.lang,list:list,failed:failed,from:R.from,to:R.to,chunks:nChunks,cmp:cmp,answer:answer});
 if(nock.length)txt=L("Let op: bij pagina "+DocLogic.ranges(nock)+" lukte de controleronde niet. Die items zijn maar één keer gelezen.","Note: the check round failed for pages "+DocLogic.ranges(nock)+". Those items were read only once.")+"\n\n"+txt;
 if(DOC.stop)txt=L("Gestopt op uw vraag.","Stopped at your request.")+"\n\n"+txt;
 else if(halted)txt=L("Gemini reageert nu niet (waarschijnlijk de daglimiet van het gratis niveau: ","Gemini is not responding now (probably the free daily limit: ")+lastErr.slice(0,140)+L("). Ik ben gestopt in plaats van te raden. Probeer de ontbrekende pagina's later opnieuw.","). I stopped instead of guessing. Try the missing pages again later.")+"\n\n"+txt;
 if(!list.length&&!failed.length)txt=L("Ik vond op pagina "+R.from+" tot "+R.to+" niets dat bij uw vraag hoort.","I found nothing on pages "+R.from+" to "+R.to+" that matches your question.");
 msg.t=txt;save()}

/* Wordt opgeroepen door send() in chat.js. Geeft true terug als de PDF hier volledig verwerkt is. */
async function sendDoc(txt,pdfs,others){var big=null,bigP=null,small=[];
 for(var i=0;i<pdfs.length;i++){var f=pdfs[i],P;try{P=await pdfPages(f)}catch(e){return{err:L("Ik kon "+f.name+" niet openen: ","Could not open "+f.name+": ")+((e&&e.message)||e)}}
  var R=docRange(f,P.n),pc=R.to-R.from+1;if((pc>DOC_SMALL||f.size>8e6)&&(!bigP||pc>bigP.n))big=f,bigP=P;else small.push({f:f,P:P,R:R})}
 if(!big){var parts=[];for(var j=0;j<small.length;j++){var s=small[j];parts.push({mime:"application/pdf",data:s.R.from===1&&s.R.to===s.P.n?b64(new Uint8Array(await s.f.arrayBuffer())):await pdfPart(s.P,s.R.from,s.R.to),name:s.f.name})}return{inline:parts}}
 return{deep:{f:big,P:bigP,small:small}}}
async function runDeep(txt,d,ownText,ownImgs){var nl=S.lang==="nl",task=txt||L("Haal de belangrijkste inhoud eruit: definities, formules, regels en kernbegrippen.","Extract the key content: definitions, formulas, rules and key terms.");
 var ownParts=ownImgs.map(function(x){return{mime:x.mime,data:x.data}});
 for(var i=0;i<d.small.length;i++){var s=d.small[i];try{ownParts.push({mime:"application/pdf",data:await pdfPart(s.P,s.R.from,s.R.to)})}catch(e){}}
 var typed=(txt.match(/=/g)||[]).length>=3,own={has:!!(ownParts.length||ownText||typed),text:(ownText?ownText+"\n":"")+(typed?txt:"")+(ownParts.length?"\n[plus "+ownParts.length+" attachment(s): Carlo's own list]":"")};
 var R=docRange(d.f,d.P.n);add("a",L("Ik lees "+d.f.name+", pagina "+R.from+" tot "+R.to+". Dat duurt even: elk stuk wordt twee keer nagekeken. Laat de app open staan.","Reading "+d.f.name+", pages "+R.from+" to "+R.to+". This takes a while: every part is checked twice. Keep the app open."));
 var c=curChat(),msg=c.m[c.m.length-1];DOC.busy=true;DOC.stop=false;DOC.label=L("Voorbereiden","Preparing");docRefresh();await wakeOn();
 try{await deepRead(task,d.f,d.P,own,ownParts,msg)}catch(e){msg.t=(msg.t?msg.t+"\n\n":"")+errMsg(e);save()}
 finally{DOC.busy=false;DOC.label="";wakeOff()}}
