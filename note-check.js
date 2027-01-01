// "Improved note recognition": runs the note model in a worker beside the app. Nothing is loaded until it's needed.
// It only ever reads the sound, so the band never waits for it, and it gives up by itself on a device that can't keep up.
(function (root) {
  "use strict";
  const LIMIT = 1000; // milliseconds a check can take. Past this, corrections come too late to help.
  const SAMPLE = 4; // checks to judge it by. Very slow ones settle it sooner.
  const BEHIND = 0.12; // seconds: the band is planned this far ahead, so if the page stalls for longer it can stumble
  const STALLS = 3; // in one turn

  function createNoteCheck({ makeWorker = () => new Worker("note-model/note-worker.js"), onNotes = () => {}, onChange = () => {} } = {}) {
    // off, loading, ready, slow (this device can't keep up) or failed
    let state = "off", worker = null, rate = 0, since = null, recent = [], took = 0, stalls = 0, stalled = false;
    const become = (next) => { if (state !== next) { state = next; onChange(state); } };
    function load() {
      if (worker) return;
      become("loading");
      try {
        const mine = makeWorker();
        worker = mine;
        mine.onerror = () => { if (worker === mine) { unload(); become("failed"); } };
        mine.onmessage = ({ data }) => {
          if (worker !== mine) return;
          if (data.type === "failed") { unload(); become("failed"); return; }
          took = data.took;
          if (data.type === "ready") {
            become("ready");
            recent = [took];
            if (rate) mine.postMessage({ type: "start", rate });
            if (since !== null) mine.postMessage({ type: "turn", from: since });
            return;
          }
          if (data.type !== "notes" || state !== "ready" || since === null) return;
          recent = [...recent.slice(1 - SAMPLE), took];
          if (recent.reduce((sum, each) => sum + each, 0) > LIMIT * SAMPLE) {
            giveUp();
          } else if (data.horizon > since) onNotes(data.notes, data.horizon);
        };
      } catch { worker = null; become("failed"); }
    }
    function unload() { worker?.terminate(); worker = null; recent = []; }
    function giveUp() { worker.postMessage({ type: "stop" }); become("slow"); }
    const tell = (message) => { if (state === "ready") worker.postMessage(message); };
    return {
      state: () => state, took: () => took, load,
      off() { unload(); rate = 0; since = null; become("off"); },
      // Playing has started. A device that was too slow last time gets another go, since something else may have been busy.
      begin(sampleRate) {
        rate = sampleRate; since = null; recent = [];
        if (state === "slow") become("ready");
        if (!worker) load(); else tell({ type: "start", rate });
      },
      turn(from) { since = from; stalls = 0; tell({ type: "turn", from }); },
      rest() { since = null; tell({ type: "rest" }); },
      // "behind" is how late the page got round to this sound, in seconds.
      sound(block, time, behind = 0) {
        tell({ type: "sound", block, time });
        if (behind > BEHIND && !stalled) stalls += 1;
        stalled = behind > BEHIND;
        if (state === "ready" && since !== null && stalls >= STALLS) giveUp();
      },
      end() { rate = 0; since = null; tell({ type: "stop" }); }
    };
  }

  root.FormClickNoteCheck = { createNoteCheck };
  if (typeof module !== "undefined" && module.exports) module.exports = root.FormClickNoteCheck;
})(globalThis);
