/* Dextra – Versleuteling van het geldoverzicht met WebCrypto (zit in elke browser en in Node).
   Uit de wachtwoordzin + een willekeurig zout maakt PBKDF2 (SHA-256, 600.000 rondes) een AES-256-sleutel.
   AES-GCM versleutelt de gegevens en merkt ook op als iemand aan de versleutelde tekst heeft geprutst.
   Een "blob" is wat naar de server gaat: {enc:"dx1", it, salt, iv, ct}. Daarin staat niets leesbaars. */
var Crypt=(function(){
var ITER=600000,ENC="dx1";
function sub(){return(typeof crypto!=="undefined"&&crypto.subtle)?crypto:require("node:crypto").webcrypto}
function b64(buf){var a=new Uint8Array(buf),s="";for(var i=0;i<a.length;i++)s+=String.fromCharCode(a[i]);return btoa(s)}
function unb64(s){var r=atob(s),o=new Uint8Array(r.length);for(var i=0;i<r.length;i++)o[i]=r.charCodeAt(i);return o}
function rnd(n){return sub().getRandomValues(new Uint8Array(n))}
function newSalt(){return b64(rnd(16))}
// extractable=false: de sleutel kan nooit meer uit de browser gelezen worden (enkel gebruikt)
async function deriveKey(pass,salt,it,extractable){var c=sub().subtle;
 var base=await c.importKey("raw",new TextEncoder().encode(String(pass).normalize("NFC")),"PBKDF2",false,["deriveKey"]);
 return c.deriveKey({name:"PBKDF2",salt:unb64(salt),iterations:it||ITER,hash:"SHA-256"},base,{name:"AES-GCM",length:256},!!extractable,["encrypt","decrypt"])}
async function exportKey(key){return b64(await sub().subtle.exportKey("raw",key))}
async function importKey(raw){return sub().subtle.importKey("raw",unb64(raw),{name:"AES-GCM"},false,["encrypt","decrypt"])}
async function encrypt(key,obj,salt,it){var iv=rnd(12);
 var ct=await sub().subtle.encrypt({name:"AES-GCM",iv:iv},key,new TextEncoder().encode(JSON.stringify(obj)));
 return{enc:ENC,it:it||ITER,salt:salt,iv:b64(iv),ct:b64(ct)}}
// Gooit een fout bij een verkeerde sleutel of als de blob veranderd is.
async function decrypt(key,blob){if(!isBlob(blob))throw new Error("geen versleutelde gegevens");
 var pt=await sub().subtle.decrypt({name:"AES-GCM",iv:unb64(blob.iv)},key,unb64(blob.ct));
 return JSON.parse(new TextDecoder().decode(pt))}
function isBlob(x){return!!(x&&typeof x==="object"&&x.enc===ENC&&typeof x.ct==="string"&&typeof x.iv==="string"&&typeof x.salt==="string")}
return{ITER:ITER,newSalt:newSalt,deriveKey:deriveKey,exportKey:exportKey,importKey:importKey,encrypt:encrypt,decrypt:decrypt,isBlob:isBlob};
})();
if(typeof module==="object"&&module.exports)module.exports=Crypt;
