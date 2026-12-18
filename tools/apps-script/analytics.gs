/**
 * Medição de acessos do Guia Academia QE (Google Apps Script, ligado à planilha da turma).
 * Fica no MESMO projeto do ranking (ranking.gs): o doPost do ranking encaminha para cá as mensagens que trazem o campo "a".
 *
 * - Eventos brutos (um por linha) vão para uma planilha PRIVADA criada pelo script no Drive do dono. Quem tem o link da
 *   planilha da turma, que é editável por qualquer pessoa, não enxerga nem altera esses dados.
 * - A aba "Analytics" da planilha da turma recebe só o RESUMO POR DIA (visitas, visitantes, sessões, tempo ativo).
 *   Nenhum nome, caminho de página ou busca vai para lá.
 * - O painel #admin pede os eventos com o código do admin; o script confere o código (SHA-256) antes de devolver qualquer coisa.
 *   Quem soma e agrupa é o navegador (src/analytics-agg.mjs).
 *
 * Passo a passo: docs/analytics.md
 */

const AN_TAB = 'Analytics';            // aba pública, só com o resumo por dia
const AN_RAW_TAB = 'eventos';          // aba da planilha privada
const AN_HEAD = ['t', 'vid', 'sid', 'ev', 'path', 'who', 'p'];
const AN_SALT = 'guia-qe-adm:';
const AN_DEFAULT_HASH = 'a573c70b081dfb19d132d4bf9b4d73516a2f013bae6a3f626f33bdb76593a78f'; // código 000000
const AN_EVENTS = ['session', 'pv', 'hb', 'leave', 'sec', 'click', 'rage', 'dead', 'out', 'dl', 'copy', 'sel', 'print', 'search', 'spick', 'progress', 'err', 'vitals', 'nf', 'net', 'pref', 'pwa', 'view', 'adm_open', 'adm_fail'];
const AN_MAX_ROWS = 150000;            // o painel lê no máximo as últimas 150 mil linhas
const AN_TZ = 'America/Fortaleza';

function anHex_(bytes) { return bytes.map(b => ('0' + (b & 255).toString(16)).slice(-2)).join(''); }
function anSha_(s) { return anHex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8)); }
function anOut_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

function anRawSheet_() {
  const p = PropertiesService.getScriptProperties();
  let ss = null, id = p.getProperty('ANALYTICS_ID');
  if (id) { try { ss = SpreadsheetApp.openById(id); } catch (e) {} }
  if (!ss) { ss = SpreadsheetApp.create('Analytics - eventos (privada, não compartilhar)'); p.setProperty('ANALYTICS_ID', ss.getId()); }
  let sh = ss.getSheetByName(AN_RAW_TAB);
  if (!sh) {
    sh = ss.getSheets()[0]; sh.setName(AN_RAW_TAB);
    sh.getRange('A:G').setNumberFormat('@');           // texto puro: ids parecidos com número não são convertidos
    sh.appendRow(AN_HEAD); sh.setFrozenRows(1);
  }
  return sh;
}

function anCleanStr_(v, max) { return String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').slice(0, max); }

/** Recebe um lote de eventos do site. */
function anAppend_(d) {
  const list = Array.isArray(d.events) ? d.events.slice(0, 100) : [];
  const cache = CacheService.getScriptCache();
  const minute = 'anmin:' + Utilities.formatDate(new Date(), AN_TZ, 'yyyyMMddHHmm');
  const count = Number(cache.get(minute) || 0);
  if (count > 400) return anOut_({ok: false, error: 'muitos envios', retry: true});   // 400 lotes por minuto no total
  cache.put(minute, String(count + 1), 120);
  const now = Date.now(), rows = [];
  list.forEach(e => {
    if (!e || AN_EVENTS.indexOf(e.ev) < 0) return;
    const vid = anCleanStr_(e.vid, 24), sid = anCleanStr_(e.sid, 24);
    if (!/^[A-Za-z0-9]{6,24}$/.test(vid) || !/^[A-Za-z0-9]{6,24}$/.test(sid)) return;
    let t = Number(e.t); if (!(t > now - 7 * 864e5 && t < now + 5 * 60000)) t = now;   // aceita horário do aparelho só se for plausível
    let p = '{}'; try { p = JSON.stringify(e.p && typeof e.p === 'object' ? e.p : {}); } catch (x) {}
    if (p.length > 1500) p = '{}';
    rows.push([Math.round(t), vid, sid, e.ev, anCleanStr_(e.path, 160), anCleanStr_(e.who, 24), p]);
  });
  if (!rows.length) return anOut_({ok: true, n: 0});
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const sh = anRawSheet_(), r = sh.getLastRow() + 1;
    sh.getRange(r, 1, rows.length, 7).setNumberFormat('@').setValues(rows.map(x => x.map(String)));
  } finally { try { lock.releaseLock(); } catch (x) {} }
  return anOut_({ok: true, n: rows.length});
}

