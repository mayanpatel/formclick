const assert = require("node:assert/strict");
const test = require("node:test");
globalThis.window = globalThis;
require("../library.js");
const walking = require("../walking.js");
const keys = require("../keys.js");
const songs = Object.entries(globalThis.FormClickLibrary.presets);

test("keys are read the ways people write them", () => {
  assert.equal(keys.readKey("G minor").name, "G minor");
  assert.equal(keys.readKey("bbm").name, "Bb minor");
  assert.equal(keys.readKey("E♭ maj").name, "Eb major");
  assert.equal(keys.readKey("G").name, "G");
  ["", "Custom", "Key not given", "H minor", undefined].forEach((text) => assert.equal(keys.readKey(text), null));
});

test("chords keep their place in the new key", () => {
  const move = (names, from, to) => names.map((name) => keys.moveChord(name, from, to));
  assert.deepEqual(move(["Cm7", "F7", "Bbmaj7", "D7b9", "Gm6", "", "Cm7/Bb"], "G", "Bb"), ["Ebm7", "Ab7", "Dbmaj7", "F7b9", "Bbm6", "", "Ebm7/Db"]);
  assert.deepEqual(move(["Cm7", "F7", "Bbmaj7"], "G", "C#"), ["F#m7", "B7", "Emaj7"]);
  assert.deepEqual(move(["Fmaj7", "B7b5"], "C", "Gb"), ["Bmaj7", "F7b5"]); // not Cb
});

test("every built-in song moves to all 12 keys and back", () => {
  songs.forEach(([name, song]) => {
    const choices = keys.choices(keys.readKey(song.key));
    assert.equal(new Set(choices.map(({ by }) => by)).size, 12);
    choices.forEach(({ by, key }) => {
      const moved = keys.moveSong(song, by);
      assert.equal(moved.key, by ? key.name : song.key);
      song.chords.flat().filter(Boolean).forEach((chord, index) => {
        const was = walking.parseChord(chord);
        const now = walking.parseChord(moved.chords.flat().filter(Boolean)[index]);
        assert.deepEqual([(now.root - was.root + 12) % 12, (now.bass - was.bass + 12) % 12], [by, by], `${name} ${chord} up ${by}`);
      });
      moved.roots.forEach((bar, index) => assert.ok(!bar || bar.every((root, slot) => (root ? /^(C|Db|D|Eb|E|F|Gb|G|Ab|A|Bb|B)1$/.test(root) : root === song.roots[index][slot]))));
    });
    assert.equal(keys.moveSong(song, 0), song);
  });
});

test("unsaved chord changes move too", () => {
  const was = { key: "C major", roots: [["C1"], ["F1"]], chords: [["C6"], ["F7"]] };
  const now = keys.moveSong(was, 2);
  assert.deepEqual(keys.moveBars({ 0: ["C1"], 1: ["A1"], "chords:1": ["Am7"] }, was, now), { 0: ["D1"], 1: ["B1"], "chords:1": ["Bm7"] });
});
