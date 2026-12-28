import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, readFile, rm } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import os from "node:os";
import path from "node:path";
import { discoverOtiAblation, simulateOtiAblation } from "../artiq/network/oti-ablation-core.mjs";

test("maps source imports and simulates cuts without source mutation", async () => {
  const root=await mkdtemp(path.join(os.tmpdir(),"oti-graph-"));
  try {
    await mkdir(path.join(root,"lib"));
    const source=path.join(root,"main.mjs"),original='import "./lib/core.mjs";\n';
    await writeFile(source,original);
    await writeFile(path.join(root,"lib/core.mjs"),"export const core=true;\n");
    const graph=await discoverOtiAblation({roots:[root]});
    assert.equal(graph.schema,"oti-ablation-graph/v2");
    assert.ok(graph.edges.some(e=>e.kind==="static-relative-import"&&e.resolution==="resolved"));
    assert.equal(graph.nodes.find(n=>n.path==="main.mjs").behavior.schema,"oti-behavior/v1");
    const target=graph.nodes.find(n=>n.path==="lib/core.mjs");
    const simulation=simulateOtiAblation(graph,[target.id]);
    assert.equal(simulation.mutationPerformed,false);
    assert.equal(simulation.potentiallyStrandedConsumers.length,1);
    assert.equal(await readFile(source,"utf8"),original);
  } finally { await rm(root,{recursive:true,force:true}); }
});

test("extracts Gradle, CMake, Android, shell and network declarations", async()=>{
  const root=await mkdtemp(path.join(os.tmpdir(),"oti-multigraph-"));
  try {
    await mkdir(path.join(root,"app/src/main"),{recursive:true});
    await writeFile(path.join(root,"settings.gradle"),'include(":app")\n');
    await writeFile(path.join(root,"app/build.gradle"),'dependencies { implementation("org.example:core:1.2.3") }\n');
    await writeFile(path.join(root,"CMakeLists.txt"),'add_subdirectory(native)\nfind_package(OpenSSL REQUIRED)\ntarget_link_libraries(core PRIVATE crypto)\n');
    await writeFile(path.join(root,"app/src/main/AndroidManifest.xml"),'<manifest><uses-permission android:name="android.permission.INTERNET"/><application><service android:name=".SyncService"/></application></manifest>');
    await writeFile(path.join(root,"tools.sh"),'#!/bin/sh\nnode tools/run.mjs --offline\ncurl https://example.invalid/api\n');
    await writeFile(path.join(root,"network.mjs"),'fetch("https://example.invalid/v1");\nimport("./plugins/"+name);\n');
    const graph=await discoverOtiAblation({roots:[root]});
    assert.ok(graph.edges.some(e=>e.kind==="gradle-project-include"&&e.specifier===":app"));
    assert.ok(graph.edges.some(e=>e.kind==="gradle-dependency"&&e.specifier==="org.example:core:1.2.3"));
    assert.ok(graph.edges.some(e=>e.kind==="cmake-subdirectory"&&e.specifier==="native"));
    assert.ok(graph.edges.some(e=>e.kind==="cmake-package"&&e.specifier==="OpenSSL"));
    assert.ok(graph.edges.some(e=>e.kind==="android-permission"&&e.specifier==="android.permission.INTERNET"));
    assert.ok(graph.edges.some(e=>e.kind==="android-component"&&e.specifier===".SyncService"));
    assert.ok(graph.edges.some(e=>e.kind==="shell-command-invocation"&&e.specifier.startsWith("node ")));
    assert.ok(graph.edges.some(e=>e.kind==="network-url-literal"&&e.specifier==="https://example.invalid/api"));
    assert.ok(graph.unresolved.some(e=>e.kind==="computed-module-load"));
  } finally { await rm(root,{recursive:true,force:true}); }
});

test("malformed package manifests and dynamic loads are retained as unresolved evidence",async()=>{
  const root=await mkdtemp(path.join(os.tmpdir(),"oti-errors-"));
  try {
    await writeFile(path.join(root,"package.json"),'{"dependencies":');
    await writeFile(path.join(root,"loader.mjs"),'import(moduleName);\n');
    const graph=await discoverOtiAblation({roots:[root]});
    assert.ok(graph.unresolved.some(e=>e.kind==="manifest-parse-error"));
    assert.ok(graph.unresolved.some(e=>e.kind==="computed-module-load"));
  } finally { await rm(root,{recursive:true,force:true}); }
});

test("CLI resolves root paths and refuses to overwrite graph output",async()=>{
  const root=await mkdtemp(path.join(os.tmpdir(),"oti-cli-root-")),outDir=await mkdtemp(path.join(os.tmpdir(),"oti-cli-out-")),output=path.join(outDir,"graph.json");
  try {
    await writeFile(path.join(root,"entry.og"),"seed\n");
    const cli=path.resolve("tools/oti-ablation.mjs");
    const first=spawnSync(process.execPath,[cli,"discover","--root",root,"--output",output],{encoding:"utf8"});
    assert.equal(first.status,0,first.stderr);
    assert.equal(JSON.parse(await readFile(output,"utf8")).nodes.length,1);
    const second=spawnSync(process.execPath,[cli,"discover","--root",root,"--output",output],{encoding:"utf8"});
    assert.notEqual(second.status,0);
  } finally { await rm(root,{recursive:true,force:true});await rm(outDir,{recursive:true,force:true}); }
});

test("rejects overlapping roots and unknown ablation targets",async()=>{
  const root=await mkdtemp(path.join(os.tmpdir(),"oti-graph-"));
  try {
    await mkdir(path.join(root,"nested"));
    await assert.rejects(discoverOtiAblation({roots:[root,path.join(root,"nested")]}),/overlap/);
    const graph=await discoverOtiAblation({roots:[root]});
    assert.throws(()=>simulateOtiAblation(graph,["not-a-node"]),/Unknown ablation candidate/);
  } finally { await rm(root,{recursive:true,force:true}); }
});
