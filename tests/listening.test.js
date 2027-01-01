const assert = require("node:assert/strict");
const test = require("node:test");
const { createDetector } = require("../listening.js");

const sampleRate = 48000;
let seed = 1;
const noise = () => { seed = (seed * 16807) % 2147483647; return (seed / 2147483647) * 2 - 1; };
// notes: [[start, length, midi]]. A plucked string dies away, and a held note doesn't.
function listen(notes, seconds, { loud, plucked = false, voice = false, ticks = 0 }) {
  const sound = new Float32Array(seconds * sampleRate).map(() => noise() * 0.0004);
  notes.forEach(([start, length, midi]) => {
    const frequency = 440 * 2 ** ((midi - 69) / 12);
    for (let i = 0; i < length * sampleRate; i += 1) {
      const at = i / sampleRate;
      const shape = Math.min(1, at / (plucked ? 0.002 : 0.03), (length - at) / 0.03) * (plucked ? Math.exp(-3 * at) : 1);
      for (let part = 1; part < 7; part += 1) sound[Math.floor(start * sampleRate) + i] += (loud * shape * Math.sin(2 * Math.PI * frequency * part * at + part)) / part;
    }
  });
  // The page's own click, as it reaches the microphone from the speaker: a short hiss with nothing low in it.
  if (ticks) for (let start = 0; start < seconds; start += 0.6) {
    let old = 0;
    for (let i = 0; i < 1400; i += 1) { const value = noise() * Math.exp(-i / 240); sound[Math.floor(start * sampleRate) + i] += (value - old) * ticks; old = value; }
  }
  const heard = [];
  const detector = createDetector({ sampleRate, pitch: true, voice, onOnset: (note) => heard.push(note), onEnd: ({ id, time }) => { const note = heard.find((each) => each.id === id); note.length = time - note.time; } });
  for (let i = 0; i + 128 <= sound.length; i += 128) detector.push(sound.subarray(i, i + 128), i / sampleRate);
  return heard;
}
const line = (low) => [0, 2, 4, 7, 4, 2].map((step, index) => [0.5 + index * 0.6, 0.45, low + step]);
function same(heard, notes) {
  assert.deepEqual(heard.map(({ midi }) => Math.round(midi)), notes.map(([, , midi]) => midi));
  heard.forEach(({ time, length }, index) => {
    assert.ok(Math.abs(time - notes[index][0]) < 0.08, `note ${index} at ${time}`);
    assert.ok(Math.abs(length - notes[index][1]) < 0.15, `note ${index} lasts ${length}`);
  });
}

test("a quiet voice is heard, with how long each note lasts", () => same(listen(line(60), 4.5, { loud: 0.003 }), line(60)));
test("a quiet guitar is heard, low strings too", () => {
  same(listen(line(52), 4.5, { loud: 0.006, plucked: true }), line(52));
  same(listen(line(41), 4.5, { loud: 0.006, plucked: true }), line(41));
});
test("the same note struck again counts again", () => {
  const notes = [0, 1, 2, 3].map((index) => [0.5 + index * 0.5, 0.5, 55]);
  assert.equal(listen(notes, 3, { loud: 0.01, plucked: true }).length, 4);
});
test("strummed chords count for their rhythm", () => {
  const strums = [0.5, 1.2, 1.9].flatMap((start) => [45, 52, 57, 61, 64].map((midi, string) => [start + string * 0.006, 0.55, midi]));
  assert.equal(listen(strums, 3, { loud: 0.01, plucked: true }).length, 3);
});
test("a quiet room is not a note", () => assert.equal(listen([], 3, { loud: 0 }).length, 0));
test("plucked notes keep their pitch while other strings ring on", () => {
  const notes = [52, 57, 60, 64, 62, 59, 55, 52].map((midi, index) => [0.5 + index * 0.3, 1.2, midi]);
  assert.deepEqual(listen(notes, 4.5, { loud: 0.01, plucked: true }).map(({ midi }) => Math.round(midi)), notes.map(([, , midi]) => midi));
});
test("in voice mode a breath or a consonant is not a note", () => assert.equal(listen([], 4, { loud: 0, voice: true, ticks: 0.02 }).length, 0));
test("the page's own click is not a note", () => {
  assert.equal(listen([], 4, { loud: 0, ticks: 0.01 }).length, 0);
  same(listen(line(55), 4.5, { loud: 0.01, plucked: true, ticks: 0.01 }), line(55));
});

// hits: [[start, loudness]] of a low thump, like a bass drum.
function drum(hits, seconds) {
  const sound = new Float32Array(seconds * sampleRate).map(() => noise() * 0.0004);
  hits.forEach(([start, loud]) => { for (let i = 0; i < 0.25 * sampleRate; i += 1) { const at = i / sampleRate; sound[Math.floor(start * sampleRate) + i] += loud * Math.exp(-18 * at) * Math.min(1, at / 0.001, (0.25 - at) / 0.1) * (Math.sin(2 * Math.PI * 60 * at) + noise() * 0.3 * Math.exp(-200 * at)); } });
  const heard = [];
  const detector = createDetector({ sampleRate, onOnset: (hit) => heard.push(hit) });
  for (let i = 0; i + 1024 <= sound.length; i += 1024) detector.push(sound.subarray(i, i + 1024), i / sampleRate);
  return heard;
}
test("a bass drum is heard when the pedal makes a small noise just before it", () => {
  [0.025, 0.03, 0.04].forEach((gap) => {
    const heard = drum([[0.5, 0.01], [0.5 + gap, 0.8], [1.2, 0.8]], 2);
    const hit = heard.find(({ time, db }) => Math.abs(time - 0.5 - gap) < 0.01 && db > -12);
    assert.ok(hit, `the hit ${gap} s after the pedal: ${JSON.stringify(heard)}`);
    assert.equal(hit.replaces, true);
    assert.equal(heard.filter(({ replaces }) => !replaces).length, 2);
  });
});
test("one drum hit counts once", () => assert.equal(drum([[0.5, 0.8], [1, 0.1], [1.5, 0.8]], 2).length, 3));
