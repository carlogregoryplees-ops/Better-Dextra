// Studieplanner: stPlan, stItems, stCap, stAddExam
import { test } from "node:test";
import assert from "node:assert/strict";
import { Logic, ctx, newStudy } from "./helpers.mjs";

const { stPlan, stItems, stCap, stAddExam, dAdd } = Logic;
const sessOf = (st, ex) => st.sess.filter((s) => s.ex === ex.id);
// zet de sessies in de volgorde van de leerstof (zoals stItems ze maakt)
function inOrder(st, ex, c) {
  const keys = stItems(ex, c).map((i) => i.key);
  return sessOf(st, ex).sort((a, b) => keys.indexOf(a.key) - keys.indexOf(b.key));
}
function loadPerDay(st) {
  const l = {};
  st.sess.forEach((s) => { l[s.date] = (l[s.date] || 0) + s.min; });
  return l;
}

test("stItems: delen, tussentijdse herhaling vanaf 4 delen en volledige herhaling op het einde", () => {
  const c = ctx("2026-12-07");
  const it = stItems({ parts: ["H1", "H2", "H3", "H4", "H5"], min: 45 }, c);
  assert.deepEqual(it.map((i) => i.key), ["p0", "p1", "p2", "m", "p3", "p4", "f"]);
  assert.equal(it.find((i) => i.key === "m").min, 35); // 45 × 0,75 afgerond op 5, minstens 30
  assert.equal(it.at(-1).fin, 1);
  assert.deepEqual(stItems({ parts: ["A", "B"], min: 30 }, c).map((i) => i.key), ["p0", "p1", "f"]);
  assert.equal(stItems({ parts: ["A"], min: 30 }, c).at(-1).min, 45); // volledige herhaling minstens 45 min
});

test("sessies liggen altijd voor het examen en in de juiste volgorde", () => {
  const c = ctx("2026-12-07");
  const st = newStudy();
  const ex = stAddExam(st, "Wiskunde", "2026-12-18", "H1, H2, H3, H4, H5, H6", 45, "", c);
  const list = inOrder(st, ex, c);
  assert.equal(list.length, stItems(ex, c).length);
  for (const s of list) assert.ok(s.date < ex.date, `${s.t} op ${s.date} ligt niet voor het examen`);
  for (let i = 1; i < list.length; i++) assert.ok(list[i - 1].date <= list[i].date, `${list[i - 1].t} komt na ${list[i].t}`);
  for (const s of list) assert.ok(s.date >= c.today);
});

test("de volledige herhaling valt op de dag voor het examen", () => {
  const c = ctx("2026-12-07");
  const st = newStudy();
  const ex = stAddExam(st, "Frans", "2026-12-16", 4, 45, "", c);
  const fin = sessOf(st, ex).find((s) => s.key === "f");
  assert.equal(fin.date, "2026-12-15");
  // ook als de rest van de week al vol zit
  const st2 = newStudy();
  stAddExam(st2, "Wiskunde", "2026-12-16", 8, 60, "", c);
  const ex2 = stAddExam(st2, "Frans", "2026-12-16", 8, 60, "", c);
  assert.equal(sessOf(st2, ex2).find((s) => s.key === "f").date, "2026-12-15");
});

test("gemiste sessies schuiven door naar vandaag of later", () => {
  const st = newStudy();
  const ex = stAddExam(st, "Geschiedenis", "2026-12-18", 5, 45, "", ctx("2026-12-07"));
  const later = ctx("2026-12-10", "09:00");
  assert.ok(st.sess.some((s) => s.date < later.today), "er moeten sessies in het verleden liggen");
  stPlan(st, later);
  for (const s of sessOf(st, ex)) assert.ok(s.date >= later.today, `${s.t} staat nog op ${s.date}`);
  assert.equal(sessOf(st, ex).length, stItems(ex, later).length, "geen sessie mag verloren gaan");
  assert.equal(st.ran, "2026-12-10");
});

test("afgevinkte sessies verschuiven nooit", () => {
  const st = newStudy();
  const ex = stAddExam(st, "Biologie", "2026-12-18", 5, 45, "", ctx("2026-12-07"));
  const first = inOrder(st, ex, ctx("2026-12-07"))[0];
  first.done = true;
  const { id, date } = first;
  stPlan(st, ctx("2026-12-11", "09:00"));
  const again = st.sess.find((s) => s.id === id);
  assert.equal(again.date, date);
  assert.equal(again.done, true);
  assert.equal(st.sess.filter((s) => s.id === id).length, 1, "afgevinkte sessie mag niet dubbel ingepland worden");
});

