import base, { nieuws } from "./index.js";
import { handlePush, tick } from "./push.js";
import { mailList, mailRead, mailPart, mailAccounts } from "./mail.js";

const VERSIE = "2026-12-10f";
const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });

const PLC = { Mol: [51.19, 5.11], Geel: [51.16, 4.99], Hulshout: [51.06, 4.79] };
const strip = (s) => (s || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
async function bfeed(place) {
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
  return { nu, rapport: { title: strip(w.title), summary: strip(w.summary), text: strip(w.text) }, dagen };
}

// ---- Weer-agent: Buienradar (radar + 5 dagen), Open-Meteo (5 modellen) en MET Norway worden samengevoegd tot een uur-per-uur consensus.
const BRU = (d) => d.toLocaleString("sv-SE", { timeZone: "Europe/Brussels" }).replace(" ", "T").slice(0, 16);
const hk = (s) => s.slice(0, 13);
const med = (a) => { const v = a.filter((x) => typeof x === "number" && !isNaN(x)).sort((x, y) => x - y); if (!v.length) return null; const q = v.length >> 1; return v.length % 2 ? v[q] : (v[q - 1] + v[q]) / 2; };
const UA = "Better-Dextra/1.0 (github.com/carlogregoryplees-ops/Better-Dextra)";
async function jget(url, ttl, ms) {
  const c = new AbortController(), tm = setTimeout(() => c.abort(), ms || 8000);
  try {
    const r = await fetch(url, { headers: { "user-agent": UA }, signal: c.signal, cf: { cacheTtl: ttl || 300, cacheEverything: true } });
    if (!r.ok) throw new Error("status " + r.status);
    return r;
  } finally { clearTimeout(tm); }
}
const OMM = ["knmi_seamless", "icon_seamless", "meteofrance_seamless", "ecmwf_ifs025", "ukmo_seamless"];
async function omHours(p) {
  const j = await (await jget(`https://api.open-meteo.com/v1/forecast?latitude=${p[0]}&longitude=${p[1]}&hourly=temperature_2m,precipitation,wind_speed_10m&models=${OMM.join(",")}&timezone=Europe%2FBrussels&forecast_days=3`)).json();
  const h = j.hourly;
  if (!h || !h.time) throw new Error("onverwacht formaat");
  const out = {}; let n = 0;
  for (const m of OMM) {
    const T = h["temperature_2m_" + m], P = h["precipitation_" + m], W = h["wind_speed_10m_" + m];
    if (!P || !P.some((x) => typeof x === "number")) continue;
    n++;
    h.time.forEach((tm, i) => {
      const o = (out[hk(tm)] = out[hk(tm)] || { t: [], mm: [], w: [] });
      if (T && typeof T[i] === "number") o.t.push(T[i]);
      if (W && typeof W[i] === "number") o.w.push(W[i]);
      // Open-Meteo geeft de neerslag van het voorgaande uur: die van het volgende tijdstip hoort bij het uur dat nu begint.
      if (typeof P[i + 1] === "number") o.mm.push(P[i + 1]);
    });
  }
  if (!n) throw new Error("geen modeldata");
  return { hours: out, n };
}
async function metHours(p) {
  const j = await (await jget(`https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${p[0].toFixed(4)}&lon=${p[1].toFixed(4)}`)).json();
  const ts = j.properties && j.properties.timeseries;
  if (!ts) throw new Error("onverwacht formaat");
  const out = {};
  for (const e of ts) {
    const d = e.data || {}, n1 = d.next_1_hours;
    if (!n1 || !n1.details) continue;
    const ins = (d.instant && d.instant.details) || {};
    out[hk(BRU(new Date(e.time)))] = { t: ins.air_temperature, mm: n1.details.precipitation_amount, w: typeof ins.wind_speed === "number" ? ins.wind_speed * 3.6 : null };
  }
  if (!Object.keys(out).length) throw new Error("geen uurdata");
  return out;
}
const add5 = (tm) => { const x = (+tm.slice(0, 2)) * 60 + (+tm.slice(3, 5)) + 5; return String(Math.floor(x / 60) % 24).padStart(2, "0") + ":" + String(x % 60).padStart(2, "0"); };
async function radarHours(p) {
  const tx = await (await jget(`https://gpsgadget.buienradar.nl/data/raintext?lat=${p[0]}&lon=${p[1]}`, 120, 6000)).text();
  const rows = tx.trim().split(/\r?\n/).map((l) => { const [v, tm] = l.split("|"); const n = parseInt(v, 10); return { tm: (tm || "").trim(), mm: n > 0 ? Math.pow(10, (n - 109) / 32) : 0 }; }).filter((x) => /^\d\d:\d\d$/.test(x.tm));
  if (!rows.length) throw new Error("geen radardata");
  let day = BRU(new Date()).slice(0, 10), prev = "";
  const out = {};
  for (const r of rows) {
    if (prev && r.tm < prev) day = new Date(Date.parse(day + "T12:00:00Z") + 864e5).toISOString().slice(0, 10);
    prev = r.tm;
    const k = day + "T" + r.tm.slice(0, 2), o = (out[k] = out[k] || { sum: 0, n: 0, first: null, last: null });
    o.sum += r.mm; o.n++;
    if (r.mm >= 0.1) { if (!o.first) o.first = r.tm; o.last = r.tm; }
  }
  return out;
}
async function weer2(place) {
  const p = PLC[place] || PLC.Mol, today = BRU(new Date()).slice(0, 10);
  const [bu, rd, om, mt] = await Promise.allSettled([bfeed(place), radarHours(p), omHours(p), metHours(p)]);
  if (bu.status !== "fulfilled" && om.status !== "fulfilled" && mt.status !== "fulfilled") throw new Error("geen weerbron bereikbaar: " + [bu, om, mt].map((r) => r.reason && r.reason.message).filter(Boolean).join("; "));
  const B = bu.status === "fulfilled" ? bu.value : { nu: null, rapport: { title: "", summary: "", text: "" }, dagen: [] };
  const R = rd.status === "fulfilled" ? rd.value : {}, O = om.status === "fulfilled" ? om.value : { hours: {}, n: 0 }, M = mt.status === "fulfilled" ? mt.value : {};
  const uren = [];
  for (let i = 0; i < 36; i++) {
    const k = hk(BRU(new Date(Date.now() + i * 36e5))), o = O.hours[k] || { t: [], mm: [], w: [] }, m = M[k], r = R[k];
    const src = o.mm.slice(), temps = o.t.slice(), winds = o.w.slice();
    if (m && typeof m.mm === "number") src.push(m.mm);
    if (m && typeof m.t === "number") temps.push(m.t);
    if (m && typeof m.w === "number") winds.push(m.w);
    const radar = !!(r && r.n >= 6);
    if (!src.length && !radar) continue;
    let mm = med(src), share = src.length ? src.filter((x) => x >= 0.1).length / src.length : 0, eens = src.filter((x) => x >= 0.1).length + "/" + src.length;
    if (radar) { mm = r.sum / r.n; share = mm >= 0.1 ? 1 : 0; eens = "radar"; }
    const wet = share >= 0.5, tp = med(temps), wd = med(winds);
    uren.push({ k, dag: k.slice(0, 10) === today ? "vandaag" : "morgen", time: k.slice(11, 13) + ":00", temp: tp == null ? null : Math.round(tp * 10) / 10, mm: wet ? Math.max(0.1, Math.round((mm || 0) * 10) / 10) : 0, wet, kans: Math.round(share * 100), eens, n: src.length, w: wd == null ? null : Math.round(wd), bron: radar ? "radar" : "modellen", rv: radar ? r.first : null, rt: radar && r.last ? add5(r.last) : null });
  }
  const nextH = (tm) => String((+tm.slice(0, 2) + 1) % 24).padStart(2, "0") + ":00";
  const ven = []; let cur = null;
  uren.slice(0, 24).forEach((u, i) => {
    if (!u.wet) { cur = null; return; }
    if (!cur) { cur = { dag: u.dag, van: i === 0 ? "nu" : (u.rv || u.time), tot: "", mm: 0, kans: [] }; ven.push(cur); }
    cur.mm += u.mm; cur.kans.push(u.kans); cur.tot = u.rt || nextH(u.time);
  });
  const vensters = ven.map((v) => ({ dag: v.dag, van: v.van, tot: v.tot, mm: Math.round(v.mm * 10) / 10, kans: Math.round(v.kans.reduce((a, b) => a + b, 0) / v.kans.length) }));
  const nb = O.n + (Object.keys(M).length ? 1 : 0) + (Object.keys(R).length ? 1 : 0), f1 = (x) => String(x).replace(".", ",");
  const samenvatting = !uren.length ? "Geen uurdata beschikbaar." : !vensters.length ? "Droog de komende 24 uur volgens " + nb + " bronnen." : "Regen: " + vensters.slice(0, 3).map((v) => (v.dag === "morgen" ? "morgen " : "") + (v.van === "nu" ? "nu tot " : "van " + v.van + " tot ") + v.tot + " (" + f1(v.mm) + " mm, " + v.kans + "% van de bronnen eens)").join("; ") + ".";
  return {
    bron: "Buienradar, Open-Meteo, MET Norway", nu: B.nu, rapport: B.rapport, dagen: B.dagen,
    uren: uren.map(({ rv, rt, ...u }) => u), venster: vensters, samenvatting,
    bronnen: [{ naam: "Buienradar", ok: bu.status === "fulfilled" || rd.status === "fulfilled" }, { naam: "Open-Meteo", ok: om.status === "fulfilled", n: O.n }, { naam: "MET Norway", ok: mt.status === "fulfilled" }],
    at: Date.now(),
  };
}

// Neerslag per 5 minuten voor de komende twee uur (Buienradar), voor de regenmelding.
async function rainSoon(place) {
  const p = PLC[place] || PLC.Mol;
  const tx = await (await jget(`https://gpsgadget.buienradar.nl/data/raintext?lat=${p[0]}&lon=${p[1]}`, 60, 6000)).text();
  const rows = tx.trim().split(/\r?\n/).map((l) => { const [v, tm] = l.split("|"); const n = parseInt(v, 10); return { tm: (tm || "").trim(), mm: n > 0 ? Math.pow(10, (n - 109) / 32) : 0 }; }).filter((x) => /^\d\d:\d\d$/.test(x.tm));
  if (!rows.length) throw new Error("geen radardata");
  return rows;
}

// Onthoudt (zolang de worker warm is) welk model werkt en welke denkinstelling geaccepteerd wordt.
const MEM = { good: null, noThink: new Set(), skip: {} };

function thinkCfg(m, deep) {
  // deep: uitlezen van documenten, nauwkeurigheid gaat voor snelheid.
  if (m.startsWith("gemini-2.5")) return { thinkingBudget: deep ? 8192 : 1024 };
  return { thinkingLevel: deep ? "high" : "low" };
}

async function call(env, m, prompt, think, images, opt) {
  opt = opt || {};
  const gen = { temperature: opt.temp != null ? opt.temp : 0.4, maxOutputTokens: opt.max || 4000 };
  if (opt.json) gen.responseMimeType = "application/json";
  if (think) gen.thinkingConfig = thinkCfg(m, opt.deep);
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, {
    method: "POST",
    headers: { "x-goog-api-key": env.GEMINI_API_KEY, "content-type": "application/json" },
    body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: prompt }, ...(images || []).map((i) => ({ inlineData: { mimeType: i.mime, data: i.data } }))] }], generationConfig: gen }),
  });
  const j = await r.json();
  if (!r.ok) { const e = new Error((j.error && j.error.message) || "status " + r.status); e.status = r.status; throw e; }
  const cand = (j.candidates || [])[0] || {};
  const parts = (cand.content || {}).parts || [];
  const text = parts.filter((p) => !p.thought).map((p) => p.text || "").join("");
  if (!text) throw new Error("leeg antwoord" + (cand.finishReason ? " (" + cand.finishReason + ")" : ""));
  // Afgekapt antwoord bij een uitleesopdracht: liever een fout (de app probeert opnieuw met minder pagina's) dan een halve lijst.
  if (opt.json && cand.finishReason === "MAX_TOKENS") throw new Error("antwoord afgekapt (MAX_TOKENS)");
  return text;
}

