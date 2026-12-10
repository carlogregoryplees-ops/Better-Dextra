// Versleuteling van het geldoverzicht: crypt.js en moneylock.js (in een nagebootste browser)
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const Crypt = require("../public/js/crypt.js");

const MONEY = { setup: true, since: "2026-11-01", lastPut: "", inc: [{ n: "Zakgeld", amt: 400, per: "m" }], fix: [{ n: "Telefoon", amt: 100, per: "m" }], goals: [{ n: "Laptop", amt: 600, saved: 50, months: 12, start: "2026-11-01" }], tx: [{ id: "t1", d: "2026-12-09", amt: 12.5, n: "cinema", c: "uit", k: "uit" }], adv: null };
const PASS = "paars konijn op de fiets";

test("versleutelen en ontsleutelen geeft exact dezelfde gegevens terug", async () => {
  const salt = Crypt.newSalt(), key = await Crypt.deriveKey(PASS, salt, Crypt.ITER, false);
  const blob = await Crypt.encrypt(key, MONEY, salt, Crypt.ITER);
  assert.ok(Crypt.isBlob(blob));
  assert.deepEqual(await Crypt.decrypt(key, blob), MONEY);
});

test("de blob bevat niets leesbaars en gebruikt genoeg PBKDF2-rondes", async () => {
  const salt = Crypt.newSalt(), key = await Crypt.deriveKey(PASS, salt, Crypt.ITER, false);
  const blob = await Crypt.encrypt(key, MONEY, salt, Crypt.ITER), txt = JSON.stringify(blob);
  for (const w of ["Zakgeld", "Laptop", "cinema", "400", "12.5", "setup"]) assert.ok(!txt.includes(w), `"${w}" staat leesbaar in de blob`);
  assert.ok(blob.it >= 600000);
  assert.equal(Buffer.from(blob.salt, "base64").length, 16);
  assert.equal(Buffer.from(blob.iv, "base64").length, 12);
  const again = await Crypt.encrypt(key, MONEY, salt, Crypt.ITER);
  assert.notEqual(again.iv, blob.iv, "elke versleuteling gebruikt een nieuwe iv");
  assert.notEqual(again.ct, blob.ct);
});

test("een verkeerde wachtwoordzin of een ander zout faalt", async () => {
  const salt = Crypt.newSalt(), key = await Crypt.deriveKey(PASS, salt, Crypt.ITER, false);
  const blob = await Crypt.encrypt(key, MONEY, salt, Crypt.ITER);
  await assert.rejects(Crypt.decrypt(await Crypt.deriveKey("fout", salt, Crypt.ITER, false), blob));
  await assert.rejects(Crypt.decrypt(await Crypt.deriveKey(PASS, Crypt.newSalt(), Crypt.ITER, false), blob));
});

test("geknoei aan de blob wordt opgemerkt", async () => {
  const salt = Crypt.newSalt(), key = await Crypt.deriveKey(PASS, salt, Crypt.ITER, false);
  const blob = await Crypt.encrypt(key, MONEY, salt, Crypt.ITER);
  const b = Buffer.from(blob.ct, "base64"); b[3] ^= 1;
  await assert.rejects(Crypt.decrypt(key, { ...blob, ct: b.toString("base64") }));
});

test("een uitleesbare sleutel kan bewaard en terug ingeladen worden (reserve voor localStorage)", async () => {
  const salt = Crypt.newSalt(), k1 = await Crypt.deriveKey(PASS, salt, Crypt.ITER, true);
  const k2 = await Crypt.importKey(await Crypt.exportKey(k1));
  assert.deepEqual(await Crypt.decrypt(k2, await Crypt.encrypt(k1, MONEY, salt, Crypt.ITER)), MONEY);
});

// ---------- moneylock.js in een nagebootste browser ----------
// Zonder IndexedDB, dus de sleutel komt in de (nep-)localStorage terecht, net als bij de reserveweg.
function browser(store = {}) {
  const ls = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };
  const D = { money: { setup: false, since: "", lastPut: "", inc: [], fix: [], goals: [], tx: [], adv: null } };
  const c = vm.createContext({ console, crypto, TextEncoder, TextDecoder, btoa, atob, Promise, setTimeout, localStorage: ls, F: {}, D, toast() {}, render() {}, refreshFull() {}, save() {}, L: (a) => a });
  vm.runInContext(readFileSync(new URL("../public/js/crypt.js", import.meta.url), "utf8"), c);
  vm.runInContext("var S={lang:'nl',tasks:[1],money:" + JSON.stringify(D.money) + "};function fixup(){['inc','fix','goals','tx'].forEach(function(k){if(!S.money[k])S.money[k]=[]})}function SJ(){return JSON.stringify(S)}", c);
  vm.runInContext(readFileSync(new URL("../public/js/moneylock.js", import.meta.url), "utf8"), c);
  // zelfde stukje als merge() in core.js
  vm.runInContext("function serverIn(o){var pm=S.money;S.money=o.money;if(Crypt.isBlob(S.money)){var mb=S.money;S.money=MK.key&&!MK.locked&&pm&&!Crypt.isBlob(pm)?pm:JSON.parse(JSON.stringify(D.money));mkIn(mb)}}", c);
  c.mkGot();
  c.store = store;
  return c;
}
const run = (c, code) => vm.runInContext(code, c);
const settle = () => new Promise((r) => setTimeout(r, 50));

test("zonder wachtwoordzin synchroniseert alles zoals vroeger", async () => {
  const c = browser();
  run(c, "S.money=" + JSON.stringify(MONEY));
  const body = JSON.parse(await run(c, "stateBody()"));
  assert.deepEqual(body.money, MONEY);
  assert.equal(run(c, "mkOn()"), false);
});

test("migratie: bestaande gegevens worden versleuteld, de server ziet alleen de blob, niets gaat verloren", async () => {
  const c = browser();
  run(c, "S.money=" + JSON.stringify(MONEY));
  await run(c, `mkStoreKey(${JSON.stringify(PASS)},Crypt.newSalt(),Crypt.ITER)`);
  const raw = await run(c, "stateBody()"), body = JSON.parse(raw);
  assert.ok(Crypt.isBlob(body.money));
  for (const w of ["Zakgeld", "Laptop", "cinema"]) assert.ok(!raw.includes(w), `"${w}" gaat leesbaar naar de server`);
  assert.deepEqual(body.tasks, [1], "de rest van de toestand gaat gewoon mee");
  assert.ok(!raw.includes(PASS), "de wachtwoordzin gaat nooit mee");
  assert.ok(!JSON.stringify(c.store).includes(PASS), "de wachtwoordzin wordt niet bewaard");
  const key = await Crypt.deriveKey(PASS, body.money.salt, body.money.it, false);
  assert.deepEqual(await Crypt.decrypt(key, body.money), MONEY);
});

test("tweede toestel: vergrendeld tot de wachtwoordzin ingegeven is, en de blob blijft ongewijzigd", async () => {
  const salt = Crypt.newSalt(), key = await Crypt.deriveKey(PASS, salt, Crypt.ITER, false);
  const blob = await Crypt.encrypt(key, MONEY, salt, Crypt.ITER);
  const c = browser();
  run(c, "S.money=" + JSON.stringify({ ...MONEY, tx: [] })); // oude lokale kopie
  c.serverIn({ money: blob }); await settle();
  assert.equal(run(c, "mkLocked()"), true);
  assert.equal(run(c, "S.money.setup"), false, "vergrendeld: geen oude gegevens tonen");
  assert.deepEqual(JSON.parse(await run(c, "stateBody()")).money, blob, "de blob van de server gaat ongewijzigd terug");
  // wachtwoordzin ingeven (zoals het formulier doet)
  await run(c, `(async function(){var b=MK.blob;S.money=await Crypt.decrypt(await Crypt.deriveKey(${JSON.stringify(PASS)},b.salt,b.it,false),b);await mkStoreKey(${JSON.stringify(PASS)},b.salt,b.it);MK.locked=false;MK.lastJson=JSON.stringify(S.money);MK.lastBlob=b})()`);
  assert.equal(run(c, "mkLocked()"), false);
  assert.deepEqual(JSON.parse(run(c, "JSON.stringify(S.money)")), MONEY);
  assert.deepEqual(JSON.parse(await run(c, "stateBody()")).money, blob, "niets veranderd: zelfde blob");
  // een nieuwe uitgave wordt versleuteld meegestuurd
  run(c, "S.money.tx.push({id:'t2',d:'2026-12-10',amt:3,n:'frietjes',c:'eten',k:'uit'})");
  const raw = await run(c, "stateBody()");
  assert.ok(!raw.includes("frietjes"));
  assert.equal((await Crypt.decrypt(key, JSON.parse(raw).money)).tx.length, 2);
});

test("toestel met sleutel ontsleutelt de blob van de server zelf (na herladen)", async () => {
  const c1 = browser();
  run(c1, "S.money=" + JSON.stringify(MONEY));
  await run(c1, `mkStoreKey(${JSON.stringify(PASS)},Crypt.newSalt(),Crypt.ITER)`);
  const blob = JSON.parse(await run(c1, "stateBody()")).money;
  const c2 = browser(c1.store); // zelfde toestel, app opnieuw geopend
  run(c2, "S.money=" + JSON.stringify(MONEY));
  await run(c2, "mkKeyP");
  c2.serverIn({ money: blob }); await settle();
  assert.equal(run(c2, "mkLocked()"), false);
  assert.deepEqual(JSON.parse(run(c2, "JSON.stringify(S.money)")), MONEY);
});

test("wachtwoordzin gewijzigd op een ander toestel: opnieuw vergrendeld, niets overschreven", async () => {
  const c1 = browser();
  run(c1, "S.money=" + JSON.stringify(MONEY));
  await run(c1, `mkStoreKey(${JSON.stringify(PASS)},Crypt.newSalt(),Crypt.ITER)`);
  await run(c1, "mkOut()");
  const salt2 = Crypt.newSalt(), k2 = await Crypt.deriveKey("nieuwe zin 123", salt2, Crypt.ITER, false);
  const blob2 = await Crypt.encrypt(k2, MONEY, salt2, Crypt.ITER);
  c1.serverIn({ money: blob2 }); await settle();
  assert.equal(run(c1, "mkLocked()"), true);
  assert.deepEqual(JSON.parse(await run(c1, "stateBody()")).money, blob2);
});
