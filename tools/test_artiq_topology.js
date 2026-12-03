'use strict';
const assert=require('node:assert/strict');
const T=require('../artiq/topology-4d.js');
const h=T.createHypercube(),s=T.createSimplex4();
assert.equal(h.schema,'artiq.topology4/v2');
assert.equal(h.vertices.length,16);
assert.equal(h.simplices.length,24);
assert.equal(T.validate(h).valid,true);
assert.equal(T.validate(h).eulerCharacteristic,1);
assert.equal(T.validate(s).valid,true);
assert.equal(T.validate(s).eulerCharacteristic,1);
assert.deepEqual(T.fVector(h),[16,65,110,80,24]);
assert.equal(T.chainCheck(h).length,0);
const angles={xy:.2,xz:-.3,xw:.7,yz:.4,yw:-.3,zw:1.1};
for(const a of [{},angles]){
 const q=T.slice(h,.5,a);
 assert.ok(q.points.length>0);
 assert.ok(q.cells.length>0);
 q.points.forEach(p=>assert.equal(p.length,3));
 q.cells.forEach(cell=>{assert.equal(cell.vertices.length,4);cell.vertices.forEach(i=>assert.ok(i>=0&&i<q.points.length));});
}
const bad=JSON.parse(JSON.stringify(h));bad.simplices[0].vertices.pop();
assert.equal(T.validate(bad).valid,false);
const degenerate=JSON.parse(JSON.stringify(s));degenerate.vertices[4].p=degenerate.vertices[0].p.slice();
assert.equal(T.validate(degenerate).valid,false);
const stale=JSON.parse(JSON.stringify(h));stale.cells[1].pop();
assert.equal(T.validate(stale).valid,false);
assert.deepEqual(T.rotate4([1,2,3,4],{}),[1,2,3,4]);
console.log('ARTIQ 4D topology v2 passed: full f-vector, Euler characteristic, non-degenerate 4-simplices, exact chain identities, six-plane rotations, tetrahedralized slices, malformed and stale-cell rejection.');
