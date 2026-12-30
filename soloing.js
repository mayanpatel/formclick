// Makes up solos for the band's turns when trading. Each style has its own small ideas and its own way of using them,
// taken from how a well-known player solos. A turn is planned to fit its length: two bars hold one idea, four state it and
// finish, eight have room to repeat it, build on it and come home, and a chorus moves through several.
(function attachSoloing(root, factory) {
  const walking = typeof module !== "undefined" && module.exports ? require("./walking.js") : root.FormClickWalking;
  const api = factory(walking);
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.FormClickSoloing = api;
})(typeof globalThis !== "undefined" ? globalThis : this, ({ parseChord, inContext, randomFrom, offBeat }) => {
  const mod = (value) => ((value % 12) + 12) % 12;

  // Everything is written in blocks of two bars. Each note is its beat ("3", "3&" for the off-beat, "3t" and "3T" for the
  // triplet), then which way it moves: + up, - down, = the same note, ^ a leap up, v a leap down, * anywhere.
  // After that, ! leans on it, ~ holds it, . keeps it short, g slides into it and d adds a note below.
  // The beat after the block is the first beat of the player's turn, where a last note may land.
  const styles = [
    {
      id: "kelly", instrument: "piano", name: "Bluesy", player: "Wynton Kelly",
      low: 58, high: 78, centre: 69, outside: 0, blue: true, slide: 0.45, touch: 1, late: 0.018,
      4: {
        short: ["1&* 2+ 2&-!", "1*! 2&-.", "2&* 3+ 3&-~", "1* 1t+ 1T+ 2^! 2&-", "1&*. 2&=. 3^~", "1* 1&+ 2- 2&-!."],
        ideas: ["1&* 2+ 2&^! 3&^g~ 5- 5&- 6-.", "2&* 3- 3t+ 3T+ 4+ 4&+! 5&-~", "1*! 1&- 2- 2&+ 3&+~", "3* 3&+ 4+ 4&+! 5- 5&-~", "1* 1&+ 2&-!~ 4+ 4&-~", "1&*. 2&=. 3&=! 4&^g~ 6-"],
        lifts: ["1*! 1t- 1T- 2- 2&- 3- 3&- 4+~ 5&* 6+ 6&+ 7+ 7&+!", "1* 1t+ 1T+ 2+! 2&+ 3+ 3&+ 4+ 4&- 5- 5&+ 6&^!d~", "2&* 3+ 3&+ 4- 4t+ 4T+ 5^! 5&- 6- 6&- 7&-~", "1*! 1&= 2&- 3^! 3&= 4&- 5-~ 7* 7&+"],
        ends: ["1*d! 1&^ 2- 2&-~ 4- 4&+ 5+ 5&- 6&- 7-. 7&^!.", "1&* 2- 2&- 3- 3&- 4- 4&+ 5-! 5&- 6&-. 7-.", "1*! 1t- 1T- 2- 2&- 3&- 4-~ 6&^. 7-!.", "2* 2&+ 3&^g~ 5- 5&- 6- 6&-!.", "1&* 2+ 2&-! 3&- 4- 4&- 5&- 9-!."]
      }
    },
    {
      id: "evans", instrument: "piano", name: "Singing", player: "Bill Evans",
      low: 60, high: 78, centre: 70, outside: 0.5, displaces: true, touch: 0.88, late: 0.012,
      4: {
        short: ["2* 2&+ 3+~", "1&* 2+ 2&^!~", "1* 1&- 2^~", "2&* 3- 3&^~"],
        ideas: ["2* 2&+ 3+~ 5&- 6-~", "1&* 2+ 2&+! 4- 4&-~", "1* 1&+ 2^~ 4- 4&+ 5-~", "2&* 3- 3&^~ 5&-~", "1&* 2&+ 3&+~ 5- 5&-~"],
        lifts: ["1*! 1&- 2- 2&^! 3- 3&- 4^! 4&- 5- 5&^!~", "1*d! 2&+d 4+d! 5&-d 7+d~", "1* 1&+ 2+ 2&+ 3+ 3&+ 4+ 4&+! 5- 5&- 6- 6&-~", "2&* 3+ 3t+ 3T+ 4+! 4&- 5- 5&+ 6-~"],
        ends: ["1&* 2- 2&+ 3&-~ 5- 5&- 6&-~", "2* 2&+ 3+! 3&- 4- 4&- 5-~", "1* 1&+ 2+ 3- 3&- 4&-d~", "2&* 3&-~ 5- 6-d~"]
      }
    },
    {
      id: "chambers", instrument: "bass", name: "Running lines", player: "Paul Chambers",
      low: 33, high: 57, centre: 45, outside: -0.35, touch: 1, late: 0.01, endsLow: true,
      4: {
        short: ["1&* 2^ 2&+ 3+! 3&-", "1* 1&+ 2- 2&-!", "1*! 1&- 2- 2&+", "2&* 3+ 3&+! 4-"],
        ideas: ["1&* 2^ 2&+ 3+! 3&- 4- 4&- 5- 5&- 6+ 6&+ 7+!", "1*! 1&- 2- 2&-~ 4^ 4&- 5- 5&+ 6+~", "1* 1&+ 2&+!~ 4- 4&+ 5+! 5&- 6- 6&-", "1&* 2+ 2&+ 3+ 3&^! 4- 4&- 5-~", "2* 2&- 3- 3&+ 4+ 4&+ 5+! 5&-."],
        lifts: ["1* 1&+ 2+ 2&+ 3^! 3&- 4- 4&- 5- 5&- 6- 6&+ 7+ 7&+ 8+ 8&-", "1* 1t+ 1T+ 2^! 2&- 3- 3&- 4- 4&+ 5+ 5&+ 6- 6&- 7-~", "1*! 1&- 2- 2&- 3- 3&+ 4+ 4&+ 5+! 5&+ 6- 6&- 7- 7&+ 8+ 8&+"],
        ends: ["1*! 1&+ 2&- 3- 3&+ 4+ 4&- 5- 5&- 6&v!~", "1&* 2- 2&- 3+ 3&- 4- 4&- 5-! 6&v~", "1* 1&+ 2- 2&- 3- 3&- 4- 4&- 5-~ 6&-!."]
      }
    },
    {
      id: "haden", instrument: "bass", name: "Simple song", player: "Charlie Haden",
      low: 29, high: 50, centre: 40, outside: 6, plain: true, touch: 0.95, late: 0.026, vibrato: true, endsLow: true,
      4: {
        short: ["1*~ 3+ 4-", "1* 2+ 3+~", "1*~ 2&- 3+~"],
        ideas: ["1*!~ 2&+ 3+~ 4&+ 5+!~ 7- 8-", "1*~ 3+ 4- 5-~ 7+", "1*~ 2&- 3+!~ 5- 6- 7-~", "2* 3+ 4+ 5+!~ 7-~"],
        lifts: ["1*~ 2&- 3+!~ 4- 4&- 5+~ 6&- 7+!~", "1* 2+ 3^!~ 5- 6- 7- 8-", "1*~ 2- 2&- 3+ 4- 5-~ 7^!~"],
        ends: ["1*~ 3- 4- 5-!d~", "1* 2- 3-~ 5-!d~", "1*~ 2&- 3-~ 5v!d~"]
      },
      3: {
        short: ["1*~ 3+", "1* 2+ 3-"],
        ideas: ["1*~ 3+ 4+!~ 6-", "1* 2+ 3- 4-~", "1*~ 2&- 3+ 4+~"],
        lifts: ["1* 2+ 3+ 4^!~ 6-", "1*~ 3- 4+!~ 5&- 6-"],
        ends: ["1*~ 3- 4-!d~", "1* 2- 3- 4v!d~"]
      }
    }
  ];
  const waltz = {
    short: ["2* 2&+ 3+~", "1* 1&+ 2^~", "1*! 2- 2&-"],
    ideas: ["2* 2&+ 3+~ 5&- 6-~", "1* 1&+ 2^~ 4&- 5- 5&-", "1&* 2+ 2&+ 3&-!~ 5-", "1*! 2- 2&- 3- 4-~", "3* 3&^ 4+!~ 6- 6&-"],
    lifts: ["1* 1&- 2+! 3- 3&- 4+! 5- 5&+ 6+!", "1*d! 2&-d 4+d! 5&-d", "1* 1&+ 2+ 2&+ 3+! 3&- 4- 4&- 5- 5&-~", "1&* 2+ 2&+ 3^! 3&- 4- 4&- 5-~"],
    ends: ["1* 1&+ 2- 2&- 3- 3&- 4- 5-~", "1&* 2- 3- 3&+ 4-!~", "1* 2- 2&- 3-. 5-!~"]
  };

  // Drums: S snare, X rim click, H high tom, L low tom, K bass drum, C crash, and small letters are soft.
  // One bar each. An idea is a call and, for some, the answer that belongs to it.
  const drumStyles = [
    {
      id: "philly", instrument: "drums", name: "Snare talk", player: "Philly Joe Jones", shifts: true, late: 0.004,
      4: {
        calls: ["1/S 1&/s 2/s 2&/S 3/K 3&/S 4&/K", "1&/S 2/s 2&/S 3&/K 4/S 4&/s", "1/S 1t/s 1T/s 2/K 2&/S 3&/S 4/K", "1/K 1&/S 2/s 2&/s 3/S 3&/K 4&/S", "1/X 1&/s 2/s 2&/X 3&/K 4/X", "1/S 1&/S 2&/K 3/s 3&/s 4/S 4&/K"],
        tails: ["3/S 3&/s 4/s 4&/S", "3/K 3&/S 4/S", "3/S 3t/s 3T/s 4/K 4&/S", "3&/S 4/K 4&/S", "3/K 3&/S 4/s 4&/S"],
        bridges: ["1/S 1t/s 1T/s 2/s 2t/S 2T/s 3/s 3t/s 3T/S 4/K 4&/S", "1/S 1&/s 2/S 2&/K 3/S 3&/s 4/S 4&/K", "1&/S 2&/S 3&/S 4&/S+K"],
        ends: ["1/S 1t/s 1T/s 2/S 2t/s 2T/K 3/X+S 3&/K 4&/C+K", "1/S 1&/S 2&/S 3/K 3&/S 4/S 4&/C+K", "1/S 2/S 3/S 3t/H 3T/H 4/L 4t/L 4T/K+C", "1/s 1&/S 2/K 2&/S 3/S 3&/K 4/S+K."]
      },
      3: {
        calls: ["1/S 1&/s 2/K 2&/S 3/s 3&/S", "1/S 1t/s 1T/s 2/S 3/K 3&/S", "1&/S 2/K 2&/S 3/S"],
        tails: ["3/K 3&/S", "3/S 3&/K", "3/S"],
        bridges: ["1/S 1t/s 1T/s 2/s 2t/S 2T/s 3/K 3&/S", "1/S 1&/K 2/S 2&/K 3/S 3&/K"],
        ends: ["1/S 1t/s 1T/s 2/S 2&/K 3/S 3&/C+K", "1/S 2/S 2&/K 3/C+K"]
      }
    },
    {
      id: "roach", instrument: "drums", name: "Melodic", player: "Max Roach", late: 0.004,
      4: {
        calls: ["1/S 1&/S 2&/H 3/H 3&/L", "1/S 2/S 2&/H 3&/L 4/L", "1&/S 2/S 3/H 3&/H 4/L", "1/S 1&/H 2/S 3/L 3&/L", "1/H 1&/H 2&/S 3&/H 4/L"],
        answers: ["1/S 1&/S 2&/K 3/K", "1/S 2&/K 3/K", "2/L 2&/K 3&/K", "1/S 1&/H 2/L 3/K 3&/K"],
        bridges: ["1/H 1t/h 1T/h 2/L 2t/l 2T/l 3/H 3t/h 3T/h 4/L", "1/S 1t/s 1T/s 2/H 2t/h 2T/h 3/L 3t/l 3T/l 4/S 4&/K", "1/S 1&/s 2/H 2&/s 3/L 3&/s 4/K 4&/K", "1/L 1t/l 1T/l 2/L 2&/H 3/H 3t/h 3T/h 4/S"],
        ends: ["1/S 1&/S 2&/K 3/K+C", "1/S 1&/H 2/L 2&/K 3/K+C", "2/S 2&/S 3/K+C"]
      },
      3: {
        calls: ["1/S 1&/S 2/H 3/L", "1/S 2/H 2&/H 3/L", "1/S 2&/H 3/L"],
        answers: ["1/S 2/K 3/K", "1/S 1&/S 3/K", "2/K 2&/K"],
        bridges: ["1/H 1t/h 1T/h 2/H 2&/L 3/L", "1/S 1t/s 1T/s 2/H 2t/h 2T/h 3/L"],
        ends: ["1/S 2/K 2&/K 3/K+C", "1/S 1&/H 2/L 3/K+C"]
      }
    }
  ];
  const drumNames = { S: "snare", X: "cross", H: "htom", L: "ltom", K: "kick", C: "crash" };

  const place = ({ beat, part }) => beat + (part === "&" ? 0.62 : part === "t" ? 0.333 : part === "T" ? 0.667 : 0);
  const parse = (text) => text.split(" ").map((token) => {
    const [, beat, part, move, marks] = /^(\d)([&tT]?)([-+=^v*])([!~.gd]*)$/.exec(token);
    const has = (mark) => marks.includes(mark);
    return { beat: Number(beat) - 1, part, move, accent: has("!") || has("g"), held: has("~"), short: has("."), slide: has("g"), double: has("d") };
  });
  const parseDrums = (text) => text.split(" ").map((token) => {
    const [, beat, part, what] = /^(\d)([&tT]?)\/([A-Za-z+]+)\.?$/.exec(token);
    return { beat: Number(beat) - 1, part, hits: what.split("+").map((name) => ({ drum: drumNames[name.toUpperCase()], loud: name === name.toUpperCase() })) };
  });
  const moveBy = (notes, beats) => notes.map((note) => ({ ...note, beat: note.beat + beats }));

  // Works through a list in a shuffled order, so nothing comes round again until the rest have been heard.
  function deal(list, seed, at) {
    const order = [...list];
    const random = randomFrom(seed);
    for (let index = order.length - 1; index > 0; index -= 1) {
      const other = Math.floor(random() * (index + 1));
      [order[index], order[other]] = [order[other], order[index]];
    }
    return order[at % order.length];
  }

  // What each two-bar block of the turn is for. "theme" counts the ideas used, and the last chapter returns to the first.
  function planTurn(blocks) {
    const as = (theme, ...roles) => roles.map((role) => ({ role, theme }));
    if (blocks <= 1) return as(0, "whole");
    if (blocks === 2) return as(0, "state", "end");
    if (blocks === 3) return as(0, "state", "repeat", "end");
    if (blocks === 4) return as(0, "state", "repeat", "lift", "end");
    if (blocks === 5) return as(0, "state", "repeat", "lift", "peak", "end");
    if (blocks === 6) return [...as(0, "state", "reply", "repeat", "reply"), ...as(0, "lift", "end")]; // like the words of a blues: say it, say it again, answer it
    if (blocks === 7) return [...as(0, "state", "repeat", "reply"), ...as(1, "state", "lift", "peak", "end")];
    const plan = [];
    const chapters = Math.floor(blocks / 4);
    for (let chapter = 0; chapter < chapters; chapter += 1) {
      const isLast = chapter === chapters - 1;
      const theme = isLast && chapters > 2 ? 0 : chapter;
      if (isLast) plan.push(...as(theme, "state", "repeat", "peak", "end"));
      else plan.push(...as(theme, "state", "repeat", chapter ? "lift" : "reply", chapter ? "reply" : "lift"));
    }
    while (plan.length < blocks) plan.splice(plan.length - 2, 0, ...as(0, "reply"));
    return plan;
  }
  const height = { whole: 0, state: 0, repeat: 0, reply: -1, lift: 2.5, peak: 4, end: 0 };

  // ---- Changing an idea without losing it ----
  // Each kept note remembers which note of the idea it was, so its pitch can stay as close as the new chord allows.
  const remember = (notes) => notes.map((note, index) => ({ ...note, from: index }));
  const flip = { "+": "-", "-": "+", "^": "v", v: "^", "=": "+", "*": "*" };
  function changeEnd(notes) {
    const keep = Math.max(1, Math.ceil(notes.length * 0.6));
    return notes.map((note, index) => (index < keep ? note : { ...note, move: flip[note.move], from: undefined }));
  }
  function displace(notes, beats, room) {
    const by = [1, -1, 2].find((step) => notes[0].beat + step >= 0 && notes.at(-1).beat + step < room);
    return by && beats ? moveBy(notes, by) : notes;
  }
  // Fills a gap inside the idea with a quick run up to the next note.
  function decorate(notes) {
    const at = notes.findIndex((note, index) => note.part === "" && notes[index + 1] && notes[index + 1].part !== "t" && place(notes[index + 1]) - place(note) >= 0.6);
    if (at < 0) return notes;
    const { beat } = notes[at];
    const extra = [{ beat, part: "t", move: "+" }, { beat, part: "T", move: "+" }];
    const next = notes[at + 1];
    const crowded = next.beat === beat; // the off-beat gives way to the triplet
    return [...notes.slice(0, at), { ...notes[at], held: false, short: false }, ...extra, ...notes.slice(at + (crowded ? 2 : 1))];
  }

  // Fast tempos need fewer notes and straight tunes have no triplets.
  function thin(notes, bpm, straight, limit) {
    let kept = notes;
    if (straight) {
      kept = kept.filter((note) => note.part !== "T").map((note) => (note.part === "t" ? { ...note, part: "&" } : note));
      kept = kept.filter((note, index) => !index || place(note) - place(kept[index - 1]) > 0.1);
    } else if (bpm > limit - 45) kept = kept.filter((note) => note.part !== "t" && note.part !== "T");
    if (bpm > limit) {
      let since = 0;
      kept = kept.filter((note, index) => {
        const next = kept[index + 1];
        const tight = index > 0 && next && place(next) - place(kept[index - 1]) < 1.3;
        since += 1;
        if (tight && !note.accent && !note.held && since > 1) { since = 0; return false; }
        return true;
      });
    }
    return kept;
  }

  function buildSolo({ style: id, bars, beatsPerBar = 4, chords = [], turn = 0, seed = 1, bpm = 140, straight = false }) {
    const drums = drumStyles.find((style) => style.id === id);
    const style = drums || styles.find((item) => item.id === id);
    const words = style?.[beatsPerBar] || (style && !drums && beatsPerBar === 3 ? waltz : null);
    if (!words || !Number.isInteger(bars) || bars < 1) return null;
    const random = randomFrom(seed * 977 + turn * 53 + 11);
    const shared = { style, words, bars, beatsPerBar, turn, seed, bpm, straight, random };
    return drums ? buildDrumSolo(shared) : buildLine(shared, chords);
  }

  // ---- Piano and bass ----
  function buildLine({ style, words, bars, beatsPerBar, turn, seed, bpm, straight, random }, chords) {
    const total = bars * beatsPerBar;
    const own = [];
    for (let beat = 0; beat <= total; beat += 1) {
      const chord = chords[beat] ? parseChord(chords[beat]) : own.at(-1);
      if (!chord || chord.rootOnly) return null;
      own.push(chord.text === own.at(-1)?.text ? own.at(-1) : chord);
    }
    const nextChange = (beat) => own.slice(beat).find((chord) => chord !== own[beat]);
    const lastChange = (beat) => own.slice(0, beat).reverse().find((chord) => chord !== own[beat]);
    const harmony = own.map((chord, beat) => ({ chord: inContext(chord, nextChange(beat)), near: [lastChange(beat), nextChange(beat)].filter(Boolean) }));

    const size = beatsPerBar * 2;
    const pair = Math.floor(turn / 2);
    const answering = turn % 2 === 1; // turns go in pairs: the second starts from the first one's idea
    const spare = bars % 2; // an odd bar is left as a breath before the finish
    const plan = planTurn(Math.floor(bars / 2));
    if (bars === 1) plan.length = 0;
    const themes = new Map();
    const themeOf = (number, isShort) => {
      if (!themes.has(number)) {
        const text = isShort ? deal(words.short, seed * 7 + 3, pair + number) : deal(words.ideas, seed * 7 + 5, pair + number);
        const once = parse(text);
        // In a short turn a one-bar idea is said twice, so it still gets its repeat.
        themes.set(number, { notes: remember(once), once: isShort, pitches: [] });
      }
      return themes.get(number);
    };

    const notes = [];
    const write = (block, at, { role, theme, last }) => {
      block = thin(block, bpm, straight, style.instrument === "bass" ? 215 : 235);
      const ready = moveBy(block, at).map((note) => ({ ...note, role, theme }));
      finishLengths(ready, last ? total + 1.5 : at + size + (role === "lift" || role === "peak" ? 0 : 1), harmony, beatsPerBar * 0.65);
      fitNotes(ready, style, notes, random, { lift: height[role] * (bars > 4 ? 1 : 0.5), last });
      if (theme && !theme.pitches.length) ready.forEach((note) => { if (note.from !== undefined) theme.pitches[note.from] = note.pitch; });
      notes.push(...ready);
    };

    if (bars === 1) write(remember(parse(deal(words.short, seed * 7 + 3, turn))), 0, { role: "whole", last: true });
    plan.forEach(({ role, theme: number }, index) => {
      const last = index === plan.length - 1;
      const at = index * size + (last ? spare * beatsPerBar : 0);
      const isShort = bars <= 4 && deal([true, true, false], seed * 7 + 9, pair) && words.short.length > 0;
      const theme = themeOf(number, isShort);
      const again = (list) => (theme.once ? [...list, ...moveBy(changeEnd(list), beatsPerBar)] : list);
      let block;
      if (role === "whole") {
        // Two bars: say the idea once and close it, or play one short phrase that finishes.
        block = theme.once ? [...theme.notes, ...moveBy(closeOff(answering ? changeEnd(theme.notes) : theme.notes), beatsPerBar)] : parse(deal(words.ends, seed * 7 + 4, turn));
      } else if (role === "state") block = again(answering ? changeEnd(theme.notes) : theme.notes);
      else if (role === "repeat") {
        block = theme.notes;
        if (style.displaces) block = displace(block, 1, size);
        else if (!style.plain && random() < 0.5) block = decorate(block);
        block = again(changeEnd(block));
      } else if (role === "reply") {
        // A few quiet words, then space.
        block = moveBy(parse(deal(words.short, seed * 7 + 6, turn + index)), random() < 0.5 && !style.plain ? beatsPerBar : 0);
      } else if (role === "lift" || role === "peak") block = parse(deal(words.lifts, seed * 7 + 8, turn + index));
      else block = parse(deal(words.ends, seed * 7 + 4, turn));
      write(block, at, { role, theme: block.some((note) => note.from !== undefined) ? theme : null, last });
    });

    // One line at a time: a held note stops when the next idea begins.
    notes.slice(1).forEach((note, index) => {
      notes[index].length = Math.min(notes[index].length, (place(note) - place(notes[index])) * 0.98);
    });
    return notes.map((note, index) => {
      const lean = note.accent ? 0.15 : 0;
      const inside = !note.accent && note.gap < 1 && note.part === "" ? -0.05 : 0;
      const push = { lift: 0.04, peak: 0.07, reply: -0.08 }[note.role] || 0;
      const above = (note.pitch - style.centre) * 0.006;
      const velocity = Math.min(0.98, Math.max(0.45, (0.72 + lean + inside + push + above + (random() - 0.5) * 0.08) * style.touch));
      const roomBefore = index === 0 || notes[index - 1].gap > 0.5;
      const slides = style.slide && note.accent && note.length > 0.35 && roomBefore && bpm < 210 && (note.slide || random() < style.slide * 0.5);
      const pitches = [note.pitch];
      if (note.double && (note.length > 0.6 || style.plain)) pitches.unshift(...under(note, style));
      return { beat: note.beat, part: note.part, notes: pitches, length: note.length, velocity, grace: slides ? note.pitch - 1 : null, late: style.late, vibrato: Boolean(style.vibrato), drift: (random() - 0.5) * 0.01 };
    });
  }
  const closeOff = (notes) => notes.map((note, index) => (index === notes.length - 1 ? { ...note, accent: true, held: false, short: true } : note));

  // A second note below: a third or sixth on the piano, and on the bass the root an octave down or a fifth.
  function under(note, style) {
    const { chord } = note.harmony;
    const gaps = style.instrument === "bass" ? [12, 7] : [3, 4, 8, 9, 5];
    const gap = gaps.find((step) => note.pitch - step >= (style.instrument === "bass" ? 28 : style.low - 5) && chord.tones.has(mod(note.pitch - step)));
    return gap ? [note.pitch - gap] : [];
  }

  function finishLengths(notes, until, harmony, longest) {
    notes.forEach((note, index) => {
      const gap = (notes[index + 1] ? place(notes[index + 1]) : until) - place(note);
      note.gap = gap;
      note.length = note.short ? Math.min(gap * 0.7, 0.3) : note.held ? Math.min(gap * 0.96, longest) : gap <= 0.7 ? gap * 0.98 : Math.min(gap * 0.85, 0.9);
      note.rests = gap >= 1.2; // nothing follows straight away, so this note is left hanging in the air
      // A note pushed ahead of a chord change already belongs to the new chord.
      const pushes = note.part === "&" && (note.length > 0.45 || note.rests) && note.beat + 1 < harmony.length;
      note.harmony = harmony[Math.min(harmony.length - 1, note.beat + (pushes ? 1 : 0))];
    });
  }

  const intervalCost = (size) => [1.6, 0, 0, 0.35, 0.45, 0.9, 1.8, 1.3, 2, 2.4][size] ?? 2.6 + (size - 9) * 0.8;

  // Chooses the smoothest set of notes that follows the written shape, lands on notes of the chords, and stays close to
  // the idea when it comes back.
  function fitNotes(notes, style, before, random, { lift, last: isFinish }) {
    const idea = notes[0].theme?.pitches || [];
    const centre = style.centre + lift;
    const options = notes.map((note, index) => {
      const { chord, near } = note.harmony;
      const exposed = note.rests || note.length > 0.8;
      const onBeat = note.part === "";
      const isEnd = isFinish && index === notes.length - 1;
      const list = [];
      for (let pitch = style.low; pitch <= style.high; pitch += 1) {
        const pc = mod(pitch);
        const step = mod(pc - chord.root);
        const isTone = chord.tones.has(pc);
        const isNinth = step === 2 && chord.scale.has(pc) && near.every((other) => other.scale.has(pc));
        const clashes = step === 5 && !chord.minor3 && !chord.sus; // the fourth against a major third
        const isBlue = style.blue && step === 3 && !chord.minor3 && chord.steps.seventh === 10;
        let cost;
        let outside = false;
        if (isTone) {
          cost = step === 0 ? 0.35 : step === chord.steps.third || step === chord.steps.seventh ? -0.25 : 0;
          if (style.plain) cost = step === 0 || step === chord.steps.fifth ? -0.1 : 0;
          if (style.blue && exposed && !isEnd && step === 10) cost -= 0.35; // hang on the flat seventh
        } else if (exposed) {
          if (!isNinth) continue;
          cost = isEnd ? 1.2 : 0.3;
        } else if (chord.scale.has(pc) && !clashes) cost = (onBeat ? 0.65 : 0) + (near.length && !near.some((other) => other.scale.has(pc)) ? 0.8 : 0);
        else if (isBlue) cost = onBeat ? 0.7 : 0.25;
        else {
          cost = (onBeat ? 1.5 : 0.8) + (note.accent ? 1.5 : 0) + (style.outside || 0);
          outside = true;
        }
        if (isEnd && step === 0) cost -= style.plain ? 1.5 : 0.5;
        if (isEnd && style.endsLow) cost += (pitch - style.low) * 0.09;
        cost += Math.max(0, Math.abs(pitch - centre) - 5) * 0.16 + random() * 0.6;
        const was = idea[note.from];
        if (was !== undefined) cost += Math.min(2.4, Math.abs(pitch - was) * 0.45);
        list.push({ pitch, cost, outside });
      }
      return list;
    });

    const moveCost = (from, to, at) => {
      const { move } = notes[at];
      const size = to.pitch - from.pitch;
      const reach = Math.abs(size);
      if (from.outside && reach !== 1) return Infinity; // a note from outside the chord has to resolve
      if (move === "*") return Math.max(0, reach - 7) * 0.4;
      if (move === "=") return size === 0 ? 0 : 4 + reach;
      if (reach > 9) return 12 + reach;
      const wrong = (move === "+" || move === "^") ? size <= 0 : size >= 0;
      const leap = move === "^" || move === "v";
      return (wrong ? 3.5 : 0) + (leap ? (reach < 3 ? 1.5 : reach > 8 ? 2 : 0) : intervalCost(reach) * (notes[at - 1].rests ? 0.6 : 1) * (style.plain ? 1.4 : 1));
    };

    // The block starts within reach of where the last one stopped.
    const came = before.at(-1)?.pitch;
    let layer = new Map([["", { cost: 0, option: null, back: null }]]);
    options.forEach((list, at) => {
      const next = new Map();
      layer.forEach((path) => {
        list.forEach((option) => {
          let cost = path.cost + option.cost;
          if (!path.option) {
            if (came !== undefined) cost += Math.max(0, Math.abs(option.pitch - came) - 7) * 0.3 + (option.pitch === came ? 0.5 : 0);
          } else {
            cost += moveCost(path.option, option, at);
            const earlier = path.back?.option;
            if (earlier && !notes[at - 1].rests) {
              const first = path.option.pitch - earlier.pitch;
              const second = option.pitch - path.option.pitch;
              if (Math.abs(first) > 4 && first * second > 0) cost += Math.abs(second) > 2 ? 2.2 : 0.6; // turn back after a leap
              if (earlier.pitch === option.pitch && first) cost += 0.7; // no rocking between two notes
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
      notes[at].pitch = best.option.pitch;
      best = best.back;
    }
  }

  // ---- Drums ----
  function buildDrumSolo({ style, words, bars, beatsPerBar, turn, seed, bpm, straight, random }) {
    const pair = Math.floor(turn / 2);
    const answering = turn % 2 === 1;
    const call = (theme) => parseDrums(deal(words.calls, seed * 7 + 3, pair + theme));
    const answer = (theme) => parseDrums(deal(words.answers, seed * 7 + 5, pair + theme));
    const bridge = (at) => parseDrums(deal(words.bridges, seed * 7 + 8, turn + at));
    const ending = () => parseDrums(deal(words.ends, seed * 7 + 4, turn));
    const half = 2;
    const newTail = (notes, at) => [...notes.filter((note) => note.beat < half), ...parseDrums(deal(words.tails, seed * 7 + 6, turn + at))];
    // The same rhythm, starting an off-beat later.
    const shift = (notes) => notes.filter((note) => note.part === "" || note.part === "&")
      .map((note) => (note.part === "" ? { ...note, part: "&" } : { ...note, part: "", beat: note.beat + 1 })).filter((note) => note.beat < beatsPerBar);
    // The loud notes go round the kit.
    const spread = (notes) => {
      let count = 0;
      return notes.map((note) => ({ ...note, hits: note.hits.map((hit) => (hit.drum === "snare" && hit.loud ? { ...hit, drum: ["snare", "htom", "ltom"][count++ % 3] } : hit)) }));
    };
    // Soft notes fill the longest gap.
    const fill = (notes) => {
      const at = notes.findIndex((note, index) => note.part !== "T" && notes[index + 1] && place(notes[index + 1]) - place(note) >= 0.95);
      const from = at < 0 ? 0 : place(notes[at]);
      const beat = Math.ceil(from + 0.01);
      const soft = ["", "t", "T"].map((part) => ({ beat, part, hits: [{ drum: "snare", loud: false }] }))
        .filter((note) => at >= 0 && place(note) > from + 0.2 && place(note) < place(notes[at + 1]) - 0.2);
      return [...notes, ...soft].sort((a, b) => place(a) - place(b));
    };

    const melodic = Boolean(words.answers);
    const spare = bars % 2;
    const plan = planTurn(Math.floor(bars / 2));
    const out = [];
    const put = (notes, bar, role) => out.push(...moveBy(thin(notes, bpm, straight, 260), bar * beatsPerBar).map((note) => ({ ...note, role })));
    if (bars === 1) put(ending(), 0, "end");
    else plan.forEach(({ role, theme }, index) => {
      const last = index === plan.length - 1;
      const bar = index * 2 + (last ? spare : 0);
      const idea = call(theme);
      let pairOfBars;
      if (melodic) {
        const reply = answer(theme + (answering ? 1 : 0));
        if (role === "whole" || role === "end") pairOfBars = [idea, ending()];
        else if (role === "repeat") pairOfBars = [fill(idea), reply];
        else if (role === "lift" || role === "peak") pairOfBars = [bridge(index), bridge(index + 1)];
        else if (role === "reply") pairOfBars = [reply, []];
        else pairOfBars = [idea, reply];
      } else if (role === "whole") pairOfBars = [answering ? newTail(idea, 0) : idea, ending()];
      else if (role === "state") pairOfBars = [idea, newTail(idea, index)];
      else if (role === "repeat") pairOfBars = [spread(idea), newTail(spread(idea), index)];
      else if (role === "reply") pairOfBars = [[...idea.filter((note) => note.beat < half)], newTail(idea, index)];
      else if (role === "lift" || role === "peak") pairOfBars = [shift(idea), bridge(index)];
      else pairOfBars = [plan.length === 2 ? shift(idea) : idea, ending()];
      pairOfBars.forEach((notes, at) => put(notes, bar + at, role));
    });

    const push = { lift: 0.04, peak: 0.08, reply: -0.08 };
    return out.flatMap((note) => note.hits.map(({ drum, loud }) => ({
      beat: note.beat, part: note.part, drum, late: style.late, drift: (random() - 0.5) * 0.008,
      velocity: Math.min(1, (loud ? (drum === "kick" ? 0.78 : drum === "crash" ? 0.72 : 0.8) + (note.part === "" && note.beat % beatsPerBar === 0 ? 0.05 : 0) : 0.3) + (push[note.role] || 0) + (random() - 0.5) * 0.08)
    })));
  }

  // When a note sounds, in beats after its own beat. Soloists sit a touch behind on the beat.
  function noteOffset(note, bpm, straight) {
    const late = (note.late || 0) * (bpm / 60) * (bpm > 220 ? 0.5 : 1);
    const inBeat = note.part === "&" ? offBeat(bpm, straight) + late * 0.3 : note.part === "t" ? 1 / 3 + late : note.part === "T" ? 2 / 3 + late * 0.5 : late;
    return Math.max(0, inBeat + (note.drift * bpm) / 60);
  }

  // The left hand stays out of the way: only in the gaps, and always below the solo.
  function thinComping(notes, beat, half, chord) {
    const at = beat + (half ? 0.62 : 0);
    if (!notes.length || notes.some((note) => Math.abs(place(note) - at) < 0.55)) return null;
    const near = notes.reduce((best, note) => (Math.abs(place(note) - at) < Math.abs(place(best) - at) ? note : best));
    const kept = chord.filter((pitch) => pitch < near.notes[0] - 2 && pitch <= 65).slice(0, 3);
    return kept.length > 1 ? kept : null;
  }

  const list = [...styles, ...drumStyles].map(({ id, instrument, name, player }) => ({ id, instrument, name, player }));
  return { buildSolo, noteOffset, thinComping, planTurn, place, styles: list };
});
