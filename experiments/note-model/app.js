// Trading with the microphone, stripped back: you, then Piano 1, over a 12-bar blues.
// It borrows the app's piano, solos and replies. The listening is new: quick marks as you play, then a note model checks them.
(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const BEATS = 4;
  const COUNT_IN = 4;
  const NAMES = ["C", "D♭", "D", "E♭", "E", "F", "F♯", "G", "A♭", "A", "B♭", "B"];
  const PLAIN = ["C", "Db", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];
  const nameOf = (midi) => { const near = Math.round(midi); return NAMES[near % 12] + (Math.floor(near / 12) - 1); };

  // ---- Settings ----
  const store = "formclick-note-model-v1";
  const set = { voice: "instrument", engine: "improved", bars: "4", want: "auto", click: "off", key: "7", bpm: "100" };
  try { Object.assign(set, JSON.parse(localStorage.getItem(store))); } catch { /* private window */ }
  function change(name, value) {
    if (set[name] === value) return;
    set[name] = value;
    try { localStorage.setItem(store, JSON.stringify(set)); } catch { /* private window */ }
    showSettings();
    if (run) { stop(); start(); } // a new setting starts again from the count-in
  }
  function showSettings() {
    document.querySelectorAll("fieldset button").forEach((button) => button.setAttribute("aria-pressed", String(set[button.closest("fieldset").dataset.name] === button.value)));
    $("key").value = set.key;
    $("bpm").value = set.bpm;
    $("bpm-out").textContent = set.bpm;
    showSpeed();
  }

  // ---- The blues ----
  const chartIn = (key) => [0, 5, 0, 0, 5, 5, 0, 0, 7, 5, 0, 7].map((step) => `${PLAIN[(Number(key) + step) % 12]}7`);

  // ---- Sound ----
  let audio = null;
  let out = null;
  const kit = { soft: {}, firm: {} };
  async function loadPiano() {
    const offline = new OfflineAudioContext(1, 1, 44100);
    await Promise.all(["soft", "firm"].flatMap((layer) => Object.entries(FormClickPianoSamples[layer]).map(async ([note, data]) => {
      const buffer = await offline.decodeAudioData(Uint8Array.from(atob(data), (letter) => letter.charCodeAt(0)).buffer);
      const sound = buffer.getChannelData(0);
      const peak = sound.reduce((most, value) => Math.max(most, Math.abs(value)), 0);
      kit[layer][note] = { buffer, start: Math.max(0, sound.findIndex((value) => Math.abs(value) > peak * 0.05) / buffer.sampleRate - 0.003) };
    })));
  }
  function openOut() {
    const master = audio.createGain();
    const limiter = audio.createDynamicsCompressor();
    limiter.threshold.value = -8;
    limiter.ratio.value = 12;
    limiter.attack.value = 0.003;
    master.gain.value = 1.6;
    master.connect(limiter).connect(audio.destination);
    return master;
  }
  function piano(notes, when, length, velocity) {
    const set_ = kit[velocity > 0.74 ? "firm" : "soft"];
    notes.forEach((note) => {
      const key = Object.keys(set_).map(Number).reduce((best, each) => (Math.abs(each - note) < Math.abs(best - note) ? each : best));
      const source = audio.createBufferSource();
      const gain = audio.createGain();
      source.buffer = set_[key].buffer;
      source.playbackRate.value = 2 ** ((note - key) / 12);
      gain.gain.setValueAtTime(0, when);
      gain.gain.linearRampToValueAtTime(0.55 * velocity, when + 0.004);
      gain.gain.setTargetAtTime(0, when + Math.max(0.05, length), 0.07);
      source.connect(gain).connect(out);
      source.start(when, set_[key].start);
      source.stop(when + length + 0.6);
    });
  }
  // A short tick, far above anything the listener looks for a pitch in.
  let tickSound = null;
  function tick(when, loud) {
    if (!tickSound) {
      tickSound = audio.createBuffer(1, Math.round(audio.sampleRate * 0.03), audio.sampleRate);
      const data = tickSound.getChannelData(0);
      for (let i = 0; i < data.length; i += 1) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (audio.sampleRate * 0.005));
    }
    const source = audio.createBufferSource();
    const high = audio.createBiquadFilter();
    const gain = audio.createGain();
    source.buffer = tickSound;
    high.type = "highpass";
    high.frequency.value = 6000;
    gain.gain.value = loud;
    source.connect(high).connect(gain).connect(out);
    source.start(when);
  }

  // ---- Microphone ----
  // The sound comes over in small blocks and is listened to here, so hard work can never make the piano crackle.
  const relay = `registerProcessor("mic-relay", class extends AudioWorkletProcessor {
    constructor() { super(); this.block = new Float32Array(1024); this.filled = 0; this.on = true; this.port.onmessage = () => { this.on = false; }; }
    process([input]) {
      if (input[0]) {
        if (!this.filled) this.time = currentTime;
        this.block.set(input[0], this.filled);
        this.filled += input[0].length;
        if (this.filled >= this.block.length) { this.port.postMessage({ time: this.time, block: this.block.slice() }); this.filled = 0; }
      }
      return this.on;
    }
  });`;
  async function openMic(onBlock, onEnded) {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error("unsupported");
    const session = navigator.audioSession;
    try { if (session) session.type = "play-and-record"; } catch { /* optional */ }
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: { ideal: 1 } } });
    let node = null;
    let source = null;
    let quiet = null;
    const close = () => {
      if (node) { node.port.onmessage = null; node.port.postMessage("stop"); }
      [source, node, quiet].forEach((each) => each?.disconnect());
      stream.getTracks().forEach((track) => track.stop());
      try { if (session) session.type = "auto"; } catch { /* optional */ }
    };
    try {
      if (!audio.micRelay) {
        const url = URL.createObjectURL(new Blob([relay], { type: "text/javascript" }));
        await audio.audioWorklet.addModule(url);
        URL.revokeObjectURL(url);
        audio.micRelay = true;
      }
      source = audio.createMediaStreamSource(stream);
      node = new AudioWorkletNode(audio, "mic-relay", { outputChannelCount: [1], channelCount: 1, channelCountMode: "explicit" });
      quiet = audio.createGain();
      quiet.gain.value = 0; // never played back, this only keeps it running
      node.port.onmessage = ({ data }) => onBlock(data.block, data.time);
      source.connect(node).connect(quiet).connect(audio.destination);
      const [track] = stream.getAudioTracks();
      track.addEventListener("ended", onEnded);
      return { close, delay: Math.min(0.12, (track.getSettings?.().latency || 0.02) + (audio.outputLatency || audio.baseLatency || 0)) };
    } catch (error) { close(); throw error; }
  }

  // ---- The note model ----
  // state: loading, ready or failed. took: how long its last check took, in milliseconds.
  const checker = { state: "loading", took: 0, worker: null };
  const checks = () => set.engine === "improved" && set.voice === "instrument";
  function showSpeed() {
    const seconds = (checker.took / 1000).toFixed(2);
    $("speed").textContent = set.engine === "app" ? "This is how the live app listens now."
      : set.voice === "voice" ? "Improved listening is only for instruments for now, so this is how the live app listens."
      : checker.state === "loading" ? "Getting the note checker ready…"
      : checker.state === "failed" ? "The note checker can't run in this browser, so these are quick guesses."
      : `Faint notes are quick guesses. Solid ones have been checked. Each check takes ${seconds} seconds on this device.`;
  }
  function openChecker() {
    const fail = (reason) => { checker.state = "failed"; checker.reason = reason; checker.onWhole?.({ type: "failed" }); if (run) run.checked = false; showSpeed(); };
    try {
      const worker = new Worker("../../note-model/note-worker.js");
      checker.worker = worker;
      worker.onerror = (event) => fail(event.message);
      worker.onmessage = ({ data }) => {
        if (data.type === "failed") { fail(data.reason); return; }
        if (data.type === "progress" || data.type === "whole") { checker.onWhole?.(data); return; }
        checker.took = checker.took ? checker.took * 0.8 + data.took * 0.2 : data.took;
        if (data.type === "ready") { checker.state = "ready"; checker.onReady?.(); }
        // A check that began in an earlier turn has nothing to say about this one.
        if (data.type === "notes" && run?.checked && run.listening && data.horizon > run.listening.start) run.hearing.correct(data.notes, data.horizon);
        showSpeed();
      };
    } catch (error) { fail(String(error)); }
  }

  // ---- Trading ----
  // Turn 0 is yours, turn 1 the piano's, and so on. A beat is counted from the start of turn 0, so the count-in is below zero.
  let run = null;
  let starting = 0;
  let last = null; // your last finished turn, to check afterwards
  let checking = null;

  async function start() {
    stop();
    stopCheck();
    const mine = ++starting;
    $("start").disabled = true;
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    audio.resume();
    let mic;
    try {
      mic = await openMic((block, time) => run?.starting === mine && listen(block, time), () => { if (run?.starting === mine) { stop(); say("The microphone stopped", "Tap Start to carry on."); } });
      await audio.resume();
    } catch (error) {
      if (mine === starting) trouble(error);
      return;
    } finally { if (mine === starting) $("start").disabled = false; }
    if (mine !== starting) { mic.close(); return; }
    out = openOut();
    const bpm = Number(set.bpm);
    const beat = 60 / bpm;
    run = {
      starting: mine, mic, bpm, beat, bars: Number(set.bars), size: Number(set.bars) * BEATS, chart: chartIn(set.key), seed: 1 + Math.floor(Math.random() * 9999),
      zero: audio.currentTime + 0.3 + COUNT_IN * beat, planned: -COUNT_IN, queue: [], turns: [], open: null, sounding: null,
      late: 0.01, settled: false, before: null, tape: [], peak: 0, seen: null
    };
    run.hearing = FormClickHearing.createHearing({ rate: audio.sampleRate, voice: set.voice === "voice", quick: set.engine === "improved" && set.voice === "instrument", onChange: heard });
    startChecks();
    $("start").textContent = "Stop";
    $("check").hidden = true;
    $("did").textContent = "";
    draw("you", null);
    draw("piano", null);
    run.timer = setInterval(work, 25);
    work();
    requestAnimationFrame(show);
  }
  // It may still be getting ready when you press Start, so each of your turns asks again.
  function startChecks() {
    if (run.checked || !checks() || checker.state !== "ready") return;
    run.checked = true;
    checker.worker.postMessage({ type: "start", rate: audio.sampleRate });
  }
  function stop() {
    starting += 1;
    if (!run) return;
    const old = run;
    closeNotes(old.listening?.turn);
    if (old.checked) checker.worker.postMessage({ type: "stop" });
    const now = beatAt(audio.currentTime);
    run = null;
    clearInterval(old.timer);
    old.mic.close();
    const quiet = out;
    quiet.gain.setTargetAtTime(0, audio.currentTime, 0.02);
    setTimeout(() => quiet.disconnect(), 300);
    // The last turn you had at least started
    const turn = old.turns.filter((each, index) => each && index % 2 === 0 && (index * old.size) < now - 1).at(-1);
    last = turn ? { ...turn, ...old, turn } : null;
    if (last) last.sound = cut(old, turn);
    $("check").hidden = !last?.sound;
    document.body.dataset.who = "";
    $("start").textContent = "Start";
    $("now").textContent = "–";
    $("level").style.transform = "";
    document.querySelectorAll(".head-line").forEach((line) => { line.style.display = "none"; });
    $("beats").querySelectorAll("i").forEach((dot) => { dot.className = ""; });
    document.querySelectorAll(".lane").forEach((lane) => lane.classList.remove("live"));
    say("Faster listening", "You play first, then Piano 1 answers.");
  }
  function trouble(error) {
    const framed = window.self !== window.top;
    const [title, text] = {
      NotAllowedError: ["Microphone not allowed", framed ? "If you just allowed it, tap Start again. In the Claude app it's blocked, so open this page in Safari." : "Allow the microphone for this page in your browser's settings, then tap Start again."],
      NotFoundError: ["No microphone found", "Plug one in, then tap Start again."],
      NotReadableError: ["Microphone is busy", "Close the other app that's using it, then tap Start again."]
    }[error.name] || ["The microphone didn't start", "Reload the page and try again."];
    say(title, text);
  }
  const say = (title, text) => { $("turn").textContent = title; $("say").textContent = text; };
  const beatAt = (time) => (time - run.zero) / run.beat;
  const turnFor = (index) => { run.turns[index] ||= { index, from: index * run.size, notes: [] }; return run.turns[index]; };
  const chordsFrom = (bar, count) => Array.from({ length: count }, (_, at) => run.chart[(bar + at) % run.chart.length]);

  function listen(block, time) {
    for (const value of block) run.peak = Math.max(run.peak, Math.abs(value));
    run.tape.push({ block, time });
    const keep = (run.size * 2 + BEATS * 2) * run.beat;
    while (run.tape.length && run.tape[0].time < time - keep) run.tape.shift();
    // Your turn is listened to from half a beat early to half a second late, which is time enough to check its last notes.
    const beat = beatAt(time - run.mic.delay);
    const index = Math.floor((beat + 0.5) / run.size);
    if (index >= 0 && index % 2 === 0 && run.listening?.turn.index !== index) {
      run.hearing.clear();
      startChecks();
      run.listening = { turn: turnFor(index), start: time };
      if (run.checked) checker.worker.postMessage({ type: "turn", from: time });
    } else if (run.listening && !run.listening.over && (beat - run.listening.turn.from - run.size) * run.beat > 0.5) {
      run.listening.over = true;
      if (run.checked) checker.worker.postMessage({ type: "rest" });
      closeNotes(run.listening.turn);
    }
    if (run.checked) checker.worker.postMessage({ type: "sound", block, time });
    run.hearing.push(block, time);
  }
  // What's been heard has changed. "at" is in beats from the start of your turn.
  function heard() {
    if (!run?.listening || run.listening.over) return;
    const { turn } = run.listening;
    turn.notes = run.hearing.list().map(({ time, end, midi, db, checked }) => {
      const beat = beatAt(time - run.mic.delay);
      const at = beat - turn.from;
      const note = { at, midi, db, colour: "mid", checked: checked || !run.checked, open: end === undefined };
      if (end !== undefined) note.length = Math.max(0.1, Math.min(run.size - at, (end - time) / run.beat));
      return note;
    }).filter(({ at, midi }) => at >= -0.2 && at < run.size - 0.2 // coming in a touch early still counts
      // The piano's last note can reach the microphone just as you come in.
      && !run.played?.some((note) => midi !== undefined && Math.abs(note.beat - turn.from - at) < 0.35 && Math.abs(note.midi - midi) < 0.6));
    run.open = turn.notes.findLast(({ open }) => open) || null;
    draw("you", turn);
  }
  function closeNotes(turn) {
    if (!turn) return;
    const now = beatAt(audio.currentTime - run.mic.delay) - turn.from;
    turn.notes.forEach((note) => { if (note.open) { note.length = Math.max(0.1, Math.min(run.size, now) - note.at); note.open = false; } });
    run.open = null;
    draw("you", turn);
  }

  // Works out the piano's turn just before it starts, from everything heard so far.
  function answer(index) {
    const { bars, bpm, size } = run;
    const bar = index * bars;
    const chart = chordsFrom(bar, bars + 1);
    const mine = turnFor(index - 1);
    const heardAll = FormClickReplying.hear(mine.notes.map((note) => (note.open ? { ...note, length: Math.max(0.1, size - note.at) } : note)), { bars, beatsPerBar: BEATS, bpm, late: run.late, settled: run.settled });
    if (heardAll.notes.length > 5) { run.late = run.settled ? run.late * 0.6 + heardAll.late * 0.4 : heardAll.late; run.settled = true; }
    const reply = FormClickReplying.choose(heardAll, { want: set.want, before: run.before, bpm, beatsPerBar: BEATS });
    run.before = ["copy", "answer", "contrast"].includes(reply.kind) ? reply.kind : null;
    const solo = FormClickSoloing.buildSolo({
      style: "kelly", chords: chart.flatMap((name) => [name, "", "", ""]), bars, beatsPerBar: BEATS, seed: run.seed, turn: (index - 1) / 2, bpm, feel: reply.feel || {}, reply
    });
    const turn = turnFor(index);
    const swing = FormClickWalking.offBeat(bpm);
    const events = [];
    solo.forEach((note) => {
      const at = note.beat + FormClickSoloing.noteOffset(note, bpm);
      if (at > size + 0.3) return;
      const length = Math.min(note.length, size + 0.3 - at); // out of the way before your turn
      if (note.grace) events.push({ at: Math.max(0, at - 0.055 / run.beat), notes: [note.grace], length: 0.05 / run.beat, velocity: 0.5 });
      events.push({ at, notes: note.notes, length, velocity: note.velocity });
      turn.notes.push({ at, length, midi: note.notes.at(-1) });
    });
    run.played = turn.notes.map(({ at, midi }) => ({ beat: turn.from + at, midi }));
    FormClickComping.buildComping(chart.slice(0, bars).map((name) => [name, "", "", ""]), BEATS, 2 + index, { feel: FormClickComping.tempoFeel(bpm) }).forEach((hit) => {
      const at = Math.floor(hit.slot / 2);
      const notes = FormClickSoloing.thinComping(solo, at, hit.slot % 2, hit.notes);
      if (notes) events.push({ at: at + (hit.slot % 2 ? swing : 0), notes, length: Math.min(hit.length, 0.7), velocity: hit.velocity * 0.7 });
    });
    const idea = heardAll.idea ? `your idea from bar ${heardAll.idea.bar + 1}` : "";
    const tooFew = mine.notes.length ? "Too few notes to work with, so it played its own idea" : "It didn't hear you, so it played its own idea";
    turn.did = { copy: `Copying ${idea}`, answer: `Answering ${idea}`, contrast: heardAll.perBar > 4.5 ? "You were busy, so it left space" : "You left space, so it got busier" }[reply.kind] || tooFew;
    return events.map((event) => ({ ...event, beat: turn.from + event.at }));
  }

  // Sets sounds going a little ahead of time.
  function work() {
    if (!run) return;
    const until = beatAt(audio.currentTime + 0.12);
    while (run.planned <= until) {
      const beat = run.planned;
      const index = Math.floor(beat / run.size);
      const yours = beat < 0 ? null : index % 2 === 0;
      if (yours === false && beat % run.size === 0) run.queue.push(...answer(index));
      // Two and four under the piano. Every beat for the count-in.
      if (yours === null || (yours ? set.click === "on" : beat % 2)) run.queue.push({ beat, tick: yours === null ? 0.7 : 0.35 });
      run.planned += 1;
    }
    run.queue = run.queue.filter((event) => {
      if (event.beat > until) return true;
      const when = Math.max(audio.currentTime, run.zero + event.beat * run.beat);
      if (event.tick) tick(when, event.tick); else piano(event.notes, when, event.length * run.beat, event.velocity);
      return false;
    });
  }

  // ---- Drawing ----
  // Notes as lines: along is time, up is pitch. A ring is a sound with no clear pitch.
  function draw(lane, turn) {
    const box = $(lane).querySelector(".roll");
    if (!run) return;
    const { size, bars } = run;
    const first = turn ? turn.index * bars : lane === "you" ? 0 : bars;
    const parts = chordsFrom(first, bars).map((name, bar) => `<div class="bar" style="left:${(bar / bars) * 100}%">${name.replace("b", "♭").replace("#", "♯")}</div>`);
    const notes = turn?.notes || [];
    const pitches = notes.filter(({ midi }) => midi !== undefined).map(({ midi }) => midi);
    const middle = pitches.length ? (Math.min(...pitches) + Math.max(...pitches)) / 2 : 60;
    const span = Math.max(14, pitches.length ? Math.max(...pitches) - Math.min(...pitches) + 2 : 0);
    const width = box.clientWidth || 600;
    let free = -99;
    notes.forEach((note) => {
      const left = Math.max(0, note.at / size);
      const hit = note.midi === undefined;
      const top = hit ? 95 : 60 - ((note.midi - middle) / span) * 58;
      const x = left * width;
      const label = !hit && x - free > 4 ? nameOf(note.midi) : "";
      if (label) free = x + label.length * 8;
      const long = note.open ? 0.1 : note.length;
      parts.push(`<div class="note${hit ? " hit" : ""}${note.checked === false ? " guess" : ""}"${note.open ? " data-open" : ""} style="left:${left * 100}%;top:${top}%;width:${(long / size) * 100}%"><span>${label}</span></div>`);
    });
    box.innerHTML = `${parts.join("")}<div class="head-line"></div>`;
  }
  function show() {
    if (!run) return;
    const beat = beatAt(audio.currentTime - (audio.outputLatency || 0));
    const index = Math.floor(beat / run.size);
    const who = beat < 0 ? "count" : index % 2 ? "piano" : "you";
    const inTurn = beat - index * run.size;
    if (run.seen !== index + who) {
      run.seen = index + who;
      document.body.dataset.who = who;
      $("you").classList.toggle("live", who === "you");
      $("piano").classList.toggle("live", who === "piano");
      if (who !== "count") draw(who, turnFor(index));
      if (who === "piano") $("did").textContent = turnFor(index).did || "";
      document.querySelectorAll(".head-line").forEach((line) => { line.style.display = "none"; });
    }
    const whole = Math.floor(beat);
    if (run.shown !== whole) {
      run.shown = whole;
      const left = run.bars - Math.floor(inTurn / BEATS);
      if (who === "count") say(`${Math.max(1, whole + COUNT_IN + 1)}`, "You're first.");
      else {
        const bars = left === 1 ? "Last bar" : `${left} bars left`;
        say(who === "you" ? "Your turn" : "Piano 1", left === 1 ? `Last bar, then ${who === "you" ? "Piano 1" : "you"}` : bars);
      }
      $("beats").querySelectorAll("i").forEach((dot, at) => dot.classList.toggle("on", at === ((whole % BEATS) + BEATS) % BEATS));
    }
    if (who !== "count") {
      const line = $(who).querySelector(".head-line");
      line.style.display = "block";
      line.style.left = `${(inTurn / run.size) * 100}%`;
    }
    if (run.open && who === "you") {
      const growing = $("you").querySelector("[data-open]");
      if (growing) growing.style.width = `${(Math.max(0.1, inTurn - run.open.at) / run.size) * 100}%`;
    }
    $("now").textContent = run.open && who === "you" ? (run.open.midi === undefined ? "♩" : nameOf(run.open.midi)) : "–";
    $("level").style.transform = `scaleX(${Math.min(1, Math.sqrt(run.peak * 2)).toFixed(3)})`;
    run.peak *= 0.9;
    requestAnimationFrame(show);
  }

  // ---- Checking your last turn ----
  function cut(old, turn) {
    const from = old.zero + turn.from * old.beat + old.mic.delay - 0.2;
    const to = from + old.size * old.beat + 0.5;
    const blocks = old.tape.filter(({ time }) => time >= from && time < to);
    if (!blocks.length) return null;
    const sound = new Float32Array(blocks.length * blocks[0].block.length);
    blocks.forEach(({ block }, at) => sound.set(block, at * block.length));
    return { sound, rate: audio.sampleRate, lead: old.zero + turn.from * old.beat + old.mic.delay - blocks[0].time };
  }
  function stopCheck() {
    if (!checking) return;
    checking.gain.setTargetAtTime(0, audio.currentTime, 0.02);
    checking = null;
  }
  async function check(kind) {
    stopCheck();
    await audio.resume();
    out = openOut();
    checking = out;
    const now = audio.currentTime + 0.1;
    if (kind === "mine") {
      const { sound, rate } = last.sound;
      const peak = sound.reduce((most, value) => Math.max(most, Math.abs(value)), 0.0001);
      const buffer = audio.createBuffer(1, sound.length, rate);
      buffer.copyToChannel(sound, 0);
      const source = audio.createBufferSource();
      const gain = audio.createGain();
      source.buffer = buffer;
      gain.gain.value = Math.min(60, 0.5 / peak); // brought up to a level you can hear
      source.connect(gain).connect(out);
      source.start(now);
    } else {
      if (!last.turn.notes.length) $("check-say").textContent = "It heard no notes in that turn. Save the recording and send it to Claude.";
      last.turn.notes.forEach((note) => {
        const when = now + last.sound.lead + Math.max(-0.2, note.at) * last.beat;
        if (note.midi === undefined) tick(when, 0.7); else piano([Math.round(note.midi)], when, (note.length || 0.3) * last.beat, 0.8);
      });
    }
  }
  function wav({ sound, rate }) {
    const view = new DataView(new ArrayBuffer(44 + sound.length * 2));
    const text = (at, value) => [...value].forEach((letter, index) => view.setUint8(at + index, letter.charCodeAt(0)));
    text(0, "RIFF"); view.setUint32(4, 36 + sound.length * 2, true); text(8, "WAVEfmt ");
    view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true); view.setUint32(24, rate, true);
    view.setUint32(28, rate * 2, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true); text(36, "data"); view.setUint32(40, sound.length * 2, true);
    sound.forEach((value, at) => view.setInt16(44 + at * 2, Math.max(-1, Math.min(1, value)) * 32767, true));
    return new Blob([view], { type: "audio/wav" });
  }
  // The name carries what's needed to line the recording up with the notes again.
  const save = () => saveAs(last.sound, `note-test-${set.voice}-${last.bpm}bpm-${last.bars}bars-lead${Math.round(last.sound.lead * 1000)}ms.wav`, $("check-say"));
  async function saveAs(recording, filename, note) {
    const data = wav(recording);
    try {
      const downloads = window.claude?.use ? await window.claude.use("downloads") : null;
      if (downloads) await downloads.save({ filename, data });
      else {
        const link = document.createElement("a");
        link.href = URL.createObjectURL(data);
        link.download = filename;
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 60000);
      }
    } catch { note.textContent = "It wasn't saved. Tap Save my recording to try again."; }
  }

  // ---- Starting up ----
  NAMES.forEach((name, at) => $("key").add(new Option(name, at)));
  document.querySelectorAll("fieldset button").forEach((button) => button.addEventListener("click", () => change(button.closest("fieldset").dataset.name, button.value)));
  $("key").addEventListener("change", () => change("key", $("key").value));
  $("bpm").addEventListener("input", () => { $("bpm-out").textContent = $("bpm").value; });
  $("bpm").addEventListener("change", () => change("bpm", $("bpm").value));
  $("start").addEventListener("click", () => { if (document.body.dataset.mode === "compare") noteTest.record(); else if (run) stop(); else start(); });
  $("play-mine").addEventListener("click", () => check("mine"));
  $("play-heard").addEventListener("click", () => check("heard"));
  $("save").addEventListener("click", save);
  document.addEventListener("visibilitychange", () => { if (document.hidden) stop(); });
  showSettings();
  openChecker();
  loadPiano().then(() => { $("start").disabled = false; $("start").textContent = "Start"; }, () => say("The piano didn't load", "Reload the page to try again."));
  window.noteTest = {
    state: () => run, last: () => last, checker, stop, stopCheck, openMic, trouble, say, saveAs, nameOf, piano, tick,
    audio() { audio ||= new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); return audio; },
    // Everything that plays goes through one way out, so it can be cut off together.
    output(next) { out = next || openOut(); return out; }
  }; // for tests
})();
