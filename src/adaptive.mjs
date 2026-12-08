export const DAY=86400000;
export function reviewRecord(card,grade,previous,now=Date.now()){
 if(!['again','hard','good','easy'].includes(grade))throw Error('Avaliação inválida');
 const old=Number(previous?.value?.interval)||0;
 const interval=grade==='again'?0:grade==='hard'?Math.max(1,Math.round(old*1.2)):grade==='good'?Math.max(1,old*2):Math.max(3,old*3);
 return {kind:'reviews',id:card.id,entityId:card.module,updatedAt:now,value:{interval,due:now+(interval?interval*DAY:600000),grade}};
}
export function dueCards(cards,state,now=Date.now()){return cards.filter(c=>{const r=state.records.find(r=>r.kind==='reviews'&&r.id===c.id);return !r||r.value.due<=now})}
export function attempt(q,answer,now=Date.now(),id=globalThis.crypto.randomUUID()){if(!Number.isInteger(answer)||answer<0||answer>=q.options.length)throw Error('Resposta inválida');return {kind:'attempts',id,entityId:q.module,updatedAt:now,value:{question:q.id,correct:answer===q.correct_index}}}
export function competence(state,modules){return modules.map(m=>{const a=state.records.filter(r=>r.kind==='attempts'&&r.entityId===m.id);return {id:m.id,title:m.title,total:a.length,correct:a.filter(r=>r.value.correct===true).length,score:a.length?Math.round(100*a.filter(r=>r.value.correct===true).length/a.length):null}})}
export function recommend(stats){return [...stats].filter(s=>s.total>0).sort((a,b)=>a.score-b.score||b.total-a.total)}
export function selectQuestions(bank,module,count){return bank.filter(q=>module==='all'||q.module===module).slice(0,Math.max(0,Math.min(bank.length,count)))}
