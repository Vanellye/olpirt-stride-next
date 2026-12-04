(()=>{"use strict";
const $=id=>document.getElementById(id);
const status=$("inkStatus");
const say=s=>{if(status)status.textContent=s};
const clamp=(v,min,max)=>Math.max(min,Math.min(max,Number(v)||min));
const forms=["sphere","torus","cube","crystal"],tools=["raise","inflate","smooth","flatten","pinch","crease"],brushes=["round","soft","chisel","spray","ribbon","star","grain","erase"];
function setBrush(name){if(!brushes.includes(name))return;const b=document.querySelector('[data-brush="'+name+'"]');if(b)b.click()}
function applyRecipe(r){
 if(!r||r.schema!=="artiq.ink-recipe/v1")throw Error("Recipe must use artiq.ink-recipe/v1");
 if(!forms.includes(r.form)||!tools.includes(r.tool)||!brushes.includes(r.brush))throw Error("Recipe contains an unsupported form, sculpt tool, or brush");
 const formChanged=$("form").value!==r.form;if(formChanged){$("form").value=r.form;$("form").dispatchEvent(new Event("change"));}
 $("dimension").value=String(clamp(r.dimension,1,4));$("dimension").dispatchEvent(new Event("change"));
 $("sculptTool").value=r.tool;
 $("sculptProfile").value=["sharp","linear"].includes(r.profile)?r.profile:"smooth";
 $("sculptSymmetry").checked=r.symmetry!=="off";
 $("brushSize").value=clamp(r.brushSize,1,30);$("brushSize").dispatchEvent(new Event("input"));
 $("brushFlow").value=clamp(r.flow,5,100);$("brushFlow").dispatchEvent(new Event("input"));
 $("fold").value=clamp(r.fold,0,100);$("fold").dispatchEvent(new Event("input"));
 $("roomDepth").value=clamp(r.roomDepth,1,7);$("roomDepth").dispatchEvent(new Event("input"));
 $("direction").value=String(clamp(r.direction,1,4));
 if(/^#[0-9a-f]{6}$/i.test(r.color||""))$("inkColor").value=r.color;
 setBrush(r.brush);
 say("Design recipe loaded · "+(formChanged?"current mesh preserved; base form "+r.form+" available":"base form "+r.form)+" · "+r.tool+" · "+r.dimension+"D ink. Shape the primary silhouette first.");
}
function infer(prompt){
 const p=prompt.toLowerCase();
 const form=/ring|portal|loop|orbit|torus/.test(p)?"torus":/cube|block|monolith|chamber|temple/.test(p)?"cube":/crystal|shard|prism|mineral|geode/.test(p)?"crystal":"sphere";
 const tool=/crisp|sharp|blade|ridge|facet/.test(p)?"crease":/smooth|polish|soften|liquid/.test(p)?"smooth":/dent|indent|hollow|pinch/.test(p)?"pinch":/flat|plate|panel/.test(p)?"flatten":/inflate|puffy|bulbous|volum/.test(p)?"inflate":"raise";
 const brush=/spray|nebula|dust|starfield/.test(p)?"spray":/ribbon|flow|stream|liquid/.test(p)?"ribbon":/grain|stone|weathered|aged/.test(p)?"grain":/crystal|facet|engrave/.test(p)?"chisel":/glow|dream|soft|ethereal/.test(p)?"soft":"round";
 const color=(p.match(/#[0-9a-f]{6}\b/i)||[])[0]||(/gold|amber/.test(p)?"#e9b85e":/blue|ice|ocean/.test(p)?"#70c9f4":/green|moss|forest/.test(p)?"#79d7ad":/red|ember|fire/.test(p)?"#ff765e":/pink|rose/.test(p)?"#ff6fb5":"#9c83ff");
 return {schema:"artiq.ink-recipe/v1",form,dimension:/interdimensional|4d|fold|portal|worlds|nested/.test(p)?4:/room|chamber|layered space/.test(p)?3:/glint|metallic|shimmer|iridescent/.test(p)?2:1,tool,brush,brushSize:/fine|delicate|tiny|detail/.test(p)?5:/massive|large|broad/.test(p)?22:13,flow:/subtle|gentle|light touch/.test(p)?28:48,symmetry:/asymmetric|uneven|organic|wild/.test(p)?"off":"radial",fold:/fold|interdimensional|portal/.test(p)?68:45,roomDepth:/many|deep|layered|nested/.test(p)?6:4,direction:/orbit|radial|around/.test(p)?4:/vertical|north|top down/.test(p)?2:/diagonal/.test(p)?3:1,color,passes:[{tool:"raise",size:18,flow:34,goal:"Block in the primary silhouette"},{tool:"smooth",size:16,flow:45,goal:"Blend the large forms"},{tool, size:9,flow:35,goal:"Add the defining surface features"},{tool:"crease",size:5,flow:28,goal:"Refine focal edges and accents"}]};
}
$("applyInkPrompt").addEventListener("click",()=>{
 const raw=$("inkPrompt").value.trim();if(!raw){say("Describe the design first.");return}
 try{const recipe=raw.startsWith("{")?JSON.parse(raw):infer(raw);applyRecipe(recipe)}catch(e){say("Recipe not applied: "+e.message)}
});
$("activateInterdimensional").addEventListener("click",()=>{$("dimension").value="4";$("dimension").dispatchEvent(new Event("change"));$("fold").value="68";$("fold").dispatchEvent(new Event("input"));$("roomDepth").value="5";$("roomDepth").dispatchEvent(new Event("input"));say("Interdimensional Ink active · nested rooms + animated fold field.")});
$("copyInkPrompt").addEventListener("click",async()=>{
 const prompt=$("inkPrompt").value.trim();if(!prompt){say("Add a design idea to copy.");return}
 const brief="Create an ARTIQ Dimensional Ink sculpting plan for this idea: "+prompt+"\nReturn a staged sculpt workflow and a valid JSON recipe using schema artiq.ink-recipe/v1. Do not claim to apply it automatically.";
 try{await navigator.clipboard.writeText(brief);say("Design brief copied. Paste it into the ARTIQ Ink Prompt Designer plugin in ChatGPT.")}catch(_){const t=document.createElement("textarea");t.value=brief;document.body.appendChild(t);t.select();try{document.execCommand("copy");say("Design brief copied. Paste it into the ARTIQ Ink Prompt Designer plugin in ChatGPT.")}catch(e){say("Copy unavailable in this browser; select and copy your design text manually.")}t.remove()}
});
const hash=window.location.hash;
if(hash.startsWith("#artiq-recipe=")){try{const encoded=hash.slice("#artiq-recipe=".length);const recipe=JSON.parse(decodeURIComponent(encoded));applyRecipe(recipe);history.replaceState(null,"",window.location.pathname+window.location.search)}catch(e){say("Incoming design was not applied: "+e.message)}}
})();