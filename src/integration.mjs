export function roadmapEdges(ids){return ids.slice(1).map((id,i)=>({from:ids[i],to:id}));}
export function conceptRoute(lesson,concept){return '#academy/'+encodeURIComponent(lesson.lesson_id)+'/'+encodeURIComponent(concept.id||'');}
export function offlineGroups(files){return {theory:files.filter(p=>/legacy\.html|legacy\.css|legacy-\d+\.js/.test(p)),review:files.filter(p=>/review\.json|adaptive/.test(p))};}
