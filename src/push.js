// Meldingen via Web Push. De push zelf heeft geen inhoud: de service worker haalt de tekst op via /api/hu.
const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
const enc = new TextEncoder();
const b64u = (buf) => { let s = ""; for (const x of new Uint8Array(buf)) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
async function sha32(s) { const h = await crypto.subtle.digest("SHA-256", enc.encode(s)); return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 32); }

// VAPID-sleutels worden bij het eerste gebruik gemaakt en in KV bewaard, niet in de code.
async function vapid(env) {
  const raw = await env.STATE.get("vapid");
  if (raw) return JSON.parse(raw);
  const kp = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  const o = { pub: b64u(await crypto.subtle.exportKey("raw", kp.publicKey)), jwk: await crypto.subtle.exportKey("jwk", kp.privateKey) };
  await env.STATE.put("vapid", JSON.stringify(o));
  return o;
}
async function jwtFor(o, aud, sub) {
  const e = (x) => b64u(enc.encode(JSON.stringify(x)));
  const h = e({ typ: "JWT", alg: "ES256" }), p = e({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub });
  const key = await crypto.subtle.importKey("jwk", o.jwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, enc.encode(h + "." + p));
  return h + "." + p + "." + b64u(sig);
}
async function loadPush(env) { const s = await env.STATE.get("push"); return s ? JSON.parse(s) : { subs: [], origin: "" }; }
const unb64u = (s) => { s = s.replace(/-/g, "+").replace(/_/g, "/"); s += "=".repeat((4 - (s.length % 4)) % 4); const r = atob(s), o = new Uint8Array(r.length); for (let i = 0; i < r.length; i++) o[i] = r.charCodeAt(i); return o; };
const concat = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };
async function hkdf(salt, ikm, info, len) { const k = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]); return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, k, len * 8)); }
// Versleutelt de inhoud volgens RFC 8291 (aes128gcm), zodat de melding zelf de tekst meeneemt.
export async function encryptPayload(p256dh, auth, text) {
  const ua = unb64u(p256dh), au = unb64u(auth);
  const kp = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const as = new Uint8Array(await crypto.subtle.exportKey("raw", kp.publicKey));
  const uaKey = await crypto.subtle.importKey("raw", ua, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const ecdh = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: uaKey }, kp.privateKey, 256));
  const ikm = await hkdf(au, ecdh, concat(enc.encode("WebPush: info\0"), ua, as), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, enc.encode("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdf(salt, ikm, enc.encode("Content-Encoding: nonce\0"), 12);
  const ck = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, ck, concat(enc.encode(text), new Uint8Array([2]))));
  const hdr = new Uint8Array(21); hdr.set(salt, 0); new DataView(hdr.buffer).setUint32(16, 4096); hdr[20] = as.length;
  return concat(hdr, as, ct);
}
async function sendTo(env, push, s, payload, ttl) {
  const o = await vapid(env);
  const jwt = await jwtFor(o, new URL(s.endpoint).origin, push.origin || "https://better-dextra.workers.dev");
  const headers = { TTL: String(ttl || 7200), Urgency: "high", Authorization: "vapid t=" + jwt + ", k=" + o.pub };
  let body = "";
  if (s.p256dh && s.auth) { body = await encryptPayload(s.p256dh, s.auth, JSON.stringify(payload)); headers["Content-Encoding"] = "aes128gcm"; headers["Content-Type"] = "application/octet-stream"; }
  return fetch(s.endpoint, { method: "POST", headers, body });
}
// Kleine logboek in KV: wanneer de server voor het laatst keek en wat de pushdienst antwoordde. Het logboek mag het sturen nooit blokkeren.
async function logDiag(env, fn) {
  try { const raw = await env.STATE.get("pushdiag"), d = raw ? JSON.parse(raw) : { sent: [] }; if (fn(d) !== false) await env.STATE.put("pushdiag", JSON.stringify(d)); } catch (e) { /* negeren */ }
}
// Geeft per abonnement de status van de pushdienst terug, zodat een weigering zichtbaar wordt.
export async function notify(env, body, tag, opt) {
  const push = await loadPush(env), keep = [], out = [], o = opt || {};
  const payload = { title: o.title || "Dextra", body, tag: tag || "d" + Date.now(), url: o.url || "/" };
  for (const s of push.subs) {
    if (!(s.p256dh && s.auth)) await env.STATE.put("hu:" + s.id, JSON.stringify(payload), { expirationTtl: 3600 });
    let dead = false;
    try {
      const r = await sendTo(env, push, s, payload, o.ttl);
      let t = ""; if (r.status >= 300) { try { t = (await r.text()).slice(0, 160); } catch (e) { /* geen tekst */ } }
      out.push({ s: r.status, t, enc: !!(s.p256dh && s.auth) });
      if (r.status === 404 || r.status === 410) dead = true;
    } catch (e) { out.push({ s: 0, t: String((e && e.message) || e) }); }
    if (!dead) keep.push(s);
  }
  if (keep.length !== push.subs.length) { push.subs = keep; await env.STATE.put("push", JSON.stringify(push)); }
  await logDiag(env, (d) => { d.sent = [{ at: Date.now(), tag: payload.tag, codes: out.map((x) => x.s) }, ...(d.sent || [])].slice(0, 12); });
  return out;
}

