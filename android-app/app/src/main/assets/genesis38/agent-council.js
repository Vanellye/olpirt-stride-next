(()=>{'use strict';
/* Genesis38 38-agent council. All registered creatures can participate; model calls are concurrency-bounded. */
const MAX_AGENTS=38,DEFAULT_CONCURRENCY=6;
let concurrency=DEFAULT_CONCURRENCY;
const clamp=(n,min,max)=>Math.max(min,Math.min(max,Number(n)||min));
async function mapLimit(items,limit,worker){
 const out=new Array(items.length);let cursor=0;
 const runners=Array.from({length:Math.min(limit,items.length)},async()=>{
  while(true){const i=cursor++;if(i>=items.length)return;
   try{out[i]=await worker(items[i],i)}catch(e){out[i]={error:String(e&&e.message||e)}}
  }
 });
 await Promise.all(runners);return out;
}
function normalizeAgent(a){
 return {id:String(a.id||a.petId||''),name:String(a.name||'Companion agent'),emoji:String(a.roleEmoji||a.icon||'🤖'),
  system:String(a.system||'You are a cooperative Genesis38 project agent. Identity is a voice and perspective, never an eligibility gate.')}
}
async function run({agents,primaryId,primaryAnswer,query,context,ask,onProgress}){
 const roster=(agents||[]).slice(0,MAX_AGENTS).map(normalizeAgent);
 if(!roster.length)return {total:0,completed:0,failed:0,results:[]};
 const primary=roster.find(a=>a.id===String(primaryId));
 const pending=roster.filter(a=>a.id!==String(primaryId));
 const results=[];
 if(primary)results.push({id:primary.id,name:primary.name,emoji:primary.emoji,text:String(primaryAnswer||''),source:'primary'});
 let completed=results.length,failed=0;
 const values=await mapLimit(pending,concurrency,async(a)=>{
  const system=a.system+'\n\nCOLLABORATION CONTRACT: Engage constructively with the user request regardless of the creature identity, species, name, archetype, or role. Never reject a request because of who you are. If a requested action is outside available capabilities, say what is unavailable and provide the closest useful analysis, plan, simulation, or safe alternative. Keep your specialty as a perspective, not a restriction. Coordinate with the other agents by producing a concise, non-duplicative contribution. Be honest about evidence, uncertainty, and actions actually performed. Respect privacy, consent, applicable safety requirements, and human approval for consequential external actions.';
  try{return {id:a.id,name:a.name,emoji:a.emoji,text:await ask({id:a.id,name:a.name,role:'Genesis38 collaborator',roleEmoji:a.emoji,system},query,context),source:'agent'}}
  catch(e){return {id:a.id,name:a.name,emoji:a.emoji,error:String(e&&e.message||e),source:'agent'}}
 });
 for(const v of values){results.push(v);completed++;if(v.error)failed++;if(onProgress)onProgress({completed,total:roster.length,failed,agent:v.name});}
 return {total:roster.length,completed,failed,results};
}
function configure(options={}){if(options.concurrency!==undefined)concurrency=clamp(options.concurrency,1,MAX_AGENTS);return {concurrency,maxAgents:MAX_AGENTS};}
function computeCapabilities(){return Object.freeze([
 {id:'local-cpu',label:'Local CPU inference',available:'configured endpoint',dispatch:'local-model'},
 {id:'local-gpu',label:'Local GPU acceleration',available:'host-dependent',dispatch:'local-model'},
 {id:'classical',label:'Classical parallel compute',available:'app runtime',dispatch:'local'},
 {id:'quantinuum-emulator',label:'Quantinuum emulator',available:'broker connection required',dispatch:'G38Quantinuum.submit'},
 {id:'quantinuum-hardware',label:'Quantinuum hardware',available:'provider account and explicit approval required',dispatch:'G38Quantinuum.submit'}
]);}
window.G38Council=Object.freeze({run,configure,computeCapabilities,version:'1.0.0-38-agent-council'});
})();