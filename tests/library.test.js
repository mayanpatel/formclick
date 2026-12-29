const assert = require("node:assert/strict");
const test = require("node:test");
globalThis.window = globalThis;
require("../library.js");
const walking = require("../walking.js");
const comping = require("../comping.js");
const library = globalThis.FormClickLibrary;

const charts = [
  ...Object.entries(library.presets).map(([key, song]) => [key, song.chords, Number(song.timeSignature)]),
  ...Object.entries(library.existingChords).map(([key, song]) => [key, song.chords, 4])
];

test("there are 50 built-in songs and every bar has a chord the players understand", () => {
  assert.equal(charts.length, 50);
  charts.forEach(([key, chords]) => {
    assert.ok(chords[0], `${key} has no chords`);
    chords.flat().filter(Boolean).forEach((name) => {
      assert.match(name, /^[A-G][b#]?(maj7|m7b5|m7|m6|m|07|6|7(b9|#9|#11|b13|#5|b5|alt)?)(\/[A-G][b#]?)?$/, `${key}: ${name}`);
      assert.ok(walking.parseChord(name), `${key}: ${name}`);
    });
  });
});

test("bass and piano can play every built-in song", () => {
  charts.forEach(([key, chords, beats]) => {
    const line = walking.buildLine(chords, beats, 1);
    assert.equal(line.length, chords.length * beats, key);
    [false, true].forEach((held) => {
      const hits = comping.buildComping(chords, beats, 1, { held });
      assert.ok(hits.length > 0, key);
      hits.forEach((hit) => assert.ok(hit.notes.length > 0 && hit.notes.every(Number.isFinite), key));
    });
  });
});

test("the example under File format imports, and survives being stored", () => {
  const { songs, skipped } = library.convertFile(JSON.parse(library.example));
  assert.deepEqual(skipped, []);
  const [song] = Object.values(songs);
  assert.deepEqual(song.sections, [{ label: "A", bars: 8 }, { label: "A", bars: 8 }, { label: "B", bars: 4 }, { label: "B", bars: 4 }]);
  assert.deepEqual(song.chords[17], ["Bbm7", "", "", "Eb7"]);
  assert.notDeepEqual(song.chords[6], song.chords[14], "each ending is its own");
  const stored = library.unpack(JSON.parse(JSON.stringify(library.pack({ fileName: "x", songs, skipped }))));
  assert.deepEqual(Object.values(stored.songs)[0].chords, song.chords);
  assert.deepEqual(Object.values(stored.songs)[0].roots, song.roots);
});
