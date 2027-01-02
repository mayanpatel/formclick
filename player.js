// The player bar: the song's form, time and loop under its name, and the Tempo and Mixer shelves. It sits on top of app.js, which does the timing and sound.
(() => {
  const $ = (id) => document.getElementById(id);
  const said = (select) => select.options[select.selectedIndex]?.textContent || "";
  const phone = window.matchMedia("(max-width: 560px)");
  const narrow = window.matchMedia("(max-width: 720px)"); // also an iPad sharing its screen with another app
  const paint = {};

  // Show each menu's choice beside its name, however the choice was made.
  function follow(control, render) {
    // Something may be following it already, and still needs to hear.
    const own = Object.getOwnPropertyDescriptor(control, "value") || Object.getOwnPropertyDescriptor(Object.getPrototypeOf(control), "value");
    Object.defineProperty(control, "value", {
      configurable: true,
      get() { return own.get.call(this); },
      set(next) { own.set.call(this, next); render(); }
    });
    control.addEventListener("input", render);
    control.addEventListener("change", render);
    render();
  }

  document.querySelectorAll("[data-said]").forEach((node) => {
    const select = $(node.dataset.said);
    paint[select.id] = () => {
      const text = select.options[select.selectedIndex]?.dataset.chip || said(select); // some choices are too long for the button
      if (node.firstChild.textContent !== text) node.firstChild.textContent = text;
      paintPractice();
    };
    follow(select, paint[select.id]);
    new MutationObserver(paint[select.id]).observe(select, { childList: true, subtree: true, characterData: true });
  });
  document.querySelectorAll(".level output").forEach((node) => {
    const range = node.parentElement.querySelector("input");
    follow(range, () => { node.textContent = range.value; });
  });
  document.querySelectorAll("[data-bpm]").forEach((node) => follow($("bpm-range"), () => { node.textContent = $("bpm-range").value; }));

  follow($("click-mode"), () => { $("click-said").textContent = `Click ${said($("click-mode")).replace(/^[A-Z]/, (letter) => letter.toLowerCase())}`; });

  function practiceOn() {
    return [["click-gaps", "Gaps"], ["practice-mode", "Trading"]] // the loop has its own badge
      .map(([id, name]) => ({ select: $(id), name }))
      .filter(({ select }) => select.selectedIndex > 0)
      .map(({ select, name }) => ({ select, text: `${name} ${said(select).replace(/ \(.*\)$/, "").replace(/^[A-Z](?=[a-z])/, (letter) => letter.toLowerCase())}` }));
  }

  // The loop is an icon, with the section's letter on it while one repeats.
  function paintLoop() {
    const loop = $("section-loop");
    const name = loop.selectedIndex > 0 ? said(loop).split(",")[0] : "";
    $("loop-badge").hidden = !name;
    $("loop-badge").textContent = name.length > 3 ? name.slice(0, 2) : name;
  }

  function paintPractice() {
    paintLoop();
    const on = practiceOn();
    ["click-gaps", "section-loop", "practice-mode"].forEach((id) => $(id).closest(".chip").classList.toggle("is-on", $(id).selectedIndex > 0));
    const label = $("practice-said");
    if (label) {
      const text = on.length === 0 ? "Off" : on.length === 1 ? on[0].text : `${on.length} on`;
      label.textContent = text;
      label.closest(".fold").classList.toggle("is-on", on.length > 0);
      label.closest(".fold").classList.toggle("is-long", text.length > 11);
    }
    const pills = $("pills");
    const key = on.map(({ text }) => text).join("|");
    if (!pills || pills.dataset.key === key) return;
    pills.dataset.key = key;
    pills.hidden = on.length === 0;
    pills.replaceChildren(...on.map(({ select, text }) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "pill";
      button.dataset.for = select.id;
      button.setAttribute("aria-label", `${text}, turn off`);
      button.innerHTML = '<span></span><svg aria-hidden="true" width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M2.500 2.500l7 7M9.500 2.500l-7 7"/></svg>';
      button.firstChild.textContent = text;
      button.addEventListener("click", () => {
        select.value = select.options[0].value;
        select.dispatchEvent(new Event("change", { bubbles: true }));
      });
      return button;
    }));
  }

  // One panel open at a time. Swapping panels is instant, opening and closing is not.
  const folds = [...document.querySelectorAll("[data-fold]")];
  const shelfKey = "formclick-shelf-v1";
  folds.forEach((fold) => fold.addEventListener("click", () => {
    const opening = fold.getAttribute("aria-expanded") !== "true";
    if (opening) window.dispatchEvent(new CustomEvent("formclick-opening", { detail: "shelf" }));
    writeStorage(shelfKey, opening ? fold.dataset.fold : "");
    folds.forEach((other) => {
      const open = opening && other === fold;
      other.setAttribute("aria-expanded", String(open));
      $(other.getAttribute("aria-controls")).dataset.open = open ? "true" : opening ? "gone" : "false";
    });
  }));

  // The Jam panel, in trade-ui.js, counts as one of them.
  window.addEventListener("formclick-opening", ({ detail }) => {
    if (detail === "jam") folds.find((fold) => fold.getAttribute("aria-expanded") === "true")?.click();
  });

  // A shelf left open is still open next time.
  const kept = readStorage(shelfKey, "");
  const lastShelf = folds.find((fold) => fold.dataset.fold === (kept === "setup" ? "tempo" : kept)); // Set up is now part of Tempo
  if (lastShelf) {
    const panel = $(lastShelf.getAttribute("aria-controls"));
    panel.style.transition = "none";
    lastShelf.setAttribute("aria-expanded", "true");
    panel.dataset.open = "true";
    window.setTimeout(() => { panel.style.transition = ""; }, 100);
  }

  // Whole or quarter notes only matters while the bass plays roots.
  const rootLength = $("root-length");
  function paintBass() {
    if (!rootLength) return;
    if (els.bassStyle.value !== "walking" && rootLength.value !== els.bassStyle.value) rootLength.value = els.bassStyle.value;
    $("root-length-chip").hidden = !els.rootEditEnabled.checked || els.bassStyle.value === "walking";
    // With the bass off, a faint outline shows which line comes back.
    document.querySelectorAll("[data-bass-choice]").forEach((button) => {
      button.classList.toggle("is-kept", !els.rootEditEnabled.checked && (button.dataset.bassChoice === "walking") === (els.bassStyle.value === "walking"));
    });
  }

  // The mixer: a sound at zero is off, and comes back at the level it had before.
  let keeping = false; // true while a song is being loaded
  const levelsKey = "formclick-levels-v1";
  const levels = { "mixer-bass-volume": 80, "piano-volume": 65, "drums-volume": 70, "sax-volume": 70, "click-volume": 70, "cue-volume": 85, ...readStorage(levelsKey, {}) };
  const sounds = [...document.querySelectorAll("[data-sound]")].map((row) => ({ row, name: row.dataset.sound, range: row.querySelector("input"), mute: row.querySelector(".mute"), label: row.querySelector(".sound-name"), out: row.querySelector("output") }));
  const players = {
    Bass: { on: () => els.rootEditEnabled.checked, set: (on) => { setBassEnabled(on); els.bassStyle.dispatchEvent(new Event("change")); } },
    Piano: {
      on: () => Boolean(state.pianoEnabled),
      set: (on) => {
        state.pianoEnabled = on;
        renderCustomRootLabels();
        renderPosition();
        renderActiveSummaries();
      }
    },
    Drums: { on: () => Boolean(state.drumsEnabled), set: (on) => { state.drumsEnabled = on; renderActiveSummaries(); } }
  };

  function keepLevel({ range }) {
    const level = Number(range.value);
    if (!level || levels[range.id] === level) return;
    levels[range.id] = level;
    writeStorage(levelsKey, levels);
  }

  // Loading a song or starting trading can switch a player on or off. The bar follows.
  function matchLevels() {
    if (keeping) return;
    sounds.forEach((sound) => {
      const player = players[sound.name];
      if (!player) return;
      if (player.on() && sound.range.value === "0") sound.range.value = String(levels[sound.range.id]);
      else if (!player.on() && sound.range.value !== "0") {
        keepLevel(sound);
        sound.range.value = "0";
      }
    });
  }

  function bassTouched() {
    if (levels.bassTouched) return;
    levels.bassTouched = true;
    writeStorage(levelsKey, levels);
  }
  document.querySelectorAll("[data-bass-choice]").forEach((button) => button.addEventListener("click", bassTouched));

  function movedTo(sound) {
    if (sound.name === "Bass") bassTouched();
    const on = sound.range.value !== "0";
    const player = players[sound.name];
    if (player && player.on() !== on) player.set(on);
  }

  sounds.forEach((sound) => {
    const { range, mute, label, out, row, name } = sound;
    range.addEventListener("input", () => movedTo(sound));
    range.addEventListener("pointerdown", () => keepLevel(sound));
    range.addEventListener("focus", () => keepLevel(sound));
    follow(range, () => {
      const off = range.value === "0";
      out.textContent = range.value;
      label.textContent = off ? `${name} off` : name;
      range.setAttribute("aria-valuetext", off ? "Off" : range.value);
      mute.setAttribute("aria-pressed", String(off));
      row.classList.toggle("is-off", off);
    });
    mute.addEventListener("click", () => {
      keepLevel(sound);
      range.value = range.value === "0" ? String(levels[range.id]) : "0";
      movedTo(sound);
      range.dispatchEvent(new Event("change", { bubbles: true }));
    });
  });

  const pianoStyles = [...document.querySelectorAll("[data-piano-style]")];
  function paintPiano() {
    const style = state.pianoStyle === "held" ? "held" : "auto";
    pianoStyles.forEach((button) => {
      const chosen = button.dataset.pianoStyle === style;
      button.setAttribute("aria-pressed", String(chosen && Boolean(state.pianoEnabled)));
      button.classList.toggle("is-kept", chosen && !state.pianoEnabled);
    });
  }
  pianoStyles.forEach((button) => button.addEventListener("click", () => {
    state.pianoStyle = button.dataset.pianoStyle;
    if (!state.pianoEnabled) players.Piano.set(true);
    paintPiano();
    persistAppState();
  }));

  const drumStyles = [...document.querySelectorAll("[data-drums-style]")];
  function paintDrums() {
    const style = state.drumsStyle === "brushes" ? "brushes" : "sticks";
    drumStyles.forEach((button) => {
      const chosen = button.dataset.drumsStyle === style;
      button.setAttribute("aria-pressed", String(chosen && Boolean(state.drumsEnabled)));
      button.classList.toggle("is-kept", chosen && !state.drumsEnabled);
    });
  }
  drumStyles.forEach((button) => button.addEventListener("click", () => {
    state.drumsStyle = button.dataset.drumsStyle;
    if (!state.drumsEnabled) players.Drums.set(true);
    paintDrums();
    persistAppState();
  }));

  function paintMixer() {
    if (!sounds.length) return;
    matchLevels();
    paintBass();
    paintPiano();
    paintDrums();
  }
  rootLength?.addEventListener("change", () => {
    state.lastRootStyle = rootLength.value;
    els.bassStyle.value = rootLength.value;
    els.bassStyle.dispatchEvent(new Event("change", { bubbles: true }));
  });

  function paintTitle() {
    const title = $("song-button-title").textContent;
    $("song-button").classList.toggle("is-long", title.length > 18);
    paint["form-preset"]();
    paintWhere();
  }

  // While the song plays, its place takes this spot. Stopped, it's the key, which opens a menu.
  function paintKey(live, unsaved) {
    const button = $("key-button");
    const key = getSongKey();
    const canPick = Boolean(key) || !state.songPresetKey; // a song of their own can be given one
    const text = key ? key.name : canPick ? "Set key" : "Chords";
    button.dataset.key = canPick ? "pick" : "";
    button.hidden = live;
    button.parentElement.querySelector(".where").hidden = !live;
    button.querySelector("span").textContent = text;
    button.querySelector(".chev").style.display = canPick ? "" : "none";
    button.querySelector("i").hidden = !unsaved;
    button.title = unsaved ? "Not saved" : "";
    button.setAttribute("aria-label", `${key ? `Key: ${text}. Change key or chords` : canPick ? "Set key, or edit chords" : "Edit chords"}${unsaved ? ". Song not saved" : ""}`);
    window.dispatchEvent(new Event("formclick-key"));
  }

  function paintWhere() {
    const position = getPositionFromBeat(state.activeBeatIndex);
    const live = state.isPlaying || state.resumeBeatIndex !== null;
    const strip = $("beat-strip");
    if (strip.children.length !== state.beatsPerBar) {
      strip.replaceChildren(...Array.from({ length: state.beatsPerBar }, () => document.createElement("span")));
    }
    const now = !live ? -1 : (position.isCountIn ? position.countInBeat : position.beatInBar) - 1;
    [...strip.children].forEach((node, index) => node.classList.toggle("is-now", index === now % state.beatsPerBar));
    const lead = $("where-now");
    const rest = $("where-next");
    lead.parentElement.classList.toggle("is-live", live);
    // Unsaved changes are a dot here so the chart keeps the space.
    paintKey(live, !live && !state.isEditing && !$("unsaved-mark").hidden);
    lead.textContent = !live ? "" : position.isCountIn ? `Count-in ${position.countInBeat}` : `${position.section.label}, bar ${position.barIndex + 1}`;
    rest.textContent = !live ? "" : position.isCountIn ? "" : `Chorus ${position.chorus}, next ${getNextSectionLabel(position)}`;
  }

  const wrap = (name, after) => {
    const base = window[name];
    window[name] = function (...args) {
      const result = base.apply(this, args);
      after();
      return result;
    };
  };
  // The mixer belongs to the player, so changing songs leaves it alone.
  // Until the bass has been used once, a first song still switches it on.
  const keepMixer = (name) => {
    const base = window[name];
    window[name] = function (...args) {
      if (keeping || !sounds.length || !state.initialized) return base.apply(this, args);
      keeping = true;
      const menus = [els.bassStyle, els.bassOctave];
      const before = { on: els.rootEditEnabled.checked, piano: state.pianoEnabled, pianoStyle: state.pianoStyle, drums: state.drumsEnabled, drumsStyle: state.drumsStyle, roots: state.lastRootStyle, values: [...menus, ...sounds.map(({ range }) => range)].map((control) => [control, control.value]) };
      try {
        return base.apply(this, args);
      } finally {
        if (before.on || levels.bassTouched) {
          before.values.forEach(([control, value]) => { control.value = value; });
          els.rootEditEnabled.checked = before.on;
          state.lastRootStyle = before.roots;
        }
        state.pianoEnabled = before.piano;
        state.pianoStyle = before.pianoStyle;
        state.drumsEnabled = before.drums;
        state.drumsStyle = before.drumsStyle;
        keeping = false;
        renderCustomRootLabels();
        renderActiveSummaries();
        persistAppState();
      }
    };
  };
  ["applySongPreset", "clearCurrentSong", "returnToCustom"].forEach(keepMixer);
  const markLongLabels = () => document.querySelectorAll(".section-label").forEach((label) => label.classList.toggle("is-long", label.textContent.length > 2));
  // A bell after the bar number marks each bar where the bell sounds. Marked phrases have their own colours.
  function paintBells() {
    const quiet = els.cueVolume.value === "0";
    state.barCells.forEach((cell, barIndex) => {
      const position = { barIndex, beatInBar: 1, isCountIn: false };
      cell.classList.toggle("has-bell", !quiet && (shouldPlayTopCue(position) || shouldPlayPhraseCue(position)));
    });
  }
  wrap("renderFormGrid", () => { markLongLabels(); paintBells(); });
  follow(els.cueInterval, paintBells);
  follow(els.cueVolume, paintBells);
  follow(els.mapBell, paintBells);
  markLongLabels();
  wrap("syncSavedMark", paintWhere);
  wrap("renderPosition", () => { paintWhere(); followChart(); });
  wrap("setSongPresetDisplay", () => { paintTitle(); paintMixer(); });
  wrap("renderActiveSummaries", paintMixer);
  paintMixer();
  $("time-signature").addEventListener("change", paintWhere);

  // On a phone, only the part that moves with the music stays in view while playing.
  function place() {
    const buttons = document.querySelector(".bar-buttons");
    if (narrow.matches) document.querySelector(".control-layout").prepend(buttons);
    else $("beat-strip").before(buttons);
  }
  // On a phone an open shelf would push the chart being edited off the screen.
  window.addEventListener("formclick-editing", () => {
    const open = folds.find((fold) => fold.getAttribute("aria-expanded") === "true");
    if (phone.matches && state.isEditing && open) open.click();
  });
  phone.addEventListener("change", () => { place(); paintWhere(); });
  window.addEventListener("resize", place);
  window.addEventListener("formclick-songs", () => { paintTitle(); place(); });
  $("start-stop").addEventListener("click", place);

  // ---- The chart follows the song ----
  // The row being played and the next one stay in view, clear of whatever covers the top and bottom of the screen.
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const LET_GO = 6000; // ms. Scroll or tap something while it plays, and the chart waits this long before it follows again
  let handsOn = -Infinity;
  ["wheel", "touchmove", "pointerdown"].forEach((kind) => window.addEventListener(kind, () => { if (state.isPlaying) handsOn = performance.now(); }, { passive: true }));

  function clearSpace() {
    const row = document.querySelector(".trade-row");
    const band = document.querySelector(".status-band").getBoundingClientRect();
    const sticks = row && getComputedStyle(row).position === "sticky" && row.offsetHeight;
    const covers = [".pads", ".tour-card"].map((name) => document.querySelector(name)?.getBoundingClientRect()).filter((box) => box && box.height && box.width > window.innerWidth / 2);
    return { top: Math.max(0, band.top) + band.height + (sticks || 0) + 8, bottom: Math.min(window.innerHeight, ...covers.map((box) => box.top)) - 8 };
  }

  function followChart() {
    if (!state.isPlaying || state.isEditing || performance.now() - handsOn < LET_GO) return;
    // The tour does its own scrolling while it points at something.
    if (document.querySelector(".tour-layer.is-live:not(.is-waiting, .is-listening)")) return;
    const loop = getActiveLoopRange();
    const now = state.currentBarCell || state.barCells[loop.start]; // during the count-in, where it will start
    if (!now) return;
    const box = now.getBoundingClientRect();
    const last = state.barCells[loop.start + loop.bars - 1] || now;
    const after = state.barCells.slice(Number(now.dataset.barIndex), Number(last.dataset.barIndex) + 1).map((cell) => cell.getBoundingClientRect());
    const next = after.find(({ top }) => top > box.top + 1) || box;
    const { top, bottom } = clearSpace();
    if (box.top >= top - 1 && next.bottom <= bottom + 1) return;
    window.scrollTo({ top: window.scrollY + box.top - top, behavior: calm.matches ? "auto" : "smooth" });
  }
  new ResizeObserver(([{ target }]) => document.body.style.setProperty("--band", `${target.offsetHeight}px`)).observe(document.querySelector(".status-band"));
  $("start-stop").addEventListener("click", () => { handsOn = -Infinity; });

  // ---- The space bar plays and stops, and so does a page-turner pedal that sends one ----
  // Someone moving around with Tab still presses buttons with it.
  let tabbing = false;
  let swallow = false;
  document.addEventListener("pointerdown", () => { tabbing = false; }, true);
  function spaceIsFree(target) {
    if (target.closest?.("input:not([type=range], [type=checkbox]), textarea, [contenteditable]")) return false;
    if (tabbing && target !== $("start-stop") && target.closest?.("button, select, input, summary, a, [tabindex='0']")) return false;
    // Trade settings can stay open while it plays. Anything else in front of the player waits for an answer first.
    if (document.querySelector("dialog[open]:not(.trade-sheet)")) return false;
    const box = $("start-stop").getBoundingClientRect();
    return !document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2)?.closest(".tour-layer");
  }
  document.addEventListener("keydown", (event) => {
    if (event.key === "Tab") tabbing = true;
    if (event.code !== "Space" && event.key !== " ") return;
    if (event.metaKey || event.ctrlKey || event.altKey || event.isComposing || !spaceIsFree(event.target)) return;
    event.preventDefault();
    swallow = true;
    if (!event.repeat) $("start-stop").click();
  });
  // Some browsers press the focused button as the key comes up.
  document.addEventListener("keyup", (event) => {
    if (!swallow || (event.code !== "Space" && event.key !== " ")) return;
    swallow = false;
    event.preventDefault();
  });

  const credits = $("credits");
  $("credits-link").addEventListener("click", () => credits.showModal());
  $("credits-close").addEventListener("click", () => credits.close());
  credits.addEventListener("click", (event) => { if (event.target === credits) credits.close(); });

  paintTitle();
  place();
})();
