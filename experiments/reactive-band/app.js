// The comparison page: one blues, one solo, two bands. Both bands are always being worked out, so switching is instant at the next bar.
(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const { BARS, BEATS, totalBars, roleAt, planAt } = FormClickBand;
  const COUNT_IN = 4; // clicks
  const INTRO = 4; // bars
  const SEED = 7;
  const AHEAD = 0.2; // seconds: each bar is worked out this long before it starts
  const MATCH = { before: 1, after: 1.035 }; // evens out the two bands: over the whole example performance they measured -21.8 and -22.1 dB
  const NAMES = ["C", "D♭", "D", "E♭", "E", "F", "F♯", "G", "A♭", "A", "B♭", "B"];
  const PLAIN = ["C", "Db", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];
  // Short stretches of the example solo worth hearing with both bands. Bars count from the top of chorus 1, the last one not included.
  const MOMENTS = [
    { name: "The sax gets busy", listen: "The new band should rise with it, about a bar later.", from: 3, to: 10 },
    { name: "The sax leaves space", listen: "The new band eases off, and its piano fills the gap.", from: 7, to: 14 },
    { name: "The peak arrives", listen: "The new band builds up to it, and everyone hits it together.", from: 20, to: 27 },
    { name: "The ending", listen: "The new band finishes. Today's just stops.", from: 43, to: 49 }
  ];
  const SHAPES = { build: [0.18, 0.5, 0.92, 0.62], peaks: [0.25, 0.8, 0.35, 0.95], hot: [0.85, 0.6, 0.25, 0.7] };

  // ---- Settings ----
  const store = "formclick-reactive-band-v1";
  const set = { version: "after", player: "sax", follow: "1", shape: "build", count: "4", trade: "on", key: "7", bpm: "120", levels: [...SHAPES.build] };
  try { Object.assign(set, JSON.parse(localStorage.getItem(store))); } catch { /* private window */ }
  const save = () => { try { localStorage.setItem(store, JSON.stringify(set)); } catch { /* private window */ } };
  // Any number of choruses keeps the same outline.
  function shapeLevels() {
    const from = SHAPES[set.shape];
    const count = Number(set.count);
    set.levels = Array.from({ length: count }, (_, at) => {
      const place = (at / (count - 1)) * (from.length - 1);
      const low = Math.floor(place);
      return Math.round((from[low] + ((from[low + 1] ?? from[low]) - from[low]) * (place - low)) * 100) / 100;
    });
  }
  const USUAL = { levels: SHAPES.build, trade: true }; // the moments always come from the same performance
  const thePlan = () => (run?.clip ? USUAL : { levels: set.levels, trade: set.trade === "on" });
  function change(name, value) {
    if (set[name] === value && name !== "shape") return;
    set[name] = value;
    if (name === "shape" || name === "count") shapeLevels();
    save();
    showSettings();
    if (run && name !== "follow") { // a new setting starts again from the count-in, apart from a change of soloist
      stop();
      if (name !== "player") start();
    }
  }
  function showSettings() {
    document.querySelectorAll("fieldset button").forEach((button) => button.setAttribute("aria-pressed", String(set[button.closest("fieldset").dataset.name] === button.value)));
    $("key").value = set.key;
    $("bpm").value = set.bpm;
    $("bpm-out").textContent = set.bpm;
    const mic = set.player === "mic";
    $("who").textContent = $("key-you").textContent = mic ? "You" : "Sax";
    $("chart-title").textContent = mic ? "When you play harder, so should the new band" : "When the sax plays harder, so does the new band";
    $("moments").hidden = mic;
    if (!run) ready_();
    showVersion();
    buildChart();
  }
  const other = (version) => (version === "before" ? "after" : "before");
  const title = (version) => (version === "before" ? "Today's band" : "New band");
  function ready_() {
    say("Ready when you are", set.player === "mic" ? "Tap a band, then stay quiet for the count-in and four bars while it learns your room. Headphones work best." : "Tap a band to hear the whole performance. Tap the other one at any time to switch.");
  }
  function showVersion() {
    const sounding = run ? run.sounding?.version ?? set.version : null;
    document.querySelectorAll("[data-version]").forEach((button) => {
      const mine = button.dataset.version;
      button.setAttribute("aria-pressed", String(mine === sounding));
      if (!ready) return;
      button.querySelector("em").textContent = mine === sounding ? "Playing" : run && mine === set.version ? "Next bar…" : run && !run.clip ? "Switch to this" : "Play";
    });
    $("stop").hidden = !run;
    document.body.dataset.sounding = sounding || "";
    [...$("moment-list").children].forEach((row, at) => {
      const on = run?.clip === MOMENTS[at];
      row.classList.toggle("on", on);
      row.querySelector("em").textContent = on ? `${title(set.version)}…` : "Hear both";
    });
  }

  // ---- Microphone ----
  // Hands over the microphone and the band's own sound together, so the listener can tell them apart.
  const relay = `registerProcessor("pair-relay", class extends AudioWorkletProcessor {
    constructor() { super(); this.mic = new Float32Array(1024); this.out = new Float32Array(1024); this.filled = 0; this.on = true; this.port.onmessage = () => { this.on = false; }; }
    process([mic, out]) {
      if (!this.filled) this.time = currentTime;
      const size = 128;
      for (let i = 0; i < size; i += 1) {
        this.mic[this.filled + i] = mic[0] ? mic[0][i] : 0;
        let sum = 0;
        for (const side of out) sum += side[i] / out.length;
        this.out[this.filled + i] = sum;
      }
      this.filled += size;
      if (this.filled >= 1024) { this.port.postMessage({ time: this.time, mic: this.mic.slice(), out: this.out.slice() }); this.filled = 0; }
      return this.on;
    }
  });`;
  // Everything that's played goes through here, so it can be recorded as well as listened to.
  async function openRelay(onBlock) {
    if (!audio.pairRelay) {
      const url = URL.createObjectURL(new Blob([relay], { type: "text/javascript" }));
      await audio.audioWorklet.addModule(url);
      URL.revokeObjectURL(url);
      audio.pairRelay = true;
    }
    const node = new AudioWorkletNode(audio, "pair-relay", { numberOfInputs: 2, outputChannelCount: [1] });
    const quiet = audio.createGain();
    quiet.gain.value = 0; // never played back, this only keeps it running
    node.port.onmessage = ({ data }) => onBlock(data);
    node.connect(quiet).connect(audio.destination);
    return { node, close() { node.port.onmessage = null; node.port.postMessage("stop"); node.disconnect(); quiet.disconnect(); } };
  }
  async function openMic(onEnded) {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error("unsupported");
    const session = navigator.audioSession;
    try { if (session) session.type = "play-and-record"; } catch { /* optional */ }
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: { ideal: 1 } } });
    const source = audio.createMediaStreamSource(stream);
    const [track] = stream.getAudioTracks();
    track.addEventListener("ended", onEnded);
    return {
      source, delay: Math.min(0.15, (track.getSettings?.().latency || 0.02) + (audio.outputLatency || audio.baseLatency || 0)),
      close() {
        source.disconnect();
        stream.getTracks().forEach((each) => each.stop());
        try { if (session) session.type = "auto"; } catch { /* optional */ }
      }
    };
  }
  function trouble(error) {
    const framed = window.self !== window.top;
    const [title_, text] = {
      NotAllowedError: ["Microphone not allowed", framed ? "If you just allowed it, tap the band again. In the Claude app it's blocked, so open this page in Safari, or choose the example sax." : "Allow the microphone for this page in your browser's settings, then tap the band."],
      NotFoundError: ["No microphone found", "Plug one in, or choose the example sax."],
      NotReadableError: ["Microphone is busy", "Close the other app that's using it, then tap the band again."]
    }[error.name] || ["The microphone didn't start", "Reload the page and try again, or choose the example sax."];
    say(title_, text);
  }
  const say = (head, text) => { if ($("turn").textContent !== head) $("turn").textContent = head; if ($("say").textContent !== text) $("say").textContent = text; };

  // ---- The performance ----
  let audio = null;
  let run = null;
  let ready = false;
  let starting = 0;
  const chartIn = (key) => [0, 5, 0, 0, 5, 5, 0, 0, 7, 5, 0, 7].map((step) => `${PLAIN[(Number(key) + step) % 12]}7`);
  const timeOf = (bar) => run.zero + bar * BEATS * run.beat;

  // clip: one of the moments, or nothing for the whole performance.
  async function start(clip = null) {
    stop();
    const mine = ++starting;
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    audio.resume();
    stopTake();
    let mic = null;
    let tape = null;
    try {
      if (set.player === "mic") mic = await openMic(() => { if (run?.starting === mine) { stop(); say("The microphone stopped", "Tap a band to carry on."); } });
      await audio.resume();
      tape = await openRelay((data) => { if (run?.starting !== mine) return; run.follower?.push(data.mic, data.out, data.time); run.take.add(data); });
    } catch (error) { mic?.close(); both = null; if (mine === starting) trouble(error); return; }
    if (mine !== starting) { mic?.close(); tape.close(); return; }
    const bpm = clip ? 120 : Number(set.bpm);
    const first = clip ? clip.from : -INTRO;
    run = { clip, starting: mine, mic, tape, bpm, beat: 60 / bpm, chart: chartIn(set.key), seed: SEED, history: [], marks: [], queue: [], sounding: null };
    run.follower = mic ? FormClickFollowing.createFollower({ rate: audio.sampleRate }) : null;
    run.out = BandSound.open(audio);
    connectTape();
    newTake();
    // The microphone first hears the count-in clicks' surroundings: a moment of the room on its own.
    const from = audio.currentTime + (mic ? 0.8 : 0.25);
    run.zero = from + (COUNT_IN - first * BEATS) * run.beat;
    for (let at = 0; at < COUNT_IN; at += 1) run.queue.push({ kind: "drums", drum: "cross", velocity: at ? 0.5 : 0.65, when: from + at * run.beat });
    cast();
    for (let bar = -INTRO; bar < first; bar += 1) prepare(bar, true);
    run.next = first;
    buildChart();
    showVersion();
    run.timer = setInterval(work, 25);
    work();
    requestAnimationFrame(show);
  }
  function connectTape() {
    run.out.tap.connect(run.tape.node, 0, 1);
    if (run.mic) { if (!run.mic.joined) run.mic.source.connect(run.tape.node, 0, 0); run.mic.joined = true; } else run.out.soloTap.connect(run.tape.node, 0, 0);
  }
  // Fresh players, who remember nothing.
  function cast() {
    const { chart, seed, bpm } = run;
    run.conductor = FormClickBand.createConductor();
    run.bands = { after: FormClickBand.createBand({ chart, seed, bpm }), before: FormClickToday.createToday({ chart, bpm }) };
    run.filler = FormClickBand.createFiller({ chart, seed, bpm });
    run.askedAt = -Infinity;
    run.fill = null;
    run.sax = run.mic ? null : FormClickExample.createExample({ chart, seed, bpm, plan: thePlan(), planAt, roleAt });
    run.replyBefore = null;
  }
  function stop() {
    starting += 1;
    if (!run) return;
    endTake();
    const old = run;
    run = null;
    clearInterval(old.timer);
    old.mic?.close();
    old.tape.close();
    old.out.close();
    $("level").style.transform = "";
    $("beats").querySelectorAll("i").forEach((dot) => { dot.className = ""; });
    ["you", "piano", "bass", "drums"].forEach((name) => { $(`do-${name}`).textContent = "–"; });
    ready_();
    showVersion();
    buildChart();
  }

  const heardFrom = (sax, bar, beat) => FormClickFollowing.describe(sax.bar(bar).map((note) => ({ time: note.at * beat, db: 26 * Math.log10(note.velocity) })), 0, BEATS * beat, beat, -5.5);
  // What was played in one bar, whoever played it.
  function listenTo(bar) {
    if (roleAt(thePlan(), bar) !== "you") return null;
    const from = bar * BEATS * run.beat;
    const to = from + BEATS * run.beat;
    if (run.sax) return heardFrom(run.sax, bar, run.beat);
    // The microphone runs a little behind, and the bar is read just before it ends.
    const late = run.follower.heard > 0.25 ? run.follower.lag : run.mic.delay;
    return run.follower.bar(run.zero + from + late - AHEAD * 0.5, Math.min(audio.currentTime, run.zero + to + late), run.beat);
  }
  // The drums' four bars answer the rhythm of yours.
  function replyTo(bar) {
    const first = bar - 4;
    let hits;
    if (run.sax) hits = Array.from({ length: 4 }, (_, at) => run.sax.bar(first + at).map((note) => ({ at: at * BEATS + note.at, level: note.velocity, colour: "mid" }))).flat();
    else {
      const late = run.follower.heard > 0.25 ? run.follower.lag : run.mic.delay;
      hits = run.follower.notes().map(({ time, db }) => ({ at: (time - late - timeOf(first)) / run.beat, db, colour: "mid" })).filter(({ at }) => at > -0.3 && at < 15.9);
    }
    if (hits.length < 3) return null;
    const song = { bpm: run.bpm, beatsPerBar: BEATS };
    const reply = FormClickReplying.choose(FormClickReplying.hear(hits, { bars: 4, ...song, late: 0, settled: true }), { ...song, before: run.replyBefore, random: FormClickWalking.randomFrom(run.seed + bar) });
    run.replyBefore = reply.kind;
    return reply;
  }
  // Works out one bar for both bands. quietly: only to catch up after a jump, so nothing is heard.
  function prepare(bar, quietly = false) {
    const plan = thePlan();
    const role = roleAt(plan, bar);
    if (!role) return false;
    const you = quietly && run.mic ? null : bar > 0 ? listenTo(bar - 1) : null;
    const wasBend = run.bend || 0;
    const call = run.conductor.next(plan, bar, you, Number(set.follow));
    run.bend = call.bend;
    const reply = role === "drums" && bar % 4 === 0 && !(quietly && run.mic) ? replyTo(bar) : null;
    const after = run.bands.after.bar(bar, call, { role, ahead: planAt(plan, bar + 1), reply });
    const before = role === "end" ? { events: [], doing: { piano: "Stopped", bass: "Stopped", drums: "Stopped" } } : run.bands.before.bar(bar);
    if (you) run.history[bar - 1] = { ...run.history[bar - 1], you: you.energy, rest: you.rest };
    run.history[bar] = { ...run.history[bar], band: call.energy };
    if (quietly) return true;
    const version = set.version;
    const chosen = version === "after" ? after : before;
    const at = timeOf(bar);
    const played = chosen.events.map((event) => ({ beat: BandTakes.round(event.at), player: event.kind, what: event.drum || event.notes, loud: BandTakes.round(event.velocity), ...(event.length ? { length: BandTakes.round(event.length) } : {}), ...(event.fill ? { fill: true } : {}) }));
    run.queue.push(...chosen.events.map((event, index) => ({ ...event, when: at + event.at * run.beat, level: MATCH[version], noted: played[index] })));
    const heard = you && { energy: BandTakes.round(you.energy), busy: BandTakes.round(you.busy), loud: BandTakes.round(you.loud), notes: you.notes, rest: you.rest, gap: you.gap };
    run.take.bars.push({
      at, bar, name: role === "intro" ? `Intro, bar ${bar + INTRO + 1}` : role === "end" ? "The end" : `Chorus ${Math.floor(bar / BARS) + 1}, bar ${(bar % BARS) + 1}`, role, version, chord: run.chart[((bar % BARS) + BARS) % BARS],
      heard, planned: BandTakes.round(call.planned), bend: BandTakes.round(call.bend), energy: BandTakes.round(call.energy), why: BandTakes.reason({ role, heard, ...call, wasBend }),
      doing: chosen.doing, reply: reply?.kind || null, played
    });
    if (run.sax) run.queue.push(...run.sax.bar(Math.max(0, bar)).filter(() => role === "you").map((note) => ({ ...note, kind: "sax", when: at + note.at * run.beat })));
    run.marks.push({ bar, version, role, doing: chosen.doing, at });
    if (run.marks.length > 8) run.marks.shift();
    return true;
  }
  function work() {
    if (!run) return;
    const now = audio.currentTime;
    if (run.follower && !run.learned && now > timeOf(0) - AHEAD - 0.05) { run.learned = true; run.follower.learn(); }
    while (run && !run.over && timeOf(run.next) <= now + AHEAD) { if (!(run.clip && run.next >= run.clip.to) && prepare(run.next)) run.next += 1; else run.over = timeOf(run.next) + (run.clip && run.clip.to <= totalBars(thePlan()) ? 0.05 : 1.5); }
    if (run) offerFill(now);
    run.queue.sort((a, b) => a.when - b.when);
    while (run.queue.length && run.queue[0].when <= now + 0.12) {
      const event = run.queue.shift();
      // If you come back in mid-phrase, the piano says enough to make sense and then stops.
      if (event.fill && event.place > 2 && silentBeats(event.when) < 1) { event.noted.skipped = true; continue; }
      if (event.kind === "piano" && !event.fill && run.fill && event.when > run.fill.from - 0.02 && event.when < run.fill.to) { event.noted.skipped = true; continue; }
      run.out.play(event, Math.max(now, event.when), run.beat, event.level);
    }
    if (run.over && now > run.over) {
      const { clip } = run;
      if (clip) {
        const again = set.version === "before";
        stop();
        if (again) { set.version = "after"; start(clip); } else say("Which did you prefer?", "Tap the same moment to hear it again, or try another.");
        return;
      }
      const more = both === "before";
      both = null;
      stop();
      if (more) { set.version = "after"; save(); showVersion(); both = "after"; start(); } else say("That's the end", "Both the sound and the log are kept under Recordings.");
    }
  }
  // How long you've been silent by a given moment, in beats, going only by what's been heard so far.
  function silentBeats(when) {
    const now = audio.currentTime;
    const bar = Math.floor((when - run.zero) / (BEATS * run.beat));
    let first = bar; // your silence can only be counted from when it became your turn
    while (first > 0 && roleAt(thePlan(), first - 1) === "you") first -= 1;
    let last = timeOf(first);
    if (run.sax) {
      for (let back = Math.max(first, bar - 3); back <= bar; back += 1) run.sax.bar(back).forEach((note) => {
        const from = timeOf(back) + note.at * run.beat;
        if (from <= now) last = Math.max(last, Math.min(when, from + note.length * run.beat));
      });
    } else {
      const late = run.follower.heard > 0.25 ? run.follower.lag : run.mic.delay;
      const heard = run.follower.notes().at(-1);
      if (heard) last = Math.max(last, heard.time - late + run.beat * 0.5); // a plucked note rings a little
    }
    return (when - last) / run.beat;
  }
  // Just before each beat, the piano sees whether there's a gap to fill.
  function offerFill(now) {
    const beat = Math.ceil((now + 0.13 - run.zero) / run.beat);
    if (beat === run.askedAt) return;
    run.askedAt = beat;
    const bar = Math.floor(beat / BEATS);
    const mark = run.marks.find((each) => each.bar === bar);
    if (!mark || mark.version !== "after" || mark.role !== "you") return;
    const when = run.zero + beat * run.beat;
    const phrase = run.filler.at(bar, beat - bar * BEATS, { silent: silentBeats(when), energy: run.history[bar].band });
    if (!phrase) return;
    const bars = run.take?.bars.find((each) => each.bar === bar);
    run.queue.push(...phrase.map((event, place) => {
      const noted = { beat: BandTakes.round(event.at), player: "piano", what: event.notes, loud: BandTakes.round(event.velocity), length: BandTakes.round(event.length), fill: true };
      bars?.played.push(noted);
      return { ...event, place, when: mark.at + event.at * run.beat, level: MATCH.after, noted };
    }));
    run.fill = { from: when, to: mark.at + (phrase.at(-1).at + 0.7) * run.beat };
    mark.doing = { ...mark.doing, piano: "Filling your gap" };
    if (bars) { bars.doing = mark.doing; bars.why += ` You'd been silent for ${silentBeats(when).toFixed(1)} beats by beat ${beat - bar * BEATS + 1}, so the piano filled in.`; }
    mark.filling = when;
  }
  // Goes to the top of a chorus, keeping time from the next beat.
  function jump(chorus) {
    if (!run || run.clip) return;
    if (run.follower && !run.learned) return; // it still needs the intro to learn the room
    endTake();
    const now = audio.currentTime;
    const beatNow = Math.ceil((now + 0.25 - run.zero) / run.beat);
    run.zero += (beatNow - chorus * BARS * BEATS) * run.beat;
    run.queue = [];
    run.marks = [];
    run.over = 0;
    run.history = run.history.slice(0, run.mic ? chorus * BARS : 0);
    cast();
    for (let bar = -INTRO; bar < chorus * BARS; bar += 1) prepare(bar, true);
    run.out.close();
    run.out = BandSound.open(audio);
    connectTape();
    newTake();
    run.next = chorus * BARS;
    work();
  }

  // ---- Takes ----
  let both = null; // "before" while recording the first of a pair, "after" during the second
  const takes = [];
  let count = 0;
  let hearing = null; // the take being played back
  const player = new Audio();
  let encoder = null;
  function newTake() {
    run.take = BandTakes.create({
      rate: audio.sampleRate,
      about: {
        made: new Date().toISOString(), soloist: run.mic ? "You, by microphone" : "Example sax", key: NAMES[Number(set.key)], bandVersion: 2, tempo: run.bpm, beatsPerBar: BEATS, plan: JSON.parse(JSON.stringify(thePlan())),
        following: Number(set.follow), followingName: { 0: "only the plan", 0.55: "the solo a little", 1: "the solo a lot" }[set.follow], chart: run.chart, seed: run.seed
      }
    });
  }
  function endTake() {
    const { take } = run;
    if (!take) return;
    run.take = null;
    if (run.clip) return;
    // Bars that were only getting ready when it stopped weren't played.
    const now = audio.currentTime;
    while (take.bars.length && take.bars.at(-1).at > now - 0.1) take.bars.pop();
    if (take.start === null || take.bars.filter(({ role }) => role !== "intro").length < 2) return;
    const live = Boolean(run.mic);
    const late = live ? (run.follower.heard > 0.25 ? run.follower.lag : run.mic.delay) : 0;
    const from = take.bars[0].at;
    const soloNotes = live ? run.follower.notes().map(({ time, db }) => ({ time: time - late, db: BandTakes.round(db, 1) }))
      : take.bars.filter(({ role }) => role === "you").flatMap(({ bar, at }) => run.sax.bar(bar).map((note) => ({ time: at + note.at * run.beat, note: note.notes[0], loud: BandTakes.round(note.velocity), length: BandTakes.round(note.length) })));
    const done = take.finish({ live, late, soloNotes: soloNotes.filter(({ time }) => time >= from && time <= now), listening: live ? { bandInMicrophone: BandTakes.round(run.follower.heard), delaySeconds: BandTakes.round(run.follower.lag) } : null });
    const names = done.versions.map(title);
    const choruses = [...new Set(done.log.bars.filter(({ bar, role }) => bar >= 0 && role !== "end").map(({ bar }) => Math.floor(bar / BARS) + 1))];
    count += 1;
    const entry = { id: count, file: `formclick-take-${count}-${done.versions.join("-and-")}-${live ? "mic" : "sax"}`, seconds: done.log.seconds, blob: null,
      name: `Take ${count}: ${names.join(" and ")}`, about: `${live ? "You" : "Example sax"}, ${choruses.length === 1 ? `chorus ${choruses[0]}` : `choruses ${choruses[0]} to ${choruses.at(-1)}`}` };
    done.log.title = `${entry.name}, ${entry.about}`;
    entry.text = BandTakes.write(done.log);
    takes.unshift(entry);
    if (takes.length > 12) { const gone = takes.pop(); if (hearing === gone.id) stopTake(); }
    encode(entry, done);
    showTakes();
  }
  function encode(entry, { left, right, log }) {
    const { rate } = log.audio;
    // Without the encoder the sound is saved as it is, in a much bigger file.
    const plain = () => {
      const bytes = new DataView(new ArrayBuffer(44 + left.length * 4));
      const text = (at, letters) => [...letters].forEach((letter, index) => bytes.setUint8(at + index, letter.charCodeAt(0)));
      text(0, "RIFF"); bytes.setUint32(4, 36 + left.length * 4, true); text(8, "WAVEfmt "); bytes.setUint32(16, 16, true); bytes.setUint16(20, 1, true); bytes.setUint16(22, 2, true);
      bytes.setUint32(24, rate, true); bytes.setUint32(28, rate * 4, true); bytes.setUint16(32, 4, true); bytes.setUint16(34, 16, true); text(36, "data"); bytes.setUint32(40, left.length * 4, true);
      for (let i = 0; i < left.length; i += 1) { bytes.setInt16(44 + i * 4, left[i], true); bytes.setInt16(46 + i * 4, right[i], true); }
      entry.blob = new Blob([bytes], { type: "audio/wav" });
      showTakes();
    };
    try {
      encoder ||= new Worker("encode.js");
      const finish = ({ data }) => { if (data.id !== entry.id) return; encoder.removeEventListener("message", finish); if (data.blob) { entry.blob = data.blob; showTakes(); } else plain(); };
      encoder.addEventListener("message", finish);
      encoder.addEventListener("error", () => { if (!entry.blob) plain(); }, { once: true });
      encoder.postMessage({ id: entry.id, left, right, rate });
    } catch { plain(); }
  }
  function stopTake() {
    if (!hearing) return;
    hearing = null;
    player.pause();
    URL.revokeObjectURL(player.src);
    showTakes();
  }
  function playTake(entry) {
    const again = hearing === entry.id;
    stopTake();
    if (again) return;
    both = null;
    if (run) stop();
    hearing = entry.id;
    player.src = URL.createObjectURL(entry.blob);
    player.play().catch(() => { stopTake(); $("saved").textContent = "That take didn't play. You can still save it."; });
    showTakes();
  }
  player.addEventListener("ended", stopTake);
  async function saveFile(filename, data) {
    try {
      const downloads = window.claude?.use ? await window.claude.use("downloads") : null;
      if (downloads) await downloads.save({ filename, data });
      else {
        const link = document.createElement("a");
        link.href = URL.createObjectURL(data);
        link.download = filename;
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 5000);
      }
      $("saved").textContent = `${filename} was handed to your browser to save.`;
    } catch (error) { $("saved").textContent = error?.code === "rejected_extension" ? "This browser couldn't make an MP3 of that take, so it can't be saved here. Try Safari or Chrome." : `${filename} wasn't saved. Tap the button to try again.`; }
  }
  function showTakes() {
    $("takes").hidden = !takes.length;
    $("take-count").textContent = takes.length ? `(${takes.length})` : "";
    $("take-list").replaceChildren(...takes.map((entry) => {
      const row = document.createElement("li");
      const words = document.createElement("div");
      const name = document.createElement("b");
      const about = document.createElement("span");
      name.textContent = entry.name;
      about.textContent = `${entry.about}, ${Math.floor(entry.seconds / 60)}:${String(Math.floor(entry.seconds % 60)).padStart(2, "0")}`;
      words.append(name, about);
      const button = (label, act, off) => { const each = document.createElement("button"); each.type = "button"; each.textContent = label; each.disabled = off; each.setAttribute("aria-label", `${label}, ${entry.name}`); each.addEventListener("click", act); return each; };
      row.append(words, button(!entry.blob ? "Getting ready…" : hearing === entry.id ? "Stop" : "Play", () => playTake(entry), !entry.blob),
        button("Save audio", () => saveFile(`${entry.file}.${entry.blob.type === "audio/mpeg" ? "mp3" : "wav"}`, entry.blob), !entry.blob),
        button("Save log", () => saveFile(`${entry.file}-log.txt`, new Blob([entry.text], { type: "text/plain" })), false));
      return row;
    }));
  }

  // ---- The chart ----
  const MARGIN = 10;
  const yOf = (energy, height) => MARGIN + (1 - energy) * (height - MARGIN * 2);
  function buildChart() {
    const plan = thePlan();
    const count = plan.levels.length;
    $("handles").innerHTML = "";
    $("names").innerHTML = "";
    plan.levels.forEach((level, at) => {
      const handle = document.createElement("button");
      handle.type = "button";
      handle.setAttribute("role", "slider");
      handle.setAttribute("aria-valuemin", "0");
      handle.setAttribute("aria-valuemax", "100");
      handle.setAttribute("aria-label", `Energy of chorus ${at + 1}`);
      const put = (value, keep) => {
        const rounded = Math.round(Math.min(1, Math.max(0.05, value)) * 100) / 100;
        if (keep) set.levels[at] = rounded;
        handle.setAttribute("aria-valuenow", String(Math.round(rounded * 100)));
        handle.style.left = `${((at + 0.5) / count) * 100}%`;
        handle.style.top = `${yOf(rounded, $("plot").clientHeight)}px`;
        if (keep) { save(); draw(); }
      };
      put(level);
      handle.addEventListener("pointerdown", (event) => { handle.setPointerCapture(event.pointerId); event.preventDefault(); handle.focus(); });
      handle.addEventListener("pointermove", (event) => {
        if (!handle.hasPointerCapture(event.pointerId)) return;
        const box = $("plot").getBoundingClientRect();
        put(1 - (event.clientY - box.top - MARGIN) / (box.height - MARGIN * 2), true);
      });
      handle.addEventListener("keydown", (event) => {
        const by = { ArrowUp: 0.05, ArrowRight: 0.05, ArrowDown: -0.05, ArrowLeft: -0.05 }[event.key];
        if (by) { event.preventDefault(); put(set.levels[at] + by, true); }
      });
      $("handles").append(handle);
      const name = document.createElement("button");
      name.type = "button";
      name.disabled = !run || Boolean(run.clip);
      name.textContent = plan.trade && at === count - 1 ? "Trade fours" : count > 4 ? String(at + 1) : `Chorus ${at + 1}`;
      name.addEventListener("click", () => { both = null; jump(at); });
      $("names").append(name);
    });
    draw();
  }
  // The example solo never changes, so its whole picture can be drawn before anything plays.
  let drawn = { key: "", history: [] };
  function preview() {
    const plan = thePlan();
    const bpm = run?.bpm ?? Number(set.bpm);
    const key = JSON.stringify([plan, set.follow, bpm, set.key]);
    if (drawn.key === key) return drawn.history;
    const chart = chartIn(set.key);
    const sax = FormClickExample.createExample({ chart, seed: SEED, bpm, plan, planAt, roleAt });
    const conductor = FormClickBand.createConductor();
    const history = [];
    let you = null;
    for (let bar = 0; bar < totalBars(plan); bar += 1) {
      history[bar] = { band: conductor.next(plan, bar, you, Number(set.follow)).energy };
      you = roleAt(plan, bar) === "you" ? heardFrom(sax, bar, 60 / bpm) : null;
      if (you) history[bar].you = you.energy;
    }
    drawn = { key, history };
    return history;
  }
  const TODAY = 0.55; // today's band measures the same in every chorus, to within a third of a decibel
  let placeNow = null; // in bars
  function draw() {
    const width = $("plot").clientWidth;
    const height = $("plot").clientHeight;
    const plan = thePlan();
    const total = totalBars(plan);
    const x = (bar) => (bar / total) * width;
    const y = (energy) => yOf(energy, height).toFixed(1);
    const history = set.player === "sax" ? preview() : run?.history || [];
    const parts = [];
    if (plan.trade) parts.push(`<rect class="drums" x="${x(total - 8)}" width="${x(4)}" y="0" height="${height}"/><text x="${x(total - 6)}" y="20" text-anchor="middle">Drums</text>`);
    for (let at = 0; at <= plan.levels.length; at += 1) parts.push(`<line class="grid" x1="${x(at * BARS)}" x2="${x(at * BARS)}" y1="0" y2="${height}"/>`);
    history.forEach((one, bar) => { if (one?.you !== undefined && bar < total) parts.push(`<rect class="you" x="${x(bar) + 1}" width="${Math.max(1, x(1) - 2)}" y="${y(one.you)}" height="${height - MARGIN - y(one.you)}" rx="2"/>`); });
    const steps = (value) => Array.from({ length: total }, (_, bar) => value(bar)).map((energy, bar) => (energy === undefined ? "" : `L${x(bar)} ${y(energy)}L${x(bar + 1)} ${y(energy)}`)).join("").replace(/^L/, "M");
    if (run?.clip) parts.push(`<rect class="clip" x="${x(run.clip.from)}" width="${x(Math.min(total, run.clip.to) - run.clip.from)}" y="0" height="${height}"/>`);
    parts.push(`<line class="today" x1="0" x2="${width}" y1="${y(TODAY)}" y2="${y(TODAY)}"/>`);
    parts.push(`<path class="plan" d="${steps((bar) => planAt(plan, bar))}"/>`);
    parts.push(`<path class="band" d="${steps((bar) => history[bar]?.band)}"/>`);
    if (placeNow !== null && run) parts.push(`<line class="now" x1="${x(placeNow)}" x2="${x(placeNow)}" y1="0" y2="${height}"/>`);
    $("svg").innerHTML = parts.join("");
  }
  function show() {
    if (!run) { placeNow = null; return; }
    const heardAt = audio.currentTime - (audio.outputLatency || 0);
    const place = (heardAt - run.zero) / (BEATS * run.beat);
    const mark = run.marks.findLast(({ at }) => at <= heardAt + 0.01) || null;
    const beat = Math.floor((heardAt - run.zero) / run.beat);
    $("beats").querySelectorAll("i").forEach((dot, at) => { dot.className = beat >= (run.clip ? run.clip.from : -INTRO) * BEATS - COUNT_IN && ((beat % BEATS) + BEATS) % BEATS === at ? "on" : ""; });
    if (run.follower) $("level").style.transform = `scaleX(${run.follower.level})`;
    else $("level").style.transform = `scaleX(${(place >= 0 && preview()[Math.floor(place)]?.you) || 0})`;
    if (mark && mark !== run.sounding) { const before = run.sounding?.version; run.sounding = mark; if (before !== mark.version) showVersion(); describe(mark); }
    if (mark?.filling && heardAt >= mark.filling) $("do-piano").textContent = mark.doing.piano;
    if (!mark) say(title(set.version), run.mic ? "Stay quiet for four bars while it learns your room." : run.clip ? run.clip.listen : "Four bars of band, then the sax comes in.");
    const total = totalBars(thePlan());
    placeNow = Math.min(total, Math.max(0, place));
    draw();
    const chorus = Math.min(thePlan().levels.length - 1, Math.floor(placeNow / BARS));
    [...$("names").children].forEach((name, at) => name.classList.toggle("on", at === chorus && place >= 0));
    requestAnimationFrame(show);
  }
  function describe({ bar, role, doing, version }) {
    ["piano", "bass", "drums"].forEach((name) => { $(`do-${name}`).textContent = doing[name]; });
    const place = ((bar % BARS) + BARS) % BARS;
    const chorus = Math.floor(bar / BARS) + 1;
    $("do-you").textContent = role === "intro" ? "Waiting" : role === "drums" ? "Resting" : role === "end" ? "Finished"
      : run.sax ? run.sax.doing(bar).replace(/^./, (letter) => letter.toUpperCase()) : run.history[bar - 1]?.you === undefined ? "Listening" : run.history[bar - 1].rest ? "Leaving space" : run.history[bar - 1].you > 0.66 ? "Busy or loud" : run.history[bar - 1].you > 0.38 ? "In the middle" : "Quiet";
    const where = `Chorus ${chorus}, bar ${place + 1}`;
    say(title(version), run.clip ? `${run.clip.name}. ${run.clip.listen}`
      : role === "intro" ? (run.mic ? "Intro. Stay quiet while it learns how the band sounds in your room." : "Intro. The sax comes in next.")
      : role === "drums" && version === "after" ? `${where}. The drums take four bars.`
      : role === "end" ? (version === "after" ? "Everyone lands together." : "Today's band has no ending.")
      : run.sax ? `${where}. The sax is ${run.sax.doing(bar) || "resting"}.` : `${where}. ${version === "after" ? "It reacts to you about a bar later." : "It doesn't react to you."}`);
  }

  // ---- Ready ----
  document.querySelectorAll("fieldset button").forEach((button) => button.addEventListener("click", () => change(button.closest("fieldset").dataset.name, button.value)));
  document.querySelectorAll("[data-version]").forEach((button) => button.addEventListener("click", () => {
    both = null;
    set.version = button.dataset.version;
    save();
    if (!run || run.clip) start(); else showVersion();
  }));
  $("moment-list").innerHTML = MOMENTS.map(({ name, listen }) => `<li><button type="button" disabled><span><b>${name}</b>${listen}</span><em>Hear both</em></button></li>`).join("");
  [...$("moment-list").children].forEach((row, at) => row.firstChild.addEventListener("click", () => { both = null; set.version = "before"; start(MOMENTS[at]); }));
  $("tune").addEventListener("toggle", () => { document.body.classList.toggle("tuning", $("tune").open); });
  $("stop").addEventListener("click", () => { both = null; stop(); });
  $("key").innerHTML = NAMES.map((name, at) => `<option value="${at}">${name}</option>`).join("");
  $("key").addEventListener("change", (event) => change("key", event.target.value));
  $("bpm").addEventListener("input", (event) => { $("bpm-out").textContent = event.target.value; });
  $("bpm").addEventListener("change", (event) => change("bpm", event.target.value));
  $("both").addEventListener("click", () => { set.version = "before"; save(); showVersion(); both = "before"; start(); });
  const resize = new ResizeObserver(buildChart);
  resize.observe($("plot"));
  document.addEventListener("visibilitychange", () => { if (document.hidden && run) { stop(); say("Stopped", "The page went into the background."); } });
  showSettings();
  BandSound.load((share) => document.querySelectorAll("[data-version] em").forEach((label) => { label.textContent = `Loading ${Math.round(share * 100)}%`; })).then(() => {
    ready = true;
    document.querySelectorAll("button:disabled").forEach((button) => { if (!button.closest("#names")) button.disabled = false; });
    showVersion();
  }, () => say("The sounds didn't load", "Reload the page to try again."));
})();
