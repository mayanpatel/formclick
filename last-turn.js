// Keeps the sound of your last turn, so you can hear what you played next to what the app heard.
// It's only ever in this page's memory: it goes when you press play again, and leaves the device only if you save it.
(function (root) {
  "use strict";
  const LONGEST = 180; // seconds
  let tape = []; // the microphone's blocks: { block, time }
  let from = -Infinity;
  let last = null;
  let playing = null; // { kind, audio, timer }
  const listeners = new Set();
  const changed = () => listeners.forEach((listener) => listener());

  function record(block, time) {
    tape.push({ block, time });
    const oldest = Math.max(from, time - LONGEST);
    while (tape.length && tape[0].time < oldest) tape.shift();
  }
  const keepFrom = (time) => { from = time; };
  function clear() { stop(); tape = []; from = -Infinity; last = null; changed(); }

  // turn: { start, bars, began, end, delay, rate, hits, bpm, voice }. Times are the audio clock's.
  function keep(turn) {
    const begin = turn.began + turn.delay - 0.2;
    const blocks = tape.filter(({ time }) => time >= begin && time < turn.end + turn.delay + 0.3);
    tape = [];
    from = -Infinity;
    if (!blocks.length) return;
    const sound = new Float32Array(blocks.reduce((sum, { block }) => sum + block.length, 0));
    let at = 0;
    blocks.forEach(({ block }) => { sound.set(block, at); at += block.length; });
    const zero = blocks[0].time - turn.delay;
    // In seconds from the start of the recording.
    const notes = turn.hits.filter(({ when }) => when !== undefined).map(({ when, until, midi, colour, drum, also }) => ({ at: Math.max(0, when - zero), length: until ? until - when : 0.3, midi, colour, drum, also }));
    last = { start: turn.start, bars: turn.bars, sound, rate: turn.rate, notes, name: `formclick-${turn.voice}-${turn.bpm}bpm-${turn.bars}bars.wav` };
    changed();
  }

  function stop() {
    if (!playing) return;
    root.clearTimeout(playing.timer);
    playing.audio.close().catch(() => {});
    playing = null;
    changed();
  }
  // The app's own audio has stopped by now, so this opens some of its own.
  function open(kind) {
    stop();
    const audio = new (root.AudioContext || root.webkitAudioContext)();
    audio.resume().catch(() => {});
    playing = { kind, audio, timer: root.setTimeout(stop, (last.sound.length / last.rate + 0.8) * 1000) };
    changed();
    return audio;
  }
  function sample(audio, { buffer, startOffset }, when, { rate = 1, level, length }) {
    const source = audio.createBufferSource();
    const gain = audio.createGain();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    gain.gain.value = level;
    if (length) gain.gain.setTargetAtTime(0, when + Math.max(0.08, length), 0.07);
    source.connect(gain).connect(audio.destination);
    source.start(when, startOffset);
    if (length) source.stop(when + length + 0.6);
  }
  function playMine() {
    const audio = open("mine");
    const peak = last.sound.reduce((most, value) => Math.max(most, Math.abs(value)), 0.0001);
    const buffer = audio.createBuffer(1, last.sound.length, last.rate);
    buffer.copyToChannel(last.sound, 0);
    sample(audio, { buffer, startOffset: 0 }, audio.currentTime + 0.1, { level: Math.min(60, 0.6 / peak) }); // brought up to a level you can hear
  }
  // Notes on the piano, and anything without a clear pitch on the drums.
  function playHeard({ piano, drums }) {
    const audio = open("heard");
    const zero = audio.currentTime + 0.1;
    last.notes.forEach(({ at, length, midi, colour, drum, also }) => {
      if (midi === undefined || !piano) {
        [drum || { low: "kick", mid: "snare", high: "ride" }[colour] || "snare", also].forEach((name) => {
          const hit = drums?.[name]?.[0];
          if (hit) sample(audio, hit, zero + at, { level: 0.6 });
        });
        return;
      }
      const note = Math.round(midi);
      const near = Object.keys(piano).map(Number).reduce((best, key) => (Math.abs(key - note) < Math.abs(best - note) ? key : best));
      sample(audio, piano[near], zero + at, { rate: 2 ** ((note - near) / 12), level: 0.5, length });
    });
  }

  function wav({ sound, rate }) {
    const view = new DataView(new ArrayBuffer(44 + sound.length * 2));
    const text = (at, value) => [...value].forEach((letter, index) => view.setUint8(at + index, letter.charCodeAt(0)));
    text(0, "RIFF"); view.setUint32(4, 36 + sound.length * 2, true); text(8, "WAVEfmt ");
    view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true); view.setUint32(24, rate, true);
    view.setUint32(28, rate * 2, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true);
    text(36, "data"); view.setUint32(40, sound.length * 2, true);
    sound.forEach((value, at) => view.setInt16(44 + at * 2, Math.max(-1, Math.min(1, value)) * 32767, true));
    return view.buffer;
  }
  async function save() {
    const data = new Blob([wav(last)], { type: "audio/wav" });
    const downloads = root.claude?.use ? await root.claude.use("downloads") : null; // only in the preview
    if (downloads) { await downloads.save({ filename: last.name, data }); return; }
    const link = document.createElement("a");
    link.href = URL.createObjectURL(data);
    link.download = last.name;
    link.click();
    root.setTimeout(() => URL.revokeObjectURL(link.href), 60000);
  }

  const api = { record, keepFrom, keep, clear, stop, playMine, playHeard, save, wav, last: () => last, playing: () => playing?.kind || "", listen: (listener) => listeners.add(listener) };
  root.FormClickLastTurn = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
