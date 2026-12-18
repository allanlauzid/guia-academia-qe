// Dados locais dos minigames (localStorage). Histórico = o que a pessoa jogou e conquistou; preferências = ajustes que não são progresso.
export const MG_HISTORY = ['guia-qa-mg-records', 'guia-qa-mg-queue', 'guia-qa-mg-rank', 'guia-qa-mg-trilhas', 'guia-qa-mg-trilha-atual', 'guia-qa-supergame', 'guia-qa-supergame-recorde'];
export const MG_PREFS = ['guia-qa-mg-nick', 'guia-qa-mg-sound', 'guia-qa-mg-aviso', 'guia-qa-mg-shake', 'guia-qa-supergame-visto', 'guia-qa-tp-mola-tutorial'];
export const MG_ALL = [...MG_HISTORY, ...MG_PREFS];

export function mgSnapshot(storage, keys = MG_HISTORY) {
  const out = {};
  for (const k of keys) { try { const v = storage.getItem(k); if (v !== null) out[k] = v; } catch {} }
  return out;
}
export function mgClear(storage, keys = MG_HISTORY) {
  for (const k of keys) { try { storage.removeItem(k); } catch {} }
}
export function mgRestore(storage, snap, keys = MG_HISTORY) {
  for (const k of keys) { try { Object.hasOwn(snap || {}, k) ? storage.setItem(k, snap[k]) : storage.removeItem(k); } catch {} }
}
export function mgHasHistory(storage) {
  return MG_HISTORY.some(k => { try { return storage.getItem(k) !== null; } catch { return false; } });
}
