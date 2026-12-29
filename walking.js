// Builds a walking bass line for one time through a form, from its full chords.
// Chord changes land on the chord's bass note and the beats between outline the chord. Each change gets its own
// way in (a half step, a scale step, the fifth, or another chord tone), and the best path through it all is chosen.
(function attachWalking(root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.FormClickWalking = api;
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
  const LOW = 28; // low E on a double bass
  const HIGH = 52;
  const CENTRE = 40;
  const letters = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const pitch = (letter, accidental) => (letters[letter] + (accidental === "b" ? 11 : accidental === "#" ? 1 : 0)) % 12;
  const mod = (value) => ((value % 12) + 12) % 12;

  function parseChord(text) {
    const match = /^([A-G])([b#]?)(.*)$/.exec(text || "");
    if (!match) return null;
    const rootPitch = pitch(match[1], match[2]);
    const slash = /\/([A-G])([b#]?)$/.exec(match[3]);
    const kind = match[3].replace(/\/[A-G][b#]?$/, "");
    const rootOnly = kind === "?" || kind === "5";
    const major7 = /maj/.test(kind);
    const minor = /^m(?!aj)/.test(kind);
    const diminished = /^0/.test(kind);
    const sus = /sus/.test(kind);
    const alt = /alt/.test(kind);
    const minor3 = minor || diminished;
    const flat5 = /b5/.test(kind) || diminished;
    const sharp5 = /#5|aug/.test(kind) || (alt && !flat5);
    const third = sus ? 5 : minor3 ? 3 : 4;
    const fifth = flat5 ? 6 : sharp5 ? 8 : 7;
    const sixth = /^m?b?6/.test(kind);
    const seventh = kind === "07" ? 9 : major7 ? 11 : /7|9|11|13/.test(kind) && !/add9|69/.test(kind) ? 10 : null;
    const tones = rootOnly ? [0, 7] : [0, third, fifth];
    if (seventh !== null && !rootOnly) tones.push(seventh);
    if (sixth && !rootOnly) tones.push(/b6/.test(kind) ? 8 : 9);

    let scale;
    if (rootOnly) scale = [0, 7];
    else if (diminished) scale = [0, 2, 3, 5, 6, 8, 9, 11];
    else if (minor && flat5) scale = [0, 1, 3, 5, 6, 8, 10];
    else if (minor) scale = [0, 2, 3, 5, 7, seventh === 11 || sixth ? 9 : 10];
    else if (seventh === 10) {
      const ninths = alt ? [1, 3] : [/b9/.test(kind) && 1, /#9/.test(kind) && 3].filter(Boolean);
      scale = [0, ...(ninths.length ? ninths : [2]), 4, /#11/.test(kind) ? 6 : 5, fifth, alt || /b13/.test(kind) ? 8 : 9, 10];
    } else scale = [0, 2, 4, /#11/.test(kind) ? 6 : 5, fifth, 9, 11];
    const toPitches = (steps) => new Set(steps.map((step) => mod(rootPitch + step)));
    return {
      text,
      steps: { third, fifth, seventh, sixth: sixth ? (/b6/.test(kind) ? 8 : 9) : null },
      kind, minor3, sus, alt, rootOnly, diminished, flat5, sharp5, major7,
      root: rootPitch,
      bass: slash ? pitch(slash[1], slash[2]) : rootPitch,
      fifth: mod(rootPitch + fifth),
      tones: toPitches(tones),
      scale: toPitches([...tones, ...scale])
    };
  }

  // A plain dominant chord going home to a minor chord takes its colour from that minor key.
  const leadsToMinor = (chord, next) => Boolean(next) && chord.steps.seventh === 10 && chord.steps.third === 4 && !chord.alt
    && !/(^|[^b#])(9|13)|#11/.test(chord.kind) && mod(next.root - chord.root) === 5 && next.minor3;
  const inContext = (chord, next) => (leadsToMinor(chord, next)
    ? { ...chord, scale: new Set([...chord.tones, ...[0, 1, 4, 5, 8, 10].map((step) => mod(chord.root + step))]) }
    : chord);

  // A small repeatable random source, so each chorus differs but the same chorus always plays the same line.
  function randomFrom(seed) {
    let value = (seed * 2654435761 + 1013904223) >>> 0;
    return () => {
      value = (value + 0x6d2b79f5) >>> 0;
      let mixed = Math.imul(value ^ (value >>> 15), value | 1);
      mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
      return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
    };
  }

  const leapCost = (from, to) => {
    const size = Math.abs(from - to);
    if (size === 0) return 1.3;
    if (size === 1) return 0.35;
    if (size === 2) return 0;
    if (size <= 4) return 0.75;
    if (size === 6) return 1.1;
    if (size <= 7) return 0.65;
    if (size === 12) return 1.2;
    if (size <= 9) return 1.5;
    return size < 12 ? 2 : 12;
  };

  // Ways a bassist sets up the next chord on the beat before it, as [weight, semitones to the next note].
  const approaches = [[24, [1]], [24, [2]], [22, [5, 7]], [30, [3, 4, 8, 9, 12]]];
  const pickApproach = (random) => {
    let value = random() * 100;
    return approaches.find(([weight]) => (value -= weight) < 0)?.[1] || [2];
  };

  const nearestTo = (pitchClass, target) => {
    let best = null;
    for (let note = LOW; note <= HIGH; note += 1) {
      if (mod(note) === pitchClass && (best === null || Math.abs(note - target) < Math.abs(best - target))) best = note;
    }
    return best;
  };

  // bars: one entry per bar, null for no chord, or an array of chord names: one for the whole bar,
  // or one slot per beat with "" where the chord carries on.
  function buildLine(bars, beatsPerBar, seed = 0) {
    const beats = [];
    bars.forEach((bar) => {
      let chord = null;
      for (let beat = 0; beat < beatsPerBar; beat += 1) {
        const next = bar && parseChord(bar[beat]);
        const changed = Boolean(next) && (!beats.length || beats.at(-1)?.chord?.text !== next.text);
        if (next) chord = next;
        beats.push(chord ? { chord, changed, beat } : null);
      }
    });
    const first = beats.findIndex(Boolean);
    if (first < 0) return beats;
    beats[first].changed = true;
    let following = beats[first].chord;
    for (let index = beats.length - 1; index >= 0; index -= 1) {
      const item = beats[index];
      if (!item) continue;
      const own = item.chord;
      item.chord = inContext(own, following);
      if (item.changed) following = own;
    }

    const random = randomFrom(seed + 1);
    const opening = nearestTo(beats[first].chord.bass, CENTRE);
    // A busy bar can still climb or fall right through, so the wish to turn around differs from bar to bar.
    const turnWish = beats.map(() => 0);
    let wish = 0;
    beats.forEach((item, index) => {
      if (!item || item.beat === 0) wish = random() < 0.35 ? -0.35 : 0.3;
      turnWish[index] = wish;
    });
    const options = beats.map((item, index) => {
      if (!item) return [];
      if (index === first) return [{ note: opening, cost: 0 }];
      const { chord, changed, beat } = item;
      const upcoming = beats[(index + 1) % beats.length];
      const leading = Boolean(upcoming) && !changed && (upcoming.changed || upcoming.beat === 0);
      const wanted = leading ? pickApproach(random) : null;
      const list = [];
      for (let note = LOW; note <= HIGH; note += 1) {
        const pc = mod(note);
        const edge = Math.max(0, Math.abs(note - CENTRE) - 7) * 0.13;
        let cost = null;
        if (changed) cost = pc === chord.bass ? 0 : null;
        else if (beat === 0) cost = pc === chord.bass ? 0.3 : pc === chord.fifth ? 0.4 : chord.tones.has(pc) ? 0.5 : null;
        else if (chord.tones.has(pc)) cost = pc === chord.bass && beat % 2 === 1 ? 0.35 : 0;
        else if (chord.scale.has(pc)) cost = beat % 2 === 0 ? 1.3 : 0.75;
        else if (leading) cost = 0.9; // only useful as a semitone approach, priced below
        if (cost !== null) list.push({ note, cost: cost + edge + random() * 1.1, leading, wanted, outside: !chord.scale.has(pc) });
      }
      return list;
    });

    const moveCost = (from, to) => {
      const size = Math.abs(from.note - to.note);
      let cost = leapCost(from.note, to.note);
      if (from.leading) cost += from.wanted.includes(size) ? -1.1 : 0.35;
      if (from.outside && size !== 1) cost += 8;
      return cost;
    };

    // Shortest path that remembers two notes, so the line can avoid rocking back and forth.
    let layer = new Map([["", { cost: 0, note: null, previous: null, back: null }]]);
    options.forEach((list, index) => {
      if (!list.length) return;
      const next = new Map();
      layer.forEach((path) => {
        list.forEach((option) => {
          let cost = path.cost + option.cost;
          if (path.option) {
            cost += moveCost(path.option, option);
            const before = path.back?.option;
            if (before) {
              if (before.note === option.note) cost += 1.3;
              const firstMove = path.option.note - before.note;
              const secondMove = option.note - path.option.note;
              if (firstMove * secondMove > 0) cost += Math.abs(firstMove + secondMove) > 12 ? 3 : turnWish[index];
              else if (Math.abs(firstMove) >= 5 && Math.abs(secondMove) >= 5) cost += 0.7;
            }
          }
          const key = path.option ? path.option.note * 100 + option.note : option.note;
          const known = next.get(key);
          if (!known || cost < known.cost) next.set(key, { cost, option, back: path.option ? path : null });
        });
      });
      layer = next;
    });

    let best = null;
    layer.forEach((path) => {
      // The last note leads back to the first, so choruses join up.
      const cost = path.cost + (path.option ? moveCost(path.option, { note: opening }) : 0);
      if (!best || cost < best.cost) best = { cost, path };
    });
    const line = Array(beats.length).fill(null);
    let path = best.path;
    for (let index = beats.length - 1; index >= 0 && path; index -= 1) {
      if (!options[index].length) continue;
      line[index] = path.option.note;
      path = path.back;
    }
    return line;
  }

  // How far through the beat an off-beat note falls. Swing is widest at relaxed tempos and evens out when it's fast.
  const offBeat = (bpm, straight) => (straight ? 0.5 : Math.min(0.7, Math.max(0.54, 0.72 - Math.max(0, bpm - 110) * 0.0009)));

  // Turns the line into playing: accents, note lengths, and the short "skip" notes that go between some beats.
  // "chance" is compared with skipChance(bpm) when the beat is played, so tempo changes don't alter the line.
  function addFeel(line, beatsPerBar, seed = 0) {
    const random = randomFrom(seed * 7919 + 17);
    let sinceSkip = 9;
    return line.map((note, index) => {
      if (note === null) return null;
      const beat = index % beatsPerBar;
      const next = line[index + 1] ?? null;
      const swing = [random(), random(), random(), random(), random()];
      const backbeat = beat % 2 === 1;
      const event = { note, velocity: 0.8 + (backbeat ? 0.05 : beat === 0 ? 0.02 : 0) + (swing[0] - 0.5) * 0.12, length: 0.88 + swing[1] * 0.09, skip: null };
      const chance = swing[2] * (backbeat ? 1.7 : 0.8) * (sinceSkip < 2 ? 1.8 : 1);
      if (next !== null && chance < 0.3) {
        let skipNote = note;
        if (swing[3] > 0.62) {
          if (note + 12 <= HIGH - 4 && swing[4] < 0.35) skipNote = note + 12;
          else if (note - 12 >= LOW && swing[4] < 0.7) skipNote = note - 12;
          else skipNote = next;
        }
        event.skip = { note: skipNote, chance, velocity: 0.5 + swing[4] * 0.16 };
        sinceSkip = 0;
      } else sinceSkip += 1;
      return event;
    });
  }
  const skipChance = (bpm) => (bpm < 80 ? 0.12 : bpm <= 170 ? 0.18 : bpm >= 260 ? 0.03 : 0.18 - (bpm - 170) * 0.0017);

  return { parseChord, inContext, leadsToMinor, randomFrom, buildLine, addFeel, offBeat, skipChance, LOW, HIGH };
});
