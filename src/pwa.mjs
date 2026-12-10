// PWA: instalação opcional, estado de conexão, atualização do Service Worker e downloads offline.
import {h, icon, toast, confirmDialog} from './ui.mjs';

const $ = id => document.getElementById(id);
const scope = () => new URL('./', location.href).href;
let promptEvent = null, registration = null, reloading = false;

const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
function installState() { const b = $('install'); if (b) b.hidden = installed() || !promptEvent; }
addEventListener('beforeinstallprompt', e => { e.preventDefault(); promptEvent = e; installState(); });
addEventListener('appinstalled', () => { promptEvent = null; installState(); toast('Aplicativo instalado'); });
$('install')?.addEventListener('click', async () => { if (!promptEvent) return; await promptEvent.prompt(); promptEvent = null; installState(); });
installState();

function net() {
  const el = $('net'); if (!el) return;
  el.hidden = navigator.onLine;
  el.replaceChildren(icon('offline', 14), h('span', {}, 'Offline · seu progresso continua sendo salvo'));
}
addEventListener('online', () => { net(); toast('Conexão restabelecida'); });
addEventListener('offline', net);
net();

/* ---------- Atualização ----------
   O Service Worker guarda o app para uso offline. Sem cuidado, quem já entrou continua vendo a versão antiga.
   Aqui o app: (1) confere se há versão nova ao abrir, ao voltar para a aba, ao reconectar e a cada 15 min;
   (2) aplica sozinho num momento seguro (logo ao abrir, ao trocar de tela ou com a aba em segundo plano),
   nunca durante um minigame, um diálogo aberto ou um texto sendo digitado; (3) oferece "Forçar atualização". */
const OPENED = performance.now();
let interacted = false, lastCheck = 0;
addEventListener('pointerdown', () => { interacted = true; }, {once: true, capture: true});
addEventListener('keydown', () => { interacted = true; }, {once: true, capture: true});
const waiting = () => !!(registration?.waiting && navigator.serviceWorker?.controller);
function busy() {
  const el = document.activeElement;
  return document.documentElement.classList.contains('gm') || !!document.querySelector('dialog[open]') ||
    (el && (el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && !['checkbox', 'radio', 'button'].includes(el.type))) && el.value);
}
function applyUpdate() {
  if (!waiting() || reloading) return false;
  reloading = true;
  try { sessionStorage.setItem('guia-qa-updated', '1'); } catch {}
  registration.waiting.postMessage({type: 'SKIP_WAITING'});
  setTimeout(() => location.reload(), 3000); // se o controllerchange não chegar, recarrega mesmo assim
  return true;
}
// momento seguro para aplicar sem atrapalhar
function maybeApply(reason) {
  if (!waiting() || busy()) return false;
  if (reason === 'load' && (interacted || performance.now() - OPENED > 8000)) return false;
  return applyUpdate();
}
function offerUpdate() {
  if (!waiting()) return;
  if (maybeApply('load') || (document.hidden && maybeApply('hidden'))) return;
  const bar = $('update-bar'); if (!bar) return;
  bar.hidden = false;
  bar.replaceChildren(icon('sparkle', 16), h('span', {}, 'Versão nova do Guia pronta. Ela entra sozinha na próxima troca de tela; seu progresso é mantido.'),
    h('button', {class: 'btn sm light', onclick: () => applyUpdate()}, 'Atualizar agora'),
    h('button', {class: 'icon-btn sm', 'aria-label': 'Dispensar', onclick: () => { bar.hidden = true; }}, icon('x', 16)));
}
async function check(force = false) {
  if (!registration || !navigator.onLine) return;
  if (!force && Date.now() - lastCheck < 60e3) return;
  lastCheck = Date.now();
  try { await registration.update(); } catch {}
}
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (reloading) location.reload(); });
  // updateViaCache 'none': o navegador nunca usa o cache HTTP para conferir o sw.js (no GitHub Pages ele vale 10 min)
  navigator.serviceWorker.register('./sw.js', {updateViaCache: 'none'}).then(reg => {
    registration = reg; offerUpdate();
    reg.addEventListener('updatefound', () => reg.installing?.addEventListener('statechange', offerUpdate));
    check(true);
  }).catch(() => {});
  document.addEventListener('visibilitychange', () => { if (document.hidden) maybeApply('hidden'); else check(); });
  addEventListener('online', () => check(true));
  addEventListener('hashchange', () => maybeApply('route'));
  setInterval(() => check(true), 15 * 60e3);
  try { if (sessionStorage.getItem('guia-qa-updated')) { sessionStorage.removeItem('guia-qa-updated'); setTimeout(() => toast('Guia atualizado para a versão mais recente'), 600); } } catch {}
}

