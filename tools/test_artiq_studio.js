"use strict";
const fs=require("fs"),path=require("path"),assert=require("assert"),root=path.resolve(__dirname,"..");
const html=fs.readFileSync(path.join(root,"artiq/index.html"),"utf8"),js=fs.readFileSync(path.join(root,"artiq/studio.js"),"utf8"),dims=fs.readFileSync(path.join(root,"artiq/dimensions.js"),"utf8"),css=fs.readFileSync(path.join(root,"artiq/studio.css"),"utf8"),reg=JSON.parse(fs.readFileSync(path.join(root,"canis/pets/pet_capabilities.json"),"utf8"));
const spaces=["garden","atelier","forge","motion","sound","light","spatial"];
for(const id of spaces){assert(html.includes('id="'+id+'"'),"missing workspace "+id);assert(html.includes('data-space="'+id+'"'),"missing navigation for "+id)}
for(const f of ["pointerdown","pointermove","exportPng","exportSvg","exportBrief","localStorage"])assert(js.includes(f),"missing base feature "+f);
for(const f of ["playMotion","exportMotion","playSound","stopSound","exportSound","exportPalette","copyPalette","addPrimitive","exportSpatial","clearSpatial"])assert(dims.includes(f),"missing dimension feature "+f);
assert(css.includes("@media(max-width:760px)"),"missing phone layout");assert(css.includes(".dimension-grid"),"missing responsive dimension grid");
assert.strictEqual(reg.pets.length,41);assert.strictEqual(new Set(reg.pets.map(p=>p.id)).size,41);assert(reg.pets.every(p=>p.execution.mode==="prompt_scoped"&&p.execution.background_between_prompts===false));
assert(html.includes("not quantum computation"),"quantum disclaimer missing");assert(html.includes("No machine connection"),"fabrication boundary missing");assert(html.includes("Audio starts only after you press Play"),"audio consent boundary missing");
console.log("PASS: seven workspaces, navigation, responsive layout, canvas, motion, local sound, light palette, spatial export, 41 PET identities and capability boundaries");
