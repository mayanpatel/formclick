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

// When their drums are known, the drummer plays the same ones back, and the hi-hat foot isn't taken for part of the idea.
{
  const fall = ["htom", "snare", "ltom", "kick"];
  const colour = { htom: "mid", snare: "mid", ltom: "mid", kick: "low", pedal: "high" };
  const played = [0, 1].flatMap((bar) => [...fall.map((drum, beat) => ({ at: bar * 4 + beat, drum })), ...[1.5, 3.5].map((beat) => ({ at: bar * 4 + beat, drum: "pedal" }))])
    .map((hit) => ({ ...hit, level: 0.6, colour: colour[hit.drum], also: hit.drum === "kick" ? "crash" : undefined }));
  const heard = hear(played, { bars: 2, bpm: 120 });
  const reply = choose(heard, { want: "copy", random: () => 0.9 });
  assert.deepEqual(reply.hits.map(({ drum }) => drum), fall);
  assert.deepEqual(reply.bar.map(({ move }) => move), ["*", "-", "-", "-"], "a line for the others comes down the kit too");
  const style = soloing.styles.find(({ instrument }) => instrument === "drums").id;
  const solo = soloing.buildSolo({ style, bars: 4, bpm: 120, seed: 2, reply });
  fall.forEach((drum, beat) => assert.ok(solo.some((note) => note.beat === beat && note.drum === drum), `${drum} on ${beat}`));
  assert.ok(solo.some((note) => note.beat === 3 && note.drum === "crash"));
}

// Sung notes are followed: the reply's line goes up and down roughly as theirs did.
{
  const tune = [50, 52, 55, 57];
  const sung = [0, 1].flatMap((bar) => tune.map((midi, beat) => ({ at: bar * 4 + beat, level: 0.6, midi: midi + bar * 2 })));
  const heard = hear(sung, { bars: 2, bpm: 120 });
  const solo = soloing.buildSolo({ style: "cannonball", chords: chords(2), bars: 2, seed: 2, bpm: 120, reply: choose(heard, { want: "copy", random: () => 0.9 }) });
  const first = solo.filter(({ beat }) => beat < 4).map(({ notes }) => notes[0]);
  assert.ok(first[3] - first[0] >= 4, `rises with the singer: ${first}`);
}

// The overall shape: a build is heard as one and the reply carries it on, in every player and length.
{
  const make = (counts) => counts.flatMap((count, bar) => Array.from({ length: count }, (_, i) => ({ at: bar * 4 + i * 0.5, level: 0.3 + 0.5 * (count / Math.max(...counts)), colour: "mid" })));
  const shapes = { building: [2, 3, 5, 7], settling: [7, 5, 3, 2], arch: [2, 7, 6, 2], steady: [4, 4, 4, 4] };
  for (const [name, counts] of Object.entries(shapes)) {
    const heard = hear(make(counts), { bars: 4, bpm: 120 });
    const reply = choose(heard, { follow: "shape", random: () => 0.9, bpm: 120 });
    assert.equal(reply.shape, name);
    const lengths = reply.bars.map((bar) => bar.length);
    if (name === "building") assert.ok(lengths[3] > 5 && lengths[3] >= lengths[0], `${name} ${lengths}`);
    if (name === "settling" || name === "arch") assert.ok(lengths[3] < lengths[0], `${name} ${lengths}`);
    for (const style of soloing.styles) for (const bars of [2, 4, 8]) {
      const long = hear(make(Array.from({ length: bars }, (_, i) => counts[i % 4])), { bars, bpm: 140 });
      const solo = soloing.buildSolo({ style: style.id, chords: chords(bars), bars, seed: 5, bpm: 140, reply: choose(long, { follow: "shape", bpm: 140 }) });
      assert.ok(solo.length, `${style.id} ${name} ${bars}`);
      // Every bar is answered where it falls: none is left empty and nothing piles up past the end.
      const filled = new Set(solo.filter(({ drum }) => drum !== "pedal").map(({ beat }) => Math.floor(beat / 4)));
      for (let bar = 0; bar < bars; bar += 1) assert.ok(filled.has(bar), `${style.id} ${name} ${bars}: bar ${bar + 1} is empty`);
      assert.ok(solo.every(({ beat }) => beat <= bars * 4), `${style.id} ${name} ${bars} runs past the end`);
      if (style.instrument !== "drums") solo.slice(1).forEach((note, index) => assert.ok(at(note) - at(solo[index]) > 0.19, `${style.id} ${name} ${bars} in order`));
    }
  }
}
