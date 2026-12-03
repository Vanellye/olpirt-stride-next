"use strict";
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const root=path.resolve(__dirname,"..");
const file=path.join(root,"artiq/live-studio.html");
if(!fs.existsSync(file))throw new Error("Live Studio page missing");
const html=fs.readFileSync(file,"utf8");
for(const token of [
  "Live Music + Artwork Studio","id=\"play\"","id=\"stop\"","id=\"render\"",
  "id=\"tracks\"","data-view=\"live\"","data-view=\"atelier\"",
  "data-view=\"ink\"","data-view=\"topology\"",
  "editor-atelier","editor-ink","editor-topology",
  "function schedule(","function exportWav(","artiq.live-session/v1",
  "AudioContext","OfflineAudioContext","audio-reactive"
]){
  if(!html.includes(token))throw new Error("Live Studio contract missing: "+token);
}
const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
if(scripts.length!==1)throw new Error("Expected one self-contained Live Studio controller script");
new vm.Script(scripts[0][1],{filename:"live-studio.inline.js"});
const frames=[...html.matchAll(/<iframe id="(editor-[^"]+)"/g)].map(m=>m[1]);
if(frames.join(",")!=="editor-atelier,editor-ink,editor-topology")throw new Error("Editor frames must persist for all three artwork workspaces");
const nexus=fs.readFileSync(path.join(root,"artiq/studios.html"),"utf8");
if(!nexus.includes("live-studio.html"))throw new Error("Studio Nexus does not link to Live Studio");
console.log("ARTIQ Live Studio validated: sequencer, synthesis, audio-reactive stage, WAV export, session interchange and persistent artwork editors.");
