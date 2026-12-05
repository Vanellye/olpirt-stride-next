(()=>{"use strict";
const $=id=>document.getElementById(id), KEY="artiq-companion-assistant-v1";
const starter=[{role:"assistant",text:"I can help explore the companion registry, inspect a profile, save a favorite, record a local care note, or move to a creative workspace. Actions are user-triggered and stay in this browser."}];
let pets=[],selectedId=localStorage.getItem(KEY+":selected")||"001",messages=[];
try{messages=JSON.parse(localStorage.getItem(KEY+":messages")||"[]");if(!Array.isArray(messages))messages=[]}catch{messages=[]}
if(!messages.length)messages=starter.slice();
const getPet=id=>pets.find(p=>p.id===id)||pets[0];
const selected=()=>getPet(selectedId);
const favs=()=>{try{return JSON.parse(localStorage.getItem(KEY+":favorites")||"[]")}catch{return[]}};
const events=()=>{try{return JSON.parse(localStorage.getItem(KEY+":care")||"[]")}catch{return[]}};
function save(){try{localStorage.setItem(KEY+":messages",JSON.stringify(messages.slice(-40)))}catch{}}
function draw(){const box=$("companionMessages");box.replaceChildren();messages.slice(-40).forEach(m=>{const article=document.createElement("article");article.className="ca-message "+(m.role==="user"?"ca-user":"ca-assistant");const p=document.createElement("p");p.textContent=m.text;article.append(p);if(m.tool){const small=document.createElement("small");small.textContent="Tool · "+m.tool;article.append(small)}box.append(article)});box.scrollTop=box.scrollHeight}
function add(role,text,tool){messages.push({role,text,tool});messages=messages.slice(-40);save();draw()}
function setPet(id){if(!pets.some(p=>p.id===id))return;selectedId=id;localStorage.setItem(KEY+":selected",id);const p=selected();$("companionBubble").textContent=p.icon||"✦";$("companionBubble").setAttribute("aria-label","Open companion assistant · "+p.name);$("companionTitle").textContent=(p.icon||"✦")+" "+p.name+" · Studio guide";$("companionSub").textContent=p.family+" · "+p.id;const f=$("pet-picker");if(f)f.value=id}
function openSpace(name){const b=document.querySelector('.space[data-space="'+name+'"]');if(b){b.click();return true}return false}
function runTool(raw){const q=raw.toLowerCase(),p=selected(),named=pets.find(x=>q.includes(x.name.toLowerCase())||q.includes(x.id.toLowerCase()));
 if(/\b(show|list|my)\s+(favorites|favourites)\b/.test(q))return {tool:"favorites.list",text:favs().map(id=>pets.find(x=>x.id===id)?.name||id).join(", ")||"No favorites saved yet."};
 if(/(favorite|favourite|save).*(companion|pet|this)|\bfavorite\b|\bfavourite\b/.test(q)){const t=named||p;let list=favs();const was=list.includes(t.id);list=was?list.filter(x=>x!==t.id):[...list,t.id];localStorage.setItem(KEY+":favorites",JSON.stringify(list));return {tool:"favorites.toggle",text:t.name+(was?" removed from":" added to")+" favorites on this device."}}
 if(/(treat|feed|play|pamper|groom|rest|care moment|log.*care)/.test(q)){const t=named||p,action=/treat/.test(q)?"treat":/feed/.test(q)?"feed":/play/.test(q)?"play":/pamper|groom/.test(q)?"pamper":/rest/.test(q)?"rest":"care moment";const row={id:Date.now(),petId:t.id,action,at:new Date().toISOString()};const list=[row,...events()].slice(0,100);localStorage.setItem(KEY+":care",JSON.stringify(list));return {tool:"care.journal.append",text:action+" recorded for "+t.name+". This is a local journal note, not a claim about biological needs or sentient experience."}}
 if(/(profile|about|who is|tell me about|role|specialty)/.test(q)){const t=named||p;setPet(t.id);const traits=t.traits?Object.entries(t.traits).map(([k,v])=>k+": "+v+"%").join(" · "):"No trait values published.";return {tool:"registry.profile.read",text:t.icon+" "+t.name+" · "+t.id+"\nGroup: "+t.family+"\nRole: "+(t.role||"Not specified")+"\nSpecialty: "+(t.specialty||"Not specified")+"\nFocus: "+(t.focus||"Not specified")+"\nCapabilities: "+(t.capabilities||[]).join(", ")+"\nTraits: "+traits+"\nHome: "+(t.home||t.world||"Not specified")}}
 if(/(find|search|list).*(companion|pet|lightkeeper|architect|archivist|dreamer|guardian)|\b(all companions|show roster)\b/.test(q)){const query=q.replace(/find|search|list|companions|companion|pets|pet|all|show|roster/g,"").trim();const matches=pets.filter(x=>!query||[x.name,x.id,x.family,x.role,x.specialty].join(" ").toLowerCase().includes(query));const lines=matches.slice(0,12).map(x=>(x.icon||"✦")+" "+x.id+" · "+x.name+" — "+x.family+" / "+(x.role||x.specialty||"Companion"));return {tool:"registry.search",text:matches.length?matches.length+" match(es):\n"+lines.join("\n"):"No matches. Try a group name, companion name, or ID."}}
 if(/(atelier|paint|draw|canvas)/.test(q)){openSpace("atelier");return {tool:"workspace.open.atelier",text:"Opened the Atelier painting workspace. Your current companion selection is unchanged."}}
 if(/(forge|fabricat|model|3d)/.test(q)){openSpace("forge");return {tool:"workspace.open.forge",text:"Opened FORGE. Use it for a concept model and fabrication brief; no machine command is issued."}}
 if(/(motion|animate)/.test(q)){openSpace("motion");return {tool:"workspace.open.motion",text:"Opened Motion. Your companion remains selected."}}
 if(/(favorite|favourite)/.test(q))return {tool:"favorites.list",text:favs().map(id=>getPet(id)?.name||id).join(", ")||"No favorites saved yet."};
 return {tool:"assistant.help",text:"Available local tools: search the registry (“find Lightkeepers”), inspect a profile (“tell me about Auri”), save a favorite (“favorite Lûmi”), log a care note (“play with Lûmi” or “give Auri a treat”), or open a workspace (“open Atelier” / “open FORGE”). No external APIs or background agents are invoked."};
}
async function init(){try{const r=await fetch("../canis/pets/pet_capabilities.json",{cache:"no-store"});if(!r.ok)throw Error("Registry request failed");const data=await r.json();pets=Array.isArray(data.pets)?data.pets:[];}catch(e){const r=await fetch("../canis/pets/genesis38/registry.json");const data=await r.json();pets=(data.pets||[]).map(p=>({...p,family:p.group,icon:"✦",specialty:p.role||"Companion"}));}
 if(!pets.length)return;setPet(selectedId);
 document.addEventListener("click",e=>{const b=e.target.closest("[data-pet]");if(b)setPet(b.dataset.pet)},true);
 $("companionBubble").addEventListener("click",()=>{$("companionPanel").classList.toggle("open");if($("companionPanel").classList.contains("open"))$("companionInput").focus()});
 $("companionClose").addEventListener("click",()=>$("companionPanel").classList.remove("open"));
 $("companionForm").addEventListener("submit",e=>{e.preventDefault();const raw=$("companionInput").value.trim();if(!raw)return;$("companionInput").value="";add("user",raw);const out=runTool(raw);add("assistant",out.text,out.tool)});
 document.querySelectorAll("[data-ca-prompt]").forEach(b=>b.addEventListener("click",()=>{$("companionInput").value=b.dataset.caPrompt;$("companionInput").focus()}));
 draw();
}
init().catch(e=>console.error("Companion assistant initialisation failed",e));
})();