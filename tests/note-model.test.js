// Improved note recognition. The model itself is run, so this also checks it's packed properly.
const assert = require("node:assert/strict");
const test = require("node:test");
["note-model/vendor/tensors", "note-model/vendor/model", "note-model/notes", "listening", "hearing", "note-check"].forEach((file) => require(`../${file}.js`));
const { FormClickNotes: Notes, FormClickHearing: Hearing, FormClickNoteCheck: NoteCheck } = globalThis;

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

function fakeCheck() {
  const sent = [], given = [];
  const worker = { postMessage: (message) => sent.push(message.type), terminate: () => sent.push("terminate") };
  const check = NoteCheck.createNoteCheck({ makeWorker: () => worker, onNotes: (notes) => given.push(notes) });
  return { check, worker, sent, given, say: (data) => worker.onmessage({ data }) };
}
const reading = (took) => ({ type: "notes", notes: [], horizon: 9, took });

test("nothing is loaded until it's switched on, and a turn that began while loading is still checked", () => {
  const { check, sent, given, say } = fakeCheck();
  assert.equal(check.state(), "off");
  check.sound(new Float32Array(4), 0);
  assert.deepEqual(sent, []);
  check.begin(rate);
  check.turn(1);
  assert.equal(check.state(), "loading");
  say({ type: "ready", took: 100 });
  assert.deepEqual(sent, ["start", "turn"]);
  say(reading(100));
  assert.equal(given.length, 1);
  check.off();
  assert.equal(check.state(), "off");
  assert.equal(sent.at(-1), "terminate");
});

test("a device that can't keep up stops checking, and gets another go the next time", () => {
  const { check, sent, given, say } = fakeCheck();
  check.begin(rate);
  say({ type: "ready", took: 100 });
  check.turn(1);
  say(reading(3000)); // one slow check is only a hiccup
  [100, 100, 100].forEach((took) => say(reading(took)));
  assert.equal(check.state(), "ready");
  [1500, 1500, 1500, 1500].forEach((took) => say(reading(took)));
  assert.equal(check.state(), "slow");
  assert.equal(sent.at(-1), "stop");
  const before = given.length;
  say(reading(100));
  assert.equal(given.length, before);
  check.begin(rate);
  assert.equal(check.state(), "ready");
});

test("a turn a whole chorus long keeps every note", async () => {
  const notes = Array.from({ length: 50 }, (_, at) => [1 + at * 0.5, 57 + [0, 3, 7, 5][at % 4]]);
  const { notes: heard } = await hear(pluck(notes, 27));
  assert.deepEqual(heard.map(({ midi }) => midi), notes.map(([, midi]) => midi));
});

test("a page that keeps stalling during your turn stops checking, but not between turns", () => {
  const { check, sent, say } = fakeCheck();
  const block = new Float32Array(4);
  const stall = (times) => { for (let i = 0; i < times; i += 1) { check.sound(block, i, 0.3); check.sound(block, i, 0.2); check.sound(block, i, 0.01); } };
  check.begin(rate);
  say({ type: "ready", took: 100 });
  stall(5);
  check.turn(1);
  stall(2); // each long stall counts once
  assert.equal(check.state(), "ready");
  stall(1);
  assert.equal(check.state(), "slow");
  assert.equal(sent.at(-1), "stop");
});

test("without the model, the hearing is the base engine's", () => {
  const sound = pluck([[0.5, 57], [1, 60], [1.5, 64]], 2.5);
  const run = (listener) => { for (let at = 0; at + 1024 <= sound.length; at += 1024) listener.push(sound.subarray(at, at + 1024), at / rate); };
  const base = [];
  run(globalThis.FormClickListening.createDetector({ sampleRate: rate, pitch: true, onOnset: ({ time, midi }) => base.push([time, midi]) }));
  const hearing = Hearing.createHearing({ rate });
  hearing.setQuick(false);
  run(hearing);
  assert.ok(base.length >= 3);
  assert.deepEqual(hearing.list().map(({ time, midi }) => [time, midi]), base);
});
