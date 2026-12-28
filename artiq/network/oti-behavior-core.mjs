import path from "node:path";

const patterns = {
  js: {
    declarations: [/\bexport\s+(?:async\s+)?function\s+([\w$]+)/g,/\bexport\s+(?:const|let|var|class)\s+([\w$]+)/g,/\b(?:async\s+)?function\s+([\w$]+)\s*\(/g,/\bclass\s+([\w$]+)/g],
    entry: [/\b(?:main|start|bootstrap|init|run)\s*\(/g,/\b(?:createServer|listen)\s*\(/g],
    effects: [/\b(?:localStorage|sessionStorage|indexedDB)\s*\./g,/\b(?:writeFile|appendFile|rename|unlink|mkdir)\s*\(/g,/\b(?:fetch|WebSocket|EventSource)\s*\(/g,/\b(?:setItem|put|insert|update|delete)\s*\(/g]
  },
  jvm: {
    declarations: [/\b(?:public|protected|private)?\s*(?:static\s+)?(?:suspend\s+)?(?:fun|void|int|long|boolean|String|[A-Z][\w<>?, ]+)\s+([\w$]+)\s*\(/g,/\bclass\s+([\w$]+)/g],
    entry: [/\bfun\s+main\s*\(/g,/\bstatic\s+void\s+main\s*\(/g,/\b(?:onCreate|onStartCommand|onReceive|doWork)\s*\(/g],
    effects: [/\b(?:SharedPreferences|DataStore|SQLiteDatabase|RoomDatabase)\b/g,/\b(?:FileOutputStream|FileWriter|Files\.write)\b/g,/\b(?:HttpURLConnection|OkHttpClient|Retrofit)\b/g,/\b(?:insert|update|delete|commit)\s*\(/g]
  },
  native: {
    declarations: [/\b(?:[A-Za-z_][\w:*&<> ]+\s+)?([A-Za-z_][\w:]*)\s*\([^;{}]*\)\s*\{/g],
    entry: [/\bmain\s*\(/g,/\bJNIEXPORT\b/g],
    effects: [/\b(?:open|read|write|close|rename|unlink)\s*\(/g,/\b(?:socket|connect|send|recv|accept)\s*\(/g,/\b(?:sqlite3_[a-z_]+)\s*\(/g,/\b(?:std::thread|pthread_create)\s*\(/g]
  },
  shell: {
    declarations: [/^\s*([A-Za-z_][\w-]*)\s*\(\s*\)\s*\{/gm,/^\s*function\s+([A-Za-z_][\w-]*)/gm],
    entry: [/^\s*(?:exec\s+)?(?:node|python3?|bash|sh|gradle|cmake|make)\s+/gm],
    effects: [/\b(?:printf|echo|cat|tee)\b/g,/\b(?:curl|wget|ssh|nc)\b/g,/\b(?:mkdir|rm|mv|cp|chmod|chown)\b/g]
  }
};

function family(file) {
  const ext=path.extname(file).toLowerCase();
  if([".js",".mjs",".cjs",".ts",".tsx",".jsx"].includes(ext)) return "js";
  if([".kt",".java"].includes(ext)) return "jvm";
  if([".c",".cc",".cpp",".h",".hpp"].includes(ext)) return "native";
  if([".sh",".bash"].includes(ext)) return "shell";
  return null;
}
function lineAt(source,index){return source.slice(0,index).split("\n").length;}
function collect(source,regex,kind) {
  const out=[];
  for(const match of source.matchAll(regex)) out.push({kind,name:match[1]||match[0].trim(),line:lineAt(source,match.index),evidence:match[0].trim().slice(0,180)});
  return out;
}

/** Static behavior signals only; this module never executes inspected source. */
export function analyzeOtiBehavior(file,source) {
  const lang=family(file);
  if(!lang) return {schema:"oti-behavior/v1",file,languageFamily:"unknown",confidence:"none",entryPoints:[],declarations:[],stateEffects:[],limitations:["No behavior parser is registered for this file type."]};
  const p=patterns[lang];
  const declarations=p.declarations.flatMap(regex=>collect(source,regex,"declaration"));
  const entryPoints=p.entry.flatMap(regex=>collect(source,regex,"entry-point"));
  const stateEffects=p.effects.flatMap(regex=>collect(source,regex,"side-effect-indicator"));
  const seen=new Set();
  const unique=items=>items.filter(item=>{const key=item.kind+"|"+item.name+"|"+item.line;if(seen.has(key))return false;seen.add(key);return true;});
  return {
    schema:"oti-behavior/v1",file,languageFamily:lang,confidence:"heuristic-static",
    entryPoints:unique(entryPoints),declarations:unique(declarations),stateEffects:unique(stateEffects),
    signals:{declarationCount:declarations.length,entryPointCount:entryPoints.length,stateEffectCount:stateEffects.length},
    limitations:["Regex-derived symbols and effects are candidate evidence, not a complete call graph.","Overloads, macros, reflection, generated code, dynamic dispatch, aliases and indirect effects may be missed or misidentified.","No source code is executed; runtime behavior requires separate instrumented fixtures."]
  };
}
