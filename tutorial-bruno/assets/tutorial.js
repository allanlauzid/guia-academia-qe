(()=>{const R=document.documentElement,top=document.querySelector("header.top");if(!top)return;
const ls={g:k=>{try{return localStorage.getItem(k)}catch(e){return null}},s:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}}};
const mk=(t,l,fn)=>{const b=document.createElement("button");b.type="button";b.textContent=t;b.setAttribute("aria-label",l);b.title=l;b.onclick=fn;return b};
const box=document.createElement("div");box.className="tools";box.setAttribute("role","group");box.setAttribute("aria-label","Opções de leitura");
const th=mk("","Alternar tema claro e escuro",()=>{const v=R.dataset.theme==="dark"?"light":"dark";ls.s("guia-qa-theme",v);R.dataset.theme=v;paint()});
const paint=()=>{const d=R.dataset.theme==="dark";th.textContent=d?"☀":"☾";th.setAttribute("aria-label",d?"Mudar para o tema claro":"Mudar para o tema escuro");th.title=th.getAttribute("aria-label")};
const out=document.createElement("span");out.className="tz-val";out.setAttribute("aria-live","polite");
const tz=()=>{const v=+ls.g("guia-qa-text-zoom");return v>=80&&v<=200?v:100};
const setz=v=>{v=Math.max(80,Math.min(200,v));ls.s("guia-qa-text-zoom",String(v));R.style.setProperty("--tz",String(v/100));out.textContent=v+"%";dn.disabled=v<=80;up.disabled=v>=200};
const dn=mk("A−","Diminuir o texto",()=>setz(tz()-10)),up=mk("A+","Aumentar o texto",()=>setz(tz()+10));
box.append(th,dn,out,up);top.append(box);paint();setz(tz())})();
(()=>{const T=document.documentElement.dataset.tut||"tbruno",K=T+":done";let d=[];try{d=JSON.parse(localStorage.getItem(K)||"[]")}catch(e){}
const save=()=>{try{localStorage.setItem(K,JSON.stringify(d))}catch(e){}};
document.querySelectorAll("[data-done]").forEach(a=>a.addEventListener("click",()=>{const s=a.dataset.done;if(!d.includes(s)){d.push(s);save()}}));
document.querySelectorAll("[data-step]").forEach(a=>{if(d.includes(a.dataset.step))a.classList.add("done")});
const total=document.querySelectorAll(".side a").length||document.querySelectorAll(".chapters a").length;
const bar=document.querySelector(".prog");if(bar){const p=total?d.length/total:0;bar.style.setProperty("--p",Math.min(1,p));bar.setAttribute("aria-valuenow",d.length)}
const page=location.pathname.split("/").pop();let boxes=[...document.querySelectorAll(".steps input")];const SK=T+":chk:"+page;let c=[];try{c=JSON.parse(localStorage.getItem(SK)||"[]")}catch(e){}
boxes.forEach((b,i)=>{b.checked=!!c[i];b.addEventListener("change",()=>{c=boxes.map(x=>x.checked);try{localStorage.setItem(SK,JSON.stringify(c))}catch(e){}})});
const lb=document.createElement("div");lb.className="lb";lb.hidden=true;lb.innerHTML="<img alt=''>";document.body.appendChild(lb);
document.querySelectorAll("a.zoom").forEach(a=>a.addEventListener("click",e=>{e.preventDefault();lb.firstChild.src=a.href;lb.hidden=false}));
document.querySelectorAll('pre.code').forEach(p=>{const b=document.createElement('button');b.type='button';b.className='cp';b.textContent='Copiar';b.onclick=()=>{navigator.clipboard&&navigator.clipboard.writeText(p.innerText.replace(/^Copiar\n?/,'')).then(()=>{b.textContent='Copiado';setTimeout(()=>b.textContent='Copiar',1500)})};p.appendChild(b)});

const qd=document.getElementById("qdata");if(qd){const qs=JSON.parse(qd.textContent),box=document.querySelector(".review"),wrap=box.querySelector(".qs"),st=box.querySelector(".rvs"),nx=document.querySelector("[data-gate]"),sk=document.querySelector("[data-skip]"),QK=T+":q:"+page;let ok=[];try{ok=JSON.parse(localStorage.getItem(QK)||"[]")}catch(e){}
const unlock=()=>{nx&&nx.removeAttribute("aria-disabled");sk&&(sk.hidden=true)};
const upd=()=>{const n=ok.filter(Boolean).length;st.textContent=n===qs.length?"Revisão concluída. Pode continuar.":"Acertos: "+n+" de "+qs.length;if(n===qs.length)unlock()};
const sh=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
qs.forEach((q,qi)=>{const d=document.createElement("div");d.className="q";const p=document.createElement("p");p.textContent=(qi+1)+". "+q.q;const g=document.createElement("div");g.className="opts";g.setAttribute("role","group");d.append(p,g);
sh(q.o.map((t,i)=>({t,i}))).forEach(o=>{const b=document.createElement("button");b.type="button";b.className="opt";const a=document.createElement("span");a.textContent=o.t;const m=document.createElement("span");m.className="mk";b.append(a,m);
b.onclick=()=>{if(o.i===q.c){b.classList.add("good");m.textContent="Correto";g.querySelectorAll(".opt").forEach(x=>x.disabled=true);const w=document.createElement("p");w.className="why";w.textContent=q.e;d.appendChild(w);ok[qi]=true;try{localStorage.setItem(QK,JSON.stringify(ok))}catch(e){}upd()}else{b.classList.add("bad");m.textContent="Tente de novo";b.disabled=true}};g.appendChild(b)});wrap.appendChild(d)});
if(ok.filter(Boolean).length===qs.length){wrap.querySelectorAll(".opt").forEach(b=>b.disabled=true);st.textContent="Revisão já concluída.";unlock()}
sk&&(sk.onclick=()=>{unlock();nx&&nx.focus()})}
lb.addEventListener("click",()=>lb.hidden=true);addEventListener("keydown",e=>{if(e.key==="Escape")lb.hidden=true});})();
/* Botão Copiar dos links da documentação oficial (data-copy) */
document.querySelectorAll("[data-copy]").forEach(b=>b.addEventListener("click",async()=>{const t=b.dataset.copy;let ok=true;
try{await navigator.clipboard.writeText(t)}catch(e){const a=document.createElement("textarea");a.value=t;a.style.cssText="position:fixed;top:0;opacity:0";document.body.append(a);a.select();try{ok=document.execCommand("copy")}catch(x){ok=false}a.remove();b.focus()}
b.textContent=ok?"Copiado":"Não copiou";setTimeout(()=>b.textContent="Copiar",1500)}));
