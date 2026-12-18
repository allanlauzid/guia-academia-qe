/**
 * Ranking dos minigames do Guia Academia QE (Google Apps Script, ligado à planilha da turma).
 *
 * - doPost: recebe uma pontuação do site, valida, assina com HMAC-SHA256 e grava na aba do jogo e na planilha de reserva (privada).
 * - doGet:  devolve o top 10 de um jogo. Confere a assinatura de cada linha da aba pública: linha alterada por terceiros
 *           fica de fora e é pintada de vermelho; linha apagada é restaurada a partir da reserva.
 *
 * A chave secreta é criada na primeira execução e fica nas Propriedades do script (ninguém a vê pela planilha nem pelo site).
 * Passo a passo de instalação: docs/ranking-minigames.md
 */

// Nome de cada aba (igual ao nome da aba na planilha) → pontuação máxima aceita.
const TABS = {'KaRoop': 6000, 'Tepow Ran': 500000, 'Forca': 5000};
const HEAD = ['Data e hora', 'Nome', 'Pontuação', 'Assinatura', 'ID da partida', 'Acertos', 'Duração (s)', 'Versão do site'];
const TZ = 'America/Fortaleza';

function key_() {
  const p = PropertiesService.getScriptProperties();
  let k = p.getProperty('HMAC_KEY');
  if (!k) { k = Utilities.getUuid() + Utilities.getUuid(); p.setProperty('HMAC_KEY', k); }
  return k;
}
function sign_(v) {
  const bytes = Utilities.computeHmacSha256Signature(v.map(String).join('|'), key_());
  return bytes.map(b => ('0' + (b & 255).toString(16)).slice(-2)).join('');
}
function backup_() {
  const p = PropertiesService.getScriptProperties();
  const id = p.getProperty('BACKUP_ID');
  if (id) { try { return SpreadsheetApp.openById(id); } catch (e) {} }
  const ss = SpreadsheetApp.create('Ranking minigames - reserva (privada, não compartilhar)');
  p.setProperty('BACKUP_ID', ss.getId());
  return ss;
}
function sheet_(ss, name) {
  let sh = ss.getSheetByName(name);
  if (!sh) sh = ss.insertSheet(name);
  if (sh.getLastRow() === 0) { sh.getRange('A:H').setNumberFormat('@'); sh.appendRow(HEAD); sh.setFrozenRows(1); }
  return sh;
}
function append_(sh, row) {
  const r = sh.getLastRow() + 1;
  const range = sh.getRange(r, 1, 1, row.length);
  range.setNumberFormat('@');               // texto puro: a planilha não converte data nem número, e a assinatura continua batendo
  range.setValues([row.map(String)]);
}
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function clean_(s) { return String(s || '').replace(/[\u0000-\u001f<>"'`]/g, '').replace(/^[=+\-@\s]+/, '').replace(/\s+/g, ' ').trim().slice(0, 24); }
function int_(v, min, max) { const n = Math.round(Number(v)); return Number.isFinite(n) && n >= min && n <= max ? n : null; }

function doPost(e) {
  // Mensagens da medição de acessos (campo "a") vão para analytics.gs, sem passar pela trava do ranking.
  try { const m = JSON.parse(e.postData.contents); if (m && m.a) return analyticsPost_(m); } catch (err) {}
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    const d = JSON.parse(e.postData.contents);
    const tab = String(d.game || '');
    if (!(tab in TABS)) return out_({ok: false, error: 'jogo inválido'});
    const nome = clean_(d.nome);
    const pontos = int_(d.pontuacao, 0, TABS[tab]);
    const id = String(d.id || '');
    const acertos = d.acertos === '' ? '' : int_(d.acertos, 0, 100000);
    const duracao = int_(d.duracao, 0, 7200);
    const versao = String(d.versao || '').replace(/[^0-9.]/g, '').slice(0, 12);
    if (!nome || pontos === null || duracao === null || acertos === null || !/^[0-9a-f-]{36}$/i.test(id)) return out_({ok: false, error: 'dados inválidos'});
    if (tab === 'Tepow Ran' && pontos > duracao * 800 + 3000) return out_({ok: false, error: 'pontuação incompatível com a duração'});
    if (tab !== 'Tepow Ran' && duracao < 5 && pontos > 0) return out_({ok: false, error: 'partida curta demais'});
    const cache = CacheService.getScriptCache();
    if (cache.get('id:' + id)) return out_({ok: true, dup: true});
    const minute = 'min:' + Utilities.formatDate(new Date(), TZ, 'yyyyMMddHHmm');
    const count = Number(cache.get(minute) || 0);
    if (count > 60) return out_({ok: false, error: 'muitos envios; tente em instantes', retry: true});
    cache.put(minute, String(count + 1), 120); cache.put('id:' + id, '1', 21600);
    const when = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm:ss');
    const row = [when, nome, pontos, '', id, acertos, duracao, versao];
    row[3] = sign_([when, nome, pontos, id, acertos, duracao, versao]);
    append_(sheet_(SpreadsheetApp.getActiveSpreadsheet(), tab), row);
    append_(sheet_(backup_(), tab), row);
    return out_({ok: true});
  } catch (err) {
    return out_({ok: false, error: String(err), retry: true});
  } finally {
    try { lock.releaseLock(); } catch (e) {}
  }
}

function valid_(r) { return r[3] && String(r[3]) === sign_([r[0], r[1], r[2], r[4], r[5], r[6], r[7]]); }

function doGet(e) {
  const tab = String((e && e.parameter && e.parameter.game) || '');
  const limit = Math.min(50, Number((e && e.parameter && e.parameter.limit) || 10));
  if (!(tab in TABS)) return out_({ok: false, error: 'jogo inválido'});
  const pub = sheet_(SpreadsheetApp.getActiveSpreadsheet(), tab);
  const bak = sheet_(backup_(), tab);
  const read = sh => sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 8).getDisplayValues() : [];
  // 1) confere a aba pública: linha com assinatura que não bate fica vermelha e é ignorada
  const pubRows = read(pub), seen = {};
  pubRows.forEach((r, i) => {
    const ok = valid_(r) && !seen[r[4]];
    if (ok) seen[r[4]] = true;
    pub.getRange(i + 2, 1, 1, 8).setBackground(ok ? null : '#F8D7DA');
  });
  // 2) a reserva é a fonte de verdade: o que sumiu da aba pública volta
  const bakRows = read(bak).filter(valid_);
  const missing = bakRows.filter(r => !seen[r[4]]);
  missing.forEach(r => append_(pub, r));
  // 3) ranking: melhor pontuação de cada nome
  const best = {};
  bakRows.forEach(r => { const k = r[1].toLowerCase(), p = Number(r[2]); if (!best[k] || p > best[k].p) best[k] = {nome: r[1], p, data: r[0]}; });
  const rows = Object.values(best).sort((a, b) => b.p - a.p).slice(0, limit).map(x => ({nome: x.nome, pontuacao: x.p, data: x.data}));
  return out_({ok: true, rows, restauradas: missing.length});
}

/** Execute uma vez pelo editor (botão Executar) para criar as abas, a reserva e autorizar o script. */
function configurar() {
  Object.keys(TABS).forEach(t => { sheet_(SpreadsheetApp.getActiveSpreadsheet(), t); sheet_(backup_(), t); });
  key_();
  Logger.log('Pronto. Reserva privada: ' + backup_().getUrl());
}
