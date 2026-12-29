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
    at: () => (isOpen("setup") ? [$(id).closest(".chip"), `Tap ${name} and choose ${choice}`] : [fold("setup"), `Open Set up to find ${name}`]),
    done: () => good.includes($(id).value)
  });
  const start = (why) => ({ start: true, why, at: () => [$("start-stop"), "Press play"], done: isPlaying });
  const mixer = (name, on, title, why) => ({
    why,
    at: () => (isOpen("mixer") ? [level(name).querySelector(".mute"), title] : [fold("mixer"), "Open the Mixer"]),
    done: () => isOn(name) === on
  });
  // A step taken while the music keeps going.
  const live = (step) => Object.assign(step, { live: true });

  // Four practice problems. "band" says whether the bass and piano play.
  const paths = [
    {
      title: "Learn a song",
      sub: "I get lost in the tune, or one section trips me up.",
      mini: ["faint", "faint", "faint", "faint", "", "", "", ""],
      loop: true,
      band: true,
      steps: [
        song("Autumn Leaves", "Goal: know where you are without staring at the chart. There are 50 songs here, and Choose file at the bottom of the list imports your own."),
        {
          why: "This is where you edit chords. Save song keeps your version.",
          edits: true,
          whole: true,
          enter() { this.looked = false; },
          at() {
            if (!state.isEditing) return [els.editToggle, "Tap Edit, the pencil"];
            if (state.editTab !== "chords") return [document.querySelector('[data-edit-tab="chords"]'), "Tap Chords"];
            if (state.selectedBarIndex === null) return [state.barCells[0], "Tap bar 1 to see its chord"];
            this.looked = true;
            return [$("bar-editor"), "Change it if you like, then tap OK"];
          },
          done() { return Boolean(this.looked && state.selectedBarIndex === null); }
        },
        menu("section-loop", "Loop", "B", ["2"], "Loop the section that trips you up. This is bars 17 to 24."),
        start("Solo over the loop until you stop needing the chart."),
        live(menu("section-loop", "Loop", "Off", ["off"], "Now put the section back in the tune. Can you feel it coming?"))
      ],
      end: ["That's a song learned in pieces", "Tap the song name any time to pick another."]
    },
    {
      title: "Improve phrasing and timing",
      sub: "My phrases don't land, and I lean on the click.",
      mini: ["dot", "", "out", "out", "dot", "", "out", "out"],
      band: false,
      steps: [
        song("The Days of Wine and Roses", "Goal: feel your phrase lengths and keep time on your own."),
        menu("cue-interval", "Cues", "4 bars", ["4"], "A sound marks every four bars. Later, try 1, 2 or 8 to feel other phrase lengths."),
        start("Start a phrase after one cue and land it on the next."),
        live(menu("click-gaps", "Click gaps", "2 on, 2 off", ["2"], "It's like practising rudiments with a metronome that drops out. Keep your phrases going for two bars, then see if you're still with the click."))
      ],
      end: ["Did you land with the click?", "If it came back early, you slowed down. If it came back late, you rushed. Cues of 1 or 2 bars sound in the gaps too, so use 4 or 8 to test your time."]
    },
    {
      title: "Map the melody",
      sub: "I play over the tune, not with the melody.",
      mini: ["blue", "blue", "blue", "blue", "violet", "violet", "violet", "violet"],
      map: true,
      band: true,
      steps: [
        song("Autumn Leaves", "Goal: play around the melody, not over it. Sing its first two phrases."),
        {
          why: "Each phrase gets its own colour, with a sound at its start and end.",
          edits: true,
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
          why: "Your copy goes in My songs with its melody map.",
          edits: true,
          at: () => {
            if ($("save-dialog").open) return [$("save-dialog"), "Tap Save song"];
            if (!state.isEditing) return [els.editToggle, "Tap Edit, the pencil"];
            return [$("open-save"), "Tap Save song"];
          },
          done: () => isLocalSongKey(state.songPresetKey) && !hasUnsavedChanges() && !$("save-dialog").open
        },
        start("Listen for each phrase, and fill where the melody rests."),
        live(mixer("Cues", false, "Mute the Cues", "Keep singing the melody in your head and follow the colours."))
      ],
      end: ["Your melody map is saved", "Use Edit, Cues to mark the rest of the tune."]
    },
    {
      title: "Trade with a band",
      sub: "I have no band to trade with.",
      mini: ["", "", "", "", "you", "you", "you", "you"],
      band: true,
      steps: [
        song("Blue Monk", "Goal: solo, then come back in at the right place. This is a 12-bar blues."),
        menu("practice-mode", "Trading", "4s", ["trade4"], "The band plays four bars, then stops for your four."),
        start("The band goes first. The blue bars are yours."),
        live(menu("practice-mode", "Trading", "Choruses", ["tradeChoruses"], "Now you each get all 12 bars. It's just you and the form."))
      ],
      end: ["Count through your turn", "Nothing plays while you solo, so keep your place in the 12 bars."]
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
    setSound("Click", true);
    setSound("Cues", true);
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
    }
    if (state.isEditing && !step.edits) setEditing(false);
    step.already = step.done();
    layer.classList.toggle("is-playing-step", Boolean(step.live));
    if (step.start) {
      closeShelves();
      window.scrollTo({ top: 0, behavior: calm.matches ? "auto" : "smooth" });
    }
  }

  function next() {
    if (step().live) closeShelves();
    if (index === steps.length - 1) {
      listen();
      return;
    }
    index += 1;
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
      top.append(make("span", "", `${steps[index].live ? "While it plays, step" : "Step"} ${index + 1} of ${steps.length}`));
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
    layer.classList.remove("is-playing-step");
    layer.classList.add("is-listening");
    showLayer(document.body);
    const following = paths[paths.indexOf(path) + 1];
    const actions = [];
    if (following) actions.push(button("Try the next one", () => begin(following), "is-main"));
    actions.push(button("See the list", openMenu, following ? "" : "is-main"));
    actions.push(button("Finish", finish, "is-plain is-last"));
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
    layer.classList.remove("is-listening", "is-done", "is-playing-step", "is-compact");
    hideLayer();
    if (layer.parentElement !== document.body) document.body.append(layer);
    document.body.classList.remove("tour-on");
  }

  // Runs while there is something to point at, because shelves, songs and rotation all move the controls.
  function follow() {
    if (!path || mode === "listening") return;
    frame = requestAnimationFrame(follow);
    const current = steps[index];
    if (mode !== "ticking" && !current.already && current.done()) {
      complete(current);
      return;
    }
    if (mode === "ticking") {
      // The control stays marked while its tick shows, unless its dialog has closed.
      if (!layer.closest("dialog:not([open])")) return;
      showLayer(document.body);
      return;
    }
    const [target, title] = current.at();
    if (!target) return;
    const home = target.closest("dialog[open]") || document.body;
    const fresh = shown !== title;
    if (fresh) {
      if (layer.parentElement !== home) layer.classList.add("is-placing");
      showLayer(home);
      const leave = button("Leave tour", () => { target.closest("dialog[open]")?.close(); finish(); }, "is-plain is-last");
      const onward = (name, style) => button(name, () => { target.closest("dialog[open]")?.close(); next(); }, style);
      if (current.already) {
        drawCard("Already done", current.why, [onward("Next", "is-main"), leave]);
      } else {
        const actions = current.start || target.closest("dialog[open]") ? [leave] : [onward("Skip step", "is-plain"), leave];
        drawCard(title, current.why, actions);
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
    const docked = steps[index]?.live && (cornerTop > bottom + 8 || cornerLeft > right + 8);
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
