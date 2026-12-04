(()=>{"use strict";
const $=id=>document.getElementById(id);
const status=$("inkStatus"),stats=$("meshStats");
function download(name,content,type){const url=URL.createObjectURL(new Blob([content],{type})),a=document.createElement("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1200)}
function refresh(){const api=window.ARTIQ_INK_MESH;if(!api||!stats)return;const s=api.stats();stats.textContent=s.vertices.toLocaleString()+" editable vertices · "+s.faces.toLocaleString()+" triangular faces · "+s.form+" mesh"}
$("exportOBJ")?.addEventListener("click",()=>{try{const api=window.ARTIQ_INK_MESH;if(!api)throw Error("3D mesh is still initializing");download("artiq-editable-mesh.obj",api.toOBJ(),"text/plain");if(status)status.textContent="Editable OBJ mesh exported · vertices and triangle faces included."}catch(e){if(status)status.textContent="Mesh export failed: "+e.message}});
if(status&&"MutationObserver"in window)new MutationObserver(refresh).observe(status,{childList:true,subtree:true,characterData:true});
refresh();window.addEventListener("load",refresh);
})();