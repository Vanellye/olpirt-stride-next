"use strict";
const fs=require("node:fs");
const vm=require("node:vm");
for(const file of ["artiq/media.html"]){
 const html=fs.readFileSync(file,"utf8");
 const blocks=[...html.matchAll(/<script(?:\\s[^>]*)?>([\\s\\S]*?)<\\/script>/gi)].map(x=>x[1]).filter(x=>x.trim());
 if(!blocks.length)throw Error(file+": no inline scripts found");
 blocks.forEach((source,i)=>new vm.Script(source,{filename:file+"#inline-"+i}));
 console.log("PASS inline JavaScript syntax: "+file+" ("+blocks.length+" block(s))");
}
