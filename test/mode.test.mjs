// Komende toetsen/examens/deadlines (upcoming) en de stand van Dextra (effMode)
import { test } from "node:test";
import assert from "node:assert/strict";
import { Logic, ctx } from "./helpers.mjs";

const { upcoming, effMode } = Logic;
const c = ctx("2026-12-10");
const st = (o) => ({ events: [], tasks: [], study: { exams: [] }, mode: "auto", ...o });

test("upcoming: toetsen, examens, deadlines en studieplanner, gesorteerd met aantal dagen", () => {
  const s = st({
    events: [
      { title: "Toets Frans", date: "2026-12-14" },
      { title: "Examen wiskunde", date: "2026-12-12" },
      { title: "Tandarts", date: "2026-12-11" },
      { title: "Toets oud", date: "2026-12-01" },
      { title: "Toets ver weg", date: "2026-12-30" },
    ],
    tasks: [{ title: "Verslag", due: "2026-12-11", done: false }, { title: "Klaar", due: "2026-12-11", done: true }],
    study: { exams: [{ subj: "Wiskunde", date: "2026-12-12" }, { subj: "Chemie", date: "2026-12-15" }] },
  });
  assert.deepEqual(upcoming(s, 14, c).map((o) => [o.t, o.k, o.n]), [
    ["Verslag", "dl", 1],
    ["Examen wiskunde", "ex", 2], // geen dubbel met de planner
    ["Toets Frans", "ts", 4],
    ["Examen Chemie", "ex", 5],
  ]);
});

test("effMode: serieus bij een examen, coach bij een toets binnen 5 dagen, anders sarcastisch", () => {
  assert.equal(effMode(st({ events: [{ title: "Examen Nederlands", date: "2026-12-20" }] }), c), "serieus");
  assert.equal(effMode(st({ events: [{ title: "Toets Frans", date: "2026-12-13" }] }), c), "coach");
  assert.equal(effMode(st({ events: [{ title: "Toets Frans", date: "2026-12-17" }] }), c), "sarcastisch");
  assert.equal(effMode(st({}), c), "sarcastisch");
  assert.equal(effMode(st({ study: { exams: [{ subj: "Latijn", date: "2026-12-22" }] } }), c), "serieus");
  assert.equal(effMode(st({ mode: "coach", events: [{ title: "Examen", date: "2026-12-11" }] }), c), "coach");
});
