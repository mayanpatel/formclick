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
      id: "kelly", instrument: "piano", name: "Bluesy", player: "Piano 1: happy, bluesy",
      line: 0.36, low: 58, high: 78, centre: 69, outside: 0, blue: true, slide: 0.45, touch: 1, late: 0.018,
      4: {
        short: ["1&* 2+ 2&-!", "1*! 2&-.", "2&* 3+ 3&-~", "1* 1t+ 1T+ 2^! 2&-", "1&*. 2&=. 3^~", "1* 1&+ 2- 2&-!."],
        ideas: ["1&* 2+ 2&^! 3&^g~ 5- 5&- 6-.", "2&* 3- 3t+ 3T+ 4+ 4&+! 5&-~", "1*! 1&- 2- 2&+ 3&+~", "3* 3&+ 4+ 4&+! 5- 5&-~", "1* 1&+ 2&-!~ 4+ 4&-~", "1&*. 2&=. 3&=! 4&^g~ 6-"],
        lifts: ["1*! 1t- 1T- 2- 2&- 3- 3&- 4+~ 5&* 6+ 6&+ 7+ 7&+!", "1* 1t+ 1T+ 2+! 2&+ 3+ 3&+ 4+ 4&- 5- 5&+ 6&^!d~", "2&* 3+ 3&+ 4- 4t+ 4T+ 5^! 5&- 6- 6&- 7&-~", "1*! 1&= 2&- 3^! 3&= 4&- 5-~ 7* 7&+"],
        ends: ["1*d! 1&^ 2- 2&-~ 4- 4&+ 5+ 5&- 6&- 7-. 7&^!.", "1&* 2- 2&- 3- 3&- 4- 4&+ 5-! 5&- 6&-. 7-.", "1*! 1t- 1T- 2- 2&- 3&- 4-~ 6&^. 7-!.", "2* 2&+ 3&^g~ 5- 5&- 6- 6&-!.", "1&* 2+ 2&-! 3&- 4- 4&- 5&- 9-!."]
      }
    },
    {
      id: "evans", instrument: "piano", name: "Singing", player: "Piano 2: quiet, singing",
      line: 0.3, low: 60, high: 78, centre: 70, outside: 0.5, displaces: true, touch: 0.88, late: 0.012,
      4: {
        short: ["2* 2&+ 3+~", "1&* 2+ 2&^!~", "1* 1&- 2^~", "2&* 3- 3&^~"],
        ideas: ["2* 2&+ 3+~ 5&- 6-~", "1&* 2+ 2&+! 4- 4&-~", "1* 1&+ 2^~ 4- 4&+ 5-~", "2&* 3- 3&^~ 5&-~", "1&* 2&+ 3&+~ 5- 5&-~"],
        lifts: ["1*! 1&- 2- 2&^! 3- 3&- 4^! 4&- 5- 5&^!~", "1*d! 2&+d 4+d! 5&-d 7+d~", "1* 1&+ 2+ 2&+ 3+ 3&+ 4+ 4&+! 5- 5&- 6- 6&-~", "2&* 3+ 3t+ 3T+ 4+! 4&- 5- 5&+ 6-~"],
        ends: ["1&* 2- 2&+ 3&-~ 5- 5&- 6&-~", "2* 2&+ 3+! 3&- 4- 4&- 5-~", "1* 1&+ 2+ 3- 3&- 4&-d~", "2&* 3&-~ 5- 6-d~"]
      }
    },
    {
      id: "chambers", instrument: "bass", name: "Running lines", player: "Bass 1: busy, flowing",
      line: 0.2, low: 33, high: 57, centre: 45, outside: -0.35, touch: 1, late: 0.01, endsLow: true,
      4: {
        short: ["1&* 2^ 2&+ 3+! 3&-", "1* 1&+ 2- 2&-!", "1*! 1&- 2- 2&+", "2&* 3+ 3&+! 4-"],
        ideas: ["1&* 2^ 2&+ 3+! 3&- 4- 4&- 5- 5&- 6+ 6&+ 7+!", "1*! 1&- 2- 2&-~ 4^ 4&- 5- 5&+ 6+~", "1* 1&+ 2&+!~ 4- 4&+ 5+! 5&- 6- 6&-", "1&* 2+ 2&+ 3+ 3&^! 4- 4&- 5-~", "2* 2&- 3- 3&+ 4+ 4&+ 5+! 5&-."],
        lifts: ["1* 1&+ 2+ 2&+ 3^! 3&- 4- 4&- 5- 5&- 6- 6&+ 7+ 7&+ 8+ 8&-", "1* 1t+ 1T+ 2^! 2&- 3- 3&- 4- 4&+ 5+ 5&+ 6- 6&- 7-~", "1*! 1&- 2- 2&- 3- 3&+ 4+ 4&+ 5+! 5&+ 6- 6&- 7- 7&+ 8+ 8&+"],
        ends: ["1*! 1&+ 2&- 3- 3&+ 4+ 4&- 5- 5&- 6&v!~", "1&* 2- 2&- 3+ 3&- 4- 4&- 5-! 6&v~", "1* 1&+ 2- 2&- 3- 3&- 4- 4&- 5-~ 6&-!."]
      }
    },
    {
      id: "haden", instrument: "bass", name: "Simple song", player: "Bass 2: deep, simple",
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
      id: "cannonball", instrument: "sax", name: "Soulful", player: "Sax 1: joyful, soulful",
      line: 0.34, doubles: 0.45, low: 53, high: 80, centre: 67, outside: -0.25, blue: true, slide: 0.5, touch: 1, late: 0.008, vibrato: true,
      4: {
        short: ["1&* 2+ 2&^!~", "1*! 1t- 1T+ 2- 2&-!.", "2&* 3+ 3&-!~", "1* 1&+ 2+ 2&-!", "1&*! 2- 2&-~"],
        ideas: ["1&* 2+ 2t+ 2T+ 3^!g~ 4&- 5- 5&- 6-~", "1*! 1&- 2- 2t+ 2T+ 3+ 3&- 4- 4&^!~ 6-.", "2&* 3+ 3&+ 4^!g 4&- 5- 5&- 6-!~", "1* 1&+ 2&-!. 3&^! 4- 4&- 5-~", "1&*g~ 3- 3&- 4- 4t+ 4T- 5- 5&-~"],
        lifts: ["1*! 1t+ 1T+ 2+ 2&- 3- 3&+ 4+ 4&+ 5^! 5&- 6- 6&- 7- 7&+ 8+ 8&-", "1* 1&+ 2+ 2t+ 2T- 3- 3&- 4^! 4&- 5- 5t+ 5T+ 6+ 6&- 7-~", "1&* 2+ 2&+ 3+ 3&^!g~ 5- 5t- 5T- 6- 6&+ 7+ 7&+!~"],
        ends: ["1*! 1&- 2- 2t+ 2T- 3- 3&- 4- 4&- 5+!g~ 7-.", "1&*g~ 3- 3&- 4- 4&- 5- 6&^!~", "1* 1t+ 1T+ 2^! 2&- 3- 3&- 4- 4&+ 5-!~", "1&* 2+ 2&-! 3&- 4- 4&- 5-! 6&-."]
      }
    },
    {
      id: "desmond", instrument: "sax", name: "Lyrical", player: "Sax 2: light, lyrical",
      line: 0.45, doubles: 0.12, low: 58, high: 81, centre: 71, outside: 0.6, sequence: true, slide: 0.12, touch: 0.84, late: 0.022, vibrato: true,
      4: {
        short: ["2* 2&+ 3^~", "1* 2- 2&+ 3+~", "1&* 2- 2&^~", "1*~ 2&- 3+"],
        ideas: ["2* 2&+ 3^!~ 5- 5&- 6-~", "1* 1&- 2- 2&^~ 4- 4&- 5-~", "1*~ 2&- 3+ 3&+ 4+~ 6-", "2&* 3+ 3&- 4+!~ 5&- 6-~", "1* 2+ 2&- 3^~ 5- 5&+ 6-~"],
        lifts: ["1* 1&- 2- 2&^! 3- 3&- 4^ 4&- 5- 5&^!~", "1* 1&+ 2+ 2&^ 3- 3&- 4+ 4&+ 5^!~ 7- 7&-", "2* 2&+ 3+ 3&+ 4+ 4&+ 5^!~ 6&- 7- 7&-"],
        ends: ["1* 1&- 2- 2&+ 3-~ 4&- 5- 5&- 6-~", "2* 2&- 3- 3&- 4-~ 5&+ 6-~", "1&* 2+ 2&- 3- 3&+ 4-~ 6-~"]
      }
    },
    {
      id: "monk", instrument: "piano", name: "Angular", player: "Piano 3: spiky, spacious",
      low: 55, high: 80, centre: 67, outside: 0.2, displaces: true, sparse: true, crushed: true, wholeTone: true, touch: 1.06, late: 0.014,
      4: {
        short: ["1&*!d. 2&=!d.", "1*!. 2&^!~", "2*. 2&=. 3v!d~", "1&*! 2v. 3&^!d."],
        ideas: ["1*!d. 2&=!d. 4^!~", "2&*. 3=. 3&=! 5v!d~", "1&* 2^!. 4v. 4&^!d~", "1*!. 3&=!. 5v 5&^!~", "2*! 2&-. 5=! 5&-d~"],
        lifts: ["1*! 1&- 2- 2&- 3- 3&- 4- 4&- 5-!d~", "1&*!d. 2&=!d. 3&=!d. 5v! 5&^!. 7v~", "1* 1t+ 1T+ 2+ 2t+ 2T+ 3+!d. 5v!d~", "1*!. 2^!. 3&v!. 5^!d. 6&=!d."],
        ends: ["1&*! 2v. 3&^!d. 5v!d~", "1*!d. 2&=!d. 5v!. 6&=!.", "2* 2&-! 4v!d~ 7-!.", "1&*. 2=. 2&=! 5v!d."]
      }
    },
    {
      id: "rollins", instrument: "sax", name: "One idea", player: "Sax 3: patient, playful",
      line: 0.5, doubles: 0.12, low: 52, high: 77, centre: 63, outside: 0.3, thematic: true, slide: 0.2, touch: 1.02, late: 0.012, vibrato: true,
      4: {
        short: ["1&*. 2-!~", "1*! 2&=. 3v!.", "2&*. 3-!.", "1*. 1&=. 2&v!~"],
        ideas: ["1&*. 2-!. 3&=. 4-!~ 6*.", "1*!. 2&*. 3-!. 5*. 5&-!~", "2&*. 3-!. 4&=. 5-!. 6&=.", "1*. 1&=. 2&v!~ 5*. 5&=. 6&^!~", "1&*! 2&v. 3&^! 5- 5&-."],
        lifts: ["1*!. 1&=. 2+!. 2&=. 3+!. 3&=. 4+!. 5v~ 6&^!. 7-", "1* 1&+ 2+ 2&+! 3&=!. 4&=!. 5&- 6- 6&- 7-~", "1&*! 2- 2&- 3^! 3&- 4- 4&^! 5- 5&- 6-~"],
        ends: ["1&*. 2-!. 3&=. 4-!. 5&*. 6-!.", "1* 1&+ 2- 2&-!. 4v!. 5&^. 6-!~", "1&*. 2-!. 4*. 4&-! 6v!~"]
      }
    },
    {
      id: "lafaro", instrument: "bass", name: "High and quick", player: "Bass 3: high, restless",
      line: 0.3, low: 38, high: 60, centre: 53, outside: 0.2, touch: 0.94, late: 0.004, vibrato: true,
      4: {
        short: ["1* 1t+ 1T+ 2^!~", "1&* 2^! 2t- 2T- 3-", "2* 2t- 2T- 3- 3&^~"],
        ideas: ["1* 1t+ 1T+ 2^! 2t- 2T- 3- 3t- 3T- 4-~ 5&^!~", "1&* 2+ 2&^! 3- 3t- 3T- 4- 5^ 5t- 5T- 6-~", "2* 2t+ 2T+ 3^!~ 4&- 5- 5t- 5T- 6-~", "1*! 1&- 2^ 2&- 3^! 3&- 4- 4t- 4T- 5-~"],
        lifts: ["1* 1t+ 1T+ 2+ 2t+ 2T+ 3^! 3t- 3T- 4- 4t- 4T- 5^! 5t- 5T- 6- 6&- 7-~", "1* 1&+ 2+ 2&^ 3- 3t+ 3T+ 4+ 4&^!~ 6- 6t- 6T- 7-", "1&* 2+ 2t+ 2T+ 3^! 3&- 4^! 4&- 5^!~ 6&- 7- 7&-"],
        ends: ["1*! 1t- 1T- 2- 2t- 2T- 3^ 3&- 4- 4&- 5-!~", "1&* 2^! 2t- 2T- 3- 3&- 4- 4&^ 5-~ 6&-.", "1* 1t+ 1T+ 2^!~ 3&- 4- 4t- 4T- 5- 6v!~"]
      }
    },
    {
      id: "hancock", instrument: "piano", name: "Open and quick", player: "Piano 4: open, curious",
      line: 0.4, low: 55, high: 81, centre: 70, outside: 0.05, displaces: true, touch: 0.97, late: 0.008,
      4: {
        short: ["1&* 2+ 2&- 3^!", "2* 2&- 3&^!.", "1&*. 2&=. 3+ 3&-~", "2&* 3- 3&- 4^!."],
        ideas: ["1&* 2+ 2&+ 3- 3&- 4&^!.", "2* 2&- 3- 3&+ 4+ 4&^!~", "1&*. 2&=. 3^! 3&- 4- 4&-.", "2&* 3+ 3&- 4- 4&- 5- 5&^!.", "1* 1&- 2- 2&^ 3- 3&- 4-!."],
        lifts: ["1* 1&+ 2+ 2&+ 3- 3&+ 4+ 4&+ 5+ 5&- 6+ 6&+ 7^!~", "1&*! 2- 2&- 3&^! 4- 4&- 5&^! 6- 6&- 7-~", "1* 1&- 2+ 2&+ 3- 3&- 4+ 4&+ 5^! 5&- 6- 6&- 7- 7&-!."],
        ends: ["1* 1&- 2- 2&+ 3- 3&- 4- 4&^!. 6&*.", "1&* 2+ 2&- 3- 3&- 4- 4&+ 5-! 6&^!.", "2* 2&+ 3- 3&- 4- 4&- 5- 5&-~"]
      }
    },
    {
      id: "gordon", instrument: "sax", name: "Big and relaxed", player: "Sax 4: big, relaxed",
      line: 0.4, doubles: 0.16, low: 50, high: 77, centre: 62, outside: 0, blue: true, slide: 0.35, touch: 1.04, late: 0.034, vibrato: true,
      4: {
        short: ["1* 1&+ 2+ 2&^!~", "1*! 2- 2&-!~", "1&* 2+ 3-!~", "1*! 1&= 2^! 2&-~"],
        ideas: ["1* 1&+ 2+ 2&+ 3^!g~ 4&- 5- 5&- 6-~", "1*! 1&= 2+! 2&= 3+!~ 4&- 5-~", "1&* 2+ 2&^! 3- 3&- 4- 4&- 5-!~", "1*g~ 2&- 3- 3&+ 4+ 4&- 5-~", "2* 2&- 3- 3&+ 4^!~ 5&- 6-~"],
        lifts: ["1* 1&+ 2+ 2&+ 3^! 3&- 4- 4&+ 5+ 5&+ 6^! 6&- 7- 7&-", "1*! 1&- 2+ 2&- 3+! 3&- 4+ 4&- 5+! 5&- 6+ 6&-!~", "1&* 2+ 2&+ 3+ 3&^!g~ 5- 5&- 6- 6&+ 7+ 7&-"],
        ends: ["1*! 1&- 2- 2&- 3- 3&+ 4- 4&- 5-!g~", "1* 1&+ 2^! 2&- 3- 3&- 4- 4&-! 6*~", "1&*g~ 3- 3&- 4- 4&- 5-! 5&-."]
      }
    },
    {
      id: "brown", instrument: "bass", name: "Bluesy and solid", player: "Bass 4: solid, bluesy",
      line: 0.24, low: 31, high: 57, centre: 45, outside: -0.2, blue: true, touch: 1.06, late: 0.006, endsLow: true,
      4: {
        short: ["1*! 1t- 1T+ 2+ 2&-!", "1&* 2+! 2&= 3-!~", "1*! 2t- 2T- 3-!", "1* 1&+ 2^! 2&-."],
        ideas: ["1*! 1t- 1T+ 2+ 2&-! 3&- 4- 4&+ 5-!~", "1&* 2+! 2&= 3-! 4* 4t+ 4T+ 5+! 5&-~", "1*! 1&= 2^! 2&- 3- 3t- 3T- 4- 5-!~", "1* 1&+ 2+ 2&+! 3&=! 4- 4&- 5-~"],
        lifts: ["1* 1t+ 1T+ 2+! 2t- 2T- 3+! 3t+ 3T+ 4+! 4&- 5- 5t- 5T- 6- 6&-!", "1*! 1&- 2+! 2&- 3+! 3&- 4+ 4&+ 5^! 5&- 6- 6&- 7-~", "1* 1&+ 2+ 2&+ 3^! 3t- 3T- 4- 4&- 5+! 5t- 5T- 6-~"],
        ends: ["1*! 1t- 1T- 2- 2&- 3+! 3t- 3T- 4- 4&- 5v!~", "1&* 2+! 2&- 3- 3&- 4- 4&+ 5-! 6&v!.", "1*! 1&= 2^! 2&- 3- 3&- 4- 5v!d~"]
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
      id: "philly", instrument: "drums", name: "Snare talk", player: "Drums 1: crisp, witty", shifts: true, late: 0.004,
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
      id: "roach", instrument: "drums", name: "Melodic", player: "Drums 2: melodic, balanced", late: 0.004,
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
    },
    {
      id: "elvin", instrument: "drums", name: "Rolling triplets", player: "Drums 3: rolling triplets", crosses: true, late: 0.012,
      4: {
        calls: ["1/s 1t/S 1T/K 2/s 2t/H 2T/K 3/s 3t/L 3T/K 4/S", "1/S 1t/s 1T/K 2t/S 2T/K 3/H 3T/K 4t/L 4T/K", "1/K 1t/S 1T/S 2/K 2t/H 2T/H 3/K 3t/L 3T/L 4/K", "1t/S 1T/K 2t/S 2T/K 3/H 3t/h 3T/L 4/K 4T/S", "1/S+K 1T/L 2t/H 2T/K 3/s 3t/S 3T/K 4T/S"],
        tails: ["3/s 3t/S 3T/K 4/s 4t/L 4T/K", "3t/H 3T/L 4/K 4T/S", "3/S 3T/K 4t/L 4T/L", "3/H 3t/h 3T/K 4/L 4t/l 4T/K"],
        bridges: ["1/S 1t/H 1T/K 2/S 2t/H 2T/K 3/S 3t/L 3T/K 4/S 4t/L 4T/K", "1/H+K 1t/s 1T/s 2/L 2t/s 2T/K 3/H 3t/s 3T/s 4/L+K 4T/S", "1/K 1t/L 1T/L 2/K 2t/H 2T/H 3/K 3t/S 3T/S 4/K+C 4T/S"],
        ends: ["1/S 1t/H 1T/K 2/S 2t/L 2T/K 3/S 3t/S 3T/K 4/L 4T/S 5/C+K", "1/K 1t/H 1T/H 2/K 2t/L 2T/L 3/K 3t/S 3T/S 4/K 4t/L 4T/L 5/C+K", "1/S+K 1T/L 2t/H 2T/K 3/S 3T/L 4t/S 4T/K+C"],
        rolls: ["1/z:2 3t/H 3T/L 4/K 4T/S", "1/L 1T/K 2/z:2 4/S 4T/K"],
        longRolls: ["1/z:4 5/H 5t/H 5T/K 6/L 6t/L 6T/K 7/S 7T/K 8/S", "1/K 1T/L 2/z:5 7/H 7T/L 8/K 8T/S"],
        rollEnds: ["1/z:3 4/S 4t/L 4T/L 5/C+K", "1/S 1t/H 1T/K 2/z:2 4/L 4T/K 5/C+K"],
        across: ["1/S 1t/H 1T/K 2/L 2T/K 3t/S 3T/K", "1/H 1T/L 2t/S 2T/K 3/S", "1/S+K 1T/H 2/L 2t/L 2T/K 3/s 3T/S"],
        time: ["1/d 1T/k 2/d+p 2T/d 3/d 3t/s 4/d+p 4T/d", "1/d 2/d+p 2t/S 2T/d 3/d 3T/K 4/d+p 4T/d+s"]
      },
      3: {
        calls: ["1/s 1t/S 1T/K 2/s 2t/H 2T/K 3/L 3T/K", "1/S 1T/K 2t/H 2T/K 3/L 3T/S", "1/K 1t/S 1T/S 2/K 2t/H 2T/H 3/L"],
        tails: ["3/S 3t/L 3T/K", "3/H 3T/K", "3t/L 3T/L"],
        bridges: ["1/S 1t/H 1T/K 2/S 2t/L 2T/K 3/S 3t/L 3T/K", "1/K 1t/L 1T/L 2/K 2t/H 2T/H 3/K+C 3T/S"],
        ends: ["1/S 1t/H 1T/K 2/S 2t/L 2T/K 3/L 3T/S 4/C+K", "1/K 1t/H 1T/H 2/K 2t/L 2T/L 3/S 3T/K+C"],
        rolls: ["1/z:2 3/L 3T/K"],
        longRolls: ["1/z:4 5/H 5t/H 5T/K 6/L 6T/K"],
        rollEnds: ["1/z:2 3/S 3t/L 3T/L 4/C+K"],
        across: ["1/S 1T/K 2t/L 2T/K", "1/H 1t/H 1T/K 2/L"],
        time: ["1/d 1T/k 2/d+p 2T/d 3/d 3t/s"]
      }
    },
    {
      id: "blakey", instrument: "drums", name: "Rolls and thunder", player: "Drums 4: dramatic rolls", late: 0.008,
      4: {
        calls: ["1/z:1.8 3/S 3&/K 4/S", "1/S 2&/S 3/K 4/z:0.9", "1/K 1t/H 1T/H 2/K 3/K 3t/L 3T/L 4/S", "1/X 2/X 2&/X 3&/K 4/S", "1/S 1&/S 2/z:1.8 4/S+K", "1/K 1T/S 2/K 2T/S 3/H 3T/L 4/K"],
        tails: ["3/z:1.8 4&/S", "3/K 3t/L 3T/L 4/S", "3/S 3&/K 4/S+K", "3/H 3T/H 4/L 4T/K"],
        bridges: ["1/K 1t/H 1T/H 2/K 2t/L 2T/L 3/K 3t/H 3T/H 4/K 4t/L 4T/L", "1/S+K 2/S 2T/s 3/S+K 4/S 4T/s", "1/z:2.8 4/S 4&/S+K"],
        ends: ["1/z:2.8 4/S+K 5/C+K", "1/K 1t/H 1T/H 2/L 2T/L 3/z:1.8 5/C+K", "1/S 2/S 2T/S 3/S+K 3T/S 4/S+K 5/C+K"],
        rolls: ["1/z:3 4/S 4&/K", "1/S 2/z:2.5 4&/S+K", "1/K 1&/S 2/z:2.8 5/C+K"],
        longRolls: ["1/z:7 8/S+K", "1/S 1&/K 2/z:5.8 8/S 8&/K", "1/z:4 5/K 5t/H 5T/H 6/K 6t/L 6T/L 7/z:1.8"],
        rollEnds: ["1/z:3.8 5/C+K", "1/S 1&/K 2/z:2.8 5/C+K"],
        across: ["1/K 1t/H 1T/H 2/K 3/S", "1/X 1&/X 2&/K", "1/S 2/z:1.8"],
        time: ["1/d+k 1T/d 2/d+p 2T/d 3/d+k 3T/d 4/d+p 4T/d", "1/d 2/d+p+X 2T/d 3/d 4/d+p+X 4T/d"]
      },
      3: {
        calls: ["1/z:1.8 3/S 3&/K", "1/K 1t/H 1T/H 2/K 3/L", "1/S 2/z:1.8"],
        tails: ["3/S+K", "3/K 3T/S", "3/z:0.9"],
        bridges: ["1/K 1t/H 1T/H 2/K 2t/L 2T/L 3/K 3t/S 3T/S", "1/S+K 2/S 2T/s 3/S"],
        ends: ["1/z:2.8 4/C+K", "1/K 1t/H 1T/H 2/L 2T/L 3/S 4/C+K"],
        rolls: ["1/z:2 3/S+K", "1/S 2/z:1.8"],
        longRolls: ["1/z:4.8 6/S+K"],
        rollEnds: ["1/z:2.8 4/C+K"],
        across: ["1/K 1T/H 2/L", "1/S 2/K"],
        time: ["1/d+k 1T/d 2/d+p 2T/d 3/d"]
      }
    }
  ];
  const drumNames = { S: "snare", X: "cross", H: "htom", L: "ltom", K: "kick", C: "crash", D: "ride", P: "pedal", Z: "buzz" };

  const place = ({ beat, part }) => beat + ({ "&": 0.62, t: 0.333, T: 0.667, e: 0.25, i: 0.5, a: 0.75 }[part] || 0); // e, i and a are double time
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

  const scatter = (seed, key) => { const value = Math.sin(seed * 12.9898 + key * 78.233) * 43758.5453; return value - Math.floor(value); };

  // Where the parts of the turn go. Normally every two bars. With the shape of a song's melody they start where its phrases
  // start and stop where it breathes. A long phrase holds two parts. Only starts and lengths are known, never the notes.
  function layOut(bars, beatsPerBar, shape) {
    const total = bars * beatsPerBar;
    const size = beatsPerBar * 2;
    if (bars === 1) return [{ role: "whole", theme: 0, at: 0, room: total, last: true }];
    if (!shape) {
      const plan = planTurn(Math.floor(bars / 2));
      return plan.map((part, index) => {
        const last = index === plan.length - 1;
        return { ...part, at: index * size + (last ? (bars % 2) * beatsPerBar : 0), room: size, last };
      });
    }
    const parts = [];
    shape.forEach(({ start, length }) => {
      const from = Math.max(0, start);
      const to = Math.min(total, start + length);
      if (to - from < 2) return;
      const pieces = Math.max(1, Math.round((to - from) / size));
      for (let piece = 0; piece < pieces; piece += 1) {
        const at = from + piece * size;
        parts.push({ at, room: piece === pieces - 1 ? to - at : size, joined: piece > 0 });
      }
    });
    if (!parts.length) return layOut(bars, beatsPerBar, null);
    // The start of a phrase that the turn cuts off is no place to finish, so the one before gets the ending and room to land.
    if (parts.length > 2 && parts.at(-1).room < size * 0.75 && !parts.at(-1).joined) {
      parts.pop();
      parts.at(-1).room = total - parts.at(-1).at;
    }
    const plan = planTurn(parts.length);
    return parts.map((part, index) => ({ ...part, ...plan[index], shaped: true, last: index === parts.length - 1 }));
  }

  // Moves a part written from beat 1 to its place. The ending is lined up with the end of the turn instead.
  function settle(notes, { at, room, last, shaped }, size, total, toTheEnd = false) {
    if (!shaped) return moveBy(notes, at);
    const moved = moveBy(notes, last && (toTheEnd || room < size) ? total - size : at - notes[0].beat);
    const end = last ? total + 0.1 : at + room - 0.3;
    const kept = moved.filter((note) => place(note) > at - 0.01 && place(note) < end)
      .map((note) => (note.roll ? { ...note, roll: Math.min(note.roll, at + room - note.beat) } : note));
    if (!kept.length) kept.push({ ...notes[0], beat: at, part: "" });
    if (place(kept[0]) > at + 0.1) kept[0] = { ...kept[0], beat: at, part: "" }; // comes in with the tune
    if (last && !toTheEnd && room >= size) Object.assign(kept.at(-1), { held: true, short: false }); // rings on, as the tune's last note does
    return kept;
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
  const asNote = ({ beat, part, move, loud, tune, aim = 0 }) => ({ beat, part, move, accent: loud, held: false, short: false, tune, aim });
  // Bars written out by a reply become blocks of their own. Empty bars are rests.
  const written = ({ bars, shape }, beatsPerBar, convert) => bars
    .map((bar, index) => ({ role: index === 0 ? "state" : index === bars.length - 1 ? "end" : shape === "building" ? "lift" : "repeat", theme: null, at: index * beatsPerBar, room: beatsPerBar, shift: 0, mine: true, last: index === bars.length - 1, notes: bar.map(convert) })) // written from beat 1, and moved into place like any other block
    .filter(({ notes }) => notes.length);
  // Waits half a beat before coming in.
  function holdBack(notes, late) {
    const rest = notes.filter((note) => place(note) >= 0.45);
    return rest.length === notes.length ? notes : rest.length && place(rest[0]) < 1 ? rest : [late(notes[0]), ...rest];
  }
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

  // How the rules lean, each from 0 to 1. Halfway is how each style is written, and the solo is always made that way first.
  // Moving away from halfway then edits it, one more place at a time, so a small move is a small change.
  const defaultFeel = { flow: 0.5, busy: 0.5, repeat: 0.5, across: 0.5, late: 0.5, outside: 0.5, slides: 0.5, cymbals: 0.5, rolls: 0.5, soft: 0.5 };

  function buildSolo({ style: id, bars, beatsPerBar = 4, chords = [], turn = 0, seed = 1, bpm = 140, straight = false, feel = {}, shape = null, model = null, likeness = 0, reply = null }) {
    const drums = drumStyles.find((style) => style.id === id);
    const own = drums || styles.find((item) => item.id === id);
    const like = model && !drums ? Math.min(1, Math.max(0, likeness)) : 0;
    const style = like ? { ...own, low: Math.round(own.low + (model.low - own.low) * like), high: Math.round(own.high + (model.high - own.high) * like), roams: like } : own;
    const words = style?.[beatsPerBar] || (style && !drums && beatsPerBar === 3 ? waltz : null);
    if (!words || !Number.isInteger(bars) || bars < 1) return null;
    // Each kind of choice has its own run of chance, so changing one leaves the others as they were.
    const chance = (kind) => randomFrom(seed * 977 + turn * 53 + 11 + kind * 7919);
    const shared = { style, words, bars, beatsPerBar, turn, seed, bpm, straight, chance, feel: { ...defaultFeel, ...feel }, shape, model, like, reply: reply && reply.bar ? reply : null,
      lean: (name) => ((feel[name] ?? 0.5) - 0.5) * 2, // from -1 to 1
      // Picks a share of the places a rule could apply. Always the same ones first, so more only ever adds to them.
      some: (places, amount, salt) => places
        .map((item) => ({ item, order: scatter(seed * 31 + turn * 7 + salt * 101, item.key) + (item.later || 0) }))
        .sort((a, b) => a.order - b.order).slice(0, amount <= 0 ? 0 : Math.ceil(places.length * Math.min(1, amount))).map(({ item }) => item)
    };
    return drums ? buildDrumSolo(shared) : buildLine(shared, chords);
  }

  // ---- Piano, bass and saxophone ----
  function buildLine({ style, words, bars, beatsPerBar, turn, seed, bpm, straight, chance, feel, shape, model, like, reply, lean, some }, chords) {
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
    const plan = layOut(bars, beatsPerBar, shape);
    const themes = new Map();
    // Replying to someone: their rhythm is the idea. A copy says it all back. An answer starts with it and finishes in this player's words.
    const theirs = reply && reply.kind !== "contrast" && reply.kind !== "own" ? remember(reply.bar.map(asNote)) : null;
    const finish = (at) => {
      const tail = parse(deal(words.short, seed * 7 + 3, turn + at)).filter((note) => place(note) >= beatsPerBar / 2);
      return [...theirs.filter((note) => place(note) < beatsPerBar / 2), ...(tail.length ? tail : closeOff(changeEnd(theirs)).filter((note) => place(note) >= beatsPerBar / 2))];
    };
    const replied = (role, last) => {
      if (reply.kind === "copy") return role === "state" ? [...theirs, ...moveBy(reply.next.map(asNote), beatsPerBar)] : last ? [...theirs, ...moveBy(closeOff(changeEnd(theirs)), beatsPerBar)] : null;
      return role === "state" || role === "whole" ? [...theirs, ...moveBy(role === "whole" ? closeOff(finish(0)) : finish(1), beatsPerBar)] : null;
    };
    const themeOf = (number, isShort) => {
      if (theirs && !themes.has(number)) themes.set(number, { notes: theirs, once: true, pitches: [] });
      if (!themes.has(number)) {
        const text = isShort ? deal(words.short, seed * 7 + 3, pair + number) : deal(words.ideas, seed * 7 + 5, pair + number);
        // In a short turn a one-bar idea is said twice, so it still gets its repeat.
        themes.set(number, { notes: remember(parse(text)), once: isShort, pitches: [] });
      }
      return themes.get(number);
    };

    // Whole octaves that bring a sung line into this player's range.
    const sung = reply ? (reply.bars || [reply.bar]).flat().filter(({ tune }) => tune !== undefined) : [];
    const octaves = sung.length ? 12 * Math.round((style.centre - sung.reduce((sum, { tune }) => sum + tune, 0) / sung.length) / 12) : 0;

    // First the rhythm of the whole turn, block by block.
    const blocks = reply?.bars ? written(reply, beatsPerBar, asNote) : plan.map((part, index) => {
      const { role, theme: number, at, last } = part;
      const isShort = bars <= 4 && deal([true, true, false], seed * 7 + 9, pair);
      const theme = themeOf(style.thematic ? 0 : number, isShort);
      const again = (list) => (theme.once ? [...list, ...moveBy(changeEnd(list), beatsPerBar)] : list);
      const rolls = [random(), random()]; // always drawn, so later blocks don't change when this one does
      let block;
      let shift = 0;
      if (bars === 1) return { ...part, shift, theme: null, notes: parse(deal(words.short, seed * 7 + 3, turn)) };
      const mine = theirs && replied(role, last);
      if (mine) return { ...part, shift, theme, notes: mine, mine: true };
      if (role === "whole") {
        // Two bars: say the idea once and close it, or play one short phrase that finishes.
        block = theme.once ? [...theme.notes, ...moveBy(closeOff(answering ? changeEnd(theme.notes) : theme.notes), beatsPerBar)] : parse(deal(words.ends, seed * 7 + 4, turn));
      } else if (role === "state") block = again(answering ? changeEnd(theme.notes) : theme.notes);
      else if (role === "repeat") {
        block = theme.notes;
        if (style.sequence) shift = rolls[1] < 0.6 ? 3 : -3; // the same shape, higher or lower
        else if (style.displaces) block = displace(block, 1, theme.once ? beatsPerBar : size);
        else if (!style.plain && !style.sparse && !style.thematic && rolls[1] < 0.5) block = decorate(block);
        block = again(style.sequence ? block : changeEnd(block));
      } else if (role === "reply") {
        // A few quiet words, then space.
        block = moveBy(parse(deal(words.short, seed * 7 + 6, turn + index)), rolls[0] < 0.5 && !style.plain ? beatsPerBar : 0);
      } else if ((role === "lift" || role === "peak") && (style.sequence || style.thematic) && rolls[0] < (style.thematic ? 0.7 : 0.35)) {
        block = again(theme.notes); // builds by taking the idea higher
        shift = role === "peak" ? 6 : 4;
      } else if (role === "lift" || role === "peak") block = parse(deal(words.lifts, seed * 7 + 8, turn + index));
      else block = parse(deal(words.ends, seed * 7 + 4, turn));
      return { ...part, shift, theme: block.some((note) => note.from !== undefined) ? theme : null, notes: block };
    });

    // Then how the blocks join up, and any lean the listener has asked for.
    blocks.forEach((block) => {
      block.notes = settle(thin(block.notes, bpm, straight, style.instrument === "bass" ? 215 : 235), block, size, total);
    });
    joinUp(blocks, { size, total, straight, share: (reply?.bars ? 0 : reply ? 0.2 : 0.5) * (style.plain ? 0.8 : style.sparse ? 0.3 : 1.3), random: chance(3), bpm });
    keepMoving(blocks, { style, total, straight, bpm, some, flow: feel.flow });
    if (like) followModel(blocks, { model, like, turn, bars, beatsPerBar, total, bpm, straight, some });
    leanLine(blocks, { style, words, bars, beatsPerBar, total, bpm, straight, lean, some, fresh: (at) => parse(deal(words.ideas, seed * 7 + 5, pair + at)) });
    if (reply?.wait) blocks[0].notes = holdBack(blocks[0].notes, (first) => ({ ...first, beat: 0, part: "&" }));

    // A recorded phrase covers more than an octave, peaks about a third of the way in and then comes down. So does this one.
    if (style.line) {
      const all = blocks.flatMap((block) => block.notes);
      let from = 0;
      all.forEach((note, index) => {
        if (index < all.length - 1 && place(all[index + 1]) - place(note) <= 1.6) return;
        const size = index - from + 1;
        if (size > 5) for (let at = 0; at < size; at += 1) {
          const t = (at % 16) / Math.min(16, size - 1); // a very long phrase makes more than one wave
          all[from + at].aim = (all[from + at].aim || 0) + (t < 0.3 ? -1 + (t / 0.3) * 7 : 6 - ((t - 0.3) / 0.7) * 11) * Math.min(1.2, feel.flow * 2) * (style.instrument === "bass" ? 0.7 : 1);
        }
        from = index + 1;
      });
    }

    // Then the notes themselves.
    const notes = [];
    const noise = (beat, part, pitch) => { const value = Math.sin(seed * 12.9898 + turn * 4.1414 + beat * 78.233 + part.length * 3.7 + pitch * 37.719) * 43758.5453; return value - Math.floor(value); };
    const outside = style.outside || 0;
    blocks.forEach(({ role, theme, last, at, room, shift, notes: block }, index) => {
      const ready = block.map((note) => Object.assign(note, { role, theme }));
      const rest = at + room + (role === "lift" || role === "peak" ? 0 : 1);
      finishLengths(ready, last ? total + 1.5 : Math.min(rest, place(blocks[index + 1].notes[0])), harmony, beatsPerBar * 0.65);
      fitNotes(ready, style, notes, noise, { lift: height[role] * (bars > 4 ? 1 : 0.5), last, shift, outside, flow: style.line ? Math.min(1, feel.flow * 2) : 0, octaves });
      if (theme && !theme.pitches.length) ready.forEach((note) => { if (note.from !== undefined) theme.pitches[note.from] = note.pitch; });
      notes.push(...ready);
    });

    // One line at a time: a held note stops when the next idea begins.
    notes.slice(1).forEach((note, index) => {
      notes[index].length = Math.min(notes[index].length, (place(note) - place(notes[index])) * 0.98);
    });
    // Connected playing holds each note nearer to the next one. Separate playing clips them.
    const joined = lean("across");
    if (joined) notes.forEach((note, index) => {
      const gap = notes[index + 1] ? place(notes[index + 1]) - place(note) : note.length;
      note.length = joined < 0 ? note.length * (1 + joined * 0.45) : note.length + Math.max(0, Math.min(gap * 0.98, 2.6) - note.length) * joined * 0.8;
    });
    const touch = chance(4);
    const slide = style.slide || 0;
    const canSlide = [];
    const push = Math.max(0, lean("late")) * 0.05 + Math.min(0, lean("late")) * 0.03;
    const solo = notes.map((note, index) => {
      const luck = [touch(), touch(), touch()];
      const weight = note.accent ? 0.15 : 0;
      const inside = !note.accent && note.gap < 1 && note.part === "" ? -0.05 : 0;
      const rise = { lift: 0.04, peak: 0.07, reply: -0.08 }[note.role] || 0;
      const above = (note.pitch - style.centre) * 0.006;
      // Within a run the top of each wave speaks and the notes around it tuck in, and a phrase falls away as it ends.
      const before = notes[index - 1];
      const after = notes[index + 1];
      const inRun = before && after && place(note) - place(before) < 0.7 && place(after) - place(note) < 0.7;
      const crest = !inRun ? (before && (!after || place(after) - place(note) > 1.2) ? (note.accent ? -0.12 : -0.08) : 0)
        : note.pitch > before.pitch && note.pitch > after.pitch ? 0.09 : note.pitch < before.pitch && note.pitch < after.pitch ? -0.07 : -0.02;
      const shapeOf = style.line ? crest * Math.min(1.5, feel.flow * 2) : 0;
      const velocity = Math.min(0.98, Math.max(0.45, (0.72 + weight + inside + rise + above + shapeOf + (luck[0] - 0.5) * 0.08) * style.touch));
      const roomBefore = index === 0 || notes[index - 1].gap > 0.5;
      const slides = slide && note.accent && note.length > 0.35 && roomBefore && bpm < 210 && luck[1] < slide * (note.slide ? 1.8 : 0.5);
      if (slide && note.length > 0.3 && bpm < 230 && !note.chromatic) canSlide.push({ key: index, index, on: slides, later: note.accent ? 0 : 1 });
      const pitches = [note.pitch];
      if (note.double && style.instrument !== "sax" && (note.length > 0.6 || style.plain || style.crushed)) pitches.unshift(...under(note, style));
      return {
        beat: note.beat, part: note.part, notes: pitches, length: note.length, velocity, accent: note.accent, grace: slides ? note.pitch - 1 : null,
        late: style.late + (style.line ? feel.flow * 2 * Math.max(0, (style.instrument === "bass" ? 0.014 : 0.028) - style.late) : 0), offLate: style.late * 0.3, swing: like && !straight ? 1 + (model.swing - 1) * like + (offBeat(bpm) / (1 - offBeat(bpm)) - 1) * (1 - like) : 0, push, bend: 70 + 80 * feel.slides, vibrato: Boolean(style.vibrato), drift: (luck[2] - 0.5) * 0.01,
        tied: index > 0 && place(note) - place(notes[index - 1]) - notes[index - 1].length < 0.1 && !note.accent && note.part !== "" // the saxophone runs into these without tonguing
      };
    });
    some(canSlide.filter(({ on }) => !on), lean("slides") * 0.85, 11).forEach(({ index }) => { solo[index].grace = notes[index].pitch - 1; });
    some(canSlide.filter(({ on }) => on), -lean("slides"), 11).forEach(({ index }) => { solo[index].grace = null; });
    solo.plan = outline(blocks, beatsPerBar, total);
    return solo;
  }
  const outline = (blocks, beatsPerBar, total) => blocks.map(({ role, at }, index) => ({ role, from: Math.floor(at / beatsPerBar), to: Math.floor((blocks[index + 1]?.at ?? total) / beatsPerBar) }));

  const isTriplet = (note) => note.part === "t" || note.part === "T";
  // Half-bars of the turn after the first bar, for swapping one idea for another. In three they're whole bars.
  const unitsOf = (bars, beatsPerBar) => {
    const step = beatsPerBar === 4 ? 2 : beatsPerBar;
    const units = [];
    for (let from = beatsPerBar; from < bars * beatsPerBar - (beatsPerBar === 4 ? step : 0); from += step) {
      units.push({ key: from, from, to: from + step, source: from % (bars > 2 ? beatsPerBar * 2 : beatsPerBar), later: from < beatsPerBar * 2 && bars > 2 ? 1 : 0 });
    }
    return units;
  };
  const within = ({ from, to }) => (note) => note.beat >= from && note.beat < to;
  const rhythmOf = (notes, from) => notes.map((note) => `${note.beat - from}${note.part}`).join();
  // Empty places for one more note, on the beat or half-way.
  function gapsIn(notes, from, to, { space = 0.3, parts = ["", "&"], widest = 0 } = {}) {
    const slots = [];
    for (let beat = from; beat < to; beat += 1) {
      parts.forEach((part, index) => {
        const slot = { beat, part };
        if (notes.every((note) => Math.abs(place(note) - place(slot)) > space && !(note.roll && place(slot) > place(note) && place(slot) < place(note) + note.roll))
          && (!widest || notes.some((note) => Math.abs(place(note) - place(slot)) < widest))) slots.push({ key: beat * 4 + index, slot });
      });
    }
    return slots;
  }
  const byPlace = (a, b) => place(a) - place(b);

  function leanLine(blocks, { style, bars, beatsPerBar, total, bpm, lean, some, fresh }) {
    let line = blocks.flatMap((block, index) => block.notes.map((note) => ({ ...note, block: index })));
    const blockAt = (beat) => Math.max(0, blocks.findLastIndex(({ at }) => at <= beat));
    const blank = { accent: false, held: false, short: false, slide: false, double: false };
    const tidy = () => {
      line.sort(byPlace);
      line = line.filter((note, index) => !index || place(note) - place(line[index - 1]) > 0.2);
    };

    const repeat = lean("repeat");
    if (repeat) {
      const first = line.filter((note) => note.beat < beatsPerBar * 2);
      const units = unitsOf(bars, beatsPerBar).filter((unit) => repeat < 0
        || rhythmOf(line.filter(within(unit)), unit.from) !== rhythmOf(first.filter(within({ from: unit.source, to: unit.source + unit.to - unit.from })), unit.source));
      some(units, Math.abs(repeat), 1).forEach((unit, index) => {
        const long = unit.to - unit.from;
        const from = repeat > 0 ? unit.source : (unit.from % (beatsPerBar * 2));
        const source = (repeat > 0 ? first : fresh(2 + index)).filter(within({ from, to: from + long }));
        if (!source.length && repeat < 0) source.push({ ...blank, beat: from, part: "&", move: "*" });
        const swap = source.map((note, at) => ({ ...note, beat: note.beat - from + unit.from, from: undefined, like: repeat > 0 ? note : undefined, move: at || repeat > 0 ? note.move : "*", block: blockAt(unit.from) }));
        line = [...line.filter((note) => !within(unit)(note)), ...swap];
      });
      // The copies look back at the notes they came from, wherever those have ended up.
      tidy();
    }

    const across = lean("across");
    if (across) {
      const lines = [];
      for (let at = beatsPerBar; at <= total; at += beatsPerBar) lines.push({ key: at, at });
      some(lines, Math.abs(across), 2).forEach(({ at }) => {
        const before = line.filter((note) => place(note) >= at - 1.05 && place(note) < at);
        const on = line.find((note) => note.beat === at && note.part === "");
        const early = { beat: at - 1, part: "&" };
        if (across < 0) { // stop short of the bar line
          line = line.filter((note) => !(place(note) >= at - 1.05 && place(note) < at) && !(at === total && note === on));
          return;
        }
        if (at === total) {
          if (!on) line.push({ ...blank, beat: at, part: "", move: "-", accent: true, short: true, block: blocks.length - 1 });
          else line.push({ ...blank, ...early, move: "+", block: blocks.length - 1 });
        } else if (on && !before.some((note) => note.part === "&")) Object.assign(on, early, { accent: true, held: true, short: false }); // arrives early
        else if (on && before.length) { line = line.filter((note) => note !== on); Object.assign(before.at(-1), { held: true, short: false, accent: true }); } // holds over the line
        else if (before.length) line.push({ ...blank, beat: at, part: "", move: "+", held: true, block: blockAt(at) }); // runs on over it
        else line.push({ ...blank, beat: at - 1, part: "", move: "*", block: blockAt(at - 1) }, { ...blank, ...early, move: "+", accent: true, held: true, block: blockAt(at - 1) }); // leads up to it
      });
      tidy();
    }

    const busy = lean("busy");
    if (busy > 0) {
      const slots = gapsIn(line, 0, total, { parts: bpm > 215 ? [""] : ["", "&"], space: 0.34 });
      some(slots, busy * (style.plain ? 0.4 : 0.7), 3).forEach(({ slot, key }) => line.push({ ...blank, ...slot, move: scatter(key, 5) < 0.5 ? "+" : "-", block: blockAt(slot.beat) }));
      tidy();
    } else if (busy < 0) {
      const spare = line.filter((note, index) => index > 0 && index < line.length - 1 && note.part !== "T").map((note) => ({ key: note.beat * 4 + note.part.length, note, later: note.accent || note.held ? 1 : 0 }));
      const gone = new Set(some(spare, -busy * 0.65, 4).map(({ note }) => note));
      line = line.filter((note) => !gone.has(note) && !(note.part === "T" && [...gone].some((other) => other.beat === note.beat && other.part === "t")));
    }

    const outside = lean("outside");
    if (outside > 0) {
      const passing = line.filter((note, index) => line[index + 1] && !note.accent && (style.plain ? place(line[index + 1]) - place(note) < 2.1 : !note.held && place(line[index + 1]) - place(note) < 1.1)).map((note) => ({ key: note.beat * 4 + note.part.length, note, later: note.part === "" ? 0.5 : 0 }));
      some(passing, outside * 0.6, 6).sort((a, b) => byPlace(a.note, b.note)).forEach(({ note }) => { note.chromatic = true; });
    } else if (outside < 0) some(line.map((note) => ({ key: note.beat * 4 + note.part.length, note })), -outside, 6).forEach(({ note }) => { note.plain = true; });

    blocks.forEach((block, index) => { block.notes = line.filter((note) => note.block === index); });
    for (let index = blocks.length - 1; index >= 0; index -= 1) if (!blocks[index].notes.length && blocks.length > 1) blocks.splice(index, 1);
    blocks.at(-1).last = true;
  }

  // Real players run on. In a study of 456 recorded solos a phrase averages 17 notes and long lines fill 40% of the time, so
  // some of the gaps between ideas are played through, in waves that turn every few notes. The rest are left as breaths.
  function keepMoving(blocks, { style, total, straight, bpm, some, flow, longest = 20 }) {
    const share = Math.min(1, (style.line || 0) * flow * 2);
    if (!share) return;
    const line = blocks.flatMap((block, index) => block.notes.map((note) => ({ note, block: index })));
    const breathes = (index) => blocks[index].shaped && !blocks[index].joined && index % 2 === 1; // still breathes with the tune at every other phrase
    const gaps = line.slice(0, -1).map(({ note, block }, index) => {
      const next = line[index + 1];
      return { key: Math.round(place(note) * 4), note, next: next.note, block, crosses: next.block !== block, later: note.short ? 0.4 : note.part === "&" && (note.accent || note.held) ? 0.35 : 0, index, size: place(next.note) - place(note), closed: next.block !== block && breathes(next.block) };
    }).filter(({ size, closed, block }) => size > 0.9 && size < 3.7 && !closed && !blocks[block].mine);
    const chosen = new Set(some(gaps, share, 21));
    let since = 0;
    let up = false;
    const fill = new Map();
    line.forEach((item, index) => {
      since += 1;
      const gap = gaps.find((one) => one.index === index);
      if (!gap) { if (line[index + 1] && place(line[index + 1].note) - place(item.note) > 1.6) since = 0; return; }
      const extra = [];
      if (chosen.has(gap) && since < longest) {
        const from = place(gap.note);
        const to = place(gap.next);
        for (let beat = gap.note.beat; beat < to; beat += 1) (bpm > 235 ? [""] : ["", "&"]).forEach((part) => {
          const at = place({ beat, part });
          if (at > from + 0.3 && at < to - 0.3) extra.push({ beat, part, accent: false, held: false, short: false });
        });
      }
      if (!extra.length) { if (gap.size > 1.6) since = 0; return; }
      extra.forEach((note, at) => {
        if ((since + at) % 5 % 2 === 0) up = !up;
        note.move = at === 0 && gap.size > 2.5 ? "*" : up ? "+" : "-";
      });
      Object.assign(gap.note, { held: false, short: false });
      since += extra.length;
      fill.set(item.block, [...(fill.get(item.block) || []), ...extra]);
    });
    fill.forEach((extra, index) => { blocks[index].notes = [...blocks[index].notes, ...extra].sort(byPlace); });
    // Recorded phrases mostly end off the beat, with a last short note dropped in after it.
    const stops = blocks.flatMap((block, index) => (block.mine ? [] : block.notes).map((note, at) => ({ key: Math.round(place(note) * 4) + 1, note, block, next: block.notes[at + 1] || blocks[index + 1]?.notes[0] })))
      .filter(({ note, next }) => note.part === "" && next && place(next) - place(note) > 1.5);
    some(stops, Math.min(1, flow * 1.3), 23).forEach(({ note, block }) => {
      Object.assign(note, { held: false, short: false });
      block.notes.push({ beat: note.beat, part: "&", move: "-", accent: false, held: false, short: true });
      block.notes.sort(byPlace);
    });
    if (style.doubles && !straight && bpm >= 60 && bpm < 170) doubleUp(blocks, { style, flow, total, some });
  }

  // Leans a solo towards the habits of a real one: how busy each part of it is, how high it sits and how often it plays across
  // the beat. "model" holds only those measurements. It has no notes, phrases or rhythms, so there's nothing to copy.
  // Every edit is counted, so the result lands "like" of the way from this player's usual solo to the real one's figures.
  function followModel(blocks, { model, like, turn, bars, beatsPerBar, total, bpm, straight, some }) {
    const { sections } = model;
    const span = model.sectionBars * beatsPerBar;
    const first = bars < model.sectionBars * sections.length / 2 ? turn * Math.max(1, Math.round(bars / model.sectionBars)) : 0;
    let line = blocks.flatMap((block, index) => block.notes.map((note) => ({ ...note, block: index })));
    const blockAt = (beat) => Math.max(0, blocks.findLastIndex(({ at }) => at <= beat));
    const blank = { accent: false, held: false, short: false, slide: false, double: false };
    for (let from = 0, part = first; from < total; from += span, part += 1) {
      const to = Math.min(total, from + span);
      const { density, height, across } = sections[part % sections.length];
      const here = () => line.filter((note) => note.beat >= from && note.beat < to);
      const salt = 31 + part;
      // Across the beat: a note on the beat gives way to the off-beat before it, which rings over.
      const isAcross = (note, list) => note.part !== "" && !list.some((other) => other !== note && place(other) > place(note) && place(other) <= note.beat + 1.05);
      const list = here().sort(byPlace);
      const share = list.length ? list.filter((note) => isAcross(note, list)).length / list.length : 0;
      const wanted = Math.round((across - share) * like * list.length);
      const ripe = list.filter((note, index) => index && note.part === "" && !note.accent && place(note) - place(list[index - 1]) < 0.7 && note.beat > from).map((note) => ({ key: note.beat, note }));
      if (wanted > 0) {
        const gone = new Set(some(ripe, wanted / Math.max(1, ripe.length), salt).map(({ note }) => note));
        gone.forEach((note) => { const lead = list[list.indexOf(note) - 1]; Object.assign(lead, { accent: true, held: true, short: false }); });
        line = line.filter((note) => !gone.has(note));
      }
      // Busier or barer, a beat at a time. Above eight notes a bar it has to be double time.
      const goal = here().length + (density * (to - from) / beatsPerBar - here().length) * like;
      const beats = Array.from({ length: to - from }, (_, index) => ({ key: from + index, beat: from + index }));
      const order = some(beats, 1, salt + 40);
      if (here().length < goal) {
        const canDouble = !straight && bpm < 170;
        for (const { beat } of order.filter((item) => item.beat % 2 === 0)) { // two beats at a time
          if (here().length >= goal - 1) break;
          const old = line.filter((note) => note.beat >= beat && note.beat < beat + 2);
          const calm = old.length < 3;
          const parts = !calm && canDouble && old.length < 7 ? ["", "e", "i", "a"] : ["", "&"];
          if (beat + 2 > total - 2 || (parts.length === 2 && old.length > 3)) continue;
          if (calm && scatter(beat, salt) < 0.35) continue; // some rests stay
          const fresh = [0, 1].flatMap((step) => parts.map((name) => ({ ...blank, beat: beat + step, part: name })));
          let up = scatter(beat, salt + 1) < 0.5;
          fresh.forEach((note, index) => { if (index % 3 === 2) up = !up; note.move = index ? (up ? "+" : "-") : "*"; note.block = blockAt(note.beat); });
          line = [...line.filter((note) => !old.includes(note)), ...fresh];
        }
      } else {
        const spare = here().filter((note) => !note.accent && !note.held && note.part !== "t" && note.part !== "T").map((note) => ({ key: place(note) * 4, note }));
        const gone = new Set(some(spare, (here().length - goal) / Math.max(1, spare.length), salt + 80).map(({ note }) => note));
        line = line.filter((note) => !gone.has(note));
      }
      here().forEach((note) => { note.aim = (height - model.height) * like; });
    }
    line.sort(byPlace);
    blocks.forEach((block, index) => { block.notes = line.filter((note) => note.block === index); });
    for (let index = blocks.length - 1; index >= 0; index -= 1) if (!blocks[index].notes.length && blocks.length > 1) blocks.splice(index, 1);
    blocks.at(-1).last = true;
  }

  // A burst of double time: two beats of an unbroken line become sixteenths.
  function doubleUp(blocks, { style, flow, total, some }) {
    const places = blocks.flatMap((block, index) => {
      const list = [];
      for (let from = Math.ceil(block.at); from + 2 <= Math.min(total - 2, block.at + block.room); from += 2) {
        const inside = block.notes.filter((note) => note.beat >= from && note.beat < from + 2);
        const shared = blocks.some((other) => other !== block && other.notes.some((note) => place(note) >= from - 0.1 && place(note) < from + 2));
        if (!shared && !block.mine && inside.length >= 3 && inside[0].part === "" && inside[0].beat === from) list.push({ key: from, from, index, inside, later: { lift: 0, peak: 0, end: 0.3 }[block.role] ?? 0.6 });
      }
      return list;
    });
    some(places, style.doubles * flow, 22).forEach(({ from, index, inside }) => {
      const kept = blocks[index].notes.filter((note) => !inside.includes(note));
      const start = { ...inside[0], held: false, short: false };
      let up = start.move !== "+";
      const run = [0, 1].flatMap((beat) => ["", "e", "i", "a"].map((part) => ({ beat: from + beat, part, accent: false, held: false, short: false })));
      run.forEach((note, at) => { if (at % 3 === 1) up = !up; note.move = up ? "+" : "-"; });
      blocks[index].notes = [...kept, { ...run[0], ...start }, ...run.slice(1)].sort(byPlace);
    });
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
      if (draw[0] >= share || (next.shaped && !next.joined)) return; // the tune breathes here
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
    const gaps = style.crushed ? [1, 2, 4] : style.instrument === "bass" ? [12, 7] : [3, 4, 8, 9, 5];
    const gap = gaps.find((step) => note.pitch - step >= (style.instrument === "bass" ? 28 : style.low - 5) && (chord.tones.has(mod(note.pitch - step)) || (style.crushed && (step === 1 || chord.scale.has(mod(note.pitch - step))))));
    return gap ? [note.pitch - gap] : [];
  }

  function finishLengths(notes, until, harmony, longest) {
    notes.forEach((note, index) => {
      const gap = Math.max(notes[index + 1] ? 0 : 0.3, (notes[index + 1] ? place(notes[index + 1]) : until) - place(note)); // the last note may run past its own part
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
  function fitNotes(notes, style, before, noise, { lift, last: isFinish, shift, outside: outsideCost, flow, octaves = 0 }) {
    const idea = notes[0].theme?.pitches || [];
    const middle = style.centre + lift;
    const options = notes.map((note, index) => {
      const centre = middle + (note.aim || 0);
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
        } else if (exposed && !note.chromatic) {
          if (!isNinth) continue;
          cost = isEnd ? 1.2 : 0.3;
        } else if (chord.scale.has(pc) && !clashes) cost = (onBeat ? 0.65 : 0) + (near.length && !near.some((other) => other.scale.has(pc)) ? 0.8 : 0);
        else if (style.wholeTone && !chord.minor3 && chord.steps.seventh === 10 && step % 2 === 0) cost = 0.3; // the whole-tone sound on a dominant chord
        else if (isBlue) cost = onBeat ? 0.7 : 0.25;
        else {
          cost = (onBeat ? 1.5 : 0.8 - 0.05 * flow) + (note.accent ? 1.5 : 0) + (outsideCost > 0 && !style.plain ? outsideCost * (1 - flow) - 0.15 * flow : outsideCost);
          outside = true;
        }
        if (isEnd && step === 0) cost -= style.plain ? 1.5 : 0.5;
        if (isEnd && style.endsLow) cost += (pitch - style.low) * 0.09;
        cost += Math.max(0, Math.abs(pitch - centre) - (5 - 2 * flow)) * 0.16 * (1 - 0.4 * (style.roams || 0)) + noise(note.beat, note.part, pitch) * 0.6;
        if (note.plain && !isTone) cost += 3;
        if (note.chromatic) cost += outside ? -1.2 : 2.5;
        if (note.tune !== undefined) cost += Math.min(5, Math.abs(pitch - note.tune - octaves) * 0.7); // what they sang, in this player's register
        const was = note.like?.pitch ?? idea[note.from];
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
      return (wrong ? 3.5 : 0) + (leap ? (reach < 3 ? 1.5 : reach > 8 ? 2 : 0) : (intervalCost(reach) + flow * ({ 1: 0.3, 2: 0.25, 3: 0.05, 5: -0.45, 6: -0.6, 7: -0.8, 8: -0.6 }[reach] || 0)) * (notes[at - 1].rests ? 0.6 : 1) * (style.plain ? 1.4 : 1));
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
  // If the app knows their kit, the same drum comes back. Otherwise it's a guess from how bright the hit was.
  const asHit = ({ beat, part, loud, colour, drum, also }) => {
    const name = drum || { low: "kick", mid: "snare", high: "ride" }[colour];
    const hits = [{ drum: name, loud: loud || !["snare", "htom", "ltom", "pedal"].includes(name) }];
    return { beat, part, roll: 0, accent: false, hits: also ? [...hits, { drum: also, loud: true }] : hits };
  };
  function buildDrumSolo({ style, words, bars, beatsPerBar, turn, seed, bpm, straight, chance, feel, shape, reply, lean, some }) {
    const pair = Math.floor(turn / 2);
    const answering = turn % 2 === 1;
    const total = bars * beatsPerBar;
    const pick = (list, salt, at) => parseDrums(deal(list, seed * 7 + salt, at));
    const call = (theme) => pick(words.calls, 3, pair + theme);
    const answer = (theme) => pick(words.answers, 5, pair + theme);
    const bridge = (at) => pick(words.bridges, 8, turn + at);
    const newTail = (notes, at) => [...notes.filter((note) => note.beat < 2), ...(words.tails ? pick(words.tails, 6, turn + at) : answer(at).filter((note) => note.beat >= 2))];
    // The same rhythm, starting an off-beat later.
    const shift = (notes) => (style.crosses ? spread(notes) : notes.filter((note) => note.part === "" || note.part === "&")
      .map((note) => (note.part === "" ? { ...note, part: "&" } : { ...note, part: "", beat: note.beat + 1 })).filter((note) => note.beat < beatsPerBar));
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
    const plan = layOut(bars, beatsPerBar, shape);
    const luck = chance(5);
    const blocks = reply?.bars ? written(reply, beatsPerBar, asHit).map(({ notes, ...part }) => ({ ...part, notes: notes.map((note) => ({ ...note })) })) : plan.map((part, index) => {
      const { role, theme } = part;
      const draw = [luck(), luck(), luck(), luck()];
      const isEnd = role === "end" || role === "whole";
      const ending = draw[0] < (bars > 2 ? 0.35 : 0.2) ? pick(words.rollEnds, 9, turn) : pick(words.ends, 4, turn);
      if (bars === 1) return { ...part, notes: ending };
      const theirs = reply && reply.kind !== "contrast" && reply.kind !== "own";
      const idea = theirs ? reply.hits.map(asHit) : call(theme);
      if (theirs && role === "state") return { ...part, notes: [...idea, ...moveBy(reply.kind === "copy" ? reply.nextHits.map(asHit) : newTail(idea, index), beatsPerBar)] };
      const two = (first, second) => [...first, ...moveBy(second, beatsPerBar)];
      let notes;
      if ((role === "lift" || role === "peak") && draw[0] < (role === "peak" ? 0.7 : 0.55)) notes = pick(words.longRolls, 9, turn + index);
      else if ((role === "lift" || role === "repeat") && draw[1] < (role === "lift" ? 0.5 : 0.18) * (style.crosses ? 2 : 1)) notes = crossing(index);
      else if (role === "reply" && bars >= 16 && draw[2] < 0.65) notes = two(pick(words.time, 11, index), pick(words.time, 11, index + 1)); // back to the ride for a breath
      else if (melodic) {
        const reply = answer(theme + (answering ? 1 : 0));
        if (isEnd) notes = two(idea, ending);
        else if (role === "repeat") notes = two(fill(idea), draw[0] < 0.2 ? pick(words.rolls, 12, turn + index) : reply);
        else if (role === "lift" || role === "peak") notes = two(bridge(index), bridge(index + 1));
        else if (role === "reply") notes = reply;
        else notes = two(idea, reply);
      } else if (role === "whole") notes = two(answering ? newTail(idea, 0) : idea, ending);
      else if (role === "state") notes = two(idea, newTail(idea, index));
      else if (role === "repeat") notes = two(spread(idea), draw[0] < 0.2 ? pick(words.rolls, 12, turn + index) : newTail(spread(idea), index));
      else if (role === "reply") notes = two(idea.filter((note) => note.beat < 2), newTail(idea, index));
      else if (role === "lift" || role === "peak") notes = two(shift(idea), bridge(index));
      else notes = two(plan.length === 2 ? shift(idea) : idea, ending);
      return { ...part, notes };
    });

    const all = blocks.flatMap(({ role, notes, ...part }) => settle(thin(notes, bpm, straight, 260), part, beatsPerBar * 2, total, true).map((note) => ({ ...note, role })));
    const isFree = (from, to) => !all.some((note) => place(note) > from && place(note) < to) && !all.some((note) => note.roll && place(note) < to && place(note) + note.roll > from);

    // Lead across each join rather than starting again from nothing.
    const joining = chance(7);
    blocks.slice(1).forEach(({ at, role, shaped, joined }) => {
      const draw = [joining(), joining()];
      if ((shaped && !joined) || role === "reply" || draw[0] >= 0.7 || !isFree(at - 1.1, at - 0.05)) return;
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
      if (kick && !has("crash") && !has("ride") && draw[0] < 0.35) kick.hits = [...kick.hits, { drum: draw[1] < 0.4 && bar < bars - 1 ? "crash" : "ride", loud: true }];
      const stick = here.find((note) => note.part === "&" && note.hits.length === 1 && note.hits[0].drum === "snare" && note.hits[0].loud);
      if (stick && !has("cross") && draw[2] < 0.3) stick.hits = [{ drum: "cross", loud: true }];
      // The hi-hat foot keeps 2 and 4 going quietly underneath.
      if (!has("pedal")) (beatsPerBar === 4 ? [1, 3] : [1]).forEach((beat) => all.push({ beat: bar * beatsPerBar + beat, part: "", role: "foot", hits: [{ drum: "pedal", loud: false }] }));
    }

    // The last bar sets up whoever is next, and usually lands with them on beat 1.
    const crashesEarly = all.some((note) => note.beat >= total - beatsPerBar && note.beat < total && note.hits.some((hit) => hit.drum === "crash"));
    if (!crashesEarly && !all.some((note) => note.beat === total) && colour() < 0.8) all.push({ beat: total, part: "", role: "end", hits: [{ drum: "crash", loud: true }, { drum: "kick", loud: true }] });

    leanDrums(all, { words, bars, beatsPerBar, total, bpm, straight, lean, some, fresh: (at) => call(at) });
    if (reply?.wait) {
      const kept = holdBack(all.sort(byPlace), (first) => ({ ...first, beat: 0, part: "&", roll: 0, hits: first.hits }));
      all.splice(0, all.length, ...kept);
    }

    const push = { lift: 0.04, peak: 0.08, reply: -0.08 };
    const behind = Math.max(0, lean("late")) * 0.04 + Math.min(0, lean("late")) * 0.025;
    const touch = chance(9);
    const level = { kick: 0.78, crash: 0.66, ride: 0.72, cross: 0.8 };
    const softly = { ride: 0.5, pedal: 0.45, kick: 0.4 };
    const { late } = style;
    const solo = all.sort((a, b) => place(a) - place(b)).flatMap((note) => {
      if (note.roll) {
        // A buzz roll is many short presses run together, swelling into the note after it.
        const presses = Math.max(3, Math.round((note.roll * 60) / bpm / 0.085));
        return Array.from({ length: presses }, (_, index) => ({
          beat: note.beat + Math.floor((index / presses) * note.roll), part: "", at: ((index / presses) * note.roll) % 1, drum: "buzz", late, push: behind, drift: 0, roll: index ? 0 : note.roll,
          velocity: (0.2 + 0.3 * (index / presses)) * (0.7 + 0.6 * feel.rolls) + (touch() - 0.5) * 0.03
        }));
      }
      return note.hits.map(({ drum, loud }) => ({
        beat: note.beat, part: note.part, drum, late, push: behind, drift: (touch() - 0.5) * 0.008,
        velocity: (style.crosses ? 0.85 : 1) * Math.min(1, (loud ? (level[drum] || 0.8) + (note.part === "" && note.beat % beatsPerBar === 0 && drum !== "crash" ? 0.05 : 0) : softly[drum] || 0.2 + feel.soft * 0.2) + (push[note.role] || 0) + (touch() - 0.5) * 0.08)
      }));
    }).sort((a, b) => a.beat + (a.at ?? place({ beat: 0, part: a.part })) - b.beat - (b.at ?? place({ beat: 0, part: b.part })));
    solo.plan = outline(blocks, beatsPerBar, total);
    return solo;
  }

  // The listener's leanings for the drums. Works on the list of hits in place.
  function leanDrums(all, { bars, beatsPerBar, total, bpm, straight, lean, some, fresh }) {
    const isFoot = (note) => note.role === "foot";
    const isSoft = (note) => !note.roll && !isFoot(note) && note.hits.every((hit) => !hit.loud);
    const hands = () => all.filter((note) => !isFoot(note));
    const remove = (test) => { for (let index = all.length - 1; index >= 0; index -= 1) if (test(all[index])) all.splice(index, 1); };
    const hit = (slot, drum, loud = true) => ({ role: "added", ...slot, hits: [{ drum, loud }] });
    const keyOf = (note) => note.beat * 4 + note.part.length + (note.part === "T" ? 2 : 0);

    const repeat = lean("repeat");
    if (repeat) {
      const first = hands().filter((note) => note.beat < beatsPerBar * 2);
      const units = unitsOf(bars, beatsPerBar).filter((unit) => repeat < 0
        || rhythmOf(hands().filter(within(unit)), unit.from) !== rhythmOf(first.filter(within({ from: unit.source, to: unit.source + unit.to - unit.from })), unit.source));
      some(units, Math.abs(repeat), 1).forEach((unit, index) => {
        const from = repeat > 0 ? unit.source : unit.from % beatsPerBar;
        const source = (repeat > 0 ? first : fresh(2 + index)).filter(within({ from, to: from + unit.to - unit.from }));
        remove((note) => !isFoot(note) && within(unit)(note));
        source.forEach((note) => all.push({ ...note, role: note.role || "added", hits: note.hits.map((one) => ({ ...one })), roll: Math.min(note.roll || 0, unit.to - (note.beat - from + unit.from)), beat: note.beat - from + unit.from }));
      });
    }

    const rolls = lean("rolls");
    if (rolls > 0) {
      const units = [];
      const step = beatsPerBar === 4 ? 2 : beatsPerBar;
      for (let from = step; from < total - (bars > 1 ? step : 0); from += step) if (!all.some((note) => note.roll && note.beat < from + step && note.beat + note.roll > from)) units.push({ key: from, from, to: from + step });
      some(units, rolls * 0.6, 7).forEach((unit, index) => {
        const long = index % 2 ? step : step - 0.5;
        remove((note) => !isFoot(note) && place(note) >= unit.from && place(note) < unit.from + long);
        all.push({ beat: unit.from, part: "", role: "added", roll: long, accent: true, hits: [{ drum: "buzz", loud: false }] });
        const target = unit.from + step; // a roll needs somewhere to go
        if (target < total && !hands().some((note) => note.beat === target && note.part === "")) all.push(hit({ beat: target, part: "" }, "snare"));
      });
    } else if (rolls < 0) {
      some(all.filter((note) => note.roll).map((note) => ({ key: note.beat, note })), -rolls, 7).forEach(({ note }) => {
        const count = Math.max(1, Math.floor(note.roll));
        all.splice(all.indexOf(note), 1);
        for (let index = 0; index < count; index += 1) all.push(hit({ beat: note.beat + index, part: "" }, "snare"), hit({ beat: note.beat + index, part: "&" }, "snare", false));
      });
    }

    const across = lean("across");
    const lines = [];
    for (let at = beatsPerBar; at <= total; at += beatsPerBar) lines.push({ key: at, at });
    some(lines, Math.abs(across), 2).forEach(({ at }) => {
      const near = (note) => !isFoot(note) && place(note) >= at - 1.05 && place(note) < at;
      if (across < 0) { remove((note) => near(note) || (at === total && note.beat >= total)); return; }
      const on = all.find((note) => note.beat === at && note.part === "" && !note.roll && !isFoot(note));
      const rolling = all.some((note) => note.roll && note.beat < at && note.beat + note.roll > at - 1);
      if (at === total && !on) all.push({ ...hit({ beat: at, part: "" }, "crash"), hits: [{ drum: "crash", loud: true }, { drum: "kick", loud: true }] });
      else if (rolling) { if (!on) all.push(hit({ beat: at, part: "" }, "kick")); }
      else if (!all.some((note) => near(note) && note.part === "&")) {
        if (on && at < total && scatter(at, 3) < 0.5) Object.assign(on, { beat: at - 1, part: "&" }); // arrives early
        else all.push(hit({ beat: at - 1, part: "&" }, scatter(at, 4) < 0.6 ? "snare" : "ltom"));
      } else if (on && at < total) all.splice(all.indexOf(on), 1); // the hit before the line hangs over it
      else all.push(hit({ beat: at, part: "" }, "kick"));
    });

    const busy = lean("busy");
    if (busy > 0) {
      const slots = gapsIn(hands(), 0, total, { parts: bpm > 250 ? [""] : ["", "&"] });
      some(slots, busy * 0.6, 3).forEach(({ slot, key }) => all.push(hit(slot, ["snare", "htom", "ltom", "kick", "snare"][Math.floor(scatter(key, 6) * 5)])));
    } else if (busy < 0) {
      const spare = hands().filter((note) => note.beat > 0 && note.beat < total && !note.roll && !isSoft(note)).map((note) => ({ key: keyOf(note), note, later: note.part === "" ? 0.4 : 0 }));
      const gone = new Set(some(spare, -busy * 0.65, 4).map(({ note }) => note));
      remove((note) => gone.has(note));
    }

    const soft = lean("soft");
    if (soft > 0) {
      const slots = gapsIn(hands(), 0, total, { parts: straight || bpm > 215 ? ["", "&"] : ["", "t", "T"], space: 0.25 });
      some(slots, soft * 0.65, 8).forEach(({ slot }) => all.push(hit(slot, "snare", false)));
    } else if (soft < 0) {
      const gone = new Set(some(hands().filter(isSoft).map((note) => ({ key: keyOf(note), note })), -soft, 8).map(({ note }) => note));
      remove((note) => gone.has(note));
    }

    const cymbals = lean("cymbals");
    const isMetal = ({ drum }) => ["crash", "ride", "cross", "pedal"].includes(drum);
    if (cymbals > 0) {
      const plain = hands().filter((note) => !note.roll && !isSoft(note) && !note.hits.some(isMetal)).map((note) => ({ key: keyOf(note), note, later: note.hits.some((one) => one.drum === "kick") ? 0 : 0.4 }));
      some(plain, cymbals * 0.7, 9).forEach(({ note, key }) => {
        const luck = scatter(key, 7);
        if (note.hits[0].drum === "snare" && luck < 0.4) note.hits = [{ drum: "cross", loud: true }];
        else note.hits = [...note.hits, { drum: luck < 0.55 ? "crash" : "ride", loud: true }];
      });
    } else if (cymbals < 0) {
      some(all.filter((note) => note.hits.some(isMetal)).map((note) => ({ key: keyOf(note) + (isFoot(note) ? 0.5 : 0), note })), -cymbals, 9).forEach(({ note }) => {
        const rest = note.hits.filter((one) => !isMetal(one));
        if (isFoot(note) || (!rest.length && note.hits.every((one) => !one.loud))) all.splice(all.indexOf(note), 1);
        else note.hits = rest.length ? rest : [{ drum: "snare", loud: true }];
      });
    }
  }

  // When a note sounds, in beats after its own beat. Soloists sit a touch behind on the beat.
  function noteOffset(note, bpm, straight) {
    const late = (note.late || 0) * (bpm / 60) * (bpm > 220 ? 0.5 : 1);
    const inBeat = note.at !== undefined ? note.at + late : note.part === "&" ? (note.swing ? note.swing / (1 + note.swing) : offBeat(bpm, straight)) + (note.offLate !== undefined ? (note.offLate * bpm) / 60 : late * 0.3) : { e: 0.25, i: 0.5, a: 0.75 }[note.part] ? { e: 0.25, i: 0.5, a: 0.75 }[note.part] + late * 0.6 : note.part === "t" ? 1 / 3 + late : note.part === "T" ? 2 / 3 + late * 0.5 : late;
    return Math.max(note.push < 0 ? -0.1 : 0, inBeat + ((note.drift + (note.push || 0)) * bpm) / 60);
  }

  // The left hand stays out of the way: only in the gaps, and always below the solo.
  function thinComping(notes, beat, half, chord) {
    const at = beat + (half ? 0.62 : 0);
    if (!notes.length || notes.some((note) => Math.abs(place(note) - at) < 0.55)) return null;
    const near = notes.reduce((best, note) => (Math.abs(place(note) - at) < Math.abs(place(best) - at) ? note : best));
    const kept = chord.filter((pitch) => pitch < near.notes[0] - 2 && pitch <= 65).slice(0, 3);
    return kept.length > 1 ? kept : null;
  }

  // Who a song suits, best first. This is a judgement about each player's best-known records, kept simple on purpose:
  // the feel counts most, then the kind of tune, then the tempo.
  const suits = {
    kelly: ({ blues, straight, bpm }) => (blues ? 4 : 0) + (!straight && bpm >= 160 ? 2.5 : 1),
    evans: ({ beatsPerBar, minor, bpm }) => (beatsPerBar === 3 ? 4 : 0) + (bpm < 100 ? 3.5 : 0) + (minor && bpm < 160 ? 2.5 : 0.5),
    monk: ({ blues, minor, straight, bpm }) => (blues && bpm < 130 ? 5 : 0) + (!straight && !minor && bpm >= 100 && bpm < 160 ? 3 : 0),
    cannonball: ({ blues, straight, bpm }) => (blues ? 4 : 0) + (!straight && bpm >= 170 ? 3 : 1),
    desmond: ({ beatsPerBar, minor, bpm }) => (beatsPerBar === 3 ? 3.5 : 0) + (bpm < 100 ? 3.5 : 0) + (minor && bpm < 170 ? 2 : 0.5),
    rollins: ({ straight, minor, blues, bpm }) => (straight ? 4 : 0) + (!blues && !minor && bpm >= 100 && bpm < 170 ? 2.5 : 0) + (!straight && bpm >= 170 ? 1.5 : 0) + (blues ? 1.5 : 0),
    chambers: ({ blues, straight, bpm }) => (blues ? 2 : 0) + (!straight && bpm >= 120 ? 2 : 0) + (bpm >= 170 ? 1 : 0),
    haden: ({ bpm, straight }) => (bpm < 100 ? 4 : 0) + (straight ? 2.5 : bpm < 160 ? 0.5 : 0),
    lafaro: ({ beatsPerBar, minor, straight, bpm }) => (beatsPerBar === 3 ? 4 : 0) + (minor && !straight && bpm < 170 ? 2.5 : 0.5),
    philly: ({ straight, blues, bpm }) => (!straight && bpm >= 100 ? 2 : 0) + (blues ? 1 : 0) + (!straight && bpm >= 170 ? 1.5 : 0),
    roach: ({ straight, bpm }) => (straight ? 4 : 0) + (bpm < 100 ? 2 : 0.5),
    elvin: ({ beatsPerBar, minor, straight, bpm }) => (beatsPerBar === 3 ? 4 : 0) + (minor && !straight && bpm < 170 ? 2.5 : 0.5),
    hancock: ({ blues, straight, minor, bpm }) => (!blues && !straight && bpm >= 180 ? 3.5 : 0) + (straight ? 3 : 0) + (minor ? 1.5 : 0.5),
    gordon: ({ blues, straight, minor, bpm }) => (blues ? 2.5 : 0) + (!straight && !minor && bpm >= 100 && bpm < 200 ? 3 : 0) + (bpm < 100 ? 3 : 0.5),
    brown: ({ blues, straight, bpm }) => (blues ? 4 : 0) + (!straight && bpm >= 100 && bpm < 200 ? 2.5 : 0.5),
    blakey: ({ blues, straight, bpm }) => (blues ? 3.5 : 0) + (!straight && bpm >= 100 && bpm < 190 ? 2.5 : 0)
  };
  function rankStyles(instrument, { bpm = 140, beatsPerBar = 4, straight = false, blues = false, minor = false } = {}) {
    const song = { bpm, beatsPerBar, straight, blues, minor };
    return [...styles, ...drumStyles].filter((style) => style.instrument === instrument)
      .map(({ id, player }) => ({ id, player, score: suits[id](song) })).sort((a, b) => b.score - a.score);
  }

  // Who could take a turn on this song: the best fit and the next best, and the third player too when the scores are close.
  // "known" lists players with a famous recording of the song, who move up.
  function castFor(instrument, { known = [], ...song } = {}) {
    const ranked = rankStyles(instrument, song).map((pick) => ({ ...pick, score: pick.score + (known.includes(pick.id) ? 3 : 0) }))
      .sort((a, b) => b.score - a.score);
    return ranked.filter((pick, index) => index < 2 || ranked[0].score - pick.score <= 2);
  }

  // One of them for this stretch of playing. Better fits come up more often, and nobody plays two stretches running.
  function pickStyle(instrument, song, seed, stretch) {
    const cast = castFor(instrument, song);
    let last = null;
    for (let index = 0; index <= stretch; index += 1) {
      const free = cast.filter((pick) => pick !== last).map((pick) => ({ pick, weight: 1 + pick.score - cast.at(-1).score }));
      let left = scatter(seed + instrument.length, index + 1) * free.reduce((sum, { weight }) => sum + weight, 0);
      last = (free.find(({ weight }) => (left -= weight) < 0) || free.at(-1)).pick;
    }
    return last.id;
  }

  // The phrases of a melody that fall inside a turn, in beats from the turn's first bar. "shape" lists each phrase's start and
  // length in beats from the top of the song. "loop" is the part of the song being repeated.
  function phrasesIn(shape, { form, loopStart = 0, loopLength = form, from, beats }) {
    const whole = loopLength === form;
    const round = shape.map(([start, length]) => {
      const first = whole ? start : Math.max(0, start - loopStart);
      return { start: first, length: (whole ? start + length : Math.min(loopLength, start - loopStart + length)) - first };
    }).filter(({ length }) => length >= 2);
    const list = [];
    for (let at = Math.floor(from / loopLength) * loopLength; at < from + beats + loopLength; at += loopLength) {
      round.forEach(({ start, length }) => list.push({ start: at + start - from, length }));
    }
    return list.filter(({ start, length }) => start + length > 0 && start < beats).sort((a, b) => a.start - b.start);
  }

  // Measurements of real solos, taken from the Weimar Jazz Database (Jazzomat Research Project, ODbL 1.0): for each eight bars,
  // notes a bar, the average pitch and the share of notes that ring across the beat; and the solo's range and swing.
  const models = {
    soWhat: {
      player: "cannonball", solo: "a recorded saxophone solo on So What", low: 52, high: 80, height: 66, swing: 1.85, sectionBars: 8,
      sections: [[5.8, 65.7, 0.22], [8.4, 65.5, 0.12], [7.8, 67.6, 0.18], [5.9, 67.3, 0.15], [6.3, 64.1, 0.12], [8.5, 68.2, 0.09], [7.5, 66.9, 0.1], [5.6, 62.4, 0.11]]
        .map(([density, height, across]) => ({ density, height, across }))
    }
  };

  const list = [...styles, ...drumStyles].map(({ id, instrument, name, player }) => ({ id, instrument, name, player }));
  return { buildSolo, rankStyles, castFor, pickStyle, phrasesIn, models, defaultFeel, noteOffset, thinComping, planTurn, place, styles: list };
});
