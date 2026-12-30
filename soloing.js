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
    },
    {
      id: "cannonball", instrument: "sax", name: "Soulful", player: "Cannonball Adderley",
      low: 53, high: 80, centre: 67, outside: -0.25, blue: true, slide: 0.5, touch: 1, late: 0.008, vibrato: true,
      4: {
        short: ["1&* 2+ 2&^!~", "1*! 1t- 1T+ 2- 2&-!.", "2&* 3+ 3&-!~", "1* 1&+ 2+ 2&-!", "1&*! 2- 2&-~"],
        ideas: ["1&* 2+ 2t+ 2T+ 3^!g~ 4&- 5- 5&- 6-~", "1*! 1&- 2- 2t+ 2T+ 3+ 3&- 4- 4&^!~ 6-.", "2&* 3+ 3&+ 4^!g 4&- 5- 5&- 6-!~", "1* 1&+ 2&-!. 3&^! 4- 4&- 5-~", "1&*g~ 3- 3&- 4- 4t+ 4T- 5- 5&-~"],
        lifts: ["1*! 1t+ 1T+ 2+ 2&- 3- 3&+ 4+ 4&+ 5^! 5&- 6- 6&- 7- 7&+ 8+ 8&-", "1* 1&+ 2+ 2t+ 2T- 3- 3&- 4^! 4&- 5- 5t+ 5T+ 6+ 6&- 7-~", "1&* 2+ 2&+ 3+ 3&^!g~ 5- 5t- 5T- 6- 6&+ 7+ 7&+!~"],
        ends: ["1*! 1&- 2- 2t+ 2T- 3- 3&- 4- 4&- 5+!g~ 7-.", "1&*g~ 3- 3&- 4- 4&- 5- 6&^!~", "1* 1t+ 1T+ 2^! 2&- 3- 3&- 4- 4&+ 5-!~", "1&* 2+ 2&-! 3&- 4- 4&- 5-! 6&-."]
      }
    },
    {
      id: "desmond", instrument: "sax", name: "Lyrical", player: "Paul Desmond",
      low: 58, high: 81, centre: 71, outside: 0.6, sequence: true, slide: 0.12, touch: 0.84, late: 0.022, vibrato: true,
      4: {
        short: ["2* 2&+ 3^~", "1* 2- 2&+ 3+~", "1&* 2- 2&^~", "1*~ 2&- 3+"],
        ideas: ["2* 2&+ 3^!~ 5- 5&- 6-~", "1* 1&- 2- 2&^~ 4- 4&- 5-~", "1*~ 2&- 3+ 3&+ 4+~ 6-", "2&* 3+ 3&- 4+!~ 5&- 6-~", "1* 2+ 2&- 3^~ 5- 5&+ 6-~"],
        lifts: ["1* 1&- 2- 2&^! 3- 3&- 4^ 4&- 5- 5&^!~", "1* 1&+ 2+ 2&^ 3- 3&- 4+ 4&+ 5^!~ 7- 7&-", "2* 2&+ 3+ 3&+ 4+ 4&+ 5^!~ 6&- 7- 7&-"],
        ends: ["1* 1&- 2- 2&+ 3-~ 4&- 5- 5&- 6-~", "2* 2&- 3- 3&- 4-~ 5&+ 6-~", "1&* 2+ 2&- 3- 3&+ 4-~ 6-~"]
      }
    }
  ];
  const waltz = {
    short: ["2* 2&+ 3+~", "1* 1&+ 2^~", "1*! 2- 2&-"],
    ideas: ["2* 2&+ 3+~ 5&- 6-~", "1* 1&+ 2^~ 4&- 5- 5&-", "1&* 2+ 2&+ 3&-!~ 5-", "1*! 2- 2&- 3- 4-~", "3* 3&^ 4+!~ 6- 6&-"],
    lifts: ["1* 1&- 2+! 3- 3&- 4+! 5- 5&+ 6+!", "1*d! 2&-d 4+d! 5&-d", "1* 1&+ 2+ 2&+ 3+! 3&- 4- 4&- 5- 5&-~", "1&* 2+ 2&+ 3^! 3&- 4- 4&- 5-~"],
    ends: ["1* 1&+ 2- 2&- 3- 3&- 4- 5-~", "1&* 2- 3- 3&+ 4-!~", "1* 2- 2&- 3-. 5-!~"]
  };

  // Drums: S snare, X rim click, H high tom, L low tom, K bass drum, C crash, D ride,
  // P hi-hat foot, and small letters are soft. z:2 is a buzz roll two beats long. 5 is the first beat of the next bar.
  // One bar each. An idea is a call and, for some, the answer that belongs to it.
  const drumStyles = [
    {
      id: "philly", instrument: "drums", name: "Snare talk", player: "Philly Joe Jones", shifts: true, late: 0.004,
      4: {
        calls: ["1/S 1&/s 2/s 2&/S 3/K 3&/S 4&/K", "1&/S 2/s 2&/S 3&/K 4/S 4&/s", "1/S 1t/s 1T/s 2/K 2&/S 3&/S 4/K", "1/K 1&/S 2/s 2&/s 3/S 3&/K 4&/S", "1/X 1&/s 2/s 2&/X 3&/K 4/X", "1/S 1&/S 2&/K 3/s 3&/s 4/S 4&/K"],
        tails: ["3/S 3&/s 4/s 4&/S", "3/K 3&/S 4/S", "3/S 3t/s 3T/s 4/K 4&/S", "3&/S 4/K 4&/S", "3/K 3&/S 4/s 4&/S"],
        bridges: ["1/S 1t/s 1T/s 2/s 2t/S 2T/s 3/s 3t/s 3T/S 4/K 4&/S", "1/S 1&/s 2/S 2&/K 3/S 3&/s 4/S 4&/K", "1&/S 2&/S 3&/S 4&/S+K"],
        ends: ["1/S 1t/s 1T/s 2/S 2t/s 2T/K 3/X+S 3&/K 4&/C+K", "1/S 1&/S 2&/S 3/K 3&/S 4/S 4&/C+K", "1/S 2/S 3/S 3t/H 3T/H 4/L 4t/L 4T/K+C", "1/S 2/S 3/S 3&/K 4/S 4&/K 5/C+K", "1/S 1&/K 2&/S 3/S 3&/S 4/H 4&/L 5/C+K"],
        rolls: ["1/z:2 3/S 3&/K 4&/S", "1/S 2/z:1.5 3&/S 4/K", "1/K 2/z:2 4/S 4&/K"],
        longRolls: ["1/z:6 7/S 7&/K 8/S", "1/S 1&/S 2/z:5 7/X 7&/S 8/K"],
        rollEnds: ["1/z:3 4/S 4&/K 5/C+K", "1/S 1&/S 2/z:2.5 4&/S+K 5/C+K"],
        across: ["1/S 1&/S 2&/K", "1/X 1&/s 2/S 2&/K 3/s", "1/S 1t/s 1T/s 2/K 3/S"],
        time: ["1/d 2/d+p 2&/d 3/d 4/d+p 4&/d", "1/d 2/d+p 2&/d+s 3/d 4/d+p 4&/d+S"]
      },
      3: {
        calls: ["1/S 1&/s 2/K 2&/S 3/s 3&/S", "1/S 1t/s 1T/s 2/S 3/K 3&/S", "1&/S 2/K 2&/S 3/S"],
        tails: ["3/K 3&/S", "3/S 3&/K", "3/S"],
        bridges: ["1/S 1t/s 1T/s 2/s 2t/S 2T/s 3/K 3&/S", "1/S 1&/K 2/S 2&/K 3/S 3&/K"],
        ends: ["1/S 1t/s 1T/s 2/S 2&/K 3/S 3&/C+K", "1/S 2/S 2&/K 3/S 4/C+K"],
        rolls: ["1/z:2 3/S 3&/K", "1/S 2/z:1.5 3&/S"],
        longRolls: ["1/z:4 5/S 5&/K 6/S"],
        rollEnds: ["1/z:2 3/S 3&/K 4/C+K"],
        across: ["1/S 1&/S 2/K", "1/S 1t/s 1T/s 2/X"],
        time: ["1/d 2/d+p 2&/d 3/d"]
      }
    },
    {
      id: "roach", instrument: "drums", name: "Melodic", player: "Max Roach", late: 0.004,
      4: {
        calls: ["1/S 1&/S 2&/H 3/H 3&/L", "1/S 2/S 2&/H 3&/L 4/L", "1&/S 2/S 3/H 3&/H 4/L", "1/S 1&/H 2/S 3/L 3&/L", "1/H 1&/H 2&/S 3&/H 4/L"],
        answers: ["1/S 1&/S 2&/K 3/K", "1/S 2&/K 3/K", "2/L 2&/K 3&/K", "1/S 1&/H 2/L 3/K 3&/K"],
        bridges: ["1/H 1t/h 1T/h 2/L 2t/l 2T/l 3/H 3t/h 3T/h 4/L", "1/S 1t/s 1T/s 2/H 2t/h 2T/h 3/L 3t/l 3T/l 4/S 4&/K", "1/S 1&/s 2/H 2&/s 3/L 3&/s 4/K 4&/K", "1/L 1t/l 1T/l 2/L 2&/H 3/H 3t/h 3T/h 4/S"],
        ends: ["1/S 1&/S 2&/K 3/K+C", "1/S 1&/H 2/L 2&/K 3/K+C", "1/S 1&/S 2/H 2&/H 3/L 4/K 5/C+K"],
        rolls: ["1/z:2 3/H 3&/L 4/K", "1/S 2/z:2 4/H 4&/L"],
        longRolls: ["1/z:4 5/H 5&/H 6/L 6&/K 7/S 8/K", "1/S 2/z:5 7/H 7&/L 8/K"],
        rollEnds: ["1/z:2 3/S 3&/H 4/L 4&/K 5/C+K", "1/S 2/z:2 4/L 5/C+K"],
        across: ["1/S 2/H 2&/L", "1/S 1&/H 2&/L 3/K", "1/H 1&/S 2&/K"],
        time: ["1/d 2/d+p 2&/d 3/d 4/d+p 4&/d", "1/d+k 2/d+p 2&/d 3/d+s 4/d+p 4&/d"]
      },
      3: {
        calls: ["1/S 1&/S 2/H 3/L", "1/S 2/H 2&/H 3/L", "1/S 2&/H 3/L"],
        answers: ["1/S 2/K 3/K", "1/S 1&/S 3/K", "2/K 2&/K"],
        bridges: ["1/H 1t/h 1T/h 2/H 2&/L 3/L", "1/S 1t/s 1T/s 2/H 2t/h 2T/h 3/L"],
        ends: ["1/S 2/K 2&/K 3/K+C", "1/S 1&/H 2/L 3/K 4/K+C"],
        rolls: ["1/z:2 3/H 3&/L"],
        longRolls: ["1/z:4 5/H 5&/L 6/K"],
        rollEnds: ["1/z:2 3/L 4/K+C"],
        across: ["1/S 2/H", "1/S 1&/H 2/L"],
        time: ["1/d 2/d+p 2&/d 3/d"]
      }
    }
  ];
  const drumNames = { S: "snare", X: "cross", H: "htom", L: "ltom", K: "kick", C: "crash", D: "ride", P: "pedal", Z: "buzz" };

  const place = ({ beat, part }) => beat + (part === "&" ? 0.62 : part === "t" ? 0.333 : part === "T" ? 0.667 : 0);
  const parse = (text) => text.split(" ").map((token) => {
    const [, beat, part, move, marks] = /^(\d)([&tT]?)([-+=^v*])([!~.gd]*)$/.exec(token);
    const has = (mark) => marks.includes(mark);
    return { beat: Number(beat) - 1, part, move, accent: has("!") || has("g"), held: has("~"), short: has("."), slide: has("g"), double: has("d") };
  });
  const parseDrums = (text) => text.split(" ").map((token) => {
    const [, beat, part, what, roll] = /^(\d)([&tT]?)\/([A-Za-z+]+)(?::([\d.]+))?$/.exec(token);
    return { beat: Number(beat) - 1, part, roll: Number(roll) || 0, accent: Boolean(roll), hits: what.split("+").map((name) => ({ drum: drumNames[name.toUpperCase()], loud: name === name.toUpperCase() })) };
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

  // How the rules lean, each from 0 to 1. Halfway is how each style is written.
  const defaultFeel = { busy: 0.5, repeat: 0.5, across: 0.5, late: 0.5, outside: 0.5, slides: 0.5, cymbals: 0.5, rolls: 0.5, soft: 0.5 };

  function buildSolo({ style: id, bars, beatsPerBar = 4, chords = [], turn = 0, seed = 1, bpm = 140, straight = false, feel = {} }) {
    const drums = drumStyles.find((style) => style.id === id);
    const style = drums || styles.find((item) => item.id === id);
    const words = style?.[beatsPerBar] || (style && !drums && beatsPerBar === 3 ? waltz : null);
    if (!words || !Number.isInteger(bars) || bars < 1) return null;
    // Each kind of choice has its own run of chance, so changing one leaves the others as they were.
    const chance = (kind) => randomFrom(seed * 977 + turn * 53 + 11 + kind * 7919);
    const shared = { style, words, bars, beatsPerBar, turn, seed, bpm, straight, chance, feel: { ...defaultFeel, ...feel } };
    return drums ? buildDrumSolo(shared) : buildLine(shared, chords);
  }

  // ---- Piano, bass and saxophone ----
  function buildLine({ style, words, bars, beatsPerBar, turn, seed, bpm, straight, chance, feel }, chords) {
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

    const random = chance(1);
    const size = beatsPerBar * 2;
    const pair = Math.floor(turn / 2);
    const answering = turn % 2 === 1; // turns go in pairs: the second starts from the first one's idea
    const spare = bars % 2; // an odd bar is left as a breath before the finish
    const plan = bars === 1 ? [{ role: "whole", theme: 0 }] : planTurn(Math.floor(bars / 2));
    const themes = new Map();
    const themeOf = (number, isShort) => {
      if (!themes.has(number)) {
        const text = isShort ? deal(words.short, seed * 7 + 3, pair + number) : deal(words.ideas, seed * 7 + 5, pair + number);
        // In a short turn a one-bar idea is said twice, so it still gets its repeat.
        themes.set(number, { notes: remember(parse(text)), once: isShort, pitches: [] });
      }
      return themes.get(number);
    };

    // First the rhythm of the whole turn, block by block.
    const blocks = plan.map(({ role, theme: number }, index) => {
      const last = index === plan.length - 1;
      const at = index * size + (last ? spare * beatsPerBar : 0);
      const isShort = bars <= 4 && deal([true, true, false], seed * 7 + 9, pair);
      const theme = themeOf(number, isShort);
      const again = (list) => (theme.once ? [...list, ...moveBy(changeEnd(list), beatsPerBar)] : list);
      const rolls = [random(), random()]; // always drawn, so later blocks don't change when this one does
      let block;
      let shift = 0;
      if (bars === 1) return { role, last, at: 0, shift, theme: null, notes: parse(deal(words.short, seed * 7 + 3, turn)) };
      if (role === "whole") {
        // Two bars: say the idea once and close it, or play one short phrase that finishes.
        block = theme.once ? [...theme.notes, ...moveBy(closeOff(answering ? changeEnd(theme.notes) : theme.notes), beatsPerBar)] : parse(deal(words.ends, seed * 7 + 4, turn));
      } else if (role === "state") block = again(answering ? changeEnd(theme.notes) : theme.notes);
      else if (role === "repeat" && rolls[0] < (0.5 - feel.repeat) * 1.8) block = parse(deal(words.ideas, seed * 7 + 5, pair + number + 2)); // moves on instead
      else if (role === "repeat") {
        block = theme.notes;
        if (style.sequence) shift = rolls[1] < 0.6 ? 3 : -3; // the same shape, higher or lower
        else if (style.displaces) block = displace(block, 1, size);
        else if (!style.plain && rolls[1] < 0.5) block = decorate(block);
        block = again(style.sequence ? block : changeEnd(block));
      } else if (role === "reply") {
        // A few quiet words, then space.
        block = moveBy(parse(deal(words.short, seed * 7 + 6, turn + index)), rolls[0] < 0.5 && !style.plain ? beatsPerBar : 0);
      } else if ((role === "lift" || role === "peak") && rolls[0] < (feel.repeat - 0.5) * 1.6 + (style.sequence ? 0.35 : 0)) {
        block = again(theme.notes); // builds by taking the idea higher
        shift = role === "peak" ? 6 : 4;
      } else if (role === "lift" || role === "peak") block = parse(deal(words.lifts, seed * 7 + 8, turn + index));
      else block = parse(deal(words.ends, seed * 7 + 4, turn));
      return { role, last, at, shift, theme: block.some((note) => note.from !== undefined) ? theme : null, notes: block };
    });

    // Then how busy it is, and how the blocks join up.
    const fuller = chance(2);
    blocks.forEach((block) => {
      const draw = [fuller(), fuller(), ...block.notes.map(fuller)];
      if (draw[0] < (feel.busy - 0.5) * 1.8 && !style.plain) block.notes = decorate(block.notes);
      if (draw[1] < (feel.busy - 0.75) * 3) block.notes = decorate(block.notes);
      if (feel.busy < 0.5) block.notes = spaceOut(block.notes, (0.5 - feel.busy) * 1.3, draw.slice(2));
      block.notes = moveBy(thin(block.notes, bpm, straight, style.instrument === "bass" ? 215 : 235), block.at);
    });
    joinUp(blocks, { size, total, straight, share: feel.across * (style.plain ? 0.8 : 1.3), random: chance(3), bpm });

    // Then the notes themselves.
    const notes = [];
    const noise = (beat, part, pitch) => { const value = Math.sin(seed * 12.9898 + turn * 4.1414 + beat * 78.233 + part.length * 3.7 + pitch * 37.719) * 43758.5453; return value - Math.floor(value); };
    const outside = (style.outside || 0) + (0.5 - feel.outside) * 2.6;
    blocks.forEach(({ role, theme, last, at, shift, notes: block }, index) => {
      const ready = block.map((note) => ({ ...note, role, theme }));
      const rest = at + size + (role === "lift" || role === "peak" ? 0 : 1);
      finishLengths(ready, last ? total + 1.5 : Math.min(rest, place(blocks[index + 1].notes[0])), harmony, beatsPerBar * 0.65);
      fitNotes(ready, style, notes, noise, { lift: height[role] * (bars > 4 ? 1 : 0.5), last, shift, outside });
      if (theme && !theme.pitches.length) ready.forEach((note) => { if (note.from !== undefined) theme.pitches[note.from] = note.pitch; });
      notes.push(...ready);
    });

    // One line at a time: a held note stops when the next idea begins.
    notes.slice(1).forEach((note, index) => {
      notes[index].length = Math.min(notes[index].length, (place(note) - place(notes[index])) * 0.98);
    });
    const touch = chance(4);
    const slide = (style.slide || 0) * feel.slides * 2;
    const solo = notes.map((note, index) => {
      const luck = [touch(), touch(), touch()];
      const lean = note.accent ? 0.15 : 0;
      const inside = !note.accent && note.gap < 1 && note.part === "" ? -0.05 : 0;
      const push = { lift: 0.04, peak: 0.07, reply: -0.08 }[note.role] || 0;
      const above = (note.pitch - style.centre) * 0.006;
      const velocity = Math.min(0.98, Math.max(0.45, (0.72 + lean + inside + push + above + (luck[0] - 0.5) * 0.08) * style.touch));
      const roomBefore = index === 0 || notes[index - 1].gap > 0.5;
      const slides = slide && note.accent && note.length > 0.35 && roomBefore && bpm < 210 && luck[1] < slide * (note.slide ? 1.8 : 0.5);
      const pitches = [note.pitch];
      if (note.double && style.instrument !== "sax" && (note.length > 0.6 || style.plain)) pitches.unshift(...under(note, style));
      return {
        beat: note.beat, part: note.part, notes: pitches, length: note.length, velocity, accent: note.accent, grace: slides ? note.pitch - 1 : null,
        late: style.late * feel.late * 2, vibrato: Boolean(style.vibrato), drift: (luck[2] - 0.5) * 0.01,
        tied: index > 0 && place(note) - place(notes[index - 1]) - notes[index - 1].length < 0.1 && !note.accent && note.part !== "" // the saxophone runs into these without tonguing
      };
    });
    solo.plan = blocks.map(({ role, at }, index) => ({ role, from: at / beatsPerBar, to: (blocks[index + 1]?.at ?? total) / beatsPerBar }));
    return solo;
  }

  // Leaves out some of the notes nobody would miss: never the first, the last or a leaned-on one.
  function spaceOut(notes, share, draws) {
    const plain = share > 0.15 ? notes.filter((note) => note.part !== "t" && note.part !== "T") : notes;
    return plain.filter((note, index) => index === 0 || index === plain.length - 1 || note.accent || note.held || note.part === "t" || note.part === "T" || draws[index] > share);
  }

  // Joins one block to the next so the line doesn't stop at every second bar: a pickup into the new idea,
  // the new idea arriving early, or the old one running on past the bar line.
  function joinUp(blocks, { size, total, straight, share, random, bpm }) {
    blocks.forEach((block, index) => {
      const draw = [random(), random(), random()];
      const next = blocks[index + 1];
      const end = place(block.notes.at(-1));
      if (!next) {
        // Sometimes the last note spills onto the player's first beat.
        if (draw[0] < share * 0.7 && end > total - 1.2 && end < total - 0.3) {
          Object.assign(block.notes.at(-1), { held: false, short: false });
          block.notes.push({ beat: total, part: "", move: "-", accent: true, held: false, short: true });
        }
        return;
      }
      if (draw[0] >= share) return;
      const join = next.at;
      const first = next.notes[0];
      const starts = place(first);
      const note = (beat, part, move, more) => ({ beat, part, move, accent: false, held: false, short: false, ...more });
      if (end >= join - 1.6 && end < join) {
        // Still moving: carry on over the line, and let the next idea wait if it has to.
        const room = next.at + size - 0.6;
        if (starts < join + 1 && place(next.notes.at(-1)) + 1 < room && !next.last) next.notes = moveBy(next.notes, 1);
        if (place(next.notes[0]) >= join + 0.9) {
          Object.assign(block.notes.at(-1), { held: false, short: false });
          const runs = draw[1] < 0.5 && place(next.notes[0]) >= join + 1.5 && bpm < 230;
          block.notes.push(note(join, "", draw[2] < 0.5 ? "-" : "+", { accent: !runs, held: !runs }));
          if (runs) block.notes.push(note(join, "&", "-", { accent: true, short: true }));
        }
      } else if (end < join - 1.6) {
        if (first.part === "" && first.beat === join && draw[1] < 0.4) {
          Object.assign(first, { beat: join - 1, part: "&", accent: true }); // arrives early
          return;
        }
        const up = draw[2] < 0.65 ? "+" : "-";
        const lead = starts < join + 0.3 ? [note(join - 1, "", "*"), note(join - 1, "&", up)]
          : starts < join + 0.8 ? [note(join - 1, "&", "*"), note(join, "", up)] : [note(join, "", "*"), note(join, "&", up)].filter((extra) => place(extra) < starts - 0.3);
        if (draw[1] > 0.8 && !straight && bpm < 190 && starts < join + 0.3) lead.splice(1, 1, note(join - 1, "t", up), note(join - 1, "T", up));
        next.notes = [...lead, { ...first, move: lead.length ? up : first.move }, ...next.notes.slice(1)];
      }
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
  function fitNotes(notes, style, before, noise, { lift, last: isFinish, shift, outside: outsideCost }) {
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
          cost = (onBeat ? 1.5 : 0.8) + (note.accent ? 1.5 : 0) + outsideCost;
          outside = true;
        }
        if (isEnd && step === 0) cost -= style.plain ? 1.5 : 0.5;
        if (isEnd && style.endsLow) cost += (pitch - style.low) * 0.09;
        cost += Math.max(0, Math.abs(pitch - centre) - 5) * 0.16 + noise(note.beat, note.part, pitch) * 0.6;
        const was = idea[note.from];
        if (was !== undefined) cost += Math.min(2.4, Math.abs(pitch - was - shift) * 0.45);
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
  function buildDrumSolo({ style, words, bars, beatsPerBar, turn, seed, bpm, straight, chance, feel }) {
    const pair = Math.floor(turn / 2);
    const answering = turn % 2 === 1;
    const total = bars * beatsPerBar;
    const pick = (list, salt, at) => parseDrums(deal(list, seed * 7 + salt, at));
    const call = (theme) => pick(words.calls, 3, pair + theme);
    const answer = (theme) => pick(words.answers, 5, pair + theme);
    const bridge = (at) => pick(words.bridges, 8, turn + at);
    const newTail = (notes, at) => [...notes.filter((note) => note.beat < 2), ...pick(words.tails, 6, turn + at)];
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
      const at = notes.findIndex((note, index) => !note.roll && note.part !== "T" && notes[index + 1] && place(notes[index + 1]) - place(note) >= 0.95);
      if (at < 0) return notes;
      const beat = Math.ceil(place(notes[at]) + 0.01);
      const soft = ["", "t", "T"].map((part) => ({ beat, part, hits: [{ drum: "snare", loud: false }] }))
        .filter((note) => place(note) > place(notes[at]) + 0.2 && place(note) < place(notes[at + 1]) - 0.2);
      return [...notes, ...soft].sort((a, b) => place(a) - place(b));
    };
    // A three-beat idea played over and over against four, or two against three, so it keeps landing somewhere new.
    const crossing = (at) => {
      const step = beatsPerBar === 4 ? 3 : 2;
      const idea = pick(words.across, 10, turn + at);
      const out = [];
      for (let from = 0; from < beatsPerBar * 2; from += step) out.push(...moveBy(idea, from));
      return out.filter((note) => note.beat < beatsPerBar * 2);
    };

    const melodic = Boolean(words.answers);
    const plan = bars === 1 ? [{ role: "end", theme: 0 }] : planTurn(Math.floor(bars / 2));
    const luck = chance(5);
    const blocks = plan.map(({ role, theme }, index) => {
      const last = index === plan.length - 1;
      const at = (index * 2 + (last && bars > 1 ? bars % 2 : 0)) * beatsPerBar;
      const draw = [luck(), luck(), luck(), luck()];
      const isEnd = role === "end" || role === "whole";
      const ending = draw[0] < feel.rolls * (bars > 2 ? 0.7 : 0.4) ? pick(words.rollEnds, 9, turn) : pick(words.ends, 4, turn);
      if (bars === 1) return { role, at, last, notes: ending };
      const idea = role === "repeat" && draw[3] < (0.5 - feel.repeat) * 1.8 ? call(theme + 2) : call(theme);
      const two = (first, second) => [...first, ...moveBy(second, beatsPerBar)];
      let notes;
      if ((role === "lift" || role === "peak") && draw[0] < feel.rolls * (role === "peak" ? 1.4 : 1.1)) notes = pick(words.longRolls, 9, turn + index);
      else if ((role === "lift" || role === "repeat") && draw[1] < feel.across * (role === "lift" ? 1 : 0.35)) notes = crossing(index);
      else if (role === "reply" && bars >= 16 && draw[2] < 0.35 + feel.cymbals * 0.6) notes = two(pick(words.time, 11, index), pick(words.time, 11, index + 1)); // back to the ride for a breath
      else if (melodic) {
        const reply = answer(theme + (answering ? 1 : 0));
        if (isEnd) notes = two(idea, ending);
        else if (role === "repeat") notes = two(fill(idea), draw[0] < feel.rolls * 0.4 ? pick(words.rolls, 12, turn + index) : reply);
        else if (role === "lift" || role === "peak") notes = two(bridge(index), bridge(index + 1));
        else if (role === "reply") notes = reply;
        else notes = two(idea, reply);
      } else if (role === "whole") notes = two(answering ? newTail(idea, 0) : idea, ending);
      else if (role === "state") notes = two(idea, newTail(idea, index));
      else if (role === "repeat") notes = two(spread(idea), draw[0] < feel.rolls * 0.4 ? pick(words.rolls, 12, turn + index) : newTail(spread(idea), index));
      else if (role === "reply") notes = two(idea.filter((note) => note.beat < 2), newTail(idea, index));
      else if (role === "lift" || role === "peak") notes = two(shift(idea), bridge(index));
      else notes = two(plan.length === 2 ? shift(idea) : idea, ending);
      if (role !== "end" && feel.busy > 0.5 && draw[2] < (feel.busy - 0.5) * 2) notes = fill(fill(notes));
      return { role, at, last, notes };
    });

    const loose = chance(6);
    const all = blocks.flatMap(({ role, at, notes }) => moveBy(thin(notes, bpm, straight, 260), at).map((note) => ({ ...note, role }))).filter((note, index) => {
      const draw = loose();
      const isSoft = note.hits.every((hit) => !hit.loud) && !note.roll && note.hits.every((hit) => hit.drum === "snare" || hit.drum.endsWith("tom"));
      if (isSoft) return draw >= (0.5 - feel.soft) * 2;
      return index === 0 || note.beat >= total - beatsPerBar || note.roll || draw >= (0.5 - feel.busy) * 0.8;
    });
    const isFree = (from, to) => !all.some((note) => place(note) > from && place(note) < to) && !all.some((note) => note.roll && place(note) < to && place(note) + note.roll > from);

    // Lead across each join rather than starting again from nothing.
    const joining = chance(7);
    blocks.slice(1).forEach(({ at, role }) => {
      const draw = [joining(), joining()];
      if (role === "reply" || draw[0] >= feel.across * 1.4 || !isFree(at - 1.1, at - 0.05)) return;
      const lead = draw[1] < 0.5 && !straight && bpm < 215 ? [["t", "snare", false], ["T", "snare", true]] : [["&", draw[1] < 0.75 ? "snare" : "kick", true]];
      lead.forEach(([part, drum, loud]) => all.push({ beat: at - 1, part, role, hits: [{ drum, loud }] }));
    });

    // A little colour: now and then a cymbal with the bass drum, or a stick across the rim.
    const colour = chance(8);
    for (let bar = 0; bar < bars; bar += 1) {
      const draw = [colour(), colour(), colour()];
      const here = all.filter((note) => Math.floor(note.beat / beatsPerBar) === bar && !note.roll);
      const has = (name) => here.some((note) => note.hits.some((hit) => hit.drum === name));
      const kick = here.filter((note) => note.hits.some((hit) => hit.drum === "kick" && hit.loud)).at(-1);
      if (kick && !has("crash") && !has("ride") && draw[0] < feel.cymbals * 0.7) kick.hits = [...kick.hits, { drum: draw[1] < 0.4 && bar < bars - 1 ? "crash" : "ride", loud: true }];
      const stick = here.find((note) => note.part === "&" && note.hits.length === 1 && note.hits[0].drum === "snare" && note.hits[0].loud);
      if (stick && !has("cross") && draw[2] < feel.cymbals * 0.6) stick.hits = [{ drum: "cross", loud: true }];
      // The hi-hat foot keeps 2 and 4 going quietly underneath.
      if (feel.cymbals > 0.2 && !has("pedal")) (beatsPerBar === 4 ? [1, 3] : [1]).forEach((beat) => all.push({ beat: bar * beatsPerBar + beat, part: "", role: "foot", hits: [{ drum: "pedal", loud: false }] }));
    }

    // The last bar sets up whoever is next, and usually lands with them on beat 1.
    const crashesEarly = all.some((note) => note.beat >= total - beatsPerBar && note.beat < total && note.hits.some((hit) => hit.drum === "crash"));
    if (!crashesEarly && !all.some((note) => note.beat === total) && colour() < 0.8) all.push({ beat: total, part: "", role: "end", hits: [{ drum: "crash", loud: true }, { drum: "kick", loud: true }] });

    const push = { lift: 0.04, peak: 0.08, reply: -0.08 };
    const touch = chance(9);
    const level = { kick: 0.78, crash: 0.66, ride: 0.72, cross: 0.8 };
    const softly = { ride: 0.5, pedal: 0.45, kick: 0.4 };
    const late = style.late * feel.late * 2;
    const solo = all.sort((a, b) => place(a) - place(b)).flatMap((note) => {
      if (note.roll) {
        // A buzz roll is many short presses run together, swelling into the note after it.
        const presses = Math.max(3, Math.round((note.roll * 60) / bpm / 0.085));
        return Array.from({ length: presses }, (_, index) => ({
          beat: note.beat + Math.floor((index / presses) * note.roll), part: "", at: ((index / presses) * note.roll) % 1, drum: "buzz", late, drift: 0, roll: index ? 0 : note.roll,
          velocity: 0.2 + 0.3 * (index / presses) + (touch() - 0.5) * 0.03
        }));
      }
      return note.hits.map(({ drum, loud }) => ({
        beat: note.beat, part: note.part, drum, late, drift: (touch() - 0.5) * 0.008,
        velocity: Math.min(1, (loud ? (level[drum] || 0.8) + (note.part === "" && note.beat % beatsPerBar === 0 && drum !== "crash" ? 0.05 : 0) : softly[drum] || 0.24 + feel.soft * 0.12) + (push[note.role] || 0) + (touch() - 0.5) * 0.08)
      }));
    }).sort((a, b) => a.beat + (a.at ?? place({ beat: 0, part: a.part })) - b.beat - (b.at ?? place({ beat: 0, part: b.part })));
    solo.plan = blocks.map(({ role, at }, index) => ({ role, from: at / beatsPerBar, to: (blocks[index + 1]?.at ?? total) / beatsPerBar }));
    return solo;
  }

  // When a note sounds, in beats after its own beat. Soloists sit a touch behind on the beat.
  function noteOffset(note, bpm, straight) {
    const late = (note.late || 0) * (bpm / 60) * (bpm > 220 ? 0.5 : 1);
    const inBeat = note.at !== undefined ? note.at + late : note.part === "&" ? offBeat(bpm, straight) + late * 0.3 : note.part === "t" ? 1 / 3 + late : note.part === "T" ? 2 / 3 + late * 0.5 : late;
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
  return { buildSolo, defaultFeel, noteOffset, thinComping, planTurn, place, styles: list };
});
