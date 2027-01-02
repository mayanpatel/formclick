// Whose turn it is when trading, what they play and what they heard. Bars are counted from the top of the first chorus, across choruses.
// app.js does the timing and the sound. Loaded before it, so everything here only reaches for app.js when it's called.
const trading = (() => {
  const key = "formclick-trade-v1";
  const saved = (() => { try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; } })();
  const options = { listen: "tap", voice: "drums", engine: "improved", follow: "idea", want: "auto", styles: {}, feel: {}, dropped: ["drums"], ...saved };
  // Nobody is asked how they play twice. Settings saved before the app asked count as an answer.
  options.chosen = saved.chosen ?? "listen" in saved;
  if (options.voice === "notes") options.voice = "instrument"; // before voice and instrument were told apart
  delete options.improved; // it was off by default at first, so this never said whether anyone chose that
  const save = () => { try { localStorage.setItem(key, JSON.stringify(options)); } catch { /* private window */ } };
  const LINEUP = ["piano", "sax", "bass", "drums"];

  let log = new Map(); // what was played on each turn, by its first bar
  let beats = []; // when each recent beat sounds: { beat, time, length }
  let mic = null;
  let late = null; // seconds behind the hits arrive, learned as they play
  let settled = false;
  let lastKind = null;
  let example = [];
  let level = 0;
  let sounding = null; // the note they're holding now
  let yours = null; // your latest turn that got past its first bar, and when it began
  let unheard = false; // a whole turn went by without a sound from them
  const listeners = new Set();
  const changed = (what) => listeners.forEach((listener) => listener(what));

  const on = () => els.practiceMode.value !== "normal";
  const loopBars = () => getActiveLoopRange().bars;
  // What a run is laid over: the sections' lengths, so it can trade by section, or just the bars being looped.
  const chorusNow = () => { const loop = getActiveLoopRange(); return loop.active ? loop.bars : getCurrentForm().sections.map(({ bars }) => bars); };
  // A run decides the turns instead of a length. The Jam panel always plays one. Each song keeps its own.
  const isRun = () => els.practiceMode.value === "run";
  // The pads on the screen are drums too.
  const playsDrums = () => ["tap", "drummer"].includes(options.listen) || (options.listen !== "melody" && options.voice === "drums");
  const songKey = () => state.songPresetKey || `form ${state.formKey}`;
  const run = () => window.FormClickRuns.store().current(songKey(), playsDrums());
  const runBars = () => window.FormClickRuns.layOut(run(), chorusNow()).bars;
  // The bar a run stops on, which is the first one after its last chorus.
  const endBar = () => (isRun() && run().end === "stop" ? runBars() : Infinity);
  const isOn = (player) => ({ piano: state.pianoEnabled, bass: els.rootEditEnabled.checked, drums: state.drumsEnabled, sax: els.saxVolume.value !== "0" })[player];

  // Who has a go when taking turns: not muted, and not sitting out. You're the drummer unless you add drums back.
  const lineupNow = () => LINEUP.filter((player) => isOn(player) && !options.dropped.includes(player));
  // Bars before the turns come round to where they began. A 12-bar blues in 4s needs two choruses.
  function roundBars() {
    if (isRun()) return window.FormClickRuns.cycle(run(), chorusNow(), lineupNow(), playsDrums()).bars;
    const bars = loopBars();
    const mode = els.practiceMode.value;
    if (mode === "tradeChoruses" || (mode === "tradeSections" && getActiveLoopRange().active)) return bars * 2;
    const each = core.getTradeBlockBars(mode);
    let round = bars;
    for (let count = 1; each && count <= 8; count += 1) if ((bars * count) % (each * 2) === 0) { round = bars * count; break; }
    // Taking turns, it also takes everyone having had a go.
    const lineup = els.tradeWith.value === "single" ? lineupNow().length : 0;
    if (each && lineup) for (let times = 1; round * times <= bars * 4; times += 1) if ((round * times / each / 2) % lineup === 0) return round * times;
    return round;
  }

  // The turn a bar belongs to: { start, bars, who, count }. count is how many turns the same side or player has had. "who" is "you", a player, or "band",
  // and in a run also "head" or "mine", when the band plays behind you.
  function turnAt(bar) {
    if (!on() || bar < 0) return null;
    if (isRun()) return window.FormClickRuns.turnAt(run(), bar, chorusNow(), lineupNow(), playsDrums());
    const position = getPositionFromBeat(bar * state.beatsPerBar);
    const mode = els.practiceMode.value;
    const loop = getActiveLoopRange();
    const turn = core.getBandTurn(position, mode, loop, getCurrentForm().sections.length);
    if (turn) {
      const with_ = els.tradeWith.value;
      if (with_ === "band") return { start: turn.startBar, bars: turn.bars, who: "band", count: turn.index };
      const players = with_ === "single" ? lineupNow() : [with_];
      const index = Math.floor(turn.index);
      if (!players.length) return { start: turn.startBar, bars: turn.bars, who: "band", count: index };
      return { start: turn.startBar, bars: turn.bars, who: players[index % players.length], count: Math.floor(index / players.length) };
    }
    const top = (position.chorus - 1) * loop.bars;
    const each = core.getTradeBlockBars(mode);
    if (each) return { start: Math.floor(bar / each) * each, bars: each, who: "you", count: Math.floor(bar / each / 2) };
    if (mode === "tradeSections" && !loop.active) return { start: top + position.section.start, bars: position.section.bars, who: "you", count: 0 };
    return { start: top, bars: loop.bars, who: "you", count: 0 };
  }
  const barOf = (position) => (position.chorus - 1) * loopBars() + position.barIndex - getActiveLoopRange().start;

  // Every turn that touches these bars, in order.
  function turnsBetween(from, to) {
    const list = [];
    for (let bar = from; bar < to;) {
      const turn = turnAt(bar);
      if (!turn) break;
      list.push(turn);
      bar = turn.start + turn.bars;
    }
    return list;
  }

  // Which musician plays a turn, or null when it's yours, the whole band's, or theirs but they're muted.
  function castOf(turn) {
    if (!turn || turn.who === "you" || turn.who === "band" || !(isOn(turn.who) || (isRun() && turn.who === "drums"))) return null; // a drum solo in a run needs no drummer behind you
    const { who: instrument, count } = turn;
    const all = window.FormClickSoloing.styles.filter((style) => style.instrument === instrument);
    const chosen = all.find(({ id }) => id === options.styles[instrument]);
    if (chosen) return { turn: count, instrument, style: chosen.id };
    // With one partner, each musician gets two turns so an idea can be answered. Taking turns, a new one comes in each time.
    // The choice is kept, so moving the tempo never changes the musician halfway through.
    const stretch = turn.stretch ?? Math.floor(count / (els.tradeWith.value === "single" ? 1 : 2));
    const castKey = [state.songPresetKey, state.formKey, state.beatsPerBar, state.soloSeed].join();
    if (state.soloCast?.key !== castKey) state.soloCast = { key: castKey, picks: {} };
    const slot = `${instrument} ${stretch}`;
    state.soloCast.picks[slot] ||= window.FormClickSoloing.pickStyle(instrument, describeSong(), state.soloSeed, stretch);
    return { turn: count, instrument, style: state.soloCast.picks[slot] };
  }
  const playerName = (style) => window.FormClickSoloing.styles.find(({ id }) => id === style)?.player || "";

  // ---- The clock ----
  function markBeat(beat, time) {
    if (beat < 0) return;
    beats.push({ beat, time, length: getBeatDuration() });
    if (beats.length > 400) beats = beats.slice(-300);
    if (example.length || isExample()) playExample(beat, time);
    const turnNow = mic && beat % state.beatsPerBar === 0 ? turnAt(beat / state.beatsPerBar) : null;
    if (turnNow?.who === "you" && turnNow.start + 1 === beat / state.beatsPerBar) {
      const began = beats.find((mark) => mark.beat === turnNow.start * state.beatsPerBar)?.time;
      if (began !== undefined) { yours = { start: turnNow.start, bars: turnNow.bars, began }; window.FormClickLastTurn.keepFrom(began - 1); }
    }
    const last = mic && beat % state.beatsPerBar === 0 ? turnAt(beat / state.beatsPerBar - 1) : null;
    if (last?.who === "you" && (last.start + last.bars) * state.beatsPerBar === beat) { unheard = !log.get(last.start)?.hits.length; changed("listen"); }
  }
  // The place of a moment, in beats from the top of the first chorus.
  function beatAt(time) {
    let mark = null;
    for (let index = beats.length - 1; index >= 0 && !mark; index -= 1) if (beats[index].time <= time) mark = beats[index];
    if (mark) return mark.beat + Math.min(1, (time - mark.time) / mark.length);
    return beats.length ? beats[0].beat + (time - beats[0].time) / beats[0].length : null;
  }
  const now = () => {
    const audio = state.audioContext;
    return state.isPlaying && audio && beats.length ? beatAt(audio.currentTime - (audio.outputLatency || 0)) : null;
  };

  // ---- Listening ----
  const isExample = () => ["drummer", "melody"].includes(options.listen);
  function entryFor(turn) {
    const old = log.get(turn.start);
    if (old && old.who === turn.who) { old.bars = turn.bars; return old; }
    const entry = { start: turn.start, bars: turn.bars, who: turn.who, hits: [], notes: null };
    log.set(turn.start, entry);
    for (const start of [...log.keys()]) if (log.size > 80) log.delete(start); else break;
    return entry;
  }
  // Every hit comes through here, whether it was heard, tapped or made up. "at" says exactly where, when that's known.
  function heardHit({ time, at, ...hit }) {
    const per = state.beatsPerBar;
    const beat = at ?? beatAt(time);
    if (beat === null) return;
    const turn = turnAt(Math.floor((beat + 0.2 - (at === undefined ? (late || 0) / getBeatDuration() : 0)) / per));
    if (turn?.who !== "you") return;
    if (time !== undefined && lastNoteOf(turn, beat, hit.midi)) return;
    const heard = { ...hit, colour: hit.colour || "mid", at: beat - turn.start * per, when: time };
    const { hits } = entryFor(turn);
    if (hit.replaces && time - hits.at(-1)?.when < 0.05) hits.pop();
    hits.push(heard);
    if (time !== undefined && hit.id) { sounding = { ...hit, heard, start: beat, most: turn.bars * per - heard.at }; heard.open = true; }
    unheard = false;
    changed("hit");
    return heard;
  }
  // The player before you can still be ringing as you come in. Their last note, back through the microphone, isn't yours.
  function lastNoteOf(turn, beat, midi) {
    const before = midi === undefined || beat - turn.start * state.beatsPerBar > 0.6 ? null : log.get(turnAt(turn.start - 1)?.start);
    return Boolean(before && before.who !== "you" && before.notes?.some((note) => note.notes?.some((pitch) => Math.abs(pitch - midi) < 0.6)
      && Math.abs(before.start * state.beatsPerBar + note.beat + window.FormClickSoloing.noteOffset(note, state.bpm, isStraightFeel()) - beat) < 0.35));
  }
  // A sung or played note has stopped, so its line stops growing.
  function noteEnded({ id, time }) {
    if (sounding?.id !== id) return;
    endNote(beatAt(time), time);
  }
  function endNote(beat, time) {
    if (!sounding) return;
    const { heard, start, most } = sounding;
    heard.length = Math.max(0.1, Math.min(most, (beat ?? start) - start));
    heard.open = false;
    heard.until = time;
    sounding = null;
    changed("hit");
  }

  // Works out the answer just before it's due, so nearly all of the player's turn counts.
  function prepareReply(turn) {
    if (options.listen === "off" || !castOf(turn)) return null;
    const mine = turnAt(turn.start - 1);
    if (mine?.who !== "you") return null;
    if (stale && following?.turn.start === mine.start) heardAgain();
    const entry = log.get(mine.start);
    if (!entry) return null;
    if (entry.answer) return entry.answer;
    const song = { bpm: state.bpm, beatsPerBar: state.beatsPerBar };
    const made = isExample(); // its hits are exact
    const heard = window.FormClickReplying.hear(entry.hits.filter(({ at }) => at > -0.3), { bars: mine.bars, ...song, straight: isStraightFeel(), late: made || options.listen === "tap" ? 0 : late ?? 0.01, settled: made || settled });
    if (heard.notes.length > 5 && !made) { late = settled ? late * 0.6 + heard.late * 0.4 : heard.late; settled = true; }
    const reply = window.FormClickReplying.choose(heard, { want: options.want, before: lastKind, follow: options.follow, ...song });
    lastKind = ["copy", "answer", "contrast"].includes(reply.kind) ? reply.kind : null;
    if (reply.bars) reply.bars = Array.from({ length: turn.bars }, (_, bar) => reply.bars[Math.min(bar, reply.bars.length - 1)]);
    entry.heard = heard;
    entry.answer = { reply, to: mine.start };
    return entry.answer;
  }

  // ---- Solos ----
  let ready = new Map();
  function soloFor(turn, wait = false) {
    const cast = castOf(turn);
    if (!cast) return null;
    const after = turnAt(turn.start - 1);
    // The reply can't be worked out until they've finished, so nothing is made early.
    if (wait && after?.who === "you" && options.listen !== "off") return null;
    const known = ready.get(turn.start);
    const answer = known ? known.answer : prepareReply(turn);
    const per = state.beatsPerBar;
    const pace = [170, 190, 215, 235, 260].filter((limit) => state.bpm > limit).length; // faster tunes get fewer notes
    const chart = getLoopChords();
    const soloKey = JSON.stringify([chart, turn, cast, per, pace, isStraightFeel(), state.soloSeed, state.songPresetKey, els.sectionLoop.value, options.feel, Boolean(answer)]);
    if (known?.key === soloKey) return known;
    const chords = [];
    for (let bar = 0; bar <= turn.bars; bar += 1) {
      const names = chart[(turn.start + bar) % chart.length] || ["?"];
      chords.push(...Array.from({ length: bar < turn.bars ? per : 1 }, (_, beat) => names[beat] || ""));
    }
    const model = state.songPresetKey === "std-so-what" && per === 4 && cast.style === "cannonball" ? window.FormClickSoloing.models.soWhat : null;
    const notes = window.FormClickSoloing.buildSolo({
      ...cast, chords, bars: turn.bars, beatsPerBar: per, seed: state.soloSeed, bpm: state.bpm, straight: isStraightFeel(),
      feel: { ...options.feel, ...answer?.reply.feel }, reply: answer?.reply || null, model, likeness: 0.5,
      shape: answer && answer.reply.kind !== "own" ? null : getMelodyPhrases({ startBar: turn.start, bars: turn.bars }, getActiveLoopRange())
    });
    const solo = { key: soloKey, notes, instrument: cast.instrument, style: cast.style, player: playerName(cast.style), answer, turn };
    ready.set(turn.start, solo);
    if (ready.size > 6) ready.delete(ready.keys().next().value);
    if (notes) Object.assign(entryFor(turn), { notes, instrument: cast.instrument, player: solo.player, answer });
    changed("solo");
    return solo;
  }

  // ---- An example to answer, for trying it without an instrument ----
  const roll = (list) => list[Math.floor(Math.random() * list.length)];
  const PLACES = { t: 1 / 3, T: 2 / 3 };
  function makeExample(turn) {
    const per = state.beatsPerBar;
    const swing = window.FormClickWalking.offBeat(state.bpm, isStraightFeel());
    const count = turn.bars;
    const along = (list) => Array.from({ length: count }, (_, bar) => list[count === 1 ? 0 : Math.round((bar * 3) / (count - 1))]);
    const tellStory = (idea, other, endings) => Array.from({ length: count }, (_, bar) => (bar === count - 1 && count > 1 ? roll(endings) : bar % 4 === 2 ? other : idea));
    if (options.listen === "drummer") {
      const ideas = ["0K 0&s 1&S 3K 3&S", "0S 1&K 2S 2&s 3K", "0&S 1K 1&S 3S", "0S 0&s 1S 2&K 3&S", "0K 1S 1&s 2S 3&R", "0s 0ts 0TS 1K 2s 2ts 2TS 3K", "0R 1&S 2&K 3S"];
      const order = options.follow === "shape" ? along(["0K 2S", "0K 1S 2K 3S", "0K 0&s 1S 2K 2&s 3S", "0K 0&s 1S 1&K 2S 2&s 3K 3&S"]) : tellStory(roll(ideas), roll(ideas), ["0S 0&S 1&K 2S", "0K 1S 2S 3K 3&S"]);
      return order.flatMap((text, bar) => text.split(" ").map((token) => {
        const [, beat, part, drum] = /^(\d)([&tT]?)(\w)$/.exec(token);
        return { beat: Number(beat), at: (turn.start + bar) * per + Number(beat) + (part === "&" ? swing : PLACES[part] || 0), level: drum === drum.toLowerCase() ? 0.35 : 0.85, colour: { k: "low", s: "mid", r: "high" }[drum.toLowerCase()] };
      })).filter(({ beat }) => beat < per);
    }
    // A one-bar tune over each bar's own chord. Steps are places in the chord's scale, so it fits any song.
    const chart = getLoopChords();
    const tunes = ["0:0 0&:2 1&:4 3:2", "0:4 1:2 1&:1 2&:0", "0&:2 1:4 2:7 3&:4", "0:0 1:1 2:2 2&:4 3:2", "0:7 0&:6 1:4 2&:2 3:4"];
    const tune = roll(tunes);
    const order = options.follow === "shape" ? along(["0:0 2:2", "0:0 1:2 2:4 3:2", "0:2 0&:3 1:4 2:6 2&:4 3:7", "0:4 0&:6 1:7 1&:9 2:7 2&:9 3:11 3&:9"]) : tellStory(tune, roll(tunes.filter((text) => text !== tune)), ["0:4 1:2 2:0", "0&:2 1&:1 2:0"]);
    return order.flatMap((text, bar) => {
      const name = (chart[(turn.start + bar) % chart.length] || []).find(Boolean);
      const chord = name && window.FormClickWalking.parseChord(name);
      if (!chord?.scale) return [];
      const scale = Array.from({ length: 12 }, (_, step) => step).filter((step) => chord.scale.has((chord.root + step) % 12));
      if (!scale.length) return [];
      const notes = text.split(" ").map((token) => {
        const [, beat, off, step] = /^(\d)(&?):(\d+)$/.exec(token);
        return { beat: Number(beat), at: Number(beat) + (off ? swing : 0), step: Number(step) };
      }).filter(({ beat }) => beat < per);
      return notes.map(({ at, step }, index) => ({
        at: (turn.start + bar) * per + at, level: at % 1 ? 0.55 : 0.75, colour: "mid", length: Math.min(1.5, (notes[index + 1]?.at ?? per) - at) * 0.9,
        midi: 60 + chord.root + scale[step % scale.length] + 12 * Math.floor(step / scale.length) - (chord.root > 6 ? 12 : 0)
      }));
    });
  }
  function playExample(beat, time) {
    const per = state.beatsPerBar;
    const turn = beat % per === 0 && isExample() ? turnAt(beat / per) : null;
    if (turn?.who === "you" && turn.start === beat / per) example = makeExample(turn);
    const length = getBeatDuration();
    const due = example.filter(({ at }) => at >= beat && at < beat + 1);
    example = example.filter(({ at }) => at >= beat + 1);
    due.forEach((hit) => {
      const when = time + (hit.at - beat) * length;
      if (hit.midi === undefined) playDrum(when, { low: "kick", mid: "snare", high: "ride" }[hit.colour], hit.level, 0, "sticks");
      // A different instrument from whoever answers, so you can tell them apart.
      else if (els.tradeWith.value === "piano") playSax(when, { notes: [hit.midi], length: hit.length, velocity: hit.level }, length);
      else playPianoChord(when, [hit.midi], hit.length * length, hit.level, 1.35);
      heardHit(hit);
    });
  }

  // ---- Improved note recognition ----
  // For instruments, unless the base engine is chosen. Notes are marked sooner, then a note model checks them, so what was heard on a turn can still change.
  // The base engine listens until the model is ready, and whenever it can't be used.
  let ears = null;
  let begun = false; // the model has been asked for since the microphone opened
  let keepTrying = false; // told that the device struggles, and chose to carry on
  let following = null; // the turn being listened to: { turn, entry, over }
  const noteCheck = globalThis.FormClickNoteCheck?.createNoteCheck({ onNotes: (notes, until) => ears?.correct(notes, until), onChange: () => changed("listen") });
  const isImproved = () => Boolean(options.engine === "improved" && options.voice === "instrument" && options.listen === "mic" && noteCheck);
  // Listens from half a beat before your turn to half a second after it, which is time to check the last notes.
  function followTurn(block, time) {
    if (!ears) return;
    const { sampleRate, currentTime } = state.audioContext;
    if (!begun && on()) { begun = true; noteCheck.begin(sampleRate); }
    const checked = noteCheck.state() === "ready";
    if ((!following || following.over) && ears.isQuick() !== checked) ears.setQuick(checked);
    const per = state.beatsPerBar;
    const beat = beatAt(time - (mic?.delay || 0));
    const turn = beat === null ? null : turnAt(Math.floor((beat + 0.5) / per));
    if (turn?.who === "you" && following?.turn.start !== turn.start) {
      ears.clear();
      if (ears.isQuick()) noteCheck.turn(time);
      following = { turn, entry: entryFor(turn), over: false };
    } else if (following && !following.over && beat !== null && (beat - (following.turn.start + following.turn.bars) * per) * getBeatDuration() > 0.5) {
      heardAgain();
      endHere();
      following.over = true;
      noteCheck.rest();
    }
    noteCheck.sound(block, time, currentTime - time - block.length / sampleRate);
    if (stale && performance.now() - caughtUp > 50) heardAgain();
  }
  // Redrawing is most of the work on a slow phone, so it's done a few times a second at most, and only when a note has changed.
  let stale = false;
  let caughtUp = 0;
  let drawn = "";
  function heardAgain() {
    stale = false;
    caughtUp = performance.now();
    if (!following || following.over) return;
    const { turn, entry } = following;
    const size = turn.bars * state.beatsPerBar;
    const early = 0.2 - (late || 0) / getBeatDuration(); // coming in a touch early still counts
    const notes = ears.list();
    const loudest = Math.max(...notes.map(({ db }) => db ?? -Infinity));
    entry.hits = notes.map(({ key, time, end, midi, db }) => {
      const when = time - (mic?.delay || 0);
      const beat = beatAt(when);
      const at = beat - turn.start * state.beatsPerBar;
      const hit = { id: key, midi, db, colour: "mid", level: db === undefined ? 0.6 : Math.max(0, 1 + (db - loudest) / 40), at, when, open: end === undefined, beat };
      if (end !== undefined) { hit.until = end - (mic?.delay || 0); hit.length = Math.max(0.1, Math.min(size - at, beatAt(hit.until) - beat)); }
      return hit;
    }).filter(({ at, beat, midi }) => at >= -early && at < size - early && !lastNoteOf(turn, beat, midi));
    const held = entry.hits.findLast(({ open }) => open);
    sounding = held ? { ...held, heard: held, start: held.beat, most: size - held.at } : null;
    if (entry.hits.length) unheard = false;
    const look = `${turn.start} ${entry.hits.map(({ at, midi, length = 0, open }) => [at.toFixed(1), midi === undefined ? "" : Math.round(midi), open ? "" : length.toFixed(1)]).join(" ")}`;
    if (look === drawn) return;
    drawn = look;
    changed("hit");
  }

  // ---- Their own kit ----
  // A hit counts as soon as it's heard. Which drum it was is known a moment later, if they've taught the app their kit.
  let namer = null;
  let struck = null; // the last drum named
  function nameHit(hit, heard) {
    if (heard) namer?.hit(hit, ({ name, drum, also, colour }) => { Object.assign(heard, { drum, also, colour }); struck = { name, time: hit.time }; changed("hit"); });
  }
  const drumNow = () => (struck && state.audioContext && state.audioContext.currentTime - struck.time < 0.7 ? struck.name : "");

  // ---- Microphone ----
  const TROUBLE = {
    MicrophoneDenied: "The microphone wasn't allowed. Allow the microphone for this site in your browser settings, then choose it again. Or try a demo instead.",
    MicrophoneNotFound: "No microphone was found. Plug one in, or try a demo instead.",
    MicrophoneBusy: "Another app is using the microphone. Close it and try again.",
    MicrophoneUnsupported: "This browser can't listen here. Try a demo instead."
  };
  let trouble = "";
  let opening = 0;
  // Listens without playing, to check it hears them before the music starts. Gives back a way to stop, or throws what went wrong.
  async function tryMic(voice, { onHit, onLevel, onEnded }) {
    const audio = new (getAudioContextConstructor())();
    const close = () => audio.close().catch(() => {});
    audio.resume().catch(() => {}); // while the tap still counts
    try {
      const opened = await window.FormClickListening.openMicrophone(audio, { onOnset: onHit, onLevel, onEnded: () => { close(); onEnded(); }, pitch: voice !== "drums", voice: voice === "voice" });
      return () => { opened.stop(); close(); };
    } catch (error) {
      close();
      throw error;
    }
  }
  async function openMic() {
    const audio = state.audioContext;
    if (!audio || mic || options.listen !== "mic") return;
    const mine = ++opening;
    ears = isImproved() ? window.FormClickHearing.createHearing({ rate: audio.sampleRate, quick: false, onChange: () => { stale = true; } }) : null;
    namer = options.voice === "drums" && globalThis.FormClickKit ? myKit.createNamer(audio.sampleRate) : null;
    struck = null;
    following = null;
    begun = false;
    let delay = 0; // how long a sound takes to come round through the speaker and the microphone, as far as the browser knows
    try {
      const opened = await window.FormClickListening.openMicrophone(audio, {
        onOnset: (hit) => nameHit(hit, heardHit({ ...hit, time: hit.time - delay })), onEnd: ({ id, time }) => noteEnded({ id, time: time - delay }),
        pitch: options.voice !== "drums", voice: options.voice === "voice",
        detector: ears, onSound: (block, time) => { window.FormClickLastTurn.record(block, time); namer?.sound(block, time); followTurn(block, time); }, onLevel: (value) => { level = Math.max(level * 0.8, Math.min(1, Math.sqrt(value * 2))); },
        onEnded: () => { mic = null; trouble = "The microphone stopped. Choose it again to carry on."; changed("listen"); }
      });
      if (mine !== opening || !state.isPlaying) { opened.stop(); return; }
      mic = opened;
      trouble = "";
      const { inputLatency = 0, baseLatency = 0, outputLatency = 0 } = mic.settings;
      delay = Math.min(0.12, (inputLatency || 0.02) + (outputLatency || baseLatency || 0));
      mic.delay = delay;
      late ??= 0.01;
    } catch (error) {
      if (mine !== opening) return;
      if (ears) noteCheck.end();
      ears = null;
      trouble = TROUBLE[error.name] || "The microphone didn't start. Choose it again, or try a demo instead.";
    }
    changed("listen");
  }
  const endHere = () => { const audio = state.audioContext; if (audio) endNote(beatAt(audio.currentTime), audio.currentTime); };
  function closeMic() {
    opening += 1;
    endHere();
    unheard = false;
    mic?.stop();
    mic = null;
    level = 0;
    if (ears) noteCheck.end();
    ears = null;
    namer = null;
    following = null;
  }
  function set(name, value) {
    options[name] = value;
    if (name === "listen") options.chosen = true;
    save();
    if (name === "listen" || name === "voice" || name === "engine") {
      closeMic();
      if (!isImproved()) noteCheck?.off(); else if (on()) noteCheck.load();
      keepTrying = false;
      example = [];
      trouble = "";
      late = null;
      settled = false;
      if (state.isPlaying) openMic();
    }
    changed("options");
  }
  function tap(colour, stamp) {
    const audio = state.audioContext;
    if (!audio || !state.isPlaying || options.listen !== "tap") return;
    const ago = Math.min(0.1, Math.max(0, (performance.now() - stamp) / 1000)); // when it was pressed, not when the page got round to it
    playDrum(audio.currentTime, { low: "kick", mid: "snare", high: "ride" }[colour], 0.7, 0, "sticks");
    heardHit({ time: audio.currentTime - ago - (audio.outputLatency || 0), level: 0.7, colour });
  }

  function started(fresh) {
    beats = [];
    example = [];
    yours = null;
    window.FormClickLastTurn.clear();
    ready = new Map();
    if (fresh) log = new Map();
    openMic();
    changed("play");
  }
  // What you played last is kept until you play again, so you can check what was heard.
  function keepLast() {
    const entry = yours && log.get(yours.start);
    const end = yours && beats.find(({ beat }) => beat === (yours.start + yours.bars) * state.beatsPerBar)?.time;
    if (yours) window.FormClickLastTurn.keep({ ...yours, end: end ?? Infinity, delay: mic?.delay || 0, rate: state.audioContext?.sampleRate, hits: entry?.hits || [], bpm: state.bpm, voice: options.voice });
  }
  function stopped() {
    if (mic) { if (stale) heardAgain(); endHere(); keepLast(); }
    closeMic();
    example = [];
    changed("play");
  }
  function clear() { log = new Map(); ready = new Map(); changed("song"); }

  const hearing = () => (sounding ? sounding.heard : null);
  return { options, set, tryMic, hearing, drumNow, on, turnAt, barOf, turnsBetween, roundBars, castOf, playerName, soloFor, isOn, isRun, run, chorusNow, songKey, playsDrums, endBar,
    markBeat, now, tap, started, stopped, clear, log: () => log, level: () => (mic ? level : 0), trouble: () => trouble || (unheard ? "Nothing was heard on your turn. Try playing closer to the microphone." : ""), isExample,
    // The device can't keep up with improved recognition, so the base engine is worth suggesting.
    struggling: () => isImproved() && !keepTrying && noteCheck.state() === "slow", carryOn: () => { keepTrying = true; changed("options"); },
    checking: () => noteCheck?.state() || "off", checkTook: () => noteCheck?.took() || 0,
    listening: () => Boolean(mic), listen: (listener) => listeners.add(listener) };
})();
