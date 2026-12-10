/* Dextra – Geld beveiligen: het geldoverzicht (S.money) gaat alleen versleuteld naar de server.
   Hoe het werkt:
   - In het geheugen en op dit toestel (localStorage) blijft S.money gewoon leesbaar, zodat de app werkt zoals vroeger.
   - Naar de server gaat in de plaats van S.money een versleutelde blob (zie crypt.js).
   - De sleutel (niet de wachtwoordzin) wordt op dit toestel bewaard in IndexedDB, zodat u de wachtwoordzin
     maar één keer per toestel ingeeft.
   - Toestanden: "uit" (nog geen wachtwoordzin gekozen: synchroniseert zoals vroeger), "aan" (ontgrendeld)
     en "vergrendeld" (de server heeft een blob, maar dit toestel kent de sleutel niet of niet meer).
     Vergrendeld: het geldvak is op slot en de blob van de server wordt ongewijzigd teruggestuurd. */
var MK={key:null,salt:"",it:0,blob:null,locked:false,busy:0,lastJson:"",lastBlob:null};
var mkKeyP=null,mkGot=null,mkReadyP=new Promise(function(r){mkGot=r});
/* ---------- sleutel op dit toestel bewaren ---------- */
function mkDb(){return new Promise(function(ok,no){try{var r=indexedDB.open("dextra",1);r.onupgradeneeded=function(){r.result.createObjectStore("keys")};r.onsuccess=function(){ok(r.result)};r.onerror=function(){no(r.error)}}catch(e){no(e)}})}
// Sluit de verbinding na elke stap. Antwoordt IndexedDB niet binnen 3 seconden, dan geeft dit een fout (en wordt de reserveweg gebruikt).
async function mkIdb(mode,val){var to,db;return Promise.race([new Promise(function(x,no){to=setTimeout(function(){no(new Error("IndexedDB antwoordt niet"))},3000)}),
 mkDb().then(function(d){db=d;if(!to){d.close();throw new Error("te laat")}return new Promise(function(ok,no){var tx=db.transaction("keys",mode?"readwrite":"readonly"),st=tx.objectStore("keys"),r=mode==="put"?st.put(val,"money"):mode==="del"?st.delete("money"):st.get("money");tx.oncomplete=function(){ok(r.result)};tx.onerror=tx.onabort=function(){no(tx.error)}})})])
 .finally(function(){clearTimeout(to);to=0;try{db&&db.close()}catch(e){}})}
// Probeert eerst een sleutel die nooit uitleesbaar is (IndexedDB). Lukt dat niet, dan de ruwe sleutel in localStorage.
async function mkStoreKey(pass,salt,it){var key=await Crypt.deriveKey(pass,salt,it,false);
 try{await mkIdb("put",{key:key,salt:salt,it:it});try{localStorage.removeItem("dmkey")}catch(e){}}
 catch(e){key=await Crypt.deriveKey(pass,salt,it,true);localStorage.setItem("dmkey",JSON.stringify({raw:await Crypt.exportKey(key),salt:salt,it:it}));key=await Crypt.importKey(JSON.parse(localStorage.getItem("dmkey")).raw)}
 MK.key=key;MK.salt=salt;MK.it=it;return key}
async function mkLoadKey(){try{var v=await mkIdb("");if(v&&v.key){MK.key=v.key;MK.salt=v.salt;MK.it=v.it;return}}catch(e){}
 try{var l=JSON.parse(localStorage.getItem("dmkey")||"null");if(l&&l.raw){MK.key=await Crypt.importKey(l.raw);MK.salt=l.salt;MK.it=l.it}}catch(e){}}
function mkInit(){try{var b=JSON.parse(localStorage.getItem("dmenc")||"null");if(Crypt.isBlob(b))MK.blob=b}catch(e){}
 mkKeyP=mkLoadKey().then(function(){if(MK.blob&&!MK.key)MK.locked=true});return mkKeyP}
