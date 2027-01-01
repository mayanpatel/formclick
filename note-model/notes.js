// Reads notes with Basic Pitch, a small model trained to recognise them. Runs in a worker on the page, or in Node for tests.
// It needs about a second of sound at a time, so it follows a moment behind and corrects what the quick listening guessed.
(function (root) {
  "use strict";
  const RATE = 22050, HOP = 256, KEYS = 88, LOWEST = 21;
  const FULL = 43844, FULL_FRAMES = 172; // the two seconds it was built for

  const bytes = (text) => Uint8Array.from(atob(text), (letter) => letter.charCodeAt(0));

  // The model only takes two seconds as it comes. Nothing in it depends on that, so a shorter window is the same model for less work.
  async function loadModel(frames) {
    const tf = root.FormClickTensors, packed = root.FormClickNoteModel;
    const samples = (frames - 1) * HOP + (FULL % HOP);
    const program = bytes(packed.wasm);
    const env = tf.env();
    env.set("WASM_HAS_MULTITHREAD_SUPPORT", false); // needs page headers we don't have
    const platform = env.platform, usual = platform.fetch;
    // Hands over the program packed in model.js, so nothing is fetched and it works offline.
    platform.fetch = async () => ({ ok: true, arrayBuffer: async () => program.buffer });
    try {
      tf.setWasmPaths({ "tfjs-backend-wasm.wasm": "packed", "tfjs-backend-wasm-simd.wasm": "packed", "tfjs-backend-wasm-threaded-simd.wasm": "packed" }, true);
      if (!(await tf.setBackend("wasm"))) throw new Error("no wasm");
      await tf.ready();
    } finally { platform.fetch = usual; }
    const resize = (value) => JSON.parse(JSON.stringify(value || null).replaceAll(`"${FULL}"`, `"${samples}"`)) || undefined;
    const weights = bytes(packed.weights).buffer;
    let at = 0;
    packed.specs.forEach(({ shape, dtype, quantization }) => {
      const count = shape.reduce((product, size) => product * size, 1);
      if (dtype === "int32" && !quantization && count === 1) {
        const value = new Int32Array(weights.slice(at, at + 4))[0];
        const next = value === FULL ? samples : value === FULL_FRAMES ? frames : value;
        if (next !== value) new DataView(weights).setInt32(at, next, true);
      }
      at += count * (quantization ? { uint8: 1, uint16: 2, float16: 2 }[quantization.dtype] : 4);
    });
    const model = await tf.loadGraphModel({ load: async () => ({ modelTopology: resize(packed.topology), signature: resize(packed.signature), weightSpecs: packed.specs, weightData: weights, format: packed.format }) });
    return {
      frames, samples,
      async run(sound) {
        const input = tf.tensor(sound, [1, samples, 1]);
        const [held, struck] = model.execute(input, ["Identity_1", "Identity_2"]);
        const result = { held: await held.data(), struck: await struck.data() };
        [input, held, struck].forEach((each) => each.dispose());
        return result;
      }
    };
  }

  // Turns a stream at the microphone's rate into one at the model's.
  function createThinner(rate) {
    const ratio = rate / RATE, reach = Math.ceil(12 * Math.max(1, ratio)), cut = Math.min(1, 1 / ratio) * 0.95;
    let kept = new Float32Array(reach), from = -reach, next = 0;
    const places = 64, table = [];
    for (let place = 0; place <= places; place += 1) {
      const row = new Float32Array(reach * 2);
      let sum = 0;
      for (let i = 0; i < row.length; i += 1) {
        const x = i - reach + 1 - place / places;
        const wave = x === 0 ? cut : Math.sin(Math.PI * x * cut) / (Math.PI * x);
        row[i] = Math.abs(x) < reach ? wave * (0.5 + 0.5 * Math.cos((Math.PI * x) / reach)) : 0;
        sum += row[i];
      }
      table.push(row.map((value) => value / sum));
    }
    return (block) => {
      const all = new Float32Array(kept.length + block.length);
      all.set(kept); all.set(block, kept.length);
      const out = [];
      for (;;) {
        const place = next * ratio, whole = Math.floor(place), start = whole - reach + 1 - from;
        if (start + reach * 2 > all.length) break;
        const row = table[Math.round((place - whole) * places)];
        let sum = 0;
        for (let i = 0; i < row.length; i += 1) sum += all[start + i] * row[i];
        out.push(sum);
        next += 1;
      }
      const drop = Math.max(0, Math.min(all.length, Math.floor(next * ratio) - reach + 1 - from));
      kept = all.slice(drop); from += drop;
      return out;
    };
  }

  // frames: [{ held, struck, loud }] in order. One note at a time. Gives { start, end, midi, strength } in frames.
  function pickNotes(frames, { sure = 0.6, holding = 0.3, shortest = 4, gap = 11 } = {}) {
    const count = frames.length;
    if (count < 4) return [];
    // A sudden rise in a held note counts as a start too, as Basic Pitch does it.
    const starts = frames.map(({ struck }) => Float32Array.from(struck));
    let most = 0, steepest = 0;
    const rises = frames.map(({ held }, at) => {
      const rise = new Float32Array(KEYS);
      if (at >= 2) for (let key = 0; key < KEYS; key += 1) { rise[key] = Math.max(0, held[key] - Math.max(frames[at - 1].held[key], frames[at - 2].held[key])); steepest = Math.max(steepest, rise[key]); }
      return rise;
    });
    starts.forEach((row) => row.forEach((value) => { most = Math.max(most, value); }));
    if (steepest > 0) starts.forEach((row, at) => { for (let key = 0; key < KEYS; key += 1) row[key] = Math.max(row[key], (rises[at][key] * most) / steepest); });
    const left = frames.map(({ held }) => Float32Array.from(held));
    const found = [];
    for (let at = count - 2; at >= 0; at -= 1) {
      for (let key = KEYS - 1; key >= 0; key -= 1) {
        const value = starts[at][key];
        if (value <= sure || (at && starts[at - 1][key] >= value) || starts[at + 1][key] > value) continue; // of two equal peaks side by side, the first
        let end = at + 1, quiet = 0;
        while (end < count - 1 && quiet < gap) { quiet = left[end][key] < holding ? quiet + 1 : 0; end += 1; }
        end -= quiet;
        // Close to the newest sound there hasn't been time for a note to last yet.
        if (end - at <= Math.min(shortest, count - at - 3)) continue;
        let strength = 0;
        for (let i = at; i < end; i += 1) {
          strength += frames[i].held[key];
          for (let near = Math.max(0, key - 1); near <= Math.min(KEYS - 1, key + 1); near += 1) left[i][near] = 0;
        }
        let loud = 0;
        for (let i = at; i < Math.min(count, at + 6); i += 1) loud = Math.max(loud, frames[i].loud);
        found.push({ start: at, end, midi: key + LOWEST, strength: strength / (end - at), loud });
      }
    }
    found.sort((a, b) => a.start - b.start);
    // One note at a time: the strongest of any that start together, and no overtones of a note that's still sounding.
    // An overtone can sound nearly as strong as the note it belongs to, so the lower of such a pair gets a head start.
    const OVERTONES = [12, 19, 24, 28];
    const beats = (other, note) => {
      const mine = note.strength * (OVERTONES.includes(other.midi - note.midi) ? 1.25 : 1), theirs = other.strength * (OVERTONES.includes(note.midi - other.midi) ? 1.25 : 1);
      return theirs > mine || (theirs === mine && other.midi < note.midi);
    };
    const line = found.filter((note) => !found.some((other) => other !== note && (
      (Math.abs(other.start - note.start) < 5 && beats(other, note))
      || (other.start < note.start + 3 && other.end > note.start + 3 && OVERTONES.includes(note.midi - other.midi) && note.strength < other.strength * 0.9)
    )));
    line.forEach((note, at) => { if (line[at + 1]) note.end = Math.min(note.end, line[at + 1].start); });
    return line;
  }

  // Keeps the newest sound and what the model made of it. Times are the microphone's clock, in seconds.
  function createReader({ model, rate, quietest = 0.0012, picking }) {
    const ring = new Float32Array(model.samples * 2);
    const LONG = 1400; // frames, about 16 seconds
    const edge = 12; // frames at the old end of each window, where the model hasn't heard enough
    let thin = createThinner(rate), heard = 0, zero = null, pushed = 0, kept = new Map(), first = 0, settled = [];
    function push(block, time) {
      if (zero !== null && Math.abs(zero + pushed / rate - time) > 0.03) { thin = createThinner(rate); heard = 0; pushed = 0; kept = new Map(); first = 0; settled = []; ring.fill(0); zero = null; }
      if (zero === null) zero = time;
      pushed += block.length;
      thin(block).forEach((value) => { ring[heard % ring.length] = value; heard += 1; });
    }
    // Reads the newest window. horizon is how far it can be trusted: anything that starts after it needs more sound.
    async function read() {
      const begin = Math.floor((heard - model.samples) / HOP); // on the same grid every time, so readings line up
      const sound = new Float32Array(model.samples);
      let peak = 0;
      for (let i = 0; i < model.samples; i += 1) {
        const at = begin * HOP + i;
        sound[i] = at < 0 ? 0 : ring[at % ring.length];
        peak = Math.max(peak, Math.abs(sound[i]));
      }
      const loud = new Float32Array(model.frames);
      for (let frame = 0; frame < model.frames; frame += 1) {
        let sum = 0;
        for (let i = 0; i < HOP; i += 1) sum += (sound[frame * HOP + i] || 0) ** 2;
        loud[frame] = Math.sqrt(sum / HOP);
      }
      const clock = zero, horizon = clock + heard / RATE - 0.075;
      if (peak < quietest) return { notes: list(), horizon };
      const gain = 0.5 / peak;
      const { held, struck } = await model.run(sound.map((value) => value * gain));
      if (zero !== clock) return { notes: [], horizon: -Infinity };
      for (let frame = 0; frame < model.frames; frame += 1) {
        const at = begin + frame;
        if (at < first || (frame < edge && kept.has(at))) continue;
        kept.set(at, { held: held.slice(frame * KEYS, (frame + 1) * KEYS), struck: struck.slice(frame * KEYS, (frame + 1) * KEYS), loud: loud[frame] });
      }
      return { notes: list(), horizon };
    }
    function list() {
      const places = [...kept.keys()].sort((a, b) => a - b);
      if (!places.length) return settled;
      // A pause in reading leaves a gap, which counts as silence.
      const blank = { held: new Float32Array(KEYS), struck: new Float32Array(KEYS), loud: 0 };
      const frames = Array.from({ length: places.at(-1) - places[0] + 1 }, (_, at) => kept.get(places[0] + at) || blank);
      const seconds = (frame) => zero + ((places[0] + frame) * HOP) / RATE;
      const notes = pickNotes(frames, picking).filter(({ loud }) => loud > quietest)
        .map(({ start, end, midi, strength, loud }) => ({ time: seconds(start), end: seconds(end), midi, strength, db: 20 * Math.log10(loud), sounding: end >= frames.length - 12 }));
      const all = [...settled, ...notes];
      // A turn can last a whole chorus. Notes from a while ago won't change now, so they're put aside and their sound is forgotten.
      if (frames.length > LONG) {
        const cut = notes.find(({ time }) => time > seconds(frames.length - LONG / 2))?.time ?? seconds(frames.length - LONG / 2);
        settled = [...settled, ...notes.filter(({ time }) => time < cut - 0.001)];
        drop(Math.round(((cut - zero) * RATE) / HOP) - 2);
      }
      return all;
    }
    // Forgets everything before this time, at the start of a turn.
    function forget(time) {
      settled = [];
      if (zero !== null) drop(Math.floor(((time - zero) * RATE) / HOP));
    }
    function drop(before) {
      first = before;
      [...kept.keys()].forEach((at) => { if (at < first) kept.delete(at); });
    }
    return { push, read, list, forget };
  }

  const api = { loadModel, createReader, createThinner, pickNotes };
  root.FormClickNotes = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(globalThis);
