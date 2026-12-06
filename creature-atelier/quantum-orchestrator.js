(()=>{'use strict';
/* Quantum-inspired classical orchestration. No quantum computation or hardware speedup is claimed. */
const ROLE_EMOJI=Object.freeze({
'Systems Architect':'🏛️','Android Engineer':'📱','C++ Native Engineer':'⚙️','Web Platform Engineer':'🌐','AI Systems Engineer':'🧠','Local Inference Specialist':'🦙','Backend Engineer':'🗄️','Security Engineer':'🛡️','QA Test Engineer':'🧪','DevOps Release Engineer':'🚀','Data Architect':'🧬','Research Analyst':'🔎','Mathematician':'📐','UX Researcher':'🎯','Product Designer':'🎨','Creative Director':'🎭','3D Geometry Engineer':'🧊','Music Systems Designer':'🎵','Knowledge Curator':'📚','Governance Reviewer':'⚖️','Performance Engineer':'⚡','Documentation Engineer':'📝','Accessibility Specialist':'♿','Integration Engineer':'🔗'});
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const tokens=s=>String(s||'').toLowerCase().split(/[^a-z0-9]+/).filter(x=>x.length>2);
function roleEmoji(name){return ROLE_EMOJI[name]||'🤖'}
function plan(query,roles){
 const q=tokens(query),text=q.join(' ');
 const hypotheses=[
  {id:'direct',weight:.36,guide:'Solve the user request directly and identify the shortest useful path.'},
  {id:'evidence',weight:.28,guide:'Separate supplied facts, verifiable evidence, assumptions and unknowns.'},
  {id:'alternatives',weight:.20,guide:'Compare at least one viable alternative and trade-offs.'},
  {id:'safety',weight:.16,guide:'Check privacy, security, reversibility, cost and human approval.'}
 ];
 const ranked=(roles||[]).filter(r=>Object.prototype.hasOwnProperty.call(ROLE_EMOJI,r)).map((r,i)=>{
  const words=tokens(r+' '+({ 'Security Engineer':'privacy safety security auth token','QA Test Engineer':'test verify build bug regression','Android Engineer':'android apk gradle device app','C++ Native Engineer':'native ndk cpp hardware bridge','Research Analyst':'research evidence source verify','Mathematician':'math geometry algorithm quantum circuit','Performance Engineer':'speed latency performance cache optimize','AI Systems Engineer':'agent model inference orchestration prompt','Integration Engineer':'integration provider api nexus quantum'}[r]||''));
  const overlap=words.filter(w=>q.includes(w)).length;
  return {name:r,score:overlap/Math.max(1,Math.sqrt(words.length)),order:i};
 }).sort((a,b)=>b.score-a.score||a.order-b.order).slice(0,4).map(x=>x.name);
 const selected=ranked.length?ranked:Array.from(new Set((roles||[]).filter(r=>ROLE_EMOJI[r]))).slice(0,3);
 return {mode:'quantum-inspired-classical',selectedSpecialists:selected,hypotheses,hypothesisPrompt:hypotheses.map(h=>Math.round(h.weight*100)+'% '+h.guide).join(' '),instruction:'Use bounded parallel specialist review, independent hypotheses, evidence-weighted scoring, duplicate pruning and explicit uncertainty. Never invent execution or measurements.',evidenceLabel:'CLASSICAL SOFTWARE ORCHESTRATION · NOT QUANTUM COMPUTATION'};
}
function scoreCandidate(candidate,query,others){
 const q=new Set(tokens(query)),w=tokens(candidate),unique=new Set(w);
 const relevance=w.filter(x=>q.has(x)).length/Math.max(1,q.size);
 const evidence=/\b(source|test|verified|measured|log|evidence|because|therefore)\b/i.test(candidate)?1:0.35;
 const safety=/\b(risk|safe|privacy|consent|approval|limit|rollback)\b/i.test(candidate)?1:0.35;
 const novelty=others&&others.length?1-Math.max(...others.map(o=>similarity(candidate,o))):1;
 return clamp(.42*relevance+.22*evidence+.18*safety+.18*novelty+.04*unique.size/Math.max(1,w.length),0,1);
}
function similarity(a,b){const x=new Set(tokens(a)),y=new Set(tokens(b));let n=0;x.forEach(t=>{if(y.has(t))n++});return n/Math.max(1,new Set([...x,...y]).size)}
function synthesize(query,answers){
 const valid=(answers||[]).filter(x=>x&&typeof x.text==='string'&&x.text.trim());
 const chosen=[];
 valid.forEach(x=>{const others=chosen.map(y=>y.text);chosen.push({...x,score:scoreCandidate(x.text,query,others)})});
 return chosen.sort((a,b)=>b.score-a.score);
}
window.G38Quantum=Object.freeze({roleEmoji,plan,synthesize,scoreCandidate,roles:Object.keys(ROLE_EMOJI),version:'1.2-classical-adaptive'});
})();