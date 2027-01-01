// The Rhythm trainer, opened by the button next to Trade: plays a click, listens through the microphone, and shows how close each hit was.
// trainer-timing.js does the matching and the report. It lives in a shadow root, so its names and styles can't touch the rest of the app's.
const rhythmTrainer = (() => {
  "use strict";
  const page = document.getElementById("rhythm");
  const root = page.firstElementChild.attachShadow({ mode: "open" });
  root.innerHTML = `<link rel="stylesheet" href="trainer.css?v=3.17">
  <div id="app" data-mode="table" data-step="ready">
  <header><button id="leave" type="button"><svg aria-hidden="true" width="14" height="14" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M8 2 4 6 8 10"/></svg><span id="leave-to"></span></button>
    <div class="modes" role="group" aria-label="Mode"><button id="table" type="button">Table of time</button><button id="rudiments" type="button">Rudiments</button></div></header>
  <main id="trainer">
    <div class="words">
      <h1 id="title"></h1>
      <p id="say" role="status"></p>
    </div>
    <div class="stage">
      <svg id="stage" role="img"></svg>
      <p id="middle" aria-hidden="true"><b id="now"></b><span id="next"></span></p>
    </div>
    <div class="picks"><div id="list" role="group" aria-label="What to play"></div>
      <div id="six" role="group" aria-label="How to play the sixes"><span>Sixes as</span><button type="button" data-six="single">16th-note triplets</button><button type="button" data-six="paradd">Paradiddle-diddle</button></div>
    </div>
    <div class="controls">
      <div class="go"><button id="start" type="button" class="main">Start</button><button id="hear" type="button">Hear it</button></div>
      <div class="sets">
        <div class="tempo"><button id="slower" type="button" aria-label="Slower">−</button><p><b id="bpm"></b><span>BPM</span></p><button id="faster" type="button" aria-label="Faster">+</button></div>
        <label><span id="bars-label"></span><select id="bars"></select></label>
        <label id="count-wrap"><span>Count hits on</span><select id="count"></select></label>
      </div>
      <button id="match" type="button" class="quiet"></button>
      <p class="key"><i class="early"></i>Early <i class="on"></i>On time <i class="late"></i>Late</p>
      <div id="mic" hidden><div class="meter" aria-hidden="true"><i id="level"></i></div><button id="mic-off" type="button" class="quiet">Turn microphone off</button><button id="recheck" type="button" class="quiet"></button></div>
    </div>
    <p class="muted only-rudiments">R and L are for you to follow. The mic hears when you hit, not which hand.</p>
  </main>

  <main id="report" hidden>
    <div class="top"><p id="what" class="muted"></p><div class="go"><button id="back" type="button">Choose another</button><button id="worst" type="button"></button><button id="again" type="button" class="main">Go again</button></div></div>
    <div class="finding"><h1 id="headline" tabindex="-1"></h1><dl id="figures"></dl></div>
    <p id="caveat"></p>
    <div id="rows"></div>
    <p class="muted">On time means within 25 ms of the click. Each dot is one hit and the bar is your average.</p>
    <div class="go"><button id="fours" type="button"></button></div>
  </main>

  <dialog id="setup" aria-labelledby="setup-title">
    <h2 id="setup-title"></h2>
    <p id="setup-say" aria-live="polite"></p>
    <div class="meter" aria-hidden="true"><i id="setup-level"></i></div>
    <div class="go"><button id="setup-go" type="button" class="main"></button><button id="setup-skip" type="button">Skip</button><button id="setup-close" type="button" class="quiet">Cancel</button></div>
  </dialog>
  </div>`;
  const $ = (id) => root.getElementById(id);
  const all = (selector) => root.querySelectorAll(selector);
  const T = globalThis.FormClickTiming;
  const EARLY = "early", ON = "on", LATE = "late";
  const side = (off) => (off < -T.ON_TIME ? EARLY : off > T.ON_TIME ? LATE : ON);
  const words = (off) => (Math.abs(off) < 1 ? "On the click" : `${Math.round(Math.abs(off))} ms ${off < 0 ? "early" : "late"}`);

  // ---- What's kept on this device ----
  const store = "formclick-rhythm-trainer-v1";
  const kept = { mode: "table", bpm: 70, table: "all", rudiments: "para", six: "single", allBars: 2, oneBars: 4, count: "" };
  try { Object.assign(kept, JSON.parse(localStorage.getItem(store))); } catch { /* private window */ }
  const keep = () => { try { localStorage.setItem(store, JSON.stringify(kept)); } catch { /* private window */ } };
  const isTable = () => kept.mode === "table";
  const isAll = () => isTable() && kept.table === "all";
  const choices = () => (isTable() ? T.TABLE.map((item) => (item.id === "6" ? { ...item, pat: kept.six === "single" ? "RL" : "RLRRLL" } : item)) : T.RUDIMENTS);
  const chosen = () => (isAll() ? choices() : [choices().find(({ id }) => id === kept[kept.mode]) || choices()[0]]);
  const bars = () => (isAll() ? kept.allBars : kept.oneBars);

  // ---- Sound ----
  let audio = null;
  let out = null; // everything scheduled plays through this, so it can all be cut at once
  const snare = {};
  async function wake() {
    if (!audio) {
      audio = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: "interactive" });
      await samplesArrive("FormClickDrumSamples", "drum-samples.js");
      await Promise.all(Object.entries({ normal: 0.42, accent: 0.86 }).map(async ([name, hard]) => {
        const { data } = FormClickDrumSamples.snare.find(({ v }) => v >= hard);
        const buffer = await audio.decodeAudioData(Uint8Array.from(atob(data), (c) => c.charCodeAt(0)).buffer);
        // MP3s begin with a little silence, which would make every note late.
        const sound = buffer.getChannelData(0);
        const peak = sound.reduce((most, value) => Math.max(most, Math.abs(value)), 0);
        snare[name] = { buffer, skip: Math.max(0, sound.findIndex((value) => Math.abs(value) > peak * 0.1) / audio.sampleRate - 0.001), gain: (name === "accent" ? 0.8 : 0.3) / peak };
      }));
    }
    await audio.resume();
  }
  function hush() { out?.disconnect(); out = null; }
  function fresh() { hush(); out = audio.createGain(); out.connect(audio.destination); }
  function click(time, strong) {
    const tone = audio.createOscillator(), gain = audio.createGain();
    tone.type = "square";
    tone.frequency.value = strong ? 2000 : 1500;
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(strong ? 0.5 : 0.35, time + 0.0005);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.03);
    tone.connect(gain); gain.connect(out);
    tone.start(time); tone.stop(time + 0.035);
  }
  function drum(time, name) {
    const source = audio.createBufferSource(), gain = audio.createGain();
    source.buffer = snare[name].buffer; gain.gain.value = snare[name].gain;
    source.connect(gain); gain.connect(out);
    source.start(time, snare[name].skip);
  }
  const heardLate = () => Math.min(0.5, audio.outputLatency || audio.baseLatency || 0); // what's on screen waits for the speaker

  // ---- Microphone ----
  let mic = null;
  let namer = null; // tells the drums apart, when the app has learned the kit
  let visit = 0; // goes up each time the trainer closes
  let level = 0;
  let onsets = []; // every sound since the last clear, in the audio clock's time
  let delay = null; // { seconds, measured }: how long a click takes to reach the ears plus how long a hit takes to get in
  async function listen() {
    if (mic) return true;
    delay = null;
    const mine = visit;
    namer = myKit.has() ? myKit.createNamer(audio.sampleRate) : null;
    try {
      const opened = await window.FormClickListening.openMicrophone(audio, {
        onOnset: heard, onSound: (...sound) => namer?.sound(...sound), onLevel: (value) => { level = Math.max(level, Math.min(1, Math.sqrt(value * 2))); },
        onEnded: () => { mic = null; delay = null; stop(); paintControls(); if (page.open) setup("The microphone stopped", "Press Start to turn it on again.", "Close", () => $("setup").close()); }
      });
      if (mine !== visit) { opened.stop(); return false; } // they went back to the song first
      mic = opened;
      return true;
    } catch (error) {
      if (mine !== visit) return false;
      const framed = window.self !== window.top;
      const [title, text] = {
        MicrophoneDenied: ["Microphone not allowed", framed ? "If you just allowed it, press Start again. The Claude app blocks it, so open this page in your browser." : "Allow the microphone for this page in your browser's settings, then press Start again."],
        MicrophoneNotFound: ["No microphone found", "Plug one in, then press Start again."],
        MicrophoneBusy: ["Microphone is busy", "Close the other app that's using it, then press Start again."]
      }[error.name] || ["The microphone didn't start", "Reload the page and try again."];
      setup(title, text, "Close", () => $("setup").close());
      return false;
    } finally { paintControls(); }
  }
  function closeMic() { stop(); mic?.stop(); mic = null; delay = null; paintControls(); }
  function heard(hit) {
    // A pedal creak just before a hit is replaced by the hit.
    if (hit.replaces) onsets = onsets.filter(({ time }) => hit.time - time > 0.05);
    const onset = { time: hit.time, db: hit.db };
    onsets.push(onset);
    // With a kit the app has learned, hits on anything but the chosen drum are left out once they've been named.
    if (counted()) namer?.hit(hit, ({ id, with: cymbal }) => { onset.other = ![id, cymbal].includes(counted()); if (onset.other && run?.test) score(); });
    if (run?.test) score();
  }
  const counted = () => (myKit.drums().some(({ id }) => id === kept.count) ? kept.count : "");

  // ---- Sound check ----
  let setupGo = null;
  let checking = 0;
  function setup(title, text, go, then, skip, skipSays) {
    $("setup-title").textContent = title;
    $("setup-say").textContent = text;
    $("setup-go").textContent = go;
    $("setup-go").disabled = !then;
    $("setup-skip").hidden = !skip;
    $("setup-skip").textContent = skipSays || "Skip";
    $("setup-skip").onclick = skip || null;
    $("setup-close").hidden = go === "Close";
    setupGo = then;
    if (!$("setup").open) $("setup").showModal();
    requestAnimationFrame(frame);
  }
  // Without this, the time sound takes to get out and back in would look like dragging.
  function askCheck(then, go = "Start") {
    setup("Measure the sound delay", "It plays eight clicks and times how long they take to come back through the microphone. On speakers, just stay quiet. On headphones, hold one earcup against the microphone.", "Play the clicks", () => check(then, go), () => again(then), last && `Use ${Math.round(last * 1000)} ms again`);
  }
  let last = 0; // the last delay measured, while the app stays open
  function again(then) {
    if (!last) { guess(then); return; }
    delay = { seconds: last, measured: true };
    $("setup").close();
    paintControls();
    then();
  }
  // What the browser says its own delay is, which can be well off.
  function guess(then) {
    const { inputLatency = 0, baseLatency = 0, outputLatency = 0 } = mic?.settings || {};
    delay = { seconds: Math.min(0.3, (inputLatency || 0.02) + (outputLatency || baseLatency || 0)), measured: false };
    $("setup").close();
    paintControls();
    then();
  }
  async function check(then, go) {
    const mine = ++checking;
    setup("Listening to the clicks", "Stay quiet for five seconds.", "Playing", null);
    await wake();
    fresh();
    onsets = [];
    let at = audio.currentTime + 0.4;
    const clicks = [0, 0.47, 0.53, 0.61, 0.44, 0.58, 0.5, 0.67].map((gap) => { at += gap; click(at, true); return at; });
    await new Promise((done) => { setTimeout(done, (at + 0.9 - audio.currentTime) * 1000); });
    if (mine !== checking || !mic) return;
    const found = T.findDelay(clicks, onsets);
    if (!found) { setup("The microphone didn't hear the clicks", "Turn the sound up, or hold an earcup right against the microphone.", "Try again", () => check(then, go), () => guess(then)); return; }
    last = found.delay;
    delay = { seconds: last, measured: true };
    paintControls();
    setup(`Sound delay: ${Math.round(found.delay * 1000)} ms`, go === "Start" ? "It's taken off every hit from now on. If you use headphones, put them back on. You get a count-in before you play." : "It's taken off every hit from now on.", go, () => { $("setup").close(); then(); });
    $("setup-go").focus();
  }

  // ---- Playing ----
  // run: what's being played. Beat 0 of each part is at .hear and .play, in the audio clock's time.
  let run = null;
  let result = null;
  async function start() {
    if (run) { finish(); return; }
    const mine = visit;
    await wake();
    if (mine !== visit || !(await listen())) return;
    if (!delay) { askCheck(begin); return; }
    begin();
  }
  async function begin() {
    await wake();
    if (!mic || !delay) return;
    fresh();
    const spb = 60 / kept.bpm, plan = T.plan(chosen(), bars()), lead = isTable() ? 8 : 4;
    const from = audio.currentTime + 0.25;
    const demo = isTable() ? null : T.plan(chosen(), 1);
    const count = from + (demo ? demo.beats * spb : 0), play = count + lead * spb;
    if (demo) playNotes(demo, from, spb);
    for (let beat = -lead; beat < plan.beats; beat += 1) click(play + beat * spb, beat % 4 === 0);
    onsets = [];
    run = { test: true, spb, plan, demo, hear: from, count, play, lead, end: play + plan.beats * spb, leak: undefined, off: plan.targets.map(() => null), extra: 0 };
    began();
  }
  async function hear() {
    const mine = visit;
    await wake();
    if (mine !== visit) return;
    fresh();
    const spb = 60 / kept.bpm, demo = T.plan(chosen(), 1), from = audio.currentTime + 0.15;
    playNotes(demo, from, spb);
    run = { test: false, spb, demo, hear: from, count: from + demo.beats * spb, end: from + demo.beats * spb };
    began();
  }
  function playNotes(plan, from, spb) {
    for (let beat = 0; beat < plan.beats; beat += 1) click(from + beat * spb, beat % 4 === 0);
    plan.targets.forEach((note) => drum(from + note.beat * spb, plan.levels[note.level].item.accents?.includes(note.step) ? "accent" : "normal"));
  }
  let awake = null;
  function began() {
    shown = "";
    $("app").dataset.step = "playing";
    navigator.wakeLock?.request("screen").then((lock) => { if (run) awake = lock; else lock.release(); }, () => {});
    paintControls();
    requestAnimationFrame(frame);
  }
  function stop() {
    hush();
    run = null;
    awake?.release().catch(() => {});
    awake = null;
    $("app").dataset.step = "ready";
    shown = "";
    paintControls();
    paintReady();
  }
  function score() {
    const { spb, play, plan, lead } = run;
    const hits = onsets.map(({ time, db, other }) => ({ time: time - delay.seconds - play, db, other }));
    if (run.leak === undefined) {
      if (hits.at(-1).time < -0.15) return;
      run.leak = T.clickLeak(Array.from({ length: lead }, (_, i) => (i - lead) * spb), hits);
    }
    const real = hits.filter((hit) => !hit.other && hit.time > -0.15 && hit.time < (plan.beats - 0.25) * spb + 0.15 && !T.isLeak(hit, spb, run.leak));
    const loudest = Math.max(...real.map(({ db }) => db)); // rattles and echoes are far below any real hit
    run.drowned = run.leak !== null && real.length && T.mean(real.map(({ db }) => db)) < run.leak + 10;
    Object.assign(run, T.place(plan.targets, plan.levels, real.filter(({ db }) => db > loudest - 32), spb));
    shown = ""; // draw the hits again
  }
  // At the end, or when Stop is pressed: a report if enough was played, or back to the start.
  function finish() {
    const ended = run;
    const passed = ended.test ? (audio.currentTime - delay.seconds - ended.play) / ended.spb : 0;
    const asked = ended.test ? ended.plan.targets.filter(({ beat }) => beat < passed - 0.1).length : 0;
    if (asked && onsets.length) score();
    stop();
    if (asked < 4) return;
    result = { ...T.report(ended.plan, ended.off, ended.extra, asked), leak: ended.leak ?? null, drowned: ended.drowned, measured: delay?.measured, bpm: kept.bpm, whole: ended.plan.levels.length > 1, item: ended.plan.levels[0].item };
    paintReport();
  }

  // ---- Drawing ----
  const NS = (tag, more, inside = "") => `<${tag} ${Object.entries(more).map(([key, value]) => `${key}="${value}"`).join(" ")}>${inside}</${tag}>`;
  function glyph(n) {
    const wide = n === 1 ? 0 : Math.min(54, 12 * (n - 1) + 6), xs = Array.from({ length: n }, (_, i) => (n === 1 ? 32 : 32 - wide / 2 + (i * wide) / (n - 1)));
    const beam = (y) => `M${xs[0] + 2.3} ${y}H${xs[n - 1] + 3.7}v3H${xs[0] + 2.3}z`;
    return `<svg viewBox="0 0 64 34" aria-hidden="true"><path fill="currentColor" d="${xs.map((x) => `M${x - 3.6} 27a3.6 2.8 0 1 0 7.2 0a3.6 2.8 0 1 0 -7.2 0z`).join("")}${n > 1 ? beam(8) : ""}${n > 3 ? beam(13) : ""}"/><path stroke="currentColor" stroke-width="1.4" d="${xs.map((x) => `M${x + 3} 27V9`).join("")}"/></svg>`;
  }
  const narrow = window.matchMedia("(max-width: 820px)");

  // The circle. Once round is a beat, or a whole pattern when that's longer.
  const turnOf = (item) => Math.max(1, (item.pat || "").length / item.n);
  const around = (turns, r) => [320 + r * Math.sin(turns * 2 * Math.PI), 320 - r * Math.cos(turns * 2 * Math.PI)].map((v) => v.toFixed(1));
  const circle = {
    frame(item) {
      const count = item.n * turnOf(item), points = Array.from({ length: count }, (_, i) => i / count);
      $("stage").setAttribute("viewBox", "0 0 640 640");
      return NS("circle", { cx: 320, cy: 320, r: 240, fill: "none", stroke: "#1f2221", "stroke-width": 88 })
        + (count > 1 ? NS("path", { d: `${points.map((p, i) => (i ? "L" : "M") + around(p, 196).join(" ")).join("")}Z`, fill: "none", stroke: "#5a5f58", "stroke-width": 2 }) : "")
        + NS("path", { d: points.map((p) => `M${around(p, 196).join(" ")}L${around(p, 284).join(" ")}`).join(""), stroke: "#8b8f87", "stroke-width": 2 })
        + points.map((p, i) => { const [x, y] = around(p, 303); return `<text class="wide" data-step="${i}" x="${x}" y="${+y + 7}">${(item.pat || "")[i % (item.pat || " ").length] || i + 1}</text>`; }).join("");
    },
    hits(item, notes) {
      const turn = turnOf(item);
      return notes.map(({ note, off, old, fresh }) => {
        const beat = note.i / item.n, [x, y] = around((beat + (off / 1000) / run.spb) / turn, 212 + Math.floor(beat / turn) * 18 * turn);
        return `<circle class="${side(off)}${old ? " faint" : ""}${fresh ? " new" : ""}" cx="${x}" cy="${y}" r="7.5"/>`;
      }).join("");
    },
    sweep(item, beat) { const p = (beat % turnOf(item)) / turnOf(item); return `<path stroke="#f3f0e8" stroke-width="4" stroke-linecap="round" d="M${around(p, 176).join(" ")}L${around(p, 292).join(" ")}"/>`; }
  };

  // The sheet music, with how early or late each hit was drawn under its note. Two beats to a line on a phone.
  const shape = () => (narrow.matches ? { per: 2, left: 70, beat: 204, tall: 312, mid: 246, half: 46, scale: 0.8 } : { per: 4, left: 120, beat: 242, tall: 410, mid: 306, half: 92, scale: 1.5 });
  const sheet = {
    at(beat) { const s = shape(); return [s.left + (beat % s.per) * s.beat, Math.floor(beat / s.per) * s.tall]; },
    frame(item) {
      const s = shape(), lines = 4 / s.per, wide = s.left + s.per * s.beat + 12, { n } = item;
      $("stage").setAttribute("viewBox", `0 0 ${wide} ${lines * s.tall}`);
      let art = "";
      for (let line = 0; line < lines; line += 1) {
        const y = line * s.tall, last = line === lines - 1;
        art += NS("path", { d: [90, 104, 118, 132, 146].map((each) => `M0 ${y + each}H${wide - 1}`).join("") + `M${wide - 1} ${y + 90}V${y + 146}`, stroke: "#6f736c", "stroke-width": last ? 1.6 : 1.4 });
        art += NS("path", { d: `M8 ${y + 104}h5v28h-5zM17 ${y + 104}h5v28h-5z`, fill: "#f3f0e8" });
        if (!line) art += `<text class="time" x="${narrow.matches ? 42 : 62}" y="116">4</text><text class="time" x="${narrow.matches ? 42 : 62}" y="145">4</text>`;
        art += NS("rect", { x: s.left - 24, y: y + s.mid - T.ON_TIME * s.scale, width: wide - s.left + 24, height: 2 * T.ON_TIME * s.scale, fill: "#1f2221" });
        art += NS("path", { d: `M${s.left - 24} ${y + s.mid}H${wide}`, stroke: "#8b8f87", "stroke-width": 1.5 });
        art += `<text class="side early" x="0" y="${y + s.mid - s.half * 0.72}">Early</text><text class="side late" x="0" y="${y + s.mid + s.half * 0.72 + 10}">Late</text>`;
      }
      for (let beat = 0; beat < 4; beat += 1) {
        const [x, y] = sheet.at(beat), w = ((n - 1) / n) * s.beat + 1.6;
        if (n > 1) art += NS("path", { d: `M${x + 6.4} ${y + 50}h${w}v6h${-w}z${n > 3 ? `M${x + 6.4} ${y + 60}h${w}v6h${-w}z` : ""}`, fill: "#c4c1b6" });
        if (![1, 2, 4].includes(n)) art += `<text class="strong" font-style="italic" x="${x + 6 + w / 2}" y="${y + 38}">${n}</text>`;
      }
      for (let i = 0; i < n * 4; i += 1) {
        const [x, y] = sheet.at(i / n), step = i % item.pat.length;
        art += NS("path", { d: `M${x + 7.2} ${y + 109}V${y + 51}`, stroke: "#c4c1b6", "stroke-width": 1.8 }) + NS("path", { d: `M${x} ${y + s.mid - s.half}V${y + s.mid + s.half}`, stroke: "#363b36" });
        if (item.accents.includes(step)) art += NS("path", { d: `M${x - 3} ${y + 28}l14 5l-14 5`, fill: "none", stroke: "#f3f0e8", "stroke-width": 2 });
        art += `<ellipse class="todo" data-note="${i}" cx="${x}" cy="${y + 111}" rx="8" ry="6.2"/><text data-hand="${i}" x="${x}" y="${y + 178}">${item.pat[step]}</text>`;
      }
      return art;
    },
    hits(item, notes) {
      const s = shape();
      all("[data-note]").forEach((head) => { const mine = notes.find(({ note, old }) => !old && note.i === +head.dataset.note); head.setAttribute("class", mine ? side(mine.off) : "todo"); });
      return notes.map(({ note, off, old, fresh }) => { const [x, y] = sheet.at(note.i / item.n); return `<circle class="${side(off)}${old ? " faint" : ""}${fresh ? " new" : ""}" cx="${x}" cy="${y + s.mid + Math.max(-s.half / s.scale, Math.min(s.half / s.scale, off)) * s.scale}" r="7"/>`; }).join("");
    },
    sweep(item, beat) { const s = shape(), [x, y] = sheet.at(beat % 4); return `<path stroke="#f3f0e8" stroke-width="2" opacity=".6" d="M${x} ${y + 70}V${y + s.mid + s.half}"/>`; }
  };

  const view = () => (isTable() ? circle : sheet);
  let framed = "", shown = "", lastHits = 0;
  function drawFrame(item) {
    const key = [kept.mode, item.id, item.pat, narrow.matches].join();
    if (key === framed) return;
    framed = key;
    $("stage").innerHTML = `<g>${view().frame(item)}</g><g id="sweep"></g><g id="hits"></g>`;
    $("stage").setAttribute("aria-label", isTable() ? `${item.name}, as ${item.n * turnOf(item)} points around a circle` : `${item.name}, in notation with sticking ${item.pat}`);
  }
  function put(title, say, now, next, tone = "", big = false) {
    if ($("title").textContent !== title) $("title").textContent = title;
    if ($("say").textContent !== say) $("say").textContent = say;
    $("now").textContent = now; $("next").textContent = next;
    $("now").className = `${tone}${big ? " big" : ""}`;
  }
  function paintReady() {
    const [item] = chosen();
    drawFrame(item);
    $("sweep").innerHTML = ""; $("hits").innerHTML = view().hits(item, []);
    all(".lit").forEach((each) => each.classList.remove("lit"));
    all("#list .current").forEach((each) => each.classList.remove("current"));
    put(isAll() ? "Table of time" : item.name, isAll() ? "From quarter notes to sevens, without stopping." : isTable() ? `Once round is ${turnOf(item) > 1 ? "the whole pattern" : "one beat"}.` : "You hear it once, get a bar of clicks, then play it.", isAll() ? "1 to 7" : String(item.n * turnOf(item)), isAll() ? "notes to a beat" : turnOf(item) > 1 ? "notes in the pattern" : item.n === 1 ? "note to a beat" : "notes to a beat", "", !isAll());
  }
  function paintRun() {
    const at = audio.currentTime - heardLate(), { spb } = run;
    const listening = Boolean(run.demo) && at < run.count;
    const plan = listening ? run.demo : run.plan;
    const beat = listening ? Math.max(0, (at - run.hear) / spb) : (at - run.play) / spb;
    const place = Math.max(0, Math.min(plan.beats - 0.001, beat)), index = plan.levels.findIndex(({ to }) => place < to), { item, from } = plan.levels[index];
    drawFrame(item);
    if (isAll()) all("#list button").forEach((each) => each.classList.toggle("current", beat >= 0 && each.dataset.id === item.id));
    const inBar = (place - from) % 4, bar = Math.floor((place - from) / 4);
    $("sweep").innerHTML = beat < 0 ? "" : view().sweep(item, inBar);
    const note = Math.floor(inBar * item.n + 0.001);
    all("#stage text[data-step], #stage text[data-hand]").forEach((each) => each.classList.toggle("lit", listening && (each.dataset.hand ? +each.dataset.hand === note : +each.dataset.step === note % (item.n * turnOf(item)))));
    if (listening) { if (shown !== "listen") { shown = "listen"; $("hits").innerHTML = view().hits(item, []); } put(item.name, run.test ? "Listen. You play after the count-in." : "Listen.", "Listen", run.test ? "Then you play" : ""); return; }
    if (beat < 0) {
      if (shown !== "count") { shown = "count"; $("hits").innerHTML = view().hits(item, []); }
      const left = Math.ceil(-beat);
      put(item.name, `Count-in: ${4 - ((left - 1) % 4)}`, String(4 - ((left - 1) % 4)), left > 4 ? "One more bar after this" : "You play next", "", true);
      return;
    }
    const mine = plan.targets.map((target, t) => ({ note: target, off: run.off[t] })).filter(({ note: target, off }) => target.level === index && off !== null && target.bar <= bar);
    const key = `${index}.${bar}`;
    if (shown !== key) {
      shown = key;
      const grew = mine.length > lastHits;
      $("hits").innerHTML = view().hits(item, mine.map((each, i) => ({ ...each, old: each.note.bar < bar, fresh: grew && i === mine.length - 1 })));
      lastHits = mine.length;
    }
    const average = T.mean(mine.map(({ off }) => off)), ready = mine.length > 2;
    const coming = plan.levels[index + 1]?.item, lastBar = bar === plan.bars - 1;
    const where = coming && lastBar ? `${coming.name} next` : `Bar ${bar + 1} of ${plan.bars}`;
    const tone = !ready || Math.abs(average) < T.LEAN ? "" : average < 0 ? EARLY : LATE;
    put(item.name, isTable() ? where : `${where}${ready ? `. ${words(average)} on average` : ""}`, ready ? words(average) : "Play", ready ? `on average. ${where}` : where, tone);
  }
  let looping = false;
  function frame() {
    if (looping) return;
    looping = true;
    const tick = () => {
      if (run) {
        if (audio.currentTime > run.end + (run.test ? delay.seconds + 0.3 : 0.1)) { if (run.test) finish(); else stop(); } else paintRun();
      }
      ["level", "setup-level"].forEach((id) => { $(id).style.transform = `scaleX(${mic ? level.toFixed(3) : 0})`; });
      level *= 0.9;
      if (run || mic || $("setup").open) requestAnimationFrame(tick); else looping = false;
    };
    tick();
  }

  // ---- Report ----
  const spread = (i, seed) => { const x = Math.sin(i * 127.1 + seed * 311.7) * 43758.5; return 24 + 52 * (x - Math.floor(x)); };
  function paintReport() {
    const { title, rows, heard: got, total, missed, extra, mean, onTime, leak, drowned, measured, whole, item } = result;
    const across = (off) => 50 + (Math.max(-58, Math.min(58, off)) / 60) * 50;
    $("trainer").hidden = true; $("report").hidden = false;
    $("what").textContent = `${whole ? "Table of time" : item.name}, ${result.bpm} BPM`;
    $("headline").textContent = title;
    $("figures").innerHTML = [[`${Math.round(onTime * 100)}%`, "on time"], [got ? words(mean) : "–", "on average"], [missed, "missed"], [extra, "extra"]].map(([value, name]) => `<div><dt>${name}</dt><dd>${value}</dd></div>`).join("");
    const notes = [];
    if (got < total / 2) notes.push("Move the microphone closer, or play a little louder, so the timing below is worth trusting.");
    if (!measured) notes.push("The sound delay wasn't measured, so everything may read a little early or late by the same amount.");
    if (drowned) notes.push("The click from your speakers was nearly as loud as your playing, so notes on the beat were missed. Use headphones, or turn the sound down.");
    else if (leak !== null) notes.push("The microphone could hear the click from your speakers. Headphones give a truer result.");
    $("caveat").textContent = notes.join(" ");
    $("caveat").hidden = !notes.length;
    $("rows").innerHTML = `<div class="row head"><span></span><div><span>Early</span><span>On the click</span><span>Late</span></div><span>Tendency</span><span>On time</span></div>`
      + rows.map((row, seed) => `<div class="row"><div class="name">${row.item ? glyph(row.item.n) : row.hand ? `<b>${row.hand}</b>` : ""}<span>${row.name}</span></div><div class="strip" aria-hidden="true">${row.got.map((off, i) => `<i class="${side(off)}" style="left:${across(off).toFixed(2)}%;top:${spread(i, seed + 9).toFixed(1)}%"></i>`).join("")}${row.got.length ? `<b class="${row.lean < 0 ? EARLY : row.lean > 0 ? LATE : ON}" style="left:${across(row.mean).toFixed(2)}%"></b>` : ""}</div><span class="says ${row.lean < 0 ? EARLY : row.lean > 0 ? LATE : ""}">${row.got.length < 2 ? "Not heard" : row.lean ? `${row.lean < 0 ? "Rushes" : "Drags"} ${Math.round(Math.abs(row.mean))} ms` : "Steady"}</span><span>${Math.round(row.onTime * 100)}%</span></div>`).join("");
    const worst = whole ? [...rows].filter((row) => row.got.length > 1).sort((a, b) => a.onTime - b.onTime || Math.abs(b.mean) - Math.abs(a.mean))[0] : null;
    $("worst").hidden = !worst || worst.onTime > 0.95;
    if (worst) { $("worst").textContent = `Practise ${worst.item.say}`; $("worst").onclick = () => { kept.table = worst.item.id; keep(); leave(); start(); }; }
    page.scrollTop = 0;
    $("fours").textContent = `Now trade fours at ${result.bpm}`;
    $("headline").focus({ preventScroll: true });
  }
  function leave() { $("report").hidden = true; $("trainer").hidden = false; paint(); }

  // ---- Buttons ----
  function paintControls() {
    const busy = Boolean(run);
    $("start").textContent = busy ? "Stop" : "Start";
    $("hear").disabled = busy;
    ["slower", "faster", "bars", "count", "match"].forEach((id) => { $(id).disabled = busy; });
    all("#list button, #six button, .modes button").forEach((each) => { each.disabled = busy; });
    $("mic").hidden = !mic;
    $("recheck").hidden = !delay || busy;
    $("mic-off").hidden = busy;
    if (delay) $("recheck").textContent = delay.measured ? `Sound delay ${Math.round(delay.seconds * 1000)} ms. Measure again` : "Measure the sound delay";
  }
  function paint() {
    $("app").dataset.mode = kept.mode;
    ["table", "rudiments"].forEach((id) => $(id).setAttribute("aria-pressed", String(kept.mode === id)));
    const every = isTable() ? [{ id: "all", short: "All, in order", num: "All" }] : [];
    $("list").innerHTML = [...every, ...choices()].map((item) => `<button type="button" data-id="${item.id}" aria-label="${item.name || item.short}" aria-pressed="${kept[kept.mode] === item.id}">${isTable() ? `${item.n ? glyph(item.n) : ""}<span>${item.short}</span><span class="num">${item.num || item.n}</span>` : `<span class="pat">${item.pat}</span><span>${item.name}</span>`}</button>`).join("");
    const picked = root.querySelector("#list [aria-pressed=true]");
    if (picked) $("list").scrollLeft = picked.offsetLeft - ($("list").clientWidth - picked.offsetWidth) / 2; // the row scrolls on a phone
    $("six").hidden = !isTable() || !["all", "6"].includes(kept.table);
    all("[data-six]").forEach((each) => each.setAttribute("aria-pressed", String(each.dataset.six === kept.six)));
    $("bpm").textContent = kept.bpm;
    $("bars-label").textContent = isAll() ? "Bars of each" : "Bars to play";
    $("bars").innerHTML = (isAll() ? [1, 2, 4] : [2, 4, 8, 16]).map((count) => `<option${count === bars() ? " selected" : ""}>${count}</option>`).join("");
    const drums = myKit.drums();
    $("count-wrap").hidden = !drums.length;
    $("count").innerHTML = [{ id: "", name: "Any drum" }, ...drums].map(({ id, name }) => `<option value="${id}"${id === counted() ? " selected" : ""}>${name}</option>`).join("");
    const song = songName(), half = state.bpm > FAST, tempo = half ? Math.round(state.bpm / 2) : state.bpm;
    $("leave-to").textContent = song || "Back";
    $("leave").setAttribute("aria-label", song ? `Back to ${song}` : "Back to the song");
    $("match").hidden = tempo === kept.bpm || tempo < SLOW || tempo > FAST;
    $("match").textContent = `Use ${tempo} BPM, ${half ? "half " : ""}${song ? `the tempo of ${song}` : "your song's tempo"}`;
    $("match").onclick = () => { change({ bpm: tempo }); $("start").focus({ preventScroll: true }); };
    paintControls();
    paintReady();
  }
  const SLOW = 40, FAST = 140;
  const songName = () => songPresets[state.songPresetKey]?.title || "";
  const change = (more) => { Object.assign(kept, more); keep(); paint(); };
  $("table").addEventListener("click", () => change({ mode: "table" }));
  $("rudiments").addEventListener("click", () => change({ mode: "rudiments" }));
  $("list").addEventListener("click", ({ target }) => { const id = target.closest("button")?.dataset.id; if (id) { change({ [kept.mode]: id }); root.querySelector(`#list [data-id="${id}"]`).focus({ preventScroll: true }); } });
  $("six").addEventListener("click", ({ target }) => { if (target.dataset.six) change({ six: target.dataset.six }); });
  $("slower").addEventListener("click", () => change({ bpm: Math.max(SLOW, kept.bpm - 5) }));
  $("faster").addEventListener("click", () => change({ bpm: Math.min(FAST, kept.bpm + 5) }));
  $("bars").addEventListener("change", () => change({ [isAll() ? "allBars" : "oneBars"]: Number($("bars").value) }));
  $("count").addEventListener("change", () => change({ count: $("count").value }));
  $("start").addEventListener("click", start);
  $("hear").addEventListener("click", hear);
  $("mic-off").addEventListener("click", closeMic);
  $("recheck").addEventListener("click", () => askCheck(() => {}, "Done"));
  $("setup-go").addEventListener("click", () => setupGo?.());
  $("setup-close").addEventListener("click", () => $("setup").close());
  $("setup").addEventListener("close", () => { checking += 1; if (!run) hush(); });
  $("back").addEventListener("click", leave);
  $("again").addEventListener("click", () => { leave(); start(); });
  narrow.addEventListener("change", () => { framed = ""; shown = ""; if (!run) paintReady(); });
  document.addEventListener("visibilitychange", () => { if (document.hidden && run) stop(); });
  window.addEventListener("pagehide", () => mic?.stop());

  // The space bar starts and stops, as it does on the song. Someone moving around with Tab still presses buttons with it.
  let tabbing = false, swallow = false;
  page.addEventListener("pointerdown", () => { tabbing = false; }, true);
  page.addEventListener("keydown", (event) => {
    if (event.key === "Tab") tabbing = true;
    if (event.code !== "Space" || event.metaKey || event.ctrlKey || event.altKey || $("setup").open) return;
    if (tabbing && event.composedPath()[0].closest?.("button, select")) return;
    event.preventDefault();
    swallow = true;
    if (!event.repeat) $($("report").hidden ? "start" : "again").click();
  });
  page.addEventListener("keyup", (event) => { if (swallow && event.code === "Space") { swallow = false; event.preventDefault(); } });

  // ---- Opening it, and going back to the song ----
  function open(more = {}) {
    if (page.open) return;
    if (state.isPlaying) stopMetronome();
    window.FormClickLastTurn?.stop();
    Object.assign(kept, more);
    page.showModal();
    page.scrollTop = 0;
    leave();
  }
  page.addEventListener("close", () => {
    visit += 1;
    checking += 1;
    if ($("setup").open) $("setup").close();
    closeMic();
    namer = null;
    audio?.suspend().catch(() => {});
  });
  $("leave").addEventListener("click", () => page.close());
  $("fours").addEventListener("click", () => { const { bpm } = result; page.close(); setBpm(bpm); persistAppState(); window.FormClickTradeFours(); });
  const button = document.getElementById("rhythm-button");
  button.addEventListener("click", () => open());
  els.editToggle.addEventListener("click", () => queueMicrotask(() => { button.disabled = Boolean(state.isEditing); }));

  return { open, run: () => run, result: () => result, delay: () => delay, onsets: () => onsets }; // all but open are for tests
})();
