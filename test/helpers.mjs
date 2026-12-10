// Gedeelde hulpjes voor de tests: laadt public/js/logic.js en maakt een context c.
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
export const Logic = require("../public/js/logic.js");

// Zelfde vakanties en feestdagen als in de app (public/js/core.js)
export const HOL = [["Herfstvakantie", "2026-11-02", "2026-11-08"], ["Kerstvakantie", "2026-12-21", "2027-01-03"], ["Krokusvakantie", "2027-02-08", "2027-02-14"], ["Paasvakantie", "2027-03-29", "2027-04-11"], ["Zomervakantie", "2027-07-01", "2027-08-31"]];
export const FD = [["Wapenstilstand", "2026-11-11", "2026-11-11"], ["Dag van de Arbeid", "2027-05-01", "2027-05-01"], ["Hemelvaart en brugdag", "2027-05-06", "2027-05-07"], ["Pinkstermaandag", "2027-05-17", "2027-05-17"]];

let n = 0;
// today = "JJJJ-MM-DD", now = "UU:MM"
export function ctx(today, now = "08:00", lang = "nl") {
  const [h, m] = now.split(":").map(Number);
  return { today, now: h * 60 + m, lang, hol: HOL, fd: FD, uid: () => "id" + ++n };
}
export const newStudy = () => ({ exams: [], sess: [], off: [], cap: { wd: 90, we: 180 }, tight: [], ran: "" });
export const newMoney = () => ({ setup: true, since: "", inc: [], fix: [], goals: [], tx: [] });
