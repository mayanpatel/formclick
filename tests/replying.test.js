const assert = require("node:assert/strict");
const { hear, choose } = require("../replying.js");
const soloing = require("../soloing.js");
const { offBeat } = require("../walking.js");

// The same one-bar rhythm three times, heard late, is found whatever the delay.
const bpm = 142;
const swing = offBeat(bpm, false);
const bar = [[0, "", "low"], [0, "&", "mid"], [1, "&", "mid"], [3, "", "low"]];
const hits = (late) => [0, 1, 2].flatMap((from) => bar.map(([beat, part, colour]) => ({ at: from * 4 + beat + (part ? swing : 0) + (late * bpm) / 60, level: 0.6, colour })));
for (const late of [0, 0.05, 0.1, 0.13]) {
  const heard = hear(hits(late), { bars: 4, bpm, late: 0.04 }); // the usual first guess
  assert.deepEqual(heard.idea.notes.map(({ beat, part }) => `${beat}${part}`), ["0", "0&", "1&", "3"], `heard ${late} late`);
  assert.equal(heard.idea.times, 3);
}
// Silence gets a solo of their own, and it doesn't break.
assert.equal(choose(hear([], { bars: 4, bpm })).kind, "own");

// Copying and answering open with that rhythm. Waiting starts them half a beat late. Notes stay in order for every player.
const heard = hear(hits(0.05), { bars: 4, bpm });
const chords = (bars) => Array.from({ length: bars * 4 + 1 }, (_, beat) => (beat % 4 ? "" : "Dm7"));
const at = (note) => note.beat + (note.at ?? soloing.place({ beat: 0, part: note.part }));
for (const style of soloing.styles) for (const bars of [2, 4, 8]) for (const want of ["copy", "answer", "contrast"]) for (const luck of [0.1, 0.9]) {
  const reply = choose(heard, { want, random: () => luck });
  const solo = soloing.buildSolo({ style: style.id, chords: chords(bars), bars, seed: 3, bpm, feel: reply.feel, reply });
  const name = `${style.id} ${bars} ${want}`;
  assert.ok(solo.length, name);
  if (reply.wait) assert.ok(solo.every((note) => at(note) > 0.4), `${name} waits`);
  if (style.instrument === "drums") continue;
  solo.slice(1).forEach((note, index) => assert.ok(at(note) - at(solo[index]) > 0.19, `${name} in order`));
  if (want !== "contrast" && !reply.wait) assert.deepEqual(solo.slice(0, 3).map(({ beat, part }) => `${beat}${part}`), ["0", "0&", "1&"], name);
}
