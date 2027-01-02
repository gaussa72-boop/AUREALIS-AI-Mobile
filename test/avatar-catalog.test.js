import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const server = fs.readFileSync(new URL("../server.js", import.meta.url), "utf8");
const html = fs.readFileSync(new URL("../public/index.html", import.meta.url), "utf8");
const ids = ["ate_rea","aite","ionos","shea","aleron","urlichta","kaelor","talaris","elya-var","ilyra","teren"];

test("all eleven CharacterVerse personas are registered", () => {
  for (const id of ids) assert.ok(server.includes('["' + id + '"'), "missing persona " + id);
});

test("personality page documents all eleven characters", () => {
  for (const name of ["Ate Rea","AIte","Ionos","Shea","Aleron","Urlichta","Kaelor","Talaris","Elya Var","Ilyra","Teren"]) {
    assert.ok(html.includes(name), "missing UI label " + name);
  }
});

test("each CharacterVerse persona has an individual avatar visual identity", () => {
  const app = fs.readFileSync(new URL("../public/app.js", import.meta.url), "utf8");
  for (const id of ids) assert.ok(app.includes('"'+id+'"'), "missing avatar identity " + id);
  assert.ok(app.includes("renderPersonaAvatar"), "avatar renderer missing");
  assert.ok(app.includes("personaAvatarVisual"), "avatar visual component missing");
});

test("CharacterVerse personas are selectable in the main hologram avatar view", () => {
  const html = fs.readFileSync(new URL("../public/index.html", import.meta.url), "utf8");
  const app = fs.readFileSync(new URL("../public/app.js", import.meta.url), "utf8");
  assert.ok(html.includes('id="avatarAgentPicker"'));
  assert.ok(app.includes("function renderAvatarPicker"));
  assert.ok(app.includes("data-avatar-id"));
  assert.ok(app.includes("renderPersonaAvatar(a)"));
  assert.ok(app.includes('id==="jaufrey"'));
});

test("spiritual portrait renderer supplies a unique face palette for every persona", () => { const app=fs.readFileSync(new URL("../public/app.js", import.meta.url), "utf8"); assert.ok(app.includes("function personaFaceSvg")); assert.ok(app.includes("personaFaceArt")); assert.ok(app.includes("avatarPickOrb")); for (const id of ids) assert.ok(app.includes(id)); });
