// Jam, which is playing with the band to a plan: its button and switch, the panel, and what was played drawn on the chart. trading.js decides the turns.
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
  const formBar = (bar) => getPositionFromBeat(bar * per()).barIndex + 1;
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
    if (!trading.isRun()) return { kind: "off", chip: "", main: "", sub: "" };
    return runPanel.status(here());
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
  const SOURCES = [["mic", "Microphone"], ["tap", "Tapping"], ["drummer", "Demo: drummer"], ["melody", "Demo: melody"], ["off", "Nothing"]];
  const REPLIES = [["auto", "Surprise me"], ["copy", "Copying me"], ["answer", "Responding"], ["contrast", "Contrasting"]];
  const option = (name) => ({ get: () => trading.options[name], put: (value) => trading.set(name, value) });
  const listenChip = (name) => chip(name, () => SOURCES, option("listen").get, option("listen").put, "They listen to");
  const meters = [];
  function meter() {
    const node = make("span", { className: "meter", ariaHidden: "true" }, ...Array.from({ length: 8 }, () => make("i")));
    meters.push(node);
    return node;
  }
  // One row for each player. Change opens the four of them in the panel, and tapping a name shows how that one plays.
  let openRow = null;
  let changing = null;
  function choosePlayer(instrument, value) {
    const others = trading.options.dropped.filter((each) => each !== instrument);
    changing = null;
    openRow = instrument;
    if (value === "out") { openRow = null; trading.set("dropped", [...others, instrument]); }
    else {
      trading.set("styles", { ...trading.options.styles, [instrument]: value });
      trading.set("dropped", others);
    }
    refresh();
  }
  function playerRow(instrument) {
    const mine = window.FormClickSoloing.styles.filter((style) => style.instrument === instrument);
    const node = make("div", { className: "player-row" });
    const keep = {};
    let shown = "";
    paints.push(() => {
      const dropped = trading.options.dropped.includes(instrument);
      const muted = !trading.isOn(instrument);
      const from = Math.floor(viewBar());
      const turn = trading.on() ? trading.turnsBetween(from, from + trading.roundBars()).find(({ who }) => who === instrument) : null;
      const chosen = trading.options.styles[instrument] || "mix";
      const style = chosen !== "mix" ? chosen : turn && trading.castOf(turn)?.style;
      const open = !dropped && !muted && openRow === instrument;
      // You're the drummer, so a drummer who isn't playing is one line, not a player.
      const away = instrument === "drums" && dropped && changing !== "drums";
      const key = JSON.stringify([dropped, muted, style, chosen, open, changing === instrument, away, trading.playsDrums()]);
      if (key === shown) return;
      shown = key;
      node.classList.toggle("open", open);
      node.classList.toggle("away", away);
      if (away) {
        const add = make("button", { type: "button", className: "change" }, "Add a drummer");
        add.addEventListener("click", () => choosePlayer("drums", chosen));
        node.replaceChildren(make("div", { className: "row-top" }, picture("drums", 22), make("span", { className: "row-name" }, make("small", {}, trading.playsDrums() ? "You are on drums" : "No drummer")), add));
        return;
      }
      let [title, sub] = style ? [shortName(trading.playerName(style)), style_(trading.playerName(style))] : [INSTRUMENT[instrument], "Auto"];
      if (dropped) [title, sub] = [INSTRUMENT[instrument], "sitting out"];
      else if (muted) [title, sub] = [INSTRUMENT[instrument], "muted in the mixer"];
      const face = make("button", { type: "button", className: "row-name", ariaExpanded: String(open), disabled: dropped || muted }, make("b", {}, title), make("small", {}, sub));
      face.addEventListener("click", () => {
        openRow = open ? null : instrument;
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
        if (!dropped && playing.length > 1) choices.push(["out", "Sit out", "no turns"]);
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
  // Checking the microphone listens for one hit or note, and says if it hears them.
  const WAYS = {
    drums: { ask: "Hit something now", again: "Hit a drum or cymbal a little harder, or move closer." },
    instrument: { ask: "Play a note now", again: "Play one clear note, or move closer." },
    voice: { ask: "Sing a note now", again: "Hold one note, a little louder or closer." }
  };
  const DEAF = {
    MicrophoneDenied: ["The microphone is blocked", "Allow it for this site in your browser settings, then try again."],
    MicrophoneNotFound: ["No microphone was found", "Plug one in, then try again."],
    MicrophoneBusy: ["Something else is using it", "Close the other app that's using the microphone, then try again."],
    MicrophoneUnsupported: ["This browser can't listen here", "Open the app in Safari or Chrome, or tap on the screen instead."]
  };
  const QUIET = 7000; // ms with nothing heard before it suggests something
  function checking() {
    const title = make("h3", { className: "ask-title", tabIndex: -1 });
    const said = make("p", { className: "note", role: "status" });
    const bar = make("i");
    const levelBar = make("div", { className: "ask-level", ariaHidden: "true" }, bar);
    const body = make("div", { className: "ask-body" });
    const node = make("section", { className: "ask", ariaLabel: "Check it hears you", hidden: true }, title, said, levelBar, body);
    let open = false;
    let turn = 0;
    let hush = null;
    let quiet = 0;
    const act = (name, press, className) => {
      const button = make("button", { type: "button", className }, name);
      button.addEventListener("click", press);
      return button;
    };
    const leave = () => { close(); checkMic.focus({ preventScroll: true }); };
    function silence() {
      turn += 1;
      window.clearTimeout(quiet);
      hush?.();
      hush = null;
      bar.style.transform = "";
    }
    function show(heading, words, ...parts) {
      const moved = title.textContent !== heading || !open;
      open = true;
      title.textContent = heading;
      said.textContent = words;
      said.hidden = !words;
      levelBar.hidden = !hush;
      body.replaceChildren(...parts);
      refresh();
      if (moved) title.focus({ preventScroll: true });
    }
    async function start() {
      silence();
      const mine = turn;
      const way = trading.options.voice;
      const { ask, again } = WAYS[way];
      const stop_ = () => act("Close", leave, "text-button");
      if (state.isPlaying) stopMetronome();
      window.FormClickLastTurn.stop();
      show("Choose Allow", "If your browser asks, let it use the microphone. The sound stays on your device.", stop_());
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
            show("It hears you", `${what}Play more if you like.`, act("Done", leave, "secondary-button is-main"));
          },
          onEnded: () => { if (mine === turn) failed(); }
        });
        if (mine !== turn) { stop(); return; }
        hush = stop;
        show(ask, "", stop_());
        quiet = window.setTimeout(() => { if (mine === turn && !heard) show(ask, `Nothing yet. ${again}`, stop_()); }, QUIET);
      } catch (error) {
        if (mine === turn) failed(error.name);
      }
    }
    function failed(name) {
      silence();
      const [heading, words] = DEAF[name] || ["The microphone didn't start", "Try again, or open the app in Safari or Chrome."];
      show(heading, words, act("Try again", start, "secondary-button is-main"), act("Close", leave, "text-button"));
    }
    function close() {
      if (!open) return;
      silence();
      open = false;
      refresh();
    }
    document.addEventListener("visibilitychange", () => { if (document.hidden) close(); });
    paints.push(() => {
      // Playing opens the microphone for the music instead, and a check nobody can see shouldn't listen.
      if (open && (state.isPlaying || !trading.on() || shelf !== "listen")) { silence(); open = false; }
      node.hidden = !open;
    });
    return { node, close, isOpen: () => open, start };
  }
  // The panel's sections. One is open at a time, and a closed one says what it's set to.
  let shelf = "plan";
  function section(id, name, summary, ...body) {
    const said = make("span", { className: "shelf-said" });
    const top = make("button", { type: "button", className: "shelf-top" }, make("b", {}, name), said, icon(CHEV));
    const inside = make("div", { className: "shelf-body" }, ...body);
    const node = make("section", { className: "shelf", data: { shelf: id } }, top, inside);
    top.addEventListener("click", () => { shelf = shelf === id ? "" : id; refresh(); });
    paints.push(() => {
      const open = shelf === id;
      top.setAttribute("aria-expanded", String(open));
      inside.hidden = !open;
      said.textContent = open ? "" : summary();
    });
    return node;
  }
  const ask = checking();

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
  // A voice slides and has consonants. An instrument has a clear start to each note, and strings that ring on. They're listened to differently.
  const voice = make("div", { className: "stack voice-pick" }, make("h3", {}, "Listening for"),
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
  checkMic.addEventListener("click", () => ask.start());
  const CHECKING = { loading: "Getting ready. The base engine is listening until then", ready: "Each note is checked just after you play it", slow: "This device can't keep up, so the base engine is listening", failed: "It couldn't load, so the base engine is listening. It tries again when you press play" };
  const hears = make("div", { className: "stack" }, make("div", { className: "with-meter" }, listenChip("Hears you by"), meter()), voice, improved, kit, checkMic, slowNote(), troubleNote());
  const want = chip("Reply by", () => REPLIES, option("want").get, option("want").put, "How they reply");
  const replies = make("div", { className: "stack" },
    chip("Pick up on", () => [["idea", "One motif I played"], ["shape", "My overall shape"]], option("follow").get, option("follow").put, "What they pick up on"), want);
  const tuning = make("details", { className: "how" }, make("summary", {}, "Fine tune", icon(CHEV)), fineTune());
  // The same switch is in the panel and above the chart, so Jam can be left from either.
  function jamSwitch() {
    const said = make("span");
    const node = make("button", { type: "button", className: "trade-switch", role: "switch", ariaLabel: "Jam" }, said, make("span", { className: "switch-track", ariaHidden: "true" }, make("i")));
    node.addEventListener("click", () => { if (trading.on()) turnOff(); else turnOn(); });
    paints.push(() => { node.setAttribute("aria-checked", String(trading.on())); said.textContent = trading.on() ? "On" : "Off"; });
    return node;
  }
  const runPanel = window.FormClickRunPanel({ make, icon, CHEV, paints, why, refresh: () => refresh() });
  const about = make("p", { className: "trade-about" }, "Turn it on to play with the band: trade solos, comp behind them, take your own, or plan a whole song.");
  const heardBy = () => (trading.options.listen === "mic" ? `Microphone, ${trading.options.voice}` : SOURCES.find(([id]) => id === trading.options.listen)?.[1] || "");
  const inBand = () => {
    const names = ["piano", "sax", "bass", "drums"].filter((each) => trading.isOn(each) && !trading.options.dropped.includes(each)).map((each) => {
      const chosen = trading.options.styles[each];
      return chosen && chosen !== "mix" ? shortName(trading.playerName(chosen)) : INSTRUMENT[each];
    });
    return names.join(", ") || "Nobody";
  };
  const settings = make("div", { className: "trade-settings" },
    section("listen", "Listening", heardBy, ask.node, hears),
    section("plan", "Plan", () => runPanel.summary(), runPanel.node),
    section("band", "Band", inBand, make("div", { className: "stack" }, ...Object.keys(INSTRUMENT).map(playerRow)), replies, tuning));
  const panel = make("div", { className: "trade-panel" },
    make("div", { className: "panel-head" }, make("h2", {}, "Jam"), jamSwitch()), about, settings);
  paints.push(() => {
    settings.hidden = !trading.on();
    about.hidden = trading.on();
    hears.hidden = ask.isOpen();
    checkMic.hidden = trading.options.listen !== "mic";
    // Replies only mean something when someone is listening.
    replies.hidden = trading.options.listen === "off";
    voice.hidden = trading.options.listen !== "mic";
    improved.hidden = voice.hidden || trading.options.voice !== "instrument";
    kit.hidden = voice.hidden || trading.options.voice !== "drums";
    kitName.textContent = myKit.has() ? "My kit" : "Learn my kit";
    kitSaid.textContent = myKit.has() ? `${myKit.count()} drums and cymbals learned. Try it or change it` : "Play each drum twice, so the band knows which one you hit";
    improved.setAttribute("aria-checked", String(trading.options.engine !== "base"));
    improvedSaid.textContent = trading.options.engine === "base" ? "Off, so the base engine is listening. It hears fewer notes, but it's easier on your device" : CHECKING[trading.checking()] || "Gets ready when you press play";
    // Carrying on the shape of a turn decides the reply by itself.
    want.hidden = trading.options.follow === "shape";
  });

  const sheetBody = make("div", { className: "sheet-body" });
  // Closing it leaves Jam on, so Play is beside Close, and the switch is at the top.
  const sheetClose = make("button", { type: "button", className: "secondary-button" }, "Close");
  const sheetPlay = make("button", { type: "button", className: "secondary-button is-main" }, "Play");
  const sheet = make("dialog", { className: "trade-sheet", ariaLabel: "Jam settings" }, sheetBody, make("div", { className: "sheet-buttons" }, sheetClose, sheetPlay));
  sheetClose.addEventListener("click", () => sheet.close());
  sheetPlay.addEventListener("click", () => { sheet.close(); els.startStop.click(); });
  paints.push(() => { sheetPlay.hidden = !trading.on() || state.isPlaying; });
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
  const jamHere = make("div", { className: "jam-here" }, make("span", { ariaHidden: "true" }, "Jam"), jamSwitch());
  const row = make("div", { className: "trade-row" }, turnChip(), hearing, jamHere, slowNote(), troubleNote(), lastTurnCheck());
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
  const LENGTH = "formclick-trade-length-v1"; // from when trading was apart from runs
  const MODE = "formclick-trade-mode-v1";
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
  window.addEventListener("formclick-editing", () => { button.disabled = Boolean(state.isEditing); });
  const touring = () => document.body.classList.contains("tour-on");
  function turnOff() { ask.close(); pick(els.practiceMode, "normal"); refresh(); }
  // The first time, it opens on Listening, so they can say what they play.
  function turnOn() {
    const first = !trading.options.chosen && !touring();
    if (!touring()) bringOver();
    shelf = first || touring() ? "listen" : "plan";
    pick(els.practiceMode, "run");
    if (first) trading.set("listen", "mic");
    refresh();
  }
  // Trading used to be set apart from runs. However it was left becomes the plan, once.
  const asPlan = (mode) => [{ kind: "trade", bars: { trade2: 2, trade8: 8, tradeChoruses: "chorus", tradeSections: "sections" }[mode] || 4, who: els.tradeWith.value, times: 1 }];
  function bringOver() {
    const length = stored(LENGTH);
    if (length && stored(MODE) !== "run") runPanel.adopt(asPlan(length));
    [LENGTH, MODE].forEach((key) => { try { localStorage.removeItem(key); } catch { /* private window */ } });
  }
  // From the Rhythm trainer's report.
  window.FormClickTradeFours = () => {
    bringOver();
    runPanel.adopt([{ kind: "trade", bars: 4, who: "single", times: 1 }]);
    turnOn();
    if (shelf === "plan") return;
    if (narrow.matches) openSheet(); else { beside = "open"; store(PANEL, beside); refresh(); }
  };
  // Only one of the Jam panel, Tempo and Mixer is open at a time. Closing the panel leaves Jam on.
  let wasOpen = false;
  const sayOpening = (isOpen) => {
    if (isOpen && !wasOpen) window.dispatchEvent(new CustomEvent("formclick-opening", { detail: "jam" }));
    wasOpen = isOpen;
  };
  window.addEventListener("formclick-opening", ({ detail }) => {
    if (detail !== "shelf" || narrow.matches || !isBeside()) return;
    ask.close();
    beside = "closed";
    store(PANEL, beside);
    refresh();
  });
  paints.push(() => {
    const on = trading.on();
    sayOpening(narrow.matches ? sheet.open : isBeside());
    button.textContent = on ? "Jam on" : "Jam";
    button.classList.toggle("is-trading", on);
    button.setAttribute("aria-label", on ? "Jam, on" : "Jam");
    button.setAttribute("aria-expanded", String(narrow.matches ? sheet.open : isBeside()));
    aside.hidden = !isBeside();
    jamHere.hidden = state.isPlaying || (!narrow.matches && isBeside()); // the panel has its own
    document.body.classList.toggle("trade-off", !on);
  });

  aside.append(panel);
  document.body.append(sheet, pads);
  sheet.addEventListener("close", () => { ask.close(); aside.append(panel); refresh(); });
  narrow.addEventListener("change", () => { if (!narrow.matches && sheet.open) sheet.close(); refresh(); });

  function refresh() {
    if (!state.initialized) return;
    // A song or settings saved while trading bring the old setting back.
    if (trading.on() && !trading.isRun()) { runPanel.adopt(asPlan(els.practiceMode.value)); pick(els.practiceMode, "run"); }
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

  if (state.initialized) refresh();
  else window.addEventListener("formclick-songs", soon);
})();
