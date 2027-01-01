// The band that follows a plan and bends it to your playing. No sound and no page here, only what gets played.
// Two parts: a conductor, which decides how hard the band should be playing in each bar (0 to 1),
// and a band, which turns that into bass, piano and drums one bar at a time.
(function attachBand(root, factory) {
  const node = typeof module !== "undefined" && module.exports;
  const api = factory(node ? require("../../walking.js") : root.FormClickWalking, node ? require("../../comping.js") : root.FormClickComping, node ? require("../../soloing.js") : root.FormClickSoloing);
  if (node) module.exports = api;
  root.FormClickBand = api;
})(typeof globalThis !== "undefined" ? globalThis : this, (Walking, Comping, Soloing) => {
  const BARS = 12;
  const BEATS = 4;
  const clamp = (value, low = 0, high = 1) => Math.min(high, Math.max(low, value));

  // ---- The plan ----
  // plan.levels has one energy per chorus. With plan.trade, the last chorus goes you, drums, you.
  const totalBars = (plan) => plan.levels.length * BARS;
  // Whose bar it is: "intro", "you", "drums", "end", or null once it's over.
  function roleAt(plan, bar) {
    if (bar < 0) return "intro";
    if (bar >= totalBars(plan)) return bar === totalBars(plan) ? "end" : null;
    return plan.trade && bar >= totalBars(plan) - BARS && Math.floor((bar % BARS) / 4) === 1 ? "drums" : "you";
  }
  // A build starts four bars before the next chorus, so everyone arrives together. A drop waits for the top of the form.
  function planAt(plan, bar) {
    const { levels } = plan;
    if (bar < 0) return Math.max(0.42, levels[0]);
    const chorus = Math.min(levels.length - 1, Math.floor(bar / BARS));
    const here = levels[chorus];
    const next = levels[chorus + 1];
    const place = bar - chorus * BARS;
    return next > here && place >= 8 ? here + (next - here) * ((place - 7) / 5) : here;
  }

  // ---- The conductor ----
  // you: what was heard in the bar before, { energy, notes, rest }, or null when nobody was listening.
  // follow: 0 keeps to the plan, 1 bends the furthest.
  function createConductor() {
    let bend = 0;
    let rests = 0;
    let lately = null; // your energy over the last couple of bars, so one short gap doesn't pull the band down
    return {
      next(plan, bar, you, follow) {
        const planned = planAt(plan, bar);
        if (roleAt(plan, bar) === "you" && you) {
          rests = you.rest ? rests + 1 : 0;
          if (!you.rest) lately = lately === null ? you.energy : lately * 0.45 + you.energy * 0.55;
          // Even a fierce solo has gaps and a quiet one has notes, so this is how you'd sound if you were going along with the plan.
          const expected = 0.25 + planned * 0.45;
          const apart = (lately ?? expected) - expected;
          // One empty bar is a breath, and the piano answers it. Two or more and the band comes down with you.
          const wanted = you.rest ? (rests > 1 ? -0.2 : bend) : clamp(Math.sign(apart) * Math.max(0, Math.abs(apart) - 0.06) * 1.5, -0.38, 0.38);
          bend += clamp(wanted * follow - bend, -0.2, 0.24);
        } else if (!you) bend *= 0.6;
        return { planned, bend, energy: clamp(planned + bend, 0.05, 1), space: Boolean(you && (you.rest || you.gap)), busy: you && !you.rest ? you.busy : 0 };
      }
    };
  }

  // ---- The band ----
  const T1 = 1 / 3;
  const T2 = 2 / 3;
  // Piano rhythms as [weight, half-beats]. 7 reaches ahead to the next chord.
  const COMP = [
    [0.27, [[5, [0]], [5, [3]], [4, [1]], [3, [4]], [2, [0, 7]]]],
    [0.47, [[7, [0, 3]], [7, [1, 4]], [5, [3]], [5, [1, 7]], [4, [3, 7]], [3, [2, 5]]]],
    [0.7, [[7, [0, 3]], [7, [1, 4, 7]], [6, [0, 3, 7]], [6, [1, 3, 7]], [5, [3, 5]], [5, [0, 5, 7]], [4, [1, 5]]]],
    [9, [[7, [0, 3, 6]], [7, [1, 3, 5, 7]], [6, [0, 3, 5, 7]], [6, [1, 4, 6, 7]], [5, [1, 2, 5, 7]], [5, [0, 2, 3, 6]]]]
  ];
  const s = (place, velocity) => ["snare", place, velocity];
  const k = (place, velocity) => ["kick", place, velocity];
  const CHAT = [ // snare and bass drum, talking under the time
    [0.3, [[6, []], [3, [s(3.5, 0.24)]], [3, [s(1.5, 0.24)]]]],
    [0.52, [[3, []], [5, [s(3.5, 0.34)]], [5, [s(1.5, 0.34)]], [4, [s(0.5, 0.32), k(3.5, 0.45)]], [3, [k(1.5, 0.42)]]]],
    [0.72, [[5, [s(0.5, 0.4), s(2.5, 0.38)]], [5, [s(1.5, 0.44), k(3.5, 0.55)]], [5, [k(1.5, 0.5), s(2.5, 0.44)]], [4, [s(0.5, 0.38), k(1.5, 0.5), s(3.5, 0.46)]]]],
    [9, [[5, [s(0.5, 0.5), k(1.5, 0.6), s(2.5, 0.55), k(3.5, 0.66)]], [5, [s(1 + T1, 0.34), s(1 + T2, 0.48), k(2, 0.6), s(3 + T1, 0.36), s(3 + T2, 0.56)]],
      [5, [s(1, 0.56), k(1.5, 0.6), s(3, 0.6), k(3.5, 0.64)]], [4, [k(0.5, 0.58), s(1.5, 0.6), k(2 + T2, 0.55), s(3.5, 0.62)]]]]
  ];
  const FILLS = { // the last beats of a phrase, from the beat given
    small: [[2, [s(0.5, 0.42), s(1, 0.36), k(1.5, 0.55)]], [2, [s(0, 0.34), s(T1, 0.28), s(T2, 0.38), s(1.5, 0.48)]], [2, [["htom", 0.5, 0.42], ["ltom", 1, 0.46], k(1.5, 0.5)]]],
    big: [[0, [s(0, 0.5), s(T1, 0.36), s(T2, 0.44), s(1, 0.56), ["htom", 1 + T1, 0.48], ["htom", 1 + T2, 0.56], ["htom", 2, 0.62], ["ltom", 2 + T1, 0.5], ["ltom", 2 + T2, 0.58], ["ltom", 3, 0.68], k(3 + T2, 0.72)]],
      [0, [s(0.5, 0.52), s(1, 0.44), k(1.5, 0.6), ["htom", 2, 0.58], ["htom", 2.5, 0.5], ["ltom", 3, 0.64], k(3.5, 0.7)]],
      [0, [s(0, 0.56), k(0.5, 0.55), s(1, 0.46), s(1.5, 0.58), k(2, 0.55), ["htom", 2.5, 0.58], ["ltom", 3, 0.62], s(3.5, 0.66)]]]
  };
  const SETUPS = [[1, 3, 7], [0, 3, 6], [1, 4, 7]]; // half-beats the piano and drums hit together before a big arrival
  const forEnergy = (table, energy) => table.find(([most]) => energy < most)[1];

  // chart: twelve chord names. Call bar() once for each bar, in order.
  function createBand({ chart, seed = 1, bpm = 120 }) {
    const random = Walking.randomFrom(seed * 977 + 5);
    const swing = Walking.offBeat(bpm);
    const rows = chart.map((name) => [name, "", "", ""]);
    const lines = new Map();
    const voicings = new Map();
    let walkingNow = false;
    let brushes = null;
    let lastComp = null;
    let lastChat = null;
    let reached = false; // the piano has already played this bar's chord, just ahead of it
    let before = null;

    const pick = (list, last) => {
      const choices = list.filter(([, hits]) => hits !== last);
      let value = random() * choices.reduce((sum, [weight]) => sum + weight, 0);
      return (choices.find(([weight]) => (value -= weight) < 0) || choices[0])[1];
    };
    const near = (velocity, spread = 0.06) => clamp(velocity + (random() - 0.5) * spread, 0.1, 1);
    const swung = (place) => Math.floor(place) + (Math.abs((place % 1) - 0.5) < 0.01 ? swing : place % 1);
    const lineFor = (chorus) => {
      if (!lines.has(chorus)) lines.set(chorus, Walking.buildLine(rows, BEATS, seed + chorus + 1));
      return lines.get(chorus);
    };
    const voicingAt = (bar) => {
      const chorus = Math.floor(bar / BARS);
      if (!voicings.has(chorus)) {
        const list = [];
        Comping.buildComping(rows, BEATS, seed + chorus + 2, { held: true }).forEach((hit) => { list[hit.slot / 8] = hit.notes; });
        voicings.set(chorus, list);
      }
      return voicings.get(chorus)[((bar % BARS) + BARS) % BARS];
    };

    // call: { energy, space, busy } from the conductor. ahead: the next bar's planned energy. role: from roleAt.
    // reply: for the drums' four bars, the answer worked out from what you played, if there is one.
    function bar(index, call, { role = "you", ahead = call.energy, reply = null } = {}) {
      const events = [];
      const add = (kind, at, more) => events.push({ kind, at: Math.max(0, at), ...more });
      const drum = (name, place, velocity, more = {}) => add("drums", swung(place), { drum: name, velocity: near(velocity), brushes: Boolean(brushes), ...more });
      const { energy } = call;
      const place = ((index % BARS) + BARS) % BARS;
      const chorus = Math.floor(index / BARS);
      const notes = voicingAt(index);
      const line = lineFor(chorus);
      const doing = {};

      if (role === "end") {
        const low = line[place * BEATS];
        add("bass", 0, { notes: [low], length: 7, velocity: 0.6 + energy * 0.25 });
        add("piano", 0, { notes: [...new Set([notes[0] - 12, ...notes, ...(energy > 0.5 ? [notes.at(-1) + 12] : [])])].filter((note) => note >= 44), length: 7, velocity: 0.55 + energy * 0.35 });
        drum("crash", 0, 0.45 + energy * 0.35, { brushes: false });
        drum("kick", 0, 0.5 + energy * 0.35);
        return { events, doing: { bass: "Last note", piano: "Last chord", drums: "Last hit" } };
      }
      if (role === "drums") {
        if (place % 4 === 0) {
          const four = Array.from({ length: 5 }, (_, at) => rows[(place + at) % BARS]).flat();
          Soloing.buildSolo({ style: "philly", chords: four, bars: 4, beatsPerBar: BEATS, seed, turn: chorus, bpm, feel: reply?.feel || {}, reply }).forEach((note) => {
            const at = note.beat + Soloing.noteOffset(note, bpm);
            if (at < 16) add("drums", at, { drum: note.drum, velocity: clamp(note.velocity * (0.62 + energy * 0.42), 0.1, 1), solo: true });
          });
        }
        reached = false;
        before = null;
        brushes = false;
        return { events, doing: { bass: "Waiting", piano: "Waiting", drums: "Their four bars" } };
      }

      // Arriving: everyone hits the same rhythm in the last bar before a big step up.
      const arriving = role === "you" && place === BARS - 1 && ahead >= 0.68 && ahead - energy < 0.5 && energy > 0.5;
      const setup = arriving ? SETUPS[Math.floor(random() * SETUPS.length)] : null;
      const jump = before === null ? 0 : energy - before;

      // Bass: two notes a bar when it's quiet, then walking. Two thresholds, so it doesn't flicker between them.
      walkingNow = walkingNow ? energy > 0.24 : energy > 0.31;
      const walk = line.slice(place * BEATS, place * BEATS + BEATS);
      const following = line[(place * BEATS + BEATS) % line.length];
      if (!walkingNow) {
        add("bass", 0, { notes: [walk[0]], length: 1.8, velocity: near(0.58 + energy * 0.3) });
        add("bass", 2, { notes: [walk[2]], length: random() < 0.4 ? 1.3 : 1.8, velocity: near(0.53 + energy * 0.3) });
        if (random() < 0.3) add("bass", 3 + swing, { notes: [walk[3]], length: 0.3, velocity: 0.42 });
        doing.bass = "Two notes a bar";
      } else {
        const skips = Walking.skipChance(bpm) * (0.3 + energy * 2.2);
        walk.forEach((note, beat) => {
          add("bass", beat, { notes: [note], length: 0.9, velocity: near(0.58 + energy * 0.34 + (beat % 2 ? 0.04 : 0)) });
          if (random() < skips) add("bass", beat + swing, { notes: [random() < 0.7 ? note : walk[beat + 1] ?? following], length: 0.28, velocity: 0.38 + energy * 0.25 });
        });
        doing.bass = energy > 0.72 ? "Walking hard" : "Walking";
      }

      // Piano: firmer with the energy, but the busier you are, the fewer and smaller its chords. Gaps are filled live, by the filler below.
      const room = clamp((call.busy - 0.45) / 0.35);
      const dense = clamp(energy * (1 - 0.55 * room) + (call.space ? 0.05 : 0));
      let slots = setup || pick(forEnergy(COMP, dense), lastComp);
      if (!setup) lastComp = slots;
      if (place === 0 && before !== null && energy > 0.55 && !slots.includes(0) && !reached) slots = [0, ...slots.filter((slot) => slot > 1)];
      if (reached) slots = slots.filter((slot) => slot > 0);
      const touch = 0.42 + energy * 0.44;
      slots.forEach((slot, at) => {
        const gap = ((slots[at + 1] ?? 9) - slot) / 2;
        const hold = setup ? 0.35 : energy < 0.3 ? 3 : random() < 0.34 ? 1.6 : 0.5;
        let chord = slot === 7 ? voicingAt(index + 1) : notes;
        if (energy < 0.28) chord = chord.slice(0, 3);
        if (energy > 0.7 && (setup || room < 0.3)) chord = [...chord, chord.at(-1) + 12, ...(energy > 0.84 ? [chord[0] + 12] : [])];
        else if (room > 0.6) chord = chord.slice(0, 3);
        add("piano", Math.floor(slot / 2) + (slot % 2 ? swing : 0), { notes: [...new Set(chord)].sort((a, b) => a - b), length: Math.max(0.25, Math.min(hold, gap * 0.94)), velocity: near(touch + (slot % 2 ? 0.05 : 0) + (setup ? 0.08 : 0), 0.1) });
      });
      reached = slots.includes(7);
      doing.piano = setup ? "Hits with the drums" : room > 0.6 && energy > 0.28 ? "Leaving you room" : energy < 0.28 ? "Soft, long chords" : dense < 0.47 ? "Light chords" : dense < 0.7 ? "Steady chords" : "Big, busy chords";

      // Drums: brushes, then ride cymbal, then everything. They only change sticks at the start of a phrase.
      if (brushes === null || place % 4 === 0) brushes = brushes ? energy < 0.44 : energy < 0.3;
      const phraseEnd = place % 4 === 3;
      const nextUp = ahead - energy;
      const fill = setup || !phraseEnd || energy < 0.3 ? null : place === BARS - 1 && (energy > 0.58 || nextUp > 0.08) ? "big" : energy > 0.42 && (place === BARS - 1 || random() < 0.35 + energy * 0.4) ? "small" : null;
      const [from, hits] = fill ? FILLS[fill][Math.floor(random() * 3)] : [BEATS, []];
      const crash = !brushes && ((place === 0 && before !== null && (energy > 0.5 || jump > 0.1)) || (place % 4 === 0 && energy > 0.8) || (role === "you" && jump > 0.17 && energy > 0.5));
      const ride = 0.36 + energy * 0.42;
      for (let beat = 0; beat < BEATS; beat += 1) {
        const back = beat % 2 === 1;
        if (brushes) {
          drum("stir", beat, (back ? 0.52 : 0.38) + energy * 0.3, { length: 1 });
          if (back || random() < 0.55) drum("snare", beat, (back ? 0.34 : 0.26) + energy * 0.3);
          if (back && random() < 0.5) drum("snare", beat + 0.5, 0.2 + energy * 0.2);
        } else if (beat < from || fill === "small") {
          if (!(crash && beat === 0)) drum("ride", beat, ride + (back ? 0.07 : 0));
          if (random() < (back ? 0.9 : 0.08 + energy * 0.22)) drum("ride", beat + 0.5, ride - 0.12);
        }
        if (back) drum("pedal", beat, 0.48 + energy * 0.3);
        if (energy < 0.75 && !brushes && beat < from) drum("kick", beat, 0.18 + energy * 0.08);
      }
      if (crash) { drum("crash", 0, 0.34 + energy * 0.4); drum("kick", 0, 0.45 + energy * 0.35); }
      if (setup) setup.forEach((slot) => { drum("snare", slot / 2, 0.5 + energy * 0.25); drum("kick", slot / 2, 0.5 + energy * 0.25); });
      else {
        hits.forEach(([name, at, velocity]) => drum(name, from + at, velocity * (0.72 + energy * 0.34)));
        if (!fill) {
          lastChat = pick(forEnergy(CHAT, energy), lastChat?.length ? lastChat : null);
          lastChat.forEach(([name, at, velocity]) => drum(name, at, velocity + (brushes ? 0.1 : 0)));
        }
      }
      doing.drums = setup ? "Hits with the piano" : fill === "big" ? "Big fill" : brushes ? "Brushes" : energy < 0.5 ? "Light ride cymbal" : energy < 0.75 ? "Ride, with snare and kick" : "Full kit";
      before = energy;
      return { events: events.sort((a, b) => a.at - b.at), doing };
    }
    return { bar };
  }

  const WAIT = 3; // beats
  // The piano's answers. It waits until you've really stopped, then plays one short phrase to its end.
  // Ask at every beat. silent: how many beats since your last note ended, going only by what's been heard so far.
  function createFiller({ chart, seed = 1, bpm = 120 }) {
    let free = -Infinity; // the beat from which it may speak again
    return {
      at(bar, beat, { silent, energy }) {
        const now = bar * BEATS + beat;
        // A shorter silence is usually just a breath. Starting by beat 3 means it's finished before the next bar, where soloists like to come back in.
        if (silent < WAIT || beat > 2 || now < free) return null;
        const name = chart[((bar % BARS) + BARS) % BARS];
        const { tones } = Walking.parseChord(name);
        let best = null;
        for (let tries = 0; tries < 10; tries += 1) {
          const all = Soloing.buildSolo({ style: "kelly", chords: Array(3).fill([name, "", "", ""]).flat(), bars: 2, beatsPerBar: BEATS, seed: seed + now + tries * 31, turn: 0, bpm, feel: {} })
            .map((note) => ({ at: note.beat + Soloing.noteOffset(note, bpm), notes: note.notes, length: note.length, velocity: note.velocity }));
          const first = Math.floor(all[0]?.at ?? 0);
          const notes = all.map((note) => ({ ...note, at: Math.max(0, note.at - first) })).filter((note) => note.at < 1.75).slice(0, 5);
          while (notes.length > 3 && !tones.has(notes.at(-1).notes.at(-1) % 12)) notes.pop();
          const miss = Math.abs(notes.length - 4) + (notes.length && tones.has(notes.at(-1).notes.at(-1) % 12) ? 0 : 2);
          if (!best || miss < best.miss) best = { miss, notes };
        }
        if (best.notes.length < 3) return null;
        free = now + 6;
        return best.notes.map((note, index) => ({ kind: "piano", at: beat + note.at, notes: note.notes, fill: true,
          length: index === best.notes.length - 1 ? 0.7 : Math.min(note.length, 0.6), velocity: clamp(note.velocity * (0.6 + energy * 0.3), 0.2, 0.9) }));
      }
    };
  }

  return { createFiller, BARS, BEATS, totalBars, roleAt, planAt, createConductor, createBand };
});
