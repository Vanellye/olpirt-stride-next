(()=>{"use strict";
const $=id=>document.getElementById(id),status=$("inkStatus"),stats=$("meshStats");
function say(s){if(status)status.textContent=s}
function download(name,content,type){const url=URL.createObjectURL(new Blob([content],{type})),a=document.createElement("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1500)}
function refresh(){const api=window.ARTIQ_INK_MESH;if(!api)return;const s=api.refresh?api.refresh():api.stats(),m=api.materialState?api.materialState():null;if(stats)stats.textContent=s.vertices.toLocaleString()+" editable vertices · "+s.faces.toLocaleString()+" triangles · "+s.objects+" separate scene objects";if(m){const hex="#"+m.tint.map(v=>Math.round(Math.max(0,Math.min(1,v))*255).toString(16).padStart(2,"0")).join("");if($("materialTint"))$("materialTint").value=hex;if($("metallic"))$("metallic").value=Math.round(m.metallic*100);if($("roughness"))$("roughness").value=Math.round(m.roughness*100);if($("metallicOut"))$("metallicOut").textContent=Math.round(m.metallic*100)+"%";if($("roughnessOut"))$("roughnessOut").textContent=Math.round(m.roughness*100)+"%"}}
function glb(snapshot){
 const objects=[{form:snapshot.form,positions:snapshot.positions,normals:snapshot.normals,indices:snapshot.indices,offset:snapshot.offset||[0,0,0],material:snapshot.material||{tint:[1,1,1],metallic:.25,roughness:.42}},...(snapshot.objects||[])];
 const chunks=[],views=[],accessors=[],meshes=[],nodes=[],materials=[],total=[];
 let offset=0;
 const append=(typed,target)=>{while(offset%4){total.push(0);offset++}const start=offset,bytes=new Uint8Array(typed.buffer,typed.byteOffset,typed.byteLength);for(const b of bytes)total.push(b);offset+=bytes.length;const v=views.length;views.push({buffer:0,byteOffset:start,byteLength:bytes.length,target});return v};
 const accessor=(view,componentType,count,type,min,max)=>{const a=accessors.length;accessors.push({bufferView:view,componentType,count,type,...(min?{min}:{}),...(max?{max}:{})});return a};
 objects.forEach((o,i)=>{
  const p=new Float32Array(o.positions||[]),n=new Float32Array(o.normals||[]),ix=new Uint16Array(o.indices||[]);
  if(!p.length||p.length%3||!ix.length||ix.length%3||ix.some(v=>v>=p.length/3))throw Error("Scene mesh "+(i+1)+" has invalid geometry");
  const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(let k=0;k<p.length;k+=3)for(let a=0;a<3;a++){min[a]=Math.min(min[a],p[k+a]);max[a]=Math.max(max[a],p[k+a])}
  const pv=append(p,34962),nv=append(n.length===p.length?n:new Float32Array(p.length),34962),iv=append(ix,34963);
  const pa=accessor(pv,5126,p.length/3,"VEC3",min,max),na=accessor(nv,5126,p.length/3,"VEC3"),ia=accessor(iv,5123,ix.length,"SCALAR");
  const mat=o.material||snapshot.material||{tint:[1,1,1],metallic:.25,roughness:.42},tint=mat.tint||[1,1,1],mi=materials.length;
  materials.push({name:"ARTIQ Material "+(i+1),pbrMetallicRoughness:{baseColorFactor:[tint[0]??1,tint[1]??1,tint[2]??1,1],metallicFactor:Math.max(0,Math.min(1,mat.metallic??.25)),roughnessFactor:Math.max(0,Math.min(1,mat.roughness??.42))}});
  meshes.push({name:"ARTIQ "+(o.form||"Mesh")+" "+(i+1),primitives:[{attributes:{POSITION:pa,NORMAL:na},indices:ia,material:mi,mode:4}]});
  nodes.push({name:"ARTIQ Object "+(i+1),mesh:i,translation:o.offset||[0,0,0]});
 });
 const binary=new Uint8Array(total),json={asset:{version:"2.0",generator:"ARTIQ Dimensional Ink Studio"},scene:0,scenes:[{nodes:nodes.map((_,i)=>i)}],nodes,meshes,materials,buffers:[{byteLength:binary.length}],bufferViews:views,accessors};
 const enc=new TextEncoder(),j=enc.encode(JSON.stringify(json)),jp=(j.length+3)&~3,bp=(binary.length+3)&~3,totalLength=12+8+jp+8+bp,out=new Uint8Array(totalLength),dv=new DataView(out.buffer);
 dv.setUint32(0,0x46546c67,true);dv.setUint32(4,2,true);dv.setUint32(8,totalLength,true);dv.setUint32(12,jp,true);dv.setUint32(16,0x4e4f534a,true);out.fill(0x20,20,20+jp);out.set(j,20);const bhead=20+jp;dv.setUint32(bhead,bp,true);dv.setUint32(bhead+4,0x004e4942,true);out.set(binary,bhead+8);return out;
}
$("addSceneObject")?.addEventListener("click",()=>{try{const api=window.ARTIQ_INK_MESH;if(!api)throw Error("3D mesh is still initializing");const o=api.addObject($("form").value);refresh();say("Added independent "+o.form+" mesh object · "+o.count+" objects in scene.")}catch(e){say("Add object failed: "+e.message)}});
$("removeSceneObject")?.addEventListener("click",()=>{try{const n=window.ARTIQ_INK_MESH.removeObject();refresh();say("Selected object removed · "+n+" objects remain.")}catch(e){say(e.message)}});
$("clearSceneObjects")?.addEventListener("click",()=>{window.ARTIQ_INK_MESH?.clearObjects();refresh();say("Extra scene objects cleared. Primary mesh retained.")});
$("subdivideMesh")?.addEventListener("click",()=>{try{const r=window.ARTIQ_INK_MESH.subdivide();refresh();say("Primary mesh subdivided · "+r.vertices.toLocaleString()+" vertices · "+r.faces.toLocaleString()+" faces.")}catch(e){say("Subdivision stopped safely: "+e.message)}});
["materialTint","metallic","roughness"].forEach(id=>$(id)?.addEventListener("input",()=>{const m=window.ARTIQ_INK_MESH?.setMaterial();if(!m)return;$("metallicOut").textContent=Math.round(m.metallic*100)+"%";$("roughnessOut").textContent=Math.round(m.roughness*100)+"%";refresh()}));
$("sceneObjectSelect")?.addEventListener("change",refresh);
["objectX","objectY","objectZ"].forEach(id=>$(id)?.addEventListener("input",()=>{window.ARTIQ_INK_MESH?.setTransform();refresh()}));
$("exportOBJ")?.addEventListener("click",()=>{try{download("artiq-scene-editable.obj",window.ARTIQ_INK_MESH.toOBJ(),"text/plain");say("OBJ scene exported · separate objects and triangle faces included.")}catch(e){say("OBJ export failed: "+e.message)}});
$("exportGLB")?.addEventListener("click",()=>{try{const bytes=glb(window.ARTIQ_INK_MESH.snapshot());download("artiq-scene.glb",bytes,"model/gltf-binary");say("GLB exported · "+window.ARTIQ_INK_MESH.stats().objects+" scene objects with editable geometry and PBR materials.")}catch(e){say("GLB export failed: "+e.message)}});
if(status&&"MutationObserver"in window)new MutationObserver(refresh).observe(status,{childList:true,subtree:true,characterData:true});
refresh();window.addEventListener("load",refresh);
})();