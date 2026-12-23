// Painel de conceitos (#conceitos): o que as aulas ensinaram e quais agentes aplicam, numa tela só.
// Dados: data/concept-map.json (gerado por tools/gen_concept_map.py, só conceitos que algum agente aplica).
import {h, icon} from './ui.mjs';

const ST = {aplica: ['●', 'Aplica'], parcial: ['◐', 'Aplica em parte'], planejado: ['○', 'Só planejado']};
const ST_TXT = {
  aplica: 'Um agente do pacote já aplica este conceito no trabalho que faz.',
  parcial: 'Parte do conceito já é aplicada; o resto está planejado para o Laboratório.',
  planejado: 'Nenhum agente aplica ainda. O agente previsto existe como skill, mas ainda não rodou.',
};
let DATA = null;
const load = () => DATA ? Promise.resolve(DATA) : fetch('data/concept-map.json').then(r => { if (!r.ok) throw 0; return r.json(); }).then(d => (DATA = d));
const dd = n => String(n).padStart(2, '0');

function treeOf(files) {
  const root = {kids: new Map()};
  for (const f of files) {
    let n = root;
    for (const part of f.split('/').filter(Boolean)) { if (!n.kids.has(part)) n.kids.set(part, {name: part, kids: new Map(), path: null}); n = n.kids.get(part); }
    if (!f.endsWith('/')) n.path = f;
  }
  return root;
}

function detailDialog(it) {
  const d = h('dialog', {class: 'dlg cm-info', 'aria-labelledby': 'cm-info-t'},
    h('div', {class: 'cm-dhead'}, h('h2', {id: 'cm-info-t'}, it.nome),
      h('button', {type: 'button', class: 'icon-btn cm-x', 'aria-label': 'Fechar explicação', onclick: () => d.close()}, icon('x', 18))),
    h('p', {class: 'muted small'}, `Aula ${dd(it.aula)} · ${it.topico} · ${ST[it.status][1]}`),
    h('h3', {}, 'O que a aula ensinou'), h('p', {}, it.aula_ensinou || 'Conceito visto nesta aula.'),
    h('h3', {}, 'Como o projeto aplica'), h('p', {}, it.detalhe),
    h('h3', {}, 'Situação'), h('p', {}, ST_TXT[it.status]),
    h('h3', {}, 'Agentes'), h('ul', {}, it.agentes.map(a => h('li', {}, `Agente nº ${a.n}: ${a.nome}${a.planejado ? ' (planejado, ainda não rodou)' : ''}`))),
    h('p', {class: 'muted small'}, `${it.arquivos.length} arquivo(s) envolvido(s) e ${it.trechos.length} trecho(s) de código copiados dos arquivos reais.`),
    h('form', {method: 'dialog', class: 'row end'}, h('button', {class: 'btn primary'}, 'Fechar')));
  d.addEventListener('close', () => d.remove());
  d.addEventListener('click', e => { if (e.target === d) d.close(); });
  document.body.append(d); d.showModal();
}

const compact = () => matchMedia('(max-width: 899px), (max-height: 640px)').matches;
const reduce = () => false;  // animações sempre ligadas (ver reduced() em ui.mjs)

