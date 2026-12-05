"use strict";
const fs=require("node:fs");
const vm=require("node:vm");
const creator=fs.readFileSync("artiq/creator.js","utf8");
const ink=fs.readFileSync("artiq/ink-studio.js","utf8");
new vm.Script(creator,{filename:"artiq/creator.js"});
new vm.Script(ink,{filename:"artiq/ink-studio.js"});

for(const token of ["function renderBudget()","adaptiveBudgetScale","geometryCache","frameGroups","function syncAnimation()","IntersectionObserver","requestAnimationFrame(renderFrame)"]) {
  if(!creator.includes(token)) throw Error("Atelier performance guard missing: "+token);
}
if(creator.includes("frameEdges")) throw Error("Unbounded per-edge object allocation is present");
if(!creator.includes("ctx.beginPath();for(let j=0;j<=steps;j++)for(let i=0;i<steps;i++)")) throw Error("Batched Atelier path renderer missing");
if(!creator.includes("coarse?1000/24:1000/30")) throw Error("Atelier frame cadence guard missing");
if(!creator.includes("Math.max(18000,Math.floor(base*adaptiveBudgetScale))")) throw Error("Adaptive render budget is missing");

for(const token of ["renderActive=document.visibilityState!==\"hidden\"","function syncRendering()","IntersectionObserver","coarse?1000/24:1000/30","if(renderActive&&inView)raf=requestAnimationFrame(draw)"]) {
  if(!ink.includes(token)) throw Error("Dimensional Ink render guard missing: "+token);
}
if(!ink.includes('getContext("webgl2"')) throw Error("WebGL2 renderer must remain available");
if(!ink.includes("uDimension>3.5")||!ink.includes("uFold")) throw Error("4D dimensional fold renderer must remain intact");
if(!ink.includes('data-brush')||!["round","soft","chisel","spray","ribbon","star","grain","erase"].every(b=>ink.includes('"'+b+'"'))) throw Error("Ink brush system was altered");

console.log("ARTIQ performance safeguards passed: cached geometry, adaptive preview workload, batched paths, bounded frame cadence, offscreen pause, WebGL and 4D feature preservation.");
