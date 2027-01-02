// The onboarding tour. It sits on top of app.js and player.js: it points at the real controls and
// waits for the player to change them. It never makes the change a step asks for.
{
  const $ = (id) => document.getElementById(id);
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const seenKey = "formclick-tour-seen-v1";
  const make = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const button = (text, action, className = "") => {
    const node = make("button", `tour-button ${className}`, text);
    node.type = "button";
    node.addEventListener("click", action);
    return node;
  };
  const choose = (select, value) => {
    if (select.value === value || ![...select.options].some((option) => option.value === value)) return;
    select.value = value;
    select.dispatchEvent(new Event("change", { bubbles: true }));
  };
  const level = (name) => document.querySelector(`[data-sound="${name}"]`);
  const isOn = (name) => level(name).querySelector("input").value !== "0";
  const setSound = (name, on) => { if (isOn(name) !== on) level(name).querySelector(".mute").click(); };
  const fold = (name) => document.querySelector(`[data-fold="${name}"]`);
  const isOpen = (name) => fold(name).getAttribute("aria-expanded") === "true";
  const closeShelves = () => document.querySelectorAll('[data-fold][aria-expanded="true"]').forEach((node) => node.click());
  const songTitle = () => songPresets[state.songPresetKey]?.title || "";
  const isPlaying = () => document.body.classList.contains("is-playing");

  // Each step says where to point right now, given what is open, and when it is finished.
  function findRow(title) {
    const rows = () => [...document.querySelectorAll("#library-list .library-row")].filter((row) => row.querySelector("strong").textContent === title);
    let found = rows();
    if (!found.length && title !== "Custom") {
      $("library-search").value = title;
      $("library-search").dispatchEvent(new Event("input"));
      found = rows();
    }
    return found.find((row) => !row.querySelector(".library-tag")) || found[0];
  }
  const song = (title, why) => ({
    song: true,
    why,
    at: () => ($("library").open ? [findRow(title), `Choose ${title}`] : [$("song-button"), "Tap the song name"]),
    done: () => (title === "Custom" ? !state.songPresetKey && !$("library").open : songTitle() === title)
  });
  const menu = (id, name, choice, good, why, wrong) => ({
    select: id,
    why,
    wrong: wrong || `choose ${choice}`,
    at: () => (id === "section-loop" ? [$(id).closest(".chip"), `Tap the loop arrows and choose ${choice}`]
      : isOpen("tempo") ? [$(id).closest(".chip"), `Tap ${name} and choose ${choice}`] : [fold("tempo"), `Tap the tempo to find ${name}`]),
    done: () => good.includes($(id).value)
  });
  const start = (why) => ({ start: true, why, at: () => [$("start-stop"), "Press play"], done: () => false });
  const mixer = (name, on, title, why) => ({
    why,
    at: () => (isOpen("mixer") ? [level(name).querySelector(".mute"), title] : [fold("mixer"), "Open the Mixer"]),
    done: () => isOn(name) === on
  });
  // A step taken while the music keeps going.
  const live = (step) => Object.assign(step, { live: true });

  const usesMic = () => trading.options.listen === "mic";
  // Something in the trade panel, which opens over the chart on narrower screens.
  const inPanel = (selector, title) => {
    const node = document.querySelector(selector);
    if (node.offsetParent) return [node, title];
    const shelf = node.closest(".shelf")?.querySelector(".shelf-top"); // its section can be closed
    return shelf?.offsetParent ? [shelf, `Open ${shelf.querySelector("b").textContent}`] : [$("trade-button"), "Tap Jam"];
  };

  // The tempo has to rest on the number, so a slider dragged past it doesn't count.
  const tempo = (bpm, why) => ({
    why,
    enter() { this.since = 0; },
    at: () => (isOpen("tempo") ? [document.querySelector(".tempo-main"), `Set the tempo to ${bpm}`] : [fold("tempo"), `Tap the tempo to set it to ${bpm}`]),
    done() {
      if (state.bpm !== bpm) {
        this.since = 0;
        return false;
      }
      this.since ||= performance.now();
      return performance.now() - this.since > 700;
    }
  });

  // Finds out if the browser lets the app use the microphone, before the music starts. It only moves on by itself once it does.
  const allowMic = {
    read: true,
    allowed: false,
    asking: false,
    problem: "",
    only: () => usesMic(),
    enter() {
      this.allowed = false;
      this.asking = false;
      this.problem = "";
      // Some browsers can say it's already allowed.
      navigator.permissions?.query({ name: "microphone" }).then(({ state: answer }) => { if (answer === "granted") this.allowed = true; }, () => {});
    },
    async ask() {
      if (this.asking) return;
      this.asking = true;
      this.problem = "";
      try {
        await window.FormClickListening.askPermission();
        this.allowed = true;
      } catch (error) {
        this.problem = { MicrophoneDenied: "denied", MicrophoneNotFound: "missing", MicrophoneBusy: "busy" }[error.name] || "other";
      }
      this.asking = false;
    },
    action() { return this.asking ? null : [this.problem ? "Try again" : "Turn it on", () => this.ask()]; },
    at() {
      const [chip, open] = inPanel(".trade-panel .with-meter .chip", "");
      if (open) return [chip, open];
      if (this.asking) return [chip, "Choose Allow", "Your browser is asking to use the microphone. Without it the piano can't hear you."];
      const [title, why] = {
        denied: ["The microphone is blocked", "Open this site's settings from the address bar and set Microphone to Allow, then tap Try again. If it's still blocked, reload the page and start the tour again."],
        missing: ["No microphone was found", "Plug one in, then tap Try again."],
        busy: ["Something else is using it", "Close the other app that's using the microphone, then tap Try again."],
        other: ["The microphone didn't start", "Try again, or open the app in Safari or Chrome."]
      }[this.problem] || ["Allow the microphone", "Tap the button, then choose Allow when your browser asks. The sound stays on your device."];
      return [chip, title, why];
    },
    done() { return this.allowed; }
  };

  // Five practice problems. "band" says whether the bass and piano play. Drums join them if they were on.
  const paths = [
    {
      title: "Learn a song",
      sub: "Loop the hard part, then play the whole tune.",
      mini: ["faint", "faint", "faint", "faint", "", "", "", ""],
      loop: true,
      band: true,
      steps: [
        song("Autumn Leaves", "Pick a tune you know by ear. There are 50 here. Choose file, below the list, imports your own."),
        {
          why: "See a chord that differs from your version? Change it here. Save song keeps your copy.",
          edits: true,
          whole: true,
          enter() { this.looked = false; },
          at() {
            if (state.isEditing && state.editTab !== "chords") return [els.editDone, "Tap Done"];
            if (!state.isEditing && !$("key-menu").hidden) return [document.querySelector(".key-edit"), "Tap Edit chords"];
            if (!state.isEditing) return [$("key-button"), "Tap the key, beside the song name"];
            if (state.selectedBarIndex === null) return [state.barCells[0], "Tap bar 1 to see its chord"];
            this.looked = true;
            return [$("bar-editor"), "Change it if you like, then tap OK"];
          },
          done() { return Boolean(this.looked && state.selectedBarIndex === null); }
        },
        menu("section-loop", "Loop", "B", ["2"], "Loop repeats one section, so you practise the hard part more often. B is bars 17 to 24."),
        start("Read the chart the first few times. Then look away and listen for where B starts again."),
        live(menu("section-loop", "Loop", "Off", ["off"], "When B feels easy, play the whole tune. Once through is called a chorus. Listen for B coming."))
      ],
      end: ["That's a song learned in pieces", "When each section feels easy, play the whole chorus without looking."]
    },
    {
      title: "Practise rudiments in time",
      sub: "Stop speeding up or slowing down without the click.",
      mini: ["", "", "out", "out", "", "", "out", "out"],
      band: false,
      quiet: true, // no bell and no song to choose, just the click in 4/4
      steps: [
        tempo(80, "Start slow enough to play evenly. Speed comes later."),
        menu("click-mode", "Click", "Quarters", ["quarter"], "You'll hear every beat, so you know exactly where the click comes back."),
        menu("click-gaps", "Click gaps", "2 on, 2 off", ["2"], "The click plays two bars, then goes silent for two."),
        start("Play a paradiddle: right left right right, left right left left. Play two even notes per click, and keep going when it goes silent.")
      ],
      end: ["Did you land with the click?", "If it came back before you, you slowed down. After you, you rushed. When you land together, try 4 on, 4 off. To see how close each hit was, test it in Drills."],
      after: ["Test it in Drills", () => { rhythmTrainer.open({ mode: "rudiments", rudiments: "para", bpm: Math.max(40, Math.min(140, Math.round(state.bpm / 2))) }); }] // four notes to a beat there, two here
    },
    {
      title: "Improve your phrasing",
      sub: "Start with one bar and build up to a whole chorus.",
      mini: ["dot", "dot", "dot", "dot", "dot", "", "dot", ""],
      band: false,
      steps: [
        song("The Days of Wine and Roses", "One chorus, once through the whole tune, is 32 bars. You'll build up to playing all of it."),
        menu("cue-interval", "Bell", "Every bar", ["1"], "You'll hear a bell at the start of every bar. One bar is your first phrase length."),
        start("Solo one bar at a time. Start a new idea on each bell."),
        live(menu("cue-interval", "Bell", "Every 2 bars", ["2"], "When one bar feels natural, try two. Start on one bell and finish as the next arrives."))
      ],
      end: ["Keep making it longer", "Next try 4 bars, then 8, then Top of chorus, which rings only at the start of all 32. Move up when you stop counting."]
    },
    {
      title: "Map the melody",
      sub: "Mark each phrase, then play with the melody so the band can follow.",
      mini: ["blue", "blue", "blue", "blue", "violet", "violet", "violet", "violet"],
      map: true,
      band: true,
      steps: [
        song("Autumn Leaves", "Pick a tune you can sing. The app plays the chords but not the melody, so you sing it."),
        {
          why: "A phrase is one sentence of the melody. Each gets a colour, and a sound at its start and end.",
          edits: true,
          at: () => {
            if (!state.isEditing && !isOpen("tempo")) return [fold("tempo"), "Tap the tempo to find Bell"];
            if (!state.isEditing && !els.editPhrases.hidden) return [els.editPhrases, "Tap Edit phrases"];
            if (!state.isEditing) return [els.cueInterval.closest(".chip"), "Tap Bell and choose Phrase start & end"];
            if (state.editTab !== "cues") return [els.editDone, "Tap Done"];
            const phrases = getCuePhrases();
            // The first phrase is four whole bars. The second is taken to its third bar, then cut to one beat there.
            if (state.cueFrom !== null) {
              const from = Math.floor(state.cueFrom / state.beatsPerBar);
              const last = from + (phrases.length ? 2 : 3);
              return [state.barCells[last], `Tap bar ${last + 1}, where it ends`];
            }
            if (phrases.length > 1) {
              const [, second] = phrases;
              const last = Math.floor(second.start / state.beatsPerBar) + 2;
              const beatOne = state.cueStart === second.start && !els.cueEditor.hidden && document.querySelector("#pick-cue-end button");
              const why = "A phrase can end on any beat. This one is 2 bars and 1 beat long.";
              return beatOne
                ? [beatOne, `Tap 1, to end on beat 1 of bar ${last + 1}`, why]
                : [state.barCells[last], `Tap bar ${last + 1} to change where it ends`, why];
            }
            // The next four bars without a colour
            const free = [0, 4, 8, 12, 16, 20, 24, 28].find((bar) => [0, 1, 2, 3].every((step) => !getPhrasesInBar(bar + step).length)) ?? 0;
            return [state.barCells[free], `Tap bar ${free + 1}, where the ${phrases.length ? "second" : "first"} phrase starts${phrases.length ? " on beat 1" : ""}`];
          },
          // Ending somewhere else altogether is the player's own choice, so that counts too.
          done: () => {
            const [, second] = getCuePhrases();
            if (state.cueFrom !== null || !second) return false;
            const last = Math.floor(second.start / state.beatsPerBar) + 2;
            return second.end === last * state.beatsPerBar + 1 || Math.floor((second.end - 1) / state.beatsPerBar) !== last;
          }
        },
        {
          why: "Your version goes in My songs with the phrases marked, so you can come back to it.",
          edits: true,
          at: () => {
            if ($("save-dialog").open) return [$("save-dialog"), "Tap Save song"];
            if ($("library").open) return [$("library-now"), "Tap Save song"];
            if (!state.isEditing) return [$("song-button"), "Tap the song name"];
            return [$("open-save"), "Tap Save song"];
          },
          done: () => isLocalSongKey(state.songPresetKey) && !hasUnsavedChanges() && !$("save-dialog").open
        },
        start("Sing along. Play the melody's rhythm on your snare, and stop when each phrase stops."),
        live(mixer("Bell", false, "Mute the Bell", "When you start and stop with the colours, mute the sounds. Keep singing, so the melody leads you."))
      ],
      end: ["Can the band follow you?", "Yes, if someone could name the tune from your drumming alone. Hold a bar to mark the rest of it."]
    },
    {
      title: "Trade with a band",
      sub: "Play or sing into the microphone, and the piano answers you.",
      mini: ["", "", "", "", "you", "you", "you", "you"],
      band: true,
      partner: ["piano", "kelly"], // Piano 1, so there's always the same somebody to answer
      steps: [
        song("Blue Monk", "This is a blues. It's only 12 bars long, so it's a good first tune for trading solos."),
        {
          why: "Piano 1 solos for four bars, then the band stops for your four, even the click.",
          at: () => inPanel(".trade-panel .trade-switch", "Turn Jam on"),
          done: () => trading.on()
        },
        {
          why: "This is how the piano hears you. The demos in this list are only for trying it without an instrument.",
          at: () => inPanel(".trade-panel .with-meter .chip", "Set Hears you by to Microphone"),
          done: () => usesMic()
        },
        allowMic,
        {
          read: true,
          only: () => usesMic(),
          why: "Voice: sing one note at a time. It follows your tune and ignores breaths.\nInstrument: guitar, sax or anything else playing single notes. Chords only count for their rhythm.\nDrums: it hears your rhythm and how loud you play, not notes.",
          at: () => inPanel(".trade-panel .voice-pick", "Choose what you'll play")
        },
        {
          start: true,
          get why() {
            return usesMic()
              ? "Piano 1 starts. Your turn is the blue bars. Stay close to the microphone and keep phrases short and clear. It catches most of what you play, not every note."
              : "Piano 1 starts. Your turn is the blue bars. This is only a demo, so choose Microphone in Jam when you want to play for real.";
          },
          at: () => [$("start-stop"), "Press play"],
          done: () => false
        },
        live({
          only: () => usesMic(),
          why: "After you stop, you can compare your recording with what the app heard. If they don't match, play closer or a little slower.",
          at: () => {
            const heard = document.querySelector(".last-turn .play-heard");
            if (isPlaying()) return [$("start-stop"), "After your turn, press stop"];
            return heard.offsetParent ? [heard, "Tap Play what it heard"] : [$("start-stop"), "Press play and take a turn first"];
          },
          done: () => window.FormClickLastTurn.playing() === "heard"
        })
      ],
      end: ["Did the piano pick up your idea?", "In Jam, open Band and set Reply by to Copying me, to hear it most clearly. When four bars feel easy, try Chorus."]
    }
  ];

  let path = null;
  let steps = [];
  let index = 0;
  let mode = ""; // "step", "ticking" or "listening"
  let shown = "";
  let place = "";
  let wrong = "";
  let frame = 0;
  let before = null;
  let beforeTrade = null; // how the players were listening, which the saved settings leave out
  let usedBefore = readStorage(seenKey, false); // false until the tour has been seen, so there is nothing to put back
  let untouched = "";

  // The layer has to sit inside an open dialog to be seen and tapped, so it moves there and back.
  const layer = make("div", "tour-layer is-placing");
  const shield = make("div", "tour-shield");
  const ring = make("div", "tour-ring");
  const hand = make("div", "tour-hand");
  hand.innerHTML = '<svg viewBox="0 0 40 40" fill="#fff" stroke="#15120a" stroke-width="1.75" stroke-linejoin="round" aria-hidden="true"><path d="M12 5.500a3 3 0 0 1 6 0V17l1-.3a3 3 0 0 1 3.600 1.300 3 3 0 0 1 4.700 1.200 3 3 0 0 1 4.700 2.500V28c0 5-3.500 8.500-8.500 8.500h-2.300c-3 0-5.200-1.200-6.900-3.700L7.400 24.500c-1-1.500-.6-3.200.7-4 1.200-.8 2.700-.5 3.900.8z"/></svg>';
  const card = make("section", "tour-card");
  card.setAttribute("aria-label", "Tour");
  card.setAttribute("aria-live", "polite");
  layer.append(shield, ring, hand, card);
  document.body.append(layer);
  const canPop = typeof layer.showPopover === "function";
  if (canPop) layer.popover = "manual";

  function showLayer(home) {
    if (layer.parentElement !== home) home.append(layer);
    layer.classList.add("is-live");
    if (canPop && !layer.matches(":popover-open")) layer.showPopover();
  }
  function hideLayer() {
    if (canPop && layer.matches(":popover-open")) layer.hidePopover();
    layer.classList.remove("is-live");
  }

  // Opening list
  const menuBox = make("dialog", "tour-menu");
  menuBox.setAttribute("aria-labelledby", "tour-title");
  const head = make("div", "tour-head");
  const heading = make("h2", "", "What do you want to work on?");
  heading.id = "tour-title";
  heading.tabIndex = -1;
  heading.setAttribute("autofocus", "");
  head.append(heading, make("p", "", "Pick one and the tour guides you to the settings you need."));
  const list = make("div", "tour-list");
  const pick = (item) => {
    const node = make("button", "tour-pick");
    node.type = "button";
    const mini = make("span", `mini${item.loop ? " is-loop" : ""}`);
    mini.setAttribute("aria-hidden", "true");
    item.mini.forEach((kind, bar) => {
      const cell = make("i", kind);
      cell.style.setProperty("--n", bar);
      mini.append(cell);
    });
    const words = make("span");
    words.append(make("strong", "", item.title), make("span", "tour-sub", item.sub));
    node.append(mini, words);
    node.addEventListener("click", () => begin(item));
    return node;
  };
  list.append(...paths.map(pick));
  const foot = make("div", "tour-foot");
  foot.append(make("span", "", "Find this again under Tour, at the bottom of the page."), button("Skip", () => menuBox.close()));
  menuBox.append(head, list, foot);
  document.body.append(menuBox);

  function openMenu() {
    const kept = path ? before : null;
    const asked = usedBefore;
    stopTour();
    before = kept;
    if (kept) usedBefore = asked;
    list.scrollTop = 0;
    menuBox.showModal();
    writeStorage(seenKey, true);
  }

  // Every path starts from the same place, so its steps are true whatever was set before.
  function begin(item) {
    menuBox.close();
    if (!before) {
      before = structuredClone(getPracticeSnapshot());
      beforeTrade = { listen: trading.options.listen, voice: trading.options.voice, styles: trading.options.styles };
      if (JSON.stringify(before) !== untouched) usedBefore = true;
    }
    if (state.isPlaying) stopMetronome();
    if (state.isEditing) setEditing(false);
    closeShelves();
    choose(els.clickGaps, "off");
    choose(els.sectionLoop, "off");
    choose(els.practiceMode, "normal");
    choose(els.clickMode, "twoFour");
    choose(els.countIn, "1");
    const hasMap = getCuePhrases().length > 0;
    choose(els.cueInterval, item.quiet ? "off" : item.map && hasMap ? "map" : "8");
    if (item.quiet) choose(els.timeSignature, "4");
    setSound("Click", true);
    setSound("Bell", true);
    window.scrollTo(0, 0);
    path = item;
    path.bandReady = false;
    layer.classList.remove("is-listening");
    steps = item.steps;
    index = 0;
    mode = "step";
    shown = "";
    wrong = "";
    place = "";
    document.body.classList.add("tour-on");
    layer.classList.add("is-placing");
    enter();
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(follow);
  }

  function enter() {
    const step = steps[index];
    step.enter?.();
    wrong = "";
    shown = "";
    // Choosing a song can switch the bass on, so the band is set once the song is in.
    if (!step.song && !path.bandReady) {
      path.bandReady = true;
      setSound("Bass", path.band);
      setSound("Piano", path.band);
      setSound("Drums", path.band && Boolean(before.controls?.drumsEnabled)); // only if the player had them on
      const [partner, style] = path.partner || ["band"];
      if (path.partner) window.FormClickRuns.store().lend({ id: "trade", name: "Trade", end: "round", parts: [{ kind: "trade", bars: 4, who: partner, times: 1 }] });
      if (style) trading.set("styles", { ...trading.options.styles, [partner]: style });
    }
    if (state.isEditing && !step.edits) setEditing(false);
    step.already = !step.read && step.done();
    layer.classList.toggle("is-reading", Boolean(step.read));
    layer.classList.toggle("is-playing-step", Boolean(step.live));
    layer.classList.remove("is-waiting");
    if (step.start) {
      closeShelves();
      window.scrollTo({ top: 0, behavior: calm.matches ? "auto" : "smooth" });
    }
  }

  function next() {
    if (step().live) closeShelves();
    do index += 1; while (steps[index]?.only && !steps[index].only());
    if (index >= steps.length) {
      listen();
      return;
    }
    mode = "step";
    enter();
  }

  const step = () => steps[index];

  function complete(step) {
    mode = "ticking";
    layer.classList.remove("is-compact");
    layer.classList.add("is-done");
    drawCard("Done", "", [], true);
    window.setTimeout(() => {
      layer.classList.remove("is-done");
      if (!path) return;
      next();
    }, 750);
  }

  function drawCard(title, text, actions, tick = false) {
    const top = make("div", "tour-top");
    if (mode === "listening") top.append(make("span", "", path.title));
    else {
      top.append(make("span", "", `${steps[index].live || layer.classList.contains("is-waiting") ? "While it plays, step" : "Step"} ${index + 1} of ${steps.length}`));
      const dots = make("span", "tour-dots");
      dots.setAttribute("aria-hidden", "true");
      steps.forEach((_, at) => dots.append(make("i", at < index || (tick && at === index) ? "is-done" : at === index ? "is-here" : "")));
      top.append(dots);
    }
    const name = make("h3", "", title);
    if (tick) {
      const mark = make("span", "tour-tick");
      mark.innerHTML = '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.500" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8.500l3.500 3.500L13 4.500"/></svg>';
      name.prepend(mark);
    }
    const parts = [top, name];
    if (text) parts.push(make("p", "", text));
    if (wrong) parts.push(make("p", "tour-wrong", wrong));
    if (actions.length) {
      const row = make("div", "tour-actions");
      row.append(...actions);
      parts.push(row);
    }
    card.replaceChildren(...parts);
    place = "";
  }

  function listen() {
    index = steps.length;
    mode = "listening";
    wrong = "";
    layer.classList.remove("is-playing-step", "is-waiting");
    layer.classList.add("is-listening");
    showLayer(document.body);
    const actions = [...(path.after ? [button(...path.after)] : []), button("Back to tour options", openMenu, "is-main"), button("Finish", finish, "is-plain is-last")];
    drawCard(...path.end, actions);
    dock();
  }

  // Out of the way of the chart while it plays.
  const corner = () => {
    const wide = window.innerWidth - card.offsetWidth;
    return [Math.round(wide - (wide > 60 ? 24 : 12)), Math.round(window.innerHeight - card.offsetHeight - 16 - parseFloat(getComputedStyle(layer).paddingBottom || 0))];
  };
  function dock() {
    const [left, top] = corner();
    card.style.transform = `translate(${left}px, ${top}px)`;
  }

  function finish() {
    if (!usedBefore) {
      stopTour();
      return;
    }
    mode = "listening";
    layer.classList.add("is-listening");
    showLayer(document.body);
    drawCard("Keep these settings?", "You had your own settings before the tour.", [
      button("Keep these", stopTour, "is-main"),
      button("Put mine back", () => {
        if (state.isPlaying) stopMetronome();
        window.FormClickRuns.store().lend(null);
        applyPracticeSnapshot(before);
        Object.entries(beforeTrade).forEach(([name, value]) => trading.set(name, value));
        renderActiveSummaries();
        persistAppState();
        stopTour();
      })
    ]);
    dock();
  }

  function stopTour() {
    cancelAnimationFrame(frame);
    if (!path) return;
    window.FormClickRuns.store().keepLent(trading.songKey());
    if (state.isEditing && mode !== "listening") setEditing(false);
    path = null;
    mode = "";
    before = null;
    usedBefore = true;
    layer.classList.remove("is-listening", "is-done", "is-playing-step", "is-waiting", "is-compact", "is-reading");
    hideLayer();
    if (layer.parentElement !== document.body) document.body.append(layer);
    document.body.classList.remove("tour-on");
  }

  // Runs while there is something to point at, because shelves, songs and rotation all move the controls.
  function follow() {
    if (!path || mode === "listening") return;
    frame = requestAnimationFrame(follow);
    const current = steps[index];
    // Once it plays, the start step waits, so what to play can be read.
    const waiting = Boolean(current.start) && isPlaying();
    if (mode !== "ticking" && !current.start && current.done && !current.already && current.done()) {
      complete(current);
      return;
    }
    if (mode === "ticking") {
      // The control stays marked while its tick shows, unless its dialog has closed.
      if (!layer.closest("dialog:not([open])")) return;
      showLayer(document.body);
      return;
    }
    const [target, title, why = current.why] = waiting ? [$("start-stop"), "Now play"] : current.at();
    if (!target) return;
    const home = target.closest("dialog[open]") || document.body;
    const fresh = shown !== title;
    if (fresh) {
      if (layer.parentElement !== home) layer.classList.add("is-placing");
      showLayer(home);
      const leave = button("Leave tour", () => { target.closest("dialog[open]")?.close(); finish(); }, "is-plain is-last");
      const onward = (name, style) => button(name, () => { target.closest("dialog[open]")?.close(); next(); }, style);
      layer.classList.toggle("is-waiting", waiting);
      layer.classList.toggle("is-playing-step", Boolean(current.live || waiting));
      const act = target !== $("trade-button") && current.action?.();
      if (current.action) {
        drawCard(title, why, [...(act ? [button(...act, "is-main")] : []), onward("Skip step", "is-plain"), leave]);
      } else if (waiting || (current.read && target !== $("trade-button"))) {
        drawCard(title, why, [onward("Next", "is-main"), leave]);
      } else if (current.already) {
        drawCard("Already done", current.why, [onward("Next", "is-main"), leave]);
      } else {
        const actions = current.start || target.closest("dialog[open]:not(.trade-sheet)") ? [leave] : [onward("Skip step", "is-plain"), leave];
        drawCard(title, why, actions);
      }
      // A phone's screen is short, so beside the chord editor the card is just its title and buttons.
      layer.classList.toggle("is-compact", target.id === "bar-editor" && window.innerWidth <= 560 && window.innerHeight < 800);
      shown = title;
      bringIntoView(target);
    }
    put(target);
  }

  function bringIntoView(target) {
    const box = target.getBoundingClientRect();
    const scroller = target.closest(".library-list");
    const behavior = calm.matches ? "auto" : "smooth";
    if (scroller) target.scrollIntoView({ block: "center", behavior: "auto" });
    // The chord editor goes to the top of the screen, so the card can sit under it.
    else if (steps[index]?.whole && box.height > 120 && box.bottom + card.offsetHeight + 16 > window.innerHeight) window.scrollTo({ top: window.scrollY + box.top - 8, behavior });
    else if (box.top < 12 || box.bottom > window.innerHeight - 12) window.scrollTo({ top: window.scrollY + box.top - window.innerHeight * 0.3, behavior });
  }

  function put(target) {
    const box = target.getBoundingClientRect();
    const size = [window.innerWidth, window.innerHeight, card.offsetHeight];
    const key = [box.left, box.top, box.width, box.height, ...size].map(Math.round).join();
    if (key === place) return;
    place = key;
    const [wide, tall, cardTall] = size;
    const gap = 6;
    const x = Math.max(2, box.left - gap);
    const y = Math.max(2, box.top - gap);
    const right = Math.min(wide - 2, box.right + gap);
    const bottom = Math.min(tall - 2, box.bottom + gap);
    ring.style.transform = `translate(${x}px, ${y}px)`;
    ring.style.width = `${right - x}px`;
    ring.style.height = `${bottom - y}px`;
    // Taps only get through where the ring is.
    shield.style.clipPath = `polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, ${x}px ${y}px, ${right}px ${y}px, ${right}px ${bottom}px, ${x}px ${bottom}px, ${x}px ${y}px)`;
    const isBig = box.height > 120;
    layer.classList.toggle("is-whole", Boolean(steps[index]?.whole) && isBig); // the chord editor: no hand, anything in it can be tapped
    const handX = isBig ? box.right - 60 : box.width > 240 ? box.right - 46 : box.left + box.width / 2 - 6;
    const handY = isBig ? box.bottom - 30 : box.top + box.height * 0.62;
    hand.style.transform = `translate(${Math.min(wide - 42, handX)}px, ${handY}px)`;
    const cardWide = card.offsetWidth;
    const below = bottom + (layer.classList.contains("is-whole") ? 8 : 34); // room for the hand
    const above = y - cardTall - 12;
    const top = below + cardTall <= tall - 8 ? below : above >= 8 ? above : Math.max(8, tall - cardTall - 8);
    const left = Math.min(wide - cardWide - 12, Math.max(12, box.left + box.width / 2 - cardWide / 2));
    // While the music plays the card waits in the corner, clear of the chart, unless it would hide the control.
    const [cornerLeft, cornerTop] = corner();
    const docked = (steps[index]?.live || layer.classList.contains("is-waiting")) && (cornerTop > bottom + 8 || cornerLeft > right + 8);
    card.style.transform = `translate(${docked ? cornerLeft : Math.round(left)}px, ${docked ? cornerTop : Math.round(top)}px)`;
    if (layer.classList.contains("is-placing")) requestAnimationFrame(() => requestAnimationFrame(() => layer.classList.remove("is-placing")));
  }

  // Say what to do when a different choice was picked.
  document.addEventListener("change", (event) => {
    if (!path || mode !== "step") return;
    const current = steps[index];
    if (current.select !== event.target.id || current.done()) return;
    current.already = false;
    wrong = `You picked ${event.target.options[event.target.selectedIndex].textContent}. For this one, ${current.wrong}.`;
    shown = "";
  });
  window.addEventListener("resize", () => { if (mode === "listening") dock(); });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && path && !document.querySelector("dialog[open]")) finish();
  });
  $("tour-link").addEventListener("click", openMenu);
  const first = () => {
    if (state.restored) usedBefore = true; // already plays with FormClick, so the tour waits under its link
    if (usedBefore) return;
    untouched = JSON.stringify(getPracticeSnapshot());
    openMenu();
  };
  if (state.initialized) first();
  else window.addEventListener("formclick-songs", function once() {
    if (!state.initialized) return;
    window.removeEventListener("formclick-songs", once);
    first();
  });
}