function anCheck_(code) {
  const cache = CacheService.getScriptCache();
  const fails = Number(cache.get('anfail') || 0);
  if (fails >= 10) return false;                        // 10 erros em 10 minutos travam as tentativas por um tempo
  const hash = PropertiesService.getScriptProperties().getProperty('ANALYTICS_HASH') || AN_DEFAULT_HASH;
  const ok = anSha_(AN_SALT + String(code || '')) === hash;
  if (!ok) cache.put('anfail', String(fails + 1), 600);
  return ok;
}

function anReadAll_() {
  const sh = anRawSheet_(), last = sh.getLastRow();
  if (last < 2) return [];
  const first = Math.max(2, last - AN_MAX_ROWS + 1);
  return sh.getRange(first, 1, last - first + 1, 7).getValues().map(r => {
    let p = {}; try { p = JSON.parse(r[6]); } catch (x) {}
    return {t: Number(r[0]), vid: String(r[1]), sid: String(r[2]), ev: String(r[3]), path: String(r[4]), who: r[5] ? String(r[5]) : null, p: p};
  });
}

/** Painel: confere o código e devolve os eventos. Também atualiza o resumo da aba Analytics. */
function anRead_(d) {
  if (!anCheck_(d.code)) return anOut_({ok: false, error: 'forbidden'});
  const rows = anReadAll_();
  try { anSummary_(rows); } catch (e) {}
  return anOut_({ok: true, now: Date.now(), rows: rows});
}

/** Resumo por dia na aba pública "Analytics": só números, sem nomes nem páginas. */
function anSummary_(rows) {
  const day = t => Utilities.formatDate(new Date(t), AN_TZ, 'yyyy-MM-dd');
  const days = {}, pg = {};
  const get = k => days[k] || (days[k] = {pv: 0, v: {}, s: {}, act: 0});
  rows.forEach(e => {
    if (e.ev === 'pv') { const x = get(day(e.t)); x.pv++; x.v[e.vid] = 1; x.s[e.sid] = 1; }
    else if ((e.ev === 'hb' || e.ev === 'leave') && e.p && e.p.pg != null) {
      const k = String(e.p.pg), g = pg[k] || (pg[k] = {t: e.t, act: 0});
      g.t = Math.min(g.t, e.t); g.act = Math.max(g.act, Number(e.p.act) || 0);
    }
  });
  Object.keys(pg).forEach(k => { get(day(pg[k].t)).act += pg[k].act / 1000; });
  const out = Object.keys(days).sort().map(k => [k, days[k].pv, Object.keys(days[k].v).length, Object.keys(days[k].s).length, Math.round(days[k].act / 60)]);
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(AN_TAB) || ss.insertSheet(AN_TAB);
  const head = ['Dia', 'Visitas (páginas vistas)', 'Visitantes', 'Sessões', 'Tempo ativo (min)'];
  sh.clearContents();
  sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold');
  if (out.length) { sh.getRange(2, 1, out.length, head.length).setNumberFormat('@').setValues(out.map(r => r.map(String))); }
  sh.getRange(1, 7).setValue('Atualizado em ' + Utilities.formatDate(new Date(), AN_TZ, 'dd/MM/yyyy HH:mm') + '. Resumo gerado pelo script; os eventos brutos ficam numa planilha privada.');
  sh.setFrozenRows(1);
}

/** Roda a cada hora (gatilho criado por configurarAnalytics) para manter a aba Analytics em dia. */
function atualizarResumo() { anSummary_(anReadAll_()); }

/** Execute uma vez pelo editor (botão Executar): cria a planilha privada, o resumo e o gatilho horário. */
function configurarAnalytics() {
  anRawSheet_();
  atualizarResumo();
  const has = ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === 'atualizarResumo');
  if (!has) ScriptApp.newTrigger('atualizarResumo').timeBased().everyHours(1).create();
  Logger.log('Pronto. Planilha privada com os eventos: ' + SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('ANALYTICS_ID')).getUrl());
}

/** Para trocar o código do admin: execute trocarCodigo('seu novo código') pelo editor e atualize ADMIN_HASH em src/analytics-config.mjs com o valor mostrado no registro. */
function trocarCodigo(novo) {
  if (!novo) throw new Error('Informe o novo código: trocarCodigo("123456")');
  const h = anSha_(AN_SALT + String(novo));
  PropertiesService.getScriptProperties().setProperty('ANALYTICS_HASH', h);
  Logger.log('ADMIN_HASH = ' + h);
}

/** Chamado pelo doPost do ranking.gs quando a mensagem traz o campo "a". */
function analyticsPost_(d) {
  try {
    if (d.a === 'ev') return anAppend_(d);
    if (d.a === 'raw') return anRead_(d);
    return anOut_({ok: false, error: 'ação inválida'});
  } catch (err) { return anOut_({ok: false, error: String(err), retry: true}); }
}
