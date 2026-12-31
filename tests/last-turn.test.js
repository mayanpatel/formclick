const assert = require("node:assert/strict");
const test = require("node:test");
const lastTurn = require("../last-turn.js");

test("the last turn is cut from the recording, with what was heard lined up with it", () => {
  lastTurn.keepFrom(9);
  for (let i = 0; i < 1000; i += 1) lastTurn.record(new Float32Array(480).fill(i / 1000), 5 + i * 0.01); // from 5 to 15 seconds
  lastTurn.keep({ start: 4, bars: 2, began: 10, end: 14, delay: 0.1, rate: 48000, bpm: 120, voice: "voice", hits: [{ when: 10.5, until: 11, midi: 60 }, { when: undefined, midi: 62 }] });
  const { sound, notes, bars } = lastTurn.last();
  assert.equal(bars, 2);
  assert.ok(Math.abs(sound.length / 48000 - 4.5) < 0.03); // from just before to just after
  assert.equal(notes.length, 1);
  assert.ok(Math.abs(notes[0].at - 0.7) < 0.02);
  assert.ok(Math.abs(notes[0].length - 0.5) < 0.001);
  lastTurn.clear();
  assert.equal(lastTurn.last(), null);
});
test("a saved recording is a wav file", () => {
  const view = new DataView(lastTurn.wav({ sound: new Float32Array([0, 1, -1]), rate: 48000 }));
  assert.equal(view.byteLength, 50);
  assert.equal(view.getUint32(24, true), 48000);
  assert.equal(view.getInt16(46, true), 32767);
});
