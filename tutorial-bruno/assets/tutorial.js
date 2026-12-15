(()=>{const K="tbruno:done";let d=[];try{d=JSON.parse(localStorage.getItem(K)||"[]")}catch(e){}
const save=()=>{try{localStorage.setItem(K,JSON.stringify(d))}catch(e){}};
document.querySelectorAll("[data-done]").forEach(a=>a.addEventListener("click",()=>{const s=a.dataset.done;if(!d.includes(s)){d.push(s);save()}}));
document.querySelectorAll("[data-step]").forEach(a=>{if(d.includes(a.dataset.step))a.classList.add("done")});
const total=document.querySelectorAll(".side a").length||document.querySelectorAll(".chapters a").length;
const bar=document.querySelector(".prog");if(bar){const p=total?d.length/total:0;bar.style.setProperty("--p",Math.min(1,p));bar.setAttribute("aria-valuenow",d.length)}
const page=location.pathname.split("/").pop();let boxes=[...document.querySelectorAll(".steps input")];const SK="tbruno:chk:"+page;let c=[];try{c=JSON.parse(localStorage.getItem(SK)||"[]")}catch(e){}
boxes.forEach((b,i)=>{b.checked=!!c[i];b.addEventListener("change",()=>{c=boxes.map(x=>x.checked);try{localStorage.setItem(SK,JSON.stringify(c))}catch(e){}})});
const lb=document.createElement("div");lb.className="lb";lb.hidden=true;lb.innerHTML="<img alt=''>";document.body.appendChild(lb);
document.querySelectorAll("a.zoom").forEach(a=>a.addEventListener("click",e=>{e.preventDefault();lb.firstChild.src=a.href;lb.hidden=false}));
document.querySelectorAll('pre.code').forEach(p=>{const b=document.createElement('button');b.type='button';b.className='cp';b.textContent='Copiar';b.onclick=()=>{navigator.clipboard&&navigator.clipboard.writeText(p.innerText.replace(/^Copiar\n?/,'')).then(()=>{b.textContent='Copiado';setTimeout(()=>b.textContent='Copiar',1500)})};p.appendChild(b)});

const qd=document.getElementById("qdata");if(qd){const qs=JSON.parse(qd.textContent),box=document.querySelector(".review"),wrap=box.querySelector(".qs"),st=box.querySelector(".rvs"),nx=document.querySelector("[data-gate]"),sk=document.querySelector("[data-skip]"),QK="tbruno:q:"+page;let ok=[];try{ok=JSON.parse(localStorage.getItem(QK)||"[]")}catch(e){}
const unlock=()=>{nx&&nx.removeAttribute("aria-disabled");sk&&(sk.hidden=true)};
const upd=()=>{const n=ok.filter(Boolean).length;st.textContent=n===qs.length?"Revisão concluída. Pode continuar.":"Acertos: "+n+" de "+qs.length;if(n===qs.length)unlock()};
const sh=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
qs.forEach((q,qi)=>{const d=document.createElement("div");d.className="q";const p=document.createElement("p");p.textContent=(qi+1)+". "+q.q;const g=document.createElement("div");g.className="opts";g.setAttribute("role","group");d.append(p,g);
sh(q.o.map((t,i)=>({t,i}))).forEach(o=>{const b=document.createElement("button");b.type="button";b.className="opt";const a=document.createElement("span");a.textContent=o.t;const m=document.createElement("span");m.className="mk";b.append(a,m);
b.onclick=()=>{if(o.i===q.c){b.classList.add("good");m.textContent="Correto";g.querySelectorAll(".opt").forEach(x=>x.disabled=true);const w=document.createElement("p");w.className="why";w.textContent=q.e;d.appendChild(w);ok[qi]=true;try{localStorage.setItem(QK,JSON.stringify(ok))}catch(e){}upd()}else{b.classList.add("bad");m.textContent="Tente de novo";b.disabled=true}};g.appendChild(b)});wrap.appendChild(d)});
if(ok.filter(Boolean).length===qs.length){wrap.querySelectorAll(".opt").forEach(b=>b.disabled=true);st.textContent="Revisão já concluída.";unlock()}
sk&&(sk.onclick=()=>{unlock();nx&&nx.focus()})}
lb.addEventListener("click",()=>lb.hidden=true);addEventListener("keydown",e=>{if(e.key==="Escape")lb.hidden=true});})();
