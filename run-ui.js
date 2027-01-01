// The run in the Trade panel: pick one, change it chorus by chorus, save it. And what to play now, in words for above the chart.
window.FormClickRunPanel = ({ make, icon, CHEV, chip, paints, refresh }) => {
  const runs = window.FormClickRuns;
  const store = runs.store();
  const PLUS = '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M6 1.500v9M1.500 6h9"/></svg>';
  const TICK = '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M2 6.500l3 3L10.500 3"/></svg>';
  const INSTRUMENT = { sax: "Sax", piano: "Piano", bass: "Bass", drums: "Drums" };
  const PARTNER = { single: "Turns", sax: "Sax", piano: "Piano", bass: "Bass", band: "Band" };
  const chorus = () => getActiveLoopRange().bars;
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
  const lasts = () => `${plural(layout().choruses, "chorus", "choruses")}, ${takes()}`;
  // Blue when you're in front, cream when you're backing someone, both when you trade.
  const tone = (part) => (part.kind === "head" && drums()) ? "band" : ({ comp: "band", trade: "both" })[part.kind] || "you";

  // ---- Changing it ----
  let open = null; // the chorus being changed
  let naming = false;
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
    open = null;
    naming = false;
    store.put(trading.songKey(), store.find(id, drums()));
    state.lastTradingVisualKey = "";
    renderPosition();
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
    return make("div", { className: "run-edit" },
      group("What happens", "kind", [["head", drums() ? "Time" : "Head"], ["comp", "Comp"], ["solo", "Solo"], ["trade", "Trade"]], part.kind, (kind) => { if (kind !== part.kind) set(kinds[kind]); }),
      part.kind === "comp" ? make("h3", {}, "Who solos") : null,
      part.kind === "comp" ? group("Who solos", "who", Object.entries(INSTRUMENT), part.who, (who) => set({ kind: "comp", who })) : null,
      part.kind === "trade" ? make("h3", {}, "Bars each, and who with") : null,
      part.kind === "trade" ? group("Bars each", "bars", [[2, "2s"], [4, "4s"], [8, "8s"]], part.bars, (bars) => set({ kind: "trade", who: part.who, bars })) : null,
      part.kind === "trade" ? group("Trade with", "who", Object.entries(PARTNER), part.who, (who) => set({ kind: "trade", bars: part.bars, who })) : null,
      make("div", { className: "run-times" }, make("span", {}, "Times round"),
        act("fewer", "−", () => change((parts) => { parts[index].times -= 1; }), { ariaLabel: "Once less", disabled: part.times <= 1 }),
        make("b", { ariaLive: "polite" }, String(part.times)),
        act("more", "+", () => change((parts) => { parts[index].times += 1; }), { ariaLabel: "Once more", disabled: part.times >= runs.MOST_TIMES })),
      make("div", { className: "seg" },
        act("earlier", "Earlier", () => move(-1), { disabled: index === 0 }),
        act("later", "Later", () => move(1), { disabled: index === count - 1 }),
        act("remove", "Remove", () => { open = null; focusOn = `part ${Math.max(0, index - 1)}`; change((parts) => parts.splice(index, 1)); }, { className: "is-danger", disabled: count === 1 })));
  }
  function partRow(plan, part, index, now) {
    const name = [make("b", {}, nameOf(plan, index), part.times > 1 ? make("span", { className: "times" }, ` ×${part.times}`) : null), make("small", {}, wordsFor(plan, index))];
    const number = make("span", { className: "run-number", ariaHidden: "true" }, String(index + 1));
    const swatch = make("i", { className: "run-tone", ariaHidden: "true", data: { tone: tone(part) } });
    if (now) {
      const here = now.part?.index === index, done = now.part ? index < now.part.index : false, next = now.next?.index === index && !here;
      const row = make("li", { className: `run-part${here ? " is-now" : done ? " is-done" : ""}` },
        make("div", { className: "run-top" }, swatch, number, make("span", { className: "row-name" }, ...name),
          here ? make("strong", { ariaLabel: plural(now.left, "bar left", "bars left") }, String(now.left)) : next ? make("em", {}, "Next") : done ? icon(TICK) : null),
        here ? make("div", { className: "run-done", ariaHidden: "true" }, make("i", { style: `width:${Math.round(now.done * 100)}%` })) : null);
      return row;
    }
    const isOpen = open === index;
    return make("li", { className: `run-part${isOpen ? " is-open" : ""}` },
      act(`part ${index}`, [swatch, number, make("span", { className: "row-name" }, ...name), icon(CHEV)], () => { open = isOpen ? null : index; refresh(); }, { className: "run-top", ariaExpanded: String(isOpen) }),
      isOpen ? editor(part, index, plan.parts.length) : null);
  }

  // ---- The panel ----
  const title = make("b"), length = make("small");
  const heading = make("div", { className: "run-head" }, title, make("span", {}, "Bars left"));
  const which = chip("Run", () => {
    const now = run();
    const all = [...runs.ready(drums()), ...store.mine()].map(({ id, name }) => [id, name]);
    return store.changed(now, drums()) ? [["changed", `${now.name}, changed`], ...all] : all;
  }, () => (store.changed(run(), drums()) ? "changed" : run().id), (id) => { if (id !== "changed") choose(id); });
  // The one thing most people change: how long it goes on.
  const resize = (by) => { const next = runs.resize(run(), by); if (next) change((_, plan) => { plan.parts = next.parts; }); };
  const choruses = make("b", { ariaLive: "polite" });
  const shorter = make("button", { type: "button", ariaLabel: "One chorus less" }, "−");
  const longer = make("button", { type: "button", ariaLabel: "One chorus more" }, "+");
  shorter.addEventListener("click", () => resize(-1));
  longer.addEventListener("click", () => resize(1));
  const size = make("div", { className: "run-times run-size" }, make("span", {}, "Times through", length), shorter, choruses, longer);
  const list = make("ol", { className: "run-parts" });
  const add = act("add", [icon(PLUS), "Add a chorus"], () => {
    open = run().parts.length;
    focusOn = `part ${open}`;
    change((parts) => parts.push({ kind: "comp", who: "sax", times: 1 }));
  }, { className: "run-add" });
  const ending = chip("At the end", () => [["stop", "End together"], ["round", "Go round again"]], () => run().end, (end) => change((_, next) => { next.end = end; }));
  const saving = make("div", { className: "run-save" });
  const edits = make("div", { className: "stack" }, add, ending, saving);
  const node = make("section", { className: "run-panel", ariaLabel: "Run" }, which, size, heading, list, edits);

  function paintSaving() {
    const now = run();
    if (naming) {
      const input = make("input", { type: "text", maxLength: 40, value: store.mine().some(({ id }) => id === now.id) ? now.name : "", placeholder: "My run", ariaLabel: "Name this run", autocomplete: "off" });
      const keep = () => { const { name } = store.keep(trading.songKey(), now, input.value); naming = false; focusOn = "add"; refresh(); window.setTimeout(() => { said.textContent = `Saved as ${name}`; }); };
      input.addEventListener("keydown", (event) => { event.stopPropagation(); if (event.key === "Enter") { event.preventDefault(); keep(); } // or the key would press whatever gets the focus next
        if (event.key === "Escape") { event.preventDefault(); naming = false; focusOn = "save"; refresh(); } });
      input.addEventListener("change", (event) => event.stopPropagation());
      saving.replaceChildren(input, act("keep", "Save", keep, { className: "secondary-button" }));
      input.focus({ preventScroll: true });
      return;
    }
    const own = store.mine().some(({ id }) => id === now.id);
    saving.replaceChildren(...[
      store.changed(now, drums()) ? act("save", "Save this run", () => { naming = true; refresh(); }, { className: "secondary-button" }) : null,
      own ? act("drop", "Delete this run", () => { store.drop(trading.songKey(), now.id); open = null; focusOn = "add"; renderPosition(); refresh(); }, { className: "text-button is-danger" }) : null
    ].filter(Boolean));
  }
  const said = make("p", { className: "sr-only", role: "status" });
  node.append(said);

  const nowPlaying = (bar) => (bar === null ? null : runs.partAt(run(), Math.max(0, Math.floor(bar)), chorus()));
  let shown = "";
  let shownSaving = "";
  paints.push(() => {
    node.hidden = !trading.isRun();
    if (node.hidden) { shown = ""; return; }
    const playing = state.isPlaying;
    const at = trading.now();
    const now = playing ? (state.activeBeatIndex < 0 || at === null ? {} : nowPlaying(at / state.beatsPerBar)) || { part: { index: run().parts.length } } : null;
    which.hidden = playing;
    edits.hidden = playing;
    heading.hidden = !playing;
    size.hidden = playing;
    title.textContent = run().name;
    length.textContent = `About ${takes()}`;
    choruses.textContent = String(layout().choruses);
    shorter.disabled = !runs.resize(run(), -1);
    longer.disabled = !runs.resize(run(), 1);
    add.hidden = run().parts.length >= runs.MOST_PARTS;
    const song = trading.songKey();
    const key = JSON.stringify([run(), drums(), playing, now?.part?.index, now?.left, now?.next?.index, playing || open]);
    if (key !== shown) {
      shown = key;
      if (open !== null && open >= run().parts.length) open = null;
      const held = list.contains(document.activeElement) || focusOn;
      list.replaceChildren(...run().parts.map((part, index) => partRow(run(), part, index, now)));
      if (held && focusOn) {
        const again = [...node.querySelectorAll("[data-key]")].find(({ dataset, disabled }) => dataset.key === focusOn && !disabled);
        again?.focus({ preventScroll: true });
      }
      focusOn = "";
    }
    const savingKey = JSON.stringify([song, run(), drums(), naming, store.mine().length]);
    if (savingKey !== shownSaving) { shownSaving = savingKey; paintSaving(); }
  });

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
      return { kind: "stopped", tone: tone(first), chip: nameOf(plan, 0), main: counting ? "Get ready" : "Press play", sub: counting ? wordsFor(plan, 0) : `${plan.name}: ${lasts()}` };
    }
    if (state.runEnded) return { kind: "them", tone: "you", chip: "The end", main: "Let it ring", sub: "" };
    const bar = Math.max(0, Math.floor(at));
    const now = nowPlaying(bar);
    const turn = trading.turnAt(bar);
    if (!now || !turn) return { kind: "them", tone: "you", chip: "The end", main: "", sub: "" };
    const { part, left, next } = now;
    const kind = turn.who === "you" ? "you" : "them";
    const after = next ? nameOf(plan, next.index) : "The end";
    if (part.kind === "trade") {
      // Whose turn it is matters most here, so what's next goes beside it.
      const mine = turn.who === "you";
      const bars = Math.max(1, turn.start + turn.bars - bar);
      const who = mine ? "Your turn" : INSTRUMENT[turn.who] || "Band";
      const over = bars >= left;
      const follows = trading.turnAt(turn.start + turn.bars);
      return { kind: mine ? "you" : "them", turn, tone: mine ? "you" : "band", chip: who, main: over ? `${after} ${inBars(bars)}` : mine ? plural(bars, "bar left", "bars left") : `Your turn ${inBars(bars)}`,
        sub: over ? "" : `${mine ? `Then ${INSTRUMENT[follows?.who]?.toLowerCase() || "the band"}. ` : ""}${after} ${inBars(left)}` };
    }
    // The last four bars say what's coming, as large as what you were doing.
    if (left <= Math.min(4, Math.floor(part.length / 2))) {
      return { kind, turn, tone: next ? tone(next) : "you", soon: true, chip: after, main: inBars(left), sub: next ? `${until(part.kind)} until then` : "Everyone stops on the next beat 1" };
    }
    return { kind, turn, tone: tone(part), chip: nameOf(plan, part.index), main: part.kind === "comp" ? `${INSTRUMENT[part.who]} ${part.who === "drums" ? "are" : "is"} soloing` : doing(part.kind), sub: `${after} ${inBars(left)}` };
  }
  return { node, status };
};
