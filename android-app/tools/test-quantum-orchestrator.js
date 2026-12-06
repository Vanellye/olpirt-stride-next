'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('assert');
const context={window:{}};vm.runInNewContext(fs.readFileSync('android-app/app/src/main/assets/genesis38/quantum-orchestrator.js','utf8'),context);
const q=context.window.G38Quantum;
assert(q,'orchestrator exported');
assert.strictEqual(q.version,'1.2-classical-adaptive');
assert.strictEqual(q.roleEmoji('Security Engineer'),'🛡️');
const p=q.plan('Android APK build performance and security verification',['Creative Director','Android Engineer','Security Engineer','Research Analyst','Music Systems Designer']);
assert.strictEqual(p.mode,'quantum-inspired-classical');
assert(p.selectedSpecialists.includes('Android Engineer'));
assert(p.selectedSpecialists.length<=4);
assert(p.hypotheses.reduce((n,h)=>n+h.weight,0)>.999);
const ranked=q.synthesize('verify Android build security',[
 {name:'Creative',text:'A story about colors and music.'},
 {name:'Android',text:'Verified Android build logs show the APK test passed.'},
 {name:'Security',text:'Security review: protect privacy, approval and rollback.'}
]);
assert.strictEqual(ranked.length,3);
assert(ranked[0].score>=ranked[1].score);
assert(ranked.every(x=>Number.isFinite(x.score)&&x.score>=0&&x.score<=1));
assert(p.evidenceLabel.includes('NOT QUANTUM'));
console.log('PASS: adaptive quantum-inspired orchestrator selection, weighting, scoring and honesty guard');
