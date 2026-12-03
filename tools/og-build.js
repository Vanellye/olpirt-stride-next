#!/usr/bin/env node
"use strict";
const fs=require("fs"),path=require("path"),{parse,manifest}=require("./og-build-lib"),root=path.resolve(__dirname,".."),src=path.join(root,"artiq/studio.og"),dest=path.join(root,"artiq/og-manifest.json"),out=JSON.stringify(manifest(parse(fs.readFileSync(src,"utf8"))),null,2)+"\n";
if(process.argv.includes("--check")){if(!fs.existsSync(dest)||fs.readFileSync(dest,"utf8")!==out){console.error("Ɣơ manifest drift; run node tools/og-build.js");process.exit(1)}console.log("PASS: reproducible Ɣơ manifest")}else{fs.writeFileSync(dest,out);console.log("Generated "+path.relative(root,dest))}
