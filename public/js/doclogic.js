/* Dextra – Rekenwerk voor het uitlezen van lange documenten (PDF), zonder bijwerkingen.
   Het boek wordt in stukjes van een paar pagina's gelezen. Per stukje moet de AI voor ELKE pagina antwoorden,
   ook als er niets op staat. De functies hier controleren dat, voegen de resultaten samen zonder dubbels,
   verwerken de controleronde en maken de eindlijst. Geen netwerk, geen S: de tests in test/ roepen ze rechtstreeks aan. */
var DocLogic=(function(){
function L(lang,a,b){return(lang||"nl")==="nl"?a:b}

/* Pagina's van..tot (1 = eerste pagina van de PDF) in stukken van hoogstens max pagina's. */
function planChunks(from,to,max){max=Math.max(1,max||5);var out=[];for(var a=from;a<=to;a+=max)out.push({from:a,to:Math.min(to,a+max-1)});return out}
/* Een stuk dat te groot of te lastig is, in twee helften. */
function halve(ch){if(ch.to<=ch.from)return[ch];var mid=Math.floor((ch.from+ch.to)/2);return[{from:ch.from,to:mid},{from:mid+1,to:ch.to}]}

/* JSON uit een AI-antwoord halen (ook als er tekst of ```json rond staat). */
function pjson(t){var s=String(t||"").replace(/```json|```/g,""),a=s.indexOf("{"),b=s.lastIndexOf("}");if(a<0||b<=a)throw new Error("geen JSON");return JSON.parse(s.slice(a,b+1))}

/* Sleutel om dubbels te herkennen: zelfde formule met andere spaties of $-tekens telt als dezelfde. */
function normKey(t){return String(t||"").replace(/\$/g,"").replace(/\\(left|right|displaystyle|,|;|!|:|quad|qquad)(?![a-zA-Z])/g,"").replace(/\\ /g,"").replace(/\s/g,"")}
function cleanItem(o){if(!o)return null;var t=String(o.t==null?"":o.t).trim();if(!t)return null;return{t:t,note:String(o.note||"").trim()}}
function addItem(list,it){var k=normKey(it.t);for(var i=0;i<list.length;i++)if(normKey(list[i].t)===k){if(!list[i].note&&it.note)list[i].note=it.note;return false}list.push(it);return true}

/* Antwoord van de eerste leesronde controleren. Geeft {pages:{p:{printed,items}}, missing:[pagina's zonder antwoord]}.
   Pagina's buiten het stuk worden genegeerd (de AI mag niet over andere pagina's praten). */
function parseExtract(text,from,to){var j=pjson(text),pages={},arr=Array.isArray(j.pages)?j.pages:[];
 arr.forEach(function(pg){var p=parseInt(pg&&pg.p,10);if(!(p>=from&&p<=to))return;var cur=pages[p]||(pages[p]={printed:"",items:[]});if(!cur.printed&&pg.printed!=null)cur.printed=String(pg.printed).trim();(Array.isArray(pg.items)?pg.items:[]).forEach(function(o){var it=cleanItem(o);if(it)addItem(cur.items,it)})});
 var missing=[];for(var p=from;p<=to;p++)if(!pages[p])missing.push(p);return{pages:pages,missing:missing}}

/* Controleronde verwerken: ontbrekende items toevoegen, foute items vervangen, items die niet op de pagina staan schrappen.
   Geeft een telling terug zodat de app kan tonen wat de controle veranderde. */
function applyCheck(pages,text,from,to){var j=pjson(text),n={added:0,fixed:0,removed:0};
 function pg(p){p=parseInt(p,10);if(!(p>=from&&p<=to))return null;return pages[p]||(pages[p]={printed:"",items:[]})}
 function find(list,old){var k=normKey(old);for(var i=0;i<list.length;i++)if(normKey(list[i].t)===k)return i;return-1}
 (Array.isArray(j.wrong)?j.wrong:[]).forEach(function(w){var P=pg(w&&w.p),it=cleanItem(w);if(!P||!it)return;var i=find(P.items,w.old);if(i<0)return;if(normKey(P.items[i].t)===normKey(it.t))return;P.items[i]={t:it.t,note:it.note||P.items[i].note,fix:true};n.fixed++});
 (Array.isArray(j.extra)?j.extra:[]).forEach(function(w){var P=pg(w&&w.p);if(!P)return;var i=find(P.items,w&&w.old);if(i>=0){P.items.splice(i,1);n.removed++}});
 (Array.isArray(j.missing)?j.missing:[]).forEach(function(w){var P=pg(w&&w.p),it=cleanItem(w);if(!P||!it)return;it.add=true;if(addItem(P.items,it))n.added++});
 return n}

/* Alles samen in één genummerde lijst, gesorteerd op pagina en in de volgorde van de pagina. */
function flatten(pages){var out=[];Object.keys(pages).map(Number).sort(function(a,b){return a-b}).forEach(function(p){pages[p].items.forEach(function(it){out.push({n:out.length+1,p:p,printed:pages[p].printed||"",t:it.t,note:it.note||"",fix:!!it.fix,add:!!it.add})})});return out}

/* [3,4,5,9] -> "3-5, 9" */
function ranges(ps){ps=ps.slice().sort(function(a,b){return a-b});var out=[],i=0;while(i<ps.length){var a=ps[i],b=a;while(i+1<ps.length&&ps[i+1]===b+1){b=ps[++i]}out.push(a===b?String(a):a+"-"+b);i++}return out.join(", ")}

/* Vergelijking met Carlo's eigen lijst: elk boek-item moet een oordeel krijgen. Geeft {res:{i:{s,his}}, missing:[i zonder oordeel]}. */
function parseCompare(text,ids){var j=pjson(text),res={};(Array.isArray(j.res)?j.res:[]).forEach(function(r){var i=parseInt(r&&r.i,10);if(ids.indexOf(i)<0)return;var s=String(r.s||"").toLowerCase();if(s!=="ok"&&s!=="missing"&&s!=="different")return;res[i]={s:s,his:String(r.his||"").trim()}});return{res:res,missing:ids.filter(function(i){return!res[i]})}}

/* Eindtekst. list = flatten(), failed = [{p,why}], cmp = {res, extra:[{his,why}], unsure:[n]} of null. */
function report(o){var lang=o.lang,list=o.list,failed=o.failed||[],cmp=o.cmp,out=[];
 var pl=function(n,a,b){return n+" "+(n===1?a:b)};
 var fixed=list.filter(function(x){return x.fix}).length,added=list.filter(function(x){return x.add}).length;
 var tot=o.to-o.from+1,rd=tot-failed.length;
 out.push(L(lang,"PDF-pagina "+o.from+" tot "+o.to+": "+rd+" van de "+tot+" pagina's gelezen"+(o.chunks?" ("+pl(o.chunks,"stuk","stukken")+", elk stuk twee keer nagekeken)":"")+".","PDF pages "+o.from+" to "+o.to+": "+rd+" of "+tot+" pages read"+(o.chunks?" ("+o.chunks+" parts, each checked twice)":"")+".")+" "+L(lang,"Gevonden: "+pl(list.length,"item","items")+".","Found: "+list.length+" items.")+(added||fixed?" "+L(lang,"De controleronde vond er "+added+" bij en verbeterde er "+fixed+".","The check round added "+added+" and corrected "+fixed+"."):""));
 if(failed.length)out.push(L(lang,"LET OP, niet gelezen: pagina "+ranges(failed.map(function(f){return f.p}))+". Die pagina's ontbreken in de lijst. Stuur de PDF opnieuw met alleen die pagina's.","WARNING, not read: pages "+ranges(failed.map(function(f){return f.p}))+". They are missing from the list. Send the PDF again with only those pages."));
 if(o.answer)out.push(o.answer);
 if(cmp){var ok=[],mis=[],dif=[],uns=[];list.forEach(function(x){var r=cmp.res[x.n];if(!r)uns.push(x);else if(r.s==="ok")ok.push(x);else if(r.s==="missing")mis.push(x);else dif.push({x:x,his:r.his})});
  out.push(L(lang,"Vergelijking met uw lijst: "+ok.length+" juist, "+mis.length+" ontbreken, "+dif.length+" met een verschil"+(cmp.extra.length?", "+cmp.extra.length+" niet in het boek":"")+".","Compared with your list: "+ok.length+" correct, "+mis.length+" missing, "+dif.length+" different"+(cmp.extra.length?", "+cmp.extra.length+" not in the book":"")+"."));
  if(mis.length)out.push(L(lang,"Ontbreekt in uw lijst:","Missing from your list:")+"\n"+mis.map(function(x){return"• "+x.t+(x.note?" ("+x.note+")":"")+", p. "+pageLabel(x,lang)}).join("\n"));
  if(dif.length)out.push(L(lang,"Anders dan in het boek:","Different from the book:")+"\n"+dif.map(function(d){return"• "+L(lang,"Boek: ","Book: ")+d.x.t+", p. "+pageLabel(d.x,lang)+"\n   "+L(lang,"Uw versie: ","Yours: ")+(d.his||"?")}).join("\n"));
  if(cmp.extra.length)out.push(L(lang,"In uw lijst maar niet gevonden in deze pagina's:","In your list but not found on these pages:")+"\n"+cmp.extra.map(function(e){return"• "+e.his+(e.why?" ("+e.why+")":"")}).join("\n"));
  if(uns.length)out.push(L(lang,"Niet zeker kunnen vergelijken: nr. ","Could not compare reliably: no. ")+uns.map(function(x){return x.n}).join(", ")+L(lang,". Kijk die zelf na."," Check them yourself."))}
 if(list.length){var by=[],last=null;list.forEach(function(x){if(x.p!==last){by.push("\n"+L(lang,"Pagina ","Page ")+pageLabel(x,lang));last=x.p}by.push(x.n+". "+x.t+(x.note?"  ("+x.note+")":""))});out.push(L(lang,"Volledige lijst:","Full list:")+by.join("\n"))}
 return out.join("\n\n")}
function pageLabel(x,lang){return x.printed&&String(x.printed)!==String(x.p)?x.p+L(lang," (boek p. "," (book p. ")+x.printed+")":String(x.p)}

return{planChunks:planChunks,halve:halve,pjson:pjson,normKey:normKey,addItem:addItem,parseExtract:parseExtract,applyCheck:applyCheck,flatten:flatten,ranges:ranges,parseCompare:parseCompare,report:report};
})();
if(typeof module==="object"&&module.exports)module.exports=DocLogic;
