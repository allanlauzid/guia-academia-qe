// "Sobre o aplicativo": versão efetivamente carregada, timestamps, build, cache e atualização.
// A fonte é data/build-info.json, gerado por tools/build.py e servido pelo mesmo cache do Service Worker
// que serve o restante do app: a versão exibida é a dos arquivos que o usuário está usando.
import {h, md, icon, toast} from './ui.mjs';
import {S} from './store.mjs';
import {updateState, checkForUpdate, forceUpdate} from './pwa.mjs';

const REPO = 'https://github.com/allanlauzid/guia-academia-qe';
const local = iso => iso ? new Intl.DateTimeFormat('pt-BR', {dateStyle: 'long', timeStyle: 'short', timeZone: 'America/Recife'}).format(new Date(iso)) : 'não registrado';
const day = d => d ? new Intl.DateTimeFormat('pt-BR', {dateStyle: 'long', timeZone: 'UTC'}).format(new Date(d + 'T12:00:00Z')) : 'não confirmada';

export function techInfo() {
  const b = S.build || {}, u = updateState();
  return [['Aplicativo', 'Guia Academia QE'], ['Versão do app', b.app_version], ['Versão do conteúdo', b.content_version], ['Conteúdo atualizado em', b.content_updated_at],
    ['Concepção do projeto', b.created_at], ['Build', b.build_id], ['Gerado em (UTC)', b.built_at], ['Commit', b.commit || 'não registrado'], ['Canal', b.channel],
    ['Service Worker / cache', b.cache_id], ['Ambiente', `${u.standalone ? 'app instalado' : 'navegador'} · ${navigator.onLine ? 'online' : 'offline'}`], ['Atualização', u.label]];
}

// Texto "Sobre o projeto": vem de data/about-project.json (editável sem mexer no código).
function projectBlock() {
  const box = h('details', {class: 'about-more about-project'}, h('summary', {}, 'Sobre o projeto'), h('p', {class: 'muted'}, 'Carregando…'));
  fetch('data/about-project.json').then(r => r.json()).then(a => {
    const list = items => h('ul', {}, items.map(t => h('li', {html: md(t)})));
    box.replaceChildren(h('summary', {}, a.title), h('p', {html: md(a.intro)}),
      h('h3', {}, a.source.title), h('p', {html: md(a.source.text)}),
      h('h3', {}, a.applied.title), list(a.applied.items),
      h('h3', {}, a.planned.title), h('p', {html: md(a.planned.text)}),
      h('h3', {}, a.how.title), list(a.how.items),
      h('p', {class: 'muted'}, a.footer));
  }).catch(() => box.replaceChildren(h('summary', {}, 'Sobre o projeto'), h('p', {class: 'muted'}, 'Texto indisponível offline.')));
  return box;
}

// Link do repositório clicável, dentro de uma caixa (corta com "..." se não couber) e botão Copy no fim.
function repoBox() {
  const link = h('a', {class: 'field', id: 'about-repo', href: REPO, target: '_blank', rel: 'noopener', title: REPO, 'aria-label': `${REPO} (abre em nova aba)`}, REPO);
  const copy = h('button', {class: 'btn ghost', type: 'button', 'aria-label': 'Copy: copiar o link do repositório', onclick: async () => {
    let ok = true;
    try { await navigator.clipboard.writeText(REPO); } catch { const a = h('textarea', {style: {position: 'fixed', top: '0', opacity: '0'}}); a.value = REPO; copy.after(a); a.select(); try { ok = document.execCommand('copy'); } catch { ok = false; } a.remove(); copy.focus(); }
    toast(ok ? 'Link do repositório copiado' : 'Não foi possível copiar', ok ? undefined : 'err');
  }}, 'Copy');
  return h('div', {class: 'about-repo'}, h('span', {class: 'about-repo-t'}, 'Repositório do projeto'), h('div', {class: 'about-repo-row'}, link, copy));
}

