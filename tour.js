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
  const turnOn = (name) => { if (!isOn(name)) level(name).querySelector(".mute").click(); };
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
    at: () => (isOpen("setup") ? [$(id).closest(".chip"), `Tap ${name} and choose ${choice}`] : [fold("setup"), `Open Set up to find ${name}`]),
    done: () => good.includes($(id).value)
  });
  const mixer = (next, why, done) => ({
    why,
    at: () => (isOpen("mixer") ? next() : [fold("mixer"), "Open the Mixer"]),
    done
  });
  const start = (why) => ({ start: true, why, at: () => [$("start-stop"), "Press play"], done: isPlaying });
  const autumn = (why = "We'll use one tune for most of the tour, so you can get to know its shape.") => song("Autumn Leaves", why);

  // Any song will do, including the one already loaded.
  const anySong = (why) => ({
    why,
    enter() { this.looked = false; },
    at() {
      if (!$("library").open) return [$("song-button"), "Tap the song name"];
      this.looked = true;
      return [$("library"), "Choose any song"];
    },
    done() { return Boolean(this.looked && !$("library").open && state.songPresetKey); }
  });
  const pianoOn = (why) => mixer(() => [level("Piano").querySelector(".mute"), "Turn on the Piano"], why, () => isOn("Piano"));

  const paths = [
    {
      title: "I get lost in the tune",
      sub: "Hear a band, a steady click and a sound at each new section.",
      mini: ["dot", "", "", "", "dot", "", "", ""],
      steps: [
        autumn("The chart is split into eight-bar sections. The letters show which one you're in."),
        mixer(() => [level("Piano").querySelector(".mute"), "Turn on the Piano"], "Bass and piano together let you hear the chords change.", () => isOn("Piano")),
        menu("click-mode", "Click", "Quarters", ["quarter"], "You'll hear a click on every beat. That's the most help it can give."),
        start("You get one bar of clicks to count you in.")
      ],
      listen: ["Follow the gold square", "A cue sounds on each blue dot, where a new section starts. If it's too fast, tap the BPM number to slow it down."],
      ease: menu("click-mode", "Click", "2 & 4", ["twoFour"], "With the click on 2 and 4, you keep beats 1 and 3 yourself. Next time, set Cues to Chorus so only the top of the tune is marked.")
    },
    {
      title: "My phrases don't land",
      sub: "Practise in chunks of 1, 2 or 4 bars and finish on the cue.",
      mini: ["dot", "", "dot", "", "dot", "", "dot", ""],
      steps: [
        autumn(),
        menu("cue-interval", "Cues", "4 bars", ["1", "2", "4"], "A cue will sound at the start of every four bars. You can also pick 1 or 2 bars for shorter ideas.", "choose 1, 2 or 4 bars"),
        start("Listen once through, then start playing phrases.")
      ],
      listen: ["Finish your phrase on the cue", "Start an idea after one cue and aim to land it on the next. Try it with one simple rhythm first."],
      ease: menu("cue-interval", "Cues", "8 bars", ["8"], "Now you have to feel the halfway point yourself. After that, try Chorus, then Off.")
    },
    {
      title: "I don't play with the melody",
      sub: "Colour the melody's phrases on the chart and hear where they start and end.",
      mini: ["blue", "blue", "blue", "blue", "violet", "violet", "violet", "violet"],
      map: true,
      steps: [
        autumn("Sing the melody to yourself. You're about to mark its first two phrases."),
        {
          why: "Each phrase gets its own colour. One sound marks its start and another marks its end.",
          at: () => {
            if (!state.isEditing) return [els.editToggle, "Tap Edit, the pencil"];
            if (state.editTab !== "cues") return [document.querySelector('[data-edit-tab="cues"]'), "Tap Cues"];
            if (state.cueFrom !== null) {
              const last = Math.floor(state.cueFrom / state.beatsPerBar / 4) * 4 + 3;
              return [state.barCells[last], `Tap bar ${last + 1}, where it ends`];
            }
            // The next four bars without a colour
            const free = [0, 4, 8, 12, 16, 20, 24, 28].find((bar) => [0, 1, 2, 3].every((step) => !getPhrasesInBar(bar + step).length)) ?? 0;
            return [state.barCells[free], `Tap bar ${free + 1}, where the ${getCuePhrases().length ? "second" : "first"} phrase starts`];
          },
          done: () => state.cueFrom === null && getCuePhrases().length > 1
        },
        {
          why: "Your copy goes in My songs with its melody map, ready for next time.",
          at: () => {
            if ($("save-dialog").open) return [$("save-dialog"), "Tap Save song"];
            if (!state.isEditing) return [els.editToggle, "Tap Edit, the pencil"];
            return [$("open-save"), "Tap Save song"];
          },
          done: () => isLocalSongKey(state.songPresetKey) && !hasUnsavedChanges() && !$("save-dialog").open
        },
        start("The melody map plays as the band goes round.")
      ],
      listen: ["Play around the phrases", "Leave space while the melody would be moving, and fill when it rests. Use Edit, Cues to mark more phrases."],
      ease: mixer(() => [level("Cues").querySelector(".mute"), "Mute the Cues"], "The colours stay on the chart, so you can still see the phrases. Later, try it without looking.", () => !isOn("Cues"))
    },
    {
      title: "I lean on the click",
      sub: "The click drops out. Find out if you're still in time when it comes back.",
      mini: ["", "", "out", "out", "", "", "out", "out"],
      steps: [
        autumn("The tune carries on while the click is silent, so you have to keep your place too."),
        mixer(() => [level(isOn("Bass") ? "Bass" : "Piano").querySelector(".mute"), `Mute the ${isOn("Bass") ? "Bass" : "Piano"}`], "They would keep time for you while the click is out.", () => !isOn("Bass") && !isOn("Piano")),
        menu("click-gaps", "Click gaps", "2 on, 2 off", ["2"], "You'll get two bars with the click, then two bars on your own."),
        start("Keep playing straight through the gaps.")
      ],
      listen: ["Does the click land with you?", "If it comes back early, you slowed down. If it comes back late, you rushed."],
      ease: menu("click-gaps", "Click gaps", "4 on, 4 off", ["4"], "Longer gaps give you more time to drift. After that, set Click to Beat 1 so you hear even less.")
    },
    {
      title: "I have no band to trade with",
      sub: "The band plays four bars, then stops and leaves four for you.",
      mini: ["", "", "", "", "you", "you", "you", "you"],
      steps: [
        song("Blue Monk", "We'll use Blue Monk for this one. It's a 12-bar blues, a common form for trading."),
        menu("practice-mode", "Trading", "4s", ["trade4"], "The band plays four bars, then everything stops for your four. The blue bars are yours."),
        start("The band goes first.")
      ],
      listen: ["Fill the blue bars", "Nothing plays while you solo, so count the four bars. A 12-bar blues has three groups of four, so your turns swap each chorus."],
      ease: menu("practice-mode", "Trading", "Choruses", ["tradeChoruses"], "The band plays a whole chorus, then you get all 12 bars to yourself. Now it's just you and the form.")
    },
    {
      more: true,
      title: "One section trips me up",
      sub: "Loop it until it feels easy.",
      mini: ["faint", "faint", "faint", "faint", "", "", "", ""],
      steps: [
        autumn("We'll loop its B section, bars 17 to 24."),
        menu("section-loop", "Loop", "B", ["2"], "Only those eight bars will play, over and over."),
        start("The rest of the chart fades back.")
      ],
      listen: ["Stay in the loop", "Go round until you stop needing to look at the chart."],
      ease: menu("section-loop", "Loop", "Off", ["off"], "Put the section back in the tune and see if you still know when it's coming.")
    },
    {
      more: true,
      title: "Play with songs, or add my own",
      sub: "Pick a standard, import a chart file or type in your own chords.",
      mini: ["paint", "paint", "paint", "paint", "paint", "paint", "paint", "paint"],
      ask: ["Which would you like?", "You can come back and try the others."],
      routes: [
        {
          name: "Pick a standard",
          steps: [anySong("There are 50 built in. Search by title or composer, or scroll the list."), pianoOn("Bass and piano play the song's chords."), start("You get one bar of clicks to count you in.")],
          listen: ["Play along", "Tap the song name to change tune at any time. The Mixer sets how loud each part is, and zero turns it off."]
        },
        {
          name: "Add my own chords",
          custom: true,
          steps: [
            song("Custom", "This gives you an empty chart. Set up, Form changes its length."),
            {
              why: "Each bar can hold up to four chords. The other bars work the same way.",
              at: () => {
                if (!state.isEditing) return [els.editToggle, "Tap Edit, the pencil"];
                if (state.editTab !== "chords") return [document.querySelector('[data-edit-tab="chords"]'), "Tap Chords"];
                return state.selectedBarIndex === null ? [state.barCells[0], "Tap bar 1"] : [$("pick-letter"), "Pick the chord's root"];
              },
              done: () => Object.keys(getCurrentFormCustomRoots()).length > 0
            },
            pianoOn("Bass and piano will play the chords you've added."),
            start("Bars without chords stay quiet, apart from the click.")
          ],
          listen: ["That's your own tune", "Add the rest of the chords, then use Edit, Save song to keep it in My songs."]
        },
        {
          name: "Import a chart file",
          steps: [
            {
              why: "File format shows how the file should be laid out. It stays on this device.",
              canSkip: true,
              at: () => ($("library").open ? [$("library-import"), "Tap Choose file"] : [$("song-button"), "Tap the song name"]),
              done: () => Object.keys(importedSongs.songs).length > 0
            },
            anySong("Your songs are under Imported."),
            pianoOn("Bass and piano play the song's chords."),
            start("You get one bar of clicks to count you in.")
          ],
          listen: ["Play along", "Your imported songs stay in the song list on this device."]
        }
      ]
    }
  ];

  let path = null;
  let steps = [];
  let index = 0;
  let mode = ""; // "step", "ticking", "listening" or "ease"
  let shown = "";
  let place = "";
  let wrong = "";
  let frame = 0;
  let before = null;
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
    const mini = make("span", `mini${item.title.startsWith("One section") ? " is-loop" : ""}`);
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
  list.append(make("p", "tour-end", "Most help"), ...paths.filter((item) => !item.more).map(pick), make("p", "tour-end", "Least help"), make("p", "tour-end", "Any time"), ...paths.filter((item) => item.more).map(pick));
  list.children[7].style.marginTop = "12px";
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
    const hasMap = [...els.cueInterval.options].some((option) => option.value === "map");
    choose(els.cueInterval, item.map && hasMap ? "map" : "8");
    turnOn("Click");
    turnOn("Cues");
    window.scrollTo(0, 0);
    path = item;
    if (item.routes) {
      ask(item);
      return;
    }
    layer.classList.remove("is-listening", "is-asking");
    // A tune that's already loaded doesn't need its own step. The empty chart does, because it has to be empty.
    steps = item.steps.filter((step) => !(step.song && step.done()));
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

  // The last option leads to three short guides.
  function ask(item) {
    mode = "listening";
    wrong = "";
    layer.classList.remove("is-placing");
    layer.classList.add("is-listening", "is-asking");
    showLayer(document.body);
    drawCard(...item.ask, [
      ...item.routes.map((route) => button(route.name, () => begin(Object.assign(route, { title: item.title, isRoute: true })))),
      button("Back to the list", openMenu, "is-plain")
    ]);
    dock();
  }

  function enter() {
    const step = mode === "ease" ? path.ease : steps[index];
    step.enter?.();
    wrong = "";
    shown = "";
    step.already = step.done();
    // The band is part of every path except the custom chart, where turning it on is a step.
    if (!step.song && !path.custom && mode === "step" && !path.bandReady) {
      path.bandReady = true;
      if (!isOn("Bass")) turnOn("Bass");
    }
    step.already = step.done();
    if (step.start) {
      if (state.isEditing) setEditing(false);
      closeShelves();
      window.scrollTo({ top: 0, behavior: calm.matches ? "auto" : "smooth" });
    }
  }

  function next() {
    index += 1;
    mode = "step";
    enter();
  }

  function complete(step) {
    mode = "ticking";
    layer.classList.add("is-done");
    drawCard("Done", "", [], true);
    window.setTimeout(() => {
      layer.classList.remove("is-done");
      if (!path) return;
      if (step === path.ease) {
        closeShelves();
        listen(true);
      } else if (step.start) listen(false);
      else next();
    }, 750);
  }

  function drawCard(title, text, actions, tick = false) {
    const top = make("div", "tour-top");
    if (mode === "listening") top.append(make("span", "", path.title));
    else if (path.ease && steps.length === index) top.append(make("span", "", "Less help"));
    else {
      top.append(make("span", "", `Step ${index + 1} of ${steps.length}`));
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

  function listen(eased) {
    index = steps.length;
    mode = "listening";
    wrong = "";
    layer.classList.add("is-listening");
    showLayer(document.body);
    const following = path.isRoute ? null : paths[paths.indexOf(path) + 1];
    const actions = [];
    if (!eased && path.ease) actions.push(button("This feels easy", takeAway, "is-main"));
    else if (following) actions.push(button("Try the next one", () => begin(following), "is-main"));
    actions.push(button("See the list", openMenu, actions.length ? "" : "is-main"));
    actions.push(button("Finish", finish, "is-plain is-last"));
    const [title, text] = !eased ? path.listen
      : path.ease.select === "section-loop" ? ["Back in the full tune", path.ease.why]
        : ["Same tune, less help", path.ease.why];
    drawCard(title, text, actions);
    dock();
  }

  function takeAway() {
    mode = "ease";
    index = steps.length;
    layer.classList.remove("is-listening");
    enter();
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(follow);
  }

  // Out of the way of the chart while it plays.
  function dock() {
    const box = { width: card.offsetWidth, height: card.offsetHeight };
    if (layer.classList.contains("is-asking")) {
      card.style.transform = `translate(${Math.round((window.innerWidth - box.width) / 2)}px, ${Math.round((window.innerHeight - box.height) / 2)}px)`;
      return;
    }
    card.style.transform = `translate(${Math.round(window.innerWidth - box.width - (window.innerWidth - box.width > 60 ? 24 : 12))}px, ${Math.round(window.innerHeight - box.height - 16 - parseFloat(getComputedStyle(layer).paddingBottom || 0))}px)`;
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
        applyPracticeSnapshot(before);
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
    if (state.isEditing && mode !== "listening") setEditing(false);
    path = null;
    mode = "";
    before = null;
    usedBefore = true;
    paths.flatMap((item) => [item, ...(item.routes || [])]).forEach((item) => { item.bandReady = false; });
    layer.classList.remove("is-listening", "is-done", "is-asking");
    hideLayer();
    if (layer.parentElement !== document.body) document.body.append(layer);
    document.body.classList.remove("tour-on");
  }

  // Runs while there is something to point at, because shelves, songs and rotation all move the controls.
  function follow() {
    if (!path || mode === "listening") return;
    frame = requestAnimationFrame(follow);
    const step = mode === "ease" || (mode === "ticking" && index === steps.length) ? path.ease : steps[index];
    if (mode !== "ticking" && !step.already && step.done()) {
      complete(step);
      return;
    }
    if (mode === "ticking") {
      // The control stays marked while its tick shows, unless its dialog has closed.
      if (!layer.closest("dialog:not([open])")) return;
      showLayer(document.body);
      return;
    }
    const [target, title] = step.at();
    if (!target) return;
    const home = target.closest("dialog[open]") || document.body;
    const fresh = shown !== title;
    if (fresh) {
      if (layer.parentElement !== home) layer.classList.add("is-placing");
      showLayer(home);
      if (step.already) {
        drawCard("Already done", step.why, [button("Next", () => { if (mode === "ease") { closeShelves(); listen(true); } else next(); }, "is-main"), button("Leave tour", finish, "is-plain is-last")]);
      } else {
        const skipStep = button("Skip step", () => { target.closest("dialog[open]")?.close(); if (mode === "ease") { closeShelves(); listen(true); } else next(); }, "is-plain");
        const actions = step.start ? [] : [skipStep];
        if (target.closest("dialog[open]") && !step.canSkip) actions.length = 0;
        actions.push(button("Leave tour", () => { target.closest("dialog[open]")?.close(); finish(); }, "is-plain is-last"));
        drawCard(title, step.why, actions);
      }
      shown = title;
      bringIntoView(target);
    }
    put(target, fresh);
  }

  function bringIntoView(target) {
    const box = target.getBoundingClientRect();
    const scroller = target.closest(".library-list");
    const behavior = calm.matches ? "auto" : "smooth";
    if (scroller) target.scrollIntoView({ block: "center", behavior: "auto" });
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
    layer.classList.toggle("is-whole", box.height > 300); // the song list: no hand or pulse, any row will do
    const handX = target.id === "library-import" ? box.left + box.width * 0.2 : isBig ? box.right - 60 : box.width > 240 ? box.right - 46 : box.left + box.width / 2 - 6;
    const handY = isBig ? box.bottom - 30 : box.top + box.height * 0.62;
    hand.style.transform = `translate(${Math.min(wide - 42, handX)}px, ${handY}px)`;
    const cardWide = card.offsetWidth;
    const below = bottom + 34;
    const above = y - cardTall - 12;
    const top = below + cardTall <= tall - 8 ? below : above >= 8 ? above : Math.max(8, tall - cardTall - 8);
    const left = Math.min(wide - cardWide - 12, Math.max(12, box.left + box.width / 2 - cardWide / 2));
    card.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
    if (layer.classList.contains("is-placing")) requestAnimationFrame(() => requestAnimationFrame(() => layer.classList.remove("is-placing")));
  }

  // Say what to do when a different choice was picked.
  document.addEventListener("change", (event) => {
    if (!path || !["step", "ease"].includes(mode)) return;
    const step = mode === "ease" ? path.ease : steps[index];
    if (step.select !== event.target.id || step.done()) return;
    step.already = false;
    wrong = `You picked ${event.target.options[event.target.selectedIndex].textContent}. For this one, ${step.wrong}.`;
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
