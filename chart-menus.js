// Two small menus: the key beside the song's name, and the one that opens when a bar is held. It sits on top of app.js and player.js.
(() => {
  const keys = window.FormClickKeys;
  const button = document.querySelector("#key-button");
  const pencil = '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M2.5 13.5 3.2 10 11 2.200l2.8 2.8L6 12.800z"/></svg>';
  const arrow = '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3 2.500 6.500 6 10M2.500 6.500H10a3.500 3.500 0 0 1 0 7H7"/></svg>';
  const phraseIcon = '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M2.500 4v8M13.500 4v8M2.500 8h11"/></svg>';

  let shown = null; // { menu, anchor }
  function makeMenu(name, html) {
    const menu = document.createElement("div");
    menu.className = "chart-menu";
    menu.id = name;
    menu.hidden = true;
    menu.setAttribute("role", "dialog");
    menu.innerHTML = html;
    document.body.append(menu);
    return menu;
  }
  function place() {
    if (!shown) return;
    const { menu, anchor } = shown;
    const at = anchor.getBoundingClientRect();
    const below = at.bottom + 6;
    const fits = below + menu.offsetHeight + 12 <= window.innerHeight;
    const above = at.top - 6 - menu.offsetHeight;
    menu.style.left = `${Math.max(12, Math.min(at.left, document.documentElement.clientWidth - menu.offsetWidth - 12))}px`;
    menu.style.top = `${fits || above < 12 ? Math.max(12, Math.min(below, window.innerHeight - menu.offsetHeight - 12)) : above}px`;
  }
  function open(menu, anchor, focus) {
    close();
    shown = { menu, anchor };
    menu.hidden = false;
    anchor.classList.add("has-menu");
    if (anchor === button) button.setAttribute("aria-expanded", "true");
    place();
    focus.focus({ preventScroll: true });
  }
  function close(refocus = false) {
    if (!shown) return;
    const { menu, anchor } = shown;
    shown = null;
    menu.hidden = true;
    anchor.classList.remove("has-menu");
    button.setAttribute("aria-expanded", "false");
    if (refocus && anchor === button && !button.hidden) button.focus({ preventScroll: true });
  }
  document.addEventListener("pointerdown", (event) => {
    if (shown && !shown.menu.contains(event.target) && !(shown.anchor === button && button.contains(event.target))) close();
  }, true);
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !shown) return;
    event.stopPropagation();
    close(true);
  }, true);
  document.addEventListener("focusin", (event) => {
    if (shown && !shown.menu.contains(event.target) && event.target !== shown.anchor) close();
  });
  window.addEventListener("resize", place);
  window.addEventListener("scroll", place, { passive: true });

  // ---- The key ----
  const keyMenu = makeMenu("key-menu", `<p class="key-ask" hidden>What key is it in?</p><button class="menu-row key-back" type="button"></button><div class="key-mode menu-pick" role="group" aria-label="Major or minor"><button type="button" data-mode="major">Major</button><button type="button" data-mode="minor">Minor</button></div><div class="key-grid" role="group" aria-label="Keys"></div><hr><div class="key-reads"><p id="reads-title">Show chords for</p><div class="menu-pick" role="group" aria-labelledby="reads-title"><button type="button" data-reads="C">Concert</button><button type="button" data-reads="Bb">Bb</button><button type="button" data-reads="Eb">Eb</button></div><p class="reads-help"></p></div><button class="menu-row key-edit" type="button">${pencil}<b></b></button>`);
  keyMenu.setAttribute("aria-label", "Key");
  const back = keyMenu.querySelector(".key-back");
  const grid = keyMenu.querySelector(".key-grid");
  const ask = keyMenu.querySelector(".key-ask");
  const modes = keyMenu.querySelector(".key-mode");
  const reading = keyMenu.querySelector(".key-reads");
  let asking = false; // a new song, which goes on to its chords once it has a key
  let minor = false;
  const pick = (by) => { setSongKey(by); close(true); };
  function pickOwn(name) {
    const isNew = asking;
    setCustomKey(name);
    close(true);
    if (isNew) startChords();
  }
  function startChords() {
    editChords();
    openBarEditor(0, { follow: true });
  }

  function paintReads() {
    const { from, to } = getReadingKey();
    reading.hidden = asking;
    reading.querySelectorAll("[data-reads]").forEach((item) => item.setAttribute("aria-pressed", String(item.dataset.reads === state.reads)));
    reading.querySelector(".reads-help").textContent = state.reads === "C" ? "Bb is for trumpet and tenor sax, Eb for alto sax."
      : from.name ? `You read ${to.name}. The band plays ${from.name}.` : "The band still sounds the same.";
  }

  function paintKeys() {
    const own = !state.songPresetKey;
    ask.hidden = !asking;
    back.hidden = own;
    modes.hidden = !own;
    keyMenu.querySelector(".key-edit b").textContent = asking ? "Skip, just add chords" : "Edit chords";
    paintReads();
    if (own) { paintOwnKeys(); return; }
    const original = keys.readKey(originalSongs[state.songPresetKey].key);
    const by = songShifts[state.songPresetKey] || 0;
    back.disabled = !by;
    back.innerHTML = `${by ? `${arrow}Back to original key` : "Original key"}<span></span>`;
    back.lastElementChild.textContent = original.name;
    grid.replaceChildren(...keys.choices(original).map((choice) => {
      const item = document.createElement("button");
      item.type = "button";
      item.textContent = choice.key.tonic + (original.minor ? "m" : "");
      item.setAttribute("aria-label", choice.key.name + (choice.by ? "" : ", original key"));
      item.setAttribute("aria-pressed", String(choice.by === by));
      item.classList.toggle("is-original", !choice.by);
      item.addEventListener("click", () => pick(choice.by));
      return item;
    }));
  }
  // A song of their own has no first key to go back to, and can be major or minor.
  function paintOwnKeys() {
    const now = getSongKey();
    modes.querySelectorAll("button").forEach((item) => item.setAttribute("aria-pressed", String((item.dataset.mode === "minor") === minor)));
    grid.replaceChildren(...keys.choices({ tonic: "C", minor, name: minor ? "C minor" : "C major" }).map(({ key }) => {
      const item = document.createElement("button");
      item.type = "button";
      item.textContent = key.tonic + (minor ? "m" : "");
      item.setAttribute("aria-label", key.name);
      item.setAttribute("aria-pressed", String(now?.name === key.name));
      item.addEventListener("click", () => pickOwn(key.name));
      return item;
    }));
  }
  modes.querySelectorAll("button").forEach((item) => item.addEventListener("click", () => {
    minor = item.dataset.mode === "minor";
    paintOwnKeys();
  }));
  reading.querySelectorAll("[data-reads]").forEach((item) => item.addEventListener("click", () => {
    setReads(item.dataset.reads);
    paintReads();
    place();
  }));
  function openKeys(isNew = false) {
    asking = isNew;
    minor = Boolean(getSongKey()?.minor);
    paintKeys();
    open(keyMenu, button, grid.querySelector('[aria-pressed="true"]') || grid.firstElementChild);
  }
  window.addEventListener("formclick-new-song", () => {
    if (document.body.classList.contains("tour-on")) return;
    if (state.isPlaying) stopMetronome(); // there's nothing to play yet
    openKeys(true);
  });
  function editChords() {
    close();
    setEditing(true, "chords");
    bringEditorUp();
  }
  function bringEditorUp() {
    const top = els.editHead.getBoundingClientRect().top - document.querySelector(".status-band").getBoundingClientRect().bottom;
    if (top < 0 || els.editBar.getBoundingClientRect().bottom > window.innerHeight) els.editHead.scrollIntoView({ block: "center" });
  }
  button.addEventListener("click", () => {
    if (!button.dataset.key) { editChords(); return; } // a saved song without a key has only its chords to change
    if (shown?.menu === keyMenu) { close(true); return; }
    openKeys();
  });
  back.addEventListener("click", () => pick(0));
  keyMenu.querySelector(".key-edit").addEventListener("click", () => (asking ? startChords() : editChords()));

  // ---- Phrases, from the Bell ----
  els.editPhrases.addEventListener("click", () => { setEditing(true, "cues"); bringEditorUp(); });
  els.cueInterval.addEventListener("change", () => {
    // Picking the phrase bell with nothing marked goes straight to marking. Until then, the bell stays as it was.
    if (state.useMap && !getCuePhrases().length && els.cueInterval.value !== "map") {
      setEditing(true, "cues");
      bringEditorUp();
    }
  });

  // ---- Hold a bar ----
  const HOLD = 450; // ms
  const barMenu = makeMenu("bar-menu", `<p></p><button class="menu-row bar-chord" type="button">${pencil}<b></b></button><button class="menu-row bar-phrase" type="button">${phraseIcon}<b></b></button>`);
  let held = null;
  let heldBar = 0;
  let swallow = false; // the click that comes when the finger lifts
  const letGo = () => { window.clearTimeout(held?.timer); held = null; };
  function openBar(cell) {
    letGo();
    if (state.isEditing || document.body.classList.contains("tour-on")) return;
    heldBar = Number(cell.dataset.barIndex);
    barMenu.setAttribute("aria-label", `Bar ${heldBar + 1}`);
    barMenu.querySelector("p").textContent = `Bar ${heldBar + 1}`;
    barMenu.querySelector(".bar-chord b").textContent = getBarSlots(heldBar).some(Boolean) ? "Change chord" : "Add a chord";
    barMenu.querySelector(".bar-phrase b").textContent = getPhrasesInBar(heldBar).length ? "Change phrase" : "Start a phrase here";
    open(barMenu, cell, barMenu.querySelector(".bar-chord"));
  }
  els.formGrid.addEventListener("pointerdown", (event) => {
    swallow = false;
    letGo();
    const cell = event.target.closest(".bar-cell");
    if (!cell || state.isEditing || event.button || !event.isPrimary) return;
    held = { x: event.clientX, y: event.clientY, timer: window.setTimeout(() => { swallow = true; openBar(cell); }, HOLD) };
  });
  window.addEventListener("pointermove", (event) => {
    if (held && Math.hypot(event.clientX - held.x, event.clientY - held.y) > 10) letGo();
  }, { passive: true });
  ["pointerup", "pointercancel", "blur"].forEach((kind) => window.addEventListener(kind, letGo));
  window.addEventListener("scroll", letGo, { passive: true });
  els.formGrid.addEventListener("click", (event) => {
    if (!swallow) return;
    swallow = false;
    event.stopPropagation();
  }, true);
  // A right click does the same. Android sends one for a held finger, where the browser's own menu would cover this one.
  els.formGrid.addEventListener("contextmenu", (event) => {
    const cell = event.target.closest(".bar-cell");
    if (!cell || state.isEditing) return;
    event.preventDefault();
    if (shown?.menu !== barMenu) openBar(cell);
  });
  barMenu.querySelector(".bar-chord").addEventListener("click", () => {
    close();
    setEditing(true, "chords");
    openBarEditor(heldBar, { follow: true });
  });
  barMenu.querySelector(".bar-phrase").addEventListener("click", () => {
    close();
    setEditing(true, "cues");
    tapCueBar(heldBar);
  });
  // The song, its key or the form under the menu has changed.
  window.addEventListener("formclick-key", () => { if (button.hidden || shown?.menu === barMenu) close(); });
})();