test("de dagcapaciteit wordt gerespecteerd als het past", () => {
  const c = ctx("2026-12-07");
  const st = newStudy();
  stAddExam(st, "Wiskunde", "2026-12-18", 6, 45, "", c);
  stAddExam(st, "Chemie", "2026-12-17", 5, 45, "", c);
  assert.deepEqual(st.tight, []);
  const l = loadPerDay(st);
  for (const d in l) assert.ok(l[d] <= stCap(st, d, c), `${d}: ${l[d]} min, maar maximaal ${stCap(st, d, c)}`);
});

test("'krap' wordt gemeld als het niet past", () => {
  const c = ctx("2026-12-07");
  const st = newStudy();
  const ex = stAddExam(st, "Fysica", "2026-12-09", 10, 60, "", c);
  assert.deepEqual(st.tight, [ex.id]);
  assert.equal(sessOf(st, ex).length, stItems(ex, c).length, "alles wordt toch ingepland");
});

test("stCap: schooldag, vrije dag, vrijgemaakte dag en examendag (half)", () => {
  const c = ctx("2026-12-07");
  const st = newStudy();
  assert.equal(stCap(st, "2026-12-08", c), 90); // dinsdag
  assert.equal(stCap(st, "2026-12-12", c), 180); // zaterdag
  assert.equal(stCap(st, "2026-12-22", c), 180); // kerstvakantie
  st.off = ["2026-12-09"];
  assert.equal(stCap(st, "2026-12-09", c), 0);
  st.exams.push({ id: "x", subj: "Nederlands", date: "2026-12-10", parts: ["A"], min: 45 });
  assert.equal(stCap(st, "2026-12-10", c), 45); // schooldag met examen: 90 / 2
  st.exams.push({ id: "y", subj: "Engels", date: "2026-12-12", parts: ["A"], min: 45 });
  assert.equal(stCap(st, "2026-12-12", c), 90); // vrije dag met examen: 180 / 2
});

test("na 22:00 wordt er voor vandaag niets meer gepland", () => {
  assert.equal(stCap(newStudy(), "2026-12-07", ctx("2026-12-07", "21:00")), 60);
  const c = ctx("2026-12-07", "22:15");
  assert.equal(stCap(newStudy(), "2026-12-07", c), 0);
  const st = newStudy();
  stAddExam(st, "Aardrijkskunde", "2026-12-18", 4, 45, "", c);
  assert.ok(st.sess.every((s) => s.date > c.today), "geen sessie op vandaag");
});

test("stAddExam: zelfde vak en datum past het examen aan in plaats van een tweede toe te voegen", () => {
  const c = ctx("2026-12-07");
  const st = newStudy();
  const a = stAddExam(st, "Latijn", "2027-01-15", "H1;H2", 30, "", c);
  assert.equal(a.start, "2027-01-01"); // standaard 14 dagen ervoor
  const b = stAddExam(st, "latijn", "2027-01-15", "H1;H2;H3", 0, "", c);
  assert.equal(a, b);
  assert.equal(st.exams.length, 1);
  assert.deepEqual(b.parts, ["H1", "H2", "H3"]);
  assert.equal(b.min, 30);
  assert.equal(stAddExam(st, "", "2027-01-15", "H1", 30, "", c), null);
  assert.equal(stAddExam(st, "Latijn", "15/01", "H1", 30, "", c), null);
});

test("examens die meer dan 30 dagen voorbij zijn, verdwijnen", () => {
  const st = newStudy();
  stAddExam(st, "Oud", "2026-12-09", 2, 45, "", ctx("2026-12-07"));
  stPlan(st, ctx("2027-01-12"));
  assert.equal(st.exams.length, 0);
  assert.equal(st.sess.length, 0);
});

test("dAdd telt dagen correct op over maand- en jaargrenzen", () => {
  assert.equal(dAdd("2026-12-31", 1), "2027-01-01");
  assert.equal(dAdd("2026-03-29", -1), "2026-03-28"); // zomeruur
});
