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
  async bytes(n) { while (this.buf.length < n) await this.more(); const b = this.buf.slice(0, n); this.buf = this.buf.slice(n); return b; }
  async record() {
    let text = ""; const lits = [];
    for (;;) {
      const l = await this.line(), m = l.match(/\{(\d+)\}$/);
      if (!m) return { text: text + l, lits };
      lits.push(await this.bytes(+m[1])); text += l + " ";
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

async function session(env, acc, fn) {
  const a = ACC[acc];
  const sock = connect({ hostname: a.host, port: 993 }, { secureTransport: "on" });
  const im = new Imap(sock);
  let tm;
  const timeout = new Promise((_, rej) => { tm = setTimeout(() => rej(new Error(a.naam + ": geen antwoord binnen 20 seconden")), 20000); });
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
  // Sommige afzenders steken HTML in het tekstdeel: dat ook omzetten naar gewone tekst.
  const htmlish = (t) => /<(html|head|body|style|div|table|span|p|br|td|a|img|font)[\s>\/]/i.test(t || "");
  const plainOk = r.plain && !htmlish(r.plain) && r.plain.trim().length > 20;
  const cut = (t) => tidy(t.replace(/&[a-z#0-9]{0,8}$/i, ""));
  let text = plainOk ? cut(r.plain.replace(/&nbsp;/gi, " ").replace(/&amp;/gi, "&")) : "";
  if (!text && r.html) text = cut(htmlText(r.html));
  if (!text && r.plain) text = cut(htmlText(r.plain));
  return { van: f.naam, adres: f.adres, onderwerp: decWords(charset(r.h.subject || "", "utf-8")) || "(geen onderwerp)", aan: decWords(charset(r.h.to || "", "utf-8")), text: text.slice(0, maxChars || 20000) };
}

function fetchRecs(recs, acc, maxChars) {
  return recs.filter((r) => / FETCH /i.test(r.text) && r.lits.length).map((r) => {
    const uid = +((r.text.match(/UID (\d+)/i) || [])[1] || 0);
    const flags = (r.text.match(/FLAGS \(([^)]*)\)/i) || [])[1] || "";
    const p = parseMail(r.lits[r.lits.length - 1], maxChars);
    return { acc, bron: ACC[acc].naam, uid, gelezen: /\\Seen/i.test(flags), datum: idate((r.text.match(/INTERNALDATE "([^"]+)"/i) || [])[1]), ...p };
  });
}

// Laatste mails van alle gekoppelde accounts, nieuwste eerst.
export async function mailList(env, n) {
  const accs = mailAccounts(env);
  if (!accs.length) return { accounts: [], items: [], fouten: [] };
  const res = await Promise.allSettled(accs.map((acc) => session(env, acc, async (im, exists) => {
    if (!exists) return [];
    const recs = await im.cmd(`FETCH ${Math.max(1, exists - (n || 20) + 1)}:${exists} (UID FLAGS INTERNALDATE BODY.PEEK[]<0.16000>)`);
    return fetchRecs(recs, acc, 600).map((m) => { const { text, aan, ...rest } = m; return { ...rest, preview: text.replace(/\s+/g, " ").slice(0, 280) }; });
  })));
  const items = res.flatMap((r) => (r.status === "fulfilled" ? r.value : [])).sort((a, b) => (b.datum || "").localeCompare(a.datum || ""));
  return { accounts: accs.map((a) => ({ id: a, naam: ACC[a].naam, ok: res[accs.indexOf(a)].status === "fulfilled" })), items, fouten: res.filter((r) => r.status === "rejected").map((r) => String((r.reason && r.reason.message) || r.reason)) };
}

// Eén volledige mail.
export async function mailRead(env, acc, uid) {
  if (!ACC[acc] || !mailAccounts(env).includes(acc)) throw new Error("onbekend mailaccount");
  if (!/^\d+$/.test(String(uid))) throw new Error("ongeldige mail");
  const out = await session(env, acc, async (im) => fetchRecs(await im.cmd(`UID FETCH ${uid} (UID FLAGS INTERNALDATE BODY.PEEK[]<0.400000>)`), acc, 20000));
  if (!out.length) throw new Error("mail niet gevonden");
  return out[0];
}
