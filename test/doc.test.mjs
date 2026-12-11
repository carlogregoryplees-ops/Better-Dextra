// Uitlezen van lange PDF's: opdelen, controle per pagina, samenvoegen, controleronde, vergelijking en eindtekst.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const D = createRequire(import.meta.url)("../public/js/doclogic.js");

test("planChunks: alle pagina's precies één keer, in volgorde", () => {
  const c = D.planChunks(3, 14, 5);
  assert.deepEqual(c, [{ from: 3, to: 7 }, { from: 8, to: 12 }, { from: 13, to: 14 }]);
  const seen = [];
  c.forEach((x) => { for (let p = x.from; p <= x.to; p++) seen.push(p); });
  assert.deepEqual(seen, Array.from({ length: 12 }, (_, i) => i + 3));
  assert.deepEqual(D.planChunks(1, 1, 5), [{ from: 1, to: 1 }]);
});

test("halve: splitst zonder pagina's te verliezen, één pagina blijft één pagina", () => {
  assert.deepEqual(D.halve({ from: 1, to: 5 }), [{ from: 1, to: 3 }, { from: 4, to: 5 }]);
  assert.deepEqual(D.halve({ from: 7, to: 8 }), [{ from: 7, to: 7 }, { from: 8, to: 8 }]);
  assert.deepEqual(D.halve({ from: 4, to: 4 }), [{ from: 4, to: 4 }]);
});

test("parseExtract: meldt pagina's waarvoor de AI niet antwoordde", () => {
  const t = JSON.stringify({ pages: [{ p: 10, printed: "52", items: [{ t: "$a^2+b^2=c^2$", note: "Pythagoras" }] }, { p: 12, printed: "", items: [] }] });
  const x = D.parseExtract(t, 10, 12);
  assert.deepEqual(x.missing, [11]);
  assert.equal(x.pages[10].printed, "52");
  assert.equal(x.pages[12].items.length, 0);
});

test("parseExtract: negeert pagina's buiten het stuk, lege items en dubbels", () => {
  const t = "```json\n" + JSON.stringify({ pages: [
    { p: "1", items: [{ t: "$x = 2$" }, { t: "$x=2$" }, { t: "  " }, { t: "$y=3$", note: "" }] },
    { p: 9, items: [{ t: "$z=1$" }] },
  ] }) + "\n```";
  const x = D.parseExtract(t, 1, 1);
  assert.deepEqual(x.missing, []);
  assert.deepEqual(x.pages[1].items.map((i) => i.t), ["$x = 2$", "$y=3$"]);
  assert.equal(x.pages[9], undefined);
});

test("parseExtract: ongeldige JSON geeft een fout (de app probeert dan opnieuw)", () => {
  assert.throws(() => D.parseExtract("sorry, ik kan dat niet", 1, 2));
  assert.throws(() => D.parseExtract('{"pages":[{"p":1,"items":[{"t":"\\frac', 1, 2));
});

test("normKey: zelfde formule met andere spaties, $ of \\left/\\right is dezelfde; andere letters niet", () => {
  assert.equal(D.normKey("$\\left( a+b \\right)^2$"), D.normKey("(a+b)^2"));
  assert.equal(D.normKey("$\\frac{a}{b}$"), D.normKey("\\frac{a} {b}"));
  assert.notEqual(D.normKey("\\frac{ab}{c}"), D.normKey("\\frac{a}{bc}"));
  assert.notEqual(D.normKey("x^{2}y"), D.normKey("x^{2y}"));
  assert.notEqual(D.normKey("V = l\\cdot b"), D.normKey("v = l\\cdot b"));
  assert.notEqual(D.normKey("\\leftarrow"), D.normKey("arrow"));
});

