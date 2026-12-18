// Cálculo dos números do painel #admin a partir dos eventos brutos (função pura, sem rede e sem DOM).
// O Apps Script só confere o código e entrega os eventos; quem soma e agrupa é este arquivo, no navegador do admin.
// Formato de cada evento: {t: milissegundos, vid, sid, ev, path, who, p: objeto}
// A saída tem o mesmo formato que o painel (src/admin.mjs) lê.

const DAY = 86400000;
const fmtCache = {};
function parts(tz) {
  return fmtCache[tz] || (fmtCache[tz] = new Intl.DateTimeFormat('en-CA', {timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', weekday: 'short'}));
}
const DOW = {Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6};
/** Data local (aaaa-mm-dd), hora, dia da semana (0 = domingo) e número do dia (dias desde 1970 no fuso). */
function local(t, tz) {
  const o = {}; for (const x of parts(tz).formatToParts(new Date(t))) o[x.type] = x.value;
  const ymd = `${o.year}-${o.month}-${o.day}`;
  return {ymd, hour: Number(o.hour) % 24, dow: DOW[o.weekday], dn: Math.round(Date.UTC(+o.year, +o.month - 1, +o.day) / DAY)};
}
const ymdOf = dn => new Date(dn * DAY).toISOString().slice(0, 10);
const str = v => (v === undefined || v === null ? null : String(v));
const uniq = (arr, f) => new Set(arr.map(f)).size;
const top = (map, n) => [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, n);
function pct75(vals) {
  if (!vals.length) return null;
  const a = vals.slice().sort((x, y) => x - y), pos = (a.length - 1) * 0.75, lo = Math.floor(pos), hi = Math.ceil(pos);
  return a[lo] + (a[hi] - a[lo]) * (pos - lo);
}
const num = v => { const n = Number(v); return Number.isFinite(n) ? n : null; };
const round1 = v => Math.round(v * 10) / 10;

/** Uma linha por visualização de página, com o tempo ativo e a rolagem máxima (hb e leave repetem o mesmo pg). */
export function pageAgg(rows) {
  const m = new Map();
  for (const e of rows) {
    if ((e.ev !== 'hb' && e.ev !== 'leave') || !e.p || e.p.pg == null) continue;
    const k = String(e.p.pg); let g = m.get(k);
    if (!g) m.set(k, g = {pg: k, sid: e.sid, vid: e.vid, who: e.who || null, path: e.path, t: e.t, act: 0, sc: 0});
    if (e.t < g.t) g.t = e.t;
    g.act = Math.max(g.act, num(e.p.act) || 0); g.sc = Math.max(g.sc, num(e.p.sc) || 0);
  }
  return m;
}

export function dashboard(rows, now, tz) {
  const T = local(now, tz), today = T.dn;
  const L = rows.map(e => ({e, l: local(e.t, tz)}));
  const fromDn = today - 59, since30 = now - 30 * DAY, since90 = now - 90 * DAY;
  const ev = (name, fromT = 0) => L.filter(x => x.e.ev === name && x.e.t >= fromT);
  const r = {today: ymdOf(today), generated: new Date(now).toISOString(), tz};

  r.online = uniq(rows.filter(e => e.t > now - 5 * 60000 && ['pv', 'hb', 'leave', 'click'].includes(e.ev)), e => e.vid);

  const pga = pageAgg(rows), pgList = [...pga.values()].map(g => ({...g, l: local(g.t, tz)}));
  const pv60 = L.filter(x => x.e.ev === 'pv' && x.l.dn >= fromDn);
  r.daily = Array.from({length: 60}, (_, i) => {
    const dn = fromDn + i, a = pv60.filter(x => x.l.dn === dn), p = pgList.filter(g => g.l.dn === dn);
    return {d: ymdOf(dn), pv: a.length, v: uniq(a, x => x.e.vid), s: uniq(a, x => x.e.sid), act: Math.round(p.reduce((s, g) => s + g.act, 0) / 1000), pages: p.length};
  });

  const hours = dn => { const o = Array(24).fill(0); for (const x of L) if (x.e.ev === 'pv' && x.l.dn === dn) o[x.l.hour]++; return o; };
  r.hourly = {today: hours(today), yesterday: hours(today - 1)};

  const ses = L.filter(x => x.e.ev === 'session' && x.l.dn >= fromDn);
  const nr = (dn, isNew) => uniq(ses.filter(x => x.l.dn === dn && (isNew ? str(x.e.p?.n) === '1' : (str(x.e.p?.n) ?? '1') !== '1')), x => x.e.vid);
  r.newret = {today_new: nr(today, true), today_ret: nr(today, false), yday_new: nr(today - 1, true), yday_ret: nr(today - 1, false)};

  const w = (lo, hi, key) => uniq(pv60.filter(x => x.l.dn >= lo && x.l.dn <= hi), x => x.e[key]);
  r.win = {v7: w(today - 6, today, 'vid'), v7p: w(today - 13, today - 7, 'vid'), s7: w(today - 6, today, 'sid'), s7p: w(today - 13, today - 7, 'sid'),
           v30: w(today - 29, today, 'vid'), v30p: w(today - 59, today - 30, 'vid'), s30: w(today - 29, today, 'sid'), s30p: w(today - 59, today - 30, 'sid')};

  const allPv = L.filter(x => x.e.ev === 'pv');
  r.total = {pv: allPv.length, v: uniq(rows, e => e.vid), s: uniq(rows, e => e.sid), first: rows.length ? new Date(Math.min(...rows.map(e => e.t))).toISOString() : null, days: uniq(L, x => x.l.dn)};
  const mo = new Map();
  for (const x of allPv) { const k = x.l.ymd.slice(0, 7); (mo.get(k) || mo.set(k, []).get(k)).push(x); }
  r.monthly = [...mo.entries()].sort(([a], [b]) => (a < b ? -1 : 1)).map(([m, a]) => ({m, pv: a.length, v: uniq(a, x => x.e.vid), s: uniq(a, x => x.e.sid)}));

  const heat = new Map();
  for (const x of allPv) if (x.e.t >= since90) { const k = x.l.dow + ',' + x.l.hour; heat.set(k, (heat.get(k) || 0) + 1); }
  r.heat = [...heat.entries()].map(([k, n]) => [...k.split(',').map(Number), n]);

  const pv30 = ev('pv', since30), byPath = new Map();
  for (const x of pv30) (byPath.get(x.e.path) || byPath.set(x.e.path, []).get(x.e.path)).push(x.e);
  r.pages = [...byPath.entries()].map(([path, a]) => {
    const g = a.map(e => (e.p?.pg != null ? pga.get(String(e.p.pg)) : null)).filter(Boolean);
    return {path, views: a.length, uniq: uniq(a, e => e.vid), act: g.length ? Math.round(g.reduce((s, x) => s + x.act, 0) / g.length / 1000) : null, sc: g.length ? Math.round(g.reduce((s, x) => s + x.sc, 0) / g.length) : null};
  }).sort((a, b) => b.views - a.views).slice(0, 30);

  const sq = ev('search', since30).map(x => x.e).filter(e => (e.p?.q || '').length > 1);
  const sMap = new Map();
  for (const e of sq) { const k = String(e.p.q).toLowerCase(); (sMap.get(k) || sMap.set(k, []).get(k)).push(e); }
  r.searches = [...sMap.entries()].map(([q, a]) => {
    const ns = a.map(e => num(e.p.n)).filter(v => v !== null);
    return {q, n: a.length, avg: ns.length ? round1(ns.reduce((s, v) => s + v, 0) / ns.length) : null, zero: a.filter(e => num(e.p.n) === 0).length};
  }).sort((a, b) => b.n - a.n).slice(0, 20);
  const zMap = new Map();
  for (const e of sq) if (num(e.p.n) === 0) { const k = String(e.p.q).toLowerCase(); zMap.set(k, (zMap.get(k) || 0) + 1); }
  r.search_zero = top(zMap, 12).map(([q, n]) => ({q, n}));

  const dist = (name, key, limit = 8) => {
    const m = new Map();
    for (const x of ev(name, since30)) { const v = str(x.e.p?.[key]) ?? '?'; m.set(v, (m.get(v) || 0) + 1); }
    return top(m, limit).map(([k, n]) => ({k, n}));
  };
  Object.assign(r, {ref: dist('session', 'ref'), utm: dist('session', 'utm'), kind: dist('session', 'kind'), os: dist('session', 'os'), br: dist('session', 'br'), vp: dist('session', 'vp'),
    theme: dist('session', 'theme'), pwa: dist('session', 'pwa'), net: dist('session', 'net'), lang: dist('session', 'lang'), tzs: dist('session', 'tz'), ver: dist('session', 'v'),
    nav: dist('session', 'nav'), country: [], rm: dist('session', 'rm'), out: dist('out', 'h', 10), dl: dist('dl', 'f', 10)});

  const days30 = new Map(); for (const x of allPv) if (x.e.t >= since30) (days30.get(x.e.vid) || days30.set(x.e.vid, new Set()).get(x.e.vid)).add(x.l.dn);
  const dv = [...days30.values()].map(s => s.size);
  const vd = new Map(); for (const x of allPv) (vd.get(x.e.vid) || vd.set(x.e.vid, new Set()).get(x.e.vid)).add(x.l.dn);
  let cohort = 0, back7 = 0;
  for (const s of vd.values()) { const days = [...s].sort((a, b) => a - b), fd = days[0]; if (fd >= today - 60 && fd <= today - 7) { cohort++; if (days.some(d => d > fd && d <= fd + 7)) back7++; } }
  r.retention = {d1: dv.filter(n => n === 1).length, d2: dv.filter(n => n === 2).length, d3_5: dv.filter(n => n >= 3 && n <= 5).length, d6p: dv.filter(n => n >= 6).length, cohort, back7};

  const cp = new Map(); for (const x of ev('copy', since30)) { const c = cp.get(x.e.path) || cp.set(x.e.path, {n: 0, code: 0}).get(x.e.path); c.n++; if (str(x.e.p?.code) === '1') c.code++; }
  r.copy = [...cp.entries()].sort((a, b) => b[1].n - a[1].n).slice(0, 10).map(([path, c]) => ({path, n: c.n, code: c.code}));
  const c30 = rows.filter(e => e.t >= since30), cnt = name => c30.filter(e => e.ev === name).length;
  r.counts = {print: cnt('print'), sel: cnt('sel'), copy: cnt('copy'), spick: cnt('spick'), search: cnt('search'), click: cnt('click'), install: c30.filter(e => e.ev === 'pwa' && str(e.p?.k) === 'installed').length};

  const groupPT = name => { const m = new Map(); for (const x of ev(name, since30)) { const k = x.e.path + '\u0000' + (str(x.e.p?.t) ?? ''); m.set(k, (m.get(k) || 0) + 1); } return top(m, 10).map(([k, n]) => { const [path, t] = k.split('\u0000'); return {path, t: t || null, n}; }); };
  r.rage = groupPT('rage'); r.dead = groupPT('dead');

  // progresso: última foto de cada visitante. Vetor por aula: [estudadas, seções, conceitos, total, respondidas, certas, total de questões]
  const last = new Map(); for (const e of rows) if (e.ev === 'progress' && (!last.has(e.vid) || e.t >= last.get(e.vid).t)) last.set(e.vid, e);
  const per = new Map();
  for (const e of last.values()) for (const [l, v] of Object.entries(e.p?.L || {})) { (per.get(l) || per.set(l, []).get(l)).push({st: +v[0] || 0, sec: +v[1] || 0, co: +v[2] || 0, cot: +v[3] || 0, an: +v[4] || 0, ok: +v[5] || 0}); }
  r.progress = {people: last.size, lessons: [...per.entries()].sort(([a], [b]) => (a < b ? -1 : 1)).map(([l, a]) => {
    const act = a.filter(x => x.st > 0 || x.co > 0 || x.an > 0), avg = f => { const v = act.map(f).filter(Number.isFinite); return v.length ? Math.round(100 * v.reduce((s, x) => s + x, 0) / v.length) : null; };
    const an = a.reduce((s, x) => s + x.an, 0);
    return {l, active: act.length, sec: avg(x => (x.sec ? x.st / x.sec : NaN)), con: avg(x => (x.cot ? x.co / x.cot : NaN)), acc: an ? Math.round(100 * a.reduce((s, x) => s + x.ok, 0) / an) : null};
  })};

  const er = new Map(); for (const e of rows) if (e.ev === 'err' && e.t >= since30) { const k = str(e.p?.m) ?? ''; (er.get(k) || er.set(k, []).get(k)).push(e); }
  r.errors = [...er.entries()].map(([m, a]) => ({m, n: a.length, v: uniq(a, e => e.vid), last: new Date(Math.max(...a.map(e => e.t))).toISOString(), path: a.map(e => e.path).sort().slice(-1)[0]})).sort((a, b) => b.n - a.n).slice(0, 10);
  const vt = c30.filter(e => e.ev === 'vitals'), vv = k => pct75(vt.filter(e => e.p && e.p[k] != null).map(e => num(e.p[k])).filter(v => v !== null));
  r.vitals = {n: vt.length, lcp: vv('lcp'), fcp: vv('fcp'), cls: vv('cls'), inp: vv('inp'), ttfb: vv('ttfb')};
  const nf = new Map(); for (const e of c30) if (e.ev === 'nf') nf.set(e.path, (nf.get(e.path) || 0) + 1);
  r.notfound = top(nf, 8).map(([path, n]) => ({path, n}));
  const off = c30.filter(e => e.ev === 'net' && str(e.p?.on) === '0');
  r.offline = {events: off.length, people: uniq(off, e => e.vid)};

  const am = c30.filter(e => e.ev === 'adm_open' || e.ev === 'adm_fail').sort((a, b) => b.t - a.t);
  r.admin = {open: am.filter(e => e.ev === 'adm_open').length, fail: am.filter(e => e.ev === 'adm_fail').length,
    recent: am.slice(0, 10).map(e => ({t: new Date(e.t).toISOString(), ev: e.ev, c: null, k: str(e.p?.k)}))};

  const wm = new Map(); for (const e of c30) if (e.who) (wm.get(e.who) || wm.set(e.who, []).get(e.who)).push(e);
  r.who = [...wm.entries()].map(([who, a]) => ({who, sessions: uniq(a, e => e.sid), pv: a.filter(e => e.ev === 'pv').length,
    act: Math.round(pgList.filter(g => g.who === who && g.t >= since30).reduce((s, g) => s + g.act, 0) / 1000),
    last: new Date(Math.max(...a.map(e => e.t))).toISOString(), first: new Date(Math.min(...a.map(e => e.t))).toISOString()}))
    .sort((a, b) => (a.last < b.last ? 1 : -1)).slice(0, 60);
  return r;
}

/** Mapa de cliques de uma página: grade 20 x 40 (posição relativa na página) e os elementos mais clicados. */
export function clicks(rows, path) {
  const a = rows.filter(e => e.ev === 'click' && e.path === path), grid = new Map(), tg = new Map();
  for (const e of a) {
    const x = num(e.p?.x), y = num(e.p?.y);
    if (x !== null && y !== null) { // x e y em % da largura e da altura da página
      const gx = Math.min(19, Math.max(0, Math.floor(x / 5))), gy = Math.min(39, Math.max(0, Math.floor(y / 2.5))), k = gx + ',' + gy; grid.set(k, (grid.get(k) || 0) + 1); }
    const t = str(e.p?.t); if (t) tg.set(t, (tg.get(t) || 0) + 1);
  }
  return {path, total: a.length, grid: [...grid.entries()].map(([k, n]) => [...k.split(',').map(Number), n]), targets: top(tg, 12).map(([t, n]) => ({t, n}))};
}
