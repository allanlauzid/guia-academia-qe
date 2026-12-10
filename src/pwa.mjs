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

function offerUpdate() {
  const bar = $('update-bar'); if (!bar || !registration?.waiting || !navigator.serviceWorker.controller) return;
  bar.hidden = false;
  bar.replaceChildren(icon('sparkle', 16), h('span', {}, 'Há uma versão nova do Guia. Seu progresso, favoritos e anotações são mantidos.'), h('button', {class: 'btn sm light', onclick: async () => {
    if (await confirmDialog({title: 'Atualizar agora?', body: 'A página será recarregada. Seu progresso está salvo; só textos que você estiver digitando agora podem se perder.', confirm: 'Atualizar'})) { reloading = true; registration.waiting.postMessage({type: 'SKIP_WAITING'}); }
  }}, 'Atualizar'), h('button', {class: 'icon-btn sm', 'aria-label': 'Dispensar', onclick: () => { bar.hidden = true; }}, icon('x', 16)));
}
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (reloading) location.reload(); });
  navigator.serviceWorker.register('./sw.js').then(reg => {
    registration = reg; offerUpdate();
    reg.addEventListener('updatefound', () => reg.installing?.addEventListener('statechange', offerUpdate));
  }).catch(() => {});
}

/** Estado de atualização: versão carregada x versão nova aguardando ativação. */
export function updateState() {
  const waiting = !!(registration?.waiting && navigator.serviceWorker?.controller);
  return {waiting, standalone: installed(), label: !('serviceWorker' in navigator) ? 'Atualização automática indisponível neste navegador' : waiting ? 'Uma versão nova foi baixada e aguarda ativação (use "Atualizar" na barra superior)' : registration ? 'Nenhuma versão nova aguardando ativação' : 'Service Worker ainda não registrado'};
}
export async function checkForUpdate() {
  if (!registration) return updateState().label;
  if (!navigator.onLine) return 'Sem conexão: não é possível verificar agora';
  try { await registration.update(); } catch { return 'Não foi possível verificar agora'; }
  await new Promise(r => setTimeout(r, 1200));
  offerUpdate();
  return registration.waiting ? 'Há uma versão nova pronta para ativar' : registration.installing ? 'Baixando uma versão nova…' : 'Você já está na versão mais recente publicada';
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
    promptEvent && !installed() ? h('button', {class: 'btn primary', onclick: () => $('install').click()}, icon('install', 16), 'Instalar aplicativo') : null,
    h('button', {class: 'btn ghost', onclick: async () => { try { const ok = await navigator.storage?.persist?.(); toast(ok ? 'Persistência concedida' : 'O navegador não concedeu persistência', ok ? 'ok' : 'err'); refresh(); } catch (e) { toast(e.message, 'err'); } }}, 'Pedir armazenamento persistente'),
    h('button', {class: 'btn ghost', onclick: async () => {
      if (!await confirmDialog({title: 'Remover arquivos offline?', body: 'Seu progresso é preservado. Para baixar de novo, abra o Guia com internet.', confirm: 'Remover'})) return;
      try { for (const r of await navigator.serviceWorker.getRegistrations()) if (r.scope === scope()) await r.unregister(); for (const k of await caches.keys()) if (['guia-qa-shell-', 'guia-qa-pack-'].some(p => k.startsWith(p + encodeURIComponent(scope()) + '-'))) await caches.delete(k); toast('Arquivos offline removidos'); refresh(); } catch (e) { toast(e.message, 'err'); }
    }}, 'Remover arquivos offline'));
  if (!installed() && !promptEvent) root.append(h('p', {class: 'muted small'}, 'Para instalar: no Chrome ou Edge, use o ícone de instalação na barra de endereço; no Safari do iPhone, Compartilhar › Adicionar à Tela de Início.'));
  refresh();
}
