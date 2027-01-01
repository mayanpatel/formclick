// The drummer's own kit: teaches the app how each drum and cymbal sounds, remembers it on this device, and names hits while trading.
// kit.js does the comparing and kit-view.js draws the kit. Loaded after trading.js, which asks for names, and before trade-ui.js, which opens the setup.
const myKit = (() => {
  // plays: the drum in the app's own kit that answers it.
  const DRUMS = [
    { id: "kick", name: "Bass drum", plays: "kick", colour: "low" },
    { id: "snare", name: "Snare", plays: "snare", colour: "mid" },
    { id: "cross", name: "Cross-stick", ask: "Cross-stick on the snare", plays: "cross", colour: "mid" },
    { id: "htom", name: "High tom", plays: "htom", colour: "mid" },
    { id: "mtom", name: "Middle tom", plays: "ltom", colour: "mid", extra: true },
    { id: "ftom", name: "Floor tom", plays: "ltom", colour: "mid" },
    { id: "closed", name: "Hi-hat closed", ask: "Hi-hat, closed, with the stick", plays: "ride", colour: "high" },
    { id: "open", name: "Hi-hat open", ask: "Hi-hat, open", plays: "ride", colour: "high" },
    { id: "foot", name: "Hi-hat foot", ask: "Hi-hat with your foot", plays: "pedal", colour: "high" },
    { id: "ride", name: "Ride", ask: "Ride cymbal", plays: "ride", colour: "high" },
    { id: "bell", name: "Ride bell", ask: "Bell of the ride", plays: "ride", colour: "high" },
    { id: "crash", name: "Crash", plays: "crash", colour: "high" },
    { id: "crash2", name: "Second crash", ask: "Second crash, or any other cymbal", plays: "crash", colour: "high", extra: true }
  ];
  const byId = Object.fromEntries(DRUMS.map((drum) => [drum.id, drum]));
  const HITS = 2;
  const TIME = "ride:time"; // steady time rings all the way through, so it sounds unlike one clean hit and is learned as well
  const TIME_HITS = 12;
  const needs = (key) => (key === TIME ? TIME_HITS : HITS);
  const drumOf = (key) => byId[key.split(":")[0]];

  // ---- What's kept on this device. The Learn my kit page in experiments uses the same place ----
  const store = "formclick-learn-my-kit-v1";
  const fresh = () => ({ have: DRUMS.filter(({ extra }) => !extra).map(({ id }) => id), examples: null });
  let kept = fresh();
  try { Object.assign(kept, JSON.parse(localStorage.getItem(store))); } catch { /* private window */ }
  kept.have = kept.have.filter((id) => byId[id]);
  const keep = () => { try { localStorage.setItem(store, JSON.stringify(kept)); } catch { /* private window */ } };
  let matcher = null;
  const learned = (examples = kept.examples) => kept.have.filter((id) => examples?.[id]?.length);
  function remake() {
    const used = Object.fromEntries(Object.entries(kept.examples || {}).filter(([key]) => kept.have.includes(key.split(":")[0]) && learned().includes(key.split(":")[0])));
    // With fewer than two to choose from, everything would get the same name.
    matcher = learned().length > 1 ? FormClickKit.createMatcher(used, (id) => byId[id].colour === "high") : null;
  }
  remake();

  // ---- Naming hits ----
  // Calls back with { id, name, drum, also, colour } once enough sound has followed a hit. drum and also are in the app's own kit.
  // In steady time a ride can pass for a crash, as both ring. So while playing, a crash has to stand out from the cymbals before it.
  const STANDS_OUT = 4; // dB
  function createNamer(rate, ear = null) {
    const playing = !ear;
    ear ||= FormClickKit.createEar(rate);
    let latest = null;
    let cymbals = []; // how loud the last few were
    const settle = (id, db) => {
      if (!playing || byId[id].colour !== "high") return id;
      const usual = [...cymbals].sort((a, b) => a - b)[cymbals.length >> 1];
      const swell = byId[id].plays === "crash" && cymbals.length >= 4 && db < usual + STANDS_OUT && learned().includes("ride");
      cymbals = [...cymbals, db].slice(-12);
      return swell ? "ride" : id;
    };
    return {
      sound: ear.sound,
      hit: (hit, then) => {
        if (!matcher) return;
        if (hit.replaces && latest && hit.time - latest.time < 0.05) latest.gone = true;
        const mine = latest = { time: hit.time, gone: false };
        const sample = ear.sampleOf(hit.time);
        ear.after(hit.time, FormClickKit.NEEDS + 0.01, () => {
          const found = mine.gone ? null : matcher?.(ear.describe(sample));
          if (!found) return;
          const id = settle(found.drum, hit.db);
          const { name, plays, colour } = byId[id];
          then({ id, name, drum: plays, also: found.also ? byId[found.also].plays : undefined, with: found.also, colour });
        });
      }
    };
  }

  // ---- The setup ----
  const listeners = new Set();
  let dialog = null;
  let step = "choose"; // choose, learn, try or free
  let audio = null;
  let mic = null;
  let opening = 0;
  let ear = null;
  let namer = null;
  let job = null; // { list, at, hits, after, loudest, examples, waiting }
  let picture = null;
  let picked = null; // the piece of the kit being asked about
  let landed = []; // in Play freely: { time, ids, hard }
  const $ = (name) => dialog.querySelector(`[data-part="${name}"]`);

  function build() {
    dialog = document.createElement("dialog");
    dialog.className = "kit-sheet";
    dialog.setAttribute("aria-labelledby", "kit-title");
    dialog.innerHTML = `<div class="kit-top"><p class="kit-step" data-part="step"></p><h2 id="kit-title" data-part="title" aria-live="polite"></h2><p class="kit-say" data-part="say"></p></div>
      <div class="kit-view" data-part="view"></div>
      <div class="kit-rest"><div class="kit-dots" data-part="dots" aria-hidden="true"></div>
        <div class="kit-heard" data-part="heard"><div><span>Just heard</span><b data-part="last"></b></div><button type="button" class="kit-turn" data-part="turn"></button></div>
        <div class="kit-again" data-part="again" role="group"><div><span data-part="which"></span><button type="button" class="kit-quiet" data-part="cancel">Cancel</button></div><div data-part="sounds"></div></div>
        <div class="kit-level" data-part="level" aria-hidden="true"><i></i></div>
        <p class="trouble" data-part="trouble" role="status" hidden></p><div class="kit-drums" data-part="drums" role="group" aria-label="Your drums"></div><div class="kit-buttons" data-part="buttons"></div></div>
      <div class="kit-lines"><canvas data-part="lines" role="img" aria-label="Each hit, on the line of the drum it heard"></canvas><p>It can hear a cymbal with a drum, but two drums together count as one.</p></div>`;
    $("drums").append(...DRUMS.map(({ id, name }) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = name;
      button.dataset.drum = id;
      button.addEventListener("click", () => {
        kept.have = DRUMS.map((drum) => drum.id).filter((each) => (each === id ? !kept.have.includes(id) : kept.have.includes(each)));
        paint();
      });
      return button;
    }));
    $("turn").addEventListener("click", () => { kept.view = kept.view === "above" ? "stool" : "above"; keep(); drawKit(); });
    $("cancel").addEventListener("click", () => { const piece = picked; pick(null); dialog.querySelector(`[data-tap="${piece}"]`)?.focus(); });
    window.addEventListener("resize", () => { if (dialog.open && step === "free" && !mic) drawLines(); });
    dialog.addEventListener("close", closed);
    dialog.addEventListener("click", (event) => { if (event.target === dialog) dialog.close(); });
    document.addEventListener("visibilitychange", () => { if (document.hidden && dialog.open) dialog.close(); });
    document.body.append(dialog);
  }
  function open() {
    if (!dialog) build();
    if (state.isPlaying) stopMetronome();
    window.FormClickLastTurn?.stop?.();
    say("");
    dialog.showModal();
    if (matcher) tryIt(); else choose();
  }
  function closed() {
    opening += 1;
    job = null;
    hush();
    remake();
    keep();
    listeners.forEach((listener) => listener());
  }
  const say = (text) => { $("trouble").textContent = text; $("trouble").hidden = !text; };

  function show(next, title, text, count, buttons) {
    step = next;
    dialog.dataset.step = next;
    $("step").textContent = count;
    $("title").textContent = title;
    $("say").textContent = text;
    $("buttons").replaceChildren(...buttons.filter(Boolean).map(([name, press, kind]) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = name;
      if (kind) button.className = kind;
      button.addEventListener("click", press);
      return button;
    }));
    paint();
  }
  function paint() {
    const known = learned(job?.examples || kept.examples);
    dialog.querySelectorAll("[data-drum]").forEach((button) => {
      const { drum: id } = button.dataset;
      const has = kept.have.includes(id);
      button.hidden = step !== "choose" && !has;
      button.disabled = step !== "choose";
      if (step === "choose") button.setAttribute("aria-pressed", String(has)); else button.removeAttribute("aria-pressed");
      button.classList.toggle("known", known.includes(id));
      button.classList.toggle("asked", Boolean(job) && drumOf(job.list[job.at])?.id === id);
    });
    const main = dialog.querySelector(".kit-main");
    if (step === "choose" && main) {
      main.textContent = !learned().length ? "Start" : missing().length ? `Learn ${missing().length} more` : "Done";
      main.disabled = kept.have.length < 2;
    }
  }
  // ---- The picture of the kit ----
  function drawKit() {
    const above = kept.view === "above";
    picture = FormClickKitView.picture({ view: above ? "above" : "stool", have: kept.have, known: learned(), tap: step === "try" ? pick : null });
    $("view").replaceChildren(picture.node);
    $("turn").textContent = above ? "From the stool" : "From above";
    $("turn").setAttribute("aria-label", above ? "See the kit from the drum stool" : "See the kit from above");
    pick(null);
  }
  // Asks which of its sounds to learn again.
  function pick(piece) {
    picked = piece === picked ? null : piece;
    picture.pick(picked);
    $("heard").hidden = Boolean(picked);
    $("again").hidden = !picked;
    if (!picked) return;
    const { name, sounds } = FormClickKitView.PIECES[picked];
    const mine = sounds.filter((id) => kept.have.includes(id));
    $("which").textContent = mine.some((id) => learned().includes(id)) ? `${name} wrong? Learn it again` : `${name} isn't learned yet`;
    $("again").setAttribute("aria-label", $("which").textContent);
    $("sounds").replaceChildren(...mine.map((id) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = byId[id].name.replace(/^Hi-hat ./, (start) => start.at(-1).toUpperCase());
      button.addEventListener("click", () => learn(keysFor([id])));
      return button;
    }));
    $("sounds").firstChild.focus();
  }
  const drawLines = () => FormClickKitView.drawLines($("lines"), DRUMS.filter(({ id }) => learned().includes(id)).reverse(), landed, audio ? audio.currentTime : landed.stoppedAt || 0);

  const missing = () => kept.have.filter((id) => !kept.examples?.[id]?.length);
  // The ride is asked for twice: as single hits, then in time.
  const keysFor = (ids) => ids.flatMap((id) => (id === "ride" ? [id, TIME] : [id]));

  function choose() {
    hush();
    show("choose", "Learn my kit", "Hit each drum twice when it asks, and the band will know which one you played. It takes about a minute, and stays on this device.", "Which of these do you have?",
      [["Start", () => { const more = missing(); if (more.length) learn(keysFor(more)); else { remake(); keep(); tryIt(); } }, "kit-main"], ["Close", () => dialog.close()]]);
  }
  async function learn(list) {
    if (!(await listen())) return;
    job = { list, at: 0, hits: 0, after: ear.now() + 0.4, loudest: -60, examples: { ...kept.examples }, waiting: [] };
    list.forEach((key) => { delete job.examples[key]; });
    ask();
  }
  function ask() {
    const key = job.list[job.at];
    if (!key) { finish(); return; }
    const { name, ask: words = name } = drumOf(key);
    const first = job.at === 0 && !job.hits;
    show("learn", key === TIME ? "Play time on the ride" : words, key === TIME ? "Ding, ding-a-ding, only the ride, until it moves on." : job.hits ? "Now one softer hit." : `One normal hit, then let it ring.${first ? " Try not to talk." : ""}`,
      job.list.length > 1 ? `${job.at + 1} of ${job.list.length}` : "", [["Go back", back], ["Skip", skip], ["Stop", stop]]);
    $("buttons").firstChild.disabled = first;
    $("dots").replaceChildren(...Array.from({ length: needs(key) }, (_, index) => { const dot = document.createElement("i"); dot.className = index < job.hits ? "on" : ""; return dot; }));
  }
  function take(hit) {
    const key = job.list[job.at];
    (job.examples[key] ||= []).push(ear.describe(hit.sample).print.map((value) => Math.round(value * 1000) / 1000));
    job.hits += 1;
    if (job.hits >= needs(key)) { job.at += 1; job.hits = 0; if (key === TIME) job.after = hit.time + 1; }
    ask();
  }
  function again(at) {
    job.at = at;
    job.hits = 0;
    delete job.examples[job.list[at]];
    job.waiting = [];
    job.after = ear.now() + 0.4;
    ask();
  }
  const back = () => again(job.hits ? job.at : Math.max(0, job.at - 1));
  function skip() {
    const key = job.list[job.at];
    if (kept.examples?.[key]) job.examples[key] = kept.examples[key]; else delete job.examples[key]; // what was known before stays
    job.at += 1;
    job.hits = 0;
    job.waiting = [];
    job.after = ear.now() + 0.4;
    ask();
  }
  function stop() { job = null; if (matcher) tryIt(); else choose(); }
  function finish() {
    const { examples } = job;
    job = null;
    if (learned(examples).length < 2) { choose(); say("It needs at least two drums to tell apart."); return; }
    kept.examples = examples;
    remake();
    keep();
    listeners.forEach((listener) => listener());
    tryIt();
  }
  async function tryIt() {
    show("try", "Your kit is saved", "Play anything. Each drum lights up when it's heard. If one is wrong, tap it.", "",
      [["Done", () => dialog.close(), "kit-main"], ["Play freely", playFreely], ["Change drums", choose, "kit-quiet"], ["Forget my kit", forget, "kit-quiet"]]);
    $("last").textContent = "Nothing yet";
    drawKit();
    await listen();
  }
  // Each hit also lands on the line of the drum it was heard as.
  async function playFreely() {
    landed = [];
    show("free", "Play freely", "Each hit lights its drum and lands on its line.", "", [["Stop", rest, "kit-main"], ["Back to my kit", tryIt]]);
    $("last").textContent = "Nothing yet";
    drawKit();
    drawLines();
    dialog.scrollTop = 0;
    if (!(await listen())) { if (step === "free" && dialog.open) offerListen(); return; }
    const scroll = () => { if (step !== "free" || !mic) return; drawLines(); requestAnimationFrame(scroll); };
    scroll();
  }
  function offerListen() {
    const button = $("buttons").firstChild;
    const again = button.cloneNode();
    again.textContent = "Listen";
    again.addEventListener("click", playFreely);
    button.replaceWith(again);
    again.focus();
  }
  function rest() {
    landed.stoppedAt = audio?.currentTime;
    hush();
    drawLines();
    offerListen();
  }
  function forget() {
    kept = { ...fresh(), have: kept.have, view: kept.view };
    remake();
    keep();
    choose();
  }

  function onHit(hit) {
    if (step === "try" || step === "free") {
      namer.hit(hit, ({ id, with: cymbal }) => {
        if (step !== "try" && step !== "free") return;
        const ids = cymbal ? [id, cymbal] : [id];
        ids.forEach((each) => picture.light(each, hit.level));
        $("last").textContent = ids.map((each, index) => (index ? byId[each].name.toLowerCase() : byId[each].name)).join(" + ");
        if (step === "free") landed = [...landed, { time: hit.time, ids, hard: hit.level }].slice(-200);
      });
      return;
    }
    if (!job) return;
    const heard = { ...hit, sample: ear.sampleOf(hit.time) };
    if (job.list[job.at] === TIME) {
      ear.after(hit.time, FormClickKit.NEEDS + 0.01, () => {
        if (job?.list[job.at] !== TIME || hit.time < job.after || hit.db < job.loudest - 30) return;
        job.after = hit.time + 0.08;
        take(heard);
      });
      return;
    }
    // One hit can set off a few sounds, such as the pedal and then the drum. The loudest within a quarter of a second is the hit.
    job.waiting.push(heard);
    ear.after(hit.time, 0.3, () => {
      if (!job?.waiting.includes(heard)) return;
      // Skips the last hit still ringing, and noises far below any real hit.
      const near = job.waiting.filter((each) => each.time < hit.time + 0.25 && each.time >= job.after && each.db >= Math.max(-50, job.loudest - 30) && ear.isFresh(each.sample));
      if (!near.length) { job.waiting = job.waiting.filter((each) => each !== heard); return; }
      const best = near.reduce((most, each) => (each.db > most.db + 1 ? each : most));
      job.waiting = [];
      job.after = hit.time + 0.55;
      job.loudest = Math.max(job.loudest, best.db);
      take(best);
    });
  }

  const TROUBLE = {
    MicrophoneDenied: "The microphone wasn't allowed. Allow it for this site in your browser settings, then try again.",
    MicrophoneNotFound: "No microphone was found. Plug one in, then try again.",
    MicrophoneBusy: "Another app is using the microphone. Close it, then try again.",
    MicrophoneUnsupported: "This browser can't use the microphone here."
  };
  async function listen() {
    say("");
    if (mic) return true;
    const mine = ++opening;
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    audio.resume().catch(() => {});
    ear = FormClickKit.createEar(audio.sampleRate);
    namer = createNamer(audio.sampleRate, ear);
    try {
      const opened = await FormClickListening.openMicrophone(audio, {
        onOnset: onHit, onSound: ear.sound,
        onLevel: (value) => { $("level").firstChild.style.transform = `scaleX(${Math.min(1, Math.sqrt(value * 2)).toFixed(3)})`; },
        onEnded: () => { mic = null; job = null; choose(); say("The microphone stopped. Press the gold button to carry on."); }
      });
      if (mine !== opening) { opened.stop(); return false; }
      mic = opened;
      return true;
    } catch (error) {
      if (mine !== opening) return false;
      say(TROUBLE[error.name] || "The microphone didn't start. Close this and try again.");
      return false;
    }
  }
  function hush() {
    mic?.stop();
    mic = null;
    audio?.close().catch(() => {});
    audio = null;
    $("level").firstChild.style.transform = "";
  }

  return { open, createNamer, has: () => Boolean(matcher), count: () => learned().length, drums: () => (matcher ? learned().map((id) => ({ id, name: byId[id].name })) : []), listen: (listener) => listeners.add(listener) };
})();
