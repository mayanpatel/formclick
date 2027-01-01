// Learn my kit: asks for each drum, learns how it sounds, then compares the app's naming today with what it learned.
(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const HITS = 2; // on a real kit, one hit told the kinds of drum apart, and a second helped most with telling cymbals apart
  const KINDS = { kick: "Bass drum", snare: "Snare", tom: "Tom", cymbal: "Cymbal" };
  const TODAY = { low: "kick", mid: "snare", high: "cymbal" };
  // ask: what to play. pad: where it is on the picture.
  const DRUMS = [
    { id: "kick", name: "Bass drum", ask: "Bass drum", kind: "kick", pad: "kick" },
    { id: "snare", name: "Snare", ask: "Snare", kind: "snare", pad: "snare" },
    { id: "cross", name: "Cross-stick", ask: "Cross-stick on the snare", kind: "snare", pad: "snare" },
    { id: "htom", name: "High tom", ask: "High tom", kind: "tom", pad: "htom" },
    { id: "mtom", name: "Middle tom", ask: "Middle tom", kind: "tom", pad: "mtom", extra: true },
    { id: "ftom", name: "Floor tom", ask: "Floor tom", kind: "tom", pad: "ftom" },
    { id: "closed", name: "Hi-hat closed", ask: "Hi-hat, closed, with the stick", kind: "cymbal", pad: "hat" },
    { id: "open", name: "Hi-hat open", ask: "Hi-hat, open", kind: "cymbal", pad: "hat" },
    { id: "foot", name: "Hi-hat foot", ask: "Hi-hat with your foot", kind: "cymbal", pad: "hat" },
    { id: "ride", name: "Ride", ask: "Ride cymbal", kind: "cymbal", pad: "ride" },
    { id: "bell", name: "Ride bell", ask: "Bell of the ride", kind: "cymbal", pad: "ride" },
    { id: "crash", name: "Crash", ask: "Crash", kind: "cymbal", pad: "crash" },
    { id: "crash2", name: "Second crash", ask: "Second crash, or any other cymbal", kind: "cymbal", pad: "crash2", extra: true }
  ];
  // Steady time on the ride sounds unlike one clean hit, because it rings all the way through. So it's learned as well.
  const TIME = { id: "ride:time", name: "Ride", ask: "Play time on the ride", kind: "cymbal", pad: "ride", steady: true };
  const TIME_HITS = 12;
  const byId = Object.fromEntries([...DRUMS, TIME].map((drum) => [drum.id, drum]));
  const needs = (drum) => (drum.steady ? TIME_HITS : HITS);
  const PADS = [["kick", 200, 118, 50, "Bass"], ["hat", 62, 178, 42, "Hi-hat", 1], ["snare", 136, 214, 42, "Snare"], ["htom", 146, 66, 36, "Tom"], ["mtom", 222, 46, 33, "Mid tom"], ["crash2", 366, 188, 30, "Crash 2", 1], ["ftom", 286, 214, 50, "Floor tom"], ["crash", 62, 60, 48, "Crash", 1], ["ride", 322, 92, 62, "Ride", 1]];

  // ---- What's kept on this device ----
  const store = "formclick-learn-my-kit-v1";
  let kept = { have: DRUMS.filter(({ extra }) => !extra).map(({ id }) => id), examples: null, rate: 0 };
  try { Object.assign(kept, JSON.parse(localStorage.getItem(store))); } catch { /* private window */ }
  kept.have = kept.have.filter((id) => byId[id] && !byId[id].steady);
  const keep = () => { try { localStorage.setItem(store, JSON.stringify(kept)); } catch { /* private window */ } };

  let step = "choose";
  let audio = null;
  let mic = null;
  let examples = {};
  let match = () => null;
  const ready = () => { match = FormClickKit.createMatcher(examples, (id) => byId[id].kind === "cymbal"); };
  let job = null; // { list, at, hits } while learning or checking
  let results = [];
  let heard = []; // free play: { time, today, drum }
  let level = 0;
  let swing = null; // when the minute of swing began, once it has
  let asked = []; // what was asked for and when, saved with the recording

  function show(next, title, text, progress = "") {
    step = next;
    document.body.dataset.step = next;
    $("title").textContent = title;
    $("say").textContent = text;
    $("progress").textContent = progress;
    drawKit();
  }

  // ---- Listening ----
  // The last few seconds of sound, so a hit can be looked at just after it happens. All of it's kept too, for saving.
  const RING = 1 << 18;
  const ring = new Float32Array(RING);
  let written = 0;
  let tape = [];
  let waiting = [];
  let anchor = { time: 0, index: 0 };
  const timeOf = (index) => anchor.time + (index - anchor.index) / audio.sampleRate;
  const sampleOf = (time) => anchor.index + Math.round((time - anchor.time) * audio.sampleRate);
  const read = (i) => (i < 0 || i >= written || i < written - RING ? 0 : ring[i % RING]);
  const peakOf = (from, to) => { let peak = 0; for (let i = from; i < to; i += 1) peak = Math.max(peak, Math.abs(read(i))); return peak; };

  function hearSound(block, time) {
    // Sound can arrive with small gaps, so the time of each sample is worked out afresh, as the detector does.
    if (!written || Math.abs(time - timeOf(written)) > 0.0005) anchor = { time, index: written };
    for (let i = 0; i < block.length; i += 1) ring[(written + i) % RING] = block[i];
    written += block.length;
    if (tape.length * block.length < audio.sampleRate * 480) tape.push(block);
    const now = timeOf(written);
    // The detector hears this block next, so hits wait here until enough sound has followed them.
    setTimeout(() => settle(now), 0);
  }
  function onHit(hit) {
    if (hit.replaces) waiting = waiting.filter(({ time }) => hit.time - time > 0.05);
    waiting.push({ ...hit, sample: sampleOf(hit.time) });
  }
  function settle(now) {
    if (isPlaying()) {
      while (waiting.length && waiting[0].time + FormClickKit.NEEDS + 0.01 < now) name(waiting.shift());
    } else if (job && byId[job.list[job.at]]?.steady) {
      while (job && waiting.length && waiting[0].time + FormClickKit.NEEDS + 0.01 < now) {
        const hit = waiting.shift();
        if (hit.time > job.after && hit.db > job.loudest - 30) { job.after = hit.time + 0.08; take(hit); }
      }
    } else if (job && waiting.length) {
      // One hit can set off a few sounds, such as the pedal and then the drum. The loudest within a quarter of a second is the hit.
      waiting = waiting.filter(isNew);
      if (!waiting.length || waiting[0].time + 0.3 > now) return;
      const first = waiting[0].time;
      const hit = waiting.filter(({ time }) => time < first + 0.25).reduce((best, each) => (each.db > best.db + 1 ? each : best));
      waiting = [];
      job.after = first + 0.55; // let it ring
      job.loudest = Math.max(job.loudest, hit.db);
      take(hit);
    }
  }
  // While one is being asked for, skip what's only the last hit still ringing, and noises far below any real hit.
  function isNew(hit) {
    if (hit.time < job.after || hit.db < Math.max(-50, job.loudest - 30)) return false;
    const at = hit.sample;
    const span = (seconds) => Math.round(seconds * audio.sampleRate);
    return peakOf(at, at + span(0.03)) > 2 * peakOf(at - span(0.06), at - span(0.004));
  }
  const printOf = (hit) => FormClickKit.describe(read, hit.sample, audio.sampleRate);

  async function listen() {
    if (mic) return true;
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    audio.resume();
    waiting = [];
    try {
      mic = await FormClickListening.openMicrophone(audio, {
        onOnset: onHit, onSound: hearSound, onLevel: (value) => { level = Math.max(level, Math.min(1, Math.sqrt(value * 2))); },
        onEnded: () => { mic = null; job = null; show("choose", "The microphone stopped", "Press Start to begin again."); }
      });
      await audio.resume();
      navigator.wakeLock?.request("screen").then((lock) => { awake = lock; }, () => {});
      requestAnimationFrame(frame);
      return true;
    } catch (error) {
      const framed = window.self !== window.top;
      const [title, text] = {
        MicrophoneDenied: ["Microphone not allowed", framed ? "If you just allowed it, press Start again. The Claude app blocks it, so open this page in Safari." : "Allow the microphone for this page in your browser's settings, then press Start again."],
        MicrophoneNotFound: ["No microphone found", "Plug one in, then press Start again."],
        MicrophoneBusy: ["Microphone is busy", "Close the other app that's using it, then press Start again."]
      }[error.name] || ["The microphone didn't start", "Reload the page and try again."];
      show("choose", title, text);
      return false;
    }
  }
  let awake = null;
  function hush() {
    mic?.stop();
    mic = null;
    awake?.release().catch(() => {});
    awake = null;
    level = 0;
  }

  // ---- Learning and checking ----
  const firstTime = () => (written ? timeOf(written) : 0);
  async function learn() {
    if (!kept.have.length || !(await listen())) return;
    tape = []; asked = []; written = 0; // one recording runs from here to the end of the swing
    examples = {};
    job = { list: kept.have.flatMap((id) => (id === (kept.have.includes("bell") ? "bell" : "ride") && kept.have.includes("ride") ? [id, TIME.id] : [id])), at: 0, hits: 0, after: firstTime() + 0.3, loudest: -60 };
    ask("learn");
  }
  async function check() {
    if (!(await listen())) return;
    results = [];
    ready();
    const list = Object.keys(examples).filter((id) => !byId[id].steady);
    if (!window.kitTest.inOrder) for (let i = list.length - 1; i > 0; i -= 1) { const j = Math.floor(Math.random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
    job = { list, at: 0, hits: 0, after: firstTime() + 0.6, loudest: job?.loudest ?? -60 };
    ask("check");
  }
  function ask(kind) {
    const drum = byId[job.list[job.at]];
    if (!drum) { finish(kind); return; }
    const count = `${job.at + 1} of ${job.list.length}`;
    if (drum.steady) show(kind, drum.ask, "Ding, ding-a-ding, only the ride, until it moves on.", `Learning ${count}`);
    else if (kind === "learn") show(kind, drum.ask, job.hits ? "Now one softer hit." : job.at ? "One normal hit, then let it ring." : "One normal hit, then let it ring. Try not to talk.", `Learning ${count}`);
    else show(kind, drum.ask, "Play one hit.", `Checking ${count}`);
    $("dots").innerHTML = Array.from({ length: kind === "learn" ? needs(drum) : 1 }, (_, i) => `<i class="${i < job.hits ? "on" : ""}"></i>`).join("");
    $("redo").disabled = !job.at && !job.hits;
    $("skip").disabled = false;
    asked.push({ at: written / audio.sampleRate, kind, drum: drum.id, hit: job.hits });
  }
  function take(hit) {
    const id = job.list[job.at];
    const print = printOf(hit);
    asked.push({ at: hit.sample / audio.sampleRate, heard: id, db: Math.round(hit.db), today: hit.colour });
    if (step === "learn") {
      (examples[id] ||= []).push(print.print.map((value) => Math.round(value * 1000) / 1000));
      job.hits += 1;
      if (job.hits < needs(byId[id])) { ask("learn"); return; }
      if (byId[id].steady) job.after = hit.time + 1;
    } else {
      results.push({ id, today: TODAY[hit.colour], guess: match(print).drum });
    }
    job.at += 1;
    job.hits = 0;
    ask(step);
  }
  function redo() {
    if (!job) return;
    const now = byId[job.list[job.at]];
    const last = byId[job.list[job.at - 1]];
    if (job.hits) job.hits = now.steady ? 0 : job.hits - 1; else if (job.at && last.steady) { job.at -= 1; job.hits = 0; } else if (job.at) { job.at -= 1; job.hits = step === "learn" ? Math.max(0, (examples[job.list[job.at]]?.length || 0) - 1) : 0; } else return;
    const id = job.list[job.at];
    if (step === "learn") { if (examples[id]) examples[id].length = job.hits; if (!job.hits) delete examples[id]; } else results = results.filter((each) => each.id !== id);
    job.after = firstTime() + 0.4;
    waiting = [];
    ask(step);
  }
  function skip() {
    if (!job) return;
    if (step === "learn") delete examples[job.list[job.at]];
    job.at += 1;
    job.hits = 0;
    job.after = firstTime() + 0.4;
    waiting = [];
    ask(step);
  }
  function finish(kind) {
    if (kind === "learn") {
      if (!Object.keys(examples).length) { stopAll(); return; }
      kept.examples = examples;
      keep();
      check();
      return;
    }
    job = null;
    hush();
    if (!results.length) { rest(); return; }
    const kindOf = (id) => byId[id].kind;
    const right = (pass) => results.filter(pass).length;
    const before = right(({ id, today }) => today === kindOf(id));
    const after = right(({ id, guess }) => kindOf(guess) === kindOf(id));
    const exact = right(({ id, guess }) => guess === id);
    const all = results.length;
    show("result", after > before ? "It helped" : after === before ? "No difference this time" : "It did worse this time", "How many hits it gave the right kind of drum: bass drum, snare, tom or cymbal.");
    $("before").textContent = `${before} of ${all}`;
    $("after").textContent = `${after} of ${all}`;
    $("before-bar").style.width = `${(before / all) * 100}%`;
    $("after-bar").style.width = `${(after / all) * 100}%`;
    $("exact").textContent = `It named the exact drum or cymbal ${exact} of ${all} times.`;
    $("rows").replaceChildren(...results.map(({ id, today, guess }) => {
      const row = document.createElement("tr");
      [[byId[id].name, ""], [KINDS[today], today === kindOf(id) ? "yes" : "no"], [byId[guess].name, guess === id ? "yes" : "no"]].forEach(([text, name]) => {
        const cell = row.insertCell(); cell.textContent = text; cell.className = name;
      });
      return row;
    }));
  }
  // With a kit saved, the first screen goes straight to playing.
  function offerSaved() {
    document.querySelectorAll(".saved").forEach((button) => { button.hidden = !kept.examples; });
    $("start").textContent = kept.examples ? "Learn my kit again" : "Start";
  }
  function stopAll() { job = null; hush(); show("choose", "Learn my kit", "Hit each drum twice when asked. Then play each one again to see if it helped. It takes about two minutes."); offerSaved(); }

  // ---- Playing freely, and the minute of swing ----
  const isPlaying = () => step === "play" || step === "swing";
  async function open() {
    if (!(await listen())) return false;
    ready();
    job = null; heard = []; waiting = []; swing = null;
    return true;
  }
  async function playSwing() {
    if (!(await open())) return;
    asked.push({ at: written / audio.sampleRate, kind: "swing" });
    show("swing", "Play a minute of swing", "Ride, snare and bass drum, as you'd normally play. Put some fills round the toms near the end. The clock starts on your first hit.");
    $("clock").textContent = `${window.kitTest.seconds} seconds`;
  }
  async function play() {
    if (!(await open())) return;
    show("play", "Play anything", "Each hit shows on the line of the drum it heard.");
  }
  function name(hit) {
    const { drum, also } = match(printOf(hit));
    if (step === "swing" && swing === null && hit.db > -40) swing = hit.time;
    heard.push({ time: hit.time, level: hit.level, today: hit.colour, drum, also });
    asked.push({ at: hit.sample / audio.sampleRate, play: drum, also, today: hit.colour });
    if (heard.length > 2000) heard.shift();
    flash(byId[drum].pad);
    if (also) flash(byId[also].pad);
  }
  function rest() {
    const swung = step === "swing" && swing !== null;
    hush();
    if (swung) show("stopped", "That's everything", "Press Save my recording, then send the file to Claude.");
    else show("stopped", "Your kit is saved", "It's kept on this device. Play freely, or check it again.");
    drawRoll(heard.at(-1)?.time + 0.5 || 0);
  }

  // ---- Drawing ----
  $("kit").innerHTML = PADS.map(([id, x, y, r, label, cymbal]) => `<g id="pad-${id}" class="${cymbal ? "cymbal" : ""}"><circle cx="${x}" cy="${y}" r="${r}"/><text x="${x}" y="${y + 5}">${label}</text></g>`).join("");
  function drawKit() {
    const want = job && byId[job.list[job.at]]?.pad;
    PADS.forEach(([id]) => {
      const pad = $(`pad-${id}`).classList;
      const used = kept.have.some((each) => byId[each].pad === id);
      pad.toggle("off", !used);
      pad.toggle("none", !used && DRUMS.some((drum) => drum.pad === id && drum.extra));
      pad.toggle("ask", (step === "learn" || step === "check") && want === id);
      pad.toggle("known", Object.keys(examples).some((each) => byId[each].pad === id));
    });
  }
  function flash(id) {
    const pad = $(`pad-${id}`).classList;
    pad.add("hit");
    clearTimeout(flash[id]);
    flash[id] = setTimeout(() => pad.remove("hit"), 140);
  }
  const canvas = $("roll");
  function drawRoll(now) {
    const SECONDS = 8;
    const mine = DRUMS.filter(({ id }) => examples[id]).reverse();
    const lanes = [{ title: "App today" }, { name: "Cymbal", today: "high" }, { name: "Snare", today: "mid" }, { name: "Bass drum", today: "low" }, { title: "With your kit" }, ...mine];
    const tall = 28;
    const ratio = window.devicePixelRatio || 1;
    const width = canvas.clientWidth;
    const height = lanes.length * tall + 6;
    if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) { canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio); canvas.style.height = `${height}px`; }
    const pen = canvas.getContext("2d");
    pen.setTransform(ratio, 0, 0, ratio, 0, 0);
    pen.clearRect(0, 0, width, height);
    pen.textBaseline = "middle";
    const left = 122;
    const recent = heard.filter(({ time }) => time > now - SECONDS);
    lanes.forEach((lane, index) => {
      const y = index * tall + tall / 2 + 3;
      if (lane.title) { pen.fillStyle = index ? "#d6b25e" : "#f3f0e8"; pen.font = "600 15px Inter, sans-serif"; pen.fillText(lane.title, 0, y); return; }
      pen.fillStyle = "#aaa79c"; pen.font = "15px Inter, sans-serif"; pen.fillText(lane.name, 0, y);
      pen.fillStyle = "#282b28"; pen.fillRect(left, y, width - left, 1);
      pen.fillStyle = lane.today ? "#aaa79c" : "#d6b25e";
      recent.filter((hit) => (lane.today ? hit.today === lane.today : hit.drum === lane.id || hit.also === lane.id)).forEach((hit) => {
        const x = left + (1 - (now - hit.time) / SECONDS) * (width - left - 10);
        pen.beginPath(); pen.arc(x, y, 3 + hit.level * 6, 0, 7); pen.fill();
      });
    });
  }
  function frame() {
    if (!mic) { $("level").style.transform = ""; return; }
    $("level").style.transform = `scaleX(${level.toFixed(3)})`;
    level *= 0.9;
    if (isPlaying()) drawRoll(audio.currentTime);
    if (step === "swing" && swing !== null) {
      const left = Math.ceil(window.kitTest.seconds - (audio.currentTime - swing));
      $("clock").textContent = left === 1 ? "1 second left" : `${left} seconds left`;
      if (left <= 0) { rest(); return; }
    }
    requestAnimationFrame(frame);
  }

  // ---- Saving ----
  // A WAV file, with what was asked for and heard tucked in at the end so it can be lined up again.
  function wav() {
    const length = tape.reduce((sum, block) => sum + block.length, 0);
    const notes = new TextEncoder().encode(JSON.stringify({ rate: audio.sampleRate, asked }));
    const padded = notes.length + (notes.length % 2);
    const view = new DataView(new ArrayBuffer(52 + length * 2 + padded));
    const text = (at, value) => [...value].forEach((letter, index) => view.setUint8(at + index, letter.charCodeAt(0)));
    text(0, "RIFF"); view.setUint32(4, view.byteLength - 8, true); text(8, "WAVEfmt ");
    view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true); view.setUint32(24, audio.sampleRate, true);
    view.setUint32(28, audio.sampleRate * 2, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true); text(36, "data"); view.setUint32(40, length * 2, true);
    let at = 44;
    tape.forEach((block) => block.forEach((value) => { view.setInt16(at, Math.max(-1, Math.min(1, value)) * 32767, true); at += 2; }));
    text(at, "kitn"); view.setUint32(at + 4, notes.length, true);
    notes.forEach((value, index) => view.setUint8(at + 8 + index, value));
    return new Blob([view], { type: "audio/wav" });
  }
  async function save() {
    try {
      const data = wav();
      const downloads = window.claude?.use ? await window.claude.use("downloads") : null;
      if (downloads) await downloads.save({ filename: "learn-my-kit.wav", data });
      else {
        const link = document.createElement("a");
        link.href = URL.createObjectURL(data);
        link.download = "learn-my-kit.wav";
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 60000);
      }
    } catch { $("saved").textContent = "It wasn't saved. Press Save my recording to try again."; }
  }

  // ---- Buttons ----
  $("drums").append(...DRUMS.map(({ id, name: label }) => {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.textContent = label;
    const paint = () => chip.setAttribute("aria-pressed", String(kept.have.includes(id)));
    chip.addEventListener("click", () => {
      kept.have = DRUMS.map((drum) => drum.id).filter((each) => (each === id ? !kept.have.includes(id) : kept.have.includes(each)));
      $("start").disabled = !kept.have.length;
      keep(); paint(); drawKit();
    });
    paint();
    return chip;
  }));
  $("start").disabled = !kept.have.length;
  $("start").addEventListener("click", learn);
  $("resume").addEventListener("click", () => { examples = kept.examples; play(); });
  $("swing3").addEventListener("click", () => { examples = kept.examples; playSwing(); });
  $("redo").addEventListener("click", redo);
  $("skip").addEventListener("click", skip);
  $("quit").addEventListener("click", () => { if (step === "check") { job = null; rest(); } else stopAll(); });
  ["play", "resume2"].forEach((id) => $(id).addEventListener("click", play));
  ["again", "again2"].forEach((id) => $(id).addEventListener("click", check));
  ["done", "done2"].forEach((id) => $(id).addEventListener("click", rest));
  ["swing", "swing2"].forEach((id) => $(id).addEventListener("click", playSwing));
  $("save").addEventListener("click", save);
  document.querySelectorAll(".restart").forEach((button) => button.addEventListener("click", () => { examples = {}; stopAll(); }));
  window.addEventListener("resize", () => { if (step === "stopped") drawRoll(heard.at(-1)?.time + 0.5 || 0); });
  document.addEventListener("visibilitychange", () => { if (document.hidden && mic) { if (isPlaying() || step === "check") { job = null; rest(); } else stopAll(); } });
  offerSaved();
  window.kitTest = { inOrder: false, seconds: 60, results: () => results, heard: () => heard, asked: () => asked }; // for tests
  drawKit();
})();