// ---- Web-zoeken: Gemini met Google Search grounding. Op het gratis niveau werkt dat met de 2.5-modellen, niet met 3.x.
function jsonObj(t) {
  const s = String(t || "").replace(/```json|```/g, "");
  const a = s.indexOf("{"), b = s.lastIndexOf("}");
  if (a < 0 || b <= a) return null;
  try { return JSON.parse(s.slice(a, b + 1)); } catch (e) { return null; }
}
function wantSearch(t) {
  const o = jsonObj(t);
  return o && typeof o.search === "string" && o.search.trim() ? o.search.trim().slice(0, 200) : "";
}
async function grounded(env, prompt, q, images) {
  const extra = `\n\nLIVE WEB SEARCH: search Google for: "${q}". Base every current fact on the search results, give concrete details (dates, numbers, names) and never invent anything the results do not say. If the results do not answer the question, say so. Respond ONLY with the JSON format described above ({"reply":string,"actions":[...]}), without a "search" field.`;
  const models = [...new Set([env.GEMINI_SEARCH_MODEL, "gemini-2.5-flash", "gemini-2.5-flash-lite"].filter(Boolean))];
  const errs = [];
  for (const m of models) {
    try {
      const gen = { temperature: 0.3, maxOutputTokens: 4000 };
      if (m.startsWith("gemini-2.5")) gen.thinkingConfig = { thinkingBudget: 0 };
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, {
        method: "POST",
        headers: { "x-goog-api-key": env.GEMINI_API_KEY, "content-type": "application/json" },
        body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: prompt + extra }, ...(images || []).map((i) => ({ inlineData: { mimeType: i.mime, data: i.data } }))] }], tools: [{ google_search: {} }], generationConfig: gen }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error((j.error && j.error.message) || "status " + r.status);
      const c = (j.candidates || [])[0] || {};
      const text = ((c.content || {}).parts || []).map((p) => p.text || "").join("");
      if (!text) throw new Error("leeg antwoord");
      const seen = new Set(), sources = [];
      for (const g of ((c.groundingMetadata || {}).groundingChunks || [])) {
        const w = g.web; if (!w || !w.uri || seen.has(w.title || w.uri)) continue;
        seen.add(w.title || w.uri); sources.push({ title: w.title || "bron", url: w.uri });
      }
      const o = jsonObj(text);
      const out = o && typeof o.reply === "string" ? JSON.stringify({ reply: o.reply, actions: Array.isArray(o.actions) ? o.actions : [] }) : JSON.stringify({ reply: text.trim(), actions: [] });
      return { text: out, model: m + " + Google Search", sources: sources.slice(0, 6) };
    } catch (e) { errs.push(m + ": " + String((e && e.message) || e).slice(0, 160)); }
  }
  throw new Error(errs.join(" | "));
}

