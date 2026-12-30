const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const core = require("../core.js");
const { parseChord } = require("../walking.js");
const soloing = require("../soloing.js");

const mod = (value) => ((value % 12) + 12) % 12;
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

let solos = 0;
charts.forEach((bars) => [1, 2, 4, 6, 7, 8, 12, 32].forEach((length) => [70, 140, 200, 280].forEach((bpm) => {
  for (let turn = 0; turn < (length > 8 ? 2 : 8); turn += 1) {
    const chords = turnChords(bars, turn * 2 * length, length);
    const notes = soloing.buildSolo(chords, { turn, seed: turn + bpm, bpm });
    const where = `${bars[0]} ${length} bars at ${bpm}, turn ${turn}`;
    solos += 1;
    assert.ok(notes.length >= 2, `${where}: no solo`);
    const times = notes.map((note) => note.beat + soloing.noteOffset(note, bpm, false));
    times.forEach((time, index) => {
      if (index) assert.ok(time - times[index - 1] > 0.1, `${where}: notes out of order`);
      assert.ok(notes[index].note >= soloing.LOW && notes[index].note <= soloing.HIGH, `${where}: out of range`);
      assert.ok(notes[index].velocity > 0 && notes[index].velocity <= 1);
    });
    const last = notes.at(-1);
    assert.ok(last.beat <= length * 4, `${where}: runs into the player's turn`);
    if (last.beat === length * 4) assert.equal(last.part, "", `${where}: lands after beat 1`);
    // Notes outside the chord's scale always step by a semitone to the next note.
    const names = [];
    chords.forEach((name) => names.push(name || names.at(-1)));
    notes.slice(0, -1).forEach((note, index) => {
      const near = [names[note.beat], names[Math.min(names.length - 1, note.beat + 1)]].map(parseChord);
      if (near.every((chord) => !chord.scale.has(mod(note.note)) && !chord.tones.has(mod(note.note))) && !names[note.beat].includes("7")) {
        assert.equal(Math.abs(notes[index + 1].note - note.note), 1, `${where}: an outside note is left hanging`);
      }
    });
    // Room to breathe: the piano isn't playing for a good part of a longer turn.
    assert.ok(notes.reduce((sum, note) => sum + note.length, 0) < length * 4 * (length > 2 ? 0.8 : 0.95), `${where}: too busy`);
  }
})));
assert.ok(solos > 500);

// An answering turn keeps the idea's rhythm and ends its own way.
const shape = (turn) => soloing.buildSolo(turnChords(charts[0], 0, 4), { turn, seed: 9 }).map((note) => note.beat + note.part);
const opening = (turn) => shape(turn).filter((at) => parseInt(at, 10) < 4).join();
assert.equal(opening(0), opening(1));
assert.notEqual(shape(0).join(), shape(1).join());
assert.notEqual(opening(0), opening(2));
assert.equal(soloing.buildSolo(["C?", "", "", "", "C?"]), null, "No solo without full chords");

// Turns are counted across choruses: 8s on a 12-bar blues start in bar 1, then bar 5 of the second chorus.
const blues = { sections: [{ bars: 4 }, { bars: 4 }, { bars: 4 }] };
const loop = core.getLoopRange(blues, "off");
const turnAt = (bar, mode) => core.getBandTurn(core.getPositionFromBeat({ beatIndex: bar * 4, form: blues, beatsPerBar: 4 }), mode, loop);
assert.deepEqual(turnAt(3, "trade8"), { startBar: 0, bars: 8, index: 0 });
assert.equal(turnAt(12, "trade8"), null);
assert.deepEqual(turnAt(17, "trade8"), { startBar: 16, bars: 8, index: 1 });
assert.deepEqual(turnAt(25, "tradeChoruses"), { startBar: 24, bars: 12, index: 1 });
assert.deepEqual(turnAt(9, "tradeSections"), { startBar: 8, bars: 4, index: 2 });
assert.equal(turnAt(1, "normal"), null);
