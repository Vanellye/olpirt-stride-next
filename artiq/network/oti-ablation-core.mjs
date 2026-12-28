import { analyzeOtiBehavior } from "./oti-behavior-core.mjs";
import { createHash } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";

const SKIP = new Set([".git","node_modules",".gradle",".idea","build","dist","vendor",".next",".cache"]);
const SOURCE = new Set([".mjs",".cjs",".js",".ts",".tsx",".jsx",".json",".yaml",".yml",".toml",".sh",".bash",".py",".kt",".java",".c",".cc",".cpp",".h",".hpp",".og",".xml",".gradle",".kts"]);
const hash = b => createHash("sha256").update(b).digest("hex");
const inside = (root, candidate) => { const rel=path.relative(root,candidate); return rel==="" || (rel!==".." && !rel.startsWith(".."+path.sep) && !path.isAbsolute(rel)); };
const pushUnique = (list, item, seen) => { const key=JSON.stringify(item); if(!seen.has(key)){seen.add(key);list.push(item);} };
function extractSpecifiers(source) {
  const found=new Set();
  const patterns=[/\bimport\s+(?:[^"'()]*?\s+from\s+)?["']([^"']+)["']/g,/\bexport\s+[^"']*?\s+from\s+["']([^"']+)["']/g,/\brequire\s*\(\s*["']([^"']+)["']\s*\)/g,/\bimport\s*\(\s*["']([^"']+)["']\s*\)/g];
  for(const p of patterns) for(const m of source.matchAll(p)) found.add(m[1]);
  return [...found].sort();
}
function packageDependencies(data,file) {
  const result=[];
  for(const field of ["dependencies","devDependencies","optionalDependencies","peerDependencies"]) for(const [name,version] of Object.entries(data[field]||{})) result.push({from:file,specifier:name,kind:field,declaredVersion:String(version)});
  return result;
}
function analyzeText(file, source) {
  const edges=[], unresolved=[], observations=[];
  const add=(kind,specifier,detail={})=>edges.push({fromPath:file,specifier,kind,...detail});
  const unknown=(kind,expression,reason)=>unresolved.push({fromPath:file,kind,expression,reason});
  const ext=path.extname(file).toLowerCase();
  if([".mjs",".cjs",".js",".ts",".tsx",".jsx"].includes(ext)) {
    for(const specifier of extractSpecifiers(source)) add("source-import",specifier,{resolution:"pending"});
    for(const m of source.matchAll(/\b(?:import|require)\s*\(\s*(?!["'][^"']+["']\s*\))([^)]*)\)/g)) unknown("computed-module-load",m[1].trim(),"computed module specifier cannot be resolved statically");
    for(const m of source.matchAll(/\b(?:fetch|WebSocket|EventSource)\s*\(\s*[`"']([^`"']+)[`"']/g)) add("network-endpoint",m[1],{resolution:"observed-literal"});
    for(const m of source.matchAll(/\bhttps?:\/\/[^\s"'\x60<>]+/g)) add("network-url-literal",m[0].replace(/[),;]+$/,""),{resolution:"observed-literal"});
    for(const m of source.matchAll(/\b(?:register|load|use)Plugin\s*\(\s*["']([^"']+)["']/g)) add("plugin-registration",m[1],{resolution:"observed-literal"});
  }
  if(ext===".gradle" || ext===".kts") {
    for(const m of source.matchAll(/^\s*(?:include|includeFlat)\s*\(?\s*["']([^"']+)["']/gm)) add("gradle-project-include",m[1],{resolution:"pending"});
    for(const m of source.matchAll(/\b(?:implementation|api|compileOnly|runtimeOnly|testImplementation|androidTestImplementation|classpath)\s*\(?\s*["']([^"']+)["']/g)) add("gradle-dependency",m[1],{resolution:"declared-not-runtime-verified"});
    for(const m of source.matchAll(/\bproject\s*\(\s*["']([^"']+)["']/g)) add("gradle-project-dependency",m[1],{resolution:"pending"});
    for(const m of source.matchAll(/\b(?:exec|commandLine)\s*\(?\s*([^\n;]+)/g)) unknown("gradle-execution",m[1].trim(),"Gradle task may invoke external commands; execution is not evaluated");
  }
  if(path.basename(file).toLowerCase().startsWith("cmakelists.txt") || ext===".cmake") {
    for(const m of source.matchAll(/\badd_subdirectory\s*\(\s*([^\s)]+)/gi)) add("cmake-subdirectory",m[1],{resolution:"pending"});
    for(const m of source.matchAll(/\b(?:target_link_libraries|target_sources)\s*\(\s*([^\s)]+)\s+([^)]*)\)/gi)) add("cmake-target-link-or-source",m[1]+" <- "+m[2].trim().replace(/\s+/g," "),{resolution:"declared"});
    for(const m of source.matchAll(/\bfind_package\s*\(\s*([^\s)]+)/gi)) add("cmake-package",m[1],{resolution:"declared-not-runtime-verified"});
    for(const m of source.matchAll(/\b(?:execute_process|add_custom_command)\s*\(/gi)) unknown("cmake-build-command",m[0],"custom build command requires manual command-body inspection");
  }
  if(ext===".xml" && /AndroidManifest\.xml$/i.test(file)) {
    for(const m of source.matchAll(/<uses-permission\b[^>]*\bandroid:name\s*=\s*["']([^"']+)/gi)) add("android-permission",m[1],{resolution:"declared"});
    for(const m of source.matchAll(/<(activity|activity-alias|service|receiver|provider)\b[^>]*\bandroid:name\s*=\s*["']([^"']+)/gi)) add("android-component",m[2],{componentType:m[1],resolution:"declared"});
    for(const m of source.matchAll(/<uses-feature\b[^>]*\bandroid:name\s*=\s*["']([^"']+)/gi)) add("android-feature",m[1],{resolution:"declared"});
  }
  if(ext===".sh" || ext===".bash") {
    for(const m of source.matchAll(/^\s*(?:exec\s+)?(?:sudo\s+)?(node|npm|npx|pnpm|yarn|python3?|bash|sh|cmake|make|gradle|java|kotlinc|clang\+\+|g\+\+|curl|wget)\s+([^\n;&|]+)/gm)) add("shell-command-invocation",m[1]+" "+m[2].trim(),{resolution:"declared-not-executed"});
    for(const m of source.matchAll(/\b(?:eval|source)\s+([^\n;]+)/g)) unknown("shell-dynamic-execution",m[1].trim(),"dynamic shell execution or sourced file requires manual resolution");
    for(const m of source.matchAll(/\bhttps?:\/\/[^\s"'<>]+/g)) add("network-url-literal",m[0].replace(/[),;]+$/,""),{resolution:"observed-literal"});
  }
  if(ext===".json" && path.basename(file)==="package.json") {
    try { const data=JSON.parse(source); for(const dep of packageDependencies(data,file)) add("package-dependency",dep.specifier,{dependencyField:dep.kind,declaredVersion:dep.declaredVersion,resolution:"declared-not-runtime-verified"}); }
    catch(error) { unknown("manifest-parse-error","package.json",error.message); }
  }
  if(ext===".xml" && !/AndroidManifest\.xml$/i.test(file)) observations.push({kind:"xml-document",note:"XML parsed as text only; schema-specific references are not inferred"});
  return {edges,unresolved,observations};
}

/** Read-only static inventory. No project code is executed and no source is changed. */
export async function discoverOtiAblation({roots,maxFiles=10000,maxBytes=4*1024*1024}={}) {
  if(!Array.isArray(roots)||!roots.length) throw new TypeError("Explicit source roots are required");
  if(!Number.isSafeInteger(maxFiles)||maxFiles<1||maxFiles>50000) throw new RangeError("Invalid maxFiles");
  const canonical=[];
  for(const root of roots){const real=await fs.realpath(root);if(!(await fs.stat(real)).isDirectory())throw new TypeError("Source root must be a directory");if(canonical.some(other=>inside(other,real)||inside(real,other)))throw new Error("Source roots overlap");canonical.push(real);}
  const files=[],skipped=[];let entriesExamined=0,scanHalted=false;
  for(const root of canonical){
    async function walk(dir){
      if(scanHalted)return;
      const entries=await fs.readdir(dir,{withFileTypes:true});entries.sort((a,b)=>a.name.localeCompare(b.name));
      for(const entry of entries){
        entriesExamined++;const absolute=path.join(dir,entry.name),relative=path.relative(root,absolute);
        if(entriesExamined>maxFiles*20){skipped.push({root,path:relative,reason:"entry_scan_limit"});scanHalted=true;return;}
        if(entry.isSymbolicLink()){skipped.push({root,path:relative,reason:"symlink"});continue;}
        if(entry.isDirectory()){if(SKIP.has(entry.name)){skipped.push({root,path:relative,reason:"excluded_directory"});continue;}await walk(absolute);if(scanHalted)return;continue;}
        if(!entry.isFile()||(!SOURCE.has(path.extname(entry.name).toLowerCase())&&entry.name.toLowerCase()!=="cmakelists.txt"))continue;
        if(files.length>=maxFiles){skipped.push({root,path:relative,reason:"file_limit"});continue;}
        const stat=await fs.stat(absolute);if(stat.size>maxBytes){skipped.push({root,path:relative,reason:"size_limit"});continue;}
        const bytes=await fs.readFile(absolute),text=bytes.toString("utf8");
        files.push({id:hash(Buffer.from(root+"\0"+relative)).slice(0,24),root,path:relative,absolute,bytes:bytes.length,sha256:hash(bytes),extension:path.extname(entry.name).toLowerCase(),text});
      }
    }
    await walk(root);
  }
  const byRootPath=new Map(files.map(f=>[f.root+"\0"+f.path,f]));
  const nodes=files.map(f=>({id:f.id,root:f.root,path:f.path,bytes:f.bytes,sha256:f.sha256,extension:f.extension,behavior:analyzeOtiBehavior(f.path,f.text),classification:f.extension===".og"?"language-source-candidate":/package\.json$/.test(f.path)?"dependency-manifest":/AndroidManifest\.xml$/i.test(f.path)?"android-manifest":/CMakeLists\.txt$/i.test(f.path)||f.extension===".cmake"?"native-build-manifest":f.extension===".gradle"||f.extension===".kts"?"gradle-build-manifest":"unclassified-source",ablationDecision:"undetermined",execution:"not-executed"}));
  const edges=[],unresolved=[],observations=[],edgeSeen=new Set(),unresolvedSeen=new Set();
  for(const f of files){
    const a=analyzeText(f.path,f.text);
    for(const e of a.edges){
      if(e.kind==="source-import"&&e.specifier.startsWith(".")){
        const base=path.resolve(path.dirname(f.absolute),e.specifier),candidates=[base,...[".mjs",".js",".cjs",".ts",".json",".og",".kt",".java",".h",".hpp"].map(s=>base+s),...["index.mjs","index.js","index.ts","index.json"].map(s=>path.join(base,s))];
        const target=candidates.map(c=>byRootPath.get(f.root+"\0"+path.relative(f.root,c))).find(Boolean);
        if(target) pushUnique(edges,{from:f.id,to:target.id,fromPath:f.path,toPath:target.path,specifier:e.specifier,kind:"static-relative-import",resolution:"resolved"},edgeSeen);
        else pushUnique(unresolved,{from:f.id,fromPath:f.path,kind:"source-import",expression:e.specifier,reason:"target_not_found_in_scanned_roots"},unresolvedSeen);
      } else pushUnique(edges,{from:f.id,fromPath:f.path,...e},edgeSeen);
    }
    for(const u of a.unresolved)pushUnique(unresolved,{from:f.id,...u},unresolvedSeen);
    for(const o of a.observations)observations.push({from:f.id,fromPath:f.path,...o});
  }
  const consumers=new Map(nodes.map(n=>[n.id,0]));for(const e of edges)if(e.to&&consumers.has(e.to))consumers.set(e.to,consumers.get(e.to)+1);
  for(const n of nodes){n.dependencyCount=edges.filter(e=>e.from===n.id).length;n.consumerCount=consumers.get(n.id)||0;}
  return {schema:"oti-ablation-graph/v2",generatedAt:new Date().toISOString(),mode:"read-only-static-analysis",roots:canonical,limits:{maxFiles,maxBytes,entriesExamined},nodes,edges,unresolved,skipped,observations,limitations:["Gradle and CMake extraction is declaration-level; variables, generated configuration, toolchain resolution and conditional branches are not evaluated.","Android manifest extraction records declared components and permissions; runtime permission requests and platform policy are not inferred.","Shell command extraction is heuristic and does not model expansions, functions, sourced scripts or execution effects.","Network literals and selected API calls are indicators, not proof of reachable network behavior.","Computed module loads, reflection, generated code, native linker behavior and runtime plugin loading may remain unresolved.","No component is automatically classified as obsolete or safe to detach."]};
}

export function simulateOtiAblation(graph,candidateIds=[]) {
  if(!["oti-ablation-graph/v1","oti-ablation-graph/v2"].includes(graph?.schema))throw new TypeError("Unsupported dependency graph");
  const selected=new Set(candidateIds),known=new Set(graph.nodes.map(n=>n.id));for(const id of selected)if(!known.has(id))throw new Error("Unknown ablation candidate: "+id);
  const internal=graph.edges.filter(e=>e.to),cut=internal.filter(e=>selected.has(e.from)!==selected.has(e.to)),removed=graph.nodes.filter(n=>selected.has(n.id)),remaining=graph.nodes.filter(n=>!selected.has(n.id));
  const stranded=remaining.filter(n=>internal.some(e=>e.from===n.id&&selected.has(e.to)));
  return {schema:"oti-ablation-simulation/v1",mode:"dry-run-only",selected:[...selected],removedNodes:removed.map(n=>({id:n.id,path:n.path})),cutEdges:cut,potentiallyStrandedConsumers:stranded.map(n=>({id:n.id,path:n.path})),unresolvedDependencies:graph.unresolved.filter(e=>selected.has(e.from)),mutationPerformed:false,recommendation:stranded.length||cut.length?"review-replacements-and-contract-tests-before-detachment":"candidate-has-no-resolved-internal-edge-impact;runtime-validation-still-required"};
}