test("applyCheck: voegt ontbrekende toe, verbetert foute, schrapt verzonnen items, blijft binnen het stuk", () => {
  const pages = { 4: { printed: "", items: [{ t: "$a=1$", note: "" }, { t: "$b=2$", note: "regel b" }, { t: "$q=9$", note: "" }] }, 5: { printed: "", items: [] } };
  const n = D.applyCheck(pages, JSON.stringify({
    missing: [{ p: 5, t: "$c=3$", note: "nieuw" }, { p: 4, t: "$a = 1$" }, { p: 77, t: "$zz$" }],
    wrong: [{ p: 4, old: "$b=2$", t: "$b=2k$", note: "" }, { p: 4, old: "$bestaat=niet$", t: "$x$" }],
    extra: [{ p: 4, old: "$q=9$" }],
  }), 4, 5);
  assert.deepEqual(n, { added: 1, fixed: 1, removed: 1 });
  assert.deepEqual(pages[4].items.map((i) => i.t), ["$a=1$", "$b=2k$"]);
  assert.equal(pages[4].items[1].note, "regel b");
  assert.equal(pages[4].items[1].fix, true);
  assert.deepEqual(pages[5].items.map((i) => i.t), ["$c=3$"]);
  assert.equal(pages[77], undefined);
});

test("flatten: doorlopend genummerd, op pagina gesorteerd", () => {
  const l = D.flatten({ 12: { printed: "40", items: [{ t: "B" }] }, 3: { printed: "", items: [{ t: "A1" }, { t: "A2" }] }, 7: { printed: "", items: [] } });
  assert.deepEqual(l.map((x) => [x.n, x.p, x.t]), [[1, 3, "A1"], [2, 3, "A2"], [3, 12, "B"]]);
});

test("ranges: aaneengesloten pagina's samen", () => {
  assert.equal(D.ranges([9, 3, 4, 5, 11, 12]), "3-5, 9, 11-12");
  assert.equal(D.ranges([2]), "2");
});

test("parseCompare: elk item moet een geldig oordeel krijgen, de rest wordt opnieuw gevraagd", () => {
  const r = D.parseCompare(JSON.stringify({ res: [{ i: 1, s: "ok" }, { i: 2, s: "different", his: "$a+b$" }, { i: 3, s: "misschien" }, { i: 99, s: "ok" }] }), [1, 2, 3, 4]);
  assert.deepEqual(Object.keys(r.res).map(Number), [1, 2]);
  assert.equal(r.res[2].his, "$a+b$");
  assert.deepEqual(r.missing, [3, 4]);
});

test("report: noemt niet-gelezen pagina's, telt juist, toont de volledige lijst", () => {
  const list = D.flatten({ 1: { printed: "10", items: [{ t: "$A$", note: "eerste" }, { t: "$B$", add: true }] }, 2: { printed: "", items: [{ t: "$C$", fix: true }] } });
  const t = D.report({ lang: "nl", list, failed: [{ p: 3 }, { p: 4 }, { p: 6 }], from: 1, to: 6, chunks: 2,
    cmp: { res: { 1: { s: "ok" }, 2: { s: "missing" }, 3: { s: "different", his: "$c$" } }, extra: [{ his: "$Z$", why: "niet in het boek" }] } });
  assert.match(t, /niet gelezen: pagina 3-4, 6/);
  assert.match(t, /Gevonden: 3 items/);
  assert.match(t, /vond er 1 bij en verbeterde er 1/);
  assert.match(t, /1 juist, 1 ontbreken, 1 met een verschil, 1 niet in het boek/);
  assert.match(t, /Ontbreekt in uw lijst:\n• \$B\$, p\. 1 \(boek p\. 10\)/);
  assert.match(t, /Uw versie: \$c\$/);
  assert.match(t, /Volledige lijst:/);
  for (const x of ["1. $A$", "2. $B$", "3. $C$"]) assert.ok(t.includes(x), x);
  assert.ok(!/—/.test(t), "geen em-dash");
});

test("report: items zonder oordeel worden expliciet gemeld", () => {
  const list = D.flatten({ 1: { printed: "", items: [{ t: "$A$" }, { t: "$B$" }] } });
  const t = D.report({ lang: "nl", list, failed: [], from: 1, to: 1, chunks: 1, cmp: { res: { 1: { s: "ok" } }, extra: [] } });
  assert.match(t, /Niet zeker kunnen vergelijken: nr\. 2/);
});