// Paginação horizontal sem barra de rolagem: botões < >, arraste (mouse e toque), roda lateral e foco por teclado.
function pager(vp, track, stage, onUi) {
  let off = 0, p = 0, pages = 1, step = 0, max = 0, drag = null, dragged = false, wheelAt = 0, locked = false;
  const mk = dir => h('button', {type: 'button', class: 'cm-nav ' + dir, 'aria-label': dir === 'prev' ? 'Ver colunas anteriores' : 'Ver próximas colunas', onclick: () => go(p + (dir === 'prev' ? -1 : 1), true)}, icon('chevron', 22));
  const prev = mk('prev'), next = mk('next');
  stage.append(prev, next);
  const ui = user => {
    stage.classList.toggle('paged', pages > 1);
    prev.disabled = locked || p <= 0; next.disabled = locked || p >= pages - 1;
    if (onUi) onUi(user === true, p, pages);
  };
  function setOff(o, anim, user) {
    off = Math.max(0, Math.min(max, o));
    track.style.transition = anim && !reduce() ? '' : 'none';
    track.style.transform = off ? `translateX(${-off}px)` : '';
    p = step && max ? (off >= max - 1 ? pages - 1 : Math.round(off / step)) : 0;
    ui(user);
  }
  function go(n, user) { if (user && locked) return; n = Math.max(0, Math.min(pages - 1, n)); setOff(Math.min(n * step, max), true, user); }
  function update(newStep, enabled = true) {
    if (!enabled || !newStep) { step = 0; max = 0; pages = 1; p = 0; setOff(0, false); stage.classList.remove('paged'); return; }
    step = newStep; max = Math.max(0, track.offsetWidth - vp.clientWidth);
    pages = max > 1 ? Math.ceil(max / step) + 1 : 1;
    setOff(Math.min(p * step, max), false);
  }
  function ensureVisible(el) {
    if (!step) return;
    const x = el.offsetLeft, w = el.offsetWidth, vw = vp.clientWidth;
    if (x - off < 0 || x + w - off > vw + 1) go(Math.floor(x / step), false);
  }
  vp.addEventListener('pointerdown', e => { if (locked || !step || e.button || e.target.closest('.cm-fly')) return; drag = {x: e.clientX, y: e.clientY, off, id: e.pointerId, on: false}; });
  vp.addEventListener('pointermove', e => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.on && Math.abs(dy) > 8 && Math.abs(dy) > Math.abs(dx)) { drag = null; return; }
    if (!drag.on && Math.abs(dx) > 8) { drag.on = true; try { vp.setPointerCapture(drag.id); } catch (_) {} track.style.transition = 'none'; }
    if (drag.on) track.style.transform = `translateX(${-Math.max(-40, Math.min(max + 40, drag.off - dx))}px)`;
  });
  const end = (e, cancel) => {
    if (!drag) return;
    const d = drag; drag = null;
    if (!d.on) return;
    dragged = true; setTimeout(() => { dragged = false; }, 0);
    const dx = e.clientX - d.x;
    if (!cancel && Math.abs(dx) > Math.min(60, step / 4)) go(p + (dx < 0 ? 1 : -1), true); else setOff(d.off, true);
  };
  vp.addEventListener('pointerup', e => end(e, false));
  vp.addEventListener('pointercancel', e => end(e, true));
  vp.addEventListener('click', e => { if (dragged) { e.stopPropagation(); e.preventDefault(); } }, true);
  vp.addEventListener('wheel', e => {
    if (locked || !step || Math.abs(e.deltaX) < Math.abs(e.deltaY) || Math.abs(e.deltaX) < 30) return;
    e.preventDefault();
    const t = Date.now(); if (t - wheelAt < 400) return; wheelAt = t;
    go(p + (e.deltaX > 0 ? 1 : -1), true);
  }, {passive: false});
  vp.addEventListener('focusin', e => { const c = e.target.closest && e.target.closest('.cm-col'); if (c) ensureVisible(c); });
  return {update, go, ensureVisible, lock(v) { locked = !!v; ui(); }, get off() { return off; }, get p() { return p; }, get pages() { return pages; }};
}

