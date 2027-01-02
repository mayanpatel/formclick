// The Plan section of the Jam panel: pick a preset, change it chorus by chorus, save it. And what to play now, in words for above the chart.
window.FormClickRunPanel = ({ make, icon, CHEV, paints, refresh, why }) => {
  const runs = window.FormClickRuns;
  const store = runs.store();
  const PLUS = '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M6 1.500v9M1.500 6h9"/></svg>';
  const LOOP = '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 11V9a3 3 0 0 1 3-3h11M16 3l3 3-3 3M19 13v2a3 3 0 0 1-3 3H5M8 21l-3-3 3-3"/></svg>';
  const TICK = '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M2 6.500l3 3L10.500 3"/></svg>';
  const INSTRUMENT = { sax: "Sax", piano: "Piano", bass: "Bass", drums: "Drums" };
  const PARTNER = { single: "Turns", sax: "Sax", piano: "Piano", bass: "Bass", drums: "Drums", band: "Band" };
  const chorus = () => trading.chorusNow();
  const run = () => trading.run();
  const drums = () => trading.playsDrums();
  const nameOf = (plan, index) => runs.nameOf(plan, index, drums());
  const wordsFor = (plan, index) => runs.wordsFor(plan, index, drums());
  const plural = (count, word, more = `${word}s`) => `${count} ${count === 1 ? word : more}`;
  const layout = () => runs.layOut(run(), chorus());
  function takes() {
    const seconds = Math.round((layout().bars * state.beatsPerBar * 60) / state.bpm);
    const [minutes, rest] = [Math.floor(seconds / 60), seconds % 60];
    return `${minutes ? `${minutes} min ` : ""}${rest || !minutes ? `${rest} s` : ""}`.trim();
  }
  const loops = () => run().end === "round";
  const lasts = () => (loops() ? "until you stop" : plural(layout().choruses, "chorus", "choruses"));
  const summary = () => `${run().name}, ${lasts()}`;
  // Blue when you're in front, cream when you're backing someone, both when you trade.
  const tone = (part) => (part.kind === "head" && drums()) ? "band" : ({ comp: "band", trade: "both" })[part.kind] || "you";

  // ---- Changing it ----
  let open; // the step being changed, or null. Until one is tapped, a plan with a single step shows it
  let naming = false;
  let listing = false; // My runs is open
  let focusOn = "";
  function change(edit) {
    const next = structuredClone(run());
    edit(next.parts, next);
    store.put(trading.songKey(), next);
    naming = false;
    state.lastTradingVisualKey = "";
    renderPosition();
    refresh();
  }
  function choose(id) {
    open = undefined;
    naming = false;
    listing = false;
    store.put(trading.songKey(), store.find(id, drums()));
    state.lastTradingVisualKey = "";
    renderPosition();
    refresh();
  }
  const act = (key, text, press, props = {}) => {
    const button = make("button", { type: "button", data: { key }, ...props }, ...[text].flat());
    button.addEventListener("click", () => { focusOn = key; press(); });
    return button;
  };
  const group = (label, name, choices, chosen, put) => make("div", { className: "seg", role: "group", ariaLabel: label },
    ...choices.map(([value, text]) => act(`${name} ${value}`, text, () => put(value), { ariaPressed: String(value === chosen) })));
  function editor(part, index, count) {
    const set = (values) => change((parts) => { parts[index] = { times: parts[index].times, ...values }; });
    const move = (by) => { open = index + by; focusOn = by < 0 ? "earlier" : "later"; change((parts) => parts.splice(index + by, 0, ...parts.splice(index, 1))); };
    const kinds = { head: { kind: "head" }, comp: { kind: "comp", who: "sax" }, solo: { kind: "solo" }, trade: { kind: "trade", bars: 4, who: "single" } };
    const sum = () => getActiveLoopRange().bars;
    const alone = count === 1;
    const sections = Array.isArray(chorus()) && getTradingOptionsForForm().some(({ value }) => value === "tradeSections");
    const bars = [[2, "2s"], [4, "4s"], [8, "8s"], ...(sections || part.bars === "sections" ? [["sections", "Sections"]] : []), ["chorus", "Chorus"], ["build", "Build up"]];
    const partners = Object.entries(PARTNER).filter(([who]) => who !== "drums" || part.who === "drums" || !drums());
    const takesMore = part.kind === "trade" && part.bars !== "build" && layout().parts[index].length / part.times > sum();
    return make("div", { className: "run-edit" },
      alone && part.kind === "trade" ? null : group("What happens", "kind", [["head", drums() ? "Time" : "Head"], ["comp", "Comp"], ["solo", "Solo"], ["trade", "Trade"]], part.kind, (kind) => { if (kind !== part.kind) set(kinds[kind]); }),
      part.kind === "comp" ? make("h3", {}, "Who solos") : null,
      part.kind === "comp" ? group("Who solos", "who", Object.entries(INSTRUMENT), part.who, (who) => set({ kind: "comp", who })) : null,
      part.kind === "trade" ? make("h3", {}, "Bars each") : null,
      part.kind === "trade" ? group("Bars each", "bars", bars, part.bars, (length) => set({ kind: "trade", who: part.who, bars: length })) : null,
      part.bars === "build" ? make("p", {}, "Twos, fours, eights, then a chorus each") : null,
      takesMore && part.bars !== "chorus" ? make("p", {}, `Goes over ${plural(layout().parts[index].length / part.times / sum(), "chorus", "choruses")}, so your turns are equal`) : null,
      part.kind === "trade" ? make("h3", {}, "Trade with") : null,
      part.kind === "trade" ? group("Trade with", "who", partners, part.who, (who) => set({ kind: "trade", bars: part.bars, who })) : null,
      alone && loops() ? null : make("div", { className: "run-times" }, make("span", {}, "Times round"),
        act("fewer", "−", () => change((parts) => { parts[index].times -= 1; }), { ariaLabel: "Once less", disabled: part.times <= 1 }),
        make("b", { ariaLive: "polite" }, String(part.times)),
        act("more", "+", () => change((parts) => { parts[index].times += 1; }), { ariaLabel: "Once more", disabled: part.times >= runs.MOST_TIMES })),
      alone ? null : make("div", { className: "seg" },
        act("earlier", "Earlier", () => move(-1), { disabled: index === 0 }),
        act("later", "Later", () => move(1), { disabled: index === count - 1 }),
        act("remove", "Remove", () => { open = null; focusOn = `part ${Math.max(0, index - 1)}`; change((parts) => parts.splice(index, 1)); }, { className: "is-danger", disabled: count === 1 })));
  }
  const line = (number, part, name, words, ...rest) => [make("i", { className: "run-tone", ariaHidden: "true", data: { tone: tone(part) } }), make("span", { className: "run-number", ariaHidden: "true" }, String(number)), make("b", {}, ...name), make("small", {}, words), ...rest];
  function partRow(plan, part, index) {
    const isOpen = open === index;
    return make("li", { className: `run-part${isOpen ? " is-open" : ""}` },
      act(`part ${index}`, line(index + 1, part, [nameOf(plan, index), part.times > 1 ? make("span", { className: "times" }, ` ×${part.times}`) : ""], wordsFor(plan, index), icon(CHEV)), () => { open = isOpen ? null : index; refresh(); }, { className: "run-top", ariaExpanded: String(isOpen) }),
      isOpen ? editor(part, index, plan.parts.length) : null);
  }
  // While it plays, a line for each stage and the bars left in this one. Going round one thing for ever, there's nothing to count.
  function stageRow(plan, stage, index, now, only) {
    const here = now.part?.stage === index, done = now.part ? index < now.part.stage : false, next = now.next?.stage === index && !here;
    return make("li", { className: `run-part${here ? " is-now" : done && !next ? " is-done" : ""}` },
      make("div", { className: "run-top" }, ...line(index + 1, stage, [nameOf(plan, stage)], wordsFor(plan, stage),
        here && !only ? make("strong", { ariaLabel: plural(now.left, "bar left", "bars left") }, String(now.left)) : next ? make("em", {}, "Next") : done ? icon(TICK) : null).filter(Boolean)),
      here && !only ? make("div", { className: "run-done", ariaHidden: "true" }, make("i", { style: `width:${Math.round(now.done * 100)}%` })) : null);
  }

  // ---- The panel ----
  const length = make("small");
  const presets = make("div", { className: "seg run-presets", role: "group", ariaLabel: "Presets" }, ...runs.ready(false).map(({ id, name }) => {
    const button = make("button", { type: "button" }, name);
    button.addEventListener("click", () => { if (run().id !== id) choose(id); });
    paints.push(() => button.setAttribute("aria-pressed", String(run().id === id)));
    return button;
  }));
  // The one thing most people change: how long it goes on.
  const resize = (by) => { const next = runs.resize(run(), by); if (next) change((_, plan) => { plan.parts = next.parts; }); };
  const choruses = make("b", { ariaLive: "polite" });
  const shorter = make("button", { type: "button", ariaLabel: "One chorus less" }, "−");
  const longer = make("button", { type: "button", ariaLabel: "One chorus more" }, "+");
  shorter.addEventListener("click", () => resize(-1));
  longer.addEventListener("click", () => resize(1));
  const loop = make("button", { type: "button", className: "run-loop" }, icon(LOOP), "Loop");
  loop.addEventListener("click", () => change((_, next) => { next.end = loops() ? "stop" : "round"; }));
  const size = make("div", { className: "run-times run-size" }, make("span", {}, choruses, length), shorter, longer, loop);
  const list = make("ol", { className: "run-parts" });
  const add = act("add", [icon(PLUS), "Add a chorus"], () => {
    open = run().parts.length;
    focusOn = `part ${open}`;
    change((parts) => parts.push({ kind: "comp", who: "sax", times: 1 }));
  }, { className: "run-add" });
  const saving = make("div", { className: "run-mine", hidden: true });
  const mine = make("button", { type: "button", className: "run-list" }, "My runs", icon(CHEV));
  mine.addEventListener("click", () => { listing = !listing; naming = false; refresh(); });
  const edits = make("div", { className: "run-more" }, add, mine);
  const node = make("section", { className: "run-panel", ariaLabel: "Plan" }, presets, list, size, edits, saving);

  function paintSaving() {
    const now = run();
    if (naming) {
      const input = make("input", { type: "text", maxLength: 40, value: store.mine().some(({ id }) => id === now.id) ? now.name : "", placeholder: "My run", ariaLabel: "Name this plan", autocomplete: "off" });
      const keep = () => { const { name } = store.keep(trading.songKey(), now, input.value); naming = false; focusOn = `mine ${store.current(trading.songKey()).id}`; refresh(); window.setTimeout(() => { said.textContent = `Saved as ${name}`; }); };
      input.addEventListener("keydown", (event) => { event.stopPropagation(); if (event.key === "Enter") { event.preventDefault(); keep(); } // or the key would press whatever gets the focus next
        if (event.key === "Escape") { event.preventDefault(); naming = false; focusOn = "save"; refresh(); } });
      input.addEventListener("change", (event) => event.stopPropagation());
      saving.replaceChildren(make("div", { className: "run-save" }, input, act("keep", "Save", keep, { className: "secondary-button" })));
      input.focus({ preventScroll: true });
      return;
    }
    const own = store.mine().some(({ id }) => id === now.id);
    saving.replaceChildren(...[
      ...store.mine().map((each) => act(`mine ${each.id}`, [make("span", {}, each.name), make("small", {}, each.end === "round" ? "Loops" : plural(runs.layOut(each, chorus()).choruses, "chorus", "choruses"))], () => choose(each.id), { className: "run-saved", ariaPressed: String(each.id === now.id) })),
      !own || store.changed(now, drums()) ? act("save", "Save this plan", () => { naming = true; refresh(); }, { className: "secondary-button" }) : null,
      own ? act("drop", `Delete ${now.name}`, () => { store.drop(trading.songKey(), now.id); open = undefined; focusOn = "save"; renderPosition(); refresh(); }, { className: "text-button is-danger" }) : null
    ].filter(Boolean));
  }
  const said = make("p", { className: "sr-only", role: "status" });
  node.append(said);

  const nowPlaying = (bar) => (bar === null ? null : runs.partAt(run(), Math.max(0, Math.floor(bar)), chorus()));
  let shown = "";
  let shownSaving = "";
  paints.push(() => {
    if (!trading.isRun()) { shown = ""; return; }
    const playing = state.isPlaying;
    const at = trading.now();
    const now = playing ? (state.activeBeatIndex < 0 || at === null ? {} : nowPlaying(at / state.beatsPerBar)) || { part: { stage: layout().stages.length } } : null;
    [presets, edits, size].forEach((part) => { part.hidden = playing; });
    saving.hidden = playing || !listing;
    mine.setAttribute("aria-expanded", String(listing));
    choruses.textContent = loops() ? "Until you stop" : plural(layout().choruses, "chorus", "choruses");
    length.textContent = loops() ? "Goes round the song" : takes();
    loop.setAttribute("aria-pressed", String(loops()));
    shorter.hidden = longer.hidden = loops();
    shorter.disabled = !runs.resize(run(), -1);
    longer.disabled = !runs.resize(run(), 1);
    add.disabled = run().parts.length >= runs.MOST_PARTS;
    const song = trading.songKey();
    if (open === undefined) open = run().parts.length === 1 ? 0 : null;
    const key = JSON.stringify([run(), chorus(), drums(), playing, now?.part?.stage, now?.left, now?.next?.stage, playing || open]);
    if (key !== shown) {
      shown = key;
      if (open >= run().parts.length) open = null;
      const held = list.contains(document.activeElement) || focusOn;
      const { stages } = layout();
      list.replaceChildren(...(playing ? stages.map((stage, index) => stageRow(run(), stage, index, now, loops() && stages.length === 1)) : run().parts.map((part, index) => partRow(run(), part, index))));
      if (held) refocus(list);
    }
    const savingKey = JSON.stringify([song, run(), chorus(), drums(), naming, listing, store.mine().length]);
    if (savingKey !== shownSaving) { shownSaving = savingKey; paintSaving(); refocus(saving); }
    focusOn = "";
  });
  const refocus = (within) => [...within.querySelectorAll("[data-key]")].find(({ dataset, disabled }) => focusOn && dataset.key === focusOn && !disabled)?.focus({ preventScroll: true });

  // ---- Above the chart ----
  const doing = (kind) => (kind === "head" && drums() ? "Comp with the band" : kind === "solo" && drums() ? "The band drops out" : DOING[kind]);
  const until = (kind) => (kind === "head" && drums() ? "Keep time" : UNTIL[kind]);
  const DOING = { head: "Play the melody", solo: "The band backs you" };
  const UNTIL = { head: "Keep playing the melody", comp: "Keep comping", solo: "Keep soloing" };
  const inBars = (count) => `in ${plural(count, "bar")}`;
  function status(at) {
    const plan = run();
    const first = plan.parts[0];
    if (!state.isPlaying || at === null || state.activeBeatIndex < 0) {
      const counting = state.isPlaying && state.activeBeatIndex < 0;
      return { kind: "stopped", tone: tone(first), chip: nameOf(plan, 0), main: counting ? "Get ready" : "Press play", sub: counting ? wordsFor(plan, 0) : `${nameOf(plan, 0).startsWith(plan.name) ? wordsFor(plan, 0) : plan.name}, ${lasts()}` };
    }
    if (state.runEnded) return { kind: "them", tone: "you", chip: "The end", main: "Let it ring", sub: "" };
    const bar = Math.max(0, Math.floor(at));
    const now = nowPlaying(bar);
    const turn = trading.turnAt(bar);
    if (!now || !turn) return { kind: "them", tone: "you", chip: "The end", main: "", sub: "" };
    const { part, left, next } = now;
    const kind = turn.who === "you" ? "you" : "them";
    const after = next ? nameOf(plan, next) : "The end";
    const forever = next?.stage === part.stage; // one thing, going round until they stop
    if (part.kind === "trade") {
      // Whose turn it is matters most here, so what's next goes beside it.
      const mine = turn.who === "you";
      const bars = Math.max(1, turn.start + turn.bars - bar);
      const who = mine ? "Your turn" : INSTRUMENT[turn.who] || "Band";
      const over = bars >= left && !forever;
      const follows = trading.turnAt(turn.start + turn.bars);
      return { kind: mine ? "you" : "them", turn, tone: mine ? "you" : "band", chip: who, main: over ? `${after} ${inBars(bars)}` : mine ? plural(bars, "bar left", "bars left") : `Your turn ${inBars(bars)}`,
        sub: [over ? "" : mine ? `Then ${INSTRUMENT[follows?.who]?.toLowerCase() || "the band"}` : forever && why(trading.log().get(turn.start)), over || forever ? "" : `${after} ${inBars(left)}`].filter(Boolean).join(". ") };
    }
    // The last four bars say what's coming, as large as what you were doing.
    if (!forever && left <= Math.min(4, Math.floor(part.length / 2))) {
      return { kind, turn, tone: next ? tone(next) : "you", soon: true, chip: after, main: inBars(left), sub: next ? `${until(part.kind)} until then` : "Everyone stops on the next beat 1" };
    }
    return { kind, turn, tone: tone(part), chip: nameOf(plan, part), main: part.kind === "comp" ? `${INSTRUMENT[part.who]} ${part.who === "drums" ? "are" : "is"} soloing` : doing(part.kind), sub: forever ? "Until you stop" : `${after} ${inBars(left)}` };
  }
  return { node, status, summary, adopt(parts) { store.put(trading.songKey(), { ...runs.ready(drums())[0], parts }); } };
};