function mkKeepBlob(b){MK.blob=b;try{localStorage.setItem("dmenc",JSON.stringify(b))}catch(e){}}
/* ---------- status ---------- */
function mkOn(){return!!(MK.key||MK.blob)}
function mkLocked(){return mkOn()&&(MK.locked||!MK.key)}
/* ---------- binnenkomende blob (van de server) ---------- */
// Wordt opgeroepen vanuit merge(). Ontsleutelt op de achtergrond; tot dan wordt de blob ongewijzigd doorgegeven.
function mkIn(blob){mkKeepBlob(blob);MK.busy++;
 (mkKeyP||Promise.resolve()).then(async function(){
  if(!MK.key){MK.locked=true;return}
  if(MK.lastBlob&&MK.lastBlob.ct===blob.ct&&!MK.locked)return;
  try{var m=await Crypt.decrypt(MK.key,blob);S.money=m;fixup();MK.lastJson=JSON.stringify(S.money);MK.lastBlob=blob;MK.locked=false;MK.salt=blob.salt;MK.it=blob.it}
  catch(e){MK.locked=true;S.money=JSON.parse(JSON.stringify(D.money))}
 }).catch(function(){}).then(function(){MK.busy--;try{localStorage.setItem("dextra",SJ())}catch(e){}try{render();if(F.kind==="money"||F.kind==="set")refreshFull(true)}catch(e){}})}
/* ---------- wat naar de server gaat ---------- */
async function mkOut(){await mkKeyP;
 if(MK.busy)return MK.blob;                       // er wordt nog ontsleuteld: niets overschrijven
 if(MK.key&&!MK.locked){var j=JSON.stringify(S.money);
  if(j!==MK.lastJson||!MK.lastBlob){MK.lastBlob=await Crypt.encrypt(MK.key,S.money,MK.salt,MK.it);MK.lastJson=j;mkKeepBlob(MK.lastBlob)}
  return MK.lastBlob}
 if(MK.blob)return MK.blob;                       // vergrendeld: blob van de server ongewijzigd terug
 return S.money}                                  // nog geen wachtwoordzin gekozen: zoals vroeger
// De volledige toestand voor PUT /api/state, met S.money vervangen door wat mkOut() geeft.
async function stateBody(){await mkReadyP;var m=await mkOut();
 return JSON.stringify(S,function(k,v){if(k==="imgs")return undefined;if(this===S&&k==="money")return m;return v})}
/* ---------- wachtwoordzin kiezen, ingeven of wijzigen ---------- */
// mode: "new" (eerste keer, ook voor bestaande onversleutelde gegevens), "unlock" of "change"
function mkForm(box,mode,done){var nl=S.lang==="nl";
 var p1=el("input",{type:"password",autocomplete:mode==="unlock"?"current-password":"new-password",placeholder:mode==="unlock"?L("Wachtwoordzin","Passphrase"):L("Nieuwe wachtwoordzin (minstens 8 tekens)","New passphrase (at least 8 characters)"),style:"width:100%;box-sizing:border-box;margin:6px 0"});
 var p2=mode==="unlock"?null:el("input",{type:"password",autocomplete:"new-password",placeholder:L("Herhaal de wachtwoordzin","Repeat the passphrase"),style:"width:100%;box-sizing:border-box;margin:6px 0"});
 var msg=el("p",{cls:"sub",style:"margin:6px 0;color:var(--red)"}),btn=el("button",{cls:"btn",style:"width:100%;margin-top:6px"});
 var lab=mode==="unlock"?L("Ontgrendelen","Unlock"):mode==="change"?L("Wachtwoordzin wijzigen","Change passphrase"):L("Versleutelen","Encrypt");btn.textContent=lab;
 async function go(){var a=p1.value;msg.textContent="";
  if(mode!=="unlock"){if(a.length<8){msg.textContent=L("Kies minstens 8 tekens.","Use at least 8 characters.");return}if(a!==p2.value){msg.textContent=L("De twee wachtwoordzinnen zijn niet gelijk.","The two passphrases do not match.");return}}
  else if(!a)return;
  btn.disabled=true;btn.textContent=L("Even geduld…","One moment…");
  try{
   if(mode==="unlock"){var b=MK.blob;var k=await Crypt.deriveKey(a,b.salt,b.it,false);var m;try{m=await Crypt.decrypt(k,b)}catch(e){throw new Error(L("Verkeerde wachtwoordzin.","Wrong passphrase."))}
    await mkStoreKey(a,b.salt,b.it);S.money=m;fixup();MK.lastJson=JSON.stringify(S.money);MK.lastBlob=b;MK.locked=false;
    try{localStorage.setItem("dextra",SJ())}catch(e){}toast(L("Geld ontgrendeld op dit toestel.","Money unlocked on this device."))}
   else{await mkStoreKey(a,Crypt.newSalt(),Crypt.ITER);MK.locked=false;MK.lastJson="";MK.lastBlob=null;save();
    toast(mode==="change"?L("Wachtwoordzin gewijzigd. Geef de nieuwe in op uw andere toestellen.","Passphrase changed. Enter the new one on your other devices."):L("Uw geldoverzicht is nu versleuteld.","Your money data is now encrypted."))}
   done&&done()}
  catch(e){msg.textContent=e.message||String(e);btn.disabled=false;btn.textContent=lab}}
 btn.onclick=go;[p1,p2].forEach(function(x){if(x)x.addEventListener("keydown",function(e){if(e.key==="Enter")go()})});
 box.appendChild(p1);if(p2)box.appendChild(p2);box.appendChild(msg);box.appendChild(btn);
 box.appendChild(el("p",{cls:"sub",style:"margin:12px 0 0;font-size:13px",text:mkWarn()}));
 setTimeout(function(){try{p1.focus()}catch(e){}},300)}