function detail(it, onClose) {
  let fileSel = (it.trechos[0] || {}).file || it.arquivos.find(f => !f.endsWith('/')) || null;
  const code = h('div', {class: 'cm-code', tabindex: '0', role: 'region', 'aria-label': 'Trechos de código do arquivo escolhido'});
  const fileBtns = [];
  const showCode = () => {
    const ts = it.trechos.filter(t => t.file === fileSel);
    code.replaceChildren(...(ts.length ? ts.flatMap(t => [h('p', {class: 'cm-cap'}, `${t.file} · linhas ${t.from} a ${t.to}`), h('pre', {}, h('code', {}, t.code))])
      : [h('p', {class: 'muted small'}, fileSel ? `${fileSel}: arquivo envolvido, sem trecho destacado.` : 'Escolha um arquivo na árvore.')]));
    fileBtns.forEach(([b, f]) => b.setAttribute('aria-current', f === fileSel ? 'true' : 'false'));
  };
  const node = (n, depth) => {
    const kids = [...n.kids.values()];
    if (!kids.length) {
      if (!n.path) return h('li', {role: 'treeitem'}, h('span', {class: 'cm-folder'}, n.name + '/'));
      const b = h('button', {type: 'button', class: 'cm-file', onclick: () => { fileSel = n.path; showCode(); }}, h('span', {'aria-hidden': 'true'}, '▫ '), n.name);
      fileBtns.push([b, n.path]); return h('li', {role: 'treeitem'}, b);
    }
    const ul = h('ul', {role: 'group'}, kids.map(k => node(k, depth + 1)));
    const t = h('button', {type: 'button', class: 'cm-folder', 'aria-expanded': 'true', onclick: () => { const o = t.getAttribute('aria-expanded') === 'true'; t.setAttribute('aria-expanded', String(!o)); ul.hidden = o; }}, h('span', {'aria-hidden': 'true'}, '▾ '), n.name + '/');
    return h('li', {role: 'treeitem'}, t, ul);
  };
  const tree = treeOf(it.arquivos);
  const treeEl = h('ul', {class: 'cm-tree', role: 'tree', 'aria-label': 'Arquivos envolvidos'}, [...tree.kids.values()].map(k => node(k, 0)));
  const pRes = h('div', {class: 'cm-tp', role: 'tabpanel'},
    h('p', {class: 'cm-breve'}, it.breve),
    h('p', {class: 'cm-ag'}, h('strong', {}, 'Agentes: '), it.agentes.map(a => `${a.n === '0' ? 'Orquestrador' : 'nº ' + a.n + ' ' + a.nome}${a.planejado ? ' (planejado)' : ''}`).join(' · ')),
    h('p', {class: 'cm-ag'}, h('strong', {}, 'Como: '), it.como));
  const pCod = h('div', {class: 'cm-tp cm-split', role: 'tabpanel', hidden: true}, treeEl, code);
  const tabs = [['Resumo', pRes], ['Arquivos e código', pCod]];
  const tabBtns = tabs.map(([t], i) => h('button', {type: 'button', role: 'tab', class: 'cm-tab', 'aria-selected': String(i === 0), tabindex: i === 0 ? '0' : '-1', onclick: () => pick(i)}, t));
  const pick = i => tabs.forEach(([, pn], k) => { pn.hidden = k !== i; tabBtns[k].setAttribute('aria-selected', String(k === i)); tabBtns[k].tabIndex = k === i ? 0 : -1; if (k === i && tabBtns[k] !== document.activeElement && document.activeElement && document.activeElement.classList.contains('cm-tab')) tabBtns[k].focus(); });
  const tablist = h('div', {class: 'cm-tabs', role: 'tablist', 'aria-label': 'Conteúdo do conceito'}, tabBtns);
  tablist.addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); pick(e.key === 'ArrowRight' ? 1 : 0); } });
  const el = h('div', {class: 'cm-detail'},
    h('div', {class: 'cm-dhead'},
      h('div', {}, h('p', {class: 'cm-meta'}, `Aula ${dd(it.aula)} · ${it.topico}`), h('h2', {}, it.nome)),
      h('div', {class: 'cm-btns'},
        h('button', {type: 'button', class: 'icon-btn cm-i', 'aria-label': `Explicação detalhada: ${it.nome}`, onclick: () => detailDialog(it)}, icon('info', 18)),
        h('button', {type: 'button', class: 'icon-btn cm-x', 'aria-label': 'Fechar este conceito', onclick: onClose}, icon('x', 18)))),
    h('p', {}, h('span', {class: 'cm-badge ' + it.status}, ST[it.status][0] + ' ' + ST[it.status][1])),
    tablist, pRes, pCod,
    h('div', {class: 'row end cm-foot'}, h('button', {type: 'button', class: 'btn ghost sm', onclick: onClose}, 'Fechar')));
  showCode();
  return el;
}

