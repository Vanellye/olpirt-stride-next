(()=>{'use strict';
/* Classical, quantum-inspired orchestration; no quantum hardware or quantum computation is claimed. */
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function scoreCandidate(candidate,query){const q=new Set(String(query).toLowerCase().split(/[^a-z0-9]+/).filter(x=>x.length>2));const words=String(candidate).toLowerCase().split(/[^a-z0-9]+/);const overlap=words.filter(w=>q.has(w)).length;return clamp(.65*overlap/Math.max(1,q.size)+.35*new Set(words).size/Math.max(1,words.length),0,1)}
function plan(query,roles){return{mode:'classical-quantum-inspired',hypotheses:[{id:'direct',weight:.42,guide:'Answer directly.'},{id:'evidence',weight:.28,guide:'Separate evidence, assumptions and unknowns.'},{id:'alternatives',weight:.18,guide:'Compare alternatives when useful.'},{id:'safety',weight:.12,guide:'Check privacy, reversibility and human approval.'}],selectedSpecialists:(roles||[]).slice(0,3),instruction:'Use bounded parallel hypotheses, evidence-weighted comparison, prune unsupported claims, and synthesize concisely. This is classical software reasoning, not quantum computation or quantum speedup.'}}
function synthesize(query,answers){return(answers||[]).filter(x=>x&&x.text).map(x=>({name:x.name,text:x.text,score:scoreCandidate(x.text,query)})).sort((a,b)=>b.score-a.score)}
window.G38Quantum={plan,synthesize,scoreCandidate,version:'1.0-classical'};
})();