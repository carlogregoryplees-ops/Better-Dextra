// Mail-agent: leest iCloud en Gmail via IMAP (alleen lezen, mails worden nooit als gelezen gemarkeerd).
// Geheimen bij Cloudflare: ICLOUD_USER + ICLOUD_PASS en/of GMAIL_USER + GMAIL_PASS (app-specifieke wachtwoorden).
import { connect } from "cloudflare:sockets";

const ACC = {
  icloud: { host: "imap.mail.me.com", u: "ICLOUD_USER", p: "ICLOUD_PASS", naam: "iCloud" },
  gmail: { host: "imap.gmail.com", u: "GMAIL_USER", p: "GMAIL_PASS", naam: "Gmail" },
};
export const mailAccounts = (env) => Object.keys(ACC).filter((k) => env[ACC[k].u] && env[ACC[k].p]);

const te = new TextEncoder();
const u8dec = new TextDecoder("utf-8");
const bin = (u8) => { let s = ""; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode.apply(null, u8.subarray(i, i + 8192)); return s; };
const toU8 = (s) => { const a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i) & 255; return a; };
const q = (s) => '"' + String(s).replace(/\\/g, "\\\\").replace(/"/g, '\\"') + '"';

class Imap {
  constructor(sock) { this.s = sock; this.r = sock.readable.getReader(); this.w = sock.writable.getWriter(); this.chunks = []; this.len = 0; this.buf = new Uint8Array(0); this.n = 0; }
  async more() {
    const { value, done } = await this.r.read();
    if (done) throw new Error("mailserver sloot de verbinding");
    const b = new Uint8Array(this.buf.length + value.length); b.set(this.buf); b.set(value, this.buf.length); this.buf = b;
  }
  async line() {
    let from = 0;
    for (;;) {
      for (let i = from; i < this.buf.length - 1; i++) if (this.buf[i] === 13 && this.buf[i + 1] === 10) { const l = this.buf.subarray(0, i); this.buf = this.buf.slice(i + 2); return u8dec.decode(l); }
      from = Math.max(0, this.buf.length - 1);
      await this.more();
    }
  }
  // Grote stukken (foto's, bijlagen) in één keer in een vaste buffer lezen, zonder telkens alles te kopiëren.
  async bytes(n) {
    if (this.buf.length >= n) { const b = this.buf.slice(0, n); this.buf = this.buf.slice(n); return b; }
    const out = new Uint8Array(n); let got = this.buf.length; out.set(this.buf); this.buf = new Uint8Array(0);
    while (got < n) {
      const { value, done } = await this.r.read();
      if (done) throw new Error("mailserver sloot de verbinding");
      const take = Math.min(value.length, n - got);
      out.set(value.subarray(0, take), got); got += take;
      if (take < value.length) this.buf = value.slice(take);
    }
    return out;
  }
  async record() {
    let text = ""; const lits = [];
    for (;;) {
      const l = await this.line(), m = l.match(/\{(\d+)\}$/);
      if (!m) return { text: text + l, lits };
      // Het stuk {n} wordt een merkteken \u0001nr\u0001, zodat we later weten waar elk stuk hoort.
      text += l.slice(0, -m[0].length) + "\u0001" + lits.length + "\u0001 "; lits.push(await this.bytes(+m[1]));
    }
  }
  async cmd(c) {
    const tag = "a" + (++this.n);
    await this.w.write(te.encode(tag + " " + c + "\r\n"));
    const out = [];
    for (;;) {
      const rec = await this.record();
      if (rec.text.startsWith(tag + " ")) {
        if (!/^\S+ OK/i.test(rec.text)) throw new Error(rec.text.slice(tag.length + 1, tag.length + 160));
        return out;
      }
      out.push(rec);
    }
  }
}

async function session(env, acc, fn, secs) {
  const a = ACC[acc];
  secs = secs || 20;
  const sock = connect({ hostname: a.host, port: 993 }, { secureTransport: "on" });
  const im = new Imap(sock);
  let tm;
  const timeout = new Promise((_, rej) => { tm = setTimeout(() => rej(new Error(a.naam + ": geen antwoord binnen " + secs + " seconden")), secs * 1000); });
  try {
    return await Promise.race([timeout, (async () => {
      await im.record();
      const user = String(env[a.u]).trim(), pass = String(env[a.p]).replace(/\s+/g, "");
      const names = acc === "icloud" && user.includes("@") ? [user, user.split("@")[0]] : [user];
      let ok = false;
      for (const nm of names) { try { await im.cmd("LOGIN " + q(nm) + " " + q(pass)); ok = true; break; } catch (e) { /* volgende naam */ } }
      if (!ok) throw new Error(a.naam + ": aanmelden mislukt (controleer mailadres en app-wachtwoord)");
      const ex = await im.cmd('EXAMINE "INBOX"');
      const exists = +((ex.map((r) => r.text).join("\n").match(/\* (\d+) EXISTS/i) || [])[1] || 0);
      const res = await fn(im, exists);
      try { await Promise.race([im.cmd("LOGOUT"), new Promise((r) => setTimeout(r, 800))]); } catch (e) { /* maakt niet uit */ }
      return res;
    })()]);
  } finally { clearTimeout(tm); try { sock.close(); } catch (e) { /* al dicht */ } }
}

// ---- MIME
function decWords(s) {
  return s.replace(/(=\?[^?]+\?[BbQq]\?[^?]*\?=)\s+(?==\?)/g, "$1").replace(/=\?([^?]+)\?([BbQq])\?([^?]*)\?=/g, (m, cs, e, t) => {
    try {
      const c = t.replace(/[^A-Za-z0-9+/]/g, "");
      const b = e.toUpperCase() === "B" ? atob(c + "===".slice(0, (4 - (c.length % 4)) % 4)) : t.replace(/_/g, " ").replace(/=([0-9A-Fa-f]{2})/g, (x, h) => String.fromCharCode(parseInt(h, 16)));
      return charset(b, cs);
    } catch (err) { return m; }
  });
}
function charset(binstr, cs) {
  const u = toU8(binstr);
  try { return new TextDecoder((cs || "utf-8").toLowerCase().replace(/^(us-)?ascii$/, "utf-8")).decode(u); } catch (e) { return u8dec.decode(u); }
}
function headers(binstr) {
  const h = {};
  for (const l of binstr.replace(/\r?\n[ \t]+/g, " ").split(/\r?\n/)) {
    const i = l.indexOf(":"); if (i < 1) continue;
    const k = l.slice(0, i).trim().toLowerCase();
    if (!(k in h)) h[k] = l.slice(i + 1).trim();
  }
  return h;
}
const param = (v, p) => { const m = String(v || "").match(new RegExp(p + '\\s*=\\s*(?:"([^"]*)"|([^;\\s]+))', "i")); return m ? (m[1] ?? m[2]) : ""; };
function b64(s) { let c = s.replace(/[^A-Za-z0-9+/]/g, ""); if (c.length % 4 === 1) c = c.slice(0, -1); try { return atob(c + "===".slice(0, (4 - (c.length % 4)) % 4)); } catch (e) { return ""; } }
const qp = (s) => s.replace(/=\r?\n/g, "").replace(/=([0-9A-Fa-f]{2})/g, (m, h) => String.fromCharCode(parseInt(h, 16)));

function walk(binstr, depth) {
  const sp = binstr.search(/\r?\n\r?\n/);
  const h = headers(sp < 0 ? binstr : binstr.slice(0, sp));
  const body = sp < 0 ? "" : binstr.slice(sp).replace(/^\r?\n\r?\n/, "");
  return { h, ...part(h, body, depth || 0) };
}
function part(h, body, depth) {
  const ct = (h["content-type"] || "text/plain").toLowerCase();
  if (ct.startsWith("multipart/") && depth < 6) {
    const bnd = param(h["content-type"], "boundary");
    if (!bnd) return {};
    let plain = "", html = "";
    const pieces = body.split("--" + bnd);
    for (let i = 1; i < pieces.length; i++) {
      const p = pieces[i];
      if (p.startsWith("--")) break;
      const r = walk(p.replace(/^\r?\n/, ""), depth + 1);
      if (!plain && r.plain) plain = r.plain;
      if (!html && r.html) html = r.html;
    }
    return { plain, html };
  }
  if (!ct.startsWith("text/plain") && !ct.startsWith("text/html")) return {};
  if (/attachment/i.test(h["content-disposition"] || "")) return {};
  const cte = (h["content-transfer-encoding"] || "").toLowerCase().trim();
  const raw = cte === "base64" ? b64(body) : cte === "quoted-printable" ? qp(body) : body;
  const txt = charset(raw, param(h["content-type"], "charset") || "utf-8");
  return ct.startsWith("text/html") ? { html: txt } : { plain: txt };
}
function htmlText(h) {
  return h.replace(/<(head|style|script)[\s\S]*?<\/\1>/gi, " ").replace(/<(style|script)[\s\S]*$/i, " ").replace(/<[^>]*$/, " ").replace(/<br\s*\/?>/gi, "\n").replace(/<\/(p|div|tr|li|h\d|table)>/gi, "\n").replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ").replace(/&amp;/gi, "&").replace(/&lt;/gi, "<").replace(/&gt;/gi, ">").replace(/&quot;/gi, '"').replace(/&#0?39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (m, n) => String.fromCodePoint(+n)).replace(/&#x([0-9a-f]+);/gi, (m, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&[a-z]+;/gi, " ");
}
const tidy = (s) => s.replace(/\r\n?/g, "\n").replace(/[\u200b-\u200d\u034f\u00ad]/g, "").replace(/[ \t\u00a0]+/g, " ").replace(/ *\n */g, "\n").replace(/\n{3,}/g, "\n\n").trim();

function idate(s) {
  const m = String(s || "").match(/(\d+)-(\w+)-(\d+) (\d\d:\d\d:\d\d) ([+-]\d{4})/);
  const d = m ? new Date(`${m[1]} ${m[2]} ${m[3]} ${m[4]} ${m[5]}`) : new Date(s);
  return isNaN(d) ? null : d.toISOString();
}
function from(v) {
  const s = decWords(charset(v || "", "utf-8"));
  const m = s.match(/^\s*"?([^"<]*?)"?\s*<([^>]+)>/);
  return m ? { naam: m[1].trim() || m[2], adres: m[2].trim().toLowerCase() } : { naam: s.trim(), adres: s.trim().toLowerCase() };
}
export function parseMail(u8, maxChars) {
  const r = walk(bin(u8));
  const f = from(r.h.from);
  // Sommige afzenders steken HTML in het tekstdeel: textOf zet dat ook om naar gewone tekst.
  return { van: f.naam, adres: f.adres, onderwerp: decWords(charset(r.h.subject || "", "utf-8")) || "(geen onderwerp)", aan: decWords(charset(r.h.to || "", "utf-8")), text: textOf(r.plain, r.html, maxChars) };
}

