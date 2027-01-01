// The Learn my instrument test page: hearing chords and singing, and what a setup changes.
const assert = require("node:assert/strict");
const test = require("node:test");
["note-model/vendor/tensors", "note-model/vendor/model", "note-model/notes", "listening", "experiments/learn-my-instrument/instrument"].forEach((file) => require(`../${file}.js`));
const { FormClickNotes: Notes, FormClickInstrument: I } = globalThis;

const rate = 22050, model = Notes.loadModel(I.WINDOW);
// notes: [start, length, midi, loudness], each with a few overtones. wobble adds vibrato.
function play(notes, seconds, wobble = 0) {
  let seed = 1;
  const sound = new Float32Array(seconds * rate).map(() => { seed = (seed * 16807) % 2147483647; return ((seed / 2147483647) * 2 - 1) * 0.0004; });
  notes.forEach(([start, length, midi, loudness = 0.05]) => {
    let turn = 0;
    for (let i = 0; i < length * rate; i += 1) {
      const at = i / rate;
      turn += (2 * Math.PI * 440 * 2 ** ((midi + wobble * Math.sin(2 * Math.PI * 5.5 * at) - 69) / 12)) / rate;
      const shape = loudness * Math.min(1, at / 0.01, (length - at) / 0.04) * (wobble ? 1 : Math.exp(-2 * at));
      for (let part = 1; part < 7; part += 1) sound[Math.floor(start * rate) + i] += (shape * Math.sin(part * turn)) / part ** (wobble ? 1 : 1.7);
    }
  });
  return sound;
}
const chord = (start, notes, loudness) => notes.map((midi) => [start, 1, midi, loudness]);
const read = async (sound) => I.readFrames(await model, sound, rate);
const pitches = (notes) => notes.map(({ midi }) => midi);

test("every note of a chord is heard, where the app today hears one at a time", async () => {
  const sound = play([...chord(0.5, [48, 52, 55]), ...chord(2, [53, 57, 60])], 3.5), frames = await read(sound);
  assert.deepEqual(pitches(I.hear("piano", frames)).sort(), [48, 52, 53, 55, 57, 60]);
  assert.ok(I.today("piano", frames, sound, rate).length <= 2);
});

test("a sung line with vibrato and a repeated note comes out as one note for each", async () => {
  const tune = [57, 59, 61, 61, 57];
  const frames = await read(play(tune.map((midi, at) => [0.5 + at * 0.6, 0.52, midi]), 4, 0.3));
  assert.deepEqual(pitches(I.hear("voice", frames)), tune);
});

test("a setup keeps the player's notes and drops a bass below them", async () => {
  const takes = [];
  for (const notes of [[60], [72], [64, 67]]) takes.push({ item: notes.length === 1 ? { learns: "low" } : {}, want: notes.length === 1 ? null : notes, frames: await read(play(chord(0.5, notes), 2)) });
  const setup = I.learn("piano", takes);
  assert.equal(setup.low, 57);
  assert.equal(setup.high, 75);
  const both = await read(play([...chord(0.5, [60, 64, 67]), ...chord(0.9, [41])], 2.5));
  assert.ok(pitches(I.hear("piano", both)).includes(41));
  assert.deepEqual(pitches(I.hear("piano", both, setup)).sort(), [60, 64, 67]);
});

test("scores count missed and extra notes, and let a singer change octave", () => {
  const notes = (...list) => list.map((midi) => ({ midi }));
  assert.deepEqual(I.score({}, [60, 64, 67], notes(67, 60, 72)), { right: 2, extra: 1 });
  assert.deepEqual(I.score({ line: true }, [60, 62, 64], notes(62, 60, 64)), { right: 2, extra: 1 });
  assert.deepEqual(I.score({ tune: [0, 2] }, [60, 62], notes(48, 50)), { right: 2, extra: 0 });
});

test("silence gives no notes and doesn't upset a setup", async () => {
  const frames = await read(new Float32Array(rate));
  assert.deepEqual([I.hear("voice", frames), I.hear("guitar", frames)], [[], []]);
  assert.equal(I.steadyNote("voice", frames), null);
  assert.deepEqual(I.learn("voice", [{ item: { learns: "low" }, want: null, frames }]), { low: 33, high: 88, quiet: 0 });
});
