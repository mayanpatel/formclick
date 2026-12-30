// Works out what to play back to someone. It takes the hits from their turn, finds the idea in them and picks a way to answer.
// Rhythm, loudness and rough brightness are all it knows. It never needs their notes.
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
      const note = { ...spot, force: loudness[index] / top, loud: loudness[index] > usual * 1.25 || (spot.part === "&" && loudness[index] > usual * 1.12), colour: hit.colour || "mid" };
      if (!seen.has(key) || seen.get(key).force < note.force) seen.set(key, note);
    });
    const value = { "": 0, e: 0.25, t: 0.333, i: 0.5, "&": 0.62, T: 0.667, a: 0.75 };
    const notes = [...seen.values()].sort((a, b) => a.beat + value[a.part] - b.beat - value[b.part]);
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
    const rank = { low: 0, mid: 1, high: 2 };
    const beats = new Map();
    bar.forEach((note) => { beats.set(note.beat, [...(beats.get(note.beat) || []), note]); });
    const kept = [...beats.values()].flatMap((list) => (list.length <= 3 && !list.some(({ part }) => "eia".includes(part) && part) ? list
      : [...list].sort((a, b) => b.force - a.force).slice(0, 2).sort((a, b) => bar.indexOf(a) - bar.indexOf(b))));
    let up = false;
    return kept.map((note, index) => {
      const before = kept[index - 1];
      const step = before ? rank[note.colour] - rank[before.colour] : 0;
      if (!step && index % 3 === 0) up = !up;
      return { ...note, move: !before ? "*" : step > 0 ? "+" : step < 0 ? "-" : up ? "+" : "-" };
    });
  }

  // How to answer: "copy" says their rhythm back, "answer" starts with it and finishes it another way, "contrast" does the opposite.
  function choose(heard, { want = "auto", random = Math.random, before = null } = {}) {
    if (!heard.idea) return { kind: "own", wait: false };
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

  const api = { hear, choose };
  root.FormClickReplying = api;
  if (typeof module !== "undefined") module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
