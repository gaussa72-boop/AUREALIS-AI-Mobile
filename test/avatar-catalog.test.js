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