// Bijlagen voor Gemini: maximaal 4 foto's en 4 PDF's, samen onder 18 MB (Gemini aanvaardt tot 20 MB per vraag).
function attachments(list) {
  const out = []; let tot = 0, nImg = 0, nPdf = 0;
  for (const i of (Array.isArray(list) ? list : [])) {
    if (!i || typeof i.data !== "string" || !i.data) continue;
    const img = /^image\/(jpeg|png|webp|gif)$/.test(i.mime), pdf = i.mime === "application/pdf";
    if (!img && !pdf) continue;
    if ((img && nImg >= 4) || (pdf && nPdf >= 4)) continue;
    if (tot + i.data.length > 18000000) throw new Error("bijlagen te groot (samen meer dan 18 MB)");
    tot += i.data.length; img ? nImg++ : nPdf++;
    out.push({ mime: i.mime, data: i.data });
  }
  return out;
}

// Chat via Google Gemini (gratis niveau). Zonder GEMINI_API_KEY valt alles terug op index.js.
async function gemini(env, prompt, images, opt) {
  if (typeof prompt !== "string" || !prompt || prompt.length > 250000) throw new Error("ongeldige vraag");
  // Altijd eerst het beste model; een model dat net faalde (bv. daglimiet) wordt 10 minuten overgeslagen.
  const all = [env.GEMINI_MODEL, "gemini-3.5-flash", "gemini-3.5-flash-lite", "gemini-2.5-flash"].filter(Boolean);
  const list = all.filter((m) => !(MEM.skip[m] > Date.now())).concat(all);
  const models = [...new Set(list)];
  const errs = [];
  for (const m of models) {
    try {
      let text;
      if (!MEM.noThink.has(m)) {
        try { text = await call(env, m, prompt, true, images, opt); }
        catch (e) {
          if (e.status === 400) { MEM.noThink.add(m); text = await call(env, m, prompt, false, images, opt); }
          else throw e;
        }
      } else text = await call(env, m, prompt, false, images, opt);
      MEM.good = m;
      return { text, model: m };
    } catch (e) { if (MEM.good === m) MEM.good = null; if (!/MAX_TOKENS/.test(String(e && e.message))) MEM.skip[m] = Date.now() + 600000; errs.push(m + ": " + String((e && e.message) || e).slice(0, 160)); }
  }
  throw new Error("Gemini faalde. " + errs.join(" | "));
}


