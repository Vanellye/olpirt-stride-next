import test from "node:test";
import assert from "node:assert/strict";
import { analyzeOtiBehavior } from "../artiq/network/oti-behavior-core.mjs";

test("extracts JavaScript entry points, declarations and side-effect indicators",()=>{
  const source='export function start(){ localStorage.setItem("x","1"); fetch("https://example.invalid"); }\n';
  const result=analyzeOtiBehavior("src/main.mjs",source);
  assert.equal(result.schema,"oti-behavior/v1");
  assert.equal(result.languageFamily,"js");
  assert.ok(result.entryPoints.some(x=>x.name==="start"));
  assert.ok(result.declarations.some(x=>x.name==="start"));
  assert.ok(result.stateEffects.some(x=>x.evidence.includes("localStorage")));
  assert.equal(result.confidence,"heuristic-static");
});

test("extracts JVM lifecycle and persistence indicators",()=>{
  const source='class SyncService { fun onStartCommand() { db.insert(row) } }';
  const result=analyzeOtiBehavior("app/src/SyncService.kt",source);
  assert.ok(result.entryPoints.some(x=>x.name==="onStartCommand"));
  assert.ok(result.stateEffects.some(x=>x.evidence.includes("insert")));
});

test("unsupported formats are explicitly marked unknown",()=>{
  const result=analyzeOtiBehavior("README.md","# Documentation");
  assert.equal(result.languageFamily,"unknown");
  assert.equal(result.confidence,"none");
});