export async function handlePush(req, env, u, weerFn) {
  if (!env.STATE) return J({ error: "KV (STATE) ontbreekt" }, 503);
  if (u.pathname === "/api/hu") {
    const id = u.searchParams.get("e") || "";
    if (!/^[0-9a-f]{32}$/.test(id)) return J({ error: "ongeldig" }, 400);
    const m = await env.STATE.get("hu:" + id);
    return J(m ? JSON.parse(m) : {});
  }
  // De publieke VAPID-sleutel is geen geheim. Een verlopen abonnement wordt door de service worker zelf vervangen, zonder dat de app open hoeft: het oude eindpunt is het bewijs.
  if (u.pathname === "/api/push/pubkey") return J({ key: (await vapid(env)).pub });
  if (u.pathname === "/api/push/resub" && req.method === "POST") {
    try {
      const b = await req.json();
      if (typeof b.endpoint !== "string" || !/^https:\/\//.test(b.endpoint) || typeof b.old !== "string" || !b.old) return J({ error: "ongeldig" }, 400);
      const push = await loadPush(env), ex = push.subs.find((s) => s.endpoint === b.old);
      if (!ex) return J({ error: "onbekend" }, 404);
      const kk = b.keys && typeof b.keys.p256dh === "string" && typeof b.keys.auth === "string" ? { p256dh: b.keys.p256dh, auth: b.keys.auth } : null;
      ex.endpoint = b.endpoint; ex.id = await sha32(b.endpoint); ex.ts = Date.now(); if (kk) Object.assign(ex, kk);
      await env.STATE.put("push", JSON.stringify(push));
      return J({ ok: true });
    } catch (e) { return J({ error: "ongeldig" }, 400); }
  }
  if (!env.DEXTRA_PIN) return J({ error: "DEXTRA_PIN ontbreekt in Cloudflare" }, 503);
  if (req.headers.get("x-pin") !== env.DEXTRA_PIN) return J({ error: "PIN onjuist" }, 401);
  try {
    if (u.pathname === "/api/push/diag") { const push = await loadPush(env), raw = await env.STATE.get("pushdiag"), d = raw ? JSON.parse(raw) : {}; return J({ subs: push.subs.length, res: d.res || null, at: d.at || null, sent: d.sent || [] }); }
    if (u.pathname === "/api/push/key") return J({ key: (await vapid(env)).pub });
    if (u.pathname === "/api/push/sub" && req.method === "POST") {
      const b = await req.json();
      if (typeof b.endpoint !== "string" || !/^https:\/\//.test(b.endpoint)) return J({ error: "ongeldig abonnement" }, 400);
      const push = await loadPush(env);
      push.origin = u.origin;
      const kk = b.keys && typeof b.keys.p256dh === "string" && typeof b.keys.auth === "string" ? { p256dh: b.keys.p256dh, auth: b.keys.auth } : null, ex = push.subs.find((s) => s.endpoint === b.endpoint);
      if (ex) { if (kk) Object.assign(ex, kk); } else push.subs.push({ endpoint: b.endpoint, id: await sha32(b.endpoint), ts: Date.now(), ...(kk || {}) });
      push.subs = push.subs.slice(-5);
      await env.STATE.put("push", JSON.stringify(push));
      return J({ ok: true });
    }
    if (u.pathname === "/api/push/unsub" && req.method === "POST") {
      const b = await req.json(), push = await loadPush(env);
      push.subs = push.subs.filter((s) => s.endpoint !== b.endpoint);
      await env.STATE.put("push", JSON.stringify(push));
      return J({ ok: true });
    }
    if (u.pathname === "/api/push/test" && req.method === "POST") {
      const codes = await notify(env, "Testmelding. Dextra werkt.", "test" + Date.now(), {});
      return J({ ok: true, codes });
    }
    if (u.pathname === "/api/push/brief" && req.method === "POST") {
      const raw = await env.STATE.get("state");
      if (!raw) return J({ error: "nog geen gegevens opgeslagen" }, 409);
      let b = {}; try { b = await req.json(); } catch (e) { /* leeg */ }
      const eve = b && b.kind === "eve", st = JSON.parse(raw);
      const text = eve ? await briefingEve(st, nowBE(), weerFn) : await briefing(st, nowBE(), weerFn);
      const codes = await notify(env, text, "brieftest" + Date.now(), { url: "/?open=briefing", title: eve ? "Avondbriefing" : "Ochtendbriefing" });
      return J({ ok: true, text, codes });
    }
    return J({ error: "onbekend adres" }, 404);
  } catch (e) { return J({ error: String((e && e.message) || e) }, 502); }
}

// ---- Planning van de heads-ups (draait om de 30 minuten) ----
const DAYS = ["zondag", "maandag", "dinsdag", "woensdag", "donderdag", "vrijdag", "zaterdag"];
const HOL = [["2026-11-02", "2026-11-08"], ["2026-12-21", "2027-01-03"], ["2027-02-08", "2027-02-14"], ["2027-03-29", "2027-04-11"], ["2027-07-01", "2027-08-31"]];
const FD = [["2026-11-11", "2026-11-11"], ["2027-05-01", "2027-05-01"], ["2027-05-06", "2027-05-07"], ["2027-05-17", "2027-05-17"]];
const inR = (L, k) => L.some((r) => k >= r[0] && k <= r[1]);
const EXRX = /exam/i, TSRX = /toets|test|overhoring|proefwerk|exam/i;
const addDays = (d, n) => new Date(new Date(d + "T12:00:00Z").getTime() + n * 864e5).toISOString().slice(0, 10);
const diff = (a, b) => Math.round((new Date(a + "T12:00:00Z") - new Date(b + "T12:00:00Z")) / 864e5);
function nowBE() {
  const f = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Brussels", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  const p = Object.fromEntries(f.formatToParts(new Date()).map((x) => [x.type, x.value]));
  const date = p.year + "-" + p.month + "-" + p.day;
  return { date, min: +p.hour * 60 + +p.minute, dow: new Date(date + "T12:00:00Z").getUTCDay() };
}
function ups(st, today, days) {
  const lim = addDays(today, days), out = [];
  (st.events || []).forEach((e) => { if (e.date >= today && e.date <= lim && TSRX.test(e.title || "")) out.push({ t: e.title, date: e.date, k: EXRX.test(e.title) ? "ex" : "ts" }); });
  ((st.study && st.study.exams) || []).forEach((x) => { if (x.date >= today && x.date <= lim && !out.some((o) => o.date === x.date && (o.t || "").toLowerCase().includes(String(x.subj).toLowerCase()))) out.push({ t: "Examen " + x.subj, date: x.date, k: "ex" }); });
  (st.tasks || []).forEach((x) => { if (!x.done && x.due && x.due <= lim) out.push({ t: x.title, date: x.due, k: TSRX.test(x.title || "") ? (EXRX.test(x.title) ? "ex" : "ts") : "dl" }); });
  out.forEach((o) => { o.n = diff(o.date, today); });
  return out.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}
function modeOf(st, u) {
  if (st.mode && st.mode !== "auto") return st.mode;
  if (u.some((o) => o.k === "ex" && o.n >= 0)) return "serieus";
  if (u.some((o) => o.k === "ts" && o.n >= 0 && o.n <= 5)) return "coach";
  return "sarcastisch";
}
const median = (a) => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const MSG = {
  wake: (m, v) => (m === "serieus" ? "Goeiemorgen. Uw briefing staat klaar." : m === "coach" ? "Goeiemorgen. Klaar voor een goede dag?" : v ? "Al wakker? Het is vakantie, maar de dag loopt toch." : "Al wakker? De dag is al begonnen."),
  prep: (m, t, n) => (m === "serieus" ? `${t} over ${n} dagen. Hoever staat u?` : m === "coach" ? `${t} over ${n} dagen. Pak vandaag één onderdeel. Welk wordt het?` : `Al aan het voorbereiden voor ${t}? Nog ${n} dagen.`),
  eve: (m, t0) => { const t = t0.charAt(0).toLowerCase() + t0.slice(1); return m === "serieus" ? `Morgen ${t}. Tijd om af te ronden en op tijd te slapen.` : m === "coach" ? `Morgen ${t}. U bent klaar genoeg. Rond af en rust uit.` : `Morgen ${t}. Een laatste blik kan geen kwaad.`; },
  dl: (m, t, w) => { const b = w === "al" ? `${t} had al af moeten zijn.` : `${t} moet ${w} af.`; return m === "serieus" ? b : m === "coach" ? `${b} Eén stap vandaag is genoeg om te starten.` : `${b} Nog niets afgevinkt.`; },
  ideas: (m, c) => (c > 0 ? (m === "coach" ? `Het weekend. ${c} ideeën wachten op u. Kies wat Claude mag bouwen.` : `Het weekend. ${c} ideeën liggen te wachten. Kiest u wat Claude mag bouwen?`) : "Het weekend. Heeft u ideeën voor Dextra?"),
  ideasFri: (m, c) => (m === "coach" ? `Vrijdag. ${c} ideeën wachten op u. Kies wat Claude dit weekend mag bouwen.` : `Vrijdag. ${c} ideeën liggen te wachten. Kiest u wat Claude dit weekend mag bouwen?`),
  vac: () => "De vakantie is begonnen. Wat wilt u deze dagen doen of afwerken?",
};
export function plan(st, now) {
  const pn = st.pn || {}, on = (k) => pn[k] !== false;
  const free = now.dow === 0 || now.dow === 6 || inR(HOL, now.date) || inR(FD, now.date), vac = inR(HOL, now.date);
  const u = ups(st, now.date, 14), mode = modeOf(st, u), C = [];
  const win = (min, len) => now.min >= min && now.min <= min + len;
  (st.events || []).forEach((e) => {
    if (on("ev") && e.date === now.date && /^\d\d:\d\d$/.test(e.time || "")) { const s = +e.time.slice(0, 2) * 60 + +e.time.slice(3); if (win(s - 90, 60)) C.push({ k: "ev:" + e.title + e.time, p: 1, text: `${e.title} om ${e.time}.` }); }
  });
  if (on("prep") && pn.evb === false) u.filter((o) => o.k !== "dl" && o.n === 1).forEach((o) => { if (win(1170, 120)) C.push({ k: "eve:" + o.date + o.t, p: 2, text: MSG.eve(mode, o.t) }); });
  if (on("dl")) u.filter((o) => o.k === "dl" && o.n >= -2 && o.n <= 2).forEach((o) => {
    if (win(free ? 660 : 1020, 240)) C.push({ k: "dl:" + o.date + o.t, p: 3, text: MSG.dl(mode, o.t, o.n < 0 ? "al" : o.n === 0 ? "vandaag" : o.n === 1 ? "morgen" : DAYS[new Date(o.date + "T12:00:00Z").getUTCDay()]) });
  });
  if (on("prep")) {
    const o = u.find((x) => x.k !== "dl" && x.n >= 2 && x.n <= 7 && (!vac || x.n <= 2));
    if (o && win(free ? 660 : 990, 180)) C.push({ k: "prep:" + now.date + o.t, p: 4, text: MSG.prep(mode, o.t, o.n) });
  }
  const hs = HOL.find((r) => r[0] === now.date);
  if (on("vac") && hs && win(600, 360)) C.push({ k: "vac:" + now.date, p: 5, text: MSG.vac() });
  if (on("ideas")) {
    const cnt = (st.ideas || []).filter((i) => !i.d).length, cur = HOL.find((r) => now.date >= r[0] && now.date <= r[1]);
    const dd = cur ? diff(now.date, cur[0]) : -1;
    if (now.dow === 5 && !cur && cnt > 0 && win(1050, 150)) C.push({ k: "ideas:" + now.date, p: 6, text: MSG.ideasFri(mode, cnt) });
    if ((now.dow === 6 && win(600, 240)) || (cur && dd > 0 && dd % 3 === 0 && win(630, 240))) C.push({ k: "ideas:" + now.date, p: 6, text: MSG.ideas(mode, cnt) });
  }
  if (on("wake") && pn.brief === false && st.lastOpen !== now.date) {
    const opens = st.opens || {}, same = Object.keys(opens).sort().slice(-14).filter((k) => { const d = new Date(k + "T12:00:00Z").getUTCDay(); return (d === 0 || d === 6 || inR(HOL, k) || inR(FD, k)) === free; }).map((k) => opens[k]);
    const base = same.length >= 3 ? median(same) : free ? 570 : 380;
    if (win(base + 15, 120)) C.push({ k: "wake:" + now.date, p: 7, text: MSG.wake(mode, vac) });
  }
  return C.sort((a, b) => a.p - b.p);
}
function recOn(st, k, dow) { return (st.rec || []).filter((r) => (r.days || []).includes(dow) && (!r.from || k >= r.from) && !(r.skip || []).includes(k)); }
// ---- Kledingtip en studieplanning voor de briefings (zelfde regels als in de app)
const hhm = (s) => (/^\d\d:\d\d$/.test(s || "") ? +s.slice(0, 2) * 60 + +s.slice(3) : null);
const h2 = (m) => String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
const feels = (t, w) => (t != null && w != null && t <= 10 && w >= 5 ? 13.12 + 0.6215 * t - 11.37 * Math.pow(w, 0.16) + 0.3965 * t * Math.pow(w, 0.16) : t);
function dayEv(st, k) { const dow = new Date(k + "T12:00:00Z").getUTCDay(); return [...(st.events || []).filter((e) => e.date === k), ...recOn(st, k, dow)]; }
export function wearTip(st, w, k) {
  const day = ((w && w.uren) || []).filter((u) => u.k && u.k.slice(0, 10) === k && u.temp != null); if (!day.length) return "";
  const W = st.wear || {}, dow = new Date(k + "T12:00:00Z").getUTCDay(), ev = dayEv(st, k).filter((e) => hhm(e.time) != null).sort((a, b) => hhm(a.time) - hhm(b.time));
  let dep, ret, vrij = false;
  if (ev.length) { dep = hhm(ev[0].time) - (+W.lead || 30); ret = Math.max(...ev.map((e) => { const a = hhm(e.time), b = hhm(e.end); return b != null && b > a ? b : a + 60; })); }
  else if (!isFree(k, dow)) { dep = hhm(W.dep) || 450; ret = hhm(W.ret) || 990; } else { dep = 600; ret = 1020; vrij = true; }
  const at = (m) => { const h = Math.floor(m / 60); let b = null; day.forEach((u) => { const d = Math.abs(+u.k.slice(11, 13) - h); if (!b || d < b.d) b = { u, d }; }); return b && b.d <= 2 ? b.u : null; };
  const wet = (m) => { const a = Math.floor((m - 30) / 60), z = Math.floor((m + 60) / 60); return day.some((u) => { const h = +u.k.slice(11, 13); return h >= a && h <= z && u.wet; }); };
  const D = at(dep), R = at(ret); if (!D && !R) return "";
  const pts = [D, R].filter(Boolean), lo = Math.min(...pts.map((u) => feels(u.temp, u.w))), wind = Math.max(...pts.map((u) => u.w || 0)), r = Math.round;
  const one = (u, m, f) => { const fl = feels(u.temp, u.w); return (vrij ? "om " : f ? "vertrek " : "terug ") + h2(m) + " " + r(u.temp) + "°" + (r(fl) <= r(u.temp) - 2 ? " (voelt als " + r(fl) + "°)" : ""); };
  const dl = []; if (D) dl.push(one(D, dep, true)); if (R) dl.push(one(R, ret, false));
  let adv = lo <= 0 ? "Winterjas, muts en handschoenen" : lo <= 5 ? "Winterjas" : lo <= 10 ? "Warme jas" : lo <= 15 ? "Jas of dikke trui" : lo <= 20 ? "Licht jasje of trui" : "T-shirtweer";
  if (D && R && R.temp - D.temp >= 6) adv += ", met een laag die uit kan"; else if (D && R && D.temp - R.temp >= 6) adv += ", en iets extra voor de terugweg";
  const bike = W.mode === "fiets", wd = D && wet(dep), wr = R && wet(ret);
  const rain = wd || wr ? " Regen " + (vrij ? "vandaag" : wd && wr ? "heen en terug" : wd ? "bij vertrek" : "op de terugweg") + ": " + (bike ? "regenjas en regenbroek." : "regenjas of paraplu.") : "";
  const wn = wind >= 40 ? " Veel wind (" + r(wind) + " km/u)" + (bike ? ": reken op extra fietstijd." : ".") : "";
  const t = dl.join(", "); return "Kleding: " + t.charAt(0).toUpperCase() + t.slice(1) + ". " + adv + "." + rain + wn;
}
function studyLine(st, k) {
  const S = st.study || {}, ex = {}; (S.exams || []).forEach((x) => { ex[x.id] = x.subj; });
  const l = (S.sess || []).filter((s) => s.date === k && !s.done); return l.length ? "Studeren: " + l.map((s) => (ex[s.ex] || "") + " " + s.t + " (" + s.min + " min)").join(", ") + "." : "";
}
export async function briefing(st, now, weerFn) {
  const L = ["Goeiemorgen Carlo."], place = st.place || "Mol"; let wx = null;
  try {
    const w = await weerFn(place), d = (w.dagen || [])[0]; wx = w;
    const reg = (w.venster || []).filter((v) => v.dag === "vandaag").slice(0, 2).map((v) => (v.van === "nu" ? "nu" : "van " + v.van) + " tot " + v.tot);
    let s = "Weer " + place + ": ";
    if (d && d.tmax != null) s += (d.omschr ? String(d.omschr).toLowerCase() + ", " : "") + (d.tmin != null ? Math.round(d.tmin) + " tot " : "") + Math.round(d.tmax) + "°. ";
    s += reg.length ? "Regen " + reg.join(" en ") + "." : "Droog vandaag.";
    L.push(s);
  } catch (e) { /* briefing zonder weer */ }
  const ev = [...(st.events || []).filter((e) => e.date === now.date), ...recOn(st, now.date, now.dow)].sort((a, b) => (a.time || "99").localeCompare(b.time || "99"));
  L.push("Agenda: " + (ev.length ? ev.slice(0, 3).map((e) => (e.time ? e.time + " " : "") + e.title).join(", ") + (ev.length > 3 ? " en " + (ev.length - 3) + " meer" : "") + "." : "niets gepland."));
  const wt = wx ? wearTip(st, wx, now.date) : ""; if (wt) L.push(wt);
  const sl = studyLine(st, now.date); if (sl) L.push(sl);
  const u = ups(st, now.date, 3).filter((o) => o.k !== "dl" && o.n >= 0)[0];
  if (u) L.push(u.t + (u.n === 0 ? " is vandaag." : u.n === 1 ? " is morgen." : " is over " + u.n + " dagen."));
  const tk = (st.tasks || []).filter((x) => !x.done), due = tk.filter((x) => x.due && x.due <= now.date);
  if (due.length) L.push("Vandaag af: " + due.slice(0, 2).map((x) => x.title).join(", ") + ".");
  else if (tk.length) L.push("Open taken: " + tk.length + ".");
  return L.join("\n");
}
export async function briefingEve(st, now, weerFn) {
  const L = ["Goeienavond Carlo."], tm = addDays(now.date, 1), place = st.place || "Mol";
  const ev = [...(st.events || []).filter((e) => e.date === tm), ...recOn(st, tm, (now.dow + 1) % 7)].sort((a, b) => (a.time || "99").localeCompare(b.time || "99"));
  L.push("Morgen: " + (ev.length ? ev.slice(0, 4).map((e) => (e.time ? e.time + " " : "") + e.title).join(", ") + (ev.length > 4 ? " en " + (ev.length - 4) + " meer" : "") + "." : "niets gepland."));
  const u = ups(st, now.date, 4), t1 = u.filter((o) => o.k !== "dl" && o.n >= 1)[0];
  if (t1) L.push(t1.n === 1 ? MSG.eve(modeOf(st, u), t1.t) : t1.t + " is over " + t1.n + " dagen.");
  try {
    const w = await weerFn(place), d = (w.dagen || [])[1];
    const reg = (w.venster || []).filter((v) => v.dag === "morgen").slice(0, 2).map((v) => "van " + v.van + " tot " + v.tot);
    let s = "Weer " + place + " morgen: ";
    if (d && d.tmax != null) s += (d.omschr ? String(d.omschr).toLowerCase() + ", " : "") + (d.tmin != null ? Math.round(d.tmin) + " tot " : "") + Math.round(d.tmax) + "°. ";
    s += reg.length ? "Regen " + reg.join(" en ") + "." : (w.uren || []).some((x) => x.dag === "morgen") ? "Droog volgens de bronnen." : "";
    if (s.trim() !== "Weer " + place + " morgen:") L.push(s.trim());
    const wt = wearTip(st, w, tm); if (wt) L.push(wt.replace("Kleding: ", "Kleding morgen: "));
  } catch (e) { /* briefing zonder weer */ }
  const sl = studyLine(st, tm); if (sl) L.push(sl.replace("Studeren: ", "Studeren morgen: "));
  const tk = (st.tasks || []).filter((x) => !x.done), due = tk.filter((x) => x.due && x.due <= tm);
  if (due.length) L.push("Morgen af: " + due.slice(0, 2).map((x) => x.title).join(", ") + ".");
  else if (tk.length) L.push("Open taken: " + tk.length + ".");
  return L.join("\n");
}

// ---- Tijden, regenmelding en de tick zelf (draait om de 5 minuten)
const tmin = (s) => +s.slice(0, 2) * 60 + +s.slice(3, 5);
const hm = (m) => String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
const tOf = (s, d) => (/^\d\d:\d\d$/.test(s || "") ? tmin(s) : d);
// Oudere app-versies kennen de nieuwe standaardwaarden nog niet. De server past ze zelf toe, zodat meldingen niet wachten tot de app opent.
function pnOf(p0) { const p = { ...(p0 || {}) }; if (!p.v) { if (!p.bt || p.bt === "07:00") p.bt = "06:30"; if (!p.max || p.max < 5) p.max = 5; } return p; }
const isFree = (date, dow) => dow === 0 || dow === 6 || inR(HOL, date) || inR(FD, date);
// Regenmeldingen alleen als u waarschijnlijk buiten bent: op schooldagen 06:30 tot 08:00 en 15:45 tot 18:00, op vrije dagen 09:00 tot 20:30.
const rainWin = (now, free) => (free ? now.min >= 540 && now.min <= 1230 : (now.min >= 390 && now.min <= 480) || (now.min >= 945 && now.min <= 1080));
// rows: neerslag per 5 minuten (mm/u) vanaf nu. Geeft iets terug als het nu droog is en de regen binnen 45 minuten begint.
export function rainAlert(rows, now) {
  const r = rows.map((x) => ({ m: tmin(x.tm), mm: x.mm })).filter((x) => x.m >= now.min - 5);
  if (r.length < 3 || r[0].mm >= 0.1) return null;
  let i = 1;
  while (i < r.length && !(r[i].mm >= 0.1 && (i === r.length - 1 || r[i + 1].mm >= 0.1))) i++;
  if (i >= r.length || r[i].m - now.min > 45) return null;
  let j = i, dry = 0, last = i, peak = 0;
  for (; j < r.length; j++) { if (r[j].mm >= 0.1) { last = j; dry = 0; peak = Math.max(peak, r[j].mm); } else if (++dry >= 3) break; }
  return { start: r[i].m, dur: r[last].m - r[i].m + 5, atEnd: last === r.length - 1, kind: peak < 0.5 ? "licht" : peak < 2.5 ? "matig" : "stevig" };
}
const rainText = (mode, place, a) => {
  const s = `Regen in ${place} vanaf ${hm(a.start)}, ${a.kind}, ${a.atEnd ? "minstens" : "ongeveer"} ${a.dur} minuten.`;
  return mode === "serieus" ? s : mode === "coach" ? s + " Plan uw vertrek erna of neem een regenjas mee." : s + " Een jas is geen overbodige luxe.";
};
async function tick2(env, weerFn, rainFn) {
  if (!env.STATE) return "geen KV";
  const now = nowBE();
  if (now.min < 360 || now.min >= 1320) return "stille uren";
  const push = await loadPush(env);
  if (!push.subs.length) return "geen abonnementen";
  const raw = await env.STATE.get("state");
  if (!raw) return "geen state";
  const st0 = JSON.parse(raw), pn = pnOf(st0.pn), st = { ...st0, pn };
  if (pn.on === false) return "uitgeschakeld";
  const lg = JSON.parse((await env.STATE.get("pushlog")) || "null"), L = lg && lg.date === now.date ? lg : { date: now.date, sent: [] };
  // Een melding telt pas als de pushdienst ze aannam. Wordt ze geweigerd, dan probeert de volgende tick het opnieuw.
  const fire = async (k, text, opt, extra) => {
    const codes = await notify(env, text, k, opt);
    if (!codes.some((c) => c.s >= 200 && c.s < 300)) return "mislukt: " + k + " " + (codes.map((c) => c.s).join(",") || "geen abonnement");
    L.sent.push(k); L.last = now.min; Object.assign(L, extra || {});
    await env.STATE.put("pushlog", JSON.stringify(L), { expirationTtl: 172800 });
    return "verstuurd: " + k + " " + codes.map((c) => c.s).join(",");
  };
  const bt = tOf(pn.bt, 390), bk = "brief:" + now.date;
  if (pn.brief !== false && weerFn && now.min >= bt && now.min <= bt + 120 && !L.sent.includes(bk)) return fire(bk, await briefing(st, now, weerFn), { url: "/?open=briefing", title: "Ochtendbriefing" });
  const et = tOf(pn.et, 1200), ek = "evb:" + now.date;
  if (pn.evb !== false && weerFn && now.min >= et && now.min <= Math.min(et + 90, 1310) && !L.sent.includes(ek)) return fire(ek, await briefingEve(st, now, weerFn), { url: "/?open=briefing", title: "Avondbriefing" });
  if (L.sent.length >= (pn.max || 5)) return "maximum bereikt";
  const c = plan(st, now).find((x) => !L.sent.includes(x.k));
  if (c && c.p === 1) return fire(c.k, c.text, {});
  if (pn.rain !== false && rainFn && rainWin(now, isFree(now.date, now.dow)) && L.sent.filter((k) => k.startsWith("rain:")).length < 2 && (L.rainAt == null || now.min - L.rainAt >= 180)) {
    let a = null;
    try { a = rainAlert(await rainFn(st.place || "Mol"), now); } catch (e) { /* geen radardata, dan geen regenmelding */ }
    if (a) return fire("rain:" + now.date + ":" + hm(a.start), rainText(modeOf(st, ups(st, now.date, 14)), st.place || "Mol", a), { ttl: 1800 }, { rainAt: now.min });
  }
  if (!c) return "niets te melden";
  if (L.last != null && now.min - L.last < 20) return "wacht (20 minuten tussenruimte)";
  return fire(c.k, c.text, {});
}
export async function tick(env, weerFn, rainFn) {
  let res;
  try { res = await tick2(env, weerFn, rainFn); } catch (e) { res = "fout: " + String((e && e.message) || e).slice(0, 140); }
  if (env.STATE) await logDiag(env, (d) => { const t = Date.now(); if (d.res === res && d.at && t - d.at < 29 * 6e4) return false; d.res = res; d.at = t; return true; });
  return res;
}
