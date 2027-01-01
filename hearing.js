// Puts the two kinds of listening together. The quick one marks a note the moment it's struck and guesses its pitch.
// The model reads the same sound a moment later, and from there back its word is final.
(function (root) {
  "use strict";
  const NEAR = 0.07; // seconds: marks closer than this are the same note
  const DOUBT = 0.25; // seconds a strike can wait for anything to back it up
  const PATIENCE = 0.3; // seconds: the model can be slow to settle on a new note, so a guess isn't dropped at once

  function createHearing({ rate, voice, quick = true, onChange = () => {} }) {
    let marks = [], read = [], horizon = -Infinity, now = 0, next = 0;
    const closest = (list, time, within) => list.reduce((best, each) => (Math.abs(each.time - time) < within && (!best || Math.abs(each.time - time) < Math.abs(best.time - time)) ? each : best), null);
    const open = () => root.FormClickListening.createDetector({
      sampleRate: rate, pitch: true, voice, quick,
      onAttack: (time) => { marks.push({ key: ++next, time, seen: now }); onChange(); },
      onOnset: ({ id, time, midi, db }) => {
        const mark = closest(marks.filter((each) => each.id === undefined), time, NEAR) || marks[marks.push({ key: ++next, time, seen: now }) - 1];
        Object.assign(mark, { id, midi, db });
        onChange();
      },
      onEnd: ({ id, time }) => { const mark = marks.find((each) => each.id === id); if (mark) mark.end = time; onChange(); }
    });
    let detector = open();
    function push(block, time) {
      now = time + block.length / rate;
      detector.push(block, time);
      const before = marks.length;
      marks = marks.filter((mark) => mark.id !== undefined || now - mark.time < DOUBT);
      if (marks.length !== before) onChange();
    }
    // What the model made of everything so far, and how far along that goes.
    function correct(notes, until) {
      read = notes;
      horizon = until;
      onChange();
    }
    // { key, time, end, midi, db, checked } in order. No end means it's still sounding.
    function list() {
      const final = read.filter((note) => note.time < horizon);
      const waiting = marks.filter((mark) => mark.time >= horizon - PATIENCE && !closest(final, mark.time, NEAR));
      const all = [
        ...final.map(({ time, end, midi, db, sounding }) => ({ key: `m${Math.round(time * 100)}`, time, end: sounding ? undefined : end, midi, db, checked: true })),
        ...waiting.map(({ key, time, end, midi, db }) => ({ key: `q${key}`, time, end, midi, db, checked: false }))
      ].sort((a, b) => a.time - b.time);
      // One note at a time: each ends by the time the next begins.
      all.forEach((note, at) => { const following = all[at + 1]; if (following && !(note.end <= following.time)) note.end = following.time; });
      return all;
    }
    // A new turn. Keeps what it has learned about the room.
    function clear() { marks = []; read = []; horizon = -Infinity; }
    // Quick marks are only as good as the model that checks them. Without it, the slower and surer way is better. Switch between turns.
    function setQuick(value) { quick = value; detector = open(); clear(); }
    return { push, correct, list, clear, setQuick, isQuick: () => quick };
  }

  const api = { createHearing };
  root.FormClickHearing = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(globalThis);
