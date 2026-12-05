import fs from 'node:fs';import assert from 'node:assert/strict';
const assistant=fs.readFileSync(new URL('../artiq/companion-assistant.js',import.meta.url),'utf8');
const relay=fs.readFileSync(new URL('./termux_quantinuum_bridge.mjs',import.meta.url),'utf8');
const html=fs.readFileSync(new URL('../artiq/index.html',import.meta.url),'utf8');
for(const token of ['registry.search','registry.profile.read','favorites.toggle','care.journal.append','workspace.open.atelier','workspace.open.forge'])assert.ok(assistant.includes(token),'missing local tool '+token);
assert.ok(html.includes('id="companionBubble"')&&html.includes('companion-assistant.js'),'floating assistant not wired');
assert.ok(relay.includes('hardware_approved')&&relay.includes('No provider job was submitted'),'relay safety gates missing');
assert.ok(relay.includes('G38_UPSTREAM_URL'),'relay must require explicit upstream config');
console.log('Companion assistant and Termux relay contract checks passed.');
