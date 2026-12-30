const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const core = require("../core.js");
const soloing = require("../soloing.js");

globalThis.window = globalThis;
new Function(fs.readFileSync(path.join(__dirname, "..", "library.js"), "utf8"))();
const autumn = "Cm7|F7|Bbmaj7|Ebmaj7|Am7b5|D7b9|Gm6|Gm6";
const charts = [autumn, "Bb7|Eb7|Bb7|Bb7|Eb7|E07|Bb7|Bb7|F7|F7|Bb7|Bb7 F7", "Db6 Gb7|Dmaj7 Em7|C7sus|B7alt|E7b9|Am7 - D7 -|Gmaj7|G7#11", "C6|C6|D7b5|D7b5|Dm7|G7|C6|C6"].map((text) => text.split("|"));
const turnChords = (bars, start, length) => {
  const list = [];
  for (let bar = 0; bar <= length; bar += 1) {
    const names = bars[(start + bar) % bars.length].split(" ");
    const beats = names.length === 1 ? [names[0], "", "", ""] : names.length === 2 ? [names[0], "", names[1], ""] : names.map((name) => (name === "-" ? "" : name));
    list.push(...(bar < length ? beats : [beats[0]]));
  }
  return list;
};

// Every style, length and tempo, in 4/4 and 3/4.
const swingAt = (list, bpm) => list.map((note) => note.beat + soloing.noteOffset(note, bpm, false));
const inThree = (chords) => chords.filter((_, beat) => beat % 4 !== 3);
let solos = 0;
soloing.styles.forEach(({ id, instrument }) => [4, 3].forEach((beatsPerBar) => charts.forEach((bars) => [1, 2, 3, 4, 7, 8, 12, 32].forEach((length) => (length > 8 ? [140] : [70, 200, 280]).forEach((bpm) => {
  if (length > 8 && bars !== charts[0]) return; // long turns are slow to make, so one song is enough
  for (let turn = 0; turn < (length > 8 ? 1 : 3); turn += 1) {
    const all = turnChords(bars, turn * 2 * length, length);
    const chords = beatsPerBar === 3 ? inThree(all) : all;
    const options = { style: id, chords, bars: length, beatsPerBar, turn, seed: turn + bpm, bpm };
    const notes = soloing.buildSolo(options);
    const where = `${id} ${bars[0]} ${length} bars of ${beatsPerBar} at ${bpm}, turn ${turn}`;
    const total = length * beatsPerBar;
    solos += 1;
    assert.ok(notes?.length >= 2, `${where}: no solo`);
    assert.deepEqual(soloing.buildSolo(options), notes, `${where}: the same turn should come out the same`);
    const times = swingAt(notes, bpm);
    times.forEach((time, index) => {
      assert.ok(Number.isFinite(time) && time >= 0, `${where}: bad time`);
      if (index) assert.ok(time - times[index - 1] > (instrument === "drums" ? -0.1 : 0.1), `${where}: notes out of order at ${notes[index].beat}`);
      assert.ok(notes[index].velocity > 0 && notes[index].velocity <= 1, `${where}: velocity`);
    });
    const last = notes.at(-1);
    assert.ok(last.beat <= total, `${where}: runs into the player's turn`);
    if (last.beat === total) assert.equal(last.part, "", `${where}: lands after beat 1`);
    assert.ok(last.beat >= total - beatsPerBar * 2, `${where}: stops too early`);
    if (instrument === "drums") {
      notes.forEach((note) => assert.ok(["snare", "cross", "htom", "ltom", "kick", "crash", "ride", "pedal", "buzz"].includes(note.drum), where));
      continue;
    }
    notes.forEach((note, index) => {
      note.notes.forEach((pitch) => assert.ok(instrument === "bass" ? pitch >= 28 && pitch <= 62 : pitch >= 50 && pitch <= 81, `${where}: out of range ${pitch}`));
      if (index) assert.ok(notes[index - 1].beat + soloing.place({ beat: 0, part: notes[index - 1].part }) + notes[index - 1].length <= note.beat + soloing.place({ beat: 0, part: note.part }) + 0.01, `${where}: overlaps`);
    });
    if (length > 2) assert.ok(notes.reduce((sum, note) => sum + note.length, 0) < total, `${where}: too busy`);
  }
})))));
assert.ok(solos > 4000);

