// The listening test page in experiments/note-model. The model itself is run, so this also checks it's packed properly.
const assert = require("node:assert/strict");
const test = require("node:test");
const folder = "../experiments/note-model/";
["vendor/tensors", "vendor/model", "notes", "quick-listening", "hearing"].forEach((file) => require(`${folder}${file}.js`));
const { FormClickNotes: Notes, FormClickHearing: Hearing } = globalThis;

const rate = 48000;
function pluck(notes, seconds) {
  let seed = 1;
  const sound = new Float32Array(seconds * rate).map(() => { seed = (seed * 16807) % 2147483647; return ((seed / 2147483647) * 2 - 1) * 0.0004; });
  notes.forEach(([start, midi]) => {
    for (let i = 0; i < rate * 0.35; i += 1) {
      const at = i / rate;
      for (let part = 1; part < 7; part += 1) sound[Math.floor(start * rate) + i] += (0.05 * Math.min(1, at / 0.002, (0.35 - at) / 0.03) * Math.exp(-4 * at) * Math.sin(2 * Math.PI * 440 * 2 ** ((midi - 69) / 12) * part * at)) / part;
    }
  });
  return sound;
}
async function hear(sound) {
  const reader = Notes.createReader({ model: await Notes.loadModel(130), rate });
  const hearing = Hearing.createHearing({ rate });
  let soonest = null;
  for (let i = 0; i + 1024 <= sound.length; i += 1024) {
    const block = sound.subarray(i, i + 1024);
    reader.push(block, i / rate);
    hearing.push(block, i / rate);
    if (soonest === null && hearing.list().length) soonest = (i + 1024) / rate;
    if (i % (1024 * 16) === 0) { const { notes, horizon } = await reader.read(); hearing.correct(notes, horizon); }
  }
  return { notes: hearing.list(), soonest };
}

test("a line of plucked notes, with one repeated, is marked at once and checked by the model", async () => {
  const notes = [[1, 57], [1.4, 60], [1.8, 60], [2.2, 64], [2.6, 62]];
  const heard = await hear(pluck(notes, 4));
  assert.ok(heard.soonest - 1 < 0.08, `first mark after ${heard.soonest - 1} seconds`);
  assert.deepEqual(heard.notes.map(({ midi }) => midi), notes.map(([, midi]) => midi));
  assert.ok(heard.notes.every(({ checked }) => checked));
  heard.notes.forEach(({ time }, at) => assert.ok(Math.abs(time - notes[at][0]) < 0.05));
});

test("a quiet room gives no notes", async () => {
  assert.deepEqual((await hear(pluck([], 3))).notes, []);
});
