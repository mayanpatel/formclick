// Record once, then both engines listen to the same recording: the app's base engine, and the improved one.
(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const page = window.noteTest;
  const { checker } = page;
  const LONGEST = 60; // seconds
  const WIDE = 90; // pixels for each second
  let taping = null; // while recording
  let take = null; // { sound, rate, app, improved }
  let playing = null; // { kind, from, began, out }
  let place = 0; // where the line is, in seconds
  let job = 0;

  // ---- Choosing what to do ----
  function showMode(mode) {
    page.stop(); page.stopCheck(); cancel(); pause();
    document.body.dataset.mode = mode;
    $("compare").hidden = mode !== "compare";
    $("trade").hidden = mode !== "trade";
    $("beats").hidden = mode !== "trade";
    document.querySelectorAll("[data-mode]").forEach((button) => { if (button !== document.body) button.setAttribute("aria-pressed", String(button.dataset.mode === mode)); });
    idle();
  }
  function idle() {
    const comparing = document.body.dataset.mode === "compare";
    if (!$("start").disabled) $("start").textContent = comparing ? "Record" : "Start";
    page.say("Faster listening", comparing ? "Record once and compare what two engines heard." : "You play first, then Piano 1 answers.");
  }
  const tell = (text) => { $("compare-say").textContent = text; };

  // ---- Recording ----
  async function record() {
    if (taping) { finish(); return; }
    pause();
    const mine = ++job;
    const audio = page.audio();
    $("start").disabled = true;
    try {
      const blocks = [];
      const mic = await page.openMic((block) => {
        if (taping?.mine !== mine) return;
        blocks.push(block);
        const length = (blocks.length * block.length) / audio.sampleRate;
        if (Math.floor(length) !== taping.shown) { taping.shown = Math.floor(length); page.say("Recording", `${taping.shown} seconds. Tap Stop when you're done.`); }
        if (length >= LONGEST) finish();
      }, () => taping?.mine === mine && finish());
      if (mine !== job) { mic.close(); return; }
      taping = { mine, mic, blocks, shown: -1 };
      $("start").textContent = "Stop";
      $("result").hidden = true;
      tell("Play single notes. Include some fast ones and some repeated ones.");
    } catch (error) { if (mine === job) page.trouble(error); }
    finally { $("start").disabled = false; }
  }
  function cancel() { job += 1; taping?.mic.close(); taping = null; }
  function finish() {
    const { mic, blocks } = taping;
    taping = null;
    mic.close();
    idle();
    const sound = new Float32Array(blocks.reduce((sum, block) => sum + block.length, 0));
    blocks.reduce((at, block) => { sound.set(block, at); return at + block.length; }, 0);
    if (sound.length < 10000) { tell("That was too short. Tap Record and play a few notes."); return; }
    compare(sound, page.audio().sampleRate);
  }

  // ---- Listening to it twice ----
  // A little silence after the end lets both finish their last note.
  async function compare(sound, rate) {
    const mine = ++job;
    pause();
    $("result").hidden = true;
    const whole = new Float32Array(sound.length + Math.round(rate * 0.5));
    whole.set(sound);
    try {
      const app = await hearAsApp(whole, rate, (done) => mine === job && tell(`The base engine is listening: ${Math.round(done * 100)}%`), () => mine !== job);
      if (mine !== job) return;
      const improved = await hearImproved(whole, rate, (done) => mine === job && tell(`The improved engine is listening: ${Math.round(done * 100)}%`), mine);
      if (mine !== job) return;
      take = { sound, rate, length: sound.length / rate, app, improved };
      place = 0;
      $("result").hidden = false;
      drawAll();
      $("sheet").scrollLeft = 0;
    } catch { if (mine === job) tell("The improved engine can't run in this browser, so there's nothing to compare."); }
  }
  // The base engine: what the app runs in Instrument mode with improved note recognition switched off, in the same sized blocks.
  async function hearAsApp(sound, rate, progress, stopped) {
    const notes = [];
    const detector = FormClickListening.createDetector({
      sampleRate: rate, pitch: true,
      onOnset: ({ id, time, midi, db }) => notes.push({ id, time, midi, db }),
      onEnd: ({ id, time }) => { const note = notes.find((each) => each.id === id); if (note) note.end = time; }
    });
    for (let at = 0, count = 0; at + 1024 <= sound.length; at += 1024, count += 1) {
      detector.push(sound.subarray(at, at + 1024), at / rate);
      if (count % 50 === 49) { progress(at / sound.length); await new Promise((resolve) => setTimeout(resolve)); if (stopped()) return []; }
    }
    return notes.map((note) => ({ ...note, end: note.end ?? sound.length / rate }));
  }
  // What the app runs with improved note recognition switched on: quick marks, put right by the note model as it goes along.
  function hearImproved(sound, rate, progress, id) {
    const hearing = FormClickHearing.createHearing({ rate });
    let at = 0;
    return new Promise((resolve, reject) => {
      const send = () => checker.worker.postMessage({ type: "whole", sound, rate, id });
      checker.onWhole = (data) => {
        if (data.type === "failed") reject(new Error("failed"));
        else if (data.id !== id) return;
        else if (data.type === "progress") {
          for (; at + 1024 <= data.heard; at += 1024) hearing.push(sound.subarray(at, at + 1024), at / rate);
          hearing.correct(data.notes, data.horizon);
          progress(data.heard / sound.length);
        } else resolve(hearing.list().map((note) => ({ ...note, end: note.end ?? sound.length / rate })));
      };
      if (checker.state === "failed") reject(new Error("failed"));
      else if (checker.state === "ready") send();
      else { tell("Getting the improved engine ready…"); checker.onReady = send; }
    });
  }

  // ---- Drawing ----
  // Pairs up notes that start together. What's left over, or has another pitch, is where they disagree.
  function match(app, improved) {
    const used = new Set();
    const found = { same: 0, pitch: 0, appOnly: 0, improvedOnly: 0 };
    app.forEach((note) => {
      const near = improved.map((other, at) => ({ other, at, gap: Math.abs(other.time - note.time) })).filter(({ at, gap }) => gap < 0.1 && !used.has(at))
        .sort((a, b) => a.gap - b.gap)[0];
      if (near) used.add(near.at);
      note.same = Boolean(near) && note.midi !== undefined && Math.abs(near.other.midi - note.midi) < 0.6;
      if (near) near.other.same = note.same;
      found[!near ? "appOnly" : note.same ? "same" : "pitch"] += 1;
    });
    improved.forEach((note, at) => { if (!used.has(at)) { note.same = false; found.improvedOnly += 1; } });
    return found;
  }
  function drawAll() {
    const { app, improved, sound, length } = take;
    const found = match(app, improved);
    const many = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;
    const apart = [found.improvedOnly && `Only the improved engine heard ${many(found.improvedOnly, "more note")}.`, found.appOnly && `Only the base engine heard ${many(found.appOnly, "more note")}.`,
      found.pitch && `They name ${many(found.pitch, "note")} differently, or one of them gave no pitch.`].filter(Boolean);
    tell(!app.length && !improved.length ? "Neither engine heard any notes. Try again closer to the microphone."
      : `They agree on ${many(found.same, "note")}. ${apart.join(" ") || "They don't disagree on any."} Play your recording to hear who's right.`);
    const pitches = [...app, ...improved].map(({ midi }) => midi).filter((midi) => midi !== undefined);
    const low = Math.min(...pitches, 60), high = Math.max(...pitches, low + 12);
    const inside = $("sheet").firstElementChild;
    const width = Math.max($("sheet").clientWidth, Math.ceil(length * WIDE));
    inside.style.width = `${width}px`;
    take.scale = width / length;
    [["app-notes", app], ["improved-notes", improved]].forEach(([lane, notes]) => {
      let free = -99;
      $(lane).replaceChildren(...notes.map((note) => {
        const node = document.createElement("div");
        const blank = note.midi === undefined;
        const left = note.time * take.scale;
        node.className = `note${blank ? " hit" : ""}${note.same ? "" : " odd"}`;
        node.style.left = `${left}px`;
        node.style.width = `${Math.max(6, (note.end - note.time) * take.scale - 2)}px`;
        node.style.top = `${blank ? 92 : 88 - ((note.midi - low) / (high - low)) * 70}%`;
        const name = document.createElement("span");
        if (!blank && left - free > 2) { name.textContent = page.nameOf(note.midi); free = left + name.textContent.length * 8; }
        node.append(name);
        return node;
      }));
    });
    // The recording itself, so a note that neither caught can be seen too.
    const canvas = $("wave"), context = canvas.getContext("2d");
    canvas.width = Math.min(8000, width);
    canvas.style.width = `${width}px`;
    context.fillStyle = "#77756c";
    const peak = sound.reduce((most, value) => Math.max(most, Math.abs(value)), 0.0001), step = sound.length / canvas.width;
    for (let x = 0; x < canvas.width; x += 1) {
      let most = 0;
      for (let i = Math.floor(x * step); i < (x + 1) * step; i += 4) most = Math.max(most, Math.abs(sound[i] || 0));
      const tall = Math.max(1, (most / peak) * 46);
      context.fillRect(x, 24 - tall / 2, 1, tall);
    }
    moveLine();
  }
  function moveLine() {
    const sheet = $("sheet"), x = place * take.scale;
    sheet.querySelector(".line").style.transform = `translateX(${x}px)`;
    if (playing && (x < sheet.scrollLeft || x > sheet.scrollLeft + sheet.clientWidth * 0.85)) sheet.scrollLeft = x - sheet.clientWidth * 0.15;
  }

  // ---- Listening back ----
  function pause() {
    if (!playing) return;
    const audio = page.audio();
    const old = playing.out;
    old.gain.setTargetAtTime(0, audio.currentTime, 0.015);
    setTimeout(() => old.disconnect(), 200);
    playing = null;
    showPlaying();
  }
  const showPlaying = () => document.querySelectorAll("[data-play]").forEach((button) => button.setAttribute("aria-pressed", String(playing?.kind === button.dataset.play)));
  async function play(kind) {
    const audio = page.audio();
    pause();
    const mine = ++job;
    await audio.resume();
    if (mine !== job) return;
    if (place > take.length - 0.1) place = 0;
    const out = page.output();
    const from = place, began = audio.currentTime + 0.08;
    if (kind === "mine") {
      const buffer = audio.createBuffer(1, take.sound.length, take.rate), source = audio.createBufferSource(), gain = audio.createGain();
      buffer.copyToChannel(take.sound, 0);
      gain.gain.value = Math.min(60, 0.5 / take.sound.reduce((most, value) => Math.max(most, Math.abs(value)), 0.0001));
      source.buffer = buffer;
      source.connect(gain).connect(out);
      source.start(began, from);
    } else take[kind].filter(({ time }) => time >= from - 0.02).forEach(({ time, end, midi }) => {
      const when = Math.max(began, began + time - from);
      if (midi === undefined) page.tick(when, 0.7); else page.piano([Math.round(midi)], when, Math.max(0.1, end - time), 0.8);
    });
    playing = { kind, from, began, out };
    showPlaying();
    requestAnimationFrame(follow);
  }
  function follow() {
    if (!playing) return;
    const audio = page.audio();
    place = Math.max(playing.from, playing.from + audio.currentTime - (audio.outputLatency || 0) - playing.began);
    if (place >= take.length) { place = take.length; pause(); } else requestAnimationFrame(follow);
    moveLine();
  }

  document.querySelectorAll(".modes button").forEach((button) => button.addEventListener("click", () => showMode(button.dataset.mode)));
  document.querySelectorAll("[data-play]").forEach((button) => button.addEventListener("click", () => (playing?.kind === button.dataset.play ? pause() : play(button.dataset.play))));
  $("sheet").addEventListener("click", (event) => {
    const kind = playing?.kind || "mine";
    place = Math.max(0, Math.min(take.length - 0.05, (event.clientX - $("sheet").firstElementChild.getBoundingClientRect().left) / take.scale));
    play(kind);
  });
  $("save-compare").addEventListener("click", () => page.saveAs(take, `note-test-compare-${Math.round(take.length)}s.wav`, $("compare-say")));
  $("compare-turn").addEventListener("click", () => { const { sound, rate } = page.last().sound; showMode("compare"); compare(sound, rate); });
  addEventListener("resize", () => { if (take && !$("result").hidden) drawAll(); });
  document.addEventListener("visibilitychange", () => { if (document.hidden) { if (taping) finish(); pause(); } });
  page.record = record;
  page.take = () => take;
  new MutationObserver(() => { if (!$("start").disabled && $("start").textContent === "Start" && document.body.dataset.mode === "compare") $("start").textContent = "Record"; }).observe($("start"), { childList: true, attributes: true });
  showMode("compare");
})();
