import test from 'node:test';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

globalThis.window = {};
await import(pathToFileURL(resolve('android-app/app/src/main/assets/genesis38/agent-council.js')).href);
const council = globalThis.window.G38Council;
const roster = Array.from({length:38},(_,i)=>({id:'pet-agent-'+String(i+1).padStart(3,'0'),name:'Creature '+(i+1),roleEmoji:'✦',system:'Distinct creature identity and specialty.'}));

test('all 38 agents participate and primary response is reused', async()=>{
 let calls=0;
 const result=await council.run({agents:roster,primaryId:roster[0].id,primaryAnswer:'primary answer',query:'build',ask:async a=>{calls++;return 'response '+a.name}});
 assert.equal(result.total,38);
 assert.equal(result.completed,38);
 assert.equal(result.failed,0);
 assert.equal(calls,37);
 assert.equal(result.results[0].text,'primary answer');
});
test('worker concurrency is bounded and configurable',async()=>{
 council.configure({concurrency:3});let active=0,peak=0;
 await council.run({agents:roster,primaryId:roster[0].id,primaryAnswer:'ok',query:'x',ask:async()=>{active++;peak=Math.max(peak,active);await new Promise(r=>setTimeout(r,3));active--;return 'ok'}});
 assert.ok(peak<=3);assert.ok(peak>1);
 assert.equal(council.configure({concurrency:38}).concurrency,38);
 council.configure({concurrency:6});
});
test('one provider failure does not cancel other agents',async()=>{
 const result=await council.run({agents:roster,primaryId:roster[0].id,primaryAnswer:'ok',query:'x',ask:async a=>{if(a.id===roster[2].id)throw Error('offline');return 'ok'}});
 assert.equal(result.total,38);assert.equal(result.failed,1);assert.equal(result.completed,38);
});
test('compute capability list distinguishes emulator and hardware gates',()=>{
 const c=council.computeCapabilities();
 assert.ok(c.some(x=>x.id==='quantinuum-emulator'));
 assert.ok(c.some(x=>x.id==='quantinuum-hardware'&&x.available.includes('explicit approval')));
});
