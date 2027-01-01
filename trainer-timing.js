// What to play, and how close each hit was. No sound or page here, so it can be tested in Node.
(function (root) {
  "use strict";

  const TABLE = [
    { id: "1", name: "Quarter notes", short: "Quarters", say: "quarter notes", n: 1 },
    { id: "2", name: "8th notes", short: "8ths", say: "8ths", n: 2 },
    { id: "3", name: "Triplets", short: "Triplets", say: "triplets", n: 3 },
    { id: "4", name: "16th notes", short: "16ths", say: "16ths", n: 4 },
    { id: "5", name: "Groups of 5", short: "Fives", say: "fives", n: 5 },
    { id: "6", name: "Groups of 6", short: "Sixes", say: "sixes", n: 6 },
    { id: "7", name: "Groups of 7", short: "Sevens", say: "sevens", n: 7 }
  ];
  const RUDIMENTS = [
    { id: "single", name: "Single strokes", say: "single strokes", n: 4, pat: "RLRL", accents: [] },
    { id: "double", name: "Double strokes", say: "double strokes", n: 4, pat: "RRLL", accents: [] },
    { id: "para", name: "Paradiddle", say: "paradiddle", n: 4, pat: "RLRRLRLL", accents: [0, 4] },
    { id: "para2", name: "Double paradiddle", say: "double paradiddle", n: 6, pat: "RLRLRRLRLRLL", accents: [0, 6] },
    { id: "paradd", name: "Paradiddle-diddle", say: "paradiddle-diddle", n: 6, pat: "RLRRLL", accents: [0] }
  ];
  const ON_TIME = 25; // ms either side of the click
  const LEAN = 10; // ms on average before it's called rushing or dragging

  // Every note to be played: its beat from the start, and where it sits in its bar and pattern.
  function plan(items, bars) {
    const levels = [], targets = [];
    items.forEach((item, level) => {
      const from = level * bars * 4, cycle = (item.pat || "").length || item.n;
      levels.push({ item, from, to: from + bars * 4 });
      for (let i = 0; i < bars * 4 * item.n; i += 1) targets.push({ beat: from + i / item.n, level, bar: Math.floor(i / item.n / 4), i: i % (item.n * 4), step: i % cycle });
    });
    return { levels, targets, beats: items.length * bars * 4, bars };
  }

  const median = (values) => { const sorted = [...values].sort((a, b) => a - b); return sorted.length % 2 ? sorted[sorted.length >> 1] : (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2; };
  const mean = (values) => (values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0);

  // How long a click takes to come back through the microphone: the gap that the most clicks agree on.
  // The clicks are unevenly spaced, so only the true gap fits them all.
  function findDelay(clicks, onsets) {
    const gaps = clicks.flatMap((click, index) => onsets.map(({ time, db }) => ({ gap: time - click, index, db }))).filter(({ gap }) => gap > -0.02 && gap < 0.7);
    let best = [];
    gaps.forEach(({ gap }) => {
      const near = clicks.map((_, index) => gaps.filter((each) => each.index === index && Math.abs(each.gap - gap) < 0.006).sort((a, b) => Math.abs(a.gap - gap) - Math.abs(b.gap - gap))[0]).filter(Boolean);
      if (near.length > best.length) best = near;
    });
    return best.length >= Math.ceil(clicks.length * 0.6) ? { delay: median(best.map(({ gap }) => gap)), heard: best.length } : null;
  }

  // During the count-in nobody is playing, so sounds landing exactly on the clicks are the clicks themselves.
  // Returns how loud they are, or null when the microphone can't hear them.
  const SAME = 0.006;
  function clickLeak(clicks, onsets) {
    const loud = clicks.map((click) => onsets.filter(({ time }) => Math.abs(time - click) < SAME).map(({ db }) => db)).filter((each) => each.length).map((each) => Math.max(...each));
    return loud.length >= Math.ceil(clicks.length * 0.6) ? Math.max(...loud) : null;
  }
  const isLeak = (hit, secondsPerBeat, leak) => leak !== null && hit.db < leak + 4 && Math.abs(hit.time / secondsPerBeat - Math.round(hit.time / secondsPerBeat)) * secondsPerBeat < SAME;

  // Gives each hit to the nearest note, closest pairs first. Times are in seconds from the first beat.
  // off: ms from the click for each note, below zero for early, or null if nothing landed there.
  function place(targets, levels, hits, secondsPerBeat) {
    const pairs = [];
    targets.forEach((target, t) => {
      const at = target.beat * secondsPerBeat;
      const reach = Math.min(0.15, (0.5 * secondsPerBeat) / levels[target.level].item.n);
      hits.forEach(({ time }, h) => { if (Math.abs(time - at) <= reach) pairs.push({ t, h, off: (time - at) * 1000 }); });
    });
    pairs.sort((a, b) => Math.abs(a.off) - Math.abs(b.off));
    const off = targets.map(() => null), used = new Set();
    pairs.forEach((pair) => { if (off[pair.t] === null && !used.has(pair.h)) { off[pair.t] = pair.off; used.add(pair.h); } });
    return { off, extra: hits.length - used.size };
  }

  const list = (words) => (words.length < 2 ? words.join("") : `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}`);

  // The report. asked is how many of the notes had gone by when it stopped.
  function report({ levels, targets }, off, extra, asked = targets.length) {
    const played = targets.slice(0, asked), one = levels.length === 1, item = levels[0].item, pat = item.pat || "";
    const row = (name, want, more) => {
      const all = played.map((target, t) => (want(target) ? off[t] : undefined)).filter((value) => value !== undefined);
      const got = all.filter((value) => value !== null), average = mean(got);
      return { name, ...more, all, got, mean: average, onTime: all.length ? got.filter((value) => Math.abs(value) <= ON_TIME).length / all.length : 0, lean: got.length < 2 || Math.abs(average) < LEAN ? 0 : Math.sign(average) };
    };
    const rows = (one
      ? Array.from({ length: pat.length || item.n }, (_, step) => row(`Note ${step + 1}`, (target) => target.step === step, { hand: pat[step] || "" }))
      : levels.map(({ item: each }, level) => row(each.name, (target) => target.level === level, { item: each }))).filter(({ all }) => all.length);
    const got = rows.flatMap((each) => each.got), average = mean(got), total = played.length;
    const onTime = total ? got.filter((value) => Math.abs(value) <= ON_TIME).length / total : 0;

    let title;
    if (got.length < total / 2) title = `I only heard ${got.length} of ${total} notes`;
    else if (!one) {
      const said = (sign) => rows.filter(({ lean }) => lean === sign).map((each) => each.item.say);
      const rush = said(-1), drag = said(1);
      const every = (words) => (words.length === rows.length && rows.length > 2 ? "every one" : `the ${list(words)}`);
      title = rush.length && drag.length ? `You rush ${every(rush)}, and drag ${every(drag)}` : rush.length ? `You rush ${every(rush)}` : drag.length ? `You drag ${every(drag)}` : onTime >= 0.8 ? "Steady all the way through" : "Centred on the click, but uneven";
    } else {
      const doubles = rows.flatMap((each, step) => (pat && pat.length === rows.length && pat[step] === pat[(step + pat.length - 1) % pat.length] ? each.got : []));
      const others = rows.flatMap((each, step) => (pat && pat[step] === pat[(step + pat.length - 1) % pat.length] ? [] : each.got));
      const gap = doubles.length > 1 && others.length > 1 ? mean(doubles) - mean(others) : 0;
      const whole = `the ${item.say}`;
      const odd = [...rows].filter((each) => each.got.length > 1).sort((a, b) => Math.abs(b.mean - average) - Math.abs(a.mean - average))[0];
      if (Math.abs(gap) >= 12) title = `The second note of each double comes ${gap < 0 ? "early" : "late"}`;
      else if (Math.abs(average) >= LEAN) title = `You ${average < 0 ? "rush" : "drag"} ${whole}`;
      else if (odd && rows.length > 1 && Math.abs(odd.mean - average) >= 12) title = `${odd.name} comes ${odd.mean < average ? "early" : "late"}`;
      else title = onTime >= 0.8 ? "Steady all the way through" : "Centred on the click, but uneven";
    }
    return { title, rows, total, heard: got.length, missed: total - got.length, extra, mean: average, onTime };
  }

  const api = { TABLE, RUDIMENTS, ON_TIME, LEAN, plan, findDelay, clickLeak, isLeak, place, report, mean };
  root.FormClickTiming = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(globalThis);
