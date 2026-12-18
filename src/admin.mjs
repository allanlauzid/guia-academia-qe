// #admin: tela em branco. Segurar o dedo (ou o botão do mouse) por um instante habilita digitar; ao completar o código, o painel abre sem Enter.
// O hash do código fica neste arquivo de configuração e só afasta curiosos: os números só saem do servidor se ele reconhecer o mesmo código
// (tools/apps-script/analytics.gs). Carregado só quando alguém abre o endereço #admin; o resto do site nem baixa este arquivo.
import {ADMIN_HASH, ADMIN_SALT, ANALYTICS_URL, TZ} from './analytics-config.mjs';
import {dashboard, clicks} from './analytics-agg.mjs';
import {S} from './store.mjs';

const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
const ADM_KEY = 'guia-qa-adm';
const ls = {get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} }, del: k => { try { localStorage.removeItem(k); } catch {} }};

/* ---------- utilidades ---------- */
const h = (tag, attrs, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) { if (v == null || v === false) continue; if (k === 'class') e.className = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? '' : v); }
  for (const x of kids.flat(9)) { if (x == null || x === false) continue; e.append(x.nodeType ? x : document.createTextNode(String(x))); }
  return e;
};
const NS = 'http://www.w3.org/2000/svg';
const sv = (tag, attrs, ...kids) => {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs || {})) if (v != null && v !== false) e.setAttribute(k, v);
  for (const x of kids.flat(9)) if (x != null && x !== false) e.append(x.nodeType ? x : document.createTextNode(String(x)));
  return e;
};
const nf = new Intl.NumberFormat('pt-BR'), nf1 = new Intl.NumberFormat('pt-BR', {maximumFractionDigits: 1});
const num = v => nf.format(Math.round(Number(v) || 0));
const dayDate = s => { const [y, m, d] = String(s).slice(0, 10).split('-').map(Number); return new Date(y, m - 1, d); };
const wd = d => new Intl.DateTimeFormat('pt-BR', {weekday: 'short'}).format(d).replace('.', '');
const dm = d => new Intl.DateTimeFormat('pt-BR', {day: '2-digit', month: '2-digit'}).format(d);
const dur = s => { s = Math.round(Number(s) || 0); if (s < 60) return s + ' s'; const m = Math.floor(s / 60); if (m < 60) return m + ' min' + (s % 60 ? ' ' + (s % 60) + ' s' : ''); return Math.floor(m / 60) + ' h ' + (m % 60) + ' min'; };
const clock = d => new Intl.DateTimeFormat('pt-BR', {hour: '2-digit', minute: '2-digit', second: '2-digit'}).format(d);
const when = s => { const d = new Date(String(s)); return Number.isNaN(+d) ? '' : new Intl.DateTimeFormat('pt-BR', {day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit'}).format(d); };
const sum = (a, k) => a.reduce((t, x) => t + (Number(x[k]) || 0), 0);
const pct = (a, b) => (b ? Math.round(100 * a / b) : 0);

const CATS = {s1: '#257de0', s2: '#f47230'};
function pretty(p) {
  if (!p) return '?';
  const [b, a, c] = String(p).split('/');
  const tail = c ? ' · ' + (/^s\d+$/.test(c) ? 'seção ' + c.slice(1) : c) : '';
  if (b === 'home') return 'Início';
  if (b === 'academy') { if (!a) return 'Academia QE'; const l = S.lessons?.find(x => x.lesson_id === a); return (l ? `Aula ${String(l.number).padStart(2, '0')} · ${l.title}` : a) + tail; }
  if (b === 'guia') { if (!a) return 'Guia QA'; const m = S.catalog?.find(x => x.id === a); return 'Guia · ' + (m ? m.title : a) + tail; }
  const map = {'guia-trilhas': 'Guia · trilhas', 'guia-ferramentas': 'Guia · ferramentas', glossario: 'Glossário', review: 'Revisar', minigames: 'Minigames', study: 'Meu estudo', apostila: 'Minha apostila', help: 'Ajuda', changelog: 'Histórico de versões', acervo: 'Acervo dos alunos'};
  return (map[b] || p) + (a && map[b] ? ' · ' + a : '');
}
const lessonName = id => { const l = S.lessons?.find(x => x.lesson_id === id); return l ? `Aula ${String(l.number).padStart(2, '0')} · ${l.title}` : id; };

const LABELS = {
  kind: {mobile: 'Celular', tablet: 'Tablet', desktop: 'Computador'}, theme: {light: 'Claro', dark: 'Escuro'}, pwa: {'1': 'Instalado como app', '0': 'No navegador'},
  rm: {'1': 'Menos movimento ligado', '0': 'Animações normais'}, nav: {navigate: 'Abriu o endereço', reload: 'Recarregou', back_forward: 'Voltou ou avançou', prerender: 'Pré-carregado'}
};

/* ---------- servidor ---------- */
function endpoint() {
  let url = ANALYTICS_URL;
  if (LOCAL) { url = ''; try { const o = JSON.parse(ls.get('guia-qa-analytics-dev') || 'null'); if (o?.url) url = o.url; } catch {} }
  return url || null;
}
// O Apps Script confere o código e devolve os eventos; a soma e os gráficos são calculados aqui (analytics-agg.mjs).
let cache = null;
async function events(force) {
  if (!force && cache && Date.now() - cache.at < 20000) return cache;
  const url = endpoint(); if (!url) throw Error('nocfg');
  let r; try { r = await fetch(url, {method: 'POST', headers: {'Content-Type': 'text/plain;charset=utf-8'}, body: JSON.stringify({a: 'raw', code})}); } catch { throw Error('net'); }
  if (!r.ok) throw Error('http' + r.status);
  let j; try { j = await r.json(); } catch { throw Error('setup'); }
  if (!j.ok) throw Error(j.error === 'forbidden' ? 'forbidden' : 'http');
  return cache = {at: Date.now(), now: j.now || Date.now(), rows: j.rows || []};
}
async function sha(s) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }
const track = (ev, p) => import('./analytics.mjs').then(m => m.track(ev, p, 'admin')).catch(() => {});

/* ---------- estilo ---------- */
const CSS = `
#qe-adm{position:fixed;inset:0;z-index:2147483000;background:#fff;overflow:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;touch-action:manipulation;color:#242331;font:16px/1.55 var(--font,system-ui,sans-serif)}
#qe-adm input.qe-adm-in{position:fixed;left:50%;top:40%;width:2px;height:2px;opacity:.01;border:0;padding:0;margin:0;outline:0;background:transparent;color:transparent;caret-color:transparent;font-size:16px}
#qe-adm.on{--bg:#F7F7FA;--surf:#fff;--surf2:#F1F0F6;--ink:#242331;--ink2:#4A4959;--mute:#6A6979;--line:#E8E8EF;--s1:#257de0;--s2:#f47230;--ok:#1F7A55;--err:#B42335;--warn:#8A5A00;--ring:#fff;background:var(--bg);color:var(--ink);user-select:text;-webkit-user-select:text;-webkit-touch-callout:default}
:root[data-theme=dark] #qe-adm.on{--bg:#14141C;--surf:#1E1E29;--surf2:#262633;--ink:#ECECF3;--ink2:#C9C9D6;--mute:#9C9CAE;--line:#33333F;--s1:#338ced;--s2:#e76624;--ok:#3DB583;--err:#F0707F;--warn:#E0A63A;--ring:#1E1E29}
#qe-adm .wrap{max-width:1080px;margin:0 auto;padding:max(16px,env(safe-area-inset-top)) max(16px,env(safe-area-inset-right)) max(40px,env(safe-area-inset-bottom)) max(16px,env(safe-area-inset-left))}
#qe-adm h1,#qe-adm h2,#qe-adm h3{font-family:var(--font-display,inherit);color:var(--ink);margin:0;letter-spacing:-.02em}
#qe-adm h1{font-size:clamp(24px,3vw,32px);font-weight:650}
#qe-adm h2{font-size:18px;font-weight:620}
#qe-adm h3{font-size:15px;font-weight:620}
#qe-adm .top{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin:8px 0 20px}
#qe-adm .top .sp{flex:1}
#qe-adm .m{color:var(--mute);font-size:13.5px}
#qe-adm .btn{font:inherit;font-size:14px;min-height:40px;padding:0 14px;border-radius:10px;border:1px solid var(--line);background:var(--surf);color:var(--ink);cursor:pointer}
#qe-adm .btn:active{transform:scale(.97)}
#qe-adm .btn:focus-visible,#qe-adm a:focus-visible,#qe-adm button:focus-visible{outline:3px solid color-mix(in srgb,var(--s1) 45%,transparent);outline-offset:2px}
#qe-adm .live{display:inline-flex;align-items:center;gap:8px;font-size:14px;color:var(--ink2)}
#qe-adm .live i{width:9px;height:9px;border-radius:50%;background:var(--ok);display:inline-block}
#qe-adm .c{background:var(--surf);border:1px solid var(--line);border-radius:14px;padding:16px 18px;min-width:0}
#qe-adm .hero{border-radius:22px;padding:22px 22px 18px}
#qe-adm .grid{display:grid;gap:16px}
#qe-adm .g2{grid-template-columns:repeat(2,minmax(0,1fr))}
#qe-adm .g3{grid-template-columns:repeat(3,minmax(0,1fr))}
#qe-adm .gp{grid-template-columns:minmax(0,1.6fr) minmax(0,1fr)}
#qe-adm .gauto{grid-template-columns:repeat(auto-fit,minmax(290px,1fr));align-items:start}
@media(max-width:820px){#qe-adm .g2,#qe-adm .g3,#qe-adm .gp{grid-template-columns:minmax(0,1fr)}}
#qe-adm section.blk{margin-top:36px}
#qe-adm section.blk>h2{margin-bottom:6px;font-size:20px}
#qe-adm section.blk>.m{margin:0 0 14px}
#qe-adm .big{font:650 clamp(56px,11vw,92px)/1 var(--font-display,inherit);letter-spacing:-.03em;font-variant-numeric:tabular-nums}
#qe-adm .hero-row{display:flex;gap:28px;align-items:flex-end;flex-wrap:wrap}
#qe-adm .chips{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}
#qe-adm .chip{font-size:13.5px;border:1px solid var(--line);background:var(--surf2);border-radius:999px;padding:3px 11px;color:var(--ink2);font-variant-numeric:tabular-nums}
#qe-adm .chip.up{color:var(--ok)}#qe-adm .chip.down{color:var(--err)}
#qe-adm .mini{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:12px;flex:1;min-width:260px}
#qe-adm .mini div{border-left:3px solid var(--line);padding-left:10px}
#qe-adm .mini b{display:block;font:620 24px/1.2 var(--font-display,inherit);font-variant-numeric:tabular-nums}
#qe-adm .mini span{font-size:13.5px;color:var(--mute)}
#qe-adm .ch-head{display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;margin-bottom:6px}
#qe-adm .ch-num{font:650 34px/1.1 var(--font-display,inherit);font-variant-numeric:tabular-nums}
#qe-adm .legend{display:flex;gap:14px;flex-wrap:wrap;font-size:13.5px;color:var(--ink2);margin:6px 0}
#qe-adm .legend span{display:inline-flex;align-items:center;gap:6px}
#qe-adm .legend i{display:inline-block;width:12px;height:12px;border-radius:3px}
#qe-adm .legend i.ln{height:0;border-top:2px solid;border-radius:0;width:16px}
#qe-adm .legend i.dash{border-top-style:dashed}
#qe-adm .chart{position:relative}
#qe-adm .chart svg{display:block;width:100%;touch-action:pan-y;font-family:inherit}
#qe-adm .chart text{font-size:12px;fill:var(--mute)}
#qe-adm .tip{position:absolute;pointer-events:none;background:var(--surf);border:1px solid var(--line);border-radius:10px;padding:8px 10px;font-size:13.5px;box-shadow:0 6px 20px rgba(20,20,40,.14);z-index:3;min-width:140px;display:none}
#qe-adm .tip b{display:block;margin-bottom:3px}
#qe-adm .tip div{display:flex;align-items:center;gap:6px;justify-content:space-between}
#qe-adm .tip div span:first-child{display:inline-flex;align-items:center;gap:6px}
#qe-adm .tip i{width:9px;height:9px;border-radius:2px;display:inline-block}
#qe-adm table{width:100%;border-collapse:collapse;font-size:14px;font-variant-numeric:tabular-nums}
#qe-adm th{text-align:left;background:var(--surf2);font-weight:600;font-size:13.5px;color:var(--ink2);padding:8px 10px;white-space:nowrap}
#qe-adm td{padding:8px 10px;border-top:1px solid var(--line);vertical-align:top;overflow-wrap:anywhere}
#qe-adm td.n,#qe-adm th.n{text-align:right}
#qe-adm .tw{overflow-x:auto;border-radius:10px}
#qe-adm .bl{display:grid;gap:9px}
#qe-adm .bl .r{display:grid;grid-template-columns:minmax(90px,42%) 1fr auto;gap:10px;align-items:center;font-size:14px}
#qe-adm .bl .r span.l{overflow-wrap:anywhere;line-height:1.3}
#qe-adm .bl .bar{height:8px;background:var(--surf2);border-radius:0 4px 4px 0;position:relative}
#qe-adm .bl .bar b{position:absolute;inset:0 auto 0 0;background:var(--s1);border-radius:0 4px 4px 0;display:block}
#qe-adm .bl .v{font-variant-numeric:tabular-nums;color:var(--ink2);min-width:3ch;text-align:right;white-space:nowrap}
#qe-adm .heat{display:grid;grid-template-columns:34px repeat(24,minmax(0,1fr));gap:2px;font-size:12px}
#qe-adm .heat .lb{color:var(--mute);display:flex;align-items:center}
#qe-adm .heat .hc{color:var(--mute);text-align:center;font-size:11px}
#qe-adm .heat .ce{aspect-ratio:1;min-height:12px;border-radius:3px;background:var(--surf2)}
#qe-adm .tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px}
#qe-adm .tile b{display:block;font:620 26px/1.2 var(--font-display,inherit);font-variant-numeric:tabular-nums}
#qe-adm .tile span{color:var(--mute);font-size:13.5px}
#qe-adm .st{display:inline-flex;align-items:center;gap:6px;font-size:13.5px}
#qe-adm .st.good{color:var(--ok)}#qe-adm .st.mid{color:var(--warn)}#qe-adm .st.bad{color:var(--err)}
#qe-adm .empty{color:var(--mute);font-size:14px;padding:6px 0}
#qe-adm .msg{max-width:560px;margin:18vh auto 0;text-align:left}
#qe-adm .msg p{color:var(--ink2)}
#qe-adm .msg code{background:var(--surf2);padding:1px 6px;border-radius:6px;font-size:13.5px}
#qe-adm .sk{height:120px;border-radius:14px;background:linear-gradient(90deg,var(--surf2),var(--surf),var(--surf2));background-size:200% 100%;animation:qe-sk 1.2s linear infinite}
@keyframes qe-sk{to{background-position:-200% 0}}
@media(prefers-reduced-motion:reduce){#qe-adm .sk{animation:none}}
#qe-adm .modal{position:fixed;inset:0;background:rgba(15,15,25,.5);display:flex;align-items:flex-start;justify-content:center;padding:4vh 12px;overflow:auto;z-index:5}
#qe-adm .modal .c{max-width:520px;width:100%}
#qe-adm .map{display:grid;grid-template-columns:repeat(20,1fr);gap:1px;border:1px solid var(--line);background:var(--line);width:100%;max-width:340px;margin:10px auto}
#qe-adm .map i{aspect-ratio:1/1.1;background:var(--surf);display:block}
`;

/* ---------- gráficos ---------- */
const niceMax = v => { if (v <= 4) return 4; const e = Math.pow(10, Math.floor(Math.log10(v / 4))), f = v / 4 / e, s = f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10; return s * e * 4; };
const observers = [];
function chart(spec) {
  const host = h('div', {class: 'chart'}), tip = h('div', {class: 'tip'});
  let W = 0;
  const draw = () => {
    const w = Math.max(240, Math.round(host.clientWidth || 600)); W = w;
    const H = spec.height || 200, m = {l: 38, r: 10, t: 10, b: 26}, n = spec.labels.length, iw = w - m.l - m.r, slot = iw / n;
    const max = niceMax(Math.max(1, ...spec.series.flatMap(s => s.values)));
    const y = v => m.t + (H - m.t - m.b) * (1 - v / max), x = i => m.l + (i + .5) * slot;
    const svg = sv('svg', {viewBox: `0 0 ${w} ${H}`, width: w, height: H, role: 'img', 'aria-label': spec.aria});
    for (let k = 0; k <= 4; k++) { const v = max / 4 * k, yy = y(v); svg.append(sv('line', {x1: m.l, x2: w - m.r, y1: yy, y2: yy, stroke: 'var(--line)', 'stroke-width': 1}), sv('text', {x: m.l - 6, y: yy + 4, 'text-anchor': 'end'}, v >= 1000 ? nf1.format(v / 1000) + ' mil' : nf1.format(v))); }
    const step = Math.max(1, Math.ceil(54 / slot));
    spec.labels.forEach((lb, i) => { if ((n - 1 - i) % step === 0) svg.append(sv('text', {x: x(i), y: H - 6, 'text-anchor': 'middle'}, lb)); });
    const bars = spec.series.filter(s => s.kind === 'bar'), lines = spec.series.filter(s => s.kind === 'line');
    const bw = Math.min(24, slot * .62);
    for (const s of bars) s.values.forEach((v, i) => {
      if (!v) return; const x0 = x(i) - bw / 2, y0 = y(0), y1 = Math.min(y(v), y0 - 3), r = Math.min(4, bw / 2);
      svg.append(sv('path', {d: `M${x0},${y0}V${y1 + r}Q${x0},${y1} ${x0 + r},${y1}H${x0 + bw - r}Q${x0 + bw},${y1} ${x0 + bw},${y1 + r}V${y0}Z`, fill: s.color}));
    });
    for (const s of lines) {
      const pts = s.values.map((v, i) => [x(i), y(v)]), d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('');
      if (s.area) svg.append(sv('path', {d: d + `L${pts.at(-1)[0]},${y(0)}L${pts[0][0]},${y(0)}Z`, fill: s.color, opacity: .1}));
      svg.append(sv('path', {d, fill: 'none', stroke: s.color, 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', 'stroke-dasharray': s.dash ? '6 4' : null}));
      if (!s.dash) { const e = pts.at(-1); svg.append(sv('circle', {cx: e[0], cy: e[1], r: 4, fill: s.color, stroke: 'var(--ring)', 'stroke-width': 2})); }
    }
    const cross = sv('line', {y1: m.t, y2: H - m.b, stroke: 'var(--mute)', 'stroke-width': 1, 'stroke-dasharray': '3 3', opacity: 0}), dots = lines.filter(s => !s.dash).map(s => sv('circle', {r: 4.5, fill: s.color, stroke: 'var(--ring)', 'stroke-width': 2, opacity: 0}));
    svg.append(cross, ...dots);
    const hit = sv('rect', {x: m.l, y: 0, width: iw, height: H, fill: 'transparent'});
    const show = e => {
      const rect = svg.getBoundingClientRect(), px = (e.clientX - rect.left) * (w / rect.width);
      const i = Math.max(0, Math.min(n - 1, Math.floor((px - m.l) / slot))), cx = x(i);
      cross.setAttribute('x1', cx); cross.setAttribute('x2', cx); cross.setAttribute('opacity', 1);
      lines.filter(s => !s.dash).forEach((s, k) => { dots[k].setAttribute('cx', cx); dots[k].setAttribute('cy', y(s.values[i])); dots[k].setAttribute('opacity', 1); });
      tip.replaceChildren(h('b', null, spec.tipTitle ? spec.tipTitle(i) : spec.labels[i]), ...spec.series.map(s => h('div', null, h('span', null, h('i', {style: `background:${s.color}`}), s.name), h('b', {style: 'margin:0'}, (spec.fmt || num)(s.values[i])))));
      tip.style.display = 'block';
      const tw = tip.offsetWidth, left = cx * (rect.width / w) + 12;
      tip.style.left = Math.max(0, Math.min(left, rect.width - tw)) + 'px'; tip.style.top = '8px';
    };
    const hide = () => { cross.setAttribute('opacity', 0); dots.forEach(d => d.setAttribute('opacity', 0)); tip.style.display = 'none'; };
    hit.addEventListener('pointermove', show); hit.addEventListener('pointerdown', show); hit.addEventListener('pointerleave', hide);
    svg.append(hit);
    host.replaceChildren(svg, tip);
  };
  const ro = new ResizeObserver(() => { if (Math.abs((host.clientWidth || 0) - W) > 2) draw(); }); ro.observe(host); observers.push(ro);
  requestAnimationFrame(draw);
  return host;
}
function legend(series) {
  if (series.length < 2) return null;
  return h('div', {class: 'legend'}, series.map(s => h('span', null, h('i', {class: s.kind === 'line' ? 'ln' + (s.dash ? ' dash' : '') : '', style: s.kind === 'line' ? `border-color:${s.color}` : `background:${s.color}`}), s.name)));
}
function tableOf(spec, first = 'Período') {
  return h('div', {class: 'tw'}, h('table', null, h('thead', null, h('tr', null, h('th', null, first), spec.series.map(s => h('th', {class: 'n'}, s.name)))),
    h('tbody', null, spec.labels.map((l, i) => h('tr', null, h('td', null, spec.tipTitle ? spec.tipTitle(i) : l), spec.series.map(s => h('td', {class: 'n'}, (spec.fmt || num)(s.values[i]))))))));
}
function chartBlock(spec, first) {
  let table = false; const box = h('div'), btn = h('button', {class: 'btn', type: 'button', style: 'margin-top:8px;min-height:36px;font-size:13.5px'}, 'Ver tabela');
  const paint = () => { box.replaceChildren(table ? tableOf(spec, first) : chart(spec)); btn.textContent = table ? 'Ver gráfico' : 'Ver tabela'; };
  btn.onclick = () => { table = !table; paint(); }; paint();
  return h('div', null, legend(spec.series), box, btn);
}
function delta(cur, prev, label) {
  if (!prev && !cur) return h('span', {class: 'chip'}, `${label}: sem visitas`);
  if (!prev) return h('span', {class: 'chip up'}, `▲ novo, ${label}: 0`);
  const p = Math.round(100 * (cur - prev) / prev);
  return h('span', {class: 'chip ' + (p > 0 ? 'up' : p < 0 ? 'down' : '')}, `${p > 0 ? '▲' : p < 0 ? '▼' : '='} ${Math.abs(p)}% ${label} (${num(prev)})`);
}
function barList(items, o) {
  o = o || {};
  if (!items?.length) return h('div', {class: 'empty'}, 'Sem dados ainda.');
  const max = Math.max(1, ...items.map(i => Number(i.n))), total = items.reduce((t, i) => t + Number(i.n), 0);
  return h('div', {class: 'bl'}, items.map(i => h('div', {class: 'r'}, h('span', {class: 'l', title: i.label ?? i.k}, i.label ?? i.k), h('span', {class: 'bar'}, h('b', {style: `width:${Math.max(2, 100 * i.n / max)}%`})), h('span', {class: 'v'}, o.pct ? `${num(i.n)} · ${pct(i.n, total)}%` : num(i.n)))));
}
const dist = (items, map) => (items || []).filter(i => i.k !== '?' || items.length > 1).map(i => ({...i, label: (map && map[i.k]) || (i.k === '?' ? 'não informado' : i.k)}));
const card = (title, body, note) => h('div', {class: 'c'}, h('h3', {style: 'margin-bottom:10px'}, title), body, note ? h('p', {class: 'm', style: 'margin:10px 0 0'}, note) : null);
const sect = (title, sub, ...kids) => h('section', {class: 'blk'}, h('h2', null, title), sub ? h('p', {class: 'm'}, sub) : null, ...kids);
const table = (cols, rows, empty = 'Sem dados ainda.') => rows.length ? h('div', {class: 'tw'}, h('table', null, h('thead', null, h('tr', null, cols.map(c => h('th', {class: c.n ? 'n' : ''}, c.t)))), h('tbody', null, rows.map(r => h('tr', null, r.map((v, i) => h('td', {class: cols[i].n ? 'n' : ''}, v))))))) : h('div', {class: 'empty'}, empty);

function heatmap(cells) {
  const grid = Array.from({length: 7}, () => Array(24).fill(0)); let max = 1;
  for (const [dw, hr, n] of cells || []) { grid[dw][hr] = n; max = Math.max(max, n); }
  const order = [1, 2, 3, 4, 5, 6, 0], names = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'], full = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  const el = h('div', {class: 'heat', role: 'img', 'aria-label': 'Mapa de calor de visitas por dia da semana e hora'}, h('span'), Array.from({length: 24}, (_, i) => h('span', {class: 'hc'}, i % 3 === 0 ? i : '')));
  for (const d of order) { el.append(h('span', {class: 'lb'}, names[d])); grid[d].forEach((n, hr) => el.append(h('span', {class: 'ce', title: `${full[d]}, ${hr}h: ${n} ${n === 1 ? 'visita' : 'visitas'}`, style: n ? `background:color-mix(in srgb,var(--s1) ${Math.round(12 + 88 * n / max)}%,var(--surf))` : null}))); }
  return h('div', null, el, h('p', {class: 'm', style: 'margin:8px 0 0'}, `Últimos 90 dias. Mais escuro, mais visitas (máximo ${num(max)} numa hora).`));
}

/* ---------- painel ---------- */
let root = null, input = null, code = null, holdT = 0, armed = false, refreshT = 0, mode = 'gate', lastData = null, inerted = [];
const body = () => root.querySelector('.wrap');

function render(d) {
  lastData = d; observers.splice(0).forEach(o => o.disconnect());
  const days = d.daily, n = days.length, today = days[n - 1], yday = days[n - 2], lastWeek = days[n - 8];
  const gen = new Date(d.generated), td = dayDate(d.today);
  const nr = d.newret || {}, act = today.s ? today.act / today.s : 0;

  const hourlySpec = {labels: Array.from({length: 24}, (_, i) => i + 'h'), height: 150, aria: 'Visitas por hora hoje comparadas com ontem', tipTitle: i => `Hoje às ${i}h`,
    series: [{name: 'Hoje', color: 'var(--s1)', kind: 'bar', values: d.hourly.today}, {name: 'Ontem', color: 'var(--mute)', kind: 'line', dash: true, values: d.hourly.yesterday}]};
  const hero = h('div', {class: 'c hero'},
    h('div', {class: 'hero-row'},
      h('div', null, h('div', {class: 'm'}, `Hoje · ${wd(td)}, ${dm(td)}`), h('div', {class: 'big', id: 'adm-today'}, num(today.pv)), h('div', {class: 'm'}, today.pv === 1 ? 'visita (página aberta)' : 'visitas (páginas abertas)'),
        h('div', {class: 'chips'}, delta(today.pv, yday.pv, 'ontem'), delta(today.pv, lastWeek.pv, wd(dayDate(lastWeek.d)) + ' passada'))),
      h('div', {class: 'mini'},
        h('div', null, h('b', null, num(today.v)), h('span', null, 'pessoas diferentes'), yday.v ? h('span', {style: 'display:block'}, `ontem: ${num(yday.v)}`) : null),
        h('div', null, h('b', null, num(today.s)), h('span', null, 'sessões'), h('span', {style: 'display:block'}, `ontem: ${num(yday.s)}`)),
        h('div', null, h('b', null, dur(act)), h('span', null, 'tempo ativo por sessão')),
        h('div', null, h('b', null, `${num(nr.today_new)} / ${num(nr.today_ret)}`), h('span', null, 'novos / que voltaram')))),
    h('div', {style: 'margin-top:16px'}, h('h3', {style: 'margin-bottom:4px'}, 'Por hora'), chartBlock(hourlySpec, 'Hora')));

  const slice = (a, b) => days.slice(a, b);
  const d7 = slice(n - 7, n), p7 = slice(n - 14, n - 7), d30 = slice(n - 30, n), p30 = slice(0, n - 30), W = d.win || {};
  const lab = x => `${wd(dayDate(x.d))} ${dm(dayDate(x.d))}`;
  const spec7 = {labels: d7.map(x => wd(dayDate(x.d))), height: 220, aria: 'Visitas e visitantes únicos dos últimos 7 dias', tipTitle: i => lab(d7[i]),
    series: [{name: 'Visitas', color: 'var(--s1)', kind: 'bar', values: d7.map(x => x.pv)}, {name: 'Pessoas diferentes', color: 'var(--s2)', kind: 'line', values: d7.map(x => x.v)}]};
  const spec30 = {labels: d30.map(x => dm(dayDate(x.d))), height: 220, aria: 'Visitas dos últimos 30 dias comparadas com os 30 anteriores', tipTitle: i => lab(d30[i]),
    series: [{name: 'Visitas', color: 'var(--s1)', kind: 'line', area: true, values: d30.map(x => x.pv)}, {name: 'Pessoas diferentes', color: 'var(--s2)', kind: 'line', values: d30.map(x => x.v)}, {name: '30 dias anteriores', color: 'var(--mute)', kind: 'line', dash: true, values: p30.map(x => x.pv)}]};
  const hd = (title, big, sub, chips) => h('div', {class: 'ch-head'}, h('div', null, h('h2', null, title), h('div', {class: 'ch-num'}, num(big), h('span', {class: 'm', style: 'font:400 14px var(--font);margin-left:8px'}, sub))), h('div', {class: 'chips', style: 'margin:0'}, chips));
  const c7 = h('div', {class: 'c'}, hd('Últimos 7 dias', sum(d7, 'pv'), `visitas · ${num(W.v7)} pessoas · ${num(W.s7)} sessões`, delta(sum(d7, 'pv'), sum(p7, 'pv'), '7 dias antes')), chartBlock(spec7, 'Dia'));
  const c30 = h('div', {class: 'c'}, hd('Últimos 30 dias', sum(d30, 'pv'), `visitas · ${num(W.v30)} pessoas · ${num(W.s30)} sessões`, delta(sum(d30, 'pv'), sum(p30, 'pv'), '30 dias antes')), chartBlock(spec30, 'Dia'));

  const t = d.total || {}, first = t.first ? new Date(t.first) : null;
  const monthly = (d.monthly || []).map(m => ({...m, lb: new Intl.DateTimeFormat('pt-BR', {month: 'short', year: '2-digit'}).format(new Date(m.m + '-15')).replace('.', '')}));
  const histSpec = {labels: monthly.map(m => m.lb), height: 180, aria: 'Visitas por mês, desde o início', series: [{name: 'Visitas', color: 'var(--s1)', kind: 'bar', values: monthly.map(m => m.pv)}]};
  const hist = sect('Histórico completo', 'Tudo o que foi registrado desde o primeiro acesso.',
    h('div', {class: 'c'}, h('div', {class: 'tiles', style: 'margin-bottom:14px'},
      h('div', {class: 'tile'}, h('b', null, num(t.pv)), h('span', null, 'visitas no total')), h('div', {class: 'tile'}, h('b', null, num(t.v)), h('span', null, 'pessoas (navegadores) diferentes')),
      h('div', {class: 'tile'}, h('b', null, num(t.s)), h('span', null, 'sessões')), h('div', {class: 'tile'}, h('b', null, num(t.days)), h('span', null, 'dias com acesso')),
      h('div', {class: 'tile'}, h('b', null, first ? new Intl.DateTimeFormat('pt-BR').format(first) : '–'), h('span', null, 'primeiro registro'))),
      monthly.length ? chartBlock(histSpec, 'Mês') : h('div', {class: 'empty'}, 'Ainda sem meses completos.')));

  const when_ = sect('Quando acessam', 'Os horários em que a turma mais estuda.', h('div', {class: 'c'}, heatmap(d.heat)));

  const pages = sect('Conteúdo', 'O que mais foi aberto nos últimos 30 dias. "Tempo ativo" só conta com a aba à vista e algum movimento; "Rolagem" é até onde a página foi lida.',
    h('div', {class: 'grid gp'},
      h('div', {class: 'c'}, h('h3', {style: 'margin-bottom:10px'}, 'Páginas mais vistas'), table([{t: 'Página'}, {t: 'Visitas', n: 1}, {t: 'Pessoas', n: 1}, {t: 'Tempo ativo', n: 1}, {t: 'Rolagem', n: 1}, {t: ''}],
        (d.pages || []).map(p => [pretty(p.path), num(p.views), num(p.uniq), p.act != null ? dur(p.act) : '–', p.sc != null ? p.sc + '%' : '–', h('button', {class: 'btn', type: 'button', style: 'min-height:34px;font-size:13px', onclick: () => clickMap(p.path)}, 'Mapa de cliques')]))),
      h('div', {class: 'grid', style: 'align-content:start'},
        card('Buscas mais feitas', d.searches?.length ? table([{t: 'Termo'}, {t: 'Vezes', n: 1}, {t: 'Resultados', n: 1}], d.searches.slice(0, 10).map(s => [s.q, num(s.n), s.avg ?? '–'])) : h('div', {class: 'empty'}, 'Ninguém buscou ainda.')),
        card('Buscas sem resultado', d.search_zero?.length ? barList(d.search_zero.map(s => ({k: s.q, n: s.n}))) : h('div', {class: 'empty'}, 'Nenhuma busca ficou sem resposta.'), 'Termos que a turma procura e o guia ainda não explica.'))));

  const pr = d.progress || {}, prog = sect('Progresso da turma', `Fotos anônimas do progresso salvo no navegador de cada pessoa (${num(pr.people)} ${pr.people === 1 ? 'navegador enviou' : 'navegadores enviaram'}). As médias consideram só quem começou a aula.`,
    h('div', {class: 'c'}, pr.lessons?.length ? table([{t: 'Aula'}, {t: 'Começaram', n: 1}, {t: 'Seções estudadas', n: 1}, {t: 'Conceitos', n: 1}, {t: 'Acerto nos quizzes', n: 1}],
      pr.lessons.map(l => [lessonName(l.l), num(l.active), l.sec != null ? l.sec + '%' : '–', l.con != null ? l.con + '%' : '–', l.acc != null ? l.acc + '%' : '–'])) : h('div', {class: 'empty'}, 'Ainda sem dados de progresso.')));

  const publico = sect('Quem acessa', 'Aparelho, origem e preferências nas sessões dos últimos 30 dias.', h('div', {class: 'grid gauto'},
    card('De onde vieram', barList(dist(d.ref))), card('Aparelho', barList(dist(d.kind, LABELS.kind), {pct: 1})), card('Sistema', barList(dist(d.os))), card('Navegador', barList(dist(d.br))),
    card('Tamanho da tela', barList(dist(d.vp))), card('Tema', barList(dist(d.theme, LABELS.theme))), card('Como abriram', barList(dist(d.pwa, LABELS.pwa))), card('Conexão', barList(dist(d.net))),
    card('Idioma', barList(dist(d.lang))), card('Fuso horário', barList(dist(d.tzs))), card('Versão do app', barList(dist(d.ver))),
    card('Tipo de abertura', barList(dist(d.nav, LABELS.nav))), card('Menos movimento', barList(dist(d.rm, LABELS.rm)))));

  const ret = d.retention || {}, retorno = sect('Retorno', 'Quantas pessoas voltam. O "navegador" é a unidade: a mesma pessoa em dois aparelhos conta duas vezes.', h('div', {class: 'grid g2'},
    card('Dias diferentes de acesso (30 dias)', barList([{k: '1 dia', n: ret.d1}, {k: '2 dias', n: ret.d2}, {k: '3 a 5 dias', n: ret.d3_5}, {k: '6 dias ou mais', n: ret.d6p}], {})),
    card('Voltam em até 7 dias', h('div', {class: 'tiles'}, h('div', {class: 'tile'}, h('b', null, ret.cohort ? pct(ret.back7, ret.cohort) + '%' : '–'), h('span', null, `${num(ret.back7)} de ${num(ret.cohort)} que chegaram entre 7 e 60 dias atrás`))))));

  const ct = d.counts || {}, acoes = sect('O que fazem na página', 'Últimos 30 dias.', h('div', {class: 'c'}, h('div', {class: 'tiles', style: 'margin-bottom:14px'},
    ...[['search', 'buscas'], ['spick', 'resultados abertos'], ['copy', 'cópias de texto'], ['sel', 'trechos selecionados'], ['print', 'impressões e PDFs'], ['install', 'instalações do app'], ['click', 'cliques']].map(([k, l]) => h('div', {class: 'tile'}, h('b', null, num(ct[k])), h('span', null, l)))),
    h('div', {class: 'grid gauto'}, card('Links para fora', barList(dist(d.out))), card('Arquivos baixados', barList(dist(d.dl))),
      card('Onde copiam texto', d.copy?.length ? barList(d.copy.map(c => ({k: pretty(c.path), n: c.n}))) : h('div', {class: 'empty'}, 'Sem cópias ainda.')))));

  const fr = sect('Onde as pessoas travam', 'Cliques repetidos (3 em menos de 1 segundo) e cliques em algo que parece botão e não responde.', h('div', {class: 'grid g2'},
    card('Cliques repetidos', table([{t: 'Elemento'}, {t: 'Página'}, {t: 'Vezes', n: 1}], (d.rage || []).map(r => [r.t, pretty(r.path), num(r.n)]), 'Nenhum caso.')),
    card('Cliques sem resposta', table([{t: 'Elemento'}, {t: 'Página'}, {t: 'Vezes', n: 1}], (d.dead || []).map(r => [r.t, pretty(r.path), num(r.n)]), 'Nenhum caso.'))));

  const v = d.vitals || {};
  const vit = (label, val, good, poor, unit, f) => { if (val == null) return h('div', {class: 'tile'}, h('b', null, '–'), h('span', null, label)); const cls = val <= good ? 'good' : val <= poor ? 'mid' : 'bad', txt = cls === 'good' ? '✓ bom' : cls === 'mid' ? '! atenção' : '✕ ruim'; return h('div', {class: 'tile'}, h('b', null, f(val) + unit), h('span', null, label), h('div', null, h('span', {class: 'st ' + cls}, txt))); };
  const qual = sect('Qualidade', `Desempenho medido nos aparelhos reais (75% das visitas ficam melhor que o valor; ${num(v.n)} medições).`, h('div', {class: 'c'}, h('div', {class: 'tiles', style: 'margin-bottom:14px'},
    vit('Carregar o conteúdo principal (LCP)', v.lcp, 2500, 4000, ' ms', x => num(x)), vit('Primeiro conteúdo (FCP)', v.fcp, 1800, 3000, ' ms', x => num(x)), vit('Estabilidade visual (CLS)', v.cls, .1, .25, '', x => nf1.format(Math.round(x * 100) / 100)),
    vit('Resposta ao toque (INP)', v.inp, 200, 500, ' ms', x => num(x)), vit('Resposta do servidor (TTFB)', v.ttfb, 800, 1800, ' ms', x => num(x))),
    h('div', {class: 'grid g2'}, card('Erros de JavaScript', table([{t: 'Mensagem'}, {t: 'Vezes', n: 1}, {t: 'Pessoas', n: 1}, {t: 'Última', n: 1}], (d.errors || []).map(e => [e.m, num(e.n), num(e.v), when(e.last)]), 'Nenhum erro registrado.')),
      card('Páginas não encontradas e offline', h('div', null, table([{t: 'Endereço'}, {t: 'Vezes', n: 1}], (d.notfound || []).map(x => [x.path, num(x.n)]), 'Nenhum endereço quebrado.'), h('p', {class: 'm', style: 'margin:10px 0 0'}, `${num(d.offline?.people)} pessoas ficaram sem internet em algum momento (${num(d.offline?.events)} quedas).`))))));

  const who = d.who || [], pessoas = sect('Pessoas com link próprio', 'Aparece quem abriu o guia por um link com ?u=nome. Quem não usa esse link continua anônimo.',
    h('div', {class: 'c'}, table([{t: 'Nome'}, {t: 'Sessões', n: 1}, {t: 'Visitas', n: 1}, {t: 'Tempo ativo', n: 1}, {t: 'Primeiro', n: 1}, {t: 'Último', n: 1}], who.map(w => [w.who, num(w.sessions), num(w.pv), dur(w.act), when(w.first), when(w.last)]), 'Ninguém abriu um link com ?u=nome ainda.')));

  const ad = d.admin || {}, seg = sect('Tentativas no #admin', 'Quem abriu a tela em branco e quem errou o código (últimos 30 dias). Suas próprias aberturas não entram depois que você digita o código uma vez neste navegador.',
    h('div', {class: 'c'}, h('div', {class: 'tiles', style: 'margin-bottom:12px'}, h('div', {class: 'tile'}, h('b', null, num(ad.open)), h('span', null, 'aberturas da tela')), h('div', {class: 'tile'}, h('b', null, num(ad.fail)), h('span', null, 'códigos errados'))),
      table([{t: 'Quando'}, {t: 'O quê'}, {t: 'Aparelho'}], (ad.recent || []).map(r => [when(r.t), r.ev === 'adm_fail' ? 'Código errado' : 'Abriu a tela', r.k || '–']), 'Nenhuma tentativa de outras pessoas.')));

  const mine = ls.get(ADM_KEY) === '1';
  const foot = h('div', {class: 'm', style: 'margin-top:36px;display:flex;gap:12px;align-items:center;flex-wrap:wrap'},
    h('span', null, mine ? 'As visitas feitas neste navegador não são contadas.' : 'As visitas deste navegador estão sendo contadas.'),
    h('button', {class: 'btn', type: 'button', onclick: () => { if (mine) ls.del(ADM_KEY); else ls.set(ADM_KEY, '1'); dispatchEvent(new Event('guia-adm')); render(lastData); }}, mine ? 'Contar minhas visitas (vale na próxima abertura do site)' : 'Ignorar minhas visitas'));

  const head = h('div', {class: 'top'}, h('h1', null, 'Acessos'),
    h('span', {class: 'live', 'aria-live': 'polite'}, h('i'), `${num(d.online)} ${d.online === 1 ? 'pessoa' : 'pessoas'} agora`),
    h('span', {class: 'sp'}), h('span', {class: 'm'}, 'Atualizado às ' + clock(gen)),
    h('button', {class: 'btn', type: 'button', onclick: () => load(true)}, 'Atualizar'), h('a', {class: 'btn', href: '#home', style: 'display:inline-flex;align-items:center;text-decoration:none'}, 'Sair'));

  const scroll = root.scrollTop;
  body().replaceChildren(head, hero, h('div', {class: 'grid g2', style: 'margin-top:16px'}, c7, c30), hist, when_, pages, prog, publico, retorno, acoes, fr, qual, pessoas, seg, foot);
  root.scrollTop = scroll;
}

async function clickMap(path) {
  const modal = h('div', {class: 'modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Mapa de cliques'}, h('div', {class: 'c'}, h('div', {class: 'sk'})));
  modal.addEventListener('click', e => { if (e.target === modal) modal.remove(); });
  root.append(modal);
  try {
    const r = clicks((await events()).rows, path);
    const grid = Array.from({length: 40}, () => Array(20).fill(0)); let max = 1;
    for (const [gx, gy, n] of r.grid || []) { grid[gy][gx] = n; max = Math.max(max, n); }
    const map = h('div', {class: 'map'}, grid.flat().map(n => h('i', {style: n ? `background:color-mix(in srgb,var(--s1) ${Math.round(15 + 85 * n / max)}%,var(--surf))` : null, title: n ? n + ' cliques' : null})));
    modal.firstChild.replaceChildren(h('div', {style: 'display:flex;justify-content:space-between;gap:10px;align-items:flex-start'}, h('div', null, h('h3', null, 'Mapa de cliques'), h('p', {class: 'm', style: 'margin:2px 0 0'}, `${pretty(path)} · ${num(r.total)} cliques`)), h('button', {class: 'btn', type: 'button', onclick: () => modal.remove()}, 'Fechar')),
      map, h('p', {class: 'm', style: 'text-align:center;margin:0 0 10px'}, 'Topo da página em cima, rodapé embaixo. Mais escuro, mais cliques.'),
      r.targets?.length ? table([{t: 'Onde clicaram'}, {t: 'Vezes', n: 1}], r.targets.map(t => [t.t, num(t.n)])) : null);
  } catch (e) { modal.firstChild.replaceChildren(h('p', null, 'Não foi possível carregar o mapa.'), h('button', {class: 'btn', type: 'button', onclick: () => modal.remove()}, 'Fechar')); }
}

function message(title, ...kids) { body().replaceChildren(h('div', {class: 'msg'}, h('h1', null, title), ...kids, h('p', null, h('button', {class: 'btn', type: 'button', onclick: () => load(true)}, 'Tentar de novo'), ' ', h('a', {class: 'btn', href: '#home', style: 'display:inline-flex;align-items:center;text-decoration:none'}, 'Sair')))); }
async function load(showSkeleton) {
  if (mode !== 'panel') return;
  if (showSkeleton || !lastData) body().replaceChildren(h('div', {class: 'top'}, h('h1', null, 'Acessos')), h('div', {class: 'sk', style: 'height:260px'}), h('div', {class: 'grid g2', style: 'margin-top:16px'}, h('div', {class: 'sk', style: 'height:300px'}), h('div', {class: 'sk', style: 'height:300px'})));
  let d; try { const ev = await events(!showSkeleton); d = dashboard(ev.rows, Date.now(), TZ); }
  catch (e) {
    const m = e.message;
    if (m === 'nocfg') message('Falta ligar a planilha', h('p', null, 'Preencha ', h('code', null, 'ANALYTICS_URL'), ' em ', h('code', null, 'src/analytics-config.mjs'), ' com a URL do Apps Script e publique de novo. O passo a passo está em ', h('code', null, 'docs/analytics.md'), '.'));
    else if (m === 'setup') message('O script ainda não foi preparado', h('p', null, 'A URL respondeu, mas não como o script de medição. Confira se o arquivo ', h('code', null, 'analytics.gs'), ' foi colado no Apps Script e se a implantação foi atualizada (Nova versão).'));
    else if (m === 'forbidden') message('O script não reconheceu o código', h('p', null, 'O código do site e o do script são diferentes. Execute ', h('code', null, "trocarCodigo('000000')"), ' no Apps Script, ou atualize ', h('code', null, 'ADMIN_HASH'), '.'));
    else message('Não foi possível carregar', h('p', null, m === 'net' ? 'Sem conexão com o servidor.' : 'O servidor respondeu com erro (' + m + ').'));
    return;
  }
  if (mode !== 'panel') return;
  try { render(d); } catch (e) { console.error(e); message('Não foi possível desenhar o painel', h('p', null, String(e.message))); }
}

/* ---------- porta de entrada ---------- */
function ensureInput() {
  if (input || mode !== 'gate') { input?.focus({preventScroll: true}); return; }
  input = h('input', {class: 'qe-adm-in', type: 'text', inputmode: 'text', enterkeyhint: 'done', autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', name: 'f' + Math.random().toString(36).slice(2), 'aria-label': 'Código', 'data-lpignore': 'true', 'data-1p-ignore': 'true'});
  input.addEventListener('input', onType);
  input.addEventListener('blur', () => setTimeout(() => { if (input && document.activeElement !== input) { input.remove(); input = null; armed = false; } }, 250));
  root.append(input); input.focus({preventScroll: true});
}
async function onType() {
  const v = input?.value || ''; if (v.length < 6) return;
  const ok = v.length === 6 && (await sha(ADMIN_SALT + v)) === ADMIN_HASH;
  if (ok) unlock(v); else { input.value = ''; track('adm_fail', {k: kindOf()}); }
}
const kindOf = () => (matchMedia('(pointer:coarse)').matches ? 'mobile' : 'desktop');
function unlock(v) {
  code = v; mode = 'panel'; ls.set(ADM_KEY, '1'); dispatchEvent(new Event('guia-adm'));
  input?.remove(); input = null; clearTimeout(holdT);
  root.classList.add('on'); root.replaceChildren(h('div', {class: 'wrap'}));
  load(true);
  refreshT = setInterval(() => { if (!document.hidden) load(false); }, 60000);
}

export function mount() {
  if (root) return;
  mode = 'gate'; code = null; lastData = null;
  if (!document.getElementById('qe-adm-css')) document.head.append(h('style', {id: 'qe-adm-css'}, CSS));
  root = h('div', {id: 'qe-adm'});
  const down = () => { if (mode !== 'gate') return; clearTimeout(holdT); holdT = setTimeout(() => { armed = true; ensureInput(); }, 650); };
  const up = () => { clearTimeout(holdT); if (armed && mode === 'gate') ensureInput(); };
  root.addEventListener('pointerdown', down); root.addEventListener('pointerup', up); root.addEventListener('pointercancel', up); root.addEventListener('touchend', up, {passive: true});
  root.addEventListener('contextmenu', e => { if (mode === 'gate') e.preventDefault(); });
  document.body.append(root);
  inerted = [...document.body.children].filter(n => n !== root && !n.inert && n.tagName !== 'SCRIPT' && n.tagName !== 'STYLE');
  inerted.forEach(n => { n.inert = true; });
  document.documentElement.style.overflow = 'hidden';
  if (ls.get(ADM_KEY) !== '1') track('adm_open', {k: kindOf()});
}
export function unmount() {
  if (!root) return;
  clearTimeout(holdT); clearInterval(refreshT); observers.splice(0).forEach(o => o.disconnect());
  root.remove(); root = null; input = null; code = null; mode = 'gate'; armed = false;
  inerted.forEach(n => { n.inert = false; }); inerted = [];
  document.documentElement.style.overflow = '';
}
