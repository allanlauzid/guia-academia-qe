import {put} from './study.mjs';
export function syncLegacyProgress(state,old,catalog,at=Date.now(),edited=0){
 for(const {id} of catalog){if(!Object.hasOwn(old||{},id)||typeof old[id]!=='boolean')continue;const existing=state.records.find(r=>r.kind==='progress'&&r.id===id);if(existing?.value.completed===old[id])continue;if(!existing&&old[id]===true&&state.resets.some(r=>(r.ids===null||r.ids.includes(id))&&r.at>=edited))continue;state=put(state,{kind:'progress',id,entityId:id,value:{completed:old[id]},updatedAt:at});}return state;
}
export function writeLegacyProgress(storage,state,catalog){const done={};for(const {id} of catalog)done[id]=state.records.some(r=>r.kind==='progress'&&r.id===id&&r.value.completed);storage.setItem('qe-done',JSON.stringify(done));}
export function clearLearningLegacy(storage,ids){if(ids===null){for(const k of ['qe-done','qe-quiz','qe-flashLevels','qe-errors'])storage.removeItem(k);}}
export async function clearOffline(scope){if(globalThis.navigator?.serviceWorker)for(const r of await navigator.serviceWorker.getRegistrations())if(r.scope===scope)await r.unregister();if(globalThis.caches)for(const k of await caches.keys())if(['guia-qa-shell-','guia-qa-pack-'].some(p=>k.startsWith(p+encodeURIComponent(scope)+'-')))await caches.delete(k);}
export function rememberReading(storage,route,y){try{const m=JSON.parse(storage.getItem('guia-qa-reading')||'{}');m[route]=Math.max(0,Math.round(y));storage.setItem('guia-qa-reading',JSON.stringify(m));}catch{}}
export function restoreReading(storage,route){try{const y=JSON.parse(storage.getItem('guia-qa-reading')||'{}')[route];if(Number.isFinite(y))requestAnimationFrame(()=>window.scrollTo(0,y));}catch{}}
