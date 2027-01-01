// Runs the note model away from the page. Each piece of sound that's sent comes back as what the model made of it.
"use strict";
importScripts("../../note-model/vendor/tensors.js", "../../note-model/vendor/model.js", "../../note-model/notes.js", "instrument.js");
const ready = FormClickNotes.loadModel(FormClickInstrument.WINDOW);
ready.then(() => postMessage({ type: "ready" }), (error) => postMessage({ type: "failed", reason: String(error?.message || error).slice(0, 200) }));
let last = Promise.resolve();
onmessage = ({ data: { id, sound, rate } }) => {
  last = last.then(async () => {
    try {
      const frames = await FormClickInstrument.readFrames(await ready, sound, rate);
      postMessage({ type: "frames", id, frames }, [frames.held.buffer, frames.struck.buffer, frames.loud.buffer]);
    } catch (error) { postMessage({ type: "failed", id, reason: String(error?.message || error).slice(0, 200) }); }
  });
};
