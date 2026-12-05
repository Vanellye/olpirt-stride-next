import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import { once } from 'node:events';
const port=8789;
const child=spawn(process.execPath,['tools/termux_quantinuum_bridge.mjs'],{env:{...process.env,G38_PORT:String(port),G38_UPSTREAM_URL:''},stdio:['ignore','pipe','pipe']});
let output='';
child.stdout.on('data',c=>output+=c.toString());
child.stderr.on('data',c=>output+=c.toString());
try{
  const deadline=Date.now()+5000;
  let health;
  while(Date.now()<deadline){try{health=await fetch('http://127.0.0.1:'+port+'/health');break}catch{await new Promise(r=>setTimeout(r,100))}}
  assert.ok(health,'relay did not start: '+output);
  assert.equal(health.status,200);
  const data=await health.json();
  assert.equal(data.service,'genesis38-termux-relay');
  assert.equal(data.providerExecution,false);
  const job=await fetch('http://127.0.0.1:'+port+'/v1/quantum/jobs',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({target:'helios-emulator',language:'pytket',program:'print(1)',shots:1})});
  assert.equal(job.status,503);
  const result=await job.json();
  assert.match(result.error,/No provider job was submitted/);
  console.log('Termux relay health and fail-closed submission checks passed.');
}finally{child.kill('SIGTERM');await Promise.race([once(child,'exit'),new Promise(r=>setTimeout(r,1000))])}