/** Estado de atualização: versão carregada x versão nova aguardando ativação. */
export function updateState() {
  const w = waiting();
  return {waiting: w, standalone: installed(), label: !('serviceWorker' in navigator) ? 'Atualização automática indisponível neste navegador' : w ? 'Uma versão nova foi baixada e entra na próxima troca de tela' : registration ? 'Você está na versão mais recente que este aparelho conhece' : 'Service Worker ainda não registrado'};
}
export async function checkForUpdate() {
  if (!registration) return updateState().label;
  if (!navigator.onLine) return 'Sem conexão: não é possível verificar agora';
  try { await registration.update(); } catch { return 'Não foi possível verificar agora'; }
  await new Promise(r => setTimeout(r, 1200));
  offerUpdate();
  return registration.waiting ? 'Há uma versão nova pronta: use "Atualizar agora"' : registration.installing ? 'Baixando uma versão nova…' : 'Você já está na versão mais recente publicada';
}
/** Forçar atualização: busca a versão publicada direto do servidor, troca os arquivos guardados e recarrega. Progresso, favoritos e anotações ficam. */
export async function forceUpdate() {
  if (!navigator.onLine) { toast('Sem conexão: conecte-se para atualizar', 'err'); return; }
  toast('Buscando a versão mais recente…');
  try {
    if (registration) {
      try { await registration.update(); } catch {}
      const t0 = Date.now();
      while (registration.installing && Date.now() - t0 < 15000) await new Promise(r => setTimeout(r, 250));
      if (waiting()) { applyUpdate(); return; }
    }
    // Sem versão nova do Service Worker: renova cada arquivo, ignorando o cache HTTP, e limpa os arquivos guardados.
    let files = [];
    try { const txt = await (await fetch('sw.js', {cache: 'no-store'})).text(); files = JSON.parse(txt.match(/const FILES = (\[[\s\S]*?\]);/)[1]); } catch {}
    await Promise.allSettled(['./', 'index.html', 'sw.js', ...files].map(f => fetch(f, {cache: 'reload'})));
    if ('caches' in window) for (const k of await caches.keys()) if (k.startsWith('guia-qa-shell-' + encodeURIComponent(scope()) + '-')) await caches.delete(k);
    if ('serviceWorker' in navigator) for (const r of await navigator.serviceWorker.getRegistrations()) if (r.scope === scope()) await r.unregister();
    try { sessionStorage.setItem('guia-qa-updated', '1'); } catch {}
    location.reload();
  } catch (e) { toast('Não foi possível atualizar: ' + e.message, 'err'); }
}

export async function mountOffline(root) {
  const info = h('p', {class: 'muted'}, 'Verificando…');
  const actions = h('div', {class: 'row wrap'});
  root.append(h('p', {}, 'O Guia funciona offline depois da primeira visita: as aulas e o Guia QA ficam guardados no navegador. Recursos externos (links do acervo) precisam de internet.'), info, actions);
  const refresh = async () => {
    try {
      const e = await navigator.storage?.estimate?.();
      const p = await navigator.storage?.persisted?.();
      const keys = 'caches' in window ? await caches.keys() : [];
      const has = keys.some(k => k.startsWith('guia-qa-shell-' + encodeURIComponent(scope()) + '-'));
      info.replaceChildren(h('span', {class: 'status-dot ' + (has ? 'ok' : '')}), `${has ? 'Conteúdo disponível offline.' : 'Conteúdo offline ainda não baixado: reabra a página com internet.'} ${e ? `Espaço usado: ${Math.max(1, Math.round(e.usage / 1024 / 1024))} MB.` : ''} ${p ? 'Armazenamento persistente concedido.' : 'O navegador pode limpar os dados se faltar espaço.'}`);
    } catch (err) { info.textContent = 'Diagnóstico indisponível: ' + err.message; }
  };
  actions.append(
    h('button', {class: 'btn ghost', onclick: forceUpdate}, icon('replay', 16), 'Forçar atualização'),
    promptEvent && !installed() ? h('button', {class: 'btn primary', onclick: () => $('install').click()}, icon('install', 16), 'Instalar aplicativo') : null,
    h('button', {class: 'btn ghost', onclick: async () => { try { const ok = await navigator.storage?.persist?.(); toast(ok ? 'Persistência concedida' : 'O navegador não concedeu persistência', ok ? 'ok' : 'err'); refresh(); } catch (e) { toast(e.message, 'err'); } }}, 'Pedir armazenamento persistente'),
    h('button', {class: 'btn ghost', onclick: async () => {
      if (!await confirmDialog({title: 'Remover arquivos offline?', body: 'Seu progresso é preservado. Para baixar de novo, abra o Guia com internet.', confirm: 'Remover'})) return;
      try { for (const r of await navigator.serviceWorker.getRegistrations()) if (r.scope === scope()) await r.unregister(); for (const k of await caches.keys()) if (['guia-qa-shell-', 'guia-qa-pack-'].some(p => k.startsWith(p + encodeURIComponent(scope()) + '-'))) await caches.delete(k); toast('Arquivos offline removidos'); refresh(); } catch (e) { toast(e.message, 'err'); }
    }}, 'Remover arquivos offline'));
  if (!installed() && !promptEvent) root.append(h('p', {class: 'muted small'}, 'Para instalar: no Chrome ou Edge, use o ícone de instalação na barra de endereço; no Safari do iPhone, Compartilhar › Adicionar à Tela de Início.'));
  refresh();
}
