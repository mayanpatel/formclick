// Builds a jazz piano accompaniment ("comping") for one time through a form, from its full chords.
// The left-hand style voicings leave the root to the bass and move as little as possible from chord to chord.
(function attachComping(root, factory) {
  const walking = typeof module !== "undefined" && module.exports ? require("./walking.js") : root.FormClickWalking;
  const api = factory(walking);
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.FormClickComping = api;
})(typeof globalThis !== "undefined" ? globalThis : this, ({ parseChord, leadsToMinor, randomFrom }) => {
  const LOW = 51; // the E flat below middle C
  const HIGH = 74;
  const CENTRE = 61;
  const mod = (value) => ((value % 12) + 12) % 12;

  // Which steps above the root to play, most important first. "nearby" holds the chords either side.
  function chooseSteps(chord, next, nearby) {
    const { third, fifth, seventh, sixth } = chord.steps;
    const { kind } = chord;
    if (chord.rootOnly) return [7, 0];
    if (chord.diminished) return [3, 6, 9, 0];
    // A plain ninth is left out where the key around it says it would clash.
    const flatNinth = mod(chord.root + 1);
    const ninth = mod(chord.root + 2);
    const ninthFits = !nearby.some((other) => other.scale.has(flatNinth) && !other.scale.has(ninth));
    if (/b9/.test(kind) && seventh === 10) return [third, 10, 1, fifth];
    if (chord.alt) return [4, 10, 3, 8];
    if (/#9/.test(kind)) return [4, 10, 3, fifth];
    if (chord.sus) return [5, 10, 2, 7];
    if (seventh === 10 && !chord.minor3) {
      const minorHome = leadsToMinor(chord, next);
      const top = /#11/.test(kind) ? 6 : /b13/.test(kind) || minorHome ? 8 : chord.flat5 || chord.sharp5 ? fifth : /13/.test(kind) ? 9 : ninthFits ? 9 : 7;
      return [4, 10, top, /b13/.test(kind) || minorHome ? 1 : ninthFits || /9/.test(kind) ? 2 : 0];
    }
    if (chord.minor3 && chord.flat5) return [3, 10, 6, 0];
    if (seventh === 11) return [third, 11, fifth, chord.minor3 || ninthFits ? 2 : 7];
    if (seventh === 10) return [3, 10, 7, ninthFits ? 2 : 0];
    if (sixth !== null) return [third, sixth, fifth, sixth === 9 && ninthFits ? 2 : 0];
    return /add9|2/.test(kind) ? [third, fifth, 2] : [third, fifth, 0];
  }

  // Every close-position way to stack the notes inside the piano's range.
  function stacks(pitches) {
    const list = [];
    for (let low = LOW; low <= LOW + 13; low += 1) {
      if (!pitches.includes(mod(low))) continue;
      const notes = [...new Set(pitches)].map((pc) => low + mod(pc - low)).sort((a, b) => a - b);
      if (notes.at(-1) <= HIGH) list.push(notes);
    }
    return list;
  }
  const spread = (from, to) => {
    const reach = (a, b) => a.reduce((sum, note) => sum + Math.min(...b.map((other) => Math.abs(other - note))), 0) / a.length;
    return reach(from, to) + reach(to, from) + Math.abs(from.at(-1) - to.at(-1)) * 0.35;
  };
  function voice(chord, next, nearby, previous, random, avoid) {
    let steps = chooseSteps(chord, next, nearby);
    if (steps.length === 4 && random() < 0.42) steps = random() < 0.5 ? steps.slice(0, 3) : [steps[0], steps[1], steps[3]];
    let best = null;
    stacks([...new Set(steps.map((step) => mod(chord.root + step)))]).forEach((notes) => {
      const middle = notes.reduce((sum, note) => sum + note, 0) / notes.length;
      let cost = Math.abs(middle - CENTRE) * 0.45 + random() * 1.2;
      if (previous) cost += spread(previous, notes);
      if (notes[1] - notes[0] === 1) cost += 2.2;
      notes.forEach((note, index) => { if (index && note - notes[index - 1] === 1) cost += 0.7; });
      if (notes.at(-1) - notes.at(-2) === 1) cost += 3;
      if (avoid && avoid.join() === notes.join()) cost += 4;
      if (!best || cost < best.cost) best = { cost, notes };
    });
    return best.notes;
  }

  // Rhythms as [weight, half-beats where the hand plays]. 7 in a four-beat bar is the "and" of 4.
  const swing = {
    4: [[10, [0, 3]], [9, [1, 4]], [8, [3, 7]], [8, [1, 7]], [7, [1, 5]], [6, [0, 3, 7]], [6, [1, 4, 7]], [5, [3, 6]], [5, [0, 5]], [5, [2, 5]],
      [5, [3, 5]], [4, [2, 7]], [4, [1, 3, 7]], [4, [0, 5, 7]], [4, [5, 7]], [3, [3]], [3, [1, 3, 6]], [2, [7]], [2, [1]]],
    3: [[8, [0, 3]], [8, [1, 5]], [7, [2, 5]], [6, [1, 4]], [5, [0, 3, 5]], [5, [3, 5]], [5, [2, 4]], [4, [1, 3]], [3, [3]], [3, [0]]],
    2: [[5, [0]], [6, [1]], [6, [3]], [5, [0, 3]], [3, [1, 3]]]
  };
  const fast = {
    4: [[9, [0, 3]], [8, [3]], [8, [1]], [8, [7]], [7, [3, 7]], [6, [1, 7]], [5, [5]], [4, [0]], [4, [1, 4]]],
    3: [[8, [0]], [7, [3]], [6, [5]], [5, [1]], [5, [0, 3]], [4, [1, 5]]],
    2: [[5, [0]], [5, [1]], [5, [3]]]
  };
  const ballad = {
    4: [[10, [0]], [8, [0, 4]], [7, [0, 5]], [6, [0, 7]], [5, [1, 4]], [5, [2, 6]], [4, [0, 3, 6]], [4, [1]]],
    3: [[10, [0]], [7, [0, 4]], [6, [0, 3]], [5, [2]], [5, [0, 5]], [4, [2, 4]]],
    2: [[8, [0]], [3, [0, 2]], [3, [1]], [3, [0, 3]]]
  };
  // Bossa and Latin tunes keep a steadier two-bar pattern going, with straight half-beats.
  const straight = {
    4: [[10, [0, 3, 6]], [6, [0, 3, 7]], [5, [0, 3]]],
    3: swing[3],
    2: swing[2]
  };
  const answer = [[9, [2, 5]], [6, [2, 5, 7]], [4, [1, 4, 7]], [4, [2, 4, 7]]];
  const halves = { 2: [2], 3: [3], 4: [4], 5: [3, 2], 6: [3, 3] };

  const pick = (list, random, last) => {
    const choices = list.filter(([, hits]) => hits !== last);
    let value = random() * choices.reduce((sum, [weight]) => sum + weight, 0);
    return (choices.find(([weight]) => (value -= weight) < 0) || choices[0])[1];
  };
  const tempoFeel = (bpm) => (bpm <= 88 ? "ballad" : bpm >= 215 ? "fast" : "medium");
  // Whether a chorus ends by reaching into the first chord of the next one.
  const reachesOver = (seed) => seed > 0 && randomFrom(seed * 104729 + 5)() < 0.45;

  // bars are the same as for the walking bass. Returns hits in order: { slot, notes, length, velocity },
  // where slot counts half-beats from the start and length is in beats.
  function buildComping(bars, beatsPerBar, seed = 1, { feel = "medium", even = false, held = false } = {}) {
    const random = randomFrom(seed * 6151 + 29);
    const perBar = beatsPerBar * 2;
    const total = bars.length * perBar;
    const segments = [];
    bars.forEach((bar, barIndex) => {
      if (!bar) { segments.push({ start: barIndex * perBar, chord: null }); return; }
      bar.forEach((name, beat) => {
        const chord = name && parseChord(name);
        if (chord && segments.at(-1)?.chord?.text !== chord.text) segments.push({ start: barIndex * perBar + beat * 2, chord });
      });
    });
    if (!segments.some((segment) => segment.chord)) return [];
    segments.forEach((segment, index) => { segment.end = segments[index + 1]?.start ?? total; });

    // 1. Rhythm, bar by bar.
    const cells = even ? straight : feel === "ballad" ? ballad : feel === "fast" ? fast : swing;
    const slots = new Set();
    let last = null;
    bars.forEach((bar, barIndex) => {
      let start = barIndex * perBar;
      (halves[beatsPerBar] || [beatsPerBar]).forEach((size) => {
        const list = even && size === 4 && barIndex % 2 === 1 ? answer : cells[size];
        last = pick(list, random, last);
        last.forEach((hit) => slots.add(start + hit));
        start += size * 2;
      });
    });
    if (seed > 1 && reachesOver(seed - 1)) slots.delete(0);
    slots.delete(total - 1);
    if (reachesOver(seed)) slots.add(total - 1);
    // After reaching ahead into a bar, the hand doesn't need to play again on its first beat.
    for (let slot = perBar; slot < total; slot += perBar) if (slots.has(slot - 1) && random() < 0.9) slots.delete(slot);

    // 2. Every chord is heard near its start.
    segments.forEach((segment, index) => {
      if (!segment.chord) return;
      if (index === 0 && seed > 1 && reachesOver(seed - 1)) return;
      const until = Math.min(segment.end - 1, segment.start + perBar - 2);
      for (let slot = segment.start ? segment.start - 1 : 0; slot < Math.max(until, segment.start + 1); slot += 1) if (slots.has(slot)) return;
      const early = segment.start > 0 && feel !== "ballad" && random() < 0.4 && !slots.has(segment.start - 2);
      slots.add(early ? segment.start - 1 : segment.start);
    });

    // Held chords: one at each change, struck again at each new bar so the sound carries.
    if (held) {
      slots.clear();
      segments.forEach((segment) => {
        if (!segment.chord) return;
        slots.add(segment.start);
        for (let slot = (Math.floor(segment.start / perBar) + 1) * perBar; slot < segment.end; slot += perBar) slots.add(slot);
      });
    }

    // 3. Voicings. A hit just before a change already belongs to the new chord.
    const chordAt = (slot) => {
      const index = segments.findIndex((segment) => slot >= segment.start && slot < segment.end);
      const following = segments[index + 1] || (reachesOver(seed) ? segments[0] : null);
      const reaches = slot % 2 === 1 && slot === segments[index]?.end - 1 && following?.chord;
      return reaches ? segments.indexOf(following) : index;
    };
    let previous = null;
    let current = null;
    let age = 0;
    const hits = [];
    [...slots].sort((a, b) => a - b).forEach((slot) => {
      const index = chordAt(slot);
      const segment = segments[index];
      if (!segment?.chord) return;
      age += 1;
      const fresh = current !== index;
      if (fresh || (!held && age > 2 && random() < 0.45)) {
        const next = segments[(index + 1) % segments.length]?.chord;
        const nearby = [-2, -1, 1, 2].map((step) => segments[(index + step + segments.length * 2) % segments.length]?.chord).filter(Boolean);
        previous = voice(segment.chord, next, nearby, previous, random, fresh ? null : previous);
        current = index;
        age = 0;
      }
      hits.push({ slot, notes: previous, segment: index });
    });

    // 4. Touch: mostly short, some held, off-beats leaning in a little.
    return hits.map((hit, index) => {
      if (held) {
        const until = Math.min(hits[index + 1]?.slot ?? total, segments[hit.segment].end);
        return { slot: hit.slot, notes: hit.notes, chord: segments[hit.segment].chord.text, length: ((until - hit.slot) / 2) * 0.97, velocity: 0.6 + random() * 0.08 };
      }
      const gap = ((hits[index + 1]?.slot ?? total + 1) - hit.slot) / 2;
      const hold = random() < (feel === "ballad" ? 0.85 : even ? 0.35 : 0.36);
      const wanted = hold ? (feel === "ballad" ? 4 : 1.2 + random() * 1.3) : 0.42 + random() * 0.36;
      const length = Math.max(0.25, Math.min(wanted, gap * 0.94));
      const velocity = (feel === "ballad" ? 0.56 : 0.66) + (hit.slot % 2 ? 0.06 : 0) + (random() - 0.5) * 0.2;
      return { slot: hit.slot, notes: hit.notes, chord: segments[hit.segment].chord.text, length, velocity };
    });
  }

  return { buildComping, tempoFeel, LOW, HIGH };
});
