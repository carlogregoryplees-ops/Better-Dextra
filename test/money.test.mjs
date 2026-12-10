// Geld: mCalc (weekbudget en overdracht), mScen (spaarscenario's), mCats
import { test } from "node:test";
import assert from "node:assert/strict";
import { Logic, ctx, newMoney } from "./helpers.mjs";

const { mCalc, mScen, mCats, mWeeks, monday } = Logic;
const TODAY = "2026-12-10"; // donderdag, de week begint op maandag 2026-12-07
const near = (a, b, msg) => assert.ok(Math.abs(a - b) < 0.005, `${msg || ""} ${a} is niet ${b}`);

// inkomen 400/maand, vaste kosten 100/maand, spaardoel 600 in 12 maanden (= 50/maand)
function base() {
  const M = newMoney();
  M.inc.push({ n: "Zakgeld", amt: 400, per: "m" });
  M.fix.push({ n: "Telefoon", amt: 100, per: "m" });
  M.goals.push({ n: "Laptop", amt: 600, saved: 0, months: 12, start: TODAY });
  return M;
}
const WK = ((400 - 100 - 50) * 12) / 52;

test("monday geeft de maandag van de week", () => {
  assert.equal(monday("2026-12-10"), "2026-12-07");
  assert.equal(monday("2026-12-07"), "2026-12-07");
  assert.equal(monday("2026-12-13"), "2026-12-07"); // zondag hoort bij de week ervoor
});

test("weekbudget = (maandinkomen − vaste kosten − sparen per maand) × 12/52", () => {
  const F = mCalc(base(), TODAY);
  near(F.inc, 400); near(F.fix, 100); near(F.sav, 50);
  near(F.wk, WK);
  near(F.budget, Math.round(WK * 100) / 100);
  assert.equal(F.carry, 0);
  assert.equal(F.days, 4); // do, vr, za, zo
  assert.equal(F.mo, "2026-12-07");
});

test("bedragen per week worden omgerekend naar per maand", () => {
  const M = newMoney();
  M.inc.push({ amt: 12, per: "w" });
  near(mCalc(M, TODAY).inc, (12 * 52) / 12);
});

test("uitgaven deze week gaan van het budget af, per dag wat overblijft", () => {
  const M = base();
  M.tx.push({ d: "2026-12-08", amt: 10, k: "uit", c: "eten" }, { d: "2026-12-06", amt: 99, k: "uit", c: "uit" });
  const F = mCalc(M, TODAY);
  near(F.spent, 10);
  near(F.left, F.budget - 10);
  near(F.perDay, (F.budget - 10) / 4);
});

test("te veel uitgegeven vorige week: hoogstens een half weekbudget gaat eraf", () => {
  const M = base();
  M.since = "2026-11-01";
  M.tx.push({ d: "2026-12-02", amt: 1000, k: "uit", c: "kled" });
  const F = mCalc(M, TODAY);
  near(F.carry, -WK * 0.5);
  near(F.budget, Math.round(WK * 0.5 * 100) / 100);
});

test("een klein tekort van vorige week gaat er volledig af", () => {
  const M = base();
  M.since = "2026-11-01";
  M.tx.push({ d: "2026-12-01", amt: WK + 10, k: "uit", c: "eten" });
  near(mCalc(M, TODAY).carry, -10);
});

test("overschot van vorige week wordt niet bijgeteld", () => {
  const M = base();
  M.since = "2026-11-01";
  M.tx.push({ d: "2026-12-01", amt: 5, k: "uit", c: "eten" });
  assert.equal(mCalc(M, TODAY).carry, 0);
});

test("geen overdracht als het geldoverzicht pas deze week begon", () => {
  const M = base();
  M.since = "2026-12-08";
  M.tx.push({ d: "2026-12-02", amt: 1000, k: "uit", c: "kled" });
  const F = mCalc(M, TODAY);
  assert.equal(F.carry, 0);
  assert.equal(F.pLeft, null);
});

test("extra inkomen deze week komt bij het budget van deze week", () => {
  const M = base();
  M.tx.push({ d: "2026-12-09", amt: 20, k: "in", c: "ander" });
  const F = mCalc(M, TODAY);
  near(F.extra, 20);
  near(F.budget, Math.round((WK + 20) * 100) / 100);
  near(F.spent, 0, "extra inkomen is geen uitgave");
});

test("drie spaarscenario's: snel, gebalanceerd en rustig", () => {
  const M = newMoney();
  M.inc.push({ amt: 400, per: "m" });
  M.fix.push({ amt: 100, per: "m" });
  const s = mScen(M, 600, 0, ctx(TODAY));
  assert.equal(s.free, 300);
  assert.deepEqual(s.list.map((x) => x.lab), ["Snel", "Gebalanceerd", "Rustig"]);
  assert.deepEqual(s.list.map((x) => x.months), [4, 5, 8]); // 600 / (300 × 0,6 / 0,4 / 0,25), naar boven afgerond
  s.list.forEach((x) => near(x.perW, ((300 - 600 / x.months) * 12) / 52));
  assert.deepEqual(mScen(M, 600, 0, ctx(TODAY, "08:00", "en")).list.map((x) => x.lab), ["Fast", "Balanced", "Relaxed"]);
});

test("spaarscenario's: andere doelen tellen mee, dubbels vallen weg, geen ruimte = geen scenario's", () => {
  const M = newMoney();
  M.inc.push({ amt: 400, per: "m" });
  M.fix.push({ amt: 100, per: "m" });
  assert.equal(mScen(M, 600, 100, ctx(TODAY)).free, 200);
  assert.deepEqual(mScen(M, 30, 0, ctx(TODAY)).list.map((x) => x.months), [1]); // alle drie 1 maand → één over
  assert.deepEqual(mScen(M, 600, 300, ctx(TODAY)).list, []);
  assert.deepEqual(mScen(M, 0, 0, ctx(TODAY)).list, []);
});

test("mCats en mWeeks: uitgaven per categorie en per week", () => {
  const M = newMoney();
  M.tx.push(
    { d: "2026-12-08", amt: 5, k: "uit", c: "eten" },
    { d: "2026-12-01", amt: 12, k: "uit", c: "uit" },
    { d: "2026-12-02", amt: 3, k: "uit", c: "eten" },
    { d: "2026-12-03", amt: 50, k: "in", c: "ander" },
    { d: "2026-10-01", amt: 99, k: "uit", c: "kled" },
  );
  assert.deepEqual(mCats(M, 4, TODAY), [{ c: "uit", amt: 12 }, { c: "eten", amt: 8 }]);
  assert.deepEqual(mWeeks(M, 2, TODAY), [15, 0]);
});