function mkWarn(){return L("⚠️ Vergeet u de wachtwoordzin, dan is uw geldoverzicht weg. Niemand kan het terughalen, ook Dextra niet. Schrijf hem ergens veilig op.","⚠️ If you forget the passphrase, your money data is gone. Nobody can recover it, not even Dextra. Write it down somewhere safe.")}
function mkIntro(mode){return mode==="unlock"?L("Uw geldoverzicht is versleuteld. Geef uw wachtwoordzin één keer in op dit toestel.","Your money data is encrypted. Enter your passphrase once on this device."):mode==="change"?L("Kies een nieuwe wachtwoordzin. Daarna moet u die op uw andere toestellen opnieuw ingeven.","Choose a new passphrase. You will then need to enter it again on your other devices."):(S.money&&S.money.setup?L("Uw geldoverzicht wordt versleuteld voor het naar de server gaat. Kies een wachtwoordzin. Uw bestaande gegevens blijven behouden.","Your money data is encrypted before it goes to the server. Choose a passphrase. Your existing data is kept."):L("Uw geldoverzicht wordt versleuteld voor het naar de server gaat. Kies eerst een wachtwoordzin.","Your money data is encrypted before it goes to the server. First choose a passphrase."))}
function mkSheet(mode){openSheet("mk",function(s){s.appendChild(el("h2",{text:mode==="unlock"?L("Geld ontgrendelen","Unlock money"):mode==="change"?L("Wachtwoordzin wijzigen","Change passphrase"):L("Geld versleutelen","Encrypt money")}));
 s.appendChild(el("p",{cls:"sub",style:"margin:6px 0 8px",text:mkIntro(mode)}));mkForm(s,mode,function(){closeSheet();render();refreshFull(true)})})}
// Wordt getoond in het geldvak zolang er geen ontgrendelde sleutel is.
function mkGate(w){var mode=mkOn()?"unlock":"new";
 w.appendChild(el("h3",{text:mode==="unlock"?L("🔒 Geld is vergrendeld","🔒 Money is locked"):L("🔒 Eerst versleutelen","🔒 Encrypt first")}));
 w.appendChild(el("p",{cls:"sub",style:"margin:6px 0 8px",text:mkIntro(mode)}));mkForm(w,mode,function(){render();refreshFull(true)})}
/* ---------- onderdeel in Instellingen ---------- */
function mkSec(){var box=el("div",{}),on=mkOn(),lk=mkLocked();
 box.appendChild(el("h3",{text:L("Versleuteling","Encryption")}));
 box.appendChild(el("p",{cls:"sub",style:"margin:6px 0",text:!on?L("Staat uit. Uw geldoverzicht gaat nog leesbaar naar de server. Kies een wachtwoordzin om het te versleutelen.","Off. Your money data still goes to the server unencrypted. Choose a passphrase to encrypt it."):lk?L("Staat aan, maar dit toestel heeft de wachtwoordzin nog nodig.","On, but this device still needs the passphrase."):L("Staat aan. Uw geldoverzicht gaat alleen versleuteld naar de server. Dit toestel onthoudt de sleutel, niet de wachtwoordzin.","On. Your money data only goes to the server encrypted. This device remembers the key, not the passphrase.")}));
 box.appendChild(el("button",{cls:"btn",style:"margin-top:4px",text:!on?L("Wachtwoordzin kiezen","Choose passphrase"):lk?L("Ontgrendelen","Unlock"):L("Wachtwoordzin wijzigen","Change passphrase"),onclick:function(){mkSheet(!on?"new":lk?"unlock":"change")}}));
 box.appendChild(el("p",{cls:"sub",style:"margin:10px 0 0;font-size:13px;color:var(--red)",text:mkWarn()}));return box}
mkInit();
