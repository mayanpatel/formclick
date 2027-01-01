// Learn my instrument: what the note model heard, turned into chords or sung notes, and settings learned from a player's own notes.
(function (root) {
  "use strict";
  const RATE = 22050, HOP = 256, KEYS = 88, LOWEST = 21, WINDOW = 172, EDGE = 12;
  const OVERTONES = [12, 19, 24, 28, 31, 36];

  // The model over a whole recording, in overlapping windows, without the ends where it hasn't heard enough.
  async function readFrames(model, sound, rate) {
    const thin = rate === RATE ? sound : Float32Array.from(root.FormClickNotes.createThinner(rate)(sound));
    const count = Math.ceil(thin.length / HOP);
    const held = new Float32Array(count * KEYS), struck = new Float32Array(count * KEYS), loud = new Float32Array(count);
    for (let begin = -EDGE; begin < count; begin += model.frames - EDGE * 2) {
      const view = new Float32Array(model.samples);
      let peak = 0;
      for (let i = 0; i < view.length; i += 1) { view[i] = thin[begin * HOP + i] || 0; peak = Math.max(peak, Math.abs(view[i])); }
      if (peak < 0.0012) continue;
      const read = await model.run(view.map((value) => (value * 0.5) / peak));
      for (let frame = EDGE; frame < model.frames - EDGE; frame += 1) {
        const at = begin + frame;
        if (at < 0 || at >= count) continue;
        held.set(read.held.subarray(frame * KEYS, (frame + 1) * KEYS), at * KEYS);
        struck.set(read.struck.subarray(frame * KEYS, (frame + 1) * KEYS), at * KEYS);
      }
    }
    for (let at = 0; at < count; at += 1) {
      let sum = 0;
      for (let i = 0; i < HOP; i += 1) sum += (thin[at * HOP + i] || 0) ** 2;
      loud[at] = Math.sqrt(sum / HOP);
    }
    return { count, held, struck, loud };
  }

  // How likely a note is to start at each moment. A sudden rise in a held note counts too, as Basic Pitch does it.
  function startsOf(frames) {
    if (frames.starts) return frames.starts;
    const { count, held, struck } = frames, starts = Float32Array.from(struck), rises = new Float32Array(count * KEYS);
    let most = 0, steepest = 0;
    struck.forEach((value) => { most = Math.max(most, value); });
    for (let at = KEYS * 2; at < count * KEYS; at += 1) { rises[at] = Math.max(0, held[at] - Math.max(held[at - KEYS], held[at - KEYS * 2])); steepest = Math.max(steepest, rises[at]); }
    if (steepest) starts.forEach((value, at) => { starts[at] = Math.max(value, (rises[at] * most) / steepest); });
    frames.starts = starts;
    return starts;
  }

  // Every note, however many sound at once. Gives { time, end, midi } in seconds.
  function pickChords(frames, { low = 21, high = 108, sure, holding, shortest, ghost, quiet = 0 }) {
    const { count, held, loud } = frames, starts = startsOf(frames), left = Float32Array.from(held), found = [];
    for (let at = count - 2; at >= 1; at -= 1) {
      for (let key = KEYS - 1; key >= 0; key -= 1) {
        const here = at * KEYS + key, value = starts[here];
        if (value <= sure || starts[here - KEYS] >= value || starts[here + KEYS] > value) continue;
        let end = at + 1, gone = 0;
        while (end < count - 1 && gone < 11) { gone = left[end * KEYS + key] < holding ? gone + 1 : 0; end += 1; }
        end -= gone;
        if (end - at <= shortest) continue;
        let sum = 0, level = 0;
        for (let i = at; i < end; i += 1) {
          sum += held[i * KEYS + key];
          for (let near = Math.max(0, key - 1); near <= Math.min(KEYS - 1, key + 1); near += 1) left[i * KEYS + near] = 0;
        }
        for (let i = at; i < Math.min(count, at + 8); i += 1) level = Math.max(level, loud[i]);
        found.push({ start: at, stop: end, midi: key + LOWEST, weight: (sum / (end - at)) * value, loud: level });
      }
    }
    // An overtone of a lower note shows up as a fainter note of its own, so it has to be strong enough to be believed.
    return found.filter((note) => note.midi >= low && note.midi <= high && note.loud > quiet && !found.some((other) => (
      OVERTONES.includes(note.midi - other.midi) && other.start <= note.start + 4 && other.stop >= note.start + 3 && note.weight < ghost * other.weight)))
      .sort((a, b) => a.start - b.start || a.midi - b.midi)
      .map(({ start, stop, midi, loud: level }) => ({ time: (start * HOP) / RATE, end: (stop * HOP) / RATE, midi, loud: level }));
  }

  // A sung line, one note at a time, chosen over the whole phrase. Staying on a note is free. Starting one costs something,
  // and less where the model hears a start, so vibrato and slides don't break into lots of little notes.
  function pickSung(frames, { low = 33, high = 88, beside, rest, cost, start, shortest, quiet = 0 }) {
    const { count, held, loud } = frames, starts = startsOf(frames), keys = high - low + 1, silence = keys;
    const back = new Int32Array(count * (keys + 1)); // 0 stays, otherwise where a new note came from, plus one
    let score = new Float64Array(keys + 1).fill(-Infinity);
    score[silence] = 0;
    for (let at = 0; at < count; at += 1) {
      let from = 0;
      for (let key = 1; key <= keys; key += 1) if (score[key] > score[from]) from = key;
      const best = score[from], next = new Float64Array(keys + 1);
      for (let key = 0; key < keys; key += 1) {
        const here = at * KEYS + low - LOWEST + key;
        const sounding = held[here] + beside * Math.max(held[here - 1] || 0, held[here + 1] || 0) - rest; // a voice sits between the keys
        const fresh = best - cost + start * starts[here];
        if (fresh > score[key]) { next[key] = fresh + sounding; back[at * (keys + 1) + key] = from + 1; } else next[key] = score[key] + sounding;
      }
      next[silence] = best;
      if (from !== silence) back[at * (keys + 1) + silence] = from + 1;
      score = next;
    }
    let key = 0, stop = count;
    for (let each = 1; each <= keys; each += 1) if (score[each] > score[key]) key = each;
    const found = [];
    for (let at = count - 1; at >= 0; at -= 1) {
      const from = back[at * (keys + 1) + key];
      if (!from) continue;
      if (key !== silence && stop - at >= shortest) {
        const level = Math.max(...loud.subarray(at, at + 8));
        if (level > quiet) found.push({ time: (at * HOP) / RATE, end: (stop * HOP) / RATE, midi: key + low, loud: level });
      }
      stop = at; key = from - 1;
    }
    return found.reverse();
  }

  // Settings that did best over real recordings of 29 singers and 6 guitarists. Tuning these to one player didn't help, so a setup leaves them alone.
  const SUNG = { beside: 0.5, rest: 0.3, cost: 5, start: 6, shortest: 7 };
  const CHORDS = { sure: 0.5, holding: 0.4, shortest: 4, ghost: 0.5 };
  const hear = (kind, frames, setup) => (kind === "voice" ? pickSung(frames, { ...SUNG, ...limits(setup) }) : pickChords(frames, { ...CHORDS, ...limits(setup) }));
  const limits = (setup) => (setup ? { low: setup.low, high: setup.high, quiet: setup.quiet } : {});

  // What the app hears now: one note at a time, sung or played.
  function today(kind, frames, sound, rate) {
    if (kind !== "voice") {
      const rows = Array.from({ length: frames.count }, (_, at) => ({ held: frames.held.subarray(at * KEYS, (at + 1) * KEYS), struck: frames.struck.subarray(at * KEYS, (at + 1) * KEYS), loud: frames.loud[at] }));
      return root.FormClickNotes.pickNotes(rows).filter(({ loud }) => loud > 0.0012).map(({ start, end, midi }) => ({ time: (start * HOP) / RATE, end: (end * HOP) / RATE, midi }));
    }
    const notes = [];
    const detector = root.FormClickListening.createDetector({
      sampleRate: rate, pitch: true, voice: true,
      onOnset: ({ id, time, midi }) => { if (midi !== undefined) notes.push({ id, time, end: sound.length / rate, midi: Math.round(midi) }); },
      onEnd: ({ id, time }) => { const note = notes.find((each) => each.id === id); if (note) note.end = time; }
    });
    for (let at = 0; at < sound.length; at += 1024) detector.push(sound.subarray(at, at + 1024), at / rate);
    notes.forEach((note, at) => { if (notes[at + 1]) note.end = Math.min(note.end, notes[at + 1].time); });
    return notes;
  }

  // The one note someone held or struck when asked for a single note: the one that sounded longest.
  function steadyNote(kind, frames) {
    const notes = hear(kind, frames);
    return notes.length ? notes.reduce((best, note) => (note.end - note.time > best.end - best.time ? note : best)).midi : null;
  }

  // What's learned is where the player's notes lie and how soft they get. Anything beyond that, with some room to spare, isn't them.
  const SPARE = 3; // semitones
  function learn(kind, takes) {
    const notes = [], levels = [];
    takes.forEach(({ item, want, frames }) => {
      const found = hear(kind, frames);
      if (item.learns) { const midi = steadyNote(kind, frames); if (midi !== null) notes.push(midi); }
      if (want) notes.push(...(kind === "voice" ? found.filter(({ midi }) => want.some((each) => Math.abs(each - midi) <= 1)).map(({ midi }) => midi) : want));
      const first = found.filter(({ midi }) => !want || want.some((each) => Math.abs(each - midi) <= 1)).map(({ loud }) => loud);
      if (first.length) levels.push(Math.max(...first));
    });
    const top = kind === "voice" ? 88 : 108, bottom = kind === "voice" ? 33 : 21;
    return {
      low: notes.length > 1 ? Math.max(bottom, Math.min(...notes) - SPARE) : bottom,
      high: notes.length > 1 ? Math.min(top, Math.max(...notes) + SPARE) : top,
      quiet: levels.length > 1 ? Math.min(...levels) * 0.4 : 0
    };
  }

  // How many of the notes asked for were heard. A chord's notes can come in any order, a line's can't.
  function score({ line, tune }, want, notes) {
    const heard = notes.map(({ midi }) => midi);
    if (!line && !tune) {
      const left = [...heard];
      const right = want.filter((midi) => { const at = left.indexOf(midi); if (at >= 0) left.splice(at, 1); return at >= 0; }).length;
      return { right, extra: left.length };
    }
    // Singers may take a tune an octave up or down, and can land a little to either side.
    const match = (shift) => {
      let row = new Array(heard.length + 1).fill(0);
      want.forEach((midi) => { const next = [0]; heard.forEach((each, at) => next.push(Math.max(next[at], row[at + 1], row[at] + (Math.abs(each - midi - shift) <= (tune ? 1 : 0) ? 1 : 0)))); row = next; });
      return row[heard.length];
    };
    const right = Math.max(...(tune ? [0, -12, 12] : [0]).map(match));
    return { right, extra: heard.length - right };
  }

  const nameOf = (midi) => `${["C", "C♯", "D", "E♭", "E", "F", "F♯", "G", "A♭", "A", "B♭", "B"][midi % 12]}${Math.floor(midi / 12) - 1}`;
  const describe = ({ low, high, quiet }) => `Your setup ignores notes below ${nameOf(low)} or above ${nameOf(high)}${quiet ? `, and sounds much quieter than your softest note` : ""}.`;

  const api = { RATE, HOP, KEYS, WINDOW, readFrames, pickChords, pickSung, hear, today, steadyNote, learn, score, describe };
  root.FormClickInstrument = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(globalThis);
