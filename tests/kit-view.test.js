const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const view = require("../kit-view.js");

const ids = Array.from(fs.readFileSync(path.join(__dirname, "../my-kit.js"), "utf8").matchAll(/\{ id: "(\w+)", name/g), (match) => match[1]);
// The sounds that light something up.
const places = (svg) => Array.from(svg.matchAll(/<(?!text)\w+ [^>]*data-sound="([^"]*)"(?: data-lit="([^"]*)")?/g)).flatMap((match) => (match[2] || match[1]).split(" "));

test("every sound the app can learn has a place to light up, in both views", () => {
  assert.ok(ids.length > 10);
  ["stool", "above"].forEach((name) => ids.forEach((id) => {
    assert.ok(places(view.layout(name, ids).svg).includes(id), `${id} in ${name}, full kit`);
    assert.ok(places(view.layout(name, [id]).svg).includes(id), `${id} in ${name}, on its own`);
  }));
});
test("drums you don't have aren't drawn", () => {
  assert.deepEqual(view.layout("stool", ["kick", "cross"]).pieces, ["kick", "snare"]);
  assert.ok(!view.layout("above", ["kick", "ride"]).svg.includes("Bell"));
});