const brusselsHour = () => +new Date().toLocaleString("en-GB", { hour: "2-digit", hour12: false, timeZone: "Europe/Brussels" });
const brusselsDate = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Brussels" });

// Haalt artikels op, laat Gemini samenvatten (alleen op basis van die artikels) en bewaart alles in KV.
async function articleText(url) {
  try {
    const r = await fetch(url, { headers: { "user-agent": "Mozilla/5.0 Better-Dextra" }, cf: { cacheTtl: 3600, cacheEverything: true } });
    if (!r.ok) return "";
    const h = (await r.text()).slice(0, 120000);
    const ps = [...h.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)].map((m) => strip(m[1]).replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&nbsp;/g, " ")).filter((t) => t.length > 60);
    return ps.join(" ").slice(0, 3500);
  } catch (e) { return ""; }
}

// Kiest 5 artikels (om beurten uit elke bron), leest de tekst, en laat Gemini per artikel een samenvatting en 3 begrippen maken.
async function buildNews(env) {
  const n = await nieuws();
  const bySrc = {};
  for (const i of n.items) (bySrc[i.source] = bySrc[i.source] || []).push(i);
  const lists = Object.values(bySrc), chosen = [];
  for (let k = 0; chosen.length < 5 && k < 5; k++) for (const l of lists) if (l[k] && chosen.length < 5) chosen.push(l[k]);
  const texts = await Promise.all(chosen.map((i) => articleText(i.url)));
  let ai = [];
  if (env.GEMINI_API_KEY) {
    try {
      const p = `Je krijgt economische nieuwsartikels als JSON-lijst met id, title en tekst. Geef ALLEEN een JSON-lijst terug, voor elk artikel precies één object: [{"id": number, "summary": string, "words": [{"word": string, "explanation": string}, {"word": string, "explanation": string}, {"word": string, "explanation": string}]}]. Regels: schrijf per artikel een samenvatting van 3 tot 4 zinnen in het Nederlands, alleen op basis van de tekst van dat artikel. Kies per artikel precies 3 moeilijke economische begrippen die bij dat artikel horen (bijvoorbeeld levensduurte, spilindex, ECB-rente) en leg elk begrip uit in één korte zin. Verzin geen feiten of cijfers die niet in de tekst staan. Artikels: ` + JSON.stringify(chosen.map((i, k) => ({ id: k, title: i.title, tekst: texts[k] || i.summary })));
      const r = await gemini(env, p, []);
      const t = r.text;
      const j = JSON.parse(t.slice(t.indexOf("["), t.lastIndexOf("]") + 1));
      if (Array.isArray(j)) ai = j;
    } catch (e) { /* artikels blijven bruikbaar zonder samenvatting */ }
  }
  const items = chosen.map((i, k) => {
    const a = ai.find((x) => x && x.id === k) || {};
    return { ...i, teaser: i.summary, summary: typeof a.summary === "string" ? a.summary : "", words: Array.isArray(a.words) ? a.words.slice(0, 3).filter((w) => w && w.word) : [] };
  });
  const out = { items, summary: "", words: [], bronnen: n.bronnen, at: Date.now(), datum: brusselsDate() };
  if (env.STATE) await env.STATE.put("news", JSON.stringify(out));
  return out;
}