export function openAbout() {
  const b = S.build || {}, u = updateState();
  const rows = (list) => h('dl', {class: 'about-dl'}, list.flatMap(([k, v]) => [h('dt', {}, k), h('dd', {}, v ?? '—')]));
  const status = h('p', {class: 'about-status', role: 'status'}, h('span', {class: 'status-dot ' + (u.waiting ? 'warn' : 'ok')}), u.label);
  const d = h('dialog', {class: 'dlg about', 'aria-labelledby': 'about-t'},
    h('div', {class: 'about-head'}, h('span', {class: 'mark', 'aria-hidden': 'true'}, 'QE'), h('div', {}, h('h2', {id: 'about-t', tabindex: '-1', autofocus: ''}, 'Guia Academia QE'), h('p', {class: 'muted'}, 'Material independente de estudo. Sem vínculo oficial com a Accenture ou o ISTQB.'))),
    repoBox(),
    rows([['Versão carregada', 'v' + (b.app_version || '?')], ['Conteúdo didático', b.content_version], ['Esta versão foi gerada em', local(b.built_at)], ['Concepção do projeto', day(b.created_at)]]),
    status,
    projectBlock(),
    h('details', {class: 'about-more'}, h('summary', {}, 'Detalhes técnicos'), rows(techInfo().slice(4))),
    h('div', {class: 'row wrap'},
      h('button', {class: 'btn ghost sm', onclick: async () => { const t = techInfo().map(([k, v]) => `${k}: ${v ?? '—'}`).join('\n'); try { await navigator.clipboard.writeText(t); toast('Informações técnicas copiadas'); } catch { toast('Não foi possível copiar', 'err'); } }}, 'Copiar informações técnicas'),
      h('button', {class: 'btn ghost sm', onclick: async () => { status.lastChild.textContent = 'Verificando…'; const r = await checkForUpdate(); status.lastChild.textContent = r; }}, 'Verificar atualizações'),
      h('button', {class: 'btn ghost sm', onclick: () => { d.close(); forceUpdate(); }}, icon('replay', 14), 'Forçar atualização'),
      h('a', {class: 'btn ghost sm', href: '#changelog', onclick: () => d.close()}, 'Histórico de versões'),
      h('a', {class: 'btn ghost sm', href: REPO, target: '_blank', rel: 'noopener'}, 'Repositório público'),
      h('a', {class: 'btn sm lab-btn about-lab', href: '#laboratorio', onclick: () => d.close()}, 'Laboratório de QA'),
      h('a', {class: 'btn ghost sm about-lab', href: '#conceitos', onclick: () => d.close()}, 'Painel de conceitos')),
    h('form', {method: 'dialog', class: 'row end'}, h('button', {class: 'btn primary'}, 'Fechar')));
  d.addEventListener('close', () => d.remove());
  d.addEventListener('click', e => { if (e.target === d) d.close(); });
  document.body.append(d); d.showModal();
}

export function viewChangelog() {
  const root = h('div', {class: 'page narrow'});
  root.append(h('header', {class: 'page-head'}, h('h1', {}, 'Histórico de versões'), h('p', {class: 'lede'}, 'Resumo do CHANGELOG.md do repositório. Só aparecem versões com registro verificável.')));
  for (const r of S.changelog?.releases || []) {
    const sec = h('section', {class: 'release'}, h('h2', {}, r.version + (r.date ? ` · ${day(r.date)}` : '')));
    for (const [cat, items] of Object.entries(r.sections)) sec.append(h('h3', {}, cat), h('ul', {}, items.map(t => h('li', {html: md(t)}))));
    root.append(sec);
  }
  if (!S.changelog) root.append(h('p', {}, 'Histórico indisponível offline.'));
  return root;
}
export const aboutButton = () => h('button', {id: 'about', class: 'icon-btn', type: 'button', 'aria-label': 'Sobre o aplicativo', 'aria-haspopup': 'dialog', onclick: openAbout}, icon('info'));