export function viewConcepts() {
  const root = h('div', {class: 'page cm-page'});
  const st = {dia: 0, topico: null, sel: null, rows: 0, vw: 0, vh: 0};
  const track = h('div', {class: 'cm-track cm-board todos'});
  const vp = h('div', {class: 'cm-vp'}, track);
  const stage = h('div', {class: 'cm-stage'}, vp);
  let fly = null;
  const pageInfo = h('span', {class: 'cm-pageinfo muted small', 'aria-live': 'polite'});
  const pg = pager(vp, track, stage, (user, p, pages) => { pageInfo.textContent = pages > 1 ? `Página ${p + 1} de ${pages}` : ''; });
  const chipsDia = h('div', {class: 'cm-chips', role: 'group', 'aria-label': 'Filtrar por dia de aula'});
  const chipsTop = h('div', {class: 'cm-chips', role: 'group', 'aria-label': 'Filtrar por tópico'});
  const selDia = h('select', {class: 'cm-sel', 'aria-label': 'Filtrar por dia de aula'});
  const selTop = h('select', {class: 'cm-sel', 'aria-label': 'Filtrar por tópico'});
  selDia.addEventListener('change', () => { st.dia = +selDia.value; st.sel = null; paintAll(); });
  selTop.addEventListener('change', () => { st.topico = selTop.value || null; st.sel = null; paintAll(); });
  const count = h('p', {class: 'cm-count muted small', role: 'status'});
  const mkChip = (txt, on, fn) => h('button', {type: 'button', class: 'cm-fchip', 'aria-pressed': String(on), onclick: fn}, txt);
  const ok = it => (!st.dia || it.aula === st.dia) && (!st.topico || it.topico === st.topico);
  const chipEl = id => [...track.querySelectorAll('.cm-chip')].find(b => b.dataset.id === id);
  const paintAll = () => { dropFly(); paint(DATA); };
  const dropFly = () => { if (fly) { if (fly._ro) fly._ro.disconnect(); fly.remove(); fly = null; } };

  function filtros(d) {
    const setDia = n => { st.dia = n; st.sel = null; paintAll(); };
    chipsDia.replaceChildren(mkChip('Todos', !st.dia, () => setDia(0)), ...Array.from({length: 9}, (_, i) => mkChip(dd(i + 1), st.dia === i + 1, () => setDia(st.dia === i + 1 ? 0 : i + 1))));
    chipsTop.replaceChildren(mkChip('Todos', !st.topico, () => { st.topico = null; st.sel = null; paintAll(); }), ...d.topicos.map(t => mkChip(t, st.topico === t, () => { st.topico = st.topico === t ? null : t; st.sel = null; paintAll(); })));
    selDia.replaceChildren(h('option', {value: '0'}, 'Dia: todos'), ...Array.from({length: 9}, (_, i) => h('option', {value: String(i + 1)}, `Aula ${dd(i + 1)}`)));
    selDia.value = String(st.dia);
    selTop.replaceChildren(h('option', {value: ''}, 'Tópico: todos'), ...d.topicos.map(t => h('option', {value: t}, t)));
    selTop.value = st.topico || '';
  }

  function moreState(col) {
    const list = col.querySelector('.cm-list'), up = col.querySelector('.cm-more.up'), dn = col.querySelector('.cm-more.dn');
    if (!list || !up || !dn) return;
    const t = list.scrollTop, over = list.scrollHeight - list.clientHeight;
    const set = (b, on) => { b.classList.toggle('on', on); b.tabIndex = on ? 0 : -1; b.setAttribute('aria-hidden', String(!on)); };
    set(up, t > 2); set(dn, over > 2 && t < over - 2);
  }
  const moreBtn = (dir, list) => h('button', {type: 'button', class: 'cm-more ' + dir, tabindex: '-1', 'aria-hidden': 'true',
    'aria-label': dir === 'up' ? 'Ver conceitos anteriores desta coluna' : 'Ver mais conceitos desta coluna',
    onclick: () => { const d = Math.max(40, list.clientHeight - 48) * (dir === 'up' ? -1 : 1); if (list.scrollBy) list.scrollBy({top: d, behavior: reduce() ? 'auto' : 'smooth'}); else list.scrollTop += d; }},
    h('span', {class: 'cm-mb'}, icon('chevron', 16)));
  // Arraste vertical (mouse na lista; mouse ou toque nas setas) para rolar só a coluna.
  let vd = null, vdragged = false;
  track.addEventListener('pointerdown', e => {
    if (e.button) return;
    const col = e.target.closest('.cm-col'); if (!col) return;
    const onMore = !!e.target.closest('.cm-more');
    if (e.pointerType !== 'mouse' && !onMore) return;
    const list = col.querySelector('.cm-list'); vd = {list, x: e.clientX, y: e.clientY, t: list.scrollTop, on: false, id: e.pointerId};
  });
  track.addEventListener('pointermove', e => {
    if (!vd) return;
    const dy = e.clientY - vd.y, dx = e.clientX - vd.x;
    if (!vd.on && Math.abs(dy) > 6 && Math.abs(dy) > Math.abs(dx)) { vd.on = true; try { track.setPointerCapture(vd.id); } catch (_) {} vd.list.style.scrollBehavior = 'auto'; }
    if (vd.on) vd.list.scrollTop = vd.t - dy;
  });
  const vend = () => { if (!vd) return; if (vd.on) { vdragged = true; setTimeout(() => { vdragged = false; }, 0); vd.list.style.scrollBehavior = ''; } vd = null; };
  track.addEventListener('pointerup', vend); track.addEventListener('pointercancel', vend);
  track.addEventListener('click', e => { if (vdragged) { e.stopPropagation(); e.preventDefault(); } }, true);

  function sizeCols() {
    const vw = Math.max(0, vp.clientWidth - 6), g = 8, base = st.dia ? 230 : 158;
    const n = Math.max(1, Math.floor((vw + g) / (base + g)));
    const cw = Math.max(60, (vw + g) / n - g);
    track.style.setProperty('--cm-colw', cw + 'px');
    return n * (cw + g);
  }

  function paint(d) {
    pg.lock(!!st.sel);
    track.className = 'cm-track cm-board ' + (st.dia ? 'dia' : 'todos') + (st.sel ? ' has-sel' : '');
    const rows = st.dia ? (st.rows || 8) : Infinity, cols = [], keep = {};
    track.querySelectorAll('.cm-col').forEach(c => { keep[c.dataset.k] = c.querySelector('.cm-list').scrollTop; });
    const aulas = st.dia ? [st.dia] : [...new Set(d.itens.map(x => x.aula))].sort((a, b) => a - b);
    for (const a of aulas) {
      const its = d.itens.filter(x => x.aula === a), vis = its.filter(ok);
      for (let i = 0, n = 0; i < vis.length; i += rows, n++) cols.push({a, n, first: i === 0, items: vis.slice(i, i + rows), nv: vis.length, nt: its.length});
    }
    track.replaceChildren(...(cols.length ? cols.map(c => {
      const list = h('div', {class: 'cm-list'}, c.items.map(it => {
        const b = h('button', {type: 'button', class: 'cm-chip ' + it.status + (st.sel === it.id ? ' on' : ''), title: `${it.nome} (${ST[it.status][1]})`, 'aria-pressed': String(st.sel === it.id),
          onclick: () => select(it)}, h('span', {class: 'cm-g', 'aria-hidden': 'true'}, ST[it.status][0]), h('span', {class: 'cm-cn'}, it.nome), h('span', {class: 'sr-only'}, ' ' + ST[it.status][1]));
        b.dataset.id = it.id; return b;
      }));
      const sec = h('section', {class: 'cm-col', 'aria-label': `Aula ${dd(c.a)}`}, h('h2', {class: 'cm-ch'}, c.first ? `Aula ${dd(c.a)} ` : `Aula ${dd(c.a)} (cont.) `, c.first ? h('span', {class: 'muted'}, `${c.nv}/${c.nt}`) : null), moreBtn('up', list), list, moreBtn('dn', list));
      list.addEventListener('scroll', () => moreState(sec), {passive: true});
      sec.dataset.k = c.a + '-' + c.n; return sec;
    }) : [h('p', {class: 'muted'}, 'Nenhum conceito para este filtro.')]));
    count.textContent = `${d.itens.filter(ok).length} de ${d.itens.length} conceitos`;
    filtros(d);
    pg.update(sizeCols());
    track.querySelectorAll('.cm-col').forEach(c => { c.querySelector('.cm-list').scrollTop = keep[c.dataset.k] || 0; });
    const sync = () => track.querySelectorAll('.cm-col').forEach(moreState);
    sync(); requestAnimationFrame(sync);
  }

  function mark() {
    track.classList.toggle('has-sel', !!st.sel);
    track.querySelectorAll('.cm-chip').forEach(b => { const on = b.dataset.id === st.sel; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); if (!on) b.classList.remove('side-r', 'side-l'); });
    pg.lock(!!st.sel);
  }
  function select(it) {
    st.sel = it.id; dropFly(); mark();
    const chip = chipEl(it.id), col = chip && chip.closest('.cm-col');
    if (col) {
      pg.ensureVisible(col);
      const list = chip.parentElement;
      if (chip.offsetTop - list.offsetTop < list.scrollTop) list.scrollTop = chip.offsetTop - list.offsetTop;
      else if (chip.offsetTop - list.offsetTop + chip.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = chip.offsetTop - list.offsetTop + chip.offsetHeight - list.clientHeight;
    }
    showFly(it);
    if (chip) chip.focus({preventScroll: true});
  }
  function showFly(it) {
    dropFly();
    const chip = chipEl(it.id); if (!chip) return;
    const col = chip.closest('.cm-col');
    const vw = vp.clientWidth, need = 330, maxw = 580;
    const left = col.offsetLeft - pg.off, right = left + col.offsetWidth;
    let l, w, side = '';
    if (vw - right >= need) { l = right; w = Math.min(maxw, vw - right); side = 'r'; }
    else if (left >= need) { w = Math.min(maxw, left); l = left - w; side = 'l'; }
    else { l = 0; w = vw; }
    chip.classList.remove('side-r', 'side-l'); if (side) chip.classList.add('side-' + side);
    fly = h('div', {class: 'cm-fly' + (side ? ' side-' + side : ' full'), role: 'region', 'aria-label': it.nome}, detail(it, () => closeSel(true)));
    fly.style.left = l + 'px'; fly.style.top = '0px'; fly.style.width = w + 'px';
    if (side) {
      // Emenda: apaga o trecho da borda do card que encosta na célula, ligando os dois.
      const join = h('span', {class: 'cm-join', 'aria-hidden': 'true'});
      const list = chip.parentElement;
      const place = () => { const y = col.offsetTop + chip.offsetTop - list.scrollTop + 2; join.style.top = Math.max(0, y) + 'px'; join.style.height = Math.max(4, chip.offsetHeight - 4) + 'px'; join.hidden = y < col.offsetTop + list.offsetTop - 2 || y > col.offsetTop + list.offsetTop + list.clientHeight; };
      place(); list.addEventListener('scroll', place, {passive: true});
      if (typeof ResizeObserver !== 'undefined') { fly._ro = new ResizeObserver(place); fly._ro.observe(list); }
      fly.append(join);
    }
    vp.append(fly);
  }
  function closeSel(refocus) {
    const id = st.sel; st.sel = null; dropFly(); mark();
    if (refocus && id) { const c = chipEl(id); if (c) c.focus({preventScroll: true}); }
  }
  // no documento, e não em root: depois de um clique fora do cartão o foco sai do quadro, e o Esc precisa continuar valendo
  const onEsc = e => {
    if (!root.isConnected) { document.removeEventListener('keydown', onEsc); return; }
    if (e.key === 'Escape' && st.sel && !document.querySelector('dialog[open]')) closeSel(true);
  };
  document.addEventListener('keydown', onEsc);

  const boardView = h('div', {class: 'cm-boardview', hidden: true},
    h('header', {class: 'cm-head'}, h('h1', {}, 'Painel de conceitos'), count, pageInfo, h('button', {type: 'button', class: 'btn ghost sm cm-back', onclick: () => go('home')}, 'Voltar ao início')),
    h('div', {class: 'cm-filters'},
      h('div', {class: 'cm-frow chips'}, h('span', {class: 'cm-fl'}, 'Dia'), chipsDia), h('div', {class: 'cm-frow chips'}, h('span', {class: 'cm-fl'}, 'Tópico'), chipsTop),
      h('div', {class: 'cm-sels'}, selDia, selTop)),
    stage);

  // Tela inicial
  const hTrack = h('div', {class: 'cm-htrack'});
  const hVp = h('div', {class: 'cm-vp'}, hTrack);
  const hStage = h('div', {class: 'cm-stage'}, hVp);
  const home = h('div', {class: 'cm-home'}, hStage);
  const pgH = pager(hVp, hTrack, hStage, null);
  const go = v => {
    st.sel = null; dropFly();
    home.hidden = v !== 'home'; boardView.hidden = v === 'home';
    layout(true);
  };
  const bar = its => {
    const c = {aplica: 0, parcial: 0, planejado: 0}; its.forEach(x => c[x.status]++);
    const t = its.length || 1, txt = `${c.aplica} aplicam, ${c.parcial} em parte, ${c.planejado} só planejados`;
    return h('div', {class: 'cm-bar', role: 'img', 'aria-label': txt, title: txt}, ['aplica', 'parcial', 'planejado'].map(k => h('span', {class: k, style: {width: (100 * c[k] / t) + '%'}})));
  };
  const AULAS = ['Fundamentos de testes', 'Não funcionais, riscos e defeitos', 'Gestão, BDD e Gherkin', 'APIs: REST, SOAP, HTTP', 'Testes de API: Swagger e Bruno', 'IA aplicada a QE', 'Agentes, MCP e skills', 'Playwright, Dia 1', 'Playwright, Dia 2'];
  function buildHome(d) {
    const its = d.itens, n = k => its.filter(x => x.status === k).length;
    const aulaCard = a => { const l = its.filter(x => x.aula === a); return h('button', {type: 'button', class: 'cm-card', onclick: () => { st.dia = a; st.topico = null; go('board'); }},
      h('strong', {}, `Aula ${dd(a)}`), h('span', {class: 'cm-ct'}, AULAS[a - 1]), bar(l), h('span', {class: 'muted small'}, `${l.length} conceitos`)); };
    const topCard = t => { const l = its.filter(x => x.topico === t); return h('button', {type: 'button', class: 'cm-card', onclick: () => { st.topico = t; st.dia = 0; go('board'); }},
      h('strong', {}, t), bar(l), h('span', {class: 'muted small'}, `${l.length} conceitos`)); };
    const ex = its.find(x => x.id === '06-prompt-injection');
    const slide = (cls, ...k) => h('div', {class: 'cm-slide ' + cls}, ...k);
    const passos = [['Conceito da aula', 'Algo que a aula ensinou. Exemplo: “texto de arquivo é dado, não ordem”.'], ['Agente que aplica', 'O agente do pacote que usa esse conceito no trabalho dele.'], ['Arquivo e trecho real', 'Onde isso está escrito de verdade: o arquivo e as linhas copiadas do código.']];
    hTrack.replaceChildren(
      slide('s-intro', h('section', {class: 'cm-intro'},
        h('h1', {}, 'Painel de conceitos'),
        h('p', {class: 'cm-lede'}, 'Cada conceito visto em aula, ligado ao que o projeto realmente pratica.'),
        h('p', {class: 'muted'}, 'O que a aula ensina, o que o agente aplica e a prova disso nos arquivos.'),
        h('div', {class: 'row wrap cm-cta'},
          h('button', {type: 'button', class: 'btn primary', onclick: () => { st.dia = 0; st.topico = null; go('board'); }}, 'Ver todos os conceitos'),
          ex && h('button', {type: 'button', class: 'btn ghost', onclick: () => { st.dia = 0; st.topico = null; go('board'); select(ex); }}, 'Veja um exemplo')))),
      slide('s-sum',
        h('section', {class: 'cm-sum', 'aria-label': 'Resumo'},
          h('p', {class: 'cm-big'}, h('strong', {}, String(its.length)), ' conceitos que algum agente aplica'),
          bar(its),
          h('ul', {class: 'cm-leg'}, [['aplica', 'um agente já faz isso hoje'], ['parcial', 'parte já roda; o resto está planejado'], ['planejado', 'o agente existe como skill, mas ainda não rodou']].map(([k, t]) =>
            h('li', {}, h('span', {class: 'cm-badge ' + k}, ST[k][0] + ' ' + ST[k][1] + ': ' + n(k)), ' ' + t)))),
        h('section', {class: 'cm-flow', 'aria-label': 'Como cada conceito aparece no painel'},
          passos.flatMap(([t, s], i, arr) => [h('div', {class: 'cm-step'}, h('span', {class: 'cm-n'}, String(i + 1)), h('strong', {class: 'cm-st'}, t), h('span', {class: 'cm-sd'}, s)), i < arr.length - 1 ? h('span', {class: 'cm-arrow', 'aria-hidden': 'true'}, '→') : null]))),
      slide('s-aula', h('section', {class: 'cm-grp', 'aria-label': 'Por dia de aula'}, h('h2', {}, 'Por dia de aula'), h('div', {class: 'cm-cards'}, [...new Set(its.map(x => x.aula))].sort((a, b) => a - b).map(aulaCard)))),
      slide('s-top', h('section', {class: 'cm-grp', 'aria-label': 'Por tópico'}, h('h2', {}, 'Por tópico'), h('div', {class: 'cm-cards'}, d.topicos.map(topCard))),
        h('p', {class: 'muted small cm-foot2'}, 'O painel mostra só o que algum agente aplica. Definições e teoria (a maior parte das aulas) ficam nas próprias aulas, fora daqui.')));
  }

  function layout(force) {
    const cp = compact();
    root.classList.toggle('compact', cp);
    if (!DATA) return;
    if (!home.hidden) {
      const vw = hVp.clientWidth;
      home.classList.toggle('cm-pg', cp);
      hTrack.style.setProperty('--vw', vw + 'px');
      pgH.update(vw, cp && vw > 0);
      return;
    }
    const vh = vp.clientHeight, vw = vp.clientWidth;
    if (!vh || !vw) return;
    const ch = parseFloat(getComputedStyle(root).getPropertyValue('--cm-ch')) || 34;
    const rows = Math.max(2, Math.floor((vh - 6 - 25 + 3) / (ch + 3)));
    if (force || rows !== st.rows || vw !== st.vw || vh !== st.vh) {
      st.rows = rows; st.vw = vw; st.vh = vh;
      paint(DATA);
      const it = st.sel && DATA.itens.find(x => x.id === st.sel);
      if (it) { const c = chipEl(it.id); if (c) pg.ensureVisible(c.closest('.cm-col')); showFly(it); }
    }
  }

  // No site: sem o topo; só o botão de tema, na mesma linha de "Sair | Painel de conceitos".
  const crumbs = h('nav', {class: 'crumbs', 'aria-label': 'Você está em'}, h('ol', {}, h('li', {}, h('a', {href: '#home'}, 'Sair')), h('li', {}, h('span', {'aria-current': 'page'}, 'Painel de conceitos'))));
  const siteTheme = document.getElementById('theme');
  if (siteTheme) {
    const tb = h('button', {type: 'button', class: 'btn ghost sm cm-tema', onclick: () => siteTheme.click()});
    const sync = () => { tb.textContent = document.documentElement.dataset.theme === 'dark' ? 'Tema claro' : 'Tema escuro'; };
    sync(); new MutationObserver(sync).observe(document.documentElement, {attributes: true, attributeFilter: ['data-theme']});
    crumbs.append(tb);
  }
  document.documentElement.classList.add('cm-notop');
  const sair = () => { if (!/^#conceitos/.test(location.hash)) { document.documentElement.classList.remove('cm-notop'); removeEventListener('hashchange', sair); } };
  addEventListener('hashchange', sair);
  root.append(crumbs, home, boardView);
  load().then(d => { buildHome(d); filtros(d); layout(true); if (typeof ResizeObserver !== 'undefined') { let raf = 0; const ro = new ResizeObserver(() => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => layout(false)); }); ro.observe(vp); ro.observe(hVp); ro.observe(root); } })
    .catch(() => root.append(h('p', {class: 'muted'}, 'Painel indisponível offline.')));
  return root;
}
