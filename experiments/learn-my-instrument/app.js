// Learn my instrument: asks for a few known notes, learns settings from them, then checks on different ones with and without.
(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const I = FormClickInstrument;
  const test = { seconds: 60 };
  window.instrumentTest = test; // for tests

  // ---- What to play ----
  // notes: what should be heard, as MIDI numbers. line: one after another. echo: the page plays it first.
  const STRINGS = [40, 45, 50, 55, 59, 64];
  const shape = (name, frets) => ({ name: `${name} chord`, frets, notes: [...frets].flatMap((fret, string) => (fret === "x" ? [] : [STRINGS[string] + Number(fret)])) });
  const keys = (name, notes, extra) => ({ name, notes, keys: notes, ...extra });
  const KINDS = {
    voice: {
      name: "Voice", intro: "Sing a few notes, then copy some short tunes to see if it helped. It takes about two minutes. Use headphones if you have them.",
      learn: [
        { name: "Your lowest note", say: "Hold a comfortable low “la” for two seconds.", learns: "low" },
        { name: "Your highest note", say: "Hold a comfortable high “la” for two seconds.", learns: "high" },
        { name: "Five notes up and back", say: "Listen, then sing it back on “la”.", tune: [0, 2, 4, 5, 7, 5, 4, 2, 0] },
        { name: "The same, softly", say: "Listen, then sing it back quietly.", tune: [0, 2, 4, 5, 7, 5, 4, 2, 0] }
      ],
      check: [
        { name: "Tune 1", say: "Listen, then sing it back.", tune: [0, 4, 7, 4, 0] },
        { name: "Tune 2", say: "Listen, then sing it back.", tune: [7, 5, 4, 2, 4, 0] },
        { name: "Tune 3, repeated notes", say: "Listen, then sing it back. Sing every repeated note.", tune: [0, 0, 4, 4, 7, 7, 4] },
        { name: "Tune 4", say: "Listen, then sing it back.", tune: [4, 5, 7, 9, 7, 2, 0] }
      ]
    },
    guitar: {
      name: "Guitar", intro: "Play a few notes and chords, then some different ones to see if it helped. It takes about two minutes. Use standard tuning with no capo.",
      learn: [
        { name: "Low E string", say: "Play it open and let it ring.", frets: "0-----", notes: [40] },
        { name: "Your highest note", say: "Play the highest note you normally use.", learns: "high" },
        { name: "G string, softly", say: "Play it open, as quietly as you’d ever play.", frets: "---0--", notes: [55] },
        shape("E", "022100"), shape("A", "x02220"), shape("C", "x32010"), shape("G", "320003")
      ],
      check: [
        shape("D", "xx0232"), shape("A minor", "x02210"), shape("E minor", "022000"), shape("D minor", "xx0231"),
        { name: "Open strings", say: "Play them one at a time, low to high.", frets: "000000", notes: STRINGS, line: true }
      ]
    },
    piano: {
      name: "Piano", intro: "Play a few notes and chords, then some different ones to see if it helped. It takes about two minutes.",
      learn: [
        { name: "Your lowest note", say: "Play the lowest note you normally use.", learns: "low" },
        { name: "Your highest note", say: "Play the highest note you normally use.", learns: "high" },
        keys("Middle C, softly", [60], { say: "Play it as quietly as you’d ever play." }),
        keys("C chord", [60, 64, 67]), keys("F chord", [53, 57, 60]), keys("G chord", [55, 59, 62]), keys("A minor chord", [57, 60, 64])
      ],
      check: [
        keys("D minor chord", [62, 65, 69]), keys("G7 chord", [55, 59, 62, 65]), keys("C major 7 chord", [60, 64, 67, 71]), keys("E minor chord", [52, 55, 59]),
        keys("Five notes up", [60, 62, 64, 65, 67], { say: "Play them one at a time.", line: true })
      ]
    }
  };

  // ---- State ----
  const store = "formclick-learn-my-instrument-v1";
  let kept = { kind: "guitar", setups: {} };
  try { Object.assign(kept, JSON.parse(localStorage.getItem(store))); } catch { /* private window */ }
  if (!KINDS[kept.kind]) kept.kind = "guitar";
  const keep = () => { try { localStorage.setItem(store, JSON.stringify(kept)); } catch { /* private window */ } };
  let step = "choose", audio = null, mic = null, awake = null, level = 0;
  let job = null; // { stage, list, at } while asking
  let takes = { learn: [], check: [] }; // { item, want, frames, sound }
  let settings = null, results = [], freely = null;
  const asked = []; // saved with the recording

  function show(next, title, text = "", progress = "") {
    step = next;
    document.body.dataset.step = next;
    $("title").textContent = title; $("say").textContent = text; $("progress").textContent = progress;
  }
  const choose = (title = "Learn my instrument", text = KINDS[kept.kind].intro) => { show("choose", title, text); $("resume").hidden = !kept.setups[kept.kind]; };

  // ---- The note model ----
  let worker = null, loaded = null, sent = 0;
  const replies = new Map();
  function load() {
    loaded ||= new Promise((resolve, reject) => {
      worker = new Worker("worker.js");
      const fail = (reason) => { loaded = null; worker.terminate(); replies.forEach(({ reject: drop }) => drop(new Error(reason))); replies.clear(); reject(new Error(reason)); };
      worker.onerror = () => fail("The note model didn't load");
      worker.onmessage = ({ data }) => {
        if (data.type === "ready") resolve();
        else if (data.type === "failed" && data.id === undefined) fail(data.reason);
        else { const reply = replies.get(data.id); replies.delete(data.id); if (data.type === "frames") reply?.resolve(data.frames); else reply?.reject(new Error(data.reason)); }
      };
    });
    return loaded;
  }
  async function read(sound) {
    await load();
    const id = ++sent;
    return new Promise((resolve, reject) => { replies.set(id, { resolve, reject }); worker.postMessage({ id, sound, rate: audio.sampleRate }); });
  }

  // ---- Listening ----
  let tape = [], heard = 0, zero = 0; // heard: samples on the tape
  let room = 0.001, calm = [], take = null, onsets = [], deaf = 0; // deaf: until when to ignore the microphone, while a tune plays
  const now = () => heard / audio.sampleRate;
  function slice(from, to) {
    const size = tape[0]?.length || 1024, rate = audio.sampleRate, begin = Math.max(0, Math.floor(from * rate)), out = new Float32Array(Math.max(0, Math.min(heard, Math.floor(to * rate)) - begin));
    for (let i = 0; i < out.length; i += 1) out[i] = tape[Math.floor((begin + i) / size)][(begin + i) % size];
    return out;
  }
  function hearSound(block) {
    if (!block.length || heard > audio.sampleRate * 900) return;
    tape.push(block.slice()); heard += block.length;
    let sum = 0;
    for (const value of block) sum += value * value;
    const loud = Math.sqrt(sum / block.length);
    calm = [...calm.slice(-250), loud]; // the last five seconds or so
    room = Math.max(0.0001, Math.min(0.004, [...calm].sort((a, b) => a - b)[Math.floor(calm.length * 0.1)]));
    if (job && !job.busy) follow(loud);
    if (freely) { const left = Math.ceil(test.seconds - (now() - freely.from)); $("clock").textContent = `${Math.max(0, left)} seconds left`; if (left <= 0) stopFree(); }
  }
  // Waits for a sound, then for it to finish.
  function follow(loud) {
    const time = now();
    if (time < deaf) { calm = calm.slice(0, -1); return; }
    const item = job.list[job.at], voice = kept.kind === "voice";
    if (!take) {
      // An instrument is marked by its attack. Some microphones send nothing at all between sounds, which hides the attack, so a jump from quiet counts too.
      const sounding = loud > Math.max(room * 4, 0.003);
      if (!sounding) { job.rising = 0; job.calm = true; } else if (voice || (job.calm && time > job.after)) job.rising += 1;
      const wanted = job.rising >= 3 || (!voice && onsets.some((onset) => onset.time > job.after && onset.db > job.loudest - 40));
      if (wanted) { take = { from: time, last: time, peak: loud }; $("say").textContent = "Listening…"; }
      return;
    }
    if (take.until) { if (time > take.until) { stopWalking(); finishTake(); } return; }
    take.peak = Math.max(take.peak, loud);
    if (voice ? loud > Math.max(room * 2.5, take.peak * 0.06) : onsets.at(-1)?.time > take.last && onsets.at(-1).time > job.after) take.last = voice ? time : onsets.at(-1).time;
    const rest = voice ? (item.tune ? 1.1 : 0.5) : item.line ? 2 : 1.6;
    if (time - take.last > rest || time - take.from > 14) finishTake();
  }
  async function finishTake() {
    const item = job.list[job.at], mine = job, from = take.from - 0.5, to = now();
    take = null; onsets = [];
    job.busy = true;
    $("say").textContent = "Got it…";
    const sound = slice(from, to);
    try {
      const frames = await read(sound);
      if (job !== mine) return;
      const want = item.tune ? item.tune.map((step_) => job.base + step_) : item.notes || null;
      asked.push({ stage: job.stage, bass: bassOn, name: item.name, from, to, want });
      takes[job.stage][job.at] = { item, want, frames, sound, rate: audio.sampleRate, room };
      job.at += 1;
      ask();
    } catch { if (job === mine) stopAll("The note model stopped", "Reload the page and try again."); }
  }

  async function listen() {
    if (mic) return true;
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    audio.resume();
    load().catch(() => {});
    try {
      mic = await FormClickListening.openMicrophone(audio, {
        onOnset: (onset) => onsets.push({ time: onset.time - zero, db: onset.db }),
        onSound: (block, time) => { zero = time - now(); hearSound(block); },
        onLevel: (value) => { level = Math.max(level, Math.min(1, Math.sqrt(value * 2))); },
        onEnded: () => { mic = null; stopAll("The microphone stopped", "Press Start to begin again."); }
      });
      await audio.resume();
      navigator.wakeLock?.request("screen").then((lock) => { if (mic) awake = lock; else lock.release(); }, () => {});
      requestAnimationFrame(meter);
      return true;
    } catch (error) {
      const framed = window.self !== window.top;
      choose(...({
        MicrophoneDenied: ["Microphone not allowed", framed ? "If you just allowed it, press Start again. The Claude app blocks it, so open this page in Safari." : "Allow the microphone for this page in your browser’s settings, then press Start again."],
        MicrophoneNotFound: ["No microphone found", "Plug one in, then press Start again."],
        MicrophoneBusy: ["Microphone is busy", "Close the other app that’s using it, then press Start again."]
      }[error.name] || ["The microphone didn’t start", "Reload the page and try again."]));
      return false;
    }
  }
  function hush() { mic?.stop(); mic = null; awake?.release().catch(() => {}); awake = null; level = 0; }
  function meter() { if (!mic) return; $("level").style.transform = `scaleX(${level.toFixed(3)})`; level *= 0.9; requestAnimationFrame(meter); }

  // ---- Playing notes to copy, and what was heard ----
  const sounds = {};
  let playing = [];
  async function pianoNote(midi) {
    const near = Object.keys(FormClickPianoSamples.soft).map(Number).reduce((a, b) => (Math.abs(b - midi) < Math.abs(a - midi) ? b : a));
    sounds[near] ||= audio.decodeAudioData(Uint8Array.from(atob(FormClickPianoSamples.soft[near]), (letter) => letter.charCodeAt(0)).buffer);
    return { buffer: await sounds[near], speed: 2 ** ((midi - near) / 12) };
  }
  async function playNotes(notes, from = audio.currentTime + 0.1) {
    const ready = await Promise.all(notes.map(({ midi }) => pianoNote(midi)));
    from = Math.max(from, audio.currentTime + 0.05);
    ready.forEach(({ buffer, speed }, at) => {
      const source = audio.createBufferSource(), gain = audio.createGain(), { time, end } = notes[at];
      source.buffer = buffer; source.playbackRate.value = speed;
      gain.gain.setValueAtTime(0.7, from + time); gain.gain.setTargetAtTime(0, from + end, 0.06);
      source.connect(gain).connect(audio.destination);
      source.start(from + time); source.stop(from + end + 0.5);
      playing.push(source);
    });
    return from;
  }
  // A walking bass from the speakers, as there is when trading. It goes up and down a blues, from F1 to A2.
  const BASS = [29, 33, 36, 38, 39, 38, 36, 33, 34, 38, 41, 43, 44, 43, 41, 38];
  let walking = [], bassOn = false;
  async function walk() {
    stopWalking();
    const table = FormClickBassSamples, near = (midi) => Object.keys(table).map(Number).reduce((a, b) => (Math.abs(b - midi) < Math.abs(a - midi) ? b : a));
    const ready = await Promise.all(BASS.map(async (midi) => { const key = near(midi); sounds[`b${key}`] ||= audio.decodeAudioData(Uint8Array.from(atob(table[key]), (letter) => letter.charCodeAt(0)).buffer); return { buffer: await sounds[`b${key}`], speed: 2 ** ((midi - key) / 12) }; }));
    const from = audio.currentTime + 0.1;
    for (let beat = 0; beat < 40; beat += 1) {
      const { buffer, speed } = ready[beat % BASS.length], source = audio.createBufferSource(), gain = audio.createGain(), at = from + beat * 0.5;
      source.buffer = buffer; source.playbackRate.value = speed;
      gain.gain.setValueAtTime(0.9, at); gain.gain.setTargetAtTime(0, at + 0.44, 0.03);
      source.connect(gain).connect(audio.destination); source.start(at); source.stop(at + 0.6);
      walking.push(source);
    }
  }
  function stopWalking() { walking.forEach((source) => source.stop()); walking = []; }
  const quietDown = () => { stopWalking(); playing.forEach((source) => { try { source.stop(); } catch { /* not started */ } }); playing = []; };
  async function playTune() {
    const mine = job, item = job.list[job.at], BEAT = 0.55;
    quietDown();
    take = null; deaf = Infinity; job.rising = 0;
    await playNotes(item.tune.map((up, at) => ({ midi: job.base + up, time: at * BEAT, end: (at + 0.9) * BEAT })));
    if (job !== mine) return;
    deaf = now() + item.tune.length * BEAT + 0.6;
    if (bassOn && mine.stage === "check") setTimeout(() => { if (job === mine && job.list[job.at] === item) timed(item.tune.length * BEAT + 3); }, item.tune.length * BEAT * 1000 + 200);
  }
  // With bass playing, the page can't tell when the player starts, so each one gets a fixed time.
  async function timed(seconds) {
    const mine = job, at = job.at;
    await walk();
    if (job !== mine || job.at !== at) return;
    $("say").textContent = job.list[at].tune ? "Now sing it back." : "Play it now.";
    deaf = 0;
    take = { from: now() + 0.5, until: now() + seconds };
  }

  // ---- Asking ----
  async function begin(stage, withBass = false) {
    bassOn = withBass;
    if (!(await listen())) return;
    if (stage === "learn") { takes = { learn: [], check: [] }; tape = []; heard = 0; calm = []; asked.length = 0; settings = null; }
    takes.check = [];
    onsets = []; take = null;
    job = { stage, list: KINDS[kept.kind][stage], at: 0, after: now() + 0.6, loudest: -60, rising: 0, base: 55 };
    if (stage === "check") job.base = baseNote();
    ask();
  }
  // Tunes sit a little above the singer's lowest note, and inside their range.
  function baseNote() {
    const { low = 50, high = 69 } = settings?.lowest ? { low: settings.lowest, high: settings.highest } : rangeOf(takes.learn);
    return Math.max(low, Math.min(low + 4, high - 9));
  }
  function rangeOf(list) {
    const range = {};
    list.forEach((each) => { if (each?.item.learns) { const midi = I.steadyNote(kept.kind, each.frames); if (midi !== null) range[each.item.learns] = midi; } });
    return range;
  }
  function ask() {
    const { stage, list, at } = job, item = list[at];
    if (!item) { done(stage); return; }
    job.busy = false; job.rising = 0; job.calm = false; take = null;
    job.after = Math.max(job.after, now() + 0.35);
    job.loudest = onsets.reduce((most, { db }) => Math.max(most, db), job.loudest);
    if (stage === "learn" && item.tune) job.base = baseNote();
    show(stage, item.name, item.say || "Play it once and let it ring.", `${stage === "learn" ? "Learning" : "Checking"} ${at + 1} of ${list.length}`);
    $("hear").hidden = !item.tune;
    $("redo").disabled = !at;
    draw(item);
    if (item.tune) playTune(); else if (bassOn && stage === "check") { deaf = Infinity; timed(item.line ? 7 : 4); } else deaf = 0;
  }
  function move(by) {
    if (!job) return;
    quietDown();
    const at = Math.max(0, job.at + by);
    if (by > 0) takes[job.stage][job.at] = null;
    job = { ...job, at, after: now() + 0.6 }; // a new job, so that anything still being worked out for the old one is dropped
    ask();
  }
  function done(stage) {
    const given = takes[stage].filter(Boolean);
    if (!given.length) { stopAll(); return; }
    if (stage === "learn") {
      settings = { ...I.learn(kept.kind, given), ...(({ low, high }) => (low && high > low ? { lowest: low, highest: high } : {}))(rangeOf(takes.learn)) };
      kept.setups[kept.kind] = settings;
      keep();
      begin("check");
      return;
    }
    job = null; hush();
    results = given.map((each) => ({ name: each.item.name, count: each.want.length, scores: ways(each).map((notes) => I.score(each.item, each.want, notes)) }));
    showResults();
  }
  // The three being compared, on the same sound.
  const ways = ({ frames, sound, rate }) => [I.today(kept.kind, frames, sound, rate), I.hear(kept.kind, frames), I.hear(kept.kind, frames, settings)];
  function stopAll(title, text) { job = null; freely = null; quietDown(); hush(); choose(title, text); }

  function showResults() {
    const total = [0, 1, 2].map((way) => results.reduce((sum, { count, scores }) => ({ right: sum.right + scores[way].right, extra: sum.extra + scores[way].extra, count: sum.count + count }), { right: 0, extra: 0, count: 0 }));
    const mark = ({ right, extra, count }) => (2 * right) / Math.max(1, count + right + extra);
    const gain = (mark(total[2]) - mark(total[1])) * 100;
    show("result", gain > 1 ? "Your setup helped" : gain < -1 ? "Your setup made it worse" : "Your setup made no difference", `${bassOn ? "This was with bass playing. " : ""}The bars mark down both missed notes and extra ones.${kept.kind === "voice" ? " A note you sang differently from the tune counts as missed." : ""}`);
    $("scores").replaceChildren(...["App today", "New listening, no setup", "New listening, your setup"].map((name, way) => {
      const row = document.createElement("div");
      if (way === 2) row.className = "new";
      const { right, extra, count } = total[way];
      row.innerHTML = `<span>${name}</span><b>${right} of ${count} right, ${extra} extra</b><i class="bar"><i style="width:${Math.round(mark(total[way]) * 100)}%"></i></i>`;
      return row;
    }));
    $("rows").replaceChildren(...results.map(({ name, count, scores }) => {
      const row = document.createElement("tr");
      [name, ...scores.map(({ right, extra }) => `${right} of ${count}${extra ? `, ${extra} extra` : ""}`)].forEach((text) => { row.insertCell().textContent = text; });
      return row;
    }));
    $("learned").textContent = I.describe(settings);
  }

  // ---- Playing freely ----
  async function playFree() {
    quietDown();
    if (!(await listen())) return;
    freely = { from: now() };
    show("play", "Play anything", "Chords, single notes or both. Then see what it heard.");
  }
  async function stopFree() {
    if (!freely) return;
    const mine = { sound: slice(freely.from, now()), rate: audio.sampleRate };
    freely = null; hush();
    asked.push({ stage: "free", to: now(), from: now() - mine.sound.length / mine.rate });
    show("heard", "Working it out…");
    try { mine.frames = await read(mine.sound); } catch { choose("The note model stopped", "Reload the page and try again."); return; }
    last = mine; last.ways = ways(mine);
    show("heard", "What it heard", `App today heard ${last.ways[0].length} notes, no setup ${last.ways[1].length}, and your setup ${last.ways[2].length}.`);
    drawRoll();
  }
  let last = null;
  function drawRoll(line) {
    if (!last?.ways) return;
    const canvas = $("roll"), ratio = window.devicePixelRatio || 1, width = canvas.clientWidth, height = canvas.clientHeight, pen = canvas.getContext("2d");
    if (canvas.width !== Math.round(width * ratio)) { canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio); }
    pen.setTransform(ratio, 0, 0, ratio, 0, 0); pen.clearRect(0, 0, width, height);
    const all = last.ways.flat().map(({ midi }) => midi), low = Math.min(...all, 60) - 1, high = Math.max(...all, 60) + 1, long = last.sound.length / last.rate, tall = height / 3;
    const same = (note, others) => others.some((other) => other.midi === note.midi && Math.abs(other.time - note.time) < 0.1);
    last.ways.forEach((notes, way) => {
      pen.fillStyle = "#1b1d1c"; pen.fillRect(0, way * tall, width, tall - 8);
      pen.fillStyle = "#aaa79c"; pen.font = "15px Inter, sans-serif"; pen.textBaseline = "top"; pen.fillText(["App today", "No setup", "Your setup"][way], 8, way * tall + 6);
      notes.forEach((note) => {
        pen.fillStyle = way && !same(note, last.ways[3 - way]) ? "#d6b25e" : "#8eb8ed";
        const space = tall - 42;
        pen.fillRect((note.time / long) * width, way * tall + 28 + (1 - (note.midi - low) / (high - low)) * (space - 4), Math.max(3, ((note.end - note.time) / long) * width - 1), 4);
      });
    });
    if (line !== undefined) { pen.fillStyle = "#f3f0e8"; pen.fillRect((line / long) * width, 0, 2, height); }
  }
  async function replay(which) {
    quietDown();
    await audio.resume();
    let from = audio.currentTime + 0.1;
    if (which === "mine") {
      const buffer = audio.createBuffer(1, last.sound.length, last.rate), source = audio.createBufferSource();
      const peak = last.sound.reduce((most, value) => Math.max(most, Math.abs(value)), 0.001);
      buffer.copyToChannel(last.sound.map((value) => (value * 0.8) / peak), 0);
      source.buffer = buffer; source.connect(audio.destination); source.start(from);
      playing.push(source);
    } else from = await playNotes(last.ways[which === "plain" ? 1 : 2], from);
    const mine = playing;
    const tick = () => { const at = audio.currentTime - from; if (playing !== mine || step !== "heard" || at > last.sound.length / last.rate) { drawRoll(); return; } drawRoll(Math.max(0, at)); requestAnimationFrame(tick); };
    tick();
  }

  // ---- Pictures ----
  function draw({ frets, keys: pressed }) {
    let inside = "";
    if (frets) {
      const x = (string) => 60 + string * 36, y = (fret) => 60 + fret * 46;
      for (let fret = 0; fret <= 4; fret += 1) inside += `<line class="${fret ? "fret" : "nut"}" x1="${x(0)}" x2="${x(5)}" y1="${y(fret)}" y2="${y(fret)}"/>`;
      [...frets].forEach((fret, string) => {
        inside += `<line class="string" x1="${x(string)}" x2="${x(string)}" y1="${y(0)}" y2="${y(4)}"/>`;
        if (fret === "0") inside += `<circle class="open" cx="${x(string)}" cy="36" r="9"/>`;
        else if (fret === "x" || fret === "-") inside += `<text x="${x(string)}" y="42">✕</text>`;
        else inside += `<circle class="dot" cx="${x(string)}" cy="${y(fret - 0.5)}" r="14"/>`;
        inside += `<text x="${x(string)}" y="272">${"EADGBE"[string]}</text>`;
      });
      $("picture").innerHTML = `<svg viewBox="0 0 300 285" role="img" aria-label="Guitar chord diagram. Strings low to high: ${[...frets].map((fret) => (fret === "0" ? "open" : fret === "x" || fret === "-" ? "not played" : `fret ${fret}`)).join(", ")}">${inside}</svg>`;
    } else if (pressed) {
      const WHITE = [0, 2, 4, 5, 7, 9, 11], all = Array.from({ length: 25 }, (_, at) => 48 + at), whites = all.filter((midi) => WHITE.includes(midi % 12));
      const wide = 400 / whites.length;
      whites.forEach((midi, at) => { inside += `<rect class="white ${pressed.includes(midi) ? "ask" : ""}" x="${at * wide}" y="20" width="${wide}" height="150" rx="3"/>`; if (midi === 60) inside += `<text x="${(at + 0.5) * wide}" y="192">Middle C</text>`; });
      all.filter((midi) => !WHITE.includes(midi % 12)).forEach((midi) => { inside += `<rect class="black" x="${whites.filter((white) => white < midi).length * wide - wide * 0.3}" y="20" width="${wide * 0.6}" height="95" rx="3"/>`; });
      $("picture").innerHTML = `<svg viewBox="0 0 400 200" role="img" aria-label="Keyboard with the keys to press marked">${inside}</svg>`;
    } else $("picture").innerHTML = "";
  }

  // ---- Saving ----
  // A WAV file, with what was asked for and when tucked in at the end.
  async function save() {
    const sound = slice(0, now()), notes = new TextEncoder().encode(JSON.stringify({ kind: kept.kind, rate: audio.sampleRate, asked, settings }));
    const view = new DataView(new ArrayBuffer(52 + sound.length * 2 + notes.length + (notes.length % 2)));
    const text = (at, value) => [...value].forEach((letter, index) => view.setUint8(at + index, letter.charCodeAt(0)));
    text(0, "RIFF"); view.setUint32(4, view.byteLength - 8, true); text(8, "WAVEfmt ");
    view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true); view.setUint32(24, audio.sampleRate, true);
    view.setUint32(28, audio.sampleRate * 2, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true); text(36, "data"); view.setUint32(40, sound.length * 2, true);
    sound.forEach((value, at) => view.setInt16(44 + at * 2, Math.max(-1, Math.min(1, value)) * 32767, true));
    const at = 44 + sound.length * 2;
    text(at, "inst"); view.setUint32(at + 4, notes.length, true); notes.forEach((value, index) => view.setUint8(at + 8 + index, value));
    const data = new Blob([view], { type: "audio/wav" }), filename = `learn-my-${kept.kind}.wav`;
    try {
      const downloads = window.claude?.use ? await window.claude.use("downloads") : null;
      if (downloads) { await downloads.save({ filename, data }); return; }
      const link = document.createElement("a");
      link.href = URL.createObjectURL(data); link.download = filename; link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 60000);
    } catch { $("saved").textContent = "It wasn’t saved. Press Save my recording to try again."; }
  }

  // ---- Buttons ----
  $("kinds").append(...Object.entries(KINDS).map(([id, { name }]) => {
    const button = document.createElement("button");
    button.type = "button"; button.textContent = name; button.dataset.kind = id;
    button.addEventListener("click", () => { kept.kind = id; keep(); paint(); choose(); });
    return button;
  }));
  const paint = () => document.querySelectorAll("[data-kind]").forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.kind === kept.kind)));
  const all = (name, run) => document.querySelectorAll(name).forEach((button) => button.addEventListener("click", run));
  $("start").addEventListener("click", () => begin("learn"));
  $("resume").addEventListener("click", () => { settings = kept.setups[kept.kind]; asked.length = 0; tape = []; heard = 0; playFree(); });
  $("hear").addEventListener("click", () => { if (job && !job.busy) { job = { ...job }; playTune(); } });
  $("redo").addEventListener("click", () => move(-1));
  $("skip").addEventListener("click", () => move(1));
  $("quit").addEventListener("click", () => stopAll());
  $("done").addEventListener("click", stopFree);
  $("save").addEventListener("click", save);
  all(".free", playFree);
  all(".again", () => { quietDown(); begin("check"); });
  all(".bass", () => { quietDown(); begin("check", true); });
  all(".restart", () => stopAll());
  document.querySelectorAll("[data-listen]").forEach((button) => button.addEventListener("click", () => replay(button.dataset.listen)));
  window.addEventListener("resize", () => drawRoll());
  document.addEventListener("visibilitychange", () => { if (document.hidden && mic) { if (freely) stopFree(); else stopAll(); } });
  Object.assign(test, { results: () => results, ask: () => (job && !job.busy && now() > deaf ? { stage: job.stage, at: job.at, ...job.list[job.at], base: job.base } : null), last: () => last, settings: () => settings, step: () => step });
  paint(); choose();
})();