// ---- IMAP-antwoorden ontleden: lijstjes (…), tekst "…", NIL en grote stukken (merkteken \u0001nr\u0001).
const str = (v) => (v == null ? "" : v instanceof Uint8Array ? u8dec.decode(v) : String(v));
function sexp(s, lits) {
  let i = 0;
  const ws = () => { while (s[i] === " ") i++; };
  function val() {
    ws();
    const c = s[i];
    if (c === "(") { i++; const a = []; for (;;) { ws(); if (i >= s.length) return a; if (s[i] === ")") { i++; return a; } a.push(val()); } }
    if (c === '"') { let o = ""; i++; while (i < s.length && s[i] !== '"') { if (s[i] === "\\") i++; o += s[i++]; } i++; return o; }
    if (c === "\u0001") { const j = s.indexOf("\u0001", i + 1); const n = +s.slice(i + 1, j); i = j + 1; return lits[n]; }
    let o = "", d = 0;
    while (i < s.length) { const ch = s[i]; if (ch === "[") d++; else if (ch === "]") d--; else if (!d && (ch === " " || ch === "(" || ch === ")")) break; o += ch; i++; }
    if (!o) { i++; return null; }
    return o.toUpperCase() === "NIL" ? null : o;
  }
  return val;
}
// Eén FETCH-antwoord als object: { UID, FLAGS, INTERNALDATE, BODYSTRUCTURE, "BODY[1.2]": bytes, … }
function fetchData(rec) {
  const k = rec.text.search(/ FETCH \(/i);
  if (k < 0) return null;
  const arr = sexp(rec.text.slice(k + 7), rec.lits)();
  const o = {};
  for (let i = 0; i + 1 < arr.length; i += 2) o[str(arr[i]).toUpperCase().replace(/<\d+>$/, "")] = arr[i + 1];
  return o;
}
const asU8 = (v) => (v instanceof Uint8Array ? v : te.encode(str(v)));
function meta(o, acc) {
  const flags = Array.isArray(o.FLAGS) ? o.FLAGS.map(str).join(" ") : "";
  return { acc, bron: ACC[acc].naam, uid: +o.UID || 0, gelezen: /\\Seen/i.test(flags), datum: idate(str(o.INTERNALDATE)) };
}

// ---- Bouw van de mail (BODYSTRUCTURE): welke delen zijn tekst, welke foto's, welke bijlagen.
function pobj(a) { const o = {}; if (Array.isArray(a)) for (let i = 0; i + 1 < a.length; i += 2) o[str(a[i]).toLowerCase()] = str(a[i + 1]); return o; }
// Bestandsnamen kunnen op drie manieren gecodeerd zijn (gewoon, =?utf-8?…?= of naam*=utf-8''…).
function fname(o, k) {
  if (o[k]) return decWords(o[k]);
  let raw = "", enc = false;
  if (o[k + "*"] != null) { raw = o[k + "*"]; enc = true; }
  else for (let n = 0; n < 50; n++) {
    if (o[k + "*" + n + "*"] != null) { raw += o[k + "*" + n + "*"]; enc = true; }
    else if (o[k + "*" + n] != null) raw += o[k + "*" + n];
    else break;
  }
  if (!raw) return "";
  if (!enc) return decWords(raw);
  const m = raw.match(/^([^']*)'[^']*'([\s\S]*)$/);
  return charset((m ? m[2] : raw).replace(/%([0-9A-Fa-f]{2})/g, (x, h) => String.fromCharCode(parseInt(h, 16))), (m && m[1]) || "utf-8");
}
// Alle "bladeren" (echte inhoud) met hun IMAP-deelnummer, bv. 1, 1.2, 2.
function leaves(node, pre, out) {
  if (!Array.isArray(node)) return out;
  if (Array.isArray(node[0])) {
    for (let i = 0; i < node.length && Array.isArray(node[i]); i++) leaves(node[i], (pre ? pre + "." : "") + (i + 1), out);
    return out;
  }
  const type = (str(node[0]) + "/" + str(node[1])).toLowerCase();
  const params = pobj(node[2]);
  let disp = null;
  for (let i = 7; i < node.length; i++) {
    const d = node[i];
    if (Array.isArray(d) && typeof d[0] === "string" && /^(attachment|inline)$/i.test(d[0])) { disp = { kind: d[0].toLowerCase(), p: pobj(d[1]) }; break; }
  }
  const naam = ((disp && fname(disp.p, "filename")) || fname(params, "name")).replace(/[\r\n"\\/]/g, "_").trim();
  out.push({ part: pre || "1", type, params, cid: str(node[3]).trim().replace(/^<|>$/g, ""), enc: str(node[5]).toLowerCase(), size: +str(node[6]) || 0, disp: disp ? disp.kind : "", naam });
  return out;
}
const isBody = (l) => /^text\/(plain|html)$/.test(l.type) && l.disp !== "attachment" && !l.naam;
const isInlineImg = (l) => !!l.cid && /^image\//.test(l.type) && l.disp !== "attachment";
const EXT = { "application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png", "image/gif": "gif", "image/heic": "heic", "text/calendar": "ics", "message/rfc822": "eml", "text/plain": "txt", "text/html": "html" };
// Grootte zoals de gebruiker ze kent: base64 maakt een bestand ongeveer 4/3 groter.
const realSize = (l) => (l.enc === "base64" ? Math.round(l.size * 0.74) : l.size);
const attInfo = (l) => ({ part: l.part, naam: l.naam || "bijlage." + (EXT[l.type] || (l.type.split("/")[1] || "bin").replace(/[^a-z0-9]/g, "").slice(0, 6) || "bin"), type: l.type, grootte: realSize(l) });

function decodePart(l, raw) {
  const s = bin(asU8(raw));
  return l.enc === "base64" ? b64(s) : l.enc === "quoted-printable" ? qp(s) : s;
}

// Gewone tekst van de mail (voor de lijst en voor "Vraag Dextra").
function textOf(plain, html, maxChars) {
  const htmlish = (t) => /<(html|head|body|style|div|table|span|p|br|td|a|img|font)[\s>\/]/i.test(t || "");
  const plainOk = plain && !htmlish(plain) && plain.trim().length > 20;
  const cut = (t) => tidy(t.replace(/&[a-z#0-9]{0,8}$/i, ""));
  let text = plainOk ? cut(plain.replace(/&nbsp;/gi, " ").replace(/&amp;/gi, "&")) : "";
  if (!text && html) text = cut(htmlText(html));
  if (!text && plain) text = cut(htmlText(plain));
  return text.slice(0, maxChars || 20000);
}
const decH = (v) => decWords(charset(v || "", "utf-8"));

// Laatste mails van alle gekoppelde accounts, nieuwste eerst.
export async function mailList(env, n) {
  const accs = mailAccounts(env);
  if (!accs.length) return { accounts: [], items: [], fouten: [] };
  const res = await Promise.allSettled(accs.map((acc) => session(env, acc, async (im, exists) => {
    if (!exists) return [];
    const recs = await im.cmd(`FETCH ${Math.max(1, exists - (n || 20) + 1)}:${exists} (UID FLAGS INTERNALDATE BODYSTRUCTURE BODY.PEEK[]<0.16000>)`);
    return recs.map(fetchData).filter((o) => o && o.UID).map((o) => {
      const p = parseMail(asU8(o["BODY[]"]), 600);
      const atts = leaves(o.BODYSTRUCTURE, "", []).filter((l) => !isBody(l) && !isInlineImg(l)).map(attInfo);
      return { ...meta(o, acc), van: p.van, adres: p.adres, onderwerp: p.onderwerp, preview: p.text.replace(/\s+/g, " ").slice(0, 280), bijlagen: atts.length, bijlagenNamen: atts.slice(0, 3).map((a) => a.naam) };
    });
  })));
  const items = res.flatMap((r) => (r.status === "fulfilled" ? r.value : [])).sort((a, b) => (b.datum || "").localeCompare(a.datum || ""));
  return { accounts: accs.map((a) => ({ id: a, naam: ACC[a].naam, ok: res[accs.indexOf(a)].status === "fulfilled" })), items, fouten: res.filter((r) => r.status === "rejected").map((r) => String((r.reason && r.reason.message) || r.reason)) };
}

function check(env, acc, uid) {
  if (!ACC[acc] || !mailAccounts(env).includes(acc)) throw new Error("onbekend mailaccount");
  if (!/^\d+$/.test(String(uid))) throw new Error("ongeldige mail");
}
const one = (recs) => recs.map(fetchData).find((o) => o && o.UID);

// Eén volledige mail: kopregels, HTML (met ingesloten foto's), tekst en de lijst met bijlagen.
export async function mailRead(env, acc, uid) {
  check(env, acc, uid);
  return session(env, acc, async (im) => {
    const o = one(await im.cmd(`UID FETCH ${uid} (UID FLAGS INTERNALDATE BODYSTRUCTURE BODY.PEEK[HEADER.FIELDS (FROM TO CC REPLY-TO SUBJECT DATE)])`));
    if (!o) throw new Error("mail niet gevonden");
    const hk = Object.keys(o).find((k) => k.startsWith("BODY[HEADER"));
    const h = headers(bin(asU8(hk ? o[hk] : "")));
    const ls = leaves(o.BODYSTRUCTURE, "", []);
    const bodies = ls.filter(isBody).slice(0, 10);
    // Foto's die in de tekst zelf staan (cid:) meteen meesturen, tot samen ongeveer 6 MB.
    let budget = 6e6;
    const emb = ls.filter(isInlineImg).filter((l) => (l.size <= budget ? ((budget -= l.size), true) : false));
    const want = bodies.concat(emb), got = {};
    if (want.length) {
      const recs = await im.cmd(`UID FETCH ${uid} (UID ${want.map((l) => "BODY.PEEK[" + l.part + "]" + (isBody(l) ? "<0.800000>" : "")).join(" ")})`);
      for (const r of recs) { const d = fetchData(r); if (d) for (const k in d) { const m = k.match(/^BODY\[([\d.]+)\]$/); if (m) got[m[1]] = d[k]; } }
    }
    const txt = (l) => charset(decodePart(l, got[l.part] || ""), l.params.charset || "utf-8");
    const plain = bodies.filter((l) => l.type === "text/plain").map(txt).join("\n\n");
    let html = bodies.filter((l) => l.type === "text/html").map(txt).join("\n<hr>\n");
    const used = new Set();
    for (const l of emb) {
      if (!got[l.part] || !l.cid) continue;
      const re = new RegExp("cid:" + l.cid.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi");
      if (!re.test(html)) continue;
      const s = bin(asU8(got[l.part]));
      const b = l.enc === "base64" ? s.replace(/[^A-Za-z0-9+/=]/g, "") : btoa(decodePart(l, got[l.part]));
      const url = "data:" + l.type + ";base64," + b;
      html = html.replace(re, () => url);
      used.add(l.part);
    }
    const f = from(h.from);
    return {
      ...meta(o, acc), van: f.naam, adres: f.adres, aan: decH(h.to), cc: decH(h.cc), antwoordAan: decH(h["reply-to"]),
      onderwerp: decH(h.subject) || "(geen onderwerp)",
      text: textOf(plain, html, 20000), html: html.length > 3e6 ? "" : html, plain: html ? "" : plain.slice(0, 200000),
      bijlagen: ls.filter((l) => !isBody(l) && !used.has(l.part)).map(attInfo),
    };
  }, 35);
}

// Eén bijlage (of foto) als bestand.
export async function mailPart(env, acc, uid, part) {
  check(env, acc, uid);
  if (!/^\d+(\.\d+){0,9}$/.test(String(part))) throw new Error("ongeldige bijlage");
  return session(env, acc, async (im) => {
    const o = one(await im.cmd(`UID FETCH ${uid} (UID BODYSTRUCTURE)`));
    const l = o && leaves(o.BODYSTRUCTURE, "", []).find((x) => x.part === part);
    if (!l) throw new Error("bijlage niet gevonden");
    if (l.size > 30e6) throw new Error("bijlage is te groot om hier te openen");
    const d = one(await im.cmd(`UID FETCH ${uid} (UID BODY.PEEK[${part}])`));
    if (!d) throw new Error("bijlage niet gevonden");
    return { ...attInfo(l), bytes: toU8(decodePart(l, d["BODY[" + part + "]"] || "")) };
  }, 55);
}
