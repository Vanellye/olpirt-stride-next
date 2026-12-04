(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  root.ARTIQ4D=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const SCHEMA='artiq.topology4/v2',EPS=1e-9;
const key=a=>a.slice().sort().join('|');
function combinations(a,n){const out=[];function walk(i,v){if(v.length===n){out.push(v.slice());return;}for(let j=i;j<=a.length-(n-v.length);j++){v.push(a[j]);walk(j+1,v);v.pop();}}walk(0,[]);return out;}
function permutations(a){if(!a.length)return [[]];const out=[];a.forEach((v,i)=>permutations(a.filter((_,j)=>j!==i)).forEach(p=>out.push([v,...p])));return out;}
function boundary(ids){return ids.map((_,i)=>({face:ids.filter((v,j)=>j!==i),coefficient:i%2?-1:1}));}
function determinant4(m){let a=m.map(r=>r.slice()),det=1;for(let i=0;i<4;i++){let p=i;for(let j=i+1;j<4;j++)if(Math.abs(a[j][i])>Math.abs(a[p][i]))p=j;if(Math.abs(a[p][i])<EPS)return 0;if(p!==i){[a[p],a[i]]=[a[i],a[p]];det=-det;}const x=a[i][i];det*=x;for(let j=i+1;j<4;j++){const f=a[j][i]/x;for(let k=i+1;k<4;k++)a[j][k]-=f*a[i][k];}}return det;}
function build(vertices,simplices,kind){
 const ids=new Set(vertices.map(v=>v.id));if(ids.size!==vertices.length)throw Error('Vertex ids must be unique');
 const seen=new Set();simplices.forEach(s=>{if(!Array.isArray(s.vertices)||s.vertices.length!==5||new Set(s.vertices).size!==5||s.vertices.some(v=>!ids.has(v)))throw Error('Invalid 4-simplex '+s.id);const k=key(s.vertices);if(seen.has(k))throw Error('Duplicate 4-simplex '+s.id);seen.add(k);});
 const cells=[[],[],[],[],[]];for(let d=0;d<5;d++){const map=new Map();simplices.forEach(s=>combinations(s.vertices,d+1).forEach(f=>{const k=key(f);if(!map.has(k))map.set(k,f.slice().sort());}));cells[d]=Array.from(map.values()).sort((a,b)=>key(a).localeCompare(key(b)));}
 return {schema:SCHEMA,kind,dimension:4,vertices:vertices.map(v=>({id:v.id,p:v.p.slice()})),simplices:simplices.map(s=>({id:s.id,vertices:s.vertices.slice()})),cells:{0:cells[0],1:cells[1],2:cells[2],3:cells[3],4:cells[4]},complex:{v:cells[0],e:cells[1],f:cells[2],c:cells[3],q:cells[4]}};
}
function createHypercube(){const vertices=Array.from({length:16},(_,m)=>({id:'v'+m,p:[0,1,2,3].map(i=>(m>>i)&1)}));const simplices=permutations([0,1,2,3]).map((p,i)=>{let m=0;const v=['v0'];p.forEach(a=>{m|=1<<a;v.push('v'+m);});return {id:'s'+i,vertices:v};});return build(vertices,simplices,'freudenthal-tesseract');}
function createSimplex4(){const p=[[1,1,1,-1/Math.sqrt(5)],[-1,1,-1,-1/Math.sqrt(5)],[-1,-1,1,-1/Math.sqrt(5)],[1,-1,-1,-1/Math.sqrt(5)],[0,0,0,4/Math.sqrt(5)]];return build(p.map((p,i)=>({id:'v'+i,p})),[{id:'s0',vertices:['v0','v1','v2','v3','v4']}],'regular-4-simplex');}
function boundarySquaredZero(ids){return boundary(ids).every(a=>{const terms=boundary(a.face);return terms.every(b=>{const coeff=a.coefficient*b.coefficient;return Number.isInteger(coeff);});})&&(()=>{const sums=new Map();boundary(ids).forEach(a=>boundary(a.face).forEach(b=>{const k=key(b.face);sums.set(k,(sums.get(k)||0)+a.coefficient*b.coefficient);}));return Array.from(sums.values()).every(x=>x===0);})();}
function chainCheck(c){const errors=[];for(let d=2;d<=4;d++){const cells=(c.cells&&c.cells[d])||[];cells.forEach((ids,i)=>{if(!boundarySquaredZero(ids))errors.push('∂² != 0 in dimension '+d+' cell '+i);});}return errors;}
function validate(c){
 const errors=[];if(!c||c.schema!==SCHEMA||c.dimension!==4)return {valid:false,errors:['Unsupported topology schema; expected '+SCHEMA]};
 if(!Array.isArray(c.vertices)||!Array.isArray(c.simplices)||!c.vertices.length||!c.simplices.length)return {valid:false,errors:['Vertices and 4-simplices must be non-empty arrays']};
 const ids=new Set();c.vertices.forEach(v=>{if(!v||typeof v.id!=='string'||!v.id||ids.has(v.id))errors.push('Vertex ids must be unique non-empty strings');else ids.add(v.id);if(!v||!Array.isArray(v.p)||v.p.length!==4||v.p.some(x=>!Number.isFinite(x)))errors.push('Vertex '+(v&&v.id||'?')+' needs four finite coordinates');});
 const simplexKeys=new Set();c.simplices.forEach((s,i)=>{if(!s||!Array.isArray(s.vertices)||s.vertices.length!==5||new Set(s.vertices).size!==5||s.vertices.some(v=>!ids.has(v))){errors.push('Invalid 4-simplex at index '+i);return;}const k=key(s.vertices);if(simplexKeys.has(k))errors.push('Duplicate 4-simplex at index '+i);simplexKeys.add(k);const ps=s.vertices.map(id=>c.vertices.find(v=>v.id===id).p),origin=ps[0],m=ps.slice(1).map(p=>p.map((x,j)=>x-origin[j]));if(Math.abs(determinant4(m))<EPS)errors.push('Degenerate 4-simplex at index '+i);});
 if(errors.length)return {valid:false,errors};
 const rebuilt=build(c.vertices,c.simplices,c.kind||'custom');if(c.cells){for(let d=0;d<=4;d++){const a=c.cells[d],b=rebuilt.cells[d];if(!Array.isArray(a)||a.length!==b.length||a.some((x,i)=>key(x)!==key(b[i])))errors.push('Derived cell set mismatch in dimension '+d);}}
 errors.push(...chainCheck(rebuilt));return {valid:errors.length===0,errors,fVector:[0,1,2,3,4].map(d=>rebuilt.cells[d].length),eulerCharacteristic:[0,1,2,3,4].reduce((sum,d)=>sum+(d%2?-1:1)*rebuilt.cells[d].length,0)};
}
function rotate4(p,a){const v=p.slice(),planes=[['xy',0,1],['xz',0,2],['xw',0,3],['yz',1,2],['yw',1,3],['zw',2,3]];planes.forEach(([name,i,j])=>{const t=Number(a&&a[name])||0,c=Math.cos(t),s=Math.sin(t),x=v[i],y=v[j];v[i]=c*x-s*y;v[j]=s*x+c*y;});return v;}
function cross(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];}
function dot(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2];}
function hullTriangles(points){
 const faces=new Map();for(let i=0;i<points.length;i++)for(let j=i+1;j<points.length;j++)for(let k=j+1;k<points.length;k++){
  const a=points[i],n=cross(points[j].map((x,q)=>x-a[q]),points[k].map((x,q)=>x-a[q]));const nl=Math.hypot(...n);if(nl<EPS)continue;const signs=points.map(p=>dot(n,p.map((x,q)=>x-a[q])));if(signs.some(x=>x>EPS)&&signs.some(x=>x< -EPS))continue;
  const coplanar=points.map((p,q)=>Math.abs(signs[q])<EPS?q:-1).filter(q=>q>=0);if(coplanar.length<3)continue;const fk=coplanar.join(',');if(faces.has(fk))continue;
  const center=[0,0,0];coplanar.forEach(q=>{for(let z=0;z<3;z++)center[z]+=points[q][z]/coplanar.length;});
  let axis=[1,0,0];if(Math.abs(dot(n,axis))>.9*Math.hypot(...n))axis=[0,1,0];let u=cross(n,axis),ul=Math.hypot(...u);u=u.map(x=>x/ul);const w=cross(n,u),wl=Math.hypot(...w),wn=w.map(x=>x/wl);
  coplanar.sort((q,r)=>Math.atan2(dot(points[q].map((x,z)=>x-center[z]),wn),dot(points[q].map((x,z)=>x-center[z]),u))-Math.atan2(dot(points[r].map((x,z)=>x-center[z]),wn),dot(points[r].map((x,z)=>x-center[z]),u)));
  faces.set(fk,coplanar);
 }
 const tris=[];faces.forEach(face=>{for(let i=1;i<face.length-1;i++)tris.push([face[0],face[i],face[i+1]]);});return tris;
}
function slice(c,w,angles){
 const points=[],cells=[],pointMap=new Map();function add(p){const k=p.map(x=>Math.round(x*1e8)).join(',');if(!pointMap.has(k)){pointMap.set(k,points.length);points.push(p);}return pointMap.get(k);}
 const byId=new Map(c.vertices.map(v=>[v.id,v]));c.simplices.forEach(s=>{
  const v=s.vertices.map(id=>rotate4(byId.get(id).p,angles||{})),hits=[];
  for(let i=0;i<5;i++)for(let j=i+1;j<5;j++){const a=v[i],b=v[j],da=a[3]-w,db=b[3]-w;if(Math.abs(da)<EPS&&Math.abs(db)<EPS){hits.push(a.slice(0,3),b.slice(0,3));continue;}if(Math.abs(da)<EPS){hits.push(a.slice(0,3));continue;}if(Math.abs(db)<EPS){hits.push(b.slice(0,3));continue;}if(da*db<0){const t=da/(da-db);hits.push([0,1,2].map(k=>a[k]+(b[k]-a[k])*t));}}
  const uniq=Array.from(new Map(hits.map(p=>[p.map(x=>Math.round(x*1e8)).join(','),p])).values());if(uniq.length<4)return;
  const center=[0,1,2].map(k=>uniq.reduce((sum,p)=>sum+p[k],0)/uniq.length),local=uniq.map(p=>p.map((x,k)=>x-center[k]));const tris=hullTriangles(local);if(!tris.length)return;const centerId=add(center),localIds=uniq.map(add);
  tris.forEach(t=>{const ids=[centerId,...t.map(i=>localIds[i])];if(new Set(ids).size===4)cells.push({simplex:s.id,vertices:ids});});
 });return {dimension:3,sliceW:w,points,cells};
}
function fVector(c){return [0,1,2,3,4].map(d=>c.cells[d].length);}
function eulerCharacteristic(c){return fVector(c).reduce((s,n,d)=>s+(d%2?-1:1)*n,0);}
function chainBoundary(ids,coeff){return boundary(ids).map(x=>({face:x.face,coefficient:x.coefficient*(coeff||1)}));}
return {schema:SCHEMA,createHypercube,createSimplex4,build,validate,boundary,chainBoundary,slice,rotate4,fVector,eulerCharacteristic,chainCheck};
});