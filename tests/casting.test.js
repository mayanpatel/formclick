const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const soloing = require("../soloing.js");

const songs = [{ bpm: 60 }, { bpm: 140 }, { bpm: 240 }, { bpm: 110, blues: true }, { bpm: 150, beatsPerBar: 3 }, { bpm: 140, straight: true }, { bpm: 140, minor: true, known: ["evans", "lafaro", "cannonball"] }];
["piano", "sax", "bass", "drums"].forEach((instrument) => songs.forEach((song) => {
  const cast = soloing.castFor(instrument, song).map(({ id }) => id);
  assert.ok(cast.length >= 2, "every song has more than one candidate");
  const openers = new Set();
  const counts = {};
  for (let seed = 1; seed <= 200; seed += 1) {
    const picks = [0, 1, 2, 3, 4].map((stretch) => soloing.pickStyle(instrument, song, seed, stretch));
    openers.add(picks[0]);
    counts[picks[0]] = (counts[picks[0]] || 0) + 1;
    picks.forEach((id, index) => { assert.ok(cast.includes(id)); assert.notEqual(id, picks[index - 1]); });
  }
  assert.equal(openers.size, cast.length, `${instrument}: any candidate can start`);
  assert.ok(counts[cast[0]] >= counts[cast.at(-1)], `${instrument}: the best fit starts most often`);
}));
assert.equal(soloing.castFor("sax", { bpm: 140, minor: true, known: ["cannonball"] })[0].id, "cannonball");

// Phrases land in the right place in a turn, a later chorus and a looped section.
const shape = [[-3, 7], [5, 7], [13, 7], [21, 7]];
const phrases = (options) => soloing.phrasesIn(shape, { form: 32, ...options }).map(({ start, length }) => [start, length]);
assert.deepEqual(phrases({ from: 16, beats: 16 }), [[-3, 7], [5, 7], [13, 7]]); // the last one leads into the next chorus
assert.deepEqual(phrases({ from: 64 + 16, beats: 16 }), phrases({ from: 16, beats: 16 }));
assert.deepEqual(phrases({ loopStart: 16, loopLength: 16, from: 32, beats: 16 }), [[0, 4], [5, 7]]);

// Every musician and song named in the app exists.
const app = fs.readFileSync(path.join(__dirname, "../app.js"), "utf8");
globalThis.window ||= globalThis;
require("../library.js");
const famous = new Function(`${/const famousPlayers = \{[\s\S]*?\n\};/.exec(app)[0]} return famousPlayers;`)();
const presets = JSON.stringify(Object.keys(window.FormClickLibrary.presets || window.FormClickLibrary));
Object.entries(famous).forEach(([song, players]) => {
  if (song.startsWith("std-")) assert.ok(presets.includes(`"${song}"`), song);
  players.forEach((id) => assert.ok(soloing.styles.some((style) => style.id === id), id));
});
