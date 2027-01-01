// Runs the note model away from the page, so that it can't hold up the piano or the drawing.
"use strict";
importScripts("vendor/tensors.js", "vendor/model.js", "notes.js");
const FRAMES = 130; // one and a half seconds, the shortest the model can take
let model = null, reader = null, reading = false, fresh = false, waiting = false;

async function load() {
  try {
    const made = await FormClickNotes.loadModel(FRAMES);
    const sound = new Float32Array(made.samples).map((_, at) => Math.sin(at * 0.125) * 0.3);
    await made.run(sound); // the first go is slow, so get it over with
    const from = performance.now();
    await made.run(sound);
    model = made;
    postMessage({ type: "ready", took: performance.now() - from });
  } catch (error) { postMessage({ type: "failed", reason: String(error?.message || error).slice(0, 200) }); }
}
async function read() {
  if (waiting || !reading || !fresh || !reader) return;
  waiting = true;
  fresh = false;
  const from = performance.now(), mine = reader;
  let took = 0;
  try {
    const { notes, horizon } = await mine.read();
    took = performance.now() - from;
    if (mine === reader) postMessage({ type: "notes", notes, horizon, took });
  } catch (error) { postMessage({ type: "failed", reason: String(error?.message || error).slice(0, 200) }); reading = false; }
  // A rest between goes lets new sound in, and keeps the device cool.
  setTimeout(() => { waiting = false; read(); }, Math.max(40, took * 0.3));
}
// Reads a whole recording, the way it would have been read live.
async function readAll({ sound, rate, id }) {
  const whole = FormClickNotes.createReader({ model, rate });
  const size = 1024, every = Math.round((rate * 0.7) / size);
  let notes = [];
  for (let at = 0, count = 1; at < sound.length; at += size, count += 1) {
    whole.push(sound.subarray(at, at + size), at / rate);
    if (count % every === 0 || at + size >= sound.length) {
      ({ notes } = await whole.read());
      postMessage({ type: "progress", id, done: Math.min(1, (at + size) / sound.length) });
      await new Promise((resolve) => setTimeout(resolve));
    }
  }
  postMessage({ type: "whole", id, notes });
}
onmessage = ({ data }) => {
  if (data.type === "whole") readAll(data).catch((error) => postMessage({ type: "failed", reason: String(error?.message || error).slice(0, 200) }));
  if (data.type === "sound") { reader?.push(data.block, data.time); fresh = true; read(); }
  if (data.type === "start" && model) { reader = FormClickNotes.createReader({ model, rate: data.rate }); fresh = false; }
  if (data.type === "turn") { reader?.forget(data.from); reading = true; }
  if (data.type === "rest") reading = false;
  if (data.type === "stop") { reading = false; reader = null; }
};
load();
