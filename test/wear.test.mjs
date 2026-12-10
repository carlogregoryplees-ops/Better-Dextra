// Kledingtip: wearTimes, wearTip, feels
import { test } from "node:test";
import assert from "node:assert/strict";
import { Logic, ctx } from "./helpers.mjs";

const { wearTimes, wearTip, feels } = Logic;
const DAY = "2026-12-10"; // donderdag, schooldag
const C = ctx("2026-12-09", "20:00"); // gisteravond gevraagd, zodat geen enkel uur "voorbij" is
const BUS = { dep: "07:30", ret: "16:30", lead: 30, mode: "bus" };
const BIKE = { ...BUS, mode: "fiets" };
// weer per uur van 6 tot 19 uur; f(uur) geeft {temp, w, wet}
function hours(f, day = DAY) {
  const out = [];
  for (let h = 6; h <= 19; h++) out.push({ k: `${day}T${String(h).padStart(2, "0")}:00`, temp: 0, w: 0, wet: false, ...f(h) });
  return out;
}
const flat = (temp, extra = {}) => hours(() => ({ temp, ...extra }));

test("wearTimes: schooldag, afspraken uit de agenda en vrije dag", () => {
  assert.deepEqual(wearTimes(DAY, BUS, [], C), { dep: 450, ret: 990, src: "school" });
  const ev = [{ time: "09:00", end: "12:00" }, { time: "14:00", end: "" }];
  assert.deepEqual(wearTimes(DAY, BUS, ev, C), { dep: 510, ret: 900, src: "agenda" });
  assert.deepEqual(wearTimes("2026-12-12", BUS, [], C), { dep: 600, ret: 1020, src: "vrij" }); // zaterdag
  assert.equal(wearTimes("2026-12-22", BUS, [], C).src, "vrij"); // kerstvakantie
});

test("feels: gevoelstemperatuur alleen bij kou en wind", () => {
  assert.equal(feels(20, 30), 20);
  assert.equal(feels(5, 2), 5);
  const f = feels(0, 20);
  assert.ok(f < -4 && f > -6, `voelt als ${f}`);
  assert.equal(feels(null, 10), null);
});

test("rond 0°: winterjas, muts en handschoenen", () => {
  const t = wearTip(DAY, flat(0), BUS, [], C);
  assert.match(t.txt, /^Vertrek 07:30 0°, terug 16:30 0°\. Winterjas, muts en handschoenen\.$/);
  assert.equal(t.src, "school");
});

test("rond 10°: warme jas; net erboven: jas of dikke trui", () => {
  assert.match(wearTip(DAY, flat(10), BUS, [], C).txt, /Warme jas\./);
  assert.match(wearTip(DAY, flat(11), BUS, [], C).txt, /Jas of dikke trui\./);
});

test("rond 20°: licht jasje of trui; daarboven t-shirtweer", () => {
  assert.match(wearTip(DAY, flat(20), BUS, [], C).txt, /Licht jasje of trui\./);
  assert.match(wearTip(DAY, flat(21), BUS, [], C).txt, /T-shirtweer\./);
});

test("veel warmer bij terugkomst: een laag die uit kan", () => {
  const t = wearTip(DAY, hours((h) => ({ temp: h < 12 ? 8 : 16 })), BUS, [], C);
  assert.match(t.txt, /laag die uit kan: het wordt 8° warmer/);
  assert.match(t.short, /laag die uit kan/);
});

test("met regen: regenjas of paraplu, op de fiets regenkledij", () => {
  const wet = hours((h) => ({ temp: 8, wet: h === 7 }));
  const bus = wearTip(DAY, wet, BUS, [], C);
  assert.match(bus.txt, /Regen bij vertrek: neem uw regenjas of paraplu mee\./);
  assert.match(bus.short, /☔ regenjas/);
  const bike = wearTip(DAY, wet, BIKE, [], C);
  assert.match(bike.txt, /Regen bij vertrek: regenjas en regenbroek\./);
  assert.match(bike.short, /☔ regenkledij/);
  const both = wearTip(DAY, flat(8, { wet: true }), BUS, [], C);
  assert.match(both.txt, /Regen bij vertrek en terugkomst/);
  assert.doesNotMatch(wearTip(DAY, flat(8), BUS, [], C).txt, /Regen/);
});

test("met veel wind: melding, op de fiets extra fietstijd, en het voelt kouder", () => {
  const windy = flat(8, { w: 45 });
  const bus = wearTip(DAY, windy, BUS, [], C);
  assert.match(bus.txt, /Veel wind \(45 km\/u\)\.$/);
  assert.match(bus.txt, /voelt als 3°/);
  assert.match(bus.txt, /Winterjas\./); // gevoelstemperatuur 3° bepaalt de jas, niet 8°
  assert.match(wearTip(DAY, windy, BIKE, [], C).txt, /reken op extra fietstijd\./);
  assert.doesNotMatch(wearTip(DAY, flat(8, { w: 30 }), BUS, [], C).txt, /Veel wind/);
});

test("vandaag: tijden die al voorbij zijn, vallen weg; geen weer = geen tip", () => {
  const late = ctx(DAY, "12:00");
  const t = wearTip(DAY, flat(5), BUS, [], late);
  assert.match(t.txt, /^Terug 16:30 5°\./);
  assert.equal(wearTip(DAY, flat(5), BUS, [], ctx(DAY, "18:30")), null);
  assert.equal(wearTip(DAY, [], BUS, [], C), null);
});

test("Engelse tekst", () => {
  const t = wearTip(DAY, flat(0), BUS, [], ctx("2026-12-09", "20:00", "en"));
  assert.match(t.txt, /^Leaving 07:30 0°, back 16:30 0°\. Winter coat, hat and gloves\.$/);
});
