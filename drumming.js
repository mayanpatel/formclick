// Builds a jazz drum part for one time through a form: ride cymbal, hi-hat foot, soft bass drum,
// snare and bass drum comping, and fills that lead into each new section. It needs the form, not the chords.
(function attachDrumming(root, factory) {
  const walking = typeof module !== "undefined" && module.exports ? require("./walking.js") : root.FormClickWalking;
  const api = factory(walking);
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.FormClickDrumming = api;
})(typeof globalThis !== "undefined" ? globalThis : this, ({ randomFrom }) => {
  // Places in a bar are beats from 0. A half is the off-beat, which swings with the bass and piano.
  // Thirds are triplets and stay where they are.
  const T1 = 1 / 3;
  const T2 = 2 / 3;
  const s = (place, velocity = 0.36) => ["snare", place, velocity];
  const k = (place, velocity = 0.5) => ["kick", place, velocity];

  // Comping as [weight, hits]. Most bars leave room, and the off-beats do the talking.
  const light = {
    4: [[7, []], [6, [s(3.5)]], [6, [s(1.5)]], [4, [s(0.5)]], [4, [k(3.5)]], [4, [k(1.5, 0.45)]], [3, [s(2.5)]], [3, [s(1.5), k(3.5)]], [2, [s(3, 0.3)]]],
    3: [[6, []], [6, [s(1.5)]], [5, [s(2.5)]], [4, [s(0.5)]], [3, [k(1.5, 0.45)]], [2, [s(2, 0.3)]]],
    2: [[6, []], [4, [s(1.5)]], [3, [s(0.5)]], [2, [k(1.5, 0.45)]]]
  };
  const busy = {
    4: [[6, [s(0.5), s(2.5)]], [6, [s(1.5, 0.42), k(3.5, 0.55)]], [5, [s(0.5), k(1.5), s(3.5, 0.42)]], [5, [k(1.5), s(2.5, 0.42)]], [4, [s(1.5), s(2, 0.28), s(3.5, 0.44)]],
      [3, [s(1 + T1, 0.24), s(1 + T2, 0.32), k(2, 0.45)]], [3, [s(2 + T1, 0.26), s(2 + T2, 0.34), k(3 + T2, 0.5)]], [3, [k(0.5, 0.45), s(1.5, 0.4), s(3, 0.34)]]],
    3: [[6, [s(0.5), s(2.5)]], [5, [s(1.5, 0.42), k(2.5)]], [4, [k(1.5), s(2.5, 0.42)]], [3, [s(1 + T1, 0.24), s(1 + T2, 0.32), k(2, 0.45)]]],
    2: [[5, [s(0.5), k(1.5)]], [4, [s(0.5), s(1.5, 0.42)]]]
  };
  // Fills count back from the end of the bar: 0 is the first beat of the fill.
  const smallFills = [ // two beats
    [5, [s(0.5, 0.42), s(1, 0.36), k(1.5, 0.6)]],
    [5, [s(0, 0.34), s(T1, 0.28), s(T2, 0.38), k(1, 0.5), s(1.5, 0.5)]],
    [4, [s(0, 0.36), ["htom", 0.5, 0.42], ["ltom", 1, 0.48], k(1.5, 0.55)]],
    [3, [["buzz", 0, 0.4], s(1.5, 0.5)]],
    [3, [k(0.5, 0.5), s(1, 0.44), s(1.5, 0.52)]]
  ];
  const bigFills = {
    4: [
      [5, [s(0, 0.46), s(T1, 0.32), s(T2, 0.4), s(1, 0.5), ["htom", 1 + T1, 0.42], ["htom", 1 + T2, 0.5], ["htom", 2, 0.55], ["ltom", 2 + T1, 0.45], ["ltom", 2 + T2, 0.52], ["ltom", 3, 0.6], k(3 + T2, 0.65)]],
      [5, [s(0.5, 0.46), s(1, 0.4), k(1.5, 0.55), ["htom", 2, 0.5], ["htom", 2.5, 0.45], ["ltom", 3, 0.56], k(3.5, 0.65)]],
      [4, [s(0, 0.5), k(0.5, 0.5), s(1, 0.4), s(1.5, 0.52), k(2, 0.5), ["htom", 2.5, 0.5], ["ltom", 3, 0.55], s(3.5, 0.58)]],
      [4, [k(0.5, 0.5), s(1.5, 0.54), ["buzz", 2, 0.45], s(3, 0.46), k(3.5, 0.6)]]
    ],
    3: [
      [5, [s(0, 0.46), s(0.5, 0.36), ["htom", 1, 0.5], ["htom", 1.5, 0.44], ["ltom", 2, 0.55], k(2.5, 0.62)]],
      [4, [s(0.5, 0.48), k(1, 0.5), s(1.5, 0.5), ["ltom", 2, 0.5], k(2.5, 0.6)]],
      [3, [s(0, 0.4), s(T1, 0.3), s(T2, 0.4), ["htom", 1, 0.5], ["htom", 1 + T1, 0.4], ["ltom", 1 + T2, 0.5], ["ltom", 2, 0.56], k(2.5, 0.6)]]
    ]
  };
  const groups = { 2: [2], 3: [3], 4: [4], 5: [3, 2], 6: [3, 3], 7: [4, 3] };
  const isTriplet = (place) => Math.abs((place % 1) - T1) < 0.01 || Math.abs((place % 1) - T2) < 0.01;

  function pick(list, random, last, liking = () => 1) {
    const choices = list.filter(([, hits]) => hits !== last);
    const weights = choices.map(([weight, hits]) => weight * liking(hits));
    let value = random() * weights.reduce((sum, weight) => sum + weight, 0);
    const index = weights.findIndex((weight) => (value -= weight) < 0);
    return (choices[index] || choices[0])[1];
  }

  // A phrase ends at the end of each section, and every eight bars inside a longer one.
  function describeBars(sectionBars) {
    const bars = [];
    sectionBars.forEach((length, section) => {
      for (let bar = 0; bar < length; bar += 1) {
        const left = length - bar - 1;
        const ends = left === 0 || (bar % 8 === 7 && left >= 4);
        bars.push({ inPhrase: bar % 8, starts: bar === 0 ? "section" : bar % 8 === 0 && left >= 3 ? "phrase" : "", ends: !ends ? "" : left === 0 && section === sectionBars.length - 1 ? "chorus" : "phrase" });
      }
    });
    return bars;
  }

  // sectionBars lists how many bars each section has. chorus counts from 1. feel is "ballad", "medium" or "fast".
  // piano holds the half-beats, counted from the start, where the piano plays, so the two can land together.
  // brushes puts the time on the snare: one hand taps it, the other sweeps circles that swell on 2 and 4.
  // Returns one list of hits for each beat: { drum, at, velocity }, where at is how far through the beat it falls.
  // A sweep ("stir") also has a length in beats.
  function buildDrums(sectionBars, beatsPerBar, chorus = 1, { feel = "medium", even = false, piano = null, brushes = false } = {}) {
    const random = randomFrom(chorus * 3571 + 101);
    const bars = describeBars(sectionBars);
    const parts = groups[beatsPerBar] || [beatsPerBar];
    const beats = Array.from({ length: bars.length * beatsPerBar }, () => []);
    const short = bars.length < 12; // a crash every eight bars would soon wear thin
    const soft = feel === "ballad" ? 0.78 : 1;
    const near = (velocity, spread = 0.07) => Math.min(1, Math.max(0.1, velocity + (random() - 0.5) * spread));
    let last = null;
    let wasBusy = false;
    // Brush comping has to stand out from the brush time on the same drum.
    const lift = (drum) => (brushes && drum === "snare" ? 0.1 : 0);

    bars.forEach((bar, barIndex) => {
      const first = barIndex * beatsPerBar;
      const hit = (drum, place, velocity, extra = {}) => {
        const beat = Math.floor(place + 0.001);
        beats[first + beat].push({ drum, at: Math.max(0, place - beat), velocity: near(velocity), ...extra });
      };
      const tap = (place, velocity) => hit("snare", place, velocity, { time: true });
      const big = bar.ends === "chorus" && !(short && chorus % 2 === 1);
      const fill = chooseFill(bar, big);
      const handsFrom = fill && fill.usesHands ? fill.from : beatsPerBar;

      // 1. Time: the ride (or closed hi-hat in a straight tune), the hi-hat foot and a barely heard bass drum.
      let start = 0;
      parts.forEach((size) => {
        for (let beat = 0; beat < size; beat += 1) {
          const place = start + beat;
          const backbeat = size === 3 ? beat === 1 : beat % 2 === 1;
          const ride = place < handsFrom;
          if (brushes && ride) {
            // Slow and fast tempos take one circle for every two beats, medium ones a circle a beat.
            const wide = feel !== "medium" || even;
            if (!wide || beat % 2 === 0) {
              const length = wide ? Math.min(2, size - beat, handsFrom - place) : 1;
              hit("stir", place, wide ? 0.58 : backbeat ? 0.62 : 0.46, { length, time: true });
            }
          }
          if (even && brushes) {
            if (ride) { tap(place, backbeat ? 0.4 : 0.32); if (random() < 0.3) tap(place + 0.5, 0.22); }
            if (backbeat) hit("pedal", place, 0.55);
          } else if (even) {
            if (ride) { hit("hat", place, beat === 0 ? 0.58 : 0.52); hit("hat", place + 0.5, 0.4); }
          } else {
            if (ride) {
              const strike = brushes ? (at, velocity) => tap(at, velocity - 0.2) : (at, velocity) => hit("ride", at, velocity);
              if (!brushes || backbeat || random() < 0.7) strike(place, backbeat ? 0.65 : brushes ? 0.54 : 0.58);
              // Brushes leave most of the motion to the sweep, so they tap the extra note about half as often.
              const chance = (brushes ? (backbeat ? 0.5 : 0) : 1) * (backbeat ? { ballad: 0.72, medium: 0.92, fast: 0.6 }[feel] : { ballad: 0.1, medium: 0.15, fast: 0.05 }[feel]);
              if (random() < chance) strike(place + 0.5, 0.46);
            }
            if (backbeat) hit("pedal", place, 0.68 * (feel === "ballad" ? 0.85 : 1));
            if (feel === "medium") hit("kick", place, beat === 0 ? 0.24 : 0.2);
          }
        }
        start += size;
      });

      // 2. Straight tunes keep a rim click and bass drum pattern that takes two bars to come round.
      if (even) {
        const clave = beatsPerBar === 4 ? (barIndex % 2 ? [1, 2.5] : [0, 1.5, 3]) : [beatsPerBar - 1];
        clave.filter((place) => place < handsFrom).forEach((place) => (brushes ? hit("snare", place, 0.55) : hit("cross", place, 0.52)));
        const low = beatsPerBar === 4 ? [[0, 0.5], [1.5, 0.36], [2, 0.5], [3.5, 0.36]] : [[0, 0.5]];
        low.filter(([place]) => !fill || place < fill.from).forEach(([place, velocity]) => hit("kick", place, velocity));
      }

      // 3. Marking the form: a crash at the top, and a little more weight on each new section.
      if (barIndex === 0 && !(short && chorus % 2 === 0)) {
        hit("crash", 0, (chorus === 1 ? 0.4 : 0.55) * soft);
        hit("kick", 0, 0.55 * soft);
      } else if (bar.starts) {
        hit(brushes ? "snare" : even ? "hat" : "ride", 0, (brushes ? 0.62 : 0.8) * soft);
        hit("kick", 0, 0.48 * soft);
      }

      // 4. Fills and comping.
      if (fill) {
        fill.hits.forEach(([drum, place, velocity]) => {
          // A brush can't play a buzz roll, so a wide sweep takes its place.
          if (brushes && drum === "buzz") hit("stir", fill.from + place, 0.72 * soft, { length: 1.4 });
          else hit(drum, fill.from + place, (velocity + lift(drum)) * soft);
        });
        last = null;
        wasBusy = true;
        return;
      }
      if (even) return;
      const phraseTop = bar.starts || barIndex === 0;
      const drive = 0.16 + Math.min(chorus - 1, 3) * 0.08 + (bar.inPhrase % 4 === 3 ? 0.3 : 0) - (wasBusy ? 0.14 : 0) - (feel === "medium" ? 0 : 0.14) - (brushes ? 0.2 : 0);
      const isBusy = !phraseTop && random() < drive;
      let at = 0;
      parts.forEach((size) => {
        const list = ((isBusy ? busy : light)[size] || light[2]).filter(([, hits]) => feel !== "fast" || !hits.some(([, place]) => isTriplet(place)));
        const from = at;
        const together = (hits) => (brushes && !hits.length ? 4 : 1) + (piano ? hits.filter(([, place]) => piano.has(Math.round((first + from + place) * 2))).length * 0.7 : 0);
        last = pick(list, random, last?.length ? last : null, together);
        last.forEach(([drum, place, velocity]) => hit(drum, from + place, (velocity + lift(drum)) * soft));
        at += size;
      });
      wasBusy = isBusy;
    });

    function chooseFill(bar, big) {
      if (!bar.ends) return null;
      const size = big && feel !== "ballad" ? Math.min(4, beatsPerBar) : 2;
      const list = (size === 2 ? smallFills : bigFills[size]).filter(([, hits]) => (feel !== "fast" && !even) || !hits.some(([, place]) => isTriplet(place)));
      const hits = pick(list, random);
      return { hits, from: beatsPerBar - size, usesHands: size > 2 || hits.some(([drum]) => drum === "htom" || drum === "buzz") };
    }

    // A drummer has two hands and two feet: no drum is struck twice at once, the crash takes the ride's place,
    // and at most two sticks land together, with the time giving way to the fill.
    const time = (hit) => Boolean(hit.time) || hit.drum === "ride" || hit.drum === "hat";
    return beats.map((hits) => {
      const kept = [];
      [...hits].sort((a, b) => time(a) - time(b) || b.velocity - a.velocity).forEach((hit) => {
        const together = kept.filter((other) => Math.abs(other.at - hit.at) < 0.01);
        const sticks = together.filter((other) => other.drum !== "kick" && other.drum !== "pedal");
        const foot = hit.drum === "kick" || hit.drum === "pedal";
        if (together.some((other) => other.drum === hit.drum) || (time(hit) && hit.drum !== "stir" && together.some((other) => other.drum === "crash"))) return;
        if (foot || sticks.length < 2) kept.push(hit);
      });
      return kept.map(({ time: _, ...hit }) => hit).sort((a, b) => a.at - b.at);
    });
  }

  // Picks a recording that was struck about this hard, and how loud to play it. Loudness follows the recorded kit.
  function chooseSample(samples, velocity, random = Math.random, lastIndex = -1) {
    const layers = [...new Set(samples.map((sample) => sample.v))].sort((a, b) => a - b).map((v) => {
      const same = samples.filter((sample) => sample.v === v);
      return { v, gain: same.reduce((sum, sample) => sum + sample.gain, 0) / same.length };
    });
    const nearest = layers.reduce((best, layer) => (Math.abs(layer.v - velocity) < Math.abs(best.v - velocity) ? layer : best));
    const options = samples.map((sample, index) => index).filter((index) => samples[index].v === nearest.v);
    const fresh = options.length > 1 ? options.filter((index) => index !== lastIndex) : options;
    const index = fresh[Math.floor(random() * fresh.length)] ?? fresh[0];
    const above = layers.find((layer) => layer.v >= velocity);
    const below = [...layers].reverse().find((layer) => layer.v <= velocity);
    let gain;
    if (above && below) {
      const share = above.v === below.v ? 0 : (velocity - below.v) / (above.v - below.v);
      gain = Math.exp(Math.log(below.gain) * (1 - share) + Math.log(above.gain) * share);
    } else gain = nearest.gain * Math.pow(velocity / nearest.v, 1.7);
    return { index, gain };
  }

  return { buildDrums, chooseSample, describeBars };
});
