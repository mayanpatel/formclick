{
  const $ = (id) => document.getElementById(id);
  const dialog = $("library");
  const view = { tab: "all", limit: 60, message: "", confirmRemove: false, deleting: "" };
  const tabs = [["all", "All"], ["built", "Built in"], ["imported", "Imported"], ["mine", "My songs"]];
  const fold = (text) => String(text || "").normalize("NFD").replace(/[\u0300-\u036f'’".]/g, "").toLowerCase().replace(/[^a-z0-9#]+/g, " ").trim();
  const sortKey = (title) => fold(title).replace(/^(the|a) /, "");
  const el = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  let index = [];

  function buildIndex() {
    const local = getLocalSongs();
    index = Object.entries(songPresets).map(([key, song]) => {
      const group = local[key] ? "mine" : importedSongs.songs[key] ? "imported" : "built";
      const bars = song.roots.length;
      const form = song.formKey && builtInFormKeys.includes(song.displayFormKey || song.formKey) ? forms[song.displayFormKey || song.formKey].name : `${bars} bars`;
      return { key, song, group, form, sort: sortKey(song.title), titleText: fold(song.title), text: fold(`${song.title} ${song.composer || ""}`) };
    }).sort((a, b) => a.sort.localeCompare(b.sort) || a.group.localeCompare(b.group));
  }

  function matches() {
    const query = fold($("library-search").value);
    const words = query.split(" ").filter(Boolean);
    const found = index.filter((item) => words.every((word) => item.text.includes(word)));
    if (query) {
      const rank = (item) => (item.sort.startsWith(query) || item.titleText.startsWith(query) ? 0 : item.titleText.includes(query) ? 1 : 2);
      found.sort((a, b) => rank(a) - rank(b));
    }
    return found;
  }

  function button(text, action, className = "secondary-button") {
    const node = el("button", className, text);
    node.type = "button";
    node.addEventListener("click", action);
    return node;
  }

  // On a short screen the whole window scrolls, not only the list.
  function toTop() {
    $("library-list").scrollTop = 0;
    dialog.scrollTop = 0;
  }

  function renderRow(item) {
    const row = button("", () => {
      applySongPreset(item.key);
      dialog.close();
    }, "library-row");
    if (item.key === state.songPresetKey) row.setAttribute("aria-current", "true");
    const words = el("span", "library-words");
    words.append(el("strong", "", item.song.title), el("span", "", [item.song.composer, item.song.key, item.form].filter(Boolean).join(" · ")));
    row.append(words);
    if (item.group === "mine") {
      const tag = el("span", "library-tag is-mine");
      tag.innerHTML = '<svg aria-hidden="true" width="13" height="13" viewBox="0 0 16 16" fill="currentColor"><path d="M8 1.2l2 4.3 4.7.6-3.5 3.2.9 4.6L8 11.6l-4.1 2.3.9-4.6L1.3 6.1 6 5.500z"></path></svg>';
      tag.append("My song");
      row.append(tag);
      return renderOwn(item, row);
    } else if (item.group === "imported") row.append(el("span", "library-tag", "Imported"));
    else if (!item.song.roots.some(Boolean)) row.append(el("span", "library-tag is-form", "Form only"));
    return row;
  }

  // Your own songs can be deleted, and it asks first.
  function renderOwn(item, row) {
    const own = el("div", "library-own");
    const again = (deleting, focus) => () => {
      view.deleting = deleting;
      render();
      document.querySelector(focus)?.focus({ preventScroll: true });
    };
    if (view.deleting === item.key) {
      const sure = button("Delete", () => {
        deleteLocalSong(item.key);
        buildIndex();
        again("", "#library-list")();
      }, "secondary-button danger-button");
      const keep = button("Keep", again("", "#library-list"));
      keep.id = "library-keep";
      own.classList.add("is-asking");
      own.append(el("span", "library-ask", `Delete ${item.song.title}?`), sure, keep);
      return own;
    }
    const bin = button("", again(item.key, "#library-keep"), "library-bin");
    bin.setAttribute("aria-label", `Delete ${item.song.title}`);
    bin.innerHTML = '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3.500 5.500h13M8 5.500V3.500h4v2M5.500 5.500l.7 11h7.600l.7-11M8.500 8.500v5M11.500 8.500v5"/></svg>';
    own.append(row, bin);
    return own;
  }

  // The song on screen, above the list, with a way to save it.
  function renderNow() {
    const unsaved = hasUnsavedChanges();
    const words = el("span", "library-words");
    words.append(el("span", "", "On screen"), el("strong", "", $("song-button-title").textContent));
    const save = button(els.openSave.textContent, () => { dialog.close(); openSaveDialog(); });
    save.id = "library-save";
    $("library-now").replaceChildren(words, ...(unsaved ? [el("span", "unsaved-mark", "Not saved")] : []), save);
  }

  // Always first in the list: no song, so the form, roots and tempo are the player's own.
  function renderCustomRow() {
    const row = button("", () => {
      if (songPresets[state.songPresetKey]) returnToCustom();
      dialog.close();
      if (!Object.keys(getCurrentFormCustomRoots()).length) window.dispatchEvent(new Event("formclick-new-song"));
    }, "library-row");
    if (!songPresets[state.songPresetKey]) row.setAttribute("aria-current", "true");
    const words = el("span", "library-words");
    words.append(el("strong", "", "Custom"), el("span", "", "Write your own: pick a key, then add chords"));
    row.append(words);
    return row;
  }

  function render() {
    renderNow();
    const found = matches();
    const count = (tab) => (tab === "all" ? found.length : found.filter((item) => item.group === tab).length);
    $("library-tabs").replaceChildren(...tabs.map(([tab, name]) => {
      const node = button(`${name} ${count(tab).toLocaleString("en-GB")}`, () => { view.tab = tab; view.limit = 60; render(); toTop(); }, "library-tab");
      node.setAttribute("aria-pressed", String(view.tab === tab));
      return node;
    }));

    const shown = view.tab === "all" ? found : found.filter((item) => item.group === view.tab);
    const list = $("library-list");
    const customRow = view.tab !== "imported" && !fold($("library-search").value) ? [renderCustomRow()] : [];
    list.replaceChildren(...customRow, ...shown.slice(0, view.limit).map(renderRow));
    if (shown.length > view.limit) {
      list.append(button(`Show more (${(shown.length - view.limit).toLocaleString("en-GB")} left)`, () => { view.limit += 100; render(); }, "secondary-button library-more"));
    }
    if (!shown.length) {
      const searching = $("library-search").value.trim();
      const text = searching ? `No songs match “${searching}”.`
        : view.tab === "mine" ? "Songs you save appear here."
          : "No imported songs yet. Choose your chart file below to add them.";
      list.append(el("p", "library-empty", text));
    }
    renderImport();
  }

  const formatButton = () => button("File format", () => $("format-dialog").showModal(), "text-button");

  function renderImport() {
    const total = Object.keys(importedSongs.songs).length;
    const words = el("div", "import-words");
    const actions = el("div", "import-actions");
    if (total) {
      words.append(el("strong", "", `${total.toLocaleString("en-GB")} imported song${total === 1 ? "" : "s"}`), el("span", "", view.message || (Object.values(importedSongs.songs)[0].chords ? `From ${importedSongs.fileName}. Kept on this device only.` : "Import the file again to add full chords for walking bass.")));
      if (view.confirmRemove) {
        actions.append(
          button("Remove imported songs", () => { saveImport({ fileName: "", songs: {}, skipped: [] }); view.confirmRemove = false; view.message = ""; view.tab = "all"; render(); }, "secondary-button danger-button"),
          button("Keep", () => { view.confirmRemove = false; render(); }));
      } else {
        actions.append(formatButton(), button("Replace file", () => $("library-file").click()), button("Remove", () => { view.confirmRemove = true; render(); }));
      }
    } else {
      words.append(el("strong", "", "Import songs"), el("span", "", view.message || "Choose a chart file, such as JazzStandards.json. It stays on this device."));
      actions.append(button("Choose file", () => $("library-file").click(), "secondary-button is-main"), formatButton());
    }
    $("library-import").replaceChildren(words, actions);
  }

  function saveImport(next) {
    const previous = songPresets[state.songPresetKey];
    importedSongs = next;
    const stored = writeStorage(storageKeys.imported, window.FormClickLibrary.pack(next));
    keepSongShifts(Object.fromEntries(Object.keys(next.songs).map((songKey) => [songKey, 0]))); // a new file's songs come in their own keys
    refreshSongPresetMap();
    if (previous && !songPresets[state.songPresetKey]) clearCurrentSong();
    buildIndex();
    return stored;
  }

  function runImport(data, fileName) {
    try {
      const { songs, skipped } = window.FormClickLibrary.convertFile(data);
      const stored = saveImport({ fileName, songs, skipped });
      const added = Object.keys(songs).length.toLocaleString("en-GB");
      view.message = `Added ${added} from ${fileName}.${skipped.length ? ` ${skipped.length} couldn't be read, including ${skipped.slice(0, 2).join(" and ")}.` : ""}${stored ? "" : " There wasn't room to keep them after you close this page."}`;
      view.tab = "imported";
      view.limit = 60;
      $("library-search").value = "";
    } catch (error) {
      view.message = "That file couldn't be read as songs. File format shows what it needs.";
    }
    render();
  }

  $("library-file").addEventListener("change", async (event) => {
    const file = event.target.files[0];
    event.target.value = "";
    if (!file) return;
    let data = null;
    try { data = JSON.parse((await file.text()).replace(/^\uFEFF/, "")); } catch (error) { /* reported by runImport */ }
    runImport(data, file.name);
  });
  $("library-search").addEventListener("input", () => { view.limit = 60; render(); toTop(); });
  $("library-search").addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault(); // or the same key press reopens the list from the song button
      document.querySelector("#library-list .library-row")?.click();
    }
  });
  $("format-example").textContent = window.FormClickLibrary.example;
  $("format-close").addEventListener("click", () => $("format-dialog").close());
  $("format-dialog").addEventListener("click", (event) => { if (event.target === event.currentTarget) event.currentTarget.close(); });
  $("format-copy").addEventListener("click", async () => {
    let copied = false;
    try { await navigator.clipboard.writeText(window.FormClickLibrary.example); copied = true; } catch (error) { /* copying is blocked here */ }
    if (!copied) window.getSelection().selectAllChildren($("format-example"));
    $("format-copy").textContent = copied ? "Copied" : "Selected";
    window.setTimeout(() => { $("format-copy").textContent = "Copy example"; }, 2000);
  });
  $("library-close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => { if (event.target === dialog) dialog.close(); });
  document.querySelectorAll("[data-open-library]").forEach((node) => node.addEventListener("click", () => {
    $("library-search").value = "";
    Object.assign(view, { tab: "all", limit: 60, message: "", confirmRemove: false, deleting: "" });
    buildIndex();
    render();
    dialog.showModal();
    dialog.scrollTop = 0;
    $("library-list").focus({ preventScroll: true });
  }));
}
