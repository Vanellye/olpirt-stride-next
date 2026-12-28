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


function resolveBuildTargets(files,nodes,edges,unresolved) {
  const byRootPath=new Map(files.map(file=>[file.root+"\0"+file.path,file]));
  const nodeByFile=new Map(files.map(file=>[file.root+"\0"+file.path,nodes.find(node=>node.root===file.root&&node.path===file.path)]));
  const addNode=(id,root,filePath,kind,name)=> {
    if(nodes.some(node=>node.id===id)) return nodes.find(node=>node.id===id);
    const node={id,root,path:filePath,bytes:0,sha256:null,extension:kind,classification:kind,ablationDecision:"undetermined",execution:"not-executed",synthetic:true,name,behavior:{schema:"oti-behavior/v1",languageFamily:"build-target",confidence:"declaration-only",entryPoints:[],declarations:[],stateEffects:[],limitations:["Build target is a declaration-level graph node, not proof of a linked or executed artifact."]},dependencyCount:0,consumerCount:0};
    nodes.push(node);return node;
  };
  const link=(from,to,kind,evidence,resolution="resolved")=> {
    if(!from||!to){unresolved.push({kind,expression:evidence,reason:"declared build reference could not be resolved"});return;}
    pushUnique(edges,{from:from.id,to:to.id,fromPath:from.path,toPath:to.path,kind,resolution,evidence},edgeSeenLocal);
  };
  const edgeSeenLocal=new Set(edges.map(edge=>JSON.stringify(edge)));
  const findFile=(root,candidates)=>candidates.map(candidate=>byRootPath.get(root+"\0"+candidate)).find(Boolean);
  const buildFile=(root,base)=>findFile(root,[path.posix.join(base,"build.gradle"),path.posix.join(base,"build.gradle.kts")]);
  for(const file of files) {
    const source=file.text;
    const from=nodeByFile.get(file.root+"\0"+file.path);
    if(/(^|\/)settings\.gradle(\.kts)?$/i.test(file.path)) {
      const projectPaths=new Map();
      for(const match of source.matchAll(/\binclude\s*\(?\s*["']([^"']+)["']/g)) {
        const projectPath=match[1],segments=projectPath.replace(/^:/,"").split(":").filter(Boolean),directory=segments.join("/");
        const build=buildFile(file.root,directory);
        const project=addNode(hash(Buffer.from(file.root+"\0gradle-project:"+projectPath)).slice(0,24),file.root,projectPath,"gradle-project",projectPath);
        link(from,project,"gradle-includes-project",{line:source.slice(0,match.index).split("\n").length,projectPath});
        if(build) link(project,nodeByFile.get(build.root+"\0"+build.path),"gradle-project-build-file",{buildFile:build.path});
        else unresolved.push({from:from.id,fromPath:file.path,kind:"gradle-project-include",expression:projectPath,reason:"included project has no scanned build.gradle or build.gradle.kts"});
        projectPaths.set(projectPath,project);
      }
      for(const match of source.matchAll(/\bincludeFlat\s*\(?\s*["']([^"']+)["']/g)) {
        const projectPath=match[1],build=findFile(file.root,[projectPath+"/build.gradle",projectPath+"/build.gradle.kts"]);
        if(build) link(from,nodeByFile.get(build.root+"\0"+build.path),"gradle-includes-flat-project",{projectPath});
        else unresolved.push({from:from.id,fromPath:file.path,kind:"gradle-include-flat",expression:projectPath,reason:"flat project build file not found"});
      }
    }
    if(/(^|\/)build\.gradle(\.kts)?$/i.test(file.path)) {
      const modulePath=path.posix.dirname(file.path)==="."?":":":"+path.posix.dirname(file.path).split("/").join(":");
      const module=addNode(hash(Buffer.from(file.root+"\0gradle-project:"+modulePath)).slice(0,24),file.root,modulePath,"gradle-project",modulePath);
      link(module,from,"gradle-project-build-file",{buildFile:file.path});
      for(const match of source.matchAll(/\bproject\s*\(\s*["'](:[^"']+)["']\s*\)/g)) {
        const targetPath=match[1],segments=targetPath.replace(/^:/,"").split(":").filter(Boolean),targetBuild=buildFile(file.root,segments.join("/"));
        if(targetBuild) link(module,nodeByFile.get(targetBuild.root+"\0"+targetBuild.path),"gradle-project-dependency",{targetPath,line:source.slice(0,match.index).split("\n").length});
        else unresolved.push({from:from.id,fromPath:file.path,kind:"gradle-project-dependency",expression:targetPath,reason:"project dependency has no scanned target build file"});
      }
    }
    if(/(^|\/)CMakeLists\.txt$/i.test(file.path)||file.extension===".cmake") {
      for(const match of source.matchAll(/\badd_subdirectory\s*\(\s*([^\s)]+)/gi)) {
        const directory=path.posix.normalize(path.posix.join(path.posix.dirname(file.path),match[1]));
        const child=findFile(file.root,[path.posix.join(directory,"CMakeLists.txt")]);
        if(child) link(from,nodeByFile.get(child.root+"\0"+child.path),"cmake-subdirectory",{directory,line:source.slice(0,match.index).split("\n").length});
        else unresolved.push({from:from.id,fromPath:file.path,kind:"cmake-subdirectory",expression:match[1],reason:"subdirectory CMakeLists.txt not present in scanned roots"});
      }
      for(const match of source.matchAll(/\b(add_library|add_executable)\s*\(\s*([A-Za-z0-9_.:+-]+)\s*([^)]*)\)/gi)) {
        const [,command,name,body]=match,target=addNode(hash(Buffer.from(file.root+"\0cmake-target:"+name)).slice(0,24),file.root,name,"cmake-target",name);
        link(from,target,"cmake-defines-target",{command,line:source.slice(0,match.index).split("\n").length});
        const sourceTokens=body.split(/\s+/).filter(token=>/\.(?:c|cc|cpp|cxx|h|hpp)$/i.test(token));
        for(const token of sourceTokens) {
          const candidate=path.posix.normalize(path.posix.join(path.posix.dirname(file.path),token));
          const sourceFile=findFile(file.root,[candidate]);
          if(sourceFile) link(target,nodeByFile.get(sourceFile.root+"\0"+sourceFile.path),"cmake-target-source",{declaredSource:token});
          else unresolved.push({from:target.id,fromPath:name,kind:"cmake-target-source",expression:token,reason:"declared source file not found in scanned roots"});
        }
      }
      for(const match of source.matchAll(/\b(target_link_libraries|target_sources)\s*\(\s*([A-Za-z0-9_.:+-]+)\s+([^)]*)\)/gi)) {
        const [,command,name,tail]=match,owner=nodes.find(node=>node.root===file.root&&node.classification==="cmake-target"&&node.name===name);
        if(!owner){unresolved.push({from:from.id,fromPath:file.path,kind:"cmake-target-reference",expression:name,reason:"target referenced before or without a scanned add_library/add_executable declaration"});continue;}
        const tokens=tail.split(/\s+/).filter(Boolean).filter(token=>!["PRIVATE","PUBLIC","INTERFACE","BEFORE","AFTER","FILE_SET","BASE_DIRS","FILES"].includes(token));
        for(const token of tokens) {
          if(command==="target_sources"&&/\.(?:c|cc|cpp|cxx|h|hpp)$/i.test(token)) {
            const candidate=path.posix.normalize(path.posix.join(path.posix.dirname(file.path),token)),sourceFile=findFile(file.root,[candidate]);
            if(sourceFile) link(owner,nodeByFile.get(sourceFile.root+"\0"+sourceFile.path),"cmake-target-source",{declaredSource:token});
            else unresolved.push({from:owner.id,fromPath:name,kind:"cmake-target-source",expression:token,reason:"target source file not found"});
          } else if(command==="target_link_libraries") {
            const dependency=nodes.find(node=>node.root===file.root&&node.classification==="cmake-target"&&node.name===token);
            if(dependency) link(owner,dependency,"cmake-target-link",{library:token});
            else unresolved.push({from:owner.id,fromPath:name,kind:"cmake-link-library",expression:token,reason:"external or unresolved library; not treated as an internal target"});
          }
        }
      }
    }
  }
  // Resolve manifest component names only when a unique package/class declaration matches.
  const jvmFiles=files.filter(file=>[".kt",".java"].includes(file.extension));
  for(const file of files.filter(file=>/AndroidManifest\.xml$/i.test(file.path))) {
    const manifest=nodeByFile.get(file.root+"\0"+file.path);
    for(const match of file.text.matchAll(/<(activity|activity-alias|service|receiver|provider)\b[^>]*\bandroid:name\s*=\s*["']([^"']+)/gi)) {
      const raw=match[2],pkg=(file.text.match(/<manifest\b[^>]*\bpackage\s*=\s*["']([^"']+)/i)||[])[1]||"";
      const fqcn=raw.startsWith(".")?pkg+raw:raw.includes(".")?raw:(pkg?pkg+"."+raw:raw);
      const candidates=jvmFiles.filter(candidate=>{
        if(candidate.root!==file.root)return false;
        const declaredPackage=(candidate.text.match(/^\s*package\s+([A-Za-z0-9_.]+)/m)||[])[1]||"";
        const declaredClass=[...candidate.text.matchAll(/\bclass\s+([A-Za-z_$][\w$]*)/g)].map(item=>item[1]);
        return (declaredPackage?declaredPackage+".":"")+path.basename(candidate.path).replace(/\.(kt|java)$/i,"")===fqcn || declaredClass.includes(fqcn.split(".").pop());
      });
      if(candidates.length===1) link(manifest,nodeByFile.get(candidates[0].root+"\0"+candidates[0].path),"android-component-class",{component:fqcn,line:file.text.slice(0,match.index).split("\n").length});
      else unresolved.push({from:manifest?.id,fromPath:file.path,kind:"android-component-class",expression:fqcn,reason:candidates.length?"ambiguous source class match":"component class not found in scanned JVM sources"});
    }
  }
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
  resolveBuildTargets(files,nodes,edges,unresolved);
  const consumers=new Map(nodes.map(n=>[n.id,0]));for(const e of edges)if(e.to&&consumers.has(e.to))consumers.set(e.to,consumers.get(e.to)+1);
  for(const n of nodes){n.dependencyCount=edges.filter(e=>e.from===n.id).length;n.consumerCount=consumers.get(n.id)||0;}
  return {schema:"oti-ablation-graph/v2",generatedAt:new Date().toISOString(),mode:"read-only-static-analysis",roots:canonical,limits:{maxFiles,maxBytes,entriesExamined},nodes,edges,unresolved,skipped,observations,limitations:["Gradle project includes and project dependencies are resolved to scanned build files; plugin DSL, variables, included builds, generated configuration and conditional branches remain unresolved.","Android manifest components are mapped to JVM source only on a unique package/class match; runtime permission requests and platform policy are not inferred.","Shell command extraction is heuristic and does not model expansions, functions, sourced scripts or execution effects.","Network literals and selected API calls are indicators, not proof of reachable network behavior.","Computed module loads, reflection, generated code, native linker behavior, external CMake libraries and runtime plugin loading may remain unresolved.","No component is automatically classified as obsolete or safe to detach."]};
}

export function simulateOtiAblation(graph,candidateIds=[]) {
  if(!["oti-ablation-graph/v1","oti-ablation-graph/v2"].includes(graph?.schema))throw new TypeError("Unsupported dependency graph");
  const selected=new Set(candidateIds),known=new Set(graph.nodes.map(n=>n.id));for(const id of selected)if(!known.has(id))throw new Error("Unknown ablation candidate: "+id);
  const internal=graph.edges.filter(e=>e.to),cut=internal.filter(e=>selected.has(e.from)!==selected.has(e.to)),removed=graph.nodes.filter(n=>selected.has(n.id)),remaining=graph.nodes.filter(n=>!selected.has(n.id));
  const stranded=remaining.filter(n=>internal.some(e=>e.from===n.id&&selected.has(e.to)));
  return {schema:"oti-ablation-simulation/v1",mode:"dry-run-only",selected:[...selected],removedNodes:removed.map(n=>({id:n.id,path:n.path})),cutEdges:cut,potentiallyStrandedConsumers:stranded.map(n=>({id:n.id,path:n.path})),unresolvedDependencies:graph.unresolved.filter(e=>selected.has(e.from)),mutationPerformed:false,recommendation:stranded.length||cut.length?"review-replacements-and-contract-tests-before-detachment":"candidate-has-no-resolved-internal-edge-impact;runtime-validation-still-required"};
}
