import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
const server=fs.readFileSync(new URL("../server.js",import.meta.url),"utf8");
const app=fs.readFileSync(new URL("../public/app.js",import.meta.url),"utf8");
const html=fs.readFileSync(new URL("../public/index.html",import.meta.url),"utf8");
test("all CharacterVerse personas are registered",()=>{for(const id of ["ate_rea","aite","ionos","shea","aleron","urlichta","kaelor","talaris","elya-var","ilyra","teren"]){assert.match(server,new RegExp('"'+id+'"'));}});
test("Jaufrey has a distinct masculine voice and portrait",()=>{assert.match(server,/voiceId:"echo"/);assert.match(app,/selectedAgentId==="jaufrey"/);assert.match(html,/jaufreyFace/);assert.ok(fs.existsSync(new URL("../public/jaufrey-face.svg",import.meta.url)));});
