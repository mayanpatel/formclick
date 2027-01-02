// Everything in Jam is a run: a plan, chorus by chorus, of who is in front. Trading fours is a run of one step that loops.
// Here are the presets, the ones you save, and who has each bar. trading.js asks whose turn it is, run-ui.js shows it.
(function (root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.FormClickRuns = api;
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
  "use strict";
  const PLAYERS = ["sax", "piano", "bass", "drums"];
  const PARTNERS = ["single", "sax", "piano", "bass", "drums", "band"];
  const BUILD = [2, 4, 8, "chorus"]; // a trade that builds up goes through these
  const TRADES = [2, 4, 8, "chorus", "sections", "build"];
  const MOST_PARTS = 12;
  const MOST_TIMES = 8;
  const head = { kind: "head", times: 1 };
  const comp = (who) => ({ kind: "comp", who, times: 1 });
  const solo = { kind: "solo", times: 1 };
  const fours = { kind: "trade", bars: 4, who: "single", times: 1 };
  const READY = [
    { id: "trade", name: "Trade", end: "round", parts: [fours] },
    { id: "solo", name: "Solo", end: "round", parts: [head, solo] },
    { id: "comp", name: "Comp", end: "stop", parts: [comp("sax"), comp("piano"), comp("bass")] },
    { id: "full", name: "Full tune", end: "stop", parts: [head, comp("sax"), solo, fours, head] }
  ];

  // A drummer can't play the melody, so their first and last choruses are for keeping time, and they trade before they solo.
  // It's the same "head" chorus underneath, so a saved run suits whoever plays it. Only its name and words change.
  const FOR_DRUMS = { full: [head, comp("sax"), fours, solo, head] };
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
    if (part?.kind === "trade") return { kind: "trade", bars: TRADES.includes(part.bars) ? part.bars : 4, who: PARTNERS.includes(part.who) ? part.who : "single", times };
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

  // A chorus is a number of bars, or a list of its sections' bars for a song that can trade by section.
  const barsIn = (chorus) => (Array.isArray(chorus) ? chorus.reduce((sum, bars) => sum + bars, 0) : chorus);
  // How long each turn of a trade is, one after another and then round again.
  const turnLengths = (bars, chorus) => (bars === "sections" && Array.isArray(chorus) ? chorus : typeof bars === "number" ? [bars] : [barsIn(chorus)]);
  // The choruses a trade takes before you've had as much as they have. Eights on a 12-bar blues need four.
  // In a run that ends, an odd form that would take too long is left uneven.
  function choruses(bars, chorus, loops) {
    const all = barsIn(chorus);
    const lengths = turnLengths(bars, chorus);
    if (lengths.length > 1) return lengths.length % 2 ? 2 : 1;
    const each = lengths[0];
    let count = 1;
    while ((all * count) % (each * 2)) count += 1;
    return loops || count <= 4 || all * count <= 64 ? count : all > each ? 1 : 2;
  }

  // Where each part falls, in bars from the top. Stages are the same, but a trade that builds up is one for each length.
  function layOut(run, chorus) {
    const all = barsIn(chorus);
    let start = 0;
    const stages = [];
    const parts = run.parts.map((part, index) => {
      const from = start;
      const steps = part.kind !== "trade" ? [[part, part.times]]
        : part.bars !== "build" ? [[part, part.times * choruses(part.bars, chorus, run.end === "round")]]
        : Array.from({ length: part.times }, () => BUILD.map((bars) => [{ ...part, bars }, choruses(bars, chorus, run.end === "round")])).flat();
      steps.forEach(([step, count]) => {
        stages.push({ ...step, index, stage: stages.length, start, length: count * all });
        start += count * all;
      });
      return { ...part, index, start: from, length: start - from };
    });
    return { parts, stages, bars: start, choruses: start / all };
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
    const all = barsIn(chorus);
    let partner = 0;
    layOut(run, chorus).stages.forEach((part) => {
      if (part.kind === "trade") {
        // The band goes first. A short form still has to leave room for your turn.
        let lengths = turnLengths(part.bars, chorus);
        while (lengths.length === 1 && lengths[0] > 1 && lengths[0] >= part.length) lengths = [lengths[0] / 2];
        for (let at = 0, go = 0, bars; at < part.length; at += bars, go += 1) {
          bars = Math.min(lengths[go % lengths.length], part.length - at);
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
        add(part.start + time * all, all, who, part.index, stints[who] || 0);
      }
    });
    return turns;
  }

  // When musicians take turns in a run that goes round, whoever is next carries on into the next time round.
  // So this is the run laid end to end until the turns come back to where they began.
  function cycle(run, chorus, lineup = [], drums = false) {
    const turns = turnsOf(run, chorus, lineup, drums);
    const shared = turns.filter(({ part, who }) => run.parts[part].who === "single" && who !== "you").length;
    let laps = 1;
    if (run.end === "round" && lineup.length) while ((shared * laps) % lineup.length) laps += 1;
    if (laps === 1) return { turns, bars: layOut(run, chorus).bars };
    const long = { ...run, parts: Array.from({ length: laps }, () => run.parts).flat() };
    return { turns: turnsOf(long, chorus, lineup, drums).map((turn) => ({ ...turn, part: turn.part % run.parts.length })), bars: layOut(long, chorus).bars };
  }
  let known = { key: "", turns: [], bars: 0 };
  function turnAt(run, bar, chorus, lineup = [], drums = false) {
    const key = JSON.stringify([run, chorus, lineup, drums]);
    if (known.key !== key) known = { key, ...cycle(run, chorus, lineup, drums) };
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
    const { stages, bars } = layOut(run, chorus);
    if (bar < 0 || (bar >= bars && run.end !== "round")) return null;
    const at = bar % bars;
    const part = stages.find(({ start, length }) => at < start + length);
    return { part, left: part.start + part.length - at, done: (at - part.start) / part.length, next: stages[part.stage + 1] || (run.end === "round" ? stages[0] : null) };
  }

  const LENGTHS = { 2: " twos", 4: " fours", 8: " eights", chorus: " choruses", sections: " sections", build: "" };
  // Takes a part's place in the run, or one of its stages.
  function nameOf(run, which, drums = false) {
    const index = which.index ?? which;
    const part = run.parts[index];
    if (part.kind === "head" && drums) return "Keep time";
    if (part.kind === "head") return index && index === run.parts.length - 1 && run.end === "stop" ? "Head out" : "Head";
    return { comp: "Comp", solo: "Your solo", trade: `Trade${LENGTHS[which.bars ?? part.bars]}` }[part.kind];
  }
  function wordsFor(run, which, drums = false) {
    const index = which.index ?? which;
    const part = run.parts[index];
    if (part.kind === "head") return index && index === run.parts.length - 1 && run.end === "stop" ? "End together" : drums ? "Bass and piano" : "You play the melody";
    if (part.kind === "comp") return `Behind the ${part.who}`;
    if (part.kind === "solo") return drums ? "Band drops out" : "Band backs you";
    if (which.bars === undefined && part.bars === "build") return "Building up";
    return part.who === "single" ? "Taking turns" : `With the ${part.who}`;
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
    let trade = tidyPart(kept.trade); // the Trade preset opens the way you last had it
    let lent = null;
    const save = () => { try { storage?.setItem(KEY, JSON.stringify({ mine, songs, last, trade })); } catch { /* private window */ } };
    const preset = (id, drums) => {
      const run = ready(drums).find((each) => each.id === id);
      return run && id === "trade" && trade?.kind === "trade" ? { ...run, parts: [{ ...trade, times: 1 }] } : run;
    };
    const find = (id, drums) => preset(id, drums) || mine.find((run) => run.id === id) || null;
    // A ready-made run nobody has changed follows the instrument, so picking drums gives the drummer's version of it.
    const fitted = new WeakMap();
    function fit(run, drums) {
      if (!fitted.has(run)) fitted.set(run, [READY, DRUM_READY].some((list) => sameAs(run, list.find(({ id }) => id === run.id))));
      return fitted.get(run) ? ready(drums).find(({ id }) => id === run.id) : run;
    }
    return {
      mine: () => mine,
      find,
      current: (song, drums = false) => lent || fit(songs[song] || last, drums),
      // The tour borrows Jam to show one plan, without touching anyone's own. Lend nothing to hand it back.
      lend(run) { lent = run && tidy(run); },
      keepLent(song) { const run = lent; lent = null; if (run) this.put(song, run); },
      put(song, run) {
        const neat = tidy(run);
        if (!neat) return;
        if (lent) { lent = neat; return; }
        if (neat.id === "trade" && neat.parts.length === 1 && neat.parts[0].kind === "trade") trade = neat.parts[0];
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

  return { READY, ready, MOST_PARTS, MOST_TIMES, tidy, sameAs, resize, layOut, turnsOf, cycle, turnAt, partAt, nameOf, wordsFor, createStore, store };
});