// Longer turns get a plan: an idea, the idea again, something bigger, then an ending.
const roles = (blocks) => soloing.planTurn(blocks).map(({ role }) => role).join(" ");
assert.equal(roles(1), "whole");
assert.equal(roles(2), "state end");
assert.equal(roles(4), "state repeat lift end");
for (let blocks = 1; blocks <= 40; blocks += 1) assert.equal(soloing.planTurn(blocks).length, blocks);

// In an 8-bar turn, bars 3 and 4 bring back the start of bars 1 and 2. Bill Evans moves it to other beats.
const chordsFor8 = turnChords(charts[0], 0, 8);
["kelly", "chambers", "haden", "philly", "roach"].forEach((style) => [1, 2, 3, 4, 5].forEach((seed) => {
  const notes = soloing.buildSolo({ style, chords: chordsFor8, bars: 8, seed });
  const starts = (from) => new Set(notes.filter(({ beat }) => beat >= from && beat < from + 4).map(({ beat, part }) => beat - from + part));
  const first = [...starts(0)];
  const again = starts(8);
  assert.ok(first.filter((at) => again.has(at)).length >= first.length * 0.5, `${style} ${seed}: the idea doesn't come back`);
}));

assert.equal(soloing.buildSolo({ style: "kelly", chords: ["C?", "", "", "", "C?"], bars: 1 }), null, "No solo without full chords");
assert.equal(soloing.buildSolo({ style: "kelly", chords: turnChords(charts[0], 0, 4), bars: 4, beatsPerBar: 5 }), null, "Only 3/4 and 4/4 for now");

// Turns are counted across choruses: 8s on a 12-bar blues start in bar 1, then bar 5 of the second chorus.
const blues = { sections: [{ bars: 4 }, { bars: 4 }, { bars: 4 }] };
const loop = core.getLoopRange(blues, "off");
const turnAt = (bar, mode) => core.getBandTurn(core.getPositionFromBeat({ beatIndex: bar * 4, form: blues, beatsPerBar: 4 }), mode, loop);
assert.deepEqual(turnAt(3, "trade8"), { startBar: 0, bars: 8, index: 0 });
assert.equal(turnAt(12, "trade8"), null);
assert.deepEqual(turnAt(17, "trade8"), { startBar: 16, bars: 8, index: 1 });
assert.deepEqual(turnAt(25, "tradeChoruses"), { startBar: 24, bars: 12, index: 1 });
assert.deepEqual(turnAt(9, "tradeSections"), { startBar: 8, bars: 4, index: 1 });
assert.equal(turnAt(1, "normal"), null);

// The feel settings do what they say.
{
  const chords8 = turnChords(charts[0], 0, 8);
  const seeds = Array.from({ length: 20 }, (_, index) => index + 1);
  const count = (style, feel, of) => seeds.reduce((sum, seed) => sum + of(soloing.buildSolo({ style, chords: chords8, bars: 8, seed, feel })), 0);
  const hits = (name) => (solo) => solo.filter((note) => note.drum === name).length;
  soloing.styles.forEach(({ id }) => assert.ok(count(id, { busy: 0 }, (solo) => solo.length) < count(id, { busy: 1 }, (solo) => solo.length), `${id}: busy`));
  ["philly", "roach"].forEach((id) => {
    assert.equal(count(id, { rolls: 0 }, hits("buzz")), 0);
    assert.ok(count(id, { rolls: 1 }, hits("buzz")) > count(id, { rolls: 0.3 }, hits("buzz")));
    assert.ok(count(id, { cymbals: 1 }, hits("ride")) > count(id, { cymbals: 0 }, hits("ride")));
  });
  // Connected solos have something sounding across more of the joins between phrases.
  const crossed = (solo) => [8, 16, 24].filter((join) => solo.some((note) => Math.abs(note.beat + soloing.place({ beat: 0, part: note.part }) - join) < 1.01 && note.beat < join)).length;
  ["kelly", "cannonball", "desmond", "chambers"].forEach((id) => assert.ok(count(id, { across: 1 }, crossed) > count(id, { across: 0 }, crossed), `${id}: over the bar line`));
}

