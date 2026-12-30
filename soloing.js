// Builds a piano solo for one of the band's turns when trading: short written rhythms, with notes fitted to the chords.
// A turn states an idea, leaves space, says it again or answers it, then finishes so the player knows it's their go.
(function attachSoloing(root, factory) {
  const walking = typeof module !== "undefined" && module.exports ? require("./walking.js") : root.FormClickWalking;
  const api = factory(walking);
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.FormClickSoloing = api;
})(typeof globalThis !== "undefined" ? globalThis : this, ({ parseChord, inContext, randomFrom, offBeat }) => {
  const LOW = 58; // the B flat below middle C
  const HIGH = 78;
  const CENTRE = 69;
  const mod = (value) => ((value % 12) + 12) % 12;

  // Each note is its beat ("3", "3&" for the off-beat, "3t" and "3T" for the triplet), then which way it moves:
  // + up, - down, = the same note, ^ a leap up, v a leap down, * anywhere. After that, ! leans on it, ~ holds it
  // and . keeps it short. Beats 5 to 8 are the second bar, and 9 is the first beat of the player's turn.
  // The number in front is how busy it is, so fast tunes get the simpler ones.
  const ideas = [ // one bar, said twice
    [2, "1&* 2+ 2&-!"],
    [1, "1*! 2&-."],
    [2, "2&* 3+ 3&-~"],
    [3, "1* 1t+ 1T+ 2^! 2&-"],
    [1, "1&*. 2&=. 3^~"],
    [2, "1* 1&+ 2- 2&-!."],
    [1, "2*~ 3&-!."],
    [2, "1&^ 2- 2&- 3&+."]
  ];
  const openings = [ // two bars, ending in a gap
    [1, "1*! 2&-~ 4&+ 5&-. 6-~"],
    [2, "2&* 3+ 3&+ 4+ 4&-!~"],
    [1, "1&* 2&=. 3&=! 4&^~ 6-"],
    [2, "3* 3&+ 4+ 4&- 5-! 5&- 6v~"],
    [3, "2* 3+ 3t+ 3T+ 4^! 4&- 5-~"],
    [2, "1* 1&+ 2&-! 3&-~ 5&+ 6-~"],
    [1, "1&* 2&+ 3&+! 4&-~ 6&-."],
    [2, "1&^ 2- 2&- 3- 3&- 4- 4&+ 5-~"],
    [1, "2*~ 4&+!~ 6&-."],
    [3, "1&* 2+ 2t+ 2T- 3- 3&^! 4&-~ 6-."]
  ];
  const closings = [ // two bars that finish
    [3, "1&* 2+ 2&+ 3+ 3&- 4- 4&- 5- 5&- 6v 6&+ 7-!~"],
    [2, "1* 1&+ 2&-! 3&- 4- 4&- 5-~ 7&+. 9-!"],
    [2, "2&* 3+ 3&+ 4&^! 5&- 6- 6&- 7-~"],
    [1, "1&* 2&- 3&+! 4&-~ 6* 6&- 7&+. 9-!"],
    [3, "2* 2t+ 2T+ 3^! 3&- 4- 4&- 5- 5&+ 6&-!."],
    [3, "1&* 2- 2&- 3- 3&^ 4- 4&- 5- 6&+! 7&-."],
    [1, "1&*~ 3-. 4&^!~ 6&- 7-~"],
    [1, "1*~ 2&- 4&-~ 6+ 6&-!."],
    [2, "2* 2&+ 3- 3&- 4&^! 5&- 6&- 7&-!."]
  ];
  const questions = [ // two bars that lean forward, for the middle of a longer solo
    [2, "1&* 2+ 2&- 3&-~ 5&+ 6^!~"],
    [2, "2* 2&+ 3&-! 4&-~ 6&+ 7+~"],
    [1, "1&* 2&+ 4&-~ 6+!~"],
    [3, "1&* 2+ 2&+ 3- 3&- 4- 4&+ 5+ 5&^!~"],
    [1, "2*. 3&=. 4&^!~ 6&-."]
  ];
  const pairs = [ // a whole two-bar turn
    [2, "1&* 2+ 2&- 3&+! 4&-~ 6&+ 7-!."],
    [2, "2&* 3+ 3&+ 4- 4&-! 5&- 6-~"],
    [1, "1*! 2&-~ 4&+! 5&-. 6&-."],
    [1, "1&*. 2&=. 3&^!~ 5&- 6-~"],
    [3, "1&* 2- 2&- 3- 3&^! 4- 4&- 5- 5&- 6+!~"],
    [3, "2* 2t+ 2T+ 3^! 3&- 4&-~ 6&-!."]
  ];

  const parse = (text, shift = 0) => text.split(" ").map((token) => {
    const [, beat, part, move, marks] = /^(\d)([&tT]?)([-+=^v*])([!~.]*)$/.exec(token);
    return { beat: Number(beat) - 1 + shift, part, move, accent: marks.includes("!"), held: marks.includes("~"), short: marks.includes(".") };
  });

  // Swing makes the off-beat late, so this is only for lengths and gaps. The exact time is worked out as it plays.
  const place = ({ beat, part }) => beat + (part === "&" ? 0.62 : part === "t" ? 0.333 : part === "T" ? 0.667 : 0);

  // Works through a list in a shuffled order, so nothing comes round again until the rest have been heard.
  function deal(list, busiest, seed, at) {
    const fits = list.filter(([busy]) => busy <= busiest);
    const random = randomFrom(seed);
    for (let index = fits.length - 1; index > 0; index -= 1) {
      const other = Math.floor(random() * (index + 1));
      [fits[index], fits[other]] = [fits[other], fits[index]];
    }
    return fits[at % fits.length][1];
  }

  // The rhythm of a turn. Turns go in pairs: the second starts from the first one's idea and ends its own way.
  function buildRhythm(bars, busiest, seed, turn, random) {
    const pick = (list, not) => {
      const fits = list.filter(([busy, text]) => busy <= busiest && text !== not);
      return fits[Math.floor(random() * fits.length)][1];
    };
    const pair = Math.floor(turn / 2);
    if (bars === 1) return parse(deal(ideas, busiest, seed * 7 + 1, turn));
    if (bars === 2) return parse(deal(pairs, busiest, seed * 7 + 2, turn));
    const idea = deal([...ideas, ...openings], busiest, seed * 7 + 3, pair);
    const twice = ideas.some(([, text]) => text === idea);
    const start = (at) => (twice ? [...parse(idea, at), ...parse(idea, at + 4)] : parse(idea, at));
    const notes = [];
    let bar = 0;
    let last = "";
    while (bars - bar >= 4) {
      const at = bar * 4;
      // Every four bars comes back to the idea, or in a long solo moves on to a new one every eight.
      if (bar && bar % 8 === 0 && bars > 12) {
        const fresh = pick(openings, idea);
        notes.push(...parse(fresh, at));
      } else notes.push(...start(at));
      const isLast = bars - bar < 8 && bars - bar - 4 < 2;
      last = isLast ? deal(closings, busiest, seed * 7 + 4, turn) : pick(questions, last);
      notes.push(...parse(last, at + 8));
      bar += 4;
    }
    if (bars - bar >= 2) notes.push(...parse(pick(pairs), bar * 4));
    return notes;
  }

  // chords holds one name per beat ("" carries on), from the turn's first beat to the beat after it ends.
  // Returns notes in order: { beat, part, note, length (beats), velocity, grace }, or null where a solo wouldn't fit.
  function buildSolo(chords, { turn = 0, seed = 1, bpm = 140, straight = false } = {}) {
    const total = chords.length - 1;
    const bars = total / 4;
    if (!Number.isInteger(bars) || bars < 1) return null;
    const own = [];
    for (const name of chords) {
      const chord = name ? parseChord(name) : own.at(-1);
      if (!chord || chord.rootOnly) return null;
      own.push(chord.text === own.at(-1)?.text ? own.at(-1) : chord);
    }
    const nextChange = (beat) => own.slice(beat).find((chord) => chord !== own[beat]);
    const lastChange = (beat) => own.slice(0, beat).reverse().find((chord) => chord !== own[beat]);
    const harmony = own.map((chord, beat) => ({ chord: inContext(chord, nextChange(beat)), near: [lastChange(beat), nextChange(beat)].filter(Boolean) }));

    const random = randomFrom(seed * 977 + turn * 53 + 11);
    const busiest = bpm >= 230 ? 1 : bpm >= 185 ? 2 : 3;
    let notes = buildRhythm(bars, busiest, seed, turn, random);
    if (straight) notes = notes.map((note) => (note.part === "t" ? { ...note, part: "&" } : note)).filter((note) => note.part !== "T");

    notes.forEach((note, index) => {
      const gap = (notes[index + 1] ? place(notes[index + 1]) : total + 1.5) - place(note);
      note.gap = gap;
      note.length = note.short ? Math.min(gap * 0.7, 0.3) : note.held ? Math.min(gap * 0.95, 2.2) : gap <= 0.7 ? gap * 0.98 : Math.min(gap * 0.8, 0.7);
      note.rests = gap >= 1.2; // nothing follows straight away, so this note is left hanging in the air
      // A note pushed ahead of a chord change already belongs to the new chord.
      const pushes = note.part === "&" && (note.length > 0.45 || note.rests) && note.beat + 1 < harmony.length;
      note.harmony = harmony[Math.min(harmony.length - 1, note.beat + (pushes ? 1 : 0))];
    });

    fitNotes(notes, bars, random);

    return notes.map((note, index) => {
      const lean = note.accent ? 0.15 : 0;
      const inside = !note.accent && !note.rests && note.part === "" ? -0.05 : 0;
      const high = (note.note - CENTRE) * 0.006;
      const velocity = Math.min(0.98, Math.max(0.5, 0.72 + lean + inside + high + (random() - 0.5) * 0.09));
      // Now and then a finger slides into a leaned-on note from the key below.
      const roomBefore = index === 0 || notes[index - 1].gap > 0.55;
      const grace = note.accent && note.length > 0.4 && roomBefore && bpm < 210 && random() < 0.3 ? note.note - 1 : null;
      return { beat: note.beat, part: note.part, note: note.note, length: note.length, velocity, grace, drift: (random() - 0.5) * 0.012 };
    });
  }

  const intervalCost = (size) => [1.6, 0, 0, 0.35, 0.45, 0.9, 1.8, 1.3, 2, 2.4][size] ?? 2.6 + (size - 9) * 0.8;

  // Chooses the smoothest set of notes that follows the shape of the rhythm and lands on notes of the chords.
  function fitNotes(notes, bars, random) {
    const lift = (note) => (bars > 8 ? Math.sin((note.beat / (bars * 4)) * Math.PI * 0.85) * 4 - 1 : 0); // long solos climb, then settle
    const options = notes.map((note, index) => {
      const { chord, near } = note.harmony;
      const exposed = note.rests || note.length > 0.8;
      const onBeat = note.part === "";
      const isEnd = index === notes.length - 1;
      const list = [];
      for (let pitch = LOW; pitch <= HIGH; pitch += 1) {
        const pc = mod(pitch);
        const step = mod(pc - chord.root);
        const isTone = chord.tones.has(pc);
        const isNinth = step === 2 && chord.scale.has(pc) && near.every((other) => other.scale.has(pc));
        const clashes = step === 5 && !chord.minor3 && !chord.sus; // the fourth against a major third
        let cost;
        let outside = false;
        if (isTone) cost = step === 0 ? 0.35 : step === chord.steps.third || step === chord.steps.seventh ? -0.25 : 0;
        else if (exposed) {
          if (!isNinth) continue;
          cost = isEnd ? 1.2 : 0.3;
        } else if (chord.scale.has(pc) && !clashes) cost = (onBeat ? 0.65 : 0) + (near.length && !near.some((other) => other.scale.has(pc)) ? 0.8 : 0);
        else {
          cost = (onBeat ? 1.5 : 0.8) + (note.accent ? 1.5 : 0);
          outside = true;
        }
        if (isEnd && step === 0) cost -= 0.5;
        const centre = CENTRE + lift(note);
        cost += Math.max(0, Math.abs(pitch - centre) - 5) * 0.16 + random() * 0.7;
        list.push({ pitch, cost, outside });
      }
      return list;
    });

    // The step out of note "from" into note "to". Direction comes from the written shape.
    const moveCost = (from, to, at) => {
      const { move } = notes[at];
      const size = to.pitch - from.pitch;
      const reach = Math.abs(size);
      if (from.outside && reach !== 1) return Infinity; // a note from outside the chord has to resolve
      const rested = notes[at - 1].rests;
      if (move === "*") return Math.max(0, reach - 7) * 0.4;
      if (move === "=") return size === 0 ? 0 : 4 + reach;
      if (reach > 9) return 12 + reach;
      const wrong = (move === "+" || move === "^") ? size <= 0 : size >= 0;
      const leap = move === "^" || move === "v";
      return (wrong ? 3.5 : 0) + (leap ? (reach < 3 ? 1.5 : reach > 8 ? 2 : 0) : intervalCost(reach) * (rested ? 0.6 : 1));
    };

    let layer = new Map([["", { cost: 0, option: null, back: null }]]);
    options.forEach((list, at) => {
      const next = new Map();
      layer.forEach((path) => {
        list.forEach((option) => {
          let cost = path.cost + option.cost;
          if (path.option) {
            cost += moveCost(path.option, option, at);
            const before = path.back?.option;
            if (before && !notes[at - 1].rests) {
              const first = path.option.pitch - before.pitch;
              const second = option.pitch - path.option.pitch;
              if (Math.abs(first) > 4 && first * second > 0) cost += Math.abs(second) > 2 ? 2.2 : 0.6; // turn back after a leap
              if (before.pitch === option.pitch && first) cost += 0.7; // no rocking between two notes
            }
          }
          if (cost === Infinity) return;
          const key = path.option ? path.option.pitch * 100 + option.pitch : option.pitch;
          const known = next.get(key);
          if (!known || cost < known.cost) next.set(key, { cost, option, back: path.option ? path : null });
        });
      });
      layer = next;
    });
    let best = null;
    layer.forEach((path) => { if (!path.option.outside && (!best || path.cost < best.cost)) best = path; });
    for (let at = notes.length - 1; at >= 0; at -= 1) {
      notes[at].note = best.option.pitch;
      best = best.back;
    }
  }

  // When a note sounds, in beats after its own beat. Soloists sit a touch behind on the beat and swing less than the ride.
  function noteOffset(note, bpm, straight) {
    const late = Math.min(0.08, (0.028 * bpm) / 60) * (straight || bpm > 220 ? 0.5 : 1);
    const inBeat = note.part === "&" ? offBeat(bpm, straight) : note.part === "t" ? 1 / 3 + late : note.part === "T" ? 2 / 3 + late / 2 : late;
    return Math.max(0, inBeat + (note.drift * bpm) / 60);
  }

  // The left hand stays out of the way: only in the gaps, and always below the solo.
  function thinComping(notes, beat, half, chord) {
    const at = beat + (half ? 0.62 : 0);
    if (notes.some((note) => Math.abs(place(note) - at) < 0.55)) return null;
    const near = notes.reduce((best, note) => (Math.abs(place(note) - at) < Math.abs(place(best) - at) ? note : best), notes[0]);
    const kept = chord.filter((pitch) => pitch < near.note - 2 && pitch <= 65).slice(0, 3);
    return kept.length > 1 ? kept : null;
  }

  return { buildSolo, noteOffset, thinComping, place, LOW, HIGH, rhythms: { ideas, openings, closings, questions, pairs } };
});
