// Jam, which is trading with the band or playing a run: its button, the panel, and what was played drawn on the chart. trading.js decides the turns.
(() => {
  const make = (tag, props = {}, ...kids) => {
    const { data, style, ...rest } = props;
    const node = Object.assign(document.createElement(tag), rest);
    if (style) node.style.cssText = style;
    Object.assign(node.dataset, data);
    node.append(...kids.filter((kid) => kid !== null && kid !== undefined));
    return node;
  };
  const icon = (html) => { const node = document.createElement("template"); node.innerHTML = html; return node.content.firstChild; };
  const CHEV = '<svg class="chev" aria-hidden="true" width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M2 4 6 8 10 4"/></svg>';
  const pick = (select, value) => { select.value = value; select.dispatchEvent(new Event("change", { bubbles: true })); };
  const INSTRUMENT = { piano: "Piano", sax: "Sax", bass: "Bass", drums: "Drums" };
  const WHO = { you: "You", ...INSTRUMENT, band: "Whole band", head: "Head", mine: "Your solo" };
  const shortName = (name) => name.split(":")[0];
  const style_ = (name) => name.split(": ")[1] || "";
  const per = () => state.beatsPerBar;
  // ---- What was played, as marks ----
  const DRUM_ROWS = ["crash", "ride", "cross", "snare", "htom", "ltom", "kick", "pedal"];
  const NOTES = ["C", "D♭", "D", "E♭", "E", "F", "F♯", "G", "A♭", "A", "B♭", "B"];
  const noteName = (midi) => NOTES[((Math.round(midi) % 12) + 12) % 12];
  const LANE = { high: 0.12, mid: 0.5, low: 0.88 };
  function marksOf(entry, live = Infinity) {
    if (!entry) return [];
    if (entry.who === "you") {
      const pitches = entry.hits.map(({ midi }) => midi).filter((midi) => midi !== undefined);
      const [low, high] = [Math.min(...pitches), Math.max(...pitches)];
      const rowOf = (drum) => DRUM_ROWS.indexOf(drum) / (DRUM_ROWS.length - 1);
      // A cymbal heard with a drum gets its own mark.
      return entry.hits.flatMap((hit) => (hit.also ? [hit, { ...hit, drum: hit.also }] : [hit])).map(({ at, colour, drum, midi, level = 0.6, db, length, open }) => ({ at: Math.max(0, at), length: open && live < Infinity ? Math.max(0.1, live - at) : length, midi, y: drum ? rowOf(drum) : midi === undefined ? LANE[colour] : high === low ? 0.5 : (high - midi) / (high - low), loud: db !== undefined ? db > -24 : level > 0.5 }));
    }
    if (entry.marks?.of === entry.notes) return entry.marks;
    const notes = entry.notes || [];
    const pitches = notes.flatMap((note) => note.notes || []);
    const [low, high] = [Math.min(...pitches), Math.max(...pitches)];
    const marks = notes.filter((note) => note.drum !== "buzz" || note.roll).flatMap((note) => {
      const at = note.beat + window.FormClickSoloing.noteOffset(note, state.bpm, isStraightFeel());
      if (note.drum) return [{ at, y: DRUM_ROWS.indexOf(note.drum === "buzz" ? "snare" : note.drum) / 7, loud: note.velocity > 0.55, length: note.roll || 0, roll: Boolean(note.roll) }];
      return note.notes.map((pitch, index) => ({ at, midi: index === note.notes.length - 1 ? pitch : undefined, y: high === low ? 0.5 : (high - pitch) / (high - low), length: note.length, gold: note.accent }));
    });
    marks.of = entry.notes;
    entry.marks = marks;
    return marks;
  }
  // Draws beats [from, from + span) of a turn, up to the moment it has reached.
  function trace(node, entry, from, span, upTo = Infinity) {
    const marks = marksOf(entry, upTo).filter(({ at }, index, all) => Math.min(at, entry.bars * per() - 0.1) >= from - 0.001 && Math.min(at, entry.bars * per() - 0.1) < from + span && at <= upTo);
    const key = entry ? `${entry.start} ${entry.who} ${from} ${span} ${marks.length} ${entry.solo || ""} ${entry.who === "you" ? marks.map(({ y, length = 0, midi }) => `${y.toFixed(2)},${length.toFixed(1)},${midi === undefined ? "" : Math.round(midi)}`).join(" ") : ""}` : "";
    if (node.traceKey === key && node.traceOf === entry?.notes) return;
    node.traceKey = key;
    node.traceOf = entry?.notes;
    const wide = node.clientWidth;
    let free = -Infinity; // where the last name ended
    node.replaceChildren(...marks.map((mark) => {
      const left = ((Math.min(mark.at, entry.bars * per() - 0.1) - from) / span) * 100;
      const width = mark.length ? `width:max(6px, calc(${(Math.min(mark.length, from + span - mark.at) / span) * 100}% - 1px));` : "";
      // A note is named where there's room for it.
      const x = (left / 100) * wide;
      const name = mark.midi !== undefined && x > free && x < wide - 9 ? noteName(mark.midi) : "";
      if (name) free = x + name.length * 7 + 3;
      return make("i", { className: `${entry.who === "you" ? mark.length ? "mine held" : "mine" : mark.length ? mark.roll ? "roll" : "note" : "hit"}${mark.gold ? " gold" : ""}${mark.loud ? " loud" : ""}`, style: `left:${left}%;top:${mark.y * 100}%;${width}` }, name ? make("em", {}, name) : null);
    }));
  }

  // ---- Where things are ----
  const here = () => { const beat = trading.now(); return beat === null ? null : beat / per(); };
  const viewBar = () => { const bar = here(); return bar === null ? (state.resumeBeatIndex ?? 0) / per() : Math.max(0, bar); };
  const nameOf = (turn, short) => {
    if (!turn) return "";
    if (turn.who === "you") return "You";
    if (turn.who === "band") return "The band";
    const cast = trading.castOf(turn);
    if (!cast) return `${WHO[turn.who]} (muted)`;
    const full = trading.playerName(cast.style);
    return short ? shortName(full) : full;
  };
  const nextTurn = (turn) => trading.turnAt(turn.start + turn.bars);
  const formBar = (bar) => getPositionFromBeat(bar * per()).barIndex + 1;
  const plural = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;
  const words = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight"];
  function why(entry) {
    const { reply } = entry?.answer || {};
    if (!reply) return "";
    const heard = trading.log().get(entry.answer.to)?.heard;
    const bar = heard?.idea ? formBar(entry.answer.to + heard.idea.bar) : 0;
    const whose = trading.isExample() ? "the example's" : "your";
    const what = entry.answer.reply.bar?.some(({ tune }) => tune !== undefined) ? "idea" : "rhythm";
    const said = {
      shape: { building: "Keeps building from where it got to", settling: "Carries on winding down", arch: "Brings the rise and fall to rest", steady: "Keeps the same groove going" }[reply.shape],
      own: "Plays an idea of their own",
      copy: `Copies ${whose} ${what} from bar ${bar}, then changes the ending`,
      answer: `Starts with ${whose} ${what} from bar ${bar}, then finishes it another way`,
      contrast: heard?.perBar > 4.5 ? "Leaves space, because that was busy" : "Fills the space that was left"
    }[reply.kind];
    return said || "";
  }
  // What's happening, in words, for every version.
  function status() {
    if (!trading.on()) return { kind: "off", chip: "Jam is off", main: "Choose a length to start trading", sub: "" };
    const at = here();
    if (trading.isRun()) return runPanel.status(at);
    const bar = at === null ? null : Math.max(0, at); // the first beat is drawn a moment before it sounds
    if (bar === null) {
      const first = trading.turnsBetween(0, trading.roundBars()).find(({ who }) => who === "you");
      return { kind: "stopped", chip: "Ready", main: "Press play", sub: first ? (first.start ? `The band starts. You come in at bar ${formBar(first.start)}.` : "You start, straight after the count-in.") : "Give yourself a turn to join in." };
    }
    if (state.activeBeatIndex < 0) return { kind: "stopped", chip: "Count-in", main: "Get ready", sub: `${nameOf(trading.turnAt(0), true)} first` };
    const turn = trading.turnAt(Math.floor(bar));
    if (!turn) return { kind: "off", chip: "", main: "", sub: "" };
    const left = Math.max(1, turn.start + turn.bars - Math.floor(bar));
    const next = nextTurn(turn);
    const bars = `${words[left] || left} bar${left === 1 ? "" : "s"} left`;
    if (turn.who === "you") return { kind: "you", turn, next, left, chip: "Your turn", main: bars, sub: next.who === "you" ? "Then you again" : `${nameOf(next, true)} ${next.who === "band" ? "comes in" : trading.options.listen === "off" ? "plays" : "replies"} at bar ${formBar(next.start)}` };
    const entry = trading.log().get(turn.start);
    return { kind: "them", turn, next, left, entry, chip: turn.who === "band" ? "Band" : WHO[turn.who], main: nameOf(turn), sub: why(entry) || (next.who === "you" ? `Your turn in ${plural(left, "bar")}` : `${nameOf(next, true)} in ${plural(left, "bar")}`), soon: next.who === "you" ? `Your turn in ${plural(left, "bar")}` : "" };
  }

  // ---- The panel's controls ----
  const narrow = window.matchMedia("(max-width: 999px)");
  const paints = [];
  // How a player tends to play, as a grid of icons with the words for the one you tap.
  const PICTURES = {
    chord: '<circle cx="8" cy="18" r="2.6"/><circle cx="8" cy="12" r="2.6"/><circle cx="8" cy="6" r="2.6"/><path d="M14 6h6M14 12h6M14 18h6"/>',
    repeat: '<path d="M5 11V9a3 3 0 0 1 3-3h11M16 3l3 3-3 3M19 13v2a3 3 0 0 1-3 3H5M8 21l-3-3 3-3"/>',
    slide: '<path d="M3 19C9 19 12 8 18 6"/><circle cx="19.5" cy="5.5" r="2"/><path d="M3 9h2M8 7h2"/>',
    blue: '<path d="M8 3v17c5-2 9-5 9-8 0-4-6-3-9 0"/>',
    start: '<circle cx="5" cy="17" r="2"/><path d="M10 17c4 0 5-3 6-6s2-4 5-4"/>',
    shift: '<path d="M4 6v12M9 12h11M16 8l4 4-4 4"/>',
    arch: '<path d="M3 19C5 7 19 7 21 19"/>',
    two: '<circle cx="8" cy="17" r="3"/><circle cx="14" cy="14" r="3"/><path d="M11 17V4M17 14V4h-6"/>',
    crush: '<path d="M3 12h6M6 9l3 3-3 3M21 12h-6M18 9l-3 3 3 3"/>',
    gap: '<path d="M4 7v10M20 7v10"/><path d="M9 12h.01M12 12h.01M15 12h.01"/>',
    leap: '<path d="M4 19C7 4 17 4 20 19M16 16l4 3 1-5"/>',
    run: '<path d="M3 20h4v-4h4v-4h4V8h4V4h2"/>',
    scoop: '<path d="M4 8c2 12 8 12 10 4l5-7M14 5h5v5"/>',
    high: '<path d="M12 21V6M6 11l6-6 6 6M5 3h14"/>',
    low: '<path d="M12 3v15M6 13l6 6 6-6M5 21h14"/>',
    back: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l-4 2"/>',
    loud: '<path d="M4 9v6h4l5 4V5L8 9H4M16 9c2 2 2 4 0 6M19 6c4 4 4 8 0 12"/>',
    grow: '<path d="M3 12 21 4M3 12l18 8M3 12h6"/>',
    triplet: '<circle cx="5" cy="17" r="2.2"/><circle cx="12" cy="17" r="2.2"/><circle cx="19" cy="17" r="2.2"/><path d="M5 8V5h14v3M12 5v3"/>',
    talk: '<path d="M3 5h12v9H8l-5 4zM15 9h6v11l-4-3h-6v-3"/>',
    accent: '<path d="M4 6l16 6-16 6"/>',
    tune: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
    hold: '<path d="M3 12c3-5 6 5 9 0s6 5 9 0"/>',
    home: '<path d="M4 11l8-7 8 7M6 10v10h12V10"/>',
    piano: '<rect x="3" y="5" width="18" height="14" rx="1.5"/><path d="M9 5v14M15 5v14M7.5 5v8h3V5M13.5 5v8h3V5"/>',
    sax: '<path d="M9 3h4v11a3 3 0 0 0 6 0v-2h2M13 14c0 4-2 7-5 7s-4-3-3-5"/>',
    bass: '<path d="M12 2v7M12 9c-6 0-4 5-3 6-3 2-2 7 3 7s6-5 3-7c1-1 3-6-3-6zM12 16v3"/>',
    drums: '<ellipse cx="12" cy="10" rx="8" ry="3"/><path d="M4 10v7c0 4 16 4 16 0v-7M8 2l4 7M17 2l-4 7"/>'
  };
  const HABITS = {
    "Simple chord notes": "chord", "Outlines the chord": "chord", "Says it again": "repeat", "Says it again, oddly": "repeat", "One idea all the way": "repeat", "Same shape, new place": "repeat", "Repeats to be remembered": "repeat",
    "Triplets and slides": "slide", "Hangs on the flat seventh": "blue", "Blues and gospel": "blue", "Bluesy turns": "blue", "Starts small": "start", "Changes one thing": "shift", "Moves the beat": "shift", "Long arches": "arch",
    "Two notes at once": "two", "Crushed notes": "crush", "Big silences": "gap", "Leaves big gaps": "gap", "Few notes": "gap", "Jumps and whole steps": "leap", "Wide jumps": "leap", "Bebop runs": "run", "Notes in between": "run", "Runs in half steps": "run", "Half steps": "run", "Single lines": "run", "Uses the whole bass": "run",
    "Scoops": "scoop", "High and light": "high", "Plays up high": "high", "Comes home low": "low", "Low weight": "low", "Laid back": "back", "Behind the beat": "back", "Big sound": "loud", "Loud and soft": "grow", "Climb, then tumble": "arch",
    "Quick triplets": "triplet", "Triplets everywhere": "triplet", "Toms in threes": "triplet", "Snare and bass drum talk": "talk", "Asks, then answers": "talk", "Shifts the accent": "accent", "Starts on the off-beat": "accent", "Rhythm first": "accent",
    "A tune you could sing": "tune", "Drums with a tune": "tune", "Keeps it simple": "start", "Lets it ring": "hold", "Short and dry": "gap", "Never loses the beat": "back", "Press rolls": "grow", "Feel before speed": "loud", "Signals the way out": "home", "Goes away and comes home": "home", "One idea, new ending": "repeat"
  };
  const picture = (name, size) => icon(`<svg class="pic" aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${PICTURES[name] || PICTURES.tune}</svg>`);
  const SHORT = { "Simple chord notes": "Chord notes", "Triplets and slides": "Triplets, slides", "Hangs on the flat seventh": "Blue endings", "Says it again, oddly": "Odd repeats", "Jumps and whole steps": "Big jumps", "One idea all the way": "One idea", "Same shape, new place": "Moves a shape", "Repeats to be remembered": "Repeats a tune", "Snare and bass drum talk": "Snare, kick talk", "Starts on the off-beat": "Off-beat starts", "A tune you could sing": "Singable", "Never loses the beat": "Steady beat", "Goes away and comes home": "Comes home", "One idea, new ending": "New endings" };
  // A player's habits as icons, with the words for the one you tap. "keep" remembers which that is.
  function habits(id, keep, short = false) {
    const about = PLAYERS[id];
    if (keep.id !== id) { keep.id = id; keep.index = 0; }
    const words = make("p", { className: "habit-words" });
    const tiles = about.points.map(([point], index) => {
      const button = make("button", { type: "button" }, picture(HABITS[point], short ? 22 : 30), make("span", {}, (short && SHORT[point]) || point));
      button.addEventListener("click", () => { keep.index = index; mark(); });
      return button;
    });
    function mark() {
      tiles.forEach((tile, index) => tile.setAttribute("aria-pressed", String(index === keep.index)));
      words.textContent = about.points[keep.index][1];
    }
    mark();
    return [make("div", { className: "habits" }, ...tiles), words];
  }
  function soloist() {
    if (!trading.on()) return null;
    const bar = Math.floor(viewBar());
    const turn = trading.turnsBetween(bar, bar + trading.roundBars()).find((each) => trading.castOf(each));
    return turn ? { id: trading.castOf(turn).style, when: !state.isPlaying ? "First up" : turn.start <= bar ? "Playing now" : "Up next" } : null;
  }
  // Under the chart on narrow screens, following whoever is soloing now or next.
  function profile(cls) {
    const node = make("section", { className: `profile ${cls}`, ariaLabel: "Player profile", hidden: true });
    let shown = "";
    const keep = {};
    paints.push(() => {
      const found = soloist();
      node.hidden = !(found && PLAYERS[found.id]);
      const key = node.hidden ? "" : `${found.id} ${found.when}`;
      if (node.hidden || key === shown) return;
      shown = key;
      const instrument = window.FormClickSoloing.styles.find(({ id }) => id === found.id).instrument;
      node.replaceChildren(
        make("div", { className: "card-head" }, picture(instrument, 30), make("div", {}, make("p", { className: "when" }, found.when), make("h3", {}, trading.playerName(found.id)))),
        ...habits(found.id, keep, true));
    });
    return node;
  }
  function chip(name, choices, get, put, label = name) {
    const said = make("span");
    const select = make("select", { ariaLabel: label });
    const node = make("label", { className: "chip" }, name ? make("span", { className: "chip-name" }, name) : "", make("span", { className: "chip-said", ariaHidden: "true" }, said, icon(CHEV)), select);
    let known = "";
    const paint = () => {
      const list = choices();
      const key = JSON.stringify(list);
      if (key !== known) { known = key; select.replaceChildren(...list.map(([value, text]) => new Option(text, value))); }
      const value = get();
      if (select.value !== value) select.value = value;
      const text = list.find(([id]) => id === value)?.[1] || "";
      if (said.textContent !== text) said.textContent = text;
    };
    select.addEventListener("change", (event) => { event.stopPropagation(); put(select.value); refresh(); });
    paints.push(paint);
    return node;
  }
  function segment(label, choices, get, put, cls = "") {
    const node = make("div", { className: `seg ${cls}`, role: "group", ariaLabel: label });
    let known = "";
    const paint = () => {
      const list = choices();
      const key = JSON.stringify(list);
      if (key !== known) {
        known = key;
        node.replaceChildren(...list.map(([value, text]) => {
          const button = make("button", { type: "button", data: { value } }, text);
          button.addEventListener("click", () => { put(value); refresh(); });
          return button;
        }));
      }
      node.querySelectorAll("button").forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.value === get())));
    };
    paints.push(paint);
    return node;
  }
  const lengths = () => [...els.practiceMode.options].filter(({ value }) => !["normal", "run"].includes(value)).map(({ value, textContent }) => [value, value === "tradeChoruses" ? "Chorus" : textContent.replace(/ \(.*\)$/, "").replace(/^./, (letter) => letter.toUpperCase())]);
  const length = { get: () => els.practiceMode.value, put: (value) => pick(els.practiceMode, value) };
  const partner = { get: () => (trading.isRun() ? "single" : els.tradeWith.value), // everyone in a run can be chosen, as when taking turns
    put: (value) => pick(els.tradeWith, value) };
  const SOURCES = [["mic", "Microphone"], ["tap", "Demo: tapping"], ["drummer", "Demo: drummer"], ["melody", "Demo: melody"], ["off", "Nothing"]];
  const REPLIES = [["auto", "Surprise me"], ["copy", "Copy me"], ["answer", "Respond to my phrases"], ["contrast", "Contrast my playing"]];
  const option = (name) => ({ get: () => trading.options[name], put: (value) => trading.set(name, value) });
  const listenChip = (name) => chip(name, () => SOURCES, option("listen").get, option("listen").put, "They listen to");
  const meters = [];
  function meter() {
    const node = make("span", { className: "meter", ariaHidden: "true" }, ...Array.from({ length: 8 }, () => make("i")));
    meters.push(node);
    return node;
  }
  // One row for each player. Change opens the four of them in the panel, and the open row shows how that one plays.
  const mode = () => (partner.get() === "band" ? "band" : partner.get() === "single" ? "turns" : "one");
  let openRow = null; // a row that was tapped. Until then the open one is whoever is first up.
  let changing = null;
  function choosePlayer(instrument, value) {
    const others = trading.options.dropped.filter((each) => each !== instrument);
    changing = null;
    openRow = instrument;
    if (value === "out") { openRow = null; trading.set("dropped", [...others, instrument]); }
    else {
      trading.set("styles", { ...trading.options.styles, [instrument]: value });
      if (mode() === "turns") trading.set("dropped", others);
      if (mode() === "one") partner.put(instrument);
    }
    refresh();
  }
  // With the whole band there's nobody to choose, only who plays behind you. The switches are the mixer's own mutes,
  // and what's chosen here comes back the next time you trade with the whole band.
  const MUTE = { piano: "#piano-volume-mute", bass: "#mixer-bass-volume-mute", drums: "#drums-volume-mute" };
  const setPlaying = (instrument, on) => { if (Boolean(trading.isOn(instrument)) !== on) document.querySelector(MUTE[instrument]).click(); };
  const bandMix = () => trading.on() && partner.get() === "band" && !document.body.classList.contains("tour-on");
  function restoreBand() { if (bandMix()) Object.entries(trading.options.band || {}).forEach(([instrument, on]) => setPlaying(instrument, on)); }
  Object.entries(MUTE).forEach(([instrument, id]) => document.querySelector(id).addEventListener("click", () => queueMicrotask(() => {
    if (bandMix()) trading.set("band", { ...trading.options.band, [instrument]: Boolean(trading.isOn(instrument)) });
  })));
  function bandSwitch(instrument) {
    const on = Boolean(trading.isOn(instrument));
    const button = make("button", { type: "button", className: "row-top band-switch", role: "switch", ariaChecked: String(on) },
      picture(instrument, 26), make("span", { className: "row-name" }, make("b", {}, INSTRUMENT[instrument]), make("small", {}, on ? "playing" : "muted")),
      make("span", { className: "switch-track", ariaHidden: "true" }, make("i")));
    button.addEventListener("click", () => { setPlaying(instrument, !on); refresh(); });
    return button;
  }
  function playerRow(instrument) {
    const mine = window.FormClickSoloing.styles.filter((style) => style.instrument === instrument);
    const node = make("div", { className: "player-row" });
    const keep = {};
    let shown = "";
    paints.push(() => {
      const how = mode();
      const dropped = how === "turns" && trading.options.dropped.includes(instrument);
      const muted = !trading.isOn(instrument);
      const from = Math.floor(viewBar());
      const turn = trading.on() ? trading.turnsBetween(from, from + trading.roundBars()).find(({ who }) => who === instrument) : null;
      const chosen = trading.options.styles[instrument] || "mix";
      const style = chosen !== "mix" ? chosen : turn && trading.castOf(turn)?.style;
      const first = soloist();
      const firstUp = first && mine.some(({ id }) => id === first.id);
      const open = how !== "band" && !dropped && !muted && (how === "one" ? partner.get() === instrument : openRow ? openRow === instrument : firstUp);
      // You're the drummer, so a drummer who isn't playing is one line, not a player.
      const away = instrument === "drums" && dropped && changing !== "drums";
      const key = JSON.stringify([how, dropped, muted, style, chosen, open, changing === instrument, away, trading.isOn(instrument)]);
      if (key === shown) return;
      shown = key;
      // The sax only ever solos, so it has no place behind you.
      node.hidden = how === "band" && instrument === "sax";
      node.classList.toggle("open", open);
      node.classList.toggle("away", away);
      if (how === "band") {
        if (!node.hidden) node.replaceChildren(bandSwitch(instrument));
        return;
      }
      if (away) {
        const add = make("button", { type: "button", className: "change" }, "Add a drummer");
        add.addEventListener("click", () => choosePlayer("drums", chosen));
        node.replaceChildren(make("div", { className: "row-top" }, picture("drums", 22), make("span", { className: "row-name" }, make("small", {}, "You are on drums")), add));
        return;
      }
      let [title, sub] = style ? [shortName(trading.playerName(style)), style_(trading.playerName(style))] : [INSTRUMENT[instrument], "Auto"];
      if (dropped) [title, sub] = [INSTRUMENT[instrument], "sitting out"];
      else if (muted) [title, sub] = [INSTRUMENT[instrument], "muted in the mixer"];
      const face = make("button", { type: "button", className: "row-name", ariaExpanded: String(open), disabled: dropped || muted }, make("b", {}, title), make("small", {}, sub));
      face.addEventListener("click", () => {
        if (how === "one") partner.put(instrument);
        else openRow = open ? "" : instrument;
        changing = null;
        refresh();
      });
      const change = make("button", { type: "button", className: "change", ariaExpanded: String(changing === instrument), ariaLabel: `Change the ${INSTRUMENT[instrument].toLowerCase()} player` }, "Change", icon(CHEV));
      change.addEventListener("click", () => { changing = changing === instrument ? null : instrument; refresh(); });
      change.hidden = muted;
      const parts = [make("div", { className: "row-top" }, picture(instrument, 26), face, change)];
      if (changing === instrument && !change.hidden) {
        const playing = Object.keys(INSTRUMENT).filter((each) => trading.isOn(each) && !trading.options.dropped.includes(each));
        const choices = [...mine.map(({ id, player }) => [id, shortName(player), style_(player)]), ["mix", "Auto", "suits the song"]];
        if (how === "turns" && !dropped && playing.length > 1) choices.push(["out", "Sit out", "no turns"]);
        parts.push(make("div", { className: "choices" }, ...choices.map(([value, name, words]) => {
          const button = make("button", { type: "button", ariaPressed: String(!dropped && value === chosen) }, make("b", {}, name), make("small", {}, words));
          button.addEventListener("click", () => choosePlayer(instrument, value));
          return button;
        })));
      } else if (open && style) parts.push(...habits(style, keep, true));
      node.replaceChildren(...parts);
    });
    return node;
  }
  // Each slider says what its two ends sound like, and nothing else.
  const RULES = [["busy", "How busy", "Spacious", "Busy"], ["repeat", "Repeating ideas", "New ideas", "Repeats"], ["across", "Over the bar line", "Stops at bar", "Runs over"], ["late", "Behind the beat", "On top", "Laid back"]];
  function fineTune() {
    const usual = window.FormClickSoloing.defaultFeel;
    const rows = RULES.map(([id, name, from, to]) => {
      const input = make("input", { type: "range", min: 0, max: 100, step: 5, ariaLabel: `${name}: ${from} to ${to}` });
      input.addEventListener("input", () => { trading.set("feel", { ...trading.options.feel, [id]: Number(input.value) / 100 }); });
      input.addEventListener("change", (event) => event.stopPropagation());
      paints.push(() => {
        const value = Math.round((trading.options.feel[id] ?? usual[id] ?? 0.5) * 100);
        if (document.activeElement !== input || trading.options.feel[id] === undefined) input.value = value;
      });
      return make("label", { className: "tune-row" }, make("span", {}, from), input, make("span", {}, to));
    });
    const reset = make("button", { type: "button", className: "text-button" }, "Reset");
    reset.addEventListener("click", () => { trading.set("feel", {}); refresh(); });
    paints.push(() => { reset.hidden = !Object.keys(trading.options.feel).length; });
    return make("div", { className: "fine" }, make("h3", {}, "Fine tune"), ...rows, reset);
  }

  // The whole set of settings. It sits beside the chart, or opens over it on narrower screens.
  // The first time, it asks how they'll play before trading starts, then listens for one hit or note to check it hears them.
  const WAYS = {
    drums: { name: "Drums", about: "A real kit, or a practice pad", icon: "drums", ask: "Hit something now", again: "Hit a drum or cymbal a little harder, or move closer." },
    instrument: { name: "Instrument", about: "Guitar, sax or anything else, one note at a time", icon: "sax", ask: "Play a note now", again: "Play one clear note, or move closer." },
    voice: { name: "Voice", about: "Sing your solos", icon: "talk", ask: "Sing a note now", again: "Hold one note, a little louder or closer." }
  };
  const DEAF = {
    MicrophoneDenied: ["The microphone is blocked", "Allow it for this site in your browser settings, then try again."],
    MicrophoneNotFound: ["No microphone was found", "Plug one in, then try again."],
    MicrophoneBusy: ["Something else is using it", "Close the other app that's using the microphone, then try again."],
    MicrophoneUnsupported: ["This browser can't listen here", "Open the app in Safari or Chrome, or tap on the screen instead."]
  };
  const QUIET = 7000; // ms with nothing heard before it suggests something
  function asking(done) {
    const title = make("h3", { className: "ask-title", tabIndex: -1 });
    const said = make("p", { className: "note", role: "status" });
    const bar = make("i");
    const levelBar = make("div", { className: "ask-level", ariaHidden: "true" }, bar);
    const body = make("div", { className: "ask-body" });
    const node = make("section", { className: "ask", ariaLabel: "How will you play?", hidden: true }, title, said, levelBar, body);
    let step = ""; // "" when closed, then "how" or "check"
    let way = "";
    let first = true; // trading is waiting to start, rather than just being checked
    let turn = 0;
    let hush = null;
    let quiet = 0;
    const act = (name, press, className) => {
      const button = make("button", { type: "button", className }, name);
      button.addEventListener("click", press);
      return button;
    };
    function silence() {
      turn += 1;
      window.clearTimeout(quiet);
      hush?.();
      hush = null;
      bar.style.transform = "";
    }
    function show(next, heading, words, ...parts) {
      const moved = title.textContent !== heading;
      step = next;
      title.textContent = heading;
      said.textContent = words;
      said.hidden = !words;
      levelBar.hidden = !hush;
      body.replaceChildren(...parts);
      refresh();
      if (moved) title.focus({ preventScroll: true });
    }
    function how() {
      silence();
      const option = (name, words, picture_, press) => {
        const button = act("", press, "ask-way");
        button.append(picture(picture_, 26), make("span", { className: "row-name" }, make("b", {}, name), make("small", {}, words)));
        return button;
      };
      show("how", "How will you play?", "",
        ...Object.entries(WAYS).map(([id, { name, about: words, icon: drawn }]) => option(name, words, drawn, () => check(id))),
        option("Tap on the screen", "To try it without an instrument", "two", () => finish("tap")),
        act("Not now", close, "text-button"));
    }
    async function check(chosen) {
      silence();
      way = chosen;
      const mine = turn;
      const { ask, again } = WAYS[way];
      const others = () => [act(first ? "Skip the check" : "Close", () => (first ? finish("mic") : close()), "text-button"), ...(first ? [act("Back", how, "text-button")] : [])];
      if (state.isPlaying) stopMetronome();
      window.FormClickLastTurn.stop();
      show("check", "Choose Allow", "If your browser asks, let it use the microphone. The sound stays on your device.", ...others());
      let heard = false;
      try {
        const stop = await trading.tryMic(way, {
          onLevel: (value) => { if (mine === turn) bar.style.transform = `scaleX(${Math.min(1, Math.sqrt(value * 2)).toFixed(3)})`; },
          onHit: ({ midi }) => {
            if (mine !== turn || !hush) return;
            const what = way !== "drums" && midi !== undefined ? `That was ${noteName(midi)}. ` : "";
            if (heard) { said.textContent = `${what}Play more if you like.`; return; }
            heard = true;
            window.clearTimeout(quiet);
            show("check", "It hears you", `${what}Play more if you like.`, act(first ? "Turn Jam on" : "Done", () => finish("mic"), "secondary-button is-main"), ...(first ? [act("Back", how, "text-button")] : []));
          },
          onEnded: () => { if (mine === turn) failed(); }
        });
        if (mine !== turn) { stop(); return; }
        hush = stop;
        show("check", ask, "", ...others());
        quiet = window.setTimeout(() => { if (mine === turn && !heard) show("check", ask, `Nothing yet. ${again}`, ...others()); }, QUIET);
      } catch (error) {
        if (mine === turn) failed(error.name);
      }
    }
    function failed(name) {
      silence();
      const [heading, words] = DEAF[name] || ["The microphone didn't start", "Try again, or open the app in Safari or Chrome."];
      show("check", heading, words, act("Try again", () => check(way), "secondary-button is-main"),
        ...(first ? [act("Tap on the screen instead", () => finish("tap"), "text-button"), act("Back", how, "text-button")] : [act("Close", close, "text-button")]));
    }
    function finish(listen) {
      const starting = first;
      close();
      if (starting) done(); // trading is on by the time the choice is kept, so note recognition loads if it's needed
      if (listen === "mic" && trading.options.voice !== way) trading.set("voice", way);
      if (trading.options.listen !== listen || !trading.options.chosen) trading.set("listen", listen);
      refresh();
      toggle.focus({ preventScroll: true });
    }
    function close() {
      if (!step) return;
      silence();
      step = "";
      refresh();
    }
    document.addEventListener("visibilitychange", () => { if (document.hidden) close(); });
    paints.push(() => {
      // Playing opens the microphone for the music instead.
      if (step && state.isPlaying) { silence(); step = ""; }
      node.hidden = !step;
      sheetClose.hidden = Boolean(step); // its own buttons say what happens next
    });
    return { node, close, isOpen: () => Boolean(step), start: () => { first = true; how(); }, recheck: () => { first = false; check(trading.options.voice); } };
  }
  const ask = asking(() => turnOn());

  const troubleNotes = [];
  const troubleNote = () => { const node = make("p", { className: "trouble", role: "status", hidden: true }); troubleNotes.push(node); return node; };
  const slowNotes = [];
  function slowNote() {
    const change = make("button", { type: "button", className: "secondary-button" }, "Use the base engine");
    change.addEventListener("click", () => { trading.set("engine", "base"); refresh(); });
    const keep = make("button", { type: "button", className: "text-button" }, "Keep improved");
    keep.addEventListener("click", () => { trading.carryOn(); refresh(); });
    const node = make("div", { className: "slow-note", role: "status", hidden: true }, make("p", {}, "Improved note recognition is too much for this device right now."), make("div", {}, change, keep));
    slowNotes.push(node);
    return node;
  }
  const panelStatus = make("span", { className: "panel-status" });
  // A voice slides and has consonants. An instrument has a clear start to each note, and strings that ring on. They're listened to differently.
  const voice = make("div", { className: "stack voice-pick" }, make("h3", {}, "It's listening for"),
    segment("It's listening for", () => [["voice", "Voice"], ["instrument", "Instrument"], ["drums", "Drums"]], option("voice").get, option("voice").put));
  const improvedSaid = make("small");
  const improved = make("button", { type: "button", className: "improved-switch", role: "switch", ariaLabel: "Improved note recognition" },
    make("span", { className: "row-name" }, make("b", {}, "Improved note recognition"), improvedSaid), make("span", { className: "switch-track", ariaHidden: "true" }, make("i")));
  improved.addEventListener("click", () => { trading.set("engine", trading.options.engine === "base" ? "improved" : "base"); refresh(); });
  const kitName = make("b"), kitSaid = make("small");
  const kit = make("button", { type: "button", className: "kit-row", ariaHasPopup: "dialog" }, make("span", { className: "row-name" }, kitName, kitSaid), icon(CHEV));
  kit.addEventListener("click", () => myKit.open());
  myKit.listen(() => refresh());
  const checkMic = make("button", { type: "button", className: "text-button check-mic" }, "Check it hears you");
  checkMic.addEventListener("click", () => ask.recheck());
  const CHECKING = { loading: "Getting ready. The base engine is listening until then", ready: "Each note is checked just after you play it", slow: "This device can't keep up, so the base engine is listening", failed: "It couldn't load, so the base engine is listening. It tries again when you press play" };
  const hears = make("div", { className: "stack" }, make("div", { className: "with-meter" }, listenChip("Hears you by"), meter()), voice, improved, kit, checkMic, slowNote(), troubleNote());
  const want = chip("How they reply", () => REPLIES, option("want").get, option("want").put);
  const replies = make("div", { className: "stack" },
    chip("What they pick up on", () => [["idea", "One motif I played"], ["shape", "My overall shape"]], option("follow").get, option("follow").put), want);
  const playing = make("details", { className: "how" }, make("summary", {}, "How they play", icon(CHEV)), replies, fineTune());
  // Trading is switched on here, with everything else about it, so there is one place to look.
  const switchSaid = make("span");
  const toggle = make("button", { type: "button", className: "trade-switch", role: "switch", ariaLabel: "Jam" }, switchSaid, make("span", { className: "switch-track", ariaHidden: "true" }, make("i")));
  const about = make("p", { className: "trade-about" }, "Swap solos with the band, or plan a whole song: the head, comping, solos and trading.");
  const runPanel = window.FormClickRunPanel({ make, icon, CHEV, chip, paints, refresh: () => refresh() });
  const lengthPick = segment("Trade length", () => lengths(), length.get, length.put);
  const players = make("div", { className: "stack" }, make("h3", {}, "You trade with"),
      segment("Trade with", () => [["band", "Whole band"], ["single", "Take turns"], ["one", "One player"]], () => (["band", "single"].includes(partner.get()) ? partner.get() : "one"), (value) => { openRow = null; changing = null; partner.put(value === "one" ? "piano" : value); }),
      ...Object.keys(INSTRUMENT).map(playerRow));
  // In a run these matter less than the plan, so they fold away under it.
  const more = make("details", { className: "how run-more" }, make("summary", {}, "Players and listening", icon(CHEV)));
  const settings = make("div", { className: "trade-settings" },
    segment("What to play", () => [["trade", "Trade all through"], ["run", "Play a run"]], () => (trading.isRun() ? "run" : "trade"), (value) => {
      if ((value === "run") !== trading.isRun()) length.put(value === "run" ? "run" : lastLength());
    }, "run-or-trade"),
    runPanel.node, lengthPick, hears, players, playing, more);
  let folded = false;
  paints.push(() => {
    const run = trading.isRun();
    lengthPick.hidden = run;
    more.hidden = !run;
    if (run === folded) return;
    folded = run;
    if (run) more.append(hears, players, playing); else more.before(hears, players, playing);
    const [heading, who] = players.children;
    heading.textContent = run ? "Who's in the band" : "You trade with";
    who.hidden = run;
  });
  const panel = make("div", { className: "trade-panel" },
    make("div", { className: "panel-head" }, make("h2", {}, "Jam"), panelStatus, toggle), about, ask.node, settings);
  paints.push(() => {
    settings.hidden = !trading.on() || ask.isOpen();
    about.hidden = trading.on() || ask.isOpen();
    checkMic.hidden = trading.options.listen !== "mic";
    // Replies only mean something when someone is listening, and the whole band doesn't answer back.
    replies.hidden = trading.options.listen === "off";
    playing.hidden = partner.get() === "band"; // nobody solos, so there's no style to set
    voice.hidden = trading.options.listen !== "mic";
    improved.hidden = voice.hidden || trading.options.voice !== "instrument";
    kit.hidden = voice.hidden || trading.options.voice !== "drums";
    kitName.textContent = myKit.has() ? "My kit" : "Learn my kit";
    kitSaid.textContent = myKit.has() ? `${myKit.count()} drums and cymbals learned. Try it or change it` : "Play each drum twice, so the band knows which one you hit";
    improved.setAttribute("aria-checked", String(trading.options.engine !== "base"));
    improvedSaid.textContent = trading.options.engine === "base" ? "Off, so the base engine is listening. It hears fewer notes, but it's easier on your device" : CHECKING[trading.checking()] || "Gets ready when you press play";
    // Carrying on the shape of a turn decides the reply by itself.
    want.hidden = trading.options.follow === "shape";
    const now = status();
    panelStatus.textContent = now.kind === "off" || trading.isRun() ? "" : now.kind === "you" ? `Your turn, ${plural(now.left, "bar")} left` : now.soon || "";
  });

  const sheetBody = make("div", { className: "sheet-body" });
  const sheetClose = make("button", { type: "button", className: "secondary-button" }, "Done");
  const sheet = make("dialog", { className: "trade-sheet", ariaLabel: "Jam settings" }, sheetBody, sheetClose);
  sheetClose.addEventListener("click", () => sheet.close());
  sheet.addEventListener("click", (event) => { if (event.target === sheet) sheet.close(); });
  function openSheet() { sheetBody.append(panel); sheet.showModal(); refresh(); }

  // ---- The chart ----
  const turnChip = () => {
    const chipNode = make("strong", { className: "turn-chip" });
    const main = make("b"), sub = make("span");
    const node = make("div", { className: "turn-now" }, chipNode, make("div", { ariaLive: "off" }, main, sub));
    paints.push(() => {
      const now = status();
      node.dataset.kind = now.kind;
      node.dataset.tone = now.tone || ""; // only in a run, where it's large enough to read from the kit
      [[chipNode, now.chip], [main, now.main], [sub, now.sub]].forEach(([part, text]) => { if (part.textContent !== text) part.textContent = text; });
    });
    return node;
  };
  // The note it hears you on right now, and how loud you are.
  const heardName = make("b");
  const hearing = make("div", { className: "hearing", ariaHidden: "true" }, heardName, meter());
  // After you stop: what you played, what was heard, and a file of it.
  const lastTurn = window.FormClickLastTurn;
  function lastTurnCheck() {
    const title = make("h3");
    const said = make("p", { className: "note", role: "status", hidden: true });
    const tell = (text) => { said.textContent = text; said.hidden = !text; };
    const listenTo = (kind, name, play) => {
      const button = make("button", { type: "button", className: `play-${kind}` }, name);
      button.addEventListener("click", () => { tell(""); if (lastTurn.playing() === kind) lastTurn.stop(); else play(); });
      paints.push(() => { const on = lastTurn.playing() === kind; button.classList.toggle("on", on); button.textContent = on ? "Stop" : name; });
      return button;
    };
    const saveIt = make("button", { type: "button" }, "Save my recording");
    saveIt.addEventListener("click", () => { tell(""); lastTurn.save().catch(() => tell("It wasn't saved. Tap Save my recording to try again.")); });
    const node = make("section", { className: "last-turn", ariaLabel: "Check your last turn", hidden: true }, title,
      make("div", {}, listenTo("mine", "Play my recording", lastTurn.playMine), listenTo("heard", "Play what it heard", () => {
        if (!lastTurn.last().notes.length) { tell("It heard no notes in that turn."); return; }
        lastTurn.playHeard({ piano: state.pianoSamples?.firm, drums: state.drumSamples?.sticks });
      }), saveIt), said);
    paints.push(() => {
      const turn = lastTurn.last();
      node.hidden = !turn || state.isPlaying || Boolean(state.isEditing) || !trading.on();
      if (node.hidden) { tell(""); return; }
      const first = formBar(turn.start);
      title.textContent = `Check your last turn, bars ${first}–${first + turn.bars - 1}`;
    });
    return node;
  }
  const row = make("div", { className: "trade-row" }, turnChip(), hearing, slowNote(), troubleNote(), lastTurnCheck());
  const stage = document.querySelector(".form-stage");
  const wrap = make("div", { className: "stage-wrap" });
  const aside = make("aside", { className: "trade-aside", ariaLabel: "Jam settings" });
  stage.before(wrap);
  wrap.append(stage, aside);
  stage.prepend(row);
  stage.append(profile("under-chart"));

  function paintChart() {
    const bar = viewBar();
    const loop = getActiveLoopRange();
    const top = Math.floor(bar / loop.bars) * loop.bars;
    const live = here();
    state.barCells.forEach((cell) => {
      const index = Number(cell.dataset.barIndex) - loop.start;
      let pic = cell.querySelector(".trace");
      if (!pic) { pic = make("span", { className: "trace", ariaHidden: "true" }); cell.append(pic, make("span", { className: "who", ariaHidden: "true" })); }
      const who = cell.querySelector(".who");
      const abs = top + index;
      const turn = trading.on() && index >= 0 && index < loop.bars ? trading.turnAt(abs) : null;
      const entry = turn && trading.log().get(turn.start);
      trace(pic, entry && entry.who === turn.who ? entry : null, turn ? (abs - turn.start) * per() : 0, per(), live === null ? Infinity : (live - turn?.start) * per());
      const text = turn && (abs === turn.start || index === 0) ? (turn.who === "you" ? "You" : turn.who === "band" ? "Band" : turn.who === "head" && trading.playsDrums() ? "Time" : WHO[turn.who]) : "";
      if (who.textContent !== text) who.textContent = text;
      who.classList.toggle("mine", ["you", "mine"].includes(turn?.who));
    });
  }

  // ---- Pads, for tapping your turn ----
  const pads = make("div", { className: "pads", role: "group", ariaLabel: "Tap your turn" }, ...[["low", "Bass drum", "F"], ["mid", "Snare", "J"], ["high", "Cymbal", "K"]].map(([colour, name, letter]) => {
    const pad = make("button", { type: "button" }, name, make("kbd", {}, letter));
    pad.addEventListener("pointerdown", (event) => { event.preventDefault(); trading.tap(colour, event.timeStamp); });
    pad.addEventListener("click", (event) => { if (event.detail === 0) trading.tap(colour, event.timeStamp); });
    return pad;
  }));
  document.addEventListener("keydown", (event) => {
    const colour = { KeyF: "low", KeyJ: "mid", KeyK: "high" }[event.code];
    if (!colour || event.repeat || event.metaKey || event.ctrlKey || event.altKey || trading.options.listen !== "tap" || event.target.closest?.("input:not([type=range]), textarea")) return;
    event.preventDefault();
    trading.tap(colour, event.timeStamp);
  });

  // ---- The Trade button opens all of it, and stays lit while trading is on ----
  const LENGTH = "formclick-trade-length-v1";
  const MODE = "formclick-trade-mode-v1"; // "run", or trading all through
  const PANEL = "formclick-trade-panel-v1";
  const stored = (key) => { try { return localStorage.getItem(key); } catch { return null; } };
  const store = (key, value) => { try { localStorage.setItem(key, value); } catch { /* private window */ } };
  const button = document.querySelector("#trade-button");
  let beside = stored(PANEL); // whether the panel stands beside the chart, on screens with the room. Not chosen yet: while trading is on.
  const isBeside = () => (beside === null ? trading.on() : beside === "open");
  button.addEventListener("click", () => {
    if (narrow.matches) { openSheet(); return; }
    ask.close();
    beside = isBeside() ? "closed" : "open";
    store(PANEL, beside);
    refresh();
  });
  // The chart has the screen to itself while it's being edited.
  els.editToggle.addEventListener("click", () => queueMicrotask(() => { button.disabled = Boolean(state.isEditing); }));
  toggle.addEventListener("click", () => {
    if (trading.on()) { ask.close(); length.put("normal"); refresh(); }
    else if (ask.isOpen()) ask.close();
    else if (!trading.options.chosen && !document.body.classList.contains("tour-on")) ask.start();
    else turnOn();
  });
  function lastLength() {
    const saved = stored(LENGTH);
    return lengths().some(([value]) => value === saved) ? saved : "trade4";
  }
  function turnOn() {
    const touring = document.body.classList.contains("tour-on");
    const saved = stored(LENGTH);
    const last = lengths().some(([value]) => value === saved) ? saved : null; // "Sections" isn't offered on every song
    if (!touring && stored(MODE) === "run") { length.put("run"); refresh(); return; }
    length.put((!touring && last) || "trade4");
    // The first time, everyone takes turns. The tour sets its own.
    if (!touring && !last) partner.put("single");
    refresh();
  }
  // From the Rhythm trainer's report. Someone who hasn't traded before is asked how they'll play first.
  window.FormClickTradeFours = () => {
    if (trading.options.chosen) { turnOn(); length.put("trade4"); refresh(); return; }
    if (narrow.matches) openSheet(); else { beside = "open"; store(PANEL, beside); }
    ask.start();
  };
  paints.push(() => {
    const on = trading.on();
    toggle.setAttribute("aria-checked", String(on));
    switchSaid.textContent = on ? "On" : "Off";
    button.classList.toggle("is-trading", on);
    button.setAttribute("aria-label", on ? trading.isRun() ? "Jam, playing a run" : "Jam, on" : "Jam");
    button.setAttribute("aria-expanded", String(narrow.matches ? sheet.open : isBeside()));
    aside.hidden = !isBeside();
    document.body.classList.toggle("trade-off", !on);
    if (on && !document.body.classList.contains("tour-on")) { store(MODE, trading.isRun() ? "run" : "trade"); if (!trading.isRun()) store(LENGTH, els.practiceMode.value); }
  });

  aside.append(panel);
  document.body.append(sheet, pads);
  sheet.addEventListener("close", () => { ask.close(); aside.append(panel); refresh(); });
  narrow.addEventListener("change", () => { if (!narrow.matches && sheet.open) sheet.close(); refresh(); });

  function refresh() {
    if (!state.initialized) return;
    paints.forEach((paint) => paint());
    slowNotes.forEach((node) => { node.hidden = !trading.struggling(); });
    const said = trading.trouble();
    troubleNotes.forEach((node) => { node.hidden = !said; node.textContent = said; });
    document.body.classList.toggle("can-tap", trading.on() && trading.options.listen === "tap");
    pads.classList.toggle("is-yours", ["you", "mine"].includes(status().turn?.who));
    document.body.classList.toggle("is-hearing", trading.options.listen === "mic");
    paintChart();
  }
  let last = 0;
  const frame = (time) => {
    requestAnimationFrame(frame);
    if (!state.initialized || !state.isPlaying || time - last < 33) return;
    last = time;
    paintChart();
    const level = trading.level();
    const note = trading.hearing();
    const name = note?.midi !== undefined ? noteName(note.midi) : trading.drumNow();
    if (heardName.textContent !== name) heardName.textContent = name;
    meters.forEach((node) => [...node.children].forEach((bar, index) => bar.classList.toggle("on", level * 8 > index)));
  };
  requestAnimationFrame(frame);
  let queued = false;
  const soon = () => { if (queued) return; queued = true; queueMicrotask(() => { queued = false; refresh(); }); };
  lastTurn.listen(soon);
  trading.listen((what) => { if (what !== "hit") soon(); });
  const after = (name, then) => { const base = window[name]; window[name] = function (...args) { const result = base.apply(this, args); then(); return result; }; };
  after("renderPosition", soon);
  after("renderActiveSummaries", soon);
  after("renderFormGrid", soon);
  const applySong = window.applySongPreset;
  window.applySongPreset = function (...args) { trading.clear(); return applySong.apply(this, args); };
  [els.practiceMode, els.tradeWith, els.sectionLoop].forEach((control) => control.addEventListener("change", soon));
  // After the app has set the mix for the new choice.
  [els.practiceMode, els.tradeWith].forEach((control) => control.addEventListener("change", () => queueMicrotask(restoreBand)));

  if (state.initialized) refresh();
  else window.addEventListener("formclick-songs", soon);
})();
