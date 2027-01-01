// A run is a plan for a whole performance, chorus by chorus: the head, comping behind someone, your solo, trading, the head again.
// Here are the ready-made ones, the ones you save, and who has each bar. trading.js asks whose turn it is, run-ui.js shows it.
(function (root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.FormClickRuns = api;
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
  "use strict";
  const PLAYERS = ["sax", "piano", "bass", "drums"];
  const PARTNERS = ["single", "sax", "piano", "bass", "band"];
  const MOST_PARTS = 12;
  const MOST_TIMES = 8;
  const head = { kind: "head", times: 1 };
  const comp = (who) => ({ kind: "comp", who, times: 1 });
  const READY = [
    { id: "full", name: "Full tune", end: "stop", parts: [head, comp("sax"), { kind: "solo", times: 1 }, { kind: "trade", bars: 4, who: "single", times: 1 }, head] },
    { id: "fours", name: "Trade fours", end: "stop", parts: [head, { kind: "trade", bars: 4, who: "single", times: 2 }, head] },
    { id: "back", name: "Back the band", end: "stop", parts: [comp("sax"), comp("piano"), comp("bass")] },
    { id: "solos", name: "Two solos", end: "stop", parts: [head, { kind: "solo", times: 2 }, head] }
  ];

  // A drummer can't play the melody, so their first and last choruses are for keeping time, and they trade before they solo.
  // It's the same "head" chorus underneath, so a saved run suits whoever plays it. Only its name and words change.
  const FOR_DRUMS = { full: [head, comp("sax"), { kind: "trade", bars: 4, who: "single", times: 1 }, { kind: "solo", times: 1 }, head] };
  const DRUM_READY = READY.map((run) => (FOR_DRUMS[run.id] ? { ...run, parts: FOR_DRUMS[run.id] } : run));
  const ready = (drums) => (drums ? DRUM_READY : READY);

  // Whatever was saved, or null when there's no run in it.
  function tidy(run) {
    const parts = (Array.isArray(run?.parts) ? run.parts : []).slice(0, MOST_PARTS).map(tidyPart).filter(Boolean);
    if (!parts.length) return null;
    return { id: String(run.id || ""), name: String(run.name || "My run").slice(0, 40), end: run.end === "round" ? "round" : "stop", parts };
  }
  function tidyPart(part) {
    const times = Math.min(MOST_TIMES, Math.max(1, Math.round(Number(part?.times)) || 1));
    if (part?.kind === "head" || part?.kind === "solo") return { kind: part.kind, times };
    if (part?.kind === "comp") return { kind: "comp", who: PLAYERS.includes(part.who) ? part.who : "sax", times };
    if (part?.kind === "trade") return { kind: "trade", bars: [2, 4, 8].includes(part.bars) ? part.bars : 4, who: PARTNERS.includes(part.who) ? part.who : "single", times };
    return null;
  }
  const sameAs = (one, other) => Boolean(one && other) && JSON.stringify([one.end, one.parts.map(tidyPart)]) === JSON.stringify([other.end, other.parts.map(tidyPart)]);

  // Once more or once less round the whole song. The choruses at either end stay as they are while there's something between them.
  // Returns null when it can't go any further.
  function resize(run, by) {
    const last = run.parts.length - 1;
    const every = run.parts.map((_, index) => index);
    const middle = every.filter((index) => !(run.parts[index].kind === "head" && (index === 0 || index === last)));
    const all = middle.length ? middle : every;
    const times = (index) => run.parts[index].times;
    const open = all.filter((index) => (by > 0 ? times(index) < MOST_TIMES : times(index) > 1));
    if (!open.length) return null;
    // Shared out evenly: the shortest grows first, and the last one to grow is the first to shrink.
    const pick = open.reduce((best, index) => (by > 0 ? times(index) < times(best) : times(index) >= times(best)) ? index : best);
    return { ...run, parts: run.parts.map((part, index) => (index === pick ? { ...part, times: part.times + by } : part)) };
  }

  // Where each part falls, in bars from the top.
  function layOut(run, chorus) {
    let start = 0;
    const parts = run.parts.map((part, index) => {
      const placed = { ...part, index, start, length: part.times * chorus };
      start += placed.length;
      return placed;
    });
    return { parts, bars: start, choruses: start / chorus };
  }

  // Every turn of a run, in order: { start, bars, who, count, stretch, part }.
  // "who" is "head" or "mine" when the band plays behind you, "you" when everyone stops for you, a player, or "band".
  // count is how many turns that side has had. stretch changes when a different musician should take over.
  // Everyone stops for a drum solo, so that's "you" as well.
  function turnsOf(run, chorus, lineup, drums = false) {
    const turns = [];
    const had = {};
    const stints = {};
    const add = (start, bars, who, part, stretch = 0) => {
      turns.push({ start, bars, who, count: had[who] || 0, stretch, part });
      had[who] = (had[who] || 0) + 1;
    };
    let partner = 0;
    layOut(run, chorus).parts.forEach((part) => {
      if (part.kind === "trade") {
        // The band goes first. A short form still has to leave room for your turn.
        let each = part.bars;
        while (each > 1 && each >= part.length) each /= 2;
        for (let at = 0, go = 0; at < part.length; at += each, go += 1) {
          const bars = Math.min(each, part.length - at);
          if (go % 2) { add(part.start + at, bars, "you", part.index); continue; }
          const who = part.who !== "single" ? part.who : lineup.length ? lineup[partner++ % lineup.length] : "band";
          // Two goes each for one partner, so an idea can be answered. Taking turns, someone new comes in each time.
          const fresh = part.who === "single" || (go / 2) % 2 === 0;
          if (fresh) stints[who] = (stints[who] ?? -1) + 1;
          add(part.start + at, bars, who, part.index, stints[who]);
        }
        return;
      }
      if (part.kind === "comp") stints[part.who] = (stints[part.who] ?? -1) + 1;
      for (let time = 0; time < part.times; time += 1) {
        const who = { head: "head", solo: drums ? "you" : "mine", comp: part.who }[part.kind];
        add(part.start + time * chorus, chorus, who, part.index, stints[who] || 0);
      }
    });
    return turns;
  }

  let known = { key: "", turns: [], bars: 0 };
  function turnAt(run, bar, chorus, lineup = [], drums = false) {
    const key = JSON.stringify([run, chorus, lineup, drums]);
    if (known.key !== key) known = { key, turns: turnsOf(run, chorus, lineup, drums), bars: layOut(run, chorus).bars };
    const { turns, bars } = known;
    if (bar < 0 || (bar >= bars && run.end !== "round")) return null;
    const lap = Math.floor(bar / bars);
    const at = bar - lap * bars;
    const turn = turns.find((each) => at < each.start + each.bars);
    if (!lap) return turn;
    const same = turns.filter(({ who }) => who === turn.who);
    return { ...turn, start: turn.start + lap * bars, count: turn.count + lap * same.length, stretch: turn.stretch + lap * (Math.max(...same.map(({ stretch }) => stretch)) + 1) };
  }

  // The part a bar belongs to, how much of it is left counting this bar, and what comes after it. next is null when the run ends there.
  function partAt(run, bar, chorus) {
    const { parts, bars } = layOut(run, chorus);
    if (bar < 0 || (bar >= bars && run.end !== "round")) return null;
    const at = bar % bars;
    const part = parts.find(({ start, length }) => at < start + length);
    return { part, left: part.start + part.length - at, done: (at - part.start) / part.length, next: parts[part.index + 1] || (run.end === "round" ? parts[0] : null) };
  }

  const LENGTHS = { 2: "twos", 4: "fours", 8: "eights" };
  const NAMES = { sax: "Sax", piano: "Piano", bass: "Bass", drums: "Drums" };
  function nameOf(run, index, drums = false) {
    const part = run.parts[index];
    if (part.kind === "head" && drums) return "Keep time";
    if (part.kind === "head") return index && index === run.parts.length - 1 ? "Head out" : "Head";
    return { comp: "Comp", solo: "Your solo", trade: `Trade ${LENGTHS[part.bars]}` }[part.kind];
  }
  function wordsFor(run, index, drums = false) {
    const part = run.parts[index];
    const ending = index === run.parts.length - 1 && run.end === "stop";
    if (part.kind === "head" && drums) return ending && index ? "Comp again, then end together" : "Bass and piano play, you comp";
    if (part.kind === "head") return ending && index ? "Melody again, then end together" : "You play the melody";
    if (part.kind === "comp") return `${NAMES[part.who]} ${part.who === "drums" ? "solo, the band drops out" : "solos, you back it"}`;
    if (part.kind === "solo") return drums ? "Just you, the band drops out" : "The band backs you";
    return part.who === "single" ? "You and the band take turns" : part.who === "band" ? "The whole band, then you" : `You and the ${part.who} take turns`;
  }

  // ---- Kept on this device ----
  const KEY = "formclick-runs-v1";
  // Your saved runs, the one each song was last set to, and the last one used anywhere, which new songs start with.
  function createStore(storage) {
    let kept = {};
    try { kept = JSON.parse(storage?.getItem(KEY)) || {}; } catch { /* nothing kept, or a private window */ }
    const mine = (Array.isArray(kept.mine) ? kept.mine : []).map(tidy).filter(Boolean);
    const songs = Object.fromEntries(Object.entries(kept.songs || {}).map(([song, run]) => [song, tidy(run)]).filter(([, run]) => run));
    let last = tidy(kept.last) || tidy(READY[0]);
    const save = () => { try { storage?.setItem(KEY, JSON.stringify({ mine, songs, last })); } catch { /* private window */ } };
    const find = (id, drums) => ready(drums).find((run) => run.id === id) || mine.find((run) => run.id === id) || null;
    // A ready-made run nobody has changed follows the instrument, so picking drums gives the drummer's version of it.
    const fitted = new WeakMap();
    function fit(run, drums) {
      if (!fitted.has(run)) fitted.set(run, [READY, DRUM_READY].some((list) => sameAs(run, list.find(({ id }) => id === run.id))));
      return fitted.get(run) ? find(run.id, drums) : run;
    }
    return {
      mine: () => mine,
      find,
      current: (song, drums = false) => fit(songs[song] || last, drums),
      put(song, run) {
        const neat = tidy(run);
        if (!neat) return;
        songs[song] = neat;
        last = neat;
        save();
      },
      changed: (run, drums = false) => !sameAs(run, find(run.id, drums)),
      // The same name again replaces the run you saved under it.
      keep(song, run, name) {
        const title = name.trim().slice(0, 40) || "My run";
        const old = mine.findIndex((each) => each.name.toLowerCase() === title.toLowerCase());
        const id = old >= 0 ? mine[old].id : `mine-${Date.now().toString(36)}`;
        const saved = tidy({ ...run, id, name: title });
        if (old >= 0) mine[old] = saved; else mine.push(saved);
        this.put(song, saved);
        return saved;
      },
      drop(song, id) {
        const at = mine.findIndex((run) => run.id === id);
        if (at < 0) return;
        mine.splice(at, 1);
        this.put(song, READY[0]);
      }
    };
  }
  let shared = null;
  const store = () => (shared ||= createStore((() => { try { return globalThis.localStorage; } catch { return null; } })()));

  return { READY, ready, MOST_PARTS, MOST_TIMES, tidy, sameAs, resize, layOut, turnsOf, turnAt, partAt, nameOf, wordsFor, createStore, store };
});
