// Controleert de syntax van alle JS-bestanden (node --check), zoals vóór elke commit.
import { readdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
const files = ["public/sw.js", ...readdirSync("public/js").map((f) => "public/js/" + f), ...readdirSync("src").map((f) => "src/" + f), ...readdirSync("test").map((f) => "test/" + f), "scripts/check.mjs"].filter((f) => /\.m?js$/.test(f));
let bad = 0;
for (const f of files) {
  try { execFileSync(process.execPath, ["--check", f], { stdio: "pipe" }); }
  catch (e) { bad++; console.error("FOUT in " + f + "\n" + e.stderr); }
}
console.log(bad ? bad + " bestand(en) met fouten" : files.length + " bestanden in orde");
process.exit(bad ? 1 : 0);