// Every setting stays playable at every step, with and without the shape of a melody.
{
  const phrases = [{ start: -3, length: 7 }, { start: 5, length: 7 }, { start: 13, length: 7 }, { start: 21, length: 7 }, { start: 29, length: 7 }];
  soloing.styles.forEach(({ id, instrument }) => Object.keys(soloing.defaultFeel).forEach((rule) => [0, 0.25, 0.75, 1].forEach((value) => [2, 4, 8].forEach((bars) => [null, phrases].forEach((shape) => {
    const solo = soloing.buildSolo({ style: id, chords: turnChords(charts[0], 0, bars), bars, seed: 3, feel: { [rule]: value }, shape });
    const where = `${id} ${rule} ${value} ${bars} bars${shape ? " shaped" : ""}`;
    assert.ok(solo?.length, where);
    solo.forEach((note) => assert.ok(note.beat >= 0 && note.beat <= bars * 4 && note.velocity > 0 && note.velocity <= 1, where));
    if (instrument !== "drums") solo.slice(1).forEach((note, index) => assert.ok(note.beat + soloing.place({ beat: 0, part: note.part }) - solo[index].beat - soloing.place({ beat: 0, part: solo[index].part }) > 0.2, `${where}: order`));
  })))));
  // With flow off, the solo breathes at every phrase of the tune, and comes back in with it.
  ["kelly", "cannonball", "desmond", "chambers", "roach"].forEach((id) => [1, 2, 3, 4].forEach((seed) => {
    const solo = soloing.buildSolo({ style: id, chords: turnChords(charts[0], 0, 8), bars: 8, seed, shape: phrases, feel: { flow: 0 } }).filter((note) => note.drum !== "pedal");
    [5, 13, 21].forEach((start) => {
      assert.ok(solo.some((note) => note.beat === start && !note.part), `${id} ${seed}: doesn't come in on beat ${start}`);
      assert.ok(!solo.some((note) => note.beat === start - 1), `${id} ${seed}: plays through the breath before beat ${start}`);
    });
  }));
}

// Every player is the best fit for at least one kind of song.
["piano", "sax", "bass", "drums"].forEach((instrument) => {
  const best = (song) => soloing.rankStyles(instrument, song)[0].id;
  const picks = [{ bpm: 60 }, { bpm: 140 }, { bpm: 220 }, { bpm: 120, blues: true }, { bpm: 150, beatsPerBar: 3 }, { bpm: 140, straight: true, minor: true }, { bpm: 140, minor: true }, { bpm: 200, blues: true }].map(best);
  assert.equal(new Set(picks).size, 4, `${instrument}: ${picks}`);
});

// Lines flow the way recorded ones do: longer phrases than before, and still some breaths.
{
  const sax = (feel, extra = {}) => Array.from({ length: 12 }, (_, seed) => soloing.buildSolo({ style: "cannonball", chords: turnChords(charts[0], 0, 8), bars: 8, seed: seed + 1, bpm: 142, feel, ...extra }));
  const at = (note) => note.beat + soloing.place({ beat: 0, part: note.part });
  const phrases = (solos) => solos.reduce((sum, solo) => sum + 1 + solo.filter((note, index) => index && at(note) - at(solo[index - 1]) > 1.6).length, 0);
  const notes = (solos) => solos.reduce((sum, solo) => sum + solo.length, 0);
  const [before, now] = [sax({ flow: 0 }), sax({})];
  assert.ok(notes(now) / phrases(now) > 1.3 * (notes(before) / phrases(before)), "phrases run longer");
  assert.ok(phrases(now) > now.length * 1.5, "and still breathe");
}

// A solo modelled on a real one follows how that one builds. The model is measurements only.
{
  const model = soloing.models.soWhat;
  const allowed = ["density", "height", "across"];
  model.sections.forEach((section) => assert.deepEqual(Object.keys(section), allowed));
  const chords = Array.from({ length: 129 }, (_, beat) => (beat % 4 ? "" : (beat >> 2) % 32 >= 16 && (beat >> 2) % 32 < 24 ? "Ebm7" : "Dm7"));
  const miss = (likeness) => [1, 2, 3, 4, 5, 6].reduce((sum, seed) => {
    const solo = soloing.buildSolo({ style: "cannonball", chords, bars: 32, seed, bpm: 142, model, likeness });
    solo.slice(1).forEach((note, index) => assert.ok(note.beat + soloing.place({ beat: 0, part: note.part }) - solo[index].beat - soloing.place({ beat: 0, part: solo[index].part }) > 0.2, "in order"));
    solo.forEach((note) => assert.ok(note.length > 0 && note.notes[0] >= model.low && note.notes[0] <= model.high));
    return sum + [0, 1, 2, 3].reduce((off, part) => off + Math.abs(solo.filter((note) => note.beat >= part * 32 && note.beat < part * 32 + 32).length / 8 - model.sections[part].density), 0);
  }, 0);
  assert.ok(miss(1) < miss(0.5) && miss(0.5) < miss(0), "closer as the slider goes up");
}
