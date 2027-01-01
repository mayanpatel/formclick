// Works out what to play back to someone. It takes the hits from their turn, finds the idea in them and picks a way to answer.
// Rhythm, loudness and rough brightness are all it needs. Notes, or the names of their drums, help when they're known.
(function (root) {
  "use strict";
  const { offBeat } = root.FormClickWalking || require("./walking.js");

  // Each beat is read as eighths, triplets or sixteenths, whichever its hits fit best. Eighths win a close call.
  const readings = (swing) => [
    { cost: 0, slots: [["", 0], ["&", swing]] },
    { cost: 0.004, slots: [["", 0], ["&", 0.5]] },
    { cost: 0.012, slots: [["", 0], ["t", 1 / 3], ["T", 2 / 3]] },
    { cost: 0.014, slots: [["", 0], ["e", 0.25], ["i", 0.5], ["a", 0.75]] }
  ];
  const fitBeat = (offsets, kinds) => {
    let best = null;
    kinds.forEach(({ cost, slots }) => {
      let miss = cost;
      const parts = offsets.map((offset) => {
        const near = [...slots, ["next", 1]].reduce((a, b) => (Math.abs(b[1] - offset) < Math.abs(a[1] - offset) ? b : a));
        miss += (near[1] - offset) ** 2;
        return near[0];
      });
      miss += (parts.length - new Set(parts).size) * 0.05; // two hits can't share a place
      if (!best || miss < best.miss) best = { miss, parts };
    });
    return best;
  };
  const readAll = (times, kinds) => {
    const beats = new Map();
    times.forEach((time, index) => {
      const beat = Math.floor(time + 0.12);
      if (!beats.has(beat)) beats.set(beat, []);
      beats.get(beat).push({ index, offset: time - beat });
    });
    let miss = 0;
    const places = [];
    beats.forEach((list, beat) => {
      const fit = fitBeat(list.map(({ offset }) => offset), kinds);
      miss += fit.miss;
      list.forEach(({ index }, at) => { places[index] = fit.parts[at] === "next" ? { beat: beat + 1, part: "" } : { beat, part: fit.parts[at] }; });
    });
    return { miss, places };
  };

  // How high a hit sounds: bass drum, floor tom, snare, high tom, cymbals. Without a drum's name, how bright it was has to do.
  const HEIGHT = { kick: 0, ltom: 0.5, snare: 1, cross: 1, htom: 1.4, ride: 2, crash: 2, pedal: 2 };
  const heightOf = ({ drum, colour }) => HEIGHT[drum] ?? { low: 0, mid: 1, high: 2 }[colour];

  // hits: [{ at, db or level, colour }], with "at" in beats from the start of their turn. "late" is how many seconds behind
  // the hits have been arriving, learned from earlier turns, so nobody has to calibrate anything. Until it's "settled" the search is wider.
  function hear(hits, { bars, beatsPerBar = 4, bpm, straight = false, late = 0, settled = false }) {
    const total = bars * beatsPerBar;
    const perSecond = bpm / 60;
    const kinds = readings(offBeat(bpm, straight));
    const times = hits.map(({ at }) => at);
    let best = null;
    if (hits.length) for (let step = settled ? -5 : -9; step <= (settled ? 5 : 13); step += 1) {
      const shift = late + step * 0.01;
      const read = readAll(times.map((time) => time - shift * perSecond), kinds);
      const miss = read.miss / hits.length + (step * 0.01 * perSecond) ** 2 * (settled ? 0.4 : 0.08);
      if (!best || miss < best.miss) best = { ...read, miss, shift };
    }
    const loudness = hits.map(({ db, level }) => (db !== undefined ? 10 ** (db / 20) : level || 0.5));
    const top = Math.max(0.0001, ...loudness);
    const usual = [...loudness].sort((a, b) => a - b)[Math.floor(loudness.length / 2)] || top;
    const seen = new Map();
    hits.forEach((hit, index) => {
      const spot = best.places[index];
      if (spot.beat < 0 || spot.beat >= total) return;
      const key = `${spot.beat}${spot.part}`;
      const note = { ...spot, force: loudness[index] / top, loud: loudness[index] > usual * 1.25 || (spot.part === "&" && loudness[index] > usual * 1.12), colour: hit.colour || "mid", midi: hit.midi, drum: hit.drum, also: hit.also };
      if (!seen.has(key) || seen.get(key).force < note.force) seen.set(key, note);
    });
    const value = { "": 0, e: 0.25, t: 0.333, i: 0.5, "&": 0.62, T: 0.667, a: 0.75 };
    // The hi-hat foot keeps time underneath, so it isn't part of what they said unless it's all they played.
    const all = [...seen.values()];
    const said = all.filter(({ drum }) => drum !== "pedal");
    const notes = (said.length ? said : all).sort((a, b) => a.beat + value[a.part] - b.beat - value[b.part]);
    const inBar = (bar) => notes.filter(({ beat }) => Math.floor(beat / beatsPerBar) === bar).map((note) => ({ ...note, beat: note.beat - bar * beatsPerBar }));
    const measures = Array.from({ length: bars }, (_, bar) => inBar(bar));

    // The idea is the bar that comes back, or the one with most to say. The last quarter of the turn counts for less,
    // because by then the answer is nearly due.
    const keys = measures.map((bar) => new Set(bar.map(({ beat, part }) => `${beat}${part}`)));
    const alike = (a, b) => {
      const shared = [...keys[a]].filter((key) => keys[b].has(key)).length;
      return shared / Math.max(1, keys[a].size + keys[b].size - shared);
    };
    let idea = null;
    measures.forEach((bar, index) => {
      if (bar.length < 2) return;
      const again = measures.map((_, other) => other).filter((other) => other !== index && measures[other].length > 1 && alike(index, other) > 0.6);
      const offBeats = bar.filter(({ part }) => part !== "").length;
      const early = index < Math.max(1, Math.ceil(bars * 0.75)) ? 1 : 0.5;
      const score = early * (again.length * 1.5 + Math.min(offBeats, 3) * 0.4 + bar.filter(({ loud }) => loud).length * 0.15 + (bar.length >= 3 && bar.length <= 8 ? 1 : 0.3));
      if (!idea || score > idea.score + 0.001) idea = { score, bar: index, notes: bar, times: again.length + 1, next: measures[index + 1]?.length > 1 && index + 1 < bars ? measures[index + 1] : bar };
    });
    const last = times.length ? Math.max(...times) - (best.shift * perSecond) : 0;
    return { notes, measures, idea, perBar: notes.length / bars, late: best ? best.shift : late, ranOver: last > total - 0.55 };
  }

  // A line for one note at a time: at most two notes a beat unless they played triplets, loudest first, and rising when their sound gets brighter.
  function toLine(bar) {
    const beats = new Map();
    bar.forEach((note) => { beats.set(note.beat, [...(beats.get(note.beat) || []), note]); });
    const kept = [...beats.values()].flatMap((list) => (list.length <= 3 && !list.some(({ part }) => "eia".includes(part) && part) ? list
      : [...list].sort((a, b) => b.force - a.force).slice(0, 2).sort((a, b) => bar.indexOf(a) - bar.indexOf(b))));
    let up = false;
    return kept.map((note, index) => {
      const before = kept[index - 1];
      // A sung or played note says which way the line went. Otherwise brighter sounds go up.
      const sung = note.midi !== undefined;
      const step = !before ? 0 : sung ? Math.round(note.midi) - Math.round(before.midi) : heightOf(note) - heightOf(before);
      if (!step && index % 3 === 0) up = !up;
      return { ...note, tune: note.midi, move: !before ? "*" : step > 0 ? "+" : step < 0 ? "-" : sung ? "=" : up ? "+" : "-" };
    });
  }

  // How to answer: "copy" says their rhythm back, "answer" starts with it and finishes it another way, "contrast" does the opposite.
  function choose(heard, { want = "auto", random = Math.random, before = null, follow = "idea", bpm = 140, beatsPerBar = 4 } = {}) {
    if (!heard.idea) return { kind: "own", wait: false };
    if (follow === "shape") return carryOn(heard, { random, bpm, beatsPerBar });
    const busy = heard.perBar > 6;
    let kind = want;
    if (want === "auto") {
      const odds = { copy: heard.idea.times > 1 ? 3 : 2, answer: 5, contrast: busy || heard.perBar < 2 ? 4 : 2 };
      if (before) odds[before] *= 0.4;
      let left = random() * (odds.copy + odds.answer + odds.contrast);
      kind = Object.keys(odds).find((name) => { left -= odds[name]; return left < 0; }) || "answer";
    }
    const wait = heard.ranOver ? random() < 0.8 : random() < 0.25; // lets them finish, or leaves a little air
    const feel = kind !== "contrast" ? {} : heard.perBar > 4.5 ? { busy: 0.12, flow: 0.1 } : { busy: 0.75, flow: 0.7 };
    return { kind, wait, feel, bar: toLine(heard.idea.notes), next: toLine(heard.idea.next), hits: heard.idea.notes, nextHits: heard.idea.next };
  }

  // ---- Carrying on the shape of the whole turn ----
  const average = (list) => list.reduce((sum, value) => sum + value, 0) / Math.max(1, list.length);
  // What each bar had: how many notes, how hard and how high (in semitones if they sang, else by how bright the sound was).
  function shapeOf(heard) {
    const sung = heard.notes.some(({ midi }) => midi !== undefined);
    let height = 0;
    const bars = heard.measures.map((bar) => {
      if (bar.length) height = average(bar.map((note) => (sung ? note.midi : heightOf(note) * 3)));
      return { count: bar.length, force: bar.length ? average(bar.map(({ force }) => force)) : 0, height };
    });
    const half = Math.ceil(bars.length / 2);
    const first = bars.slice(0, half).filter(({ count }) => count);
    const second = bars.slice(half).filter(({ count }) => count);
    const change = (key) => (first.length && second.length ? average(second.map((bar) => bar[key])) - average(first.map((bar) => bar[key])) : 0);
    const busier = change("count") / Math.max(2, average(bars.map(({ count }) => count)));
    const louder = change("force");
    const higher = change("height");
    const weight = bars.map(({ count, force }) => count * (0.5 + force));
    const peak = weight.indexOf(Math.max(...weight));
    const score = busier + louder * 1.2 + higher / 8;
    let name = score > 0.25 ? "building" : score < -0.25 ? "settling" : "steady";
    if (bars.length >= 4 && peak > 0 && peak < bars.length - 1 && weight[0] < weight[peak] * 0.7 && weight.at(-1) < weight[peak] * 0.7) name = "arch";
    return { name, bars, sung, higher };
  }

  // One of their bars made busier or sparer. It keeps the strong notes, and new ones land between them.
  function vary(bar, target, random, bpm, beatsPerBar) {
    const spot = ({ beat, part }) => beat + ({ "": 0, e: 0.25, t: 0.333, i: 0.5, "&": 0.62, T: 0.667, a: 0.75 }[part]);
    const notes = [...bar].sort((a, b) => spot(a) - spot(b));
    while (notes.length > Math.max(1, target)) {
      const weakest = notes.slice(1).reduce((least, note) => (note.force + (note.part === "" ? 0.3 : 0) < least.force + (least.part === "" ? 0.3 : 0) ? note : least));
      notes.splice(notes.indexOf(weakest), 1);
    }
    const parts = bpm < 150 ? [["", "&"], ["e", "a"]] : [["", "&"]];
    parts.forEach((kinds) => {
      const free = [];
      for (let beat = 0; beat < beatsPerBar; beat += 1) kinds.forEach((part) => {
        if (!notes.some((note) => Math.abs(spot(note) - spot({ beat, part })) < 0.2)) free.push({ beat, part, order: random() });
      });
      free.sort((a, b) => a.order - b.order);
      while (notes.length < target && free.length) {
        const { beat, part } = free.pop();
        const near = notes.reduce((best, note) => (Math.abs(spot(note) - spot({ beat, part })) < Math.abs(spot(best) - spot({ beat, part })) ? note : best));
        notes.push({ ...near, beat, part, loud: false, midi: near.midi === undefined ? undefined : near.midi + (random() < 0.5 ? -2 : 2) });
        notes.sort((a, b) => spot(a) - spot(b));
      }
    });
    return notes;
  }

  // The reply takes their bars in the same order, so their repeats and changes stay, then moves them on the way the turn
  // was going: a build keeps climbing, a settling one keeps settling, an arch comes down to rest, a steady one stays put.
  function carryOn(heard, { random, bpm, beatsPerBar }) {
    const shape = shapeOf(heard);
    const full = heard.measures.filter((bar) => bar.length);
    const count = heard.measures.length;
    const counts = shape.bars.map((bar) => bar.count).filter(Boolean);
    const last = average(counts.slice(-Math.max(1, Math.floor(counts.length / 2))));
    const most = Math.max(...counts);
    const end = shape.bars.filter((bar) => bar.count).at(-1);
    const bars = heard.measures.map((own, index) => {
      const source = own.length ? own : full.at(-1);
      const along = (index + 1) / count;
      const target = Math.round({
        building: Math.min(beatsPerBar * 3, Math.max(last, most * 0.8) + along * Math.max(2, most * 0.5)),
        settling: Math.max(1, last * (1 - 0.6 * along)),
        arch: Math.max(1, most * (1 - 0.75 * along)),
        steady: source.length + (index === count - 1 ? 1 : 0)
      }[shape.name]);
      const rise = { building: 6 * along, settling: -5 * along, arch: 2 - 9 * along, steady: 0 }[shape.name];
      const notes = vary(source, target, random, bpm, beatsPerBar);
      const centre = shape.sung ? average(notes.map(({ midi }) => midi)) : 0;
      const line = toLine(notes.map((note) => ({ ...note, loud: shape.name === "building" && along > 0.7 ? note.loud || note.part === "" : note.loud })));
      // Sung bars are moved to carry on from where they finished. Otherwise the height only leans.
      return line.map((note) => (shape.sung ? { ...note, tune: note.tune - centre + end.height + rise } : { ...note, aim: rise }));
    });
    return { kind: "shape", shape: shape.name, wait: heard.ranOver && random() < 0.8, feel: {}, bars, bar: bars[0], hits: bars[0] };
  }

  const api = { hear, choose, shapeOf };
  root.FormClickReplying = api;
  if (typeof module !== "undefined") module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
