// Ochtend- en avondbriefing van de server (src/push.js), met nep-weer
import { test } from "node:test";
import assert from "node:assert/strict";
import { briefing, briefingEve, wearTip } from "../src/push.js";

const TODAY = "2026-12-10", TOMORROW = "2026-12-11";
function fakeWeer() {
  const uren = [];
  for (const d of [TODAY, TOMORROW])
    for (let h = 6; h <= 19; h++)
      uren.push({ k: `${d}T${String(h).padStart(2, "0")}:00`, temp: d === TODAY ? 3 : 12, w: 10, wet: d === TOMORROW && h === 10, dag: d === TODAY ? "vandaag" : "morgen" });
  return {
    dagen: [{ tmin: 1, tmax: 6, omschr: "Bewolkt" }, { tmin: 8, tmax: 13, omschr: "Regen" }],
    venster: [{ dag: "vandaag", van: "15:00", tot: "16:00" }, { dag: "morgen", van: "10:00", tot: "11:30" }],
    uren,
  };
}
const weer = async () => fakeWeer();
const noWeer = async () => { throw new Error("geen weer"); };

function state() {
  const st = {
    place: "Mol",
    events: [
      { title: "Toets Frans", date: TODAY, time: "10:15", end: "11:05" },
      { title: "Examen wiskunde", date: TOMORROW, time: "08:30", end: "10:30" },
    ],
    rec: [{ id: "r", title: "Voetbal", days: [4], time: "18:00", end: "19:30" }], // donderdag
    tasks: [{ title: "Verslag", due: TODAY, done: false }, { title: "Iets", due: "", done: false }],
    wear: { dep: "07:30", ret: "16:30", lead: 30, mode: "fiets" },
    study: {
      exams: [{ id: "e1", subj: "Wiskunde", date: TOMORROW }],
      sess: [
        { ex: "e1", t: "Alles herhalen", min: 45, date: TODAY, done: false },
        { ex: "e1", t: "H1", min: 45, date: TODAY, done: true },
      ],
    },
  };
  // De server mag het geldoverzicht nooit nodig hebben (dat wordt versleuteld): lezen geeft een fout.
  Object.defineProperty(st, "money", { get() { throw new Error("push.js mag S.money niet lezen"); } });
  return st;
}
const morning = { date: TODAY, min: 390, dow: 4 }, evening = { date: TODAY, min: 1200, dow: 4 };

test("ochtendbriefing met weer, agenda, kleding, studeren, toets en taken", async () => {
  const lines = (await briefing(state(), morning, weer)).split("\n");
  assert.deepEqual(lines, [
    "Goeiemorgen Carlo.",
    "Weer Mol: bewolkt, 1 tot 6°. Regen van 15:00 tot 16:00.",
    "Agenda: 10:15 Toets Frans, 18:00 Voetbal.",
    "Kleding: Vertrek 09:45 3° (voelt als 0°), terug 19:30 3° (voelt als 0°). Winterjas.",
    "Studeren: Wiskunde Alles herhalen (45 min).",
    "Toets Frans is vandaag.",
    "Vandaag af: Verslag.",
  ]);
});

test("ochtendbriefing zonder weer werkt nog, zonder weer- en kledingregel", async () => {
  const txt = await briefing(state(), morning, noWeer);
  assert.doesNotMatch(txt, /Weer|Kleding/);
  assert.match(txt, /^Goeiemorgen Carlo\.\nAgenda: /);
});

test("ochtendbriefing op een lege dag", async () => {
  const st = { place: "Geel", events: [], tasks: [{ title: "A", done: false }, { title: "B", done: false }, { title: "C", done: true }] };
  const lines = (await briefing(st, { date: "2026-12-12", min: 500, dow: 6 }, noWeer)).split("\n");
  assert.deepEqual(lines, ["Goeiemorgen Carlo.", "Agenda: niets gepland.", "Open taken: 2."]);
});

test("avondbriefing: afspraken van morgen, examen morgen, weer en kleding voor morgen", async () => {
  const lines = (await briefingEve(state(), evening, weer)).split("\n");
  assert.deepEqual(lines, [
    "Goeienavond Carlo.",
    "Morgen: 08:30 Examen wiskunde.",
    "Morgen examen wiskunde. Tijd om af te ronden en op tijd te slapen.",
    "Weer Mol morgen: regen, 8 tot 13°. Regen van 10:00 tot 11:30.",
    "Kleding morgen: Vertrek 08:00 12°, terug 10:30 12°. Jas of dikke trui. Regen op de terugweg: regenjas en regenbroek.",
    "Morgen af: Verslag.",
  ]);
});

test("avondbriefing zonder weer en met een toets over enkele dagen", async () => {
  const st = { events: [{ title: "Toets Engels", date: "2026-12-13" }], tasks: [] };
  const lines = (await briefingEve(st, evening, noWeer)).split("\n");
  assert.deepEqual(lines, ["Goeienavond Carlo.", "Morgen: niets gepland.", "Toets Engels is over 3 dagen."]);
});

test("kledingtip van de server volgt dezelfde regels als de app", () => {
  const st = { wear: { dep: "07:30", ret: "16:30", mode: "bus" }, events: [] };
  const w = { uren: [{ k: TODAY + "T07:00", temp: 0, w: 0, wet: true }, { k: TODAY + "T16:00", temp: 0, w: 45, wet: false }] };
  assert.equal(wearTip(st, w, TODAY), "Kleding: Vertrek 07:30 0°, terug 16:30 0° (voelt als -8°). Winterjas, muts en handschoenen. Regen bij vertrek: regenjas of paraplu. Veel wind (45 km/u).");
  assert.equal(wearTip(st, { uren: [] }, TODAY), "");
});
