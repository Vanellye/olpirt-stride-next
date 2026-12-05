(function(root){'use strict';
const LIMIT=12*1024*1024,SCHEMA='artiq.project/v2',STUDIOS=['infiniteAtelier','dimensionalInk','topology4D'];
const byteLength=s=>typeof TextEncoder!=='undefined'?new TextEncoder().encode(s).length:s.length*2;
function sizeOf(p){return byteLength(JSON.stringify(p));}
function validate(p){
 const errors=[];if(!p||p.schema!==SCHEMA)errors.push('Unsupported package schema; expected '+SCHEMA);
 if(!p||typeof p.createdAt!=='string'||!Number.isFinite(Date.parse(p.createdAt)))errors.push('A valid createdAt timestamp is required');
 if(!p||!p.studios||typeof p.studios!=='object'||Array.isArray(p.studios))errors.push('Missing studios object');
 else{Object.keys(p.studios).forEach(k=>{if(!STUDIOS.includes(k))errors.push('Unknown studio '+k);});STUDIOS.forEach(k=>{if(!(k in p.studios))errors.push('Missing independent studio slot '+k);else if(p.studios[k]!==null&&(typeof p.studios[k]!=='object'||Array.isArray(p.studios[k])))errors.push(k+' payload must be an object or null');});if(p.studios.topology4D){const v=root.ARTIQ4D&&root.ARTIQ4D.validate(p.studios.topology4D);if(!v||!v.valid)errors.push('Invalid 4D topology payload: '+(v&&v.errors?v.errors.join('; '):'topology engine unavailable'));}}
 if(!p||!p.metadata||typeof p.metadata!=='object'||Array.isArray(p.metadata))errors.push('metadata must be an object');
 if(p&&sizeOf(p)>LIMIT)errors.push('Package exceeds 12 MB');return {valid:!errors.length,errors,bytes:p?sizeOf(p):0,limit:LIMIT};
}
function create(studios,metadata){studios=studios||{};const p={schema:SCHEMA,createdAt:new Date().toISOString(),metadata:metadata||{},studios:{infiniteAtelier:studios.infiniteAtelier??null,dimensionalInk:studios.dimensionalInk??null,topology4D:studios.topology4D??null}};const v=validate(p);if(!v.valid)throw Error(v.errors.join('; '));return p;}
function collect(studios,metadata){return create(studios,metadata);}
function merge(packages,metadata){if(!Array.isArray(packages)||!packages.length)throw Error('Provide at least one valid project package');const merged={infiniteAtelier:null,dimensionalInk:null,topology4D:null},seen=new Set();packages.forEach(p=>{const v=validate(p);if(!v.valid)throw Error(v.errors.join('; '));STUDIOS.forEach(k=>{const value=p.studios[k];if(value===null)return;if(seen.has(k))throw Error('Conflicting '+k+' payloads; choose one source before merging');merged[k]=value;seen.add(k);});});return create(merged,Object.assign({},...packages.map(p=>p.metadata||{}),metadata||{},{mergedPackages:packages.length}));}
function upgrade(p){if(p&&p.schema==='artiq.project/v1'&&p.studios&&typeof p.studios==='object'){let topology=p.studios.topology4D??null;if(topology&&topology.schema==='artiq.topology4/v1'&&root.ARTIQ4D)topology=root.ARTIQ4D.build(topology.vertices,topology.simplices,topology.kind||'migrated-v1');return {schema:SCHEMA,createdAt:typeof p.createdAt==='string'&&Number.isFinite(Date.parse(p.createdAt))?p.createdAt:new Date().toISOString(),metadata:p.metadata&&typeof p.metadata==='object'&&!Array.isArray(p.metadata)?Object.assign({},p.metadata,{migratedFrom:'artiq.project/v1'}):{migratedFrom:'artiq.project/v1'},studios:{infiniteAtelier:p.studios.infiniteAtelier??null,dimensionalInk:p.studios.dimensionalInk??null,topology4D:topology}};}return p;}
function download(p,name){const v=validate(p);if(!v.valid)throw Error(v.errors.join('; '));const b=new Blob([JSON.stringify(p,null,2)],{type:'application/json'}),u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download=name||'artiq-unified-project.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}
async function read(file){if(!file||file.size>LIMIT)throw Error('Choose a project under 12 MB');const p=upgrade(JSON.parse(await file.text())),v=validate(p);if(!v.valid)throw Error(v.errors.join('; '));return p;}
root.ARTIQProjectBridge={schema:SCHEMA,limit:LIMIT,studios:STUDIOS,validate,create,collect,merge,upgrade,download,read};
})(typeof globalThis!=='undefined'?globalThis:this);
