import base from "./index.js";

const VERSIE = "2026-11-29-e";
const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });

const PLC = { Mol: [51.19, 5.11], Geel: [51.16, 4.99], Hulshout: [51.06, 4.79] };
const strip = (s) => (s || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
async function weer2(place) {
  const r = await fetch("https://data.buienradar.nl/2.0/feed/json", { headers: { "user-agent": "Better-Dextra/1.0" }, cf: { cacheTtl: 300, cacheEverything: true } });
  if (!r.ok) throw new Error("Buienradar gaf status " + r.status);
  const j = await r.json(), f = j.forecast;
  if (!f) throw new Error("Buienradar gaf een onverwacht formaat");
  const p = PLC[place] || PLC.Mol, w = f.weatherreport || {};
  let best = null, bd = 1e9;
  for (const s of ((j.actual && j.actual.stationmeasurements) || [])) {
    if (typeof s.temperature !== "number" || typeof s.lat !== "number") continue;
    const d = Math.hypot(s.lat - p[0], (s.lon - p[1]) * Math.cos(p[0] * Math.PI / 180));
    if (d < bd) { bd = d; best = s; }
  }
  const nu = best ? { station: best.stationname, temp: best.temperature, omschr: best.weatherdescription || "" } : null;
  const dagen = (f.fivedayforecast || []).map((d) => ({ day: d.day, tmin: d.mintemperature ?? d.mintemperatureMin ?? null, tmax: d.maxtemperature ?? d.maxtemperatureMax ?? null, regen: d.rainChance ?? null, zon: d.sunChance ?? null, omschr: d.weatherdescription || "", mmmin: d.mmRainMin ?? null, mmmax: d.mmRainMax ?? null, wind: d.wind ?? null }));
  return { bron: "Buienradar", nu, rapport: { title: strip(w.title), summary: strip(w.summary), text: strip(w.text) }, dagen };
}

// Onthoudt (zolang de worker warm is) welk model werkt en welke denkinstelling geaccepteerd wordt.
const MEM = { good: null, noThink: new Set() };

function thinkCfg(m) {
  return m.startsWith("gemini-2.5") ? { thinkingBudget: 0 } : { thinkingLevel: "minimal" };
}

async function call(env, m, prompt, think, images) {
  const gen = { temperature: 0.4, maxOutputTokens: 2500 };
  if (think) gen.thinkingConfig = thinkCfg(m);
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, {
    method: "POST",
    headers: { "x-goog-api-key": env.GEMINI_API_KEY, "content-type": "application/json" },
    body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: prompt }, ...(images || []).map((i) => ({ inlineData: { mimeType: i.mime, data: i.data } }))] }], generationConfig: gen }),
  });
  const j = await r.json();
  if (!r.ok) { const e = new Error((j.error && j.error.message) || "status " + r.status); e.status = r.status; throw e; }
  const parts = (((j.candidates || [])[0] || {}).content || {}).parts || [];
  const text = parts.map((p) => p.text || "").join("");
  if (!text) throw new Error("leeg antwoord");
  return text;
}

// Chat via Google Gemini (gratis niveau). Zonder GEMINI_API_KEY valt alles terug op index.js.
async function gemini(env, prompt, images) {
  if (typeof prompt !== "string" || !prompt || prompt.length > 60000) throw new Error("ongeldige vraag");
  const list = [MEM.good, env.GEMINI_MODEL, "gemini-3.5-flash-lite", "gemini-3.5-flash", "gemini-2.5-flash"].filter(Boolean);
  const models = [...new Set(list)];
  const errs = [];
  for (const m of models) {
    try {
      let text;
      if (!MEM.noThink.has(m)) {
        try { text = await call(env, m, prompt, true, images); }
        catch (e) {
          if (e.status === 400) { MEM.noThink.add(m); text = await call(env, m, prompt, false, images); }
          else throw e;
        }
      } else text = await call(env, m, prompt, false, images);
      MEM.good = m;
      return { text, model: m };
    } catch (e) { if (MEM.good === m) MEM.good = null; errs.push(m + ": " + String((e && e.message) || e).slice(0, 160)); }
  }
  throw new Error("Gemini faalde. " + errs.join(" | "));
}

export default {
  async fetch(req, env, ctx) {
    const u = new URL(req.url);
    if (u.pathname === "/api/status") {
      const r = await base.fetch(req, env, ctx);
      const j = await r.json();
      j.geminiKey = !!env.GEMINI_API_KEY;
      j.versie = VERSIE;
      j.model = MEM.good;
      return J(j);
    }
    if (u.pathname === "/api/weer") {
      if (!env.DEXTRA_PIN) return J({ error: "DEXTRA_PIN ontbreekt in Cloudflare" }, 503);
      if (req.headers.get("x-pin") !== env.DEXTRA_PIN) return J({ error: "PIN onjuist" }, 401);
      try { return J(await weer2(u.searchParams.get("place") || "Mol")); } catch (e) { return J({ error: String((e && e.message) || e) }, 502); }
    }
    if (env.GEMINI_API_KEY && u.pathname === "/api/chat" && req.method === "POST") {
      if (!env.DEXTRA_PIN) return J({ error: "DEXTRA_PIN ontbreekt in Cloudflare" }, 503);
      if (req.headers.get("x-pin") !== env.DEXTRA_PIN) return J({ error: "PIN onjuist" }, 401);
      try {
        const b = await req.json();
        const t0 = Date.now();
        const imgs = (Array.isArray(b.images) ? b.images : []).slice(0, 4).filter((i) => i && /^image\/(jpeg|png|webp|gif)$/.test(i.mime) && typeof i.data === "string" && i.data.length < 5000000);
        const r = await gemini(env, b.prompt, imgs);
        return J({ text: r.text, model: r.model, ms: Date.now() - t0 });
      } catch (e) {
        return J({ error: String((e && e.message) || e) }, 502);
      }
    }
    return base.fetch(req, env, ctx);
  },
};
