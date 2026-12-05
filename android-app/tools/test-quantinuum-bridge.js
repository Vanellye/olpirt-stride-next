const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const source=fs.readFileSync('android-app/app/src/main/assets/genesis38/quantinuum-bridge.js','utf8');
const calls=[];
const sandbox={window:{},URL,document:{readyState:'complete',getElementById:()=>null},localStorage:{getItem:()=>null},fetch:async(url,opts)=>{calls.push({url,opts});return{ok:true,status:200,text:async()=>JSON.stringify({ok:true,provider:'quantinuum-nexus',job_id:'job-test',status:'QUEUED'})}}};
vm.runInNewContext(source,sandbox);
(async()=>{
 const q=sandbox.window.G38Quantinuum;
 assert.equal(q.version,'0.1.0-broker-client');
 assert.deepEqual(Array.from(q.targets),['helios-emulator','h2-emulator','helios','h2']);
 await q.health('https://broker.example');
 assert.equal(calls[0].url,'https://broker.example/health');
 await assert.rejects(()=>q.health('http://broker.example'),/HTTPS/);
 await assert.rejects(()=>q.submit('https://broker.example',{target:'helios',language:'guppy',program:'x',shots:10}),/explicit in-app confirmation/);
 await q.submit('https://broker.example',{target:'helios-emulator',language:'guppy',program:'main =',shots:100});
 assert.equal(calls[1].url,'https://broker.example/v1/quantum/jobs');
 assert.equal(JSON.parse(calls[1].opts.body).target,'helios-emulator');
 await assert.rejects(()=>q.submit('https://broker.example',{target:'helios-emulator',language:'guppy',program:'x',shots:0}),/Shots/);
 console.log('PASS: Nexus broker HTTPS policy, health route, emulator submission and hardware approval gate');
})().catch(e=>{console.error(e);process.exit(1)});