async function newsJob(env) {
  const hr = brusselsHour();
  if (hr < 6 || hr > 8 || !env.STATE) return;
  const s = await env.STATE.get("news");
  let d = "";
  try { d = s ? JSON.parse(s).datum : ""; } catch (e) { /* opnieuw bouwen */ }
  if (d !== brusselsDate()) await buildNews(env);
}

export default {
  // Cron draait om de 5 minuten. Tussen 06:00 en 09:00 (Belgische tijd) wordt het nieuws van vandaag eenmalig gebouwd, en elke run kijkt of er een heads-up verstuurd moet worden.
  async scheduled(event, env, ctx) {
    ctx.waitUntil(Promise.all([newsJob(env).catch(() => {}), tick(env, weer2, rainSoon).catch(() => {})]));
  },
  async fetch(req, env, ctx) {
    const u = new URL(req.url);
    if (u.pathname.startsWith("/api/push/") || u.pathname === "/api/hu") return handlePush(req, env, u, weer2);
    if (u.pathname === "/api/status") {
      const r = await base.fetch(req, env, ctx);
      const j = await r.json();
      j.geminiKey = !!env.GEMINI_API_KEY;
      j.mail = mailAccounts(env);
      j.versie = VERSIE;
      j.model = MEM.good;
      return J(j);
    }
    if (u.pathname === "/api/nieuws") {
      if (!env.DEXTRA_PIN) return J({ error: "DEXTRA_PIN ontbreekt in Cloudflare" }, 503);
      if (req.headers.get("x-pin") !== env.DEXTRA_PIN) return J({ error: "PIN onjuist" }, 401);
      try {
        let out = null;
        if (env.STATE && u.searchParams.get("live") !== "1") {
          const s = await env.STATE.get("news");
          if (s) { out = JSON.parse(s); if (out.datum !== brusselsDate()) out = null; }
        }
        if (!out) out = await buildNews(env);
        return J(out);
      } catch (e) { return J({ error: String((e && e.message) || e) }, 502); }
    }
    if (u.pathname === "/api/mail" || u.pathname === "/api/mail/read" || u.pathname === "/api/mail/part") {
      if (!env.DEXTRA_PIN) return J({ error: "DEXTRA_PIN ontbreekt in Cloudflare" }, 503);
      if (req.headers.get("x-pin") !== env.DEXTRA_PIN) return J({ error: "PIN onjuist" }, 401);
      try {
        if (u.pathname === "/api/mail/part") {
          // Bijlage als bestand. Gevaarlijke soorten (html, svg, xml) worden altijd als gewone download gegeven.
          const p = await mailPart(env, u.searchParams.get("acc"), u.searchParams.get("uid"), u.searchParams.get("part"));
          const safe = /^(image\/(jpeg|png|gif|webp|heic|heif|bmp)|application\/pdf|text\/plain|text\/calendar|audio\/[\w.+-]+|video\/[\w.+-]+)$/.test(p.type);
          return new Response(p.bytes, { headers: {
            "content-type": safe ? p.type : "application/octet-stream",
            "content-disposition": "attachment; filename*=UTF-8''" + encodeURIComponent(p.naam),
            "x-content-type-options": "nosniff", "content-security-policy": "sandbox", "cache-control": "private, max-age=3600",
          } });
        }
        if (u.pathname === "/api/mail/read") return J(await mailRead(env, u.searchParams.get("acc"), u.searchParams.get("uid")));
        if (env.STATE && u.searchParams.get("live") !== "1") {
          const c = await env.STATE.get("mailcache");
          if (c) { const o = JSON.parse(c); if (Date.now() - o.at < 180000) return J(o); }
        }
        const out = { ...(await mailList(env, 20)), at: Date.now() };
        if (env.STATE && out.items.length) await env.STATE.put("mailcache", JSON.stringify(out));
        return J(out);
      } catch (e) { return J({ error: String((e && e.message) || e) }, 502); }
    }
    if (u.pathname === "/api/weer") {
      if (!env.DEXTRA_PIN) return J({ error: "DEXTRA_PIN ontbreekt in Cloudflare" }, 503);
      if (req.headers.get("x-pin") !== env.DEXTRA_PIN) return J({ error: "PIN onjuist" }, 401);
      try { return J(await weer2(u.searchParams.get("place") || "Mol")); } catch (e) { return J({ error: String((e && e.message) || e) }, 502); }
    }
    // Uitlezen van documenten (één stuk van een PDF per keer). Antwoord is altijd JSON; geen webzoeken.
    if (env.GEMINI_API_KEY && u.pathname === "/api/doc" && req.method === "POST") {
      if (!env.DEXTRA_PIN) return J({ error: "DEXTRA_PIN ontbreekt in Cloudflare" }, 503);
      if (req.headers.get("x-pin") !== env.DEXTRA_PIN) return J({ error: "PIN onjuist" }, 401);
      try {
        const b = await req.json();
        const t0 = Date.now();
        const files = attachments(b.files);
        const max = Math.min(Math.max(parseInt(b.max, 10) || 16000, 1000), 32000) + 8192; // + ruimte voor het nadenken
        const r = await gemini(env, b.prompt, files, { json: true, max, temp: 0.1, deep: true });
        return J({ text: r.text, model: r.model, ms: Date.now() - t0 });
      } catch (e) { return J({ error: String((e && e.message) || e) }, 502); }
    }
    if (env.GEMINI_API_KEY && u.pathname === "/api/chat" && req.method === "POST") {
      if (!env.DEXTRA_PIN) return J({ error: "DEXTRA_PIN ontbreekt in Cloudflare" }, 503);
      if (req.headers.get("x-pin") !== env.DEXTRA_PIN) return J({ error: "PIN onjuist" }, 401);
      try {
        const b = await req.json();
        const t0 = Date.now();
        const imgs = attachments(b.images);
        const r = await gemini(env, b.prompt, imgs);
        const q = wantSearch(r.text);
        if (!q) return J({ text: r.text, model: r.model, ms: Date.now() - t0 });
        try {
          const g = await grounded(env, b.prompt, q, imgs);
          return J({ text: g.text, model: g.model, sources: g.sources, searched: q, ms: Date.now() - t0 });
        } catch (e) {
          // Zoeken lukt niet (bv. daglimiet van het gratis niveau): antwoord uit eigen kennis, met eerlijke melding.
          const p2 = b.prompt + `\n\nA live web search for "${q}" was needed but is unavailable right now (${String((e && e.message) || e).slice(0, 120)}). Do NOT return a "search" field. Answer from your general knowledge where that is reliable, and say clearly in the reply that you could not check current online sources just now. Never present guesses about recent events, prices or results as facts.`;
          const r2 = await gemini(env, p2, imgs);
          return J({ text: r2.text, model: r2.model, searched: q, searchError: true, ms: Date.now() - t0 });
        }
      } catch (e) {
        return J({ error: String((e && e.message) || e) }, 502);
      }
    }
    return base.fetch(req, env, ctx);
  },
};
