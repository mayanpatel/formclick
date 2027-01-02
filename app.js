const core = window.FormClickCore;

const forms = {
  aaba32: {
    name: "32-bar AABA",
    sections: [
      { label: "A", bars: 8 },
      { label: "A", bars: 8 },
      { label: "B", bars: 8 },
      { label: "A", bars: 8 }
    ]
  },
  abac32: {
    name: "32-bar ABAC",
    sections: [
      { label: "A", bars: 8 },
      { label: "B", bars: 8 },
      { label: "A", bars: 8 },
      { label: "C", bars: 8 }
    ]
  },
  blues12: {
    name: "12-bar Blues",
    sections: [
      { label: "I", bars: 4 },
      { label: "IV", bars: 4 },
      { label: "V", bars: 4 }
    ]
  },
  rhythm32: {
    name: "Rhythm Changes",
    sections: [
      { label: "A", bars: 8 },
      { label: "A", bars: 8 },
      { label: "B", bars: 8 },
      { label: "A", bars: 8 }
    ]
  },
  sixteen16: {
    name: "16-bar Tune",
    sections: [
      { label: "A", bars: 8 },
      { label: "B", bars: 8 }
    ]
  },
  vamp8: {
    name: "Modal/Vamp",
    sections: [
      { label: "A", bars: 4 },
      { label: "A", bars: 4 }
    ]
  },
  autumnLeaves32: {
    name: "Autumn Leaves",
    sections: [
      { label: "A", bars: 8 },
      { label: "A", bars: 8 },
      { label: "B", bars: 8 },
      { label: "C", bars: 8 }
    ]
  },
  sunnySide32: {
    name: "Sunny Side",
    sections: [
      { label: "A", bars: 8 },
      { label: "A", bars: 8 },
      { label: "B", bars: 8 },
      { label: "A", bars: 8 }
    ]
  },
  blueBossa16: {
    name: "Blue Bossa",
    sections: [
      { label: "A", bars: 8 },
      { label: "B", bars: 8 }
    ]
  }
};

const builtInFormKeys = ["aaba32", "abac32", "blues12", "rhythm32", "sixteen16", "vamp8"];

const standardSongPresets = {
  autumnLeavesGm: {
    title: "Autumn Leaves",
    key: "G minor",
    formKey: "autumnLeaves32",
    displayFormKey: "abac32",
    bpm: 140,
    bassOctave: 0,
    roots: [
      ["C1"], ["F1"], ["Bb1"], ["Eb1"], ["A1"], ["D1"], ["G1"], ["G1"],
      ["C1"], ["F1"], ["Bb1"], ["Eb1"], ["A1"], ["D1"], ["G1"], ["G1"],
      ["A1"], ["D1"], ["G1"], ["G1"], ["C1"], ["F1"], ["Bb1"], ["Eb1"],
      ["A1"], ["D1"], ["G1"], ["C1"], ["F1"], ["Bb1"], ["Eb1"], ["D1"]
    ]
  },
  sunnySideC: {
    title: "Sunny Side of the Street",
    key: "C major",
    formKey: "sunnySide32",
    displayFormKey: "aaba32",
    bpm: 150,
    bassOctave: 0,
    roots: [
      ["C1"], ["E1"], ["A1"], ["D1"], ["G1"], ["G1"], ["C1"], ["G1"],
      ["C1"], ["E1"], ["A1"], ["D1"], ["G1"], ["G1"], ["C1"], ["C1"],
      ["F1"], ["F1"], ["C1"], ["C1"], ["A1"], ["D1"], ["G1"], ["G1"],
      ["C1"], ["E1"], ["A1"], ["D1"], ["G1"], ["G1"], ["C1"], ["G1"]
    ]
  },
  blueBossaCm: {
    title: "Blue Bossa",
    key: "C minor",
    formKey: "blueBossa16",
    displayFormKey: "sixteen16",
    bpm: 140,
    bassOctave: 0,
    roots: [
      ["C1"], ["C1"], ["F1"], ["F1"], ["D1"], ["G1"], ["C1"], ["C1"],
      ["Eb1"], ["Ab1"], ["Db1"], ["Db1"], ["D1"], ["G1"], ["C1"], ["G1"]
    ]
  },
  iGotRhythmBb: {
    title: "I Got Rhythm",
    key: "Bb major",
    formKey: "rhythm32",
    bpm: 180,
    bassOctave: 0,
    roots: [
      ["Bb1", "G1"], ["C1", "F1"], ["Bb1", "G1"], ["C1", "F1"],
      ["Bb1"], ["Eb1"], ["Bb1", "G1"], ["C1", "F1"],
      ["Bb1", "G1"], ["C1", "F1"], ["Bb1", "G1"], ["C1", "F1"],
      ["Bb1"], ["Eb1"], ["Bb1", "G1"], ["C1", "F1"],
      ["D1"], ["D1"], ["G1"], ["G1"], ["C1"], ["C1"], ["F1"], ["F1"],
      ["Bb1", "G1"], ["C1", "F1"], ["Bb1", "G1"], ["C1", "F1"],
      ["Bb1"], ["Eb1"], ["Bb1", "G1"], ["C1", "F1"]
    ]
  },
  haveYouMetMissJonesF: {
    title: "Have You Met Miss Jones",
    key: "F major",
    formKey: "aaba32",
    bpm: 160,
    bassOctave: 0,
    roots: [
      ["F1"], ["Gb1"], ["G1"], ["C1"], ["A1"], ["D1"], ["G1"], ["C1"],
      ["F1"], ["Gb1"], ["G1"], ["C1"], ["A1"], ["D1"], ["C1"], ["F1"],
      ["Bb1"], ["Ab1", "Db1"], ["Gb1"], ["E1", "A1"],
      ["D1"], ["Ab1", "Db1"], ["Gb1"], ["G1", "C1"],
      ["F1"], ["Gb1"], ["G1"], ["C1"],
      ["A1", "D1"], ["G1", "C1"], ["F1"], ["G1", "C1"]
    ]
  }
};

Object.entries(window.FormClickLibrary.composers).forEach(([key, composer]) => {
  standardSongPresets[key].composer = composer;
  standardSongPresets[key].chords = window.FormClickLibrary.existingChords[key].chords;
});
Object.assign(standardSongPresets, window.FormClickLibrary.presets);
let importedSongs = { fileName: "", songs: {}, skipped: [] };
let builtInSongPresets = standardSongPresets;
let songPresets = { ...standardSongPresets };
let originalSongs = songPresets; // every song in the key it came in
let songShifts = {}; // songs moved to another key, in semitones up from their own: { songKey: 3 }

const els = {
  startStop: document.querySelector("#start-stop"),
  transportLabel: document.querySelector("#transport-label"),
  audioStatus: document.querySelector("#audio-status"),
  bpm: document.querySelector("#bpm"),
  bpmRange: document.querySelector("#bpm-range"),
  bpmDownTen: document.querySelector("#bpm-down-ten"),
  bpmDown: document.querySelector("#bpm-down"),
  bpmUp: document.querySelector("#bpm-up"),
  bpmUpTen: document.querySelector("#bpm-up-ten"),
  tapTempo: document.querySelector("#tap-tempo"),
  formPreset: document.querySelector("#form-preset"),
  songPreset: document.querySelector("#song-preset"),
  formSections: document.querySelector("#form-sections"),
  formSectionsWrap: document.querySelector("#form-sections-wrap"),
  formSectionsHint: document.querySelector("#form-sections-hint"),
  songKey: document.querySelector("#song-key"),
  clearCurrentSong: document.querySelector("#clear-current-song"),
  practiceMode: document.querySelector("#practice-mode"),
  tradeWith: document.querySelector("#trade-with"),
  soloStyle: document.querySelector("#solo-style"),
  clickGaps: document.querySelector("#click-gaps"),
  sectionLoop: document.querySelector("#section-loop"),
  mapBell: document.querySelector("#map-bell"),
  playCues: document.querySelector("#play-cues"),
  clearCues: document.querySelector("#clear-cues"),
  cueBack: document.querySelector("#cue-back"),
  cueEditor: document.querySelector("#cue-editor"),
  clickGapSummary: document.querySelector("#click-gap-summary"),
  timeSignature: document.querySelector("#time-signature"),
  clickMode: document.querySelector("#click-mode"),
  countIn: document.querySelector("#count-in"),
  cueInterval: document.querySelector("#cue-interval"),
  editPhrases: document.querySelector("#edit-phrases"),
  settingsPanel: document.querySelector(".settings-panel"),
  settingsSummary: document.querySelector("#settings-summary"),
  clickVolume: document.querySelector("#click-volume"),
  cueVolume: document.querySelector("#cue-volume"),
  bassStyle: document.querySelector("#bass-style"),
  bassVolume: document.querySelector("#mixer-bass-volume"),
  pianoVolume: document.querySelector("#piano-volume"),
  saxVolume: document.querySelector("#sax-volume"),
  drumsVolume: document.querySelector("#drums-volume"),
  bassOctave: document.querySelector("#bass-octave"),
  rootEditEnabled: document.querySelector("#root-edit-enabled"),
  currentSection: document.querySelector("#current-section"),
  currentBar: document.querySelector("#current-bar"),
  currentBeat: document.querySelector("#current-beat"),
  currentChorus: document.querySelector("#current-chorus"),
  nextSection: document.querySelector("#next-section"),
  formName: document.querySelector("#form-name"),
  phraseStatus: document.querySelector("#phrase-status"),
  formGrid: document.querySelector("#form-grid"),
  editToggle: document.querySelector("#edit-toggle"),
  editBar: document.querySelector("#edit-bar"),
  editHint: document.querySelector("#edit-hint"),
  editMore: document.querySelector("#edit-more"),
  barEditor: document.querySelector("#bar-editor"),
  openSave: document.querySelector("#open-save"),
  saveDialog: document.querySelector("#save-dialog"),
  runtimeStatus: document.querySelector("#runtime-status"),
  bassSummary: document.querySelector("#bass-summary"),
  tradingSummary: document.querySelector("#trading-summary"),
  songEditorTitle: document.querySelector("#song-editor-title"),
  songEditorKey: document.querySelector("#song-editor-key"),
  songEditorForm: document.querySelector("#song-editor-form"),
  songEditorSectionsWrap: document.querySelector("#song-editor-sections-wrap"),
  songEditorSections: document.querySelector("#song-editor-sections"),
  songEditorHint: document.querySelector("#song-editor-hint"),
  songEditorStatus: document.querySelector("#song-editor-status"),
  useSongDraft: document.querySelector("#use-song-draft"),
  saveSong: document.querySelector("#save-song"),
  deleteSong: document.querySelector("#delete-song")
};

const state = {
  audioContext: null,
  timerId: null,
  isPlaying: false,
  usesAudio: false,
  bpm: 140,
  beatsPerBar: 4,
  beatIndex: 0,
  activeBeatIndex: 0,
  playbackBeatOffset: 0,
  playingLoop: "off",
  solo: null,
  soloKey: "",
  soloCast: null,
  soloSeed: 1,
  nextNoteTime: 0,
  audioClockTime: 0,
  audioClockProgressMs: 0,
  audioNeedsReset: false,
  resumeBeatIndex: null,
  formKey: "aaba32",
  songPresetKey: "",
  isCustomSong: false,
  customKey: "", // the key of a song of their own that isn't saved yet, such as "G minor"
  reads: "C", // whose chart is shown: C for concert, or Bb or Eb for a player who reads in that
  isEditing: false,
  selectedBarIndex: null,
  selectedBeat: 0,
  customBassRoots: {},
  phraseMaps: {},
  editTab: "chords",
  cueBar: null,
  cueStart: null,
  cueFrom: null,
  cueUndo: null,
  cueAlone: "8",
  useMap: true,
  bassSamples: {},
  tapTimes: [],
  playbackGeneration: 0,
  visualTimeoutIds: new Set(),
  wakeLock: null,
  masterInput: null,
  barCells: [],
  currentBarCell: null,
  lastTradingVisualKey: "",
  customForm: null,
  initialized: false
};

const storageKeys = {
  current: "formclick-state-v2",
  imported: "formclick-imported-v1",
  localSongs: "formclick-local-songs-v1",
  legacySetups: "formclick-setups-v1",
  customDraft: "formclick-custom-v1",
  songKeys: "formclick-song-keys-v1",
  reads: "formclick-reads-v1"
};

const bpmLimits = {
  min: 30,
  max: 320
};

// "Normal" octave: C2 to B2, the same register as the recorded bass in the trading experiment.
const bassBaseMidiNote = 36;

const bassRootLabels = {
  C1: "C",
  Db1: "Db",
  D1: "D",
  Eb1: "Eb",
  E1: "E",
  F1: "F",
  Gb1: "Gb",
  G1: "G",
  Ab1: "Ab",
  A1: "A",
  Bb1: "Bb",
  B1: "B"
};

const bassRootSemitones = {
  C1: 0,
  Db1: 1,
  D1: 2,
  Eb1: 3,
  E1: 4,
  F1: 5,
  Gb1: 6,
  G1: 7,
  Ab1: 8,
  A1: 9,
  Bb1: 10,
  B1: 11
};

const formBassRoots = {
  aaba32: ["C1", "C1", "F1", "C1"],
  abac32: ["C1", "G1", "C1", "F1"],
  blues12: ["C1", "F1", "G1"],
  rhythm32: ["Bb1", "Bb1", "Eb1", "Bb1"],
  sixteen16: ["C1", "F1"],
  vamp8: ["D1", "D1"],
  autumnLeaves32: ["C1", "C1", "A1", "A1"],
  sunnySide32: ["C1", "C1", "F1", "C1"],
  blueBossa16: ["C1", "Eb1"]
};

const scheduler = {
  lookaheadMs: 25,
  scheduleAheadSeconds: 0.12
};

function getCurrentForm() {
  return forms[state.formKey];
}

function getTotalBars(form = getCurrentForm()) {
  return core.getTotalBars(form);
}

function getSectionForBar(barIndex, form = getCurrentForm()) {
  return core.getSectionForBar(barIndex, form);
}

function getCurrentFormCustomRoots() {
  if (!state.customBassRoots[state.formKey]) {
    state.customBassRoots[state.formKey] = {};
  }

  return state.customBassRoots[state.formKey];
}

function getCustomRootEntry(barIndex) {
  return getCurrentFormCustomRoots()[String(barIndex)] || null;
}

function shouldUseSecondHalfRoot(position) {
  return position.beatInBar > state.beatsPerBar / 2;
}

function isSecondHalfStart(position) {
  return position.beatInBar === Math.floor(state.beatsPerBar / 2) + 1;
}

function getRootSlotIndex(entry, beatInBar) {
  if (entry.length <= 1) {
    return 0;
  }
  if (entry.length === 2) {
    return beatInBar > state.beatsPerBar / 2 ? 1 : 0;
  }
  let slot = Math.min(beatInBar, entry.length) - 1;
  while (slot > 0 && !entry[slot]) {
    slot -= 1;
  }
  return slot;
}

function isRootStart(entry, beatInBar) {
  if (beatInBar === 1) {
    return true;
  }
  return entry.length === 2
    ? beatInBar === Math.floor(state.beatsPerBar / 2) + 1
    : entry.length > 2 && Boolean(entry[beatInBar - 1]);
}

function getCustomRootForPosition(position) {
  const entry = position.isCountIn ? null : getCustomRootEntry(position.barIndex);
  return entry ? entry[getRootSlotIndex(entry, position.beatInBar)] : null;
}

function getDefaultBassRootForPosition(position) {
  const roots = formBassRoots[state.formKey];
  if (!roots) {
    return "C1";
  }

  return roots[position.section.index] || roots[0] || "C1";
}

function getBassRootForPosition(position) {
  return getCustomRootForPosition(position);
}

function getBassRootLabel(root) {
  return bassRootLabels[root] || "C";
}

function getRootEntryLabel(entry) {
  if (!entry) {
    return "";
  }

  return entry.filter(Boolean).map(getBassRootLabel).join("/");
}

function getActiveLoopRange(form = getCurrentForm()) {
  return core.getLoopRange(form, els.sectionLoop.value);
}

function getPositionFromBeat(beatIndex) {
  return core.getPositionFromBeat({
    beatIndex,
    form: getCurrentForm(),
    beatsPerBar: state.beatsPerBar,
    sectionLoopValue: els.sectionLoop.value
  });
}

function shouldPlayMainClick(position) {
  return core.shouldPlayMainClick(position, els.clickMode.value);
}

function shouldPlayTopCue(position) {
  if (position.isCountIn || position.beatInBar !== 1) {
    return false;
  }

  const cueValue = els.cueInterval.value;
  return position.barIndex === 0 && (cueValue === "map" ? els.mapBell.checked : cueValue !== "off");
}

function shouldPlayPhraseCue(position) {
  if (position.isCountIn || position.beatInBar !== 1) {
    return false;
  }

  const cueValue = els.cueInterval.value;

  if (cueValue === "off" || cueValue === "chorus" || cueValue === "map") {
    return false;
  }

  if (position.barIndex === 0 && shouldPlayTopCue(position)) {
    return false;
  }

  return position.barIndex % Number(cueValue) === 0;
}

function getTradingOptionsForForm() {
  return [...core.getTradingOptions(getCurrentForm()), { value: "run", label: "Run" }]; // planned chorus by chorus, in runs.js
}

// A saved "sections" choice carries on as 8s where the two are the same and only 8s is offered.
function getOfferedTradingMode(value, options) {
  if (options.some((option) => option.value === value)) {
    return value;
  }

  return value === "tradeSections" ? "trade8" : "normal";
}

function renderTradingModeOptions() {
  const previousValue = els.practiceMode.value || "normal";
  const options = getTradingOptionsForForm();

  els.practiceMode.innerHTML = "";
  options.forEach((optionConfig) => {
    const option = document.createElement("option");
    option.value = optionConfig.value;
    const label = optionConfig.label.replace("Trade ", ""); // the menu is already called Trading mode
    option.textContent = label.charAt(0).toUpperCase() + label.slice(1);
    els.practiceMode.append(option);
  });

  els.practiceMode.value = getOfferedTradingMode(previousValue, options);
}

function isTradingMuteBar(position) {
  return !position.isCountIn && trading.turnAt(trading.barOf(position))?.who === "you";
}

// Everything stops for a drummer's turn. Anyone else keeps the band behind them.
function shouldMuteClickSupport(position) {
  return isTradingMuteBar(position);
}

// Whether this player sits out for now: always on your turn, during a drum solo, and while playing a solo of their own.
function isSittingOut(player, position) {
  if (shouldMuteClickSupport(position)) {
    return true;
  }

  if (!trading.on() || position.isCountIn) {
    return false;
  }

  // The rest of the band backs a soloist. Drums solo alone, and the piano plays its own left hand under its solo.
  const soloist = getSoloTurn(position)?.instrument;
  return soloist === "drums" || (soloist === player && player !== "piano");
}

function getAudioContextConstructor() {
  return window.AudioContext || window.webkitAudioContext;
}

function nowMs() {
  if (window.performance && typeof window.performance.now === "function") {
    return window.performance.now();
  }

  return Date.now();
}

function startLoop(callback, delayMs) {
  if (typeof window.setInterval === "function") {
    const intervalId = window.setInterval(callback, delayMs);
    return {
      stop: () => window.clearInterval(intervalId)
    };
  }

  let active = true;
  let timeoutId = null;
  const tick = () => {
    if (!active) {
      return;
    }

    callback();
    timeoutId = window.setTimeout(tick, delayMs);
  };

  timeoutId = window.setTimeout(tick, delayMs);
  return {
    stop: () => {
      active = false;
      window.clearTimeout(timeoutId);
    }
  };
}

async function resumeAudioContext(audio, timeoutMs = 3500) {
  if (audio.state === "closed") {
    return false;
  }

  let rejected = false;
  if (audio.state !== "running") {
    try {
      Promise.resolve(audio.resume()).catch(() => {
        rejected = true;
      });
    } catch (error) {
      return false;
    }
  }

  const deadline = nowMs() + timeoutMs;
  while (nowMs() < deadline) {
    if (audio.state === "running") {
      return true;
    }
    if (rejected || audio.state === "closed") {
      return false;
    }
    await new Promise((resolve) => window.setTimeout(resolve, 100));
  }

  return audio.state === "running";
}

async function isAudioClockAdvancing(audio, timeoutMs = 2000) {
  const startTime = audio.currentTime;
  const deadline = nowMs() + timeoutMs;

  while (nowMs() < deadline) {
    await new Promise((resolve) => window.setTimeout(resolve, 100));
    if (audio.state === "running" && audio.currentTime > startTime + 0.01) {
      return true;
    }
    if (audio.state === "closed") {
      return false;
    }
  }

  return false;
}

function discardAudioContext() {
  const audio = state.audioContext;
  state.audioContext = null;
  state.masterInput = null;

  if (audio) {
    audio.onstatechange = null;
  }

  if (audio && audio.state !== "closed") {
    try {
      audio.close().catch(() => {});
    } catch (error) {
      console.warn("Unable to close audio context", error);
    }
  }
}

function createAudioContext() {
  const AudioContextConstructor = getAudioContextConstructor();
  if (!AudioContextConstructor) {
    throw new Error("Web Audio is unavailable");
  }

  const audio = new AudioContextConstructor();
  state.audioContext = audio;
  audio.onstatechange = () => {
    if (state.audioContext === audio && state.isPlaying && state.usesAudio && audio.state !== "running") {
      pauseForAudioInterruption();
    }
  };
  return audio;
}

function setAudioStatus(message) {
  els.audioStatus.textContent = message;
  els.audioStatus.hidden = !message;
}

function setRuntimeStatus(message) {
  document.body.dataset.runtimeStatus = message;

  if (els.runtimeStatus) {
    els.runtimeStatus.textContent = message;
  }
}

function ensureMasterOutput() {
  const audio = state.audioContext;
  if (!audio) {
    return null;
  }

  if (!state.masterInput) {
    const input = audio.createGain();
    const limiter = audio.createDynamicsCompressor();
    limiter.threshold.setValueAtTime(-8, audio.currentTime);
    limiter.knee.setValueAtTime(4, audio.currentTime);
    limiter.ratio.setValueAtTime(12, audio.currentTime);
    limiter.attack.setValueAtTime(0.003, audio.currentTime);
    limiter.release.setValueAtTime(0.16, audio.currentTime);
    input.connect(limiter);
    limiter.connect(audio.destination);
    state.masterInput = input;
  }

  return state.masterInput;
}

function connectToOutput(node) {
  const output = ensureMasterOutput();
  if (output) {
    node.connect(output);
  }
}

function getChannelVolume(channel) {
  if (channel === "click") {
    return Number(els.clickVolume.value) / 100;
  }

  if (channel === "cue") {
    return Number(els.cueVolume.value) / 100;
  }

  return 1;
}

function playTone(time, frequency, duration, gainLevel, type = "sine", channel = "cue") {
  const audio = state.audioContext;
  if (!audio) {
    return;
  }

  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  const outputLevel = Math.max(0.0001, gainLevel * getChannelVolume(channel));

  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, time);
  gain.gain.setValueAtTime(0.0001, time);
  gain.gain.exponentialRampToValueAtTime(outputLevel, time + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

  oscillator.connect(gain);
  connectToOutput(gain);
  oscillator.start(time);
  oscillator.stop(time + duration + 0.03);
}

function getBassVolume() {
  return Number(els.bassVolume.value) / 100;
}

function getBeatDuration() {
  return 60 / state.bpm;
}

function getBassOctaveSemitones() {
  return Number(els.bassOctave.value || 0);
}

function decodeAudio(audio, base64) {
  const bytes = Uint8Array.from(window.atob(base64), (character) => character.charCodeAt(0));
  return new Promise((resolve, reject) => {
    audio.decodeAudioData(bytes.buffer, resolve, reject);
  });
}

function findSampleStart(buffer) {
  const data = buffer.getChannelData(0);
  const peak = data.reduce((highest, value) => Math.max(highest, Math.abs(value)), 0);
  const onset = data.findIndex((value) => Math.abs(value) > peak * 0.05);
  return Math.max(0, onset / buffer.sampleRate - 0.003);
}

// The sounds are 4 MB, so they load beside the app rather than ahead of it. Waits for one file, already here or on its way.
function samplesArrive(name, file) {
  if (window[name]) return Promise.resolve();
  // Listening on the document, because the page may not have reached this file's tag yet.
  return new Promise((resolve) => document.addEventListener("load", ({ target }) => {
    if (target.src?.includes(file)) resolve();
  }, true));
}

// Decoded buffers outlive any one audio context, so each of these runs once, when its sounds arrive.
async function loadPianoSamples() {
  const OfflineContext = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  const sources = window.FormClickPianoSamples;
  if (!OfflineContext || !sources) {
    return;
  }

  try {
    const audio = new OfflineContext(1, 1, 44100);
    const samples = {};
    await Promise.all(Object.entries(sources).flatMap(([layer, notes]) => Object.entries(notes).map(async ([note, base64]) => {
      const buffer = await decodeAudio(audio, base64);
      samples[layer] = samples[layer] || {};
      samples[layer][note] = { buffer, startOffset: findSampleStart(buffer) };
    })));
    state.pianoSamples = samples;
  } catch (error) {
    console.warn("Piano samples unavailable", error);
  }
}

async function loadSaxSamples() {
  const OfflineContext = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (!OfflineContext || !window.FormClickSaxSamples) {
    return;
  }

  try {
    const audio = new OfflineContext(1, 1, 44100);
    state.saxSamples = Object.fromEntries(await Promise.all(Object.entries(window.FormClickSaxSamples).map(async ([note, base64]) => {
      const buffer = await decodeAudio(audio, base64);
      return [note, { buffer, startOffset: findSampleStart(buffer) }];
    })));
  } catch (error) {
    console.warn("Saxophone samples unavailable", error);
  }
}

async function loadDrumSamples() {
  const OfflineContext = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (!OfflineContext || !window.FormClickDrumSamples) {
    return;
  }

  try {
    const audio = new OfflineContext(1, 1, 44100);
    const decodeKit = async (sources) => Object.fromEntries(await Promise.all(Object.entries(sources).map(async ([drum, hits]) => (
      [drum, await Promise.all(hits.map(async ({ v, gain, data }) => {
        const buffer = await decodeAudio(audio, data);
        return { v, gain, buffer, startOffset: findSampleStart(buffer) };
      }))]
    ))));
    const sticks = await decodeKit(window.FormClickDrumSamples);
    const brushes = await decodeKit(window.FormClickBrushSamples || {});
    // The feet play the same bass drum and hi-hat whatever the hands are holding.
    state.drumSamples = { sticks, brushes: { kick: sticks.kick, pedal: sticks.pedal, ...brushes } };
  } catch (error) {
    console.warn("Drum samples unavailable", error);
  }
}

async function loadBassSamples() {
  const OfflineContext = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  const sources = window.FormClickBassSamples;
  if (!OfflineContext || !sources) {
    return;
  }

  try {
    const audio = new OfflineContext(1, 1, 44100);
    const samples = {};
    await Promise.all(Object.entries(sources).map(async ([note, base64]) => {
      const buffer = await decodeAudio(audio, base64);
      // Some browsers keep the silence that MP3 encoding adds, which would make the bass late.
      samples[note] = { buffer, startOffset: findSampleStart(buffer) };
    }));
    state.bassSamples = samples;
  } catch (error) {
    console.warn("Bass samples unavailable, using the synth bass", error);
  }
}

function playSampledBassNote(time, midiNote, duration, velocity, vibrato = false) {
  const audio = state.audioContext;
  const sampleNotes = Object.keys(state.bassSamples).map(Number);
  if (!sampleNotes.length) {
    return false;
  }

  const sampleNote = core.getNearestSampleNote(midiNote, sampleNotes);
  const { buffer, startOffset } = state.bassSamples[sampleNote];
  const source = audio.createBufferSource();
  const gain = audio.createGain();
  const level = 1.3 * getBassVolume() * velocity;
  const releaseTime = time + duration;

  source.buffer = buffer;
  source.playbackRate.setValueAtTime(Math.pow(2, (midiNote - sampleNote) / 12), time);
  gain.gain.setValueAtTime(level, time);
  gain.gain.setTargetAtTime(0, releaseTime, 0.03);

  if (vibrato && duration > 0.7) {
    // A held note starts plain, then warms up.
    const wobble = audio.createOscillator();
    const depth = audio.createGain();
    wobble.frequency.value = 5;
    depth.gain.setValueAtTime(0, time + 0.3);
    depth.gain.linearRampToValueAtTime(11, time + 0.8);
    wobble.connect(depth).connect(source.detune);
    wobble.start(time);
    wobble.stop(releaseTime + 0.2);
  }

  source.connect(gain);
  connectToOutput(gain);
  source.start(time, startOffset);
  source.stop(releaseTime + 0.2);
  return true;
}

function playBassRoot(time, root, duration, velocity) {
  playBassMidi(time, bassBaseMidiNote + (bassRootSemitones[root] ?? 0) + getBassOctaveSemitones(), duration, velocity);
}

function playBassMidi(time, midiNote, duration, velocity, vibrato = false) {
  if (!state.audioContext || !els.rootEditEnabled.checked || getBassVolume() === 0) {
    return;
  }

  if (!playSampledBassNote(time, midiNote, duration, velocity, vibrato)) {
    playKeyboardBassNote(time, 440 * Math.pow(2, (midiNote - 69) / 12), duration, velocity);
  }
}

function playKeyboardBassNote(time, frequency, duration, velocity = 1) {
  const audio = state.audioContext;
  const subOscillator = audio.createOscillator();
  const toneOscillator = audio.createOscillator();
  const clickOscillator = audio.createOscillator();
  const subGain = audio.createGain();
  const toneGain = audio.createGain();
  const clickGain = audio.createGain();
  const filter = audio.createBiquadFilter();
  const gain = audio.createGain();
  const level = 0.14 * getBassVolume() * velocity;
  const releaseTime = Math.max(time + 0.12, time + duration);

  subOscillator.type = "sine";
  subOscillator.frequency.setValueAtTime(frequency, time);

  toneOscillator.type = "triangle";
  toneOscillator.frequency.setValueAtTime(frequency * 2, time);

  clickOscillator.type = "square";
  clickOscillator.frequency.setValueAtTime(frequency * 4, time);

  subGain.gain.setValueAtTime(0.9, time);
  toneGain.gain.setValueAtTime(0.26, time);
  clickGain.gain.setValueAtTime(0.12, time);
  clickGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.055);

  filter.type = "lowpass";
  filter.frequency.setValueAtTime(620, time);
  filter.frequency.exponentialRampToValueAtTime(360, time + 0.18);
  filter.Q.setValueAtTime(0.65, time);

  gain.gain.setValueAtTime(0.0001, time);
  gain.gain.exponentialRampToValueAtTime(level, time + 0.012);
  gain.gain.setValueAtTime(Math.max(0.0001, level * 0.9), Math.max(time + 0.04, releaseTime - 0.1));
  gain.gain.exponentialRampToValueAtTime(0.0001, releaseTime);

  subOscillator.connect(subGain);
  toneOscillator.connect(toneGain);
  clickOscillator.connect(clickGain);
  subGain.connect(filter);
  toneGain.connect(filter);
  clickGain.connect(filter);
  filter.connect(gain);
  connectToOutput(gain);
  subOscillator.start(time);
  toneOscillator.start(time);
  clickOscillator.start(time);
  subOscillator.stop(releaseTime + 0.04);
  toneOscillator.stop(releaseTime + 0.04);
  clickOscillator.stop(time + 0.07);
}

// Chords typed into a bar come first, then the song's own. A bar with only a root uses that root and its fifth.
function getWalkingChords(barIndex) {
  const entry = getCustomRootEntry(barIndex);
  if (!entry) {
    return null;
  }
  const edited = getCurrentFormCustomRoots()[`chords:${barIndex}`];
  if (edited && JSON.stringify(window.FormClickLibrary.rootsFromChords(edited)) === JSON.stringify(entry)) {
    return edited.length === 1 ? edited : Array.from({ length: state.beatsPerBar }, (_, beat) => edited[beat] || "");
  }
  const song = songPresets[state.songPresetKey];
  const chords = song?.chords?.[barIndex];
  if (chords && JSON.stringify(entry) === JSON.stringify(song.roots[barIndex])) {
    return chords;
  }
  const names = entry.map((root) => (root ? `${getBassRootLabel(root)}?` : ""));
  if (entry.length !== 2) {
    return names;
  }
  const slots = Array(state.beatsPerBar).fill("");
  slots[0] = names[0];
  slots[Math.floor(state.beatsPerBar / 2)] = names[1];
  return slots;
}

const SAX_LEVEL = 0.38;
const PIANO_LEVEL = 0.47;

// Built-in tunes usually played with even half-beats rather than swung ones.
const straightSongs = ["blueBossaCm", "std-the-girl-from-ipanema", "std-st-thomas"];

function isStraightFeel() {
  const song = songPresets[state.songPresetKey];
  return song?.feel === "straight" || straightSongs.includes(state.songPresetKey);
}

function getLoopChords() {
  const loop = getActiveLoopRange();
  return Array.from({ length: loop.bars }, (_, index) => getWalkingChords(loop.start + index));
}

function getWalkingEvent(position) {
  const loop = getActiveLoopRange();
  const bars = getLoopChords();
  const key = JSON.stringify([bars, state.beatsPerBar, position.chorus]);
  if (state.walkingKey !== key) {
    state.walkingKey = key;
    const line = window.FormClickWalking.buildLine(bars, state.beatsPerBar, position.chorus);
    state.walkingLine = window.FormClickWalking.addFeel(line, state.beatsPerBar, position.chorus);
  }
  return state.walkingLine[(position.barIndex - loop.start) * state.beatsPerBar + position.beatInBar - 1];
}

// The two half-beats of this beat: what the piano plays on it, and what it plays between it and the next.
function getCompingHits(position) {
  const loop = getActiveLoopRange();
  const bars = getLoopChords();
  const options = { feel: window.FormClickComping.tempoFeel(state.bpm), even: isStraightFeel(), held: state.pianoStyle === "held" };
  const key = JSON.stringify([bars, state.beatsPerBar, position.chorus, options]);
  if (state.compingKey !== key) {
    state.compingKey = key;
    state.compingHits = new Map(window.FormClickComping.buildComping(bars, state.beatsPerBar, position.chorus, options).map((hit) => [hit.slot, hit]));
  }
  const slot = ((position.barIndex - loop.start) * state.beatsPerBar + position.beatInBar - 1) * 2;
  return [state.compingHits.get(slot), state.compingHits.get(slot + 1)];
}

// The piano goes out dry with a little of a small room mixed in, so short chords don't stop dead.
function getPianoOutput() {
  const audio = state.audioContext;
  if (state.pianoOutput?.context !== audio) {
    const input = audio.createGain();
    const tone = audio.createBiquadFilter();
    const room = audio.createConvolver();
    const wet = audio.createGain();
    const length = Math.floor(audio.sampleRate * 0.9);
    const impulse = audio.createBuffer(2, length, audio.sampleRate);
    for (let channel = 0; channel < 2; channel += 1) {
      const data = impulse.getChannelData(channel);
      let smooth = 0;
      for (let index = 0; index < length; index += 1) {
        smooth += ((Math.random() * 2 - 1) - smooth) * 0.22; // softens the room's top end
        data[index] = smooth * Math.exp((-6 * index) / length) * Math.min(1, index / (audio.sampleRate * 0.008));
      }
    }
    tone.type = "lowpass";
    tone.frequency.value = 5200;
    tone.Q.value = 0.3;
    room.buffer = impulse;
    wet.gain.value = 0.3;
    input.connect(tone);
    connectToOutput(tone);
    tone.connect(room);
    room.connect(wet);
    connectToOutput(wet);
    state.pianoOutput = input;
  }
  return state.pianoOutput;
}

function playPianoChord(time, notes, duration, velocity, level = 1) {
  const audio = state.audioContext;
  const samples = state.pianoSamples?.[velocity > 0.74 ? "firm" : "soft"];
  const volume = Number(els.pianoVolume.value) / 100;
  if (!audio || !samples || volume === 0) {
    return false;
  }

  const output = getPianoOutput();
  const sampleNotes = Object.keys(samples).map(Number);
  const releaseTime = time + duration;
  notes.forEach((note, index) => {
    const sampleNote = core.getNearestSampleNote(note, sampleNotes);
    const { buffer, startOffset } = samples[sampleNote];
    const source = audio.createBufferSource();
    const gain = audio.createGain();
    const start = time + index * 0.005; // fingers never land at exactly the same moment
    const balance = index === notes.length - 1 ? 1 : 0.8; // the top note sings, the inner notes stay under it
    source.buffer = buffer;
    source.playbackRate.setValueAtTime(Math.pow(2, (note - sampleNote) / 12), time);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(PIANO_LEVEL * level * volume * velocity * balance, start + 0.004);
    gain.gain.setTargetAtTime(0, Math.max(releaseTime, start + 0.03), 0.075); // the damper settles rather than cutting off
    source.connect(gain);
    gain.connect(output);
    source.start(start, startOffset);
    source.stop(releaseTime + 0.6);
  });
  return true;
}

// Players here with a famous recording of the song.
const famousPlayers = {
  autumnLeavesGm: ["evans", "lafaro", "cannonball", "blakey"], // Portrait in Jazz, Somethin' Else
  "std-someday-my-prince-will-come": ["evans", "lafaro"], // Portrait in Jazz
  "std-what-is-this-thing-called-love": ["evans", "lafaro"], // Portrait in Jazz
  "std-solar": ["evans", "lafaro"], // Sunday at the Village Vanguard
  "std-so-what": ["evans", "cannonball", "chambers"], // Kind of Blue
  "std-all-blues": ["evans", "cannonball", "chambers"], // Kind of Blue
  "std-softly-as-in-a-morning-sunrise": ["kelly", "chambers", "rollins", "elvin"], // Kelly Blue, A Night at the Village Vanguard
  "std-on-green-dolphin-street": ["kelly", "chambers"], // Kelly Blue
  "std-bye-bye-blackbird": ["chambers", "philly"], // 'Round About Midnight
  "std--round-midnight": ["monk", "chambers", "philly"],
  "std-blue-monk": ["monk"],
  "std-straight-no-chaser": ["monk"],
  "std-st-thomas": ["rollins", "roach"], // Saxophone Colossus
  "std-oleo": ["rollins"],
  "std-a-night-in-tunisia": ["blakey"], // A Night in Tunisia
  "std-stella-by-starlight": ["hancock"], // My Funny Valentine
  "std-my-funny-valentine": ["hancock"], // My Funny Valentine
  "std-body-and-soul": ["gordon"]
};

// Where each phrase of the melody starts and how long it lasts, in beats from bar 1. Never any notes.
const melodyShapes = {
  autumnLeavesGm: [[-3, 7], [5, 7], [13, 7], [21, 7], [29, 7], [37, 7], [45, 7], [53, 7], [62, 14], [77, 15], [93, 15], [109, 13]],
  blueBossaCm: [[-1, 14], [15, 14], [31, 14], [47, 13]]
};

// The melody's phrases during this turn, so the solo can breathe where the tune does. Null when they aren't known.
function getMelodyPhrases(turn, loop) {
  const shape = state.beatsPerBar === 4 && melodyShapes[state.songPresetKey];
  return shape ? window.FormClickSoloing.phrasesIn(shape, {
    form: getTotalBars() * 4, loopStart: loop.start * 4, loopLength: loop.bars * 4, from: turn.startBar * 4, beats: turn.bars * 4
  }) : null;
}

// What kind of song this is, for choosing musicians who suit it.
function describeSong() {
  const preset = songPresets[state.songPresetKey];
  const form = getTotalBars();
  const chordAt = (bar) => window.FormClickWalking.parseChord((getWalkingChords(bar) || []).find(Boolean)); // no chords until a song is chosen
  const [first, fourth] = form % 12 ? [chordAt(0)] : [chordAt(0), chordAt(form / 3)]; // a blues moves up a fourth a third of the way in
  const isBlues = first && fourth && (fourth.root - first.root + 12) % 12 === 5 && first.steps.third === 4
    && (first.steps.seventh === 10 || /blues/i.test(preset?.title || ""));
  const key = getSongKey()?.name || "";
  return {
    bpm: state.bpm,
    beatsPerBar: state.beatsPerBar,
    straight: isStraightFeel(),
    blues: Boolean(isBlues),
    minor: /minor|major/i.test(key) ? /minor/i.test(key) : first?.steps.third === 3,
    known: famousPlayers[state.songPresetKey] || []
  };
}

// The solo being played on the band's turn, and which beat of it this is.
function getSoloTurn(position, early = false) {
  const turn = position.isCountIn ? null : trading.turnAt(trading.barOf(position));
  const solo = turn && trading.soloFor(turn, early);
  return solo?.notes ? {
    notes: solo.notes,
    instrument: solo.instrument,
    style: solo.player,
    beat: (trading.barOf(position) - turn.start) * state.beatsPerBar + position.beatInBar - 1,
    beats: turn.bars * state.beatsPerBar
  } : null;
}

// One line, blown rather than struck: some notes run together, long ones warm up, and leaned-on ones can scoop up from below.
function playSax(time, { notes: [pitch], length, velocity, grace, tied, vibrato }, beatDuration) {
  const audio = state.audioContext;
  const samples = state.saxSamples;
  const volume = Number(els.saxVolume.value) / 100;
  if (!audio || !samples || volume === 0) {
    return;
  }

  const sampleNote = core.getNearestSampleNote(pitch, Object.keys(samples).map(Number));
  const { buffer, startOffset } = samples[sampleNote];
  const source = audio.createBufferSource();
  const tone = audio.createBiquadFilter();
  const gain = audio.createGain();
  const duration = length * beatDuration;
  const level = SAX_LEVEL * volume * velocity * velocity;
  const attack = tied ? 0.03 : 0.012;
  const start = tied ? Math.max(audio.currentTime, time - 0.012) : time;
  source.buffer = buffer;
  source.playbackRate.setValueAtTime(Math.pow(2, (pitch - sampleNote) / 12), start);
  tone.type = "lowpass"; // softer notes are darker
  tone.frequency.value = 1500 + 5200 * velocity * velocity;
  tone.Q.value = 0.2;
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(level, start + attack);
  if (duration > 0.45) {
    gain.gain.linearRampToValueAtTime(level * 0.8, start + duration); // a held note relaxes
  } else {
    gain.gain.setValueAtTime(level, start + Math.max(attack, duration));
  }
  gain.gain.setTargetAtTime(0, start + Math.max(attack + 0.02, duration), 0.028);
  if (grace) {
    source.detune.setValueAtTime(-110, start);
    source.detune.linearRampToValueAtTime(0, start + 0.09);
  }
  if (vibrato && duration > 0.4) {
    const wobble = audio.createOscillator();
    const depth = audio.createGain();
    wobble.frequency.value = 5.3;
    depth.gain.setValueAtTime(0, start + 0.22);
    depth.gain.linearRampToValueAtTime(16, start + 0.6);
    wobble.connect(depth);
    depth.connect(source.detune);
    wobble.start(start);
    wobble.stop(start + duration + 0.2);
  }
  source.connect(tone);
  tone.connect(gain);
  gain.connect(getPianoOutput()); // the same small room as the piano
  source.start(start, startOffset + (tied ? 0.09 : 0)); // a tied note skips the tongue
  source.stop(start + duration + 0.25);
}

// Works out the band's next solo a bar early, because a whole chorus takes long enough to make its first notes late.
function prepareSolo(beatIndex) {
  // In a run one player's solo can follow another's.
  const position = getPositionFromBeat(beatIndex);
  const next = getPositionFromBeat(beatIndex + state.beatsPerBar);
  const turnStart = ({ isCountIn, ...place }) => (isCountIn ? null : trading.turnAt(trading.barOf(place))?.start);
  if (!getSoloTurn(position) || turnStart(position) !== turnStart(next)) {
    getSoloTurn(next, true);
  }
}

function scheduleSolo(position, time) {
  const solo = position.isCountIn ? null : getSoloTurn(position);
  if (!solo) {
    return;
  }

  const beatDuration = getBeatDuration();
  solo.notes.forEach((note) => {
    // A last note on beat 1 of the player's turn is set going from the beat before, while it's still the band's.
    const early = note.beat >= solo.beats ? 1 : 0;
    if (note.beat - early !== solo.beat) {
      return;
    }

    const start = time + (early + window.FormClickSoloing.noteOffset(note, state.bpm, isStraightFeel())) * beatDuration;
    if (solo.instrument === "drums") {
      playDrum(start, note.drum, note.velocity, 0, "sticks");
      return;
    }
    if (solo.instrument === "sax") {
      playSax(start, note, beatDuration);
      return;
    }
    if (solo.instrument === "bass") {
      note.notes.forEach((pitch) => playBassMidi(start, pitch, note.length * beatDuration, note.velocity * 1.15, note.vibrato));
      return;
    }
    if (note.grace) {
      playPianoChord(Math.max(time, start - 0.055), [note.grace], 0.05, 0.5);
    }
    playPianoChord(start, note.notes, note.length * beatDuration, note.velocity, note.notes.length > 1 ? 1.1 : 1.35); // one note has to carry as far as a chord
  });
}

function schedulePiano(position, time) {
  if (!state.pianoEnabled) {
    return;
  }

  if (position.isCountIn) {
    getCompingHits({ ...position, barIndex: getActiveLoopRange().start }); // prepare the first chorus during the count-in
    return;
  }

  if (isSittingOut("piano", position)) {
    return;
  }

  const beatDuration = getBeatDuration();
  const offBeat = window.FormClickWalking.offBeat(state.bpm, isStraightFeel());
  const solo = getSoloTurn(position);
  const isMySolo = solo?.instrument === "piano";
  getCompingHits(position).forEach((hit, half) => {
    if (hit && isMySolo) {
      const notes = window.FormClickSoloing.thinComping(solo.notes, solo.beat, half, hit.notes);
      if (notes) {
        playPianoChord(time + half * offBeat * beatDuration, notes, Math.min(hit.length, 0.7) * beatDuration, hit.velocity * 0.72);
      }
    } else if (hit) {
      playPianoChord(time + half * offBeat * beatDuration, hit.notes, hit.length * beatDuration, hit.velocity, solo?.instrument === "bass" ? 0.45 : solo ? 0.8 : 1); // lighter behind a solo, and much lighter behind a bass solo
    }
  });
}

const DRUM_LEVEL = 1.6;

// The drummer follows the form, so it plays even when a song has no chords yet.
function getDrumHits(position) {
  const loop = getActiveLoopRange();
  const sections = getCurrentForm().sections;
  const sectionBars = loop.active ? [loop.bars] : sections.map((section) => section.bars);
  let piano = null;
  if (state.pianoEnabled) {
    getCompingHits(position);
    piano = state.compingHits;
  }
  const options = { feel: window.FormClickComping.tempoFeel(state.bpm), even: isStraightFeel(), brushes: state.drumsStyle === "brushes" };
  const key = JSON.stringify([sectionBars, state.beatsPerBar, position.chorus, options, piano ? state.compingKey : ""]);
  if (state.drumsKey !== key) {
    state.drumsKey = key;
    state.drumHits = window.FormClickDrumming.buildDrums(sectionBars, state.beatsPerBar, position.chorus, { ...options, piano });
  }
  return state.drumHits[(position.barIndex - loop.start) * state.beatsPerBar + position.beatInBar - 1] || [];
}

function playDrum(time, drum, velocity, duration = 0, sound = state.drumsStyle) {
  const audio = state.audioContext;
  const samples = state.drumSamples?.[sound === "brushes" ? "brushes" : "sticks"][drum];
  const volume = Number(els.drumsVolume.value) / 100;
  if (!audio || !samples || volume === 0) {
    return;
  }

  state.lastDrumSample = state.lastDrumSample || {};
  const { index, gain: level } = window.FormClickDrumming.chooseSample(samples, velocity, Math.random, state.lastDrumSample[drum]);
  state.lastDrumSample[drum] = index;
  const source = audio.createBufferSource();
  const gain = audio.createGain();
  source.buffer = samples[index].buffer;
  const loudness = DRUM_LEVEL * volume * level;
  source.connect(gain);
  connectToOutput(gain);
  if (duration) {
    // A brush sweep is one stroke: it swells just after the beat, brightens as the brush speeds up, then falls away
    // to a whisper that joins it to the next stroke.
    const full = duration * 1.2;
    const steps = 48;
    const swell = Array.from({ length: steps + 1 }, (_, step) => {
      const place = (step / steps) * 1.2;
      return place < 0.16 ? Math.sin((place / 0.16) * Math.PI / 2) ** 2 : place < 0.9 ? Math.cos(((place - 0.16) / 0.74) * Math.PI / 2) ** 2 : 0;
    });
    const joined = swell.map((value, step) => {
      const place = (step / steps) * 1.2;
      return loudness * (0.86 * value + 0.14 * Math.min(1, place / 0.16, Math.max(0, (1.2 - place) / 0.2)));
    });
    const brush = audio.createBiquadFilter();
    brush.type = "lowpass";
    brush.Q.value = 0.3;
    brush.frequency.value = 2200;
    source.disconnect();
    source.connect(brush);
    brush.connect(gain);
    gain.gain.value = 0;
    gain.gain.setValueCurveAtTime(new Float32Array(joined), time, full);
    brush.frequency.setValueCurveAtTime(new Float32Array(swell.map((value) => 2200 + 5800 * value)), time, full);
    source.loop = true; // only matters when a sweep is longer than its recording
    source.start(time, Math.random() * Math.max(0, samples[index].buffer.duration - full - 0.1));
    source.stop(time + full + 0.02);
    return;
  }
  gain.gain.value = loudness;
  source.start(time, samples[index].startOffset);
}

function scheduleDrums(position, time) {
  if (!state.drumsEnabled) {
    return;
  }

  if (position.isCountIn) {
    getDrumHits({ ...position, barIndex: getActiveLoopRange().start }); // prepare the first chorus during the count-in
    return;
  }

  if (isSittingOut("drums", position)) {
    return;
  }

  const beatDuration = getBeatDuration();
  const offBeat = window.FormClickWalking.offBeat(state.bpm, isStraightFeel());
  const quiet = getSoloTurn(position)?.instrument === "bass" ? 0.4 : 1; // room for a bass solo
  getDrumHits(position).forEach(({ drum, at, velocity, length = 0 }) => {
    const place = at === 0.5 ? offBeat : at;
    // The ride stays right on the beat. The snare sits a touch behind it, as a drummer's left hand does.
    const late = drum === "snare" || drum === "cross" ? 0.004 + Math.random() * 0.005 : Math.random() * 0.003;
    playDrum(time + place * beatDuration + late, drum, velocity * quiet, length * beatDuration);
  });
}

function scheduleBass(position, time) {
  if (position.isCountIn && els.bassStyle.value === "walking") {
    getWalkingEvent({ ...position, barIndex: getActiveLoopRange().start }); // prepare the first chorus during the count-in
  }

  if (position.isCountIn || !els.rootEditEnabled.checked || isSittingOut("bass", position)) {
    return;
  }

  const customEntry = getCustomRootEntry(position.barIndex);
  if (!customEntry) {
    return;
  }

  const bassRoot = getBassRootForPosition(position);
  if (!bassRoot) {
    return;
  }

  const beatDuration = getBeatDuration();

  if (els.bassStyle.value === "walking") {
    const event = getWalkingEvent(position);
    if (event) {
      // Keep octave changes inside the range the recorded notes cover.
      const fit = (note) => {
        const midiNote = note + getBassOctaveSemitones();
        return midiNote < 24 ? midiNote + 12 : midiNote > 59 ? midiNote - 12 : midiNote;
      };
      const offBeat = window.FormClickWalking.offBeat(state.bpm, isStraightFeel());
      const skip = event.skip && event.skip.chance < window.FormClickWalking.skipChance(state.bpm) ? event.skip : null;
      playBassMidi(time, fit(event.note), beatDuration * (skip ? offBeat * 0.9 : event.length), event.velocity);
      if (skip) {
        playBassMidi(time + offBeat * beatDuration, fit(skip.note), beatDuration * (1 - offBeat) * 0.85, skip.velocity);
      }
    }
    return;
  }

  if (els.bassStyle.value === "ballad") {
    if (isRootStart(customEntry, position.beatInBar)) {
      let noteBeats = 1;
      while (position.beatInBar + noteBeats <= state.beatsPerBar && !isRootStart(customEntry, position.beatInBar + noteBeats)) {
        noteBeats += 1;
      }
      playBassRoot(time, bassRoot, beatDuration * noteBeats * 0.96, 0.95);
    }
    return;
  }

  const pulseVelocity = position.beatInBar === 1 ? 0.92 : position.beatInBar === 3 ? 0.8 : 0.68;
  playBassRoot(time, bassRoot, beatDuration * 0.94, pulseVelocity);
}

function playRideBell(time, intensity = 1) {
  playTone(time, 1480, 0.2, 0.13 * intensity, "triangle", "cue");
  playTone(time + 0.008, 2210, 0.11, 0.055 * intensity, "sine", "cue");
  playTone(time + 0.015, 2960, 0.075, 0.035 * intensity, "sine", "cue");
}

function playPhraseCue(time) {
  playRideBell(time + 0.015, 0.7);
}

function playTopCue(time) {
  // A deep bell, so the top of a chorus never sounds like the other cues.
  playTone(time, 740, 0.9, 0.13, "triangle", "cue");
  playTone(time, 1110, 0.7, 0.065, "sine", "cue");
  playTone(time, 1865, 0.4, 0.032, "sine", "cue");
}

// Melody cues ring like a vibraphone, high where a phrase starts and lower where it ends.
function playVibes(time, frequency) {
  playTone(time, frequency, 0.8, 0.13, "sine");
  playTone(time, frequency * 4, 0.18, 0.03, "sine");
}

function playPhraseMapCueIn(time) {
  playVibes(time, 1175);
}

function playPhraseMapCueOut(time) {
  playVibes(time, 784);
}

function scheduleVisualBeat(beatIndex, delayMs) {
  const generation = state.playbackGeneration;
  const timeoutId = window.setTimeout(() => {
    state.visualTimeoutIds.delete(timeoutId);
    if (!state.isPlaying || generation !== state.playbackGeneration) {
      return;
    }

    state.activeBeatIndex = beatIndex;
    renderPosition();
  }, delayMs);
  state.visualTimeoutIds.add(timeoutId);
}

// Without this, the beat count would be read against the new length and jump to another bar.
function keepBarAcrossLoopChange(from, to) {
  const remap = (beatIndex) => core.remapBeatForLoop({ beatIndex, form: getCurrentForm(), beatsPerBar: state.beatsPerBar, from, to });
  if (state.beatIndex >= 0) {
    state.playbackBeatOffset = remap(state.beatIndex + state.playbackBeatOffset) - state.beatIndex;
  }
  state.activeBeatIndex = remap(state.activeBeatIndex);
}

function scheduleBeat(beatIndex, time) {
  const position = getPositionFromBeat(beatIndex);
  const accent = position.isCountIn || position.beatInBar === 1;
  const muteSupport = shouldMuteClickSupport(position);
  const muteClickGap = core.isClickGapBeat(beatIndex, state.beatsPerBar, Number(els.clickGaps.value));

  if (!muteSupport && !muteClickGap && shouldPlayMainClick(position)) {
    playTone(time, accent ? 920 : 560, 0.045, accent ? 0.18 : 0.12, "square", "click");
  }

  if (!muteSupport && shouldPlayPhraseCue(position)) {
    playPhraseCue(time);
  }

  if (!muteSupport && shouldPlayTopCue(position)) {
    playTopCue(time);
  }

  if (shouldPlayPhraseMapCue(position, "in")) {
    playPhraseMapCueIn(time + 0.02);
  }

  if (shouldPlayPhraseMapCue(position, "out")) {
    playPhraseMapCueOut(time + 0.02);
  }

  scheduleBass(position, time);
  schedulePiano(position, time);
  scheduleDrums(position, time);
  scheduleSolo(position, time);
  prepareSolo(beatIndex);
  trading.markBeat(beatIndex, time);

  const visualDelay = Math.max(0, (time - state.audioContext.currentTime) * 1000);
  scheduleVisualBeat(beatIndex, visualDelay);
}

// The band's last chord: the song's home chord, held, with a cymbal if the drummer is playing. A bell if nobody else is.
function playRunEnding(time) {
  const home = /^([A-G][b#]?) (major|minor)$/.exec(getSongKey()?.name || "");
  const chart = getLoopChords();
  const chord = window.FormClickWalking.parseChord(home ? `${home[1]}${home[2] === "minor" ? "m7" : "6"}` : chart.at(-1)?.findLast(Boolean) || "");
  const length = Math.max(2.6, 4 * getBeatDuration());
  if (state.drumsEnabled) {
    playDrum(time, "crash", 0.8, 0, "sticks");
    playDrum(time, "kick", 0.75, 0, "sticks");
  }
  if (!chord || !(state.pianoEnabled || els.rootEditEnabled.checked)) {
    playTopCue(time);
    return length;
  }
  const from = (lowest, step) => lowest + ((((chord.root + step - lowest) % 12) + 12) % 12);
  playBassMidi(time, from(28, 0), length, 0.95);
  if (state.pianoEnabled) {
    const { third = 4, fifth = 7 } = chord.steps;
    playPianoChord(time, [from(52, third), from(57, fifth), from(62, 2)].sort((a, b) => a - b), length, 0.72);
  }
  return length;
}

// A run stops by itself: everyone lands on the beat after the last chorus, and the chord rings.
function endRun(time) {
  const length = playRunEnding(time);
  const generation = state.playbackGeneration;
  state.runEnding = true;
  const left = (seconds) => Math.max(0, (time + seconds - state.audioContext.currentTime) * 1000);
  const at = (seconds, act) => {
    const timeoutId = window.setTimeout(() => {
      state.visualTimeoutIds.delete(timeoutId);
      if (state.isPlaying && generation === state.playbackGeneration) act();
    }, left(seconds));
    state.visualTimeoutIds.add(timeoutId);
  };
  at(0, () => { state.runEnded = true; renderPosition(); });
  at(length + 0.3, () => stopMetronome());
}

function runScheduler() {
  const audio = state.audioContext;
  if (!audio || audio.state !== "running") {
    pauseForAudioInterruption();
    return;
  }

  if (state.runEnding) {
    return;
  }

  const audioTime = audio.currentTime;
  if (audioTime > state.audioClockTime + 0.001) {
    state.audioClockTime = audioTime;
    state.audioClockProgressMs = nowMs();
  } else if (nowMs() - state.audioClockProgressMs > 1500) {
    state.audioNeedsReset = true;
    pauseForAudioInterruption();
    return;
  }

  if (state.nextNoteTime < audioTime - 1) {
    state.audioNeedsReset = true;
    pauseForAudioInterruption();
    return;
  }

  // A reply waits for as much of the player's turn as it can, but is ready before its first note is due.
  if (state.beatIndex >= 0 && state.nextNoteTime < audioTime + scheduler.scheduleAheadSeconds + 0.12) {
    getSoloTurn(getPositionFromBeat(state.beatIndex + state.playbackBeatOffset));
  }

  while (state.nextNoteTime < audioTime + scheduler.scheduleAheadSeconds) {
    const beatIndex = state.beatIndex < 0
      ? state.beatIndex
      : state.beatIndex + state.playbackBeatOffset;
    if (beatIndex >= trading.endBar() * state.beatsPerBar) {
      endRun(state.nextNoteTime);
      return;
    }
    scheduleBeat(beatIndex, state.nextNoteTime);
    state.beatIndex += 1;
    state.nextNoteTime += 60 / state.bpm;
  }
}

async function startMetronome(options = {}) {
  if (state.isPlaying) {
    return;
  }

  setRuntimeStatus("Starting");
  setAudioStatus("Connecting audio...");
  els.startStop.disabled = true;
  els.transportLabel.textContent = "Connecting...";

  const countInBars = Number(els.countIn.value);
  const initialBeatIndex = Number.isFinite(options.initialBeatIndex)
    ? options.initialBeatIndex
    : state.resumeBeatIndex;
  state.playbackBeatOffset = Number.isFinite(initialBeatIndex) ? Math.max(0, initialBeatIndex) : 0;
  state.beatIndex = countInBars && !Number.isFinite(options.initialBeatIndex)
    ? -(countInBars * state.beatsPerBar)
    : 0;
  state.activeBeatIndex = state.beatIndex < 0 ? state.beatIndex : state.playbackBeatOffset;
  state.playbackGeneration += 1;
  const generation = state.playbackGeneration;
  state.isPlaying = true;
  state.runEnding = false;
  state.runEnded = false;
  state.usesAudio = false;
  state.playingLoop = els.sectionLoop.value;
  state.soloSeed = 1 + Math.floor(Math.random() * 100000); // different solos each time you press play

  if (state.audioNeedsReset) {
    discardAudioContext();
    state.audioNeedsReset = false;
  }

  const audio = state.audioContext?.state !== "closed" && state.audioContext
    ? state.audioContext
    : createAudioContext();
  const resumed = await resumeAudioContext(audio);
  if (generation !== state.playbackGeneration) {
    return;
  }

  if (!resumed) {
    throw new Error(`Audio did not reach running state (${audio.state})`);
  }

  const clockAdvancing = await isAudioClockAdvancing(audio);
  if (generation !== state.playbackGeneration) {
    return;
  }
  if (!clockAdvancing) {
    throw new Error(`Audio clock did not advance (${audio.state})`);
  }

  if (generation !== state.playbackGeneration) {
    return;
  }

  state.usesAudio = true;
  state.audioClockTime = audio.currentTime;
  state.audioClockProgressMs = nowMs();
  trading.started(!Number.isFinite(initialBeatIndex));
  prepareSolo(state.activeBeatIndex);
  state.nextNoteTime = audio.currentTime + 0.08;
  state.timerId = startLoop(runScheduler, scheduler.lookaheadMs);
  state.audioNeedsReset = false;
  state.resumeBeatIndex = null;

  els.startStop.disabled = false;
  els.startStop.classList.add("is-playing");
  document.body.classList.add("is-playing");
  els.startStop.setAttribute("aria-label", "Stop metronome");
  els.transportLabel.textContent = "Stop";
  setAudioStatus("");
  renderPosition();
  setRuntimeStatus("Playing");
  requestWakeLock();
}

function stopMetronome({ preservePosition = false, resetAudio = true } = {}) {
  const currentBeat = state.activeBeatIndex < 0 ? state.playbackBeatOffset : state.activeBeatIndex;
  state.resumeBeatIndex = preservePosition
    ? Math.floor(Math.max(0, currentBeat) / state.beatsPerBar) * state.beatsPerBar
    : null;

  if (state.timerId) {
    state.timerId.stop();
  }

  state.timerId = null;
  state.playbackGeneration += 1;
  state.visualTimeoutIds.forEach((timeoutId) => window.clearTimeout(timeoutId));
  state.visualTimeoutIds.clear();
  state.isPlaying = false;
  state.runEnded = false;
  state.usesAudio = false;
  trading.stopped();
  if (resetAudio) {
    discardAudioContext();
    state.audioNeedsReset = false;
  }
  state.beatIndex = state.resumeBeatIndex ?? 0;
  state.activeBeatIndex = state.beatIndex;
  state.playbackBeatOffset = 0;
  els.startStop.classList.remove("is-playing");
  document.body.classList.remove("is-playing");
  els.startStop.disabled = false;
  els.startStop.setAttribute("aria-label", preservePosition ? "Resume metronome" : "Start metronome");
  els.transportLabel.textContent = preservePosition ? "Resume" : "Start";
  const countInMessage = Number(els.countIn.value) > 0 ? " after count-in" : "";
  setAudioStatus(preservePosition ? `Audio paused. Tap Resume to continue from this bar${countInMessage}.` : "");
  renderPosition();
  setRuntimeStatus(preservePosition ? "Audio paused" : "Stopped");
  releaseWakeLock();
}

function pauseForAudioInterruption() {
  if (state.isPlaying) {
    stopMetronome({ preservePosition: true, resetAudio: false });
  }
}

function handleStartError(error) {
  console.error("Could not start metronome", error);
  stopMetronome({ preservePosition: state.resumeBeatIndex !== null, resetAudio: false });
  state.audioNeedsReset = true;
  const cause = error.message.includes("clock") ? "Audio timing stalled" : "Audio did not reconnect";
  const action = state.resumeBeatIndex !== null ? "Resume" : "Start";
  setAudioStatus(`${cause}. Tap ${action} to reset audio and retry.`);
  setRuntimeStatus("Could not start metronome");
}

function clampBpm(value) {
  return Math.min(bpmLimits.max, Math.max(bpmLimits.min, Math.round(value)));
}

function setBpm(value, options = {}) {
  state.bpm = clampBpm(value);

  if (!options.preserveInput) {
    els.bpm.value = state.bpm;
  }

  els.bpmRange.value = state.bpm;
  els.bpm.classList.remove("is-pending");
  if (state.initialized && state.songPresetKey) {
    syncSongEditorState("Changed");
  }
  persistAppState();
}

function changeBpm(amount) {
  setBpm(state.bpm + amount);
}

function getBpmDraftDigits() {
  return els.bpm.value.replace(/\D/g, "");
}

function isBpmInRange(value) {
  return value >= bpmLimits.min && value <= bpmLimits.max;
}

function handleBpmInput() {
  const digits = getBpmDraftDigits();

  if (els.bpm.value !== digits) {
    els.bpm.value = digits;
  }

  if (digits === "") {
    els.bpm.classList.add("is-pending");
    return;
  }

  const draftBpm = Number(digits);

  if (isBpmInRange(draftBpm)) {
    setBpm(draftBpm, { preserveInput: true });
    return;
  }

  els.bpm.classList.add("is-pending");
}

function commitBpmInput() {
  const digits = getBpmDraftDigits();

  if (digits === "") {
    els.bpm.value = state.bpm;
    els.bpm.classList.remove("is-pending");
    return;
  }

  setBpm(Number(digits));
}

function handleBpmKeydown(event) {
  if (event.key === "Enter") {
    commitBpmInput();
    els.bpm.blur();
  }

  if (event.key === "Escape") {
    els.bpm.value = state.bpm;
    els.bpm.classList.remove("is-pending");
    els.bpm.blur();
  }
}

function handleTapTempo() {
  const now = nowMs();
  state.tapTimes = state.tapTimes.filter((time) => now - time < 2200);
  state.tapTimes.push(now);

  if (state.tapTimes.length < 2) {
    return;
  }

  const gaps = [];
  for (let index = 1; index < state.tapTimes.length; index += 1) {
    gaps.push(state.tapTimes[index] - state.tapTimes[index - 1]);
  }

  const averageGap = gaps.reduce((total, gap) => total + gap, 0) / gaps.length;
  setBpm(60000 / averageGap);
}

function restartIfPlaying(options = {}) {
  if (!state.isPlaying) {
    renderPosition();
    return;
  }

  const initialBeatIndex = options.preservePosition ? Math.max(0, state.activeBeatIndex) : undefined;
  stopMetronome({ resetAudio: false });
  startMetronome({ initialBeatIndex }).catch(handleStartError);
}

function getNextSectionLabel(position) {
  const form = getCurrentForm();
  const totalBars = getTotalBars(form);

  if (position.isCountIn) {
    return `${getSectionForBar(0, form).label} in ${position.countInBeat}`;
  }

  const barsUntilNext = position.section.end - position.barIndex;
  const nextBarIndex = position.section.end % totalBars;
  const nextSection = getSectionForBar(nextBarIndex, form);
  return `${nextSection.label} in ${barsUntilNext}`;
}

// "Trading 8s: you" while it's your turn, then who is soloing, or "band" if nobody is.
function getTradingLabel(position) {
  if (trading.isRun()) return `Run: ${trading.run().name}`;
  const mode = getSelectedOptionLabel(els.practiceMode).toLowerCase();
  const soloist = position.isCountIn ? null : getSoloTurn(position)?.instrument;
  const partner = els.tradeWith.value;
  const isOff = { piano: !state.pianoEnabled, bass: !els.rootEditEnabled.checked, drums: !state.drumsEnabled, sax: els.saxVolume.value === "0" };
  const muted = partner === "single" ? Object.values(isOff).every(Boolean) && "all" : isOff[partner] && partner; // muted later, so say why it's quiet
  return `Trading ${mode}: ${isTradingMuteBar(position) ? "you" : muted ? `${muted} muted` : soloist || "band"}`;
}

// The style menu lists the chosen player's styles. Auto picks musicians who suit the song, and so does taking turns.
function renderSoloStyles() {
  const choices = window.FormClickSoloing.styles.filter((style) => style.instrument === els.tradeWith.value);
  const chosen = choices.some((style) => style.id === els.soloStyle.value) ? els.soloStyle.value : "mix";
  els.soloStyle.replaceChildren(new Option("Auto", "mix"), ...choices.map((style) => new Option(style.player, style.id)));
  els.soloStyle.value = chosen;
}

function getSelectedOptionLabel(select) {
  return select.options[select.selectedIndex]?.textContent || "";
}

function renderActiveSummaries() {
  const cueLabel = els.cueInterval.value === "map"
    ? "Bell phrase start & end"
    : els.cueInterval.value === "off"
    ? "Bell off"
    : els.cueInterval.value === "chorus"
      ? "Bell top of chorus"
      : `Bell every ${els.cueInterval.value}`;
  els.settingsSummary.textContent = `${getSelectedOptionLabel(els.clickMode)} / ${cueLabel}`;

  document.querySelectorAll("[data-bass-choice]").forEach((button) => {
    const playing = !els.rootEditEnabled.checked ? "off" : els.bassStyle.value === "walking" ? "walking" : "roots";
    const active = button.dataset.bassChoice === playing;
    button.setAttribute("aria-pressed", String(active));
  });
  document.querySelectorAll("[data-piano-choice]").forEach((button) => {
    button.setAttribute("aria-pressed", String((button.dataset.pianoChoice === "on") === Boolean(state.pianoEnabled)));
  });
  renderRootsNote();
  els.bassSummary.hidden = true;
  els.bassSummary.textContent = els.rootEditEnabled.checked ? `Bass: ${getSelectedOptionLabel(els.bassStyle)}` : "";

  const tradingActive = els.practiceMode.value !== "normal";
  state.shownMode = els.practiceMode.value;
  [els.tradeWith, els.soloStyle].forEach((control) => {
    control.closest(".chip").hidden = !tradingActive || (control === els.soloStyle && ["band", "single"].includes(els.tradeWith.value));
  });
  document.querySelector('[data-sound="Sax"]').hidden = !tradingActive || !(trading.isRun() || ["single", "sax"].includes(els.tradeWith.value));
  els.tradingSummary.hidden = !tradingActive;
  els.tradingSummary.textContent = tradingActive ? getTradingLabel(getPositionFromBeat(state.activeBeatIndex)) : "";
  els.tradingSummary.classList.toggle("is-your-turn", tradingActive && isTradingMuteBar(getPositionFromBeat(state.activeBeatIndex)));

  const clickGapsActive = els.clickGaps.value !== "off";
  const clickGapSilent = core.isClickGapBeat(state.activeBeatIndex, state.beatsPerBar, Number(els.clickGaps.value))
    || shouldMuteClickSupport(getPositionFromBeat(state.activeBeatIndex));
  els.clickGapSummary.hidden = !clickGapsActive;
  els.clickGapSummary.textContent = els.clickMode.value === "off"
    ? "Click off"
    : clickGapSilent ? "Click silent" : "Click on";
  els.clickGapSummary.classList.toggle("is-gap-silent", clickGapSilent || els.clickMode.value === "off");

}

function renderSectionLoopOptions() {
  const form = getCurrentForm();
  const previousValue = els.sectionLoop.value || "off";

  els.sectionLoop.innerHTML = "";

  const offOption = document.createElement("option");
  offOption.value = "off";
  offOption.textContent = "Off";
  els.sectionLoop.append(offOption);

  let firstBar = 1;
  form.sections.forEach((section, index) => {
    const option = document.createElement("option");
    const lastBar = firstBar + section.bars - 1;
    option.value = String(index);
    // Songs often have two A sections, so each says where it is.
    option.textContent = `${section.label}, ${lastBar > firstBar ? `bars ${firstBar} to ${lastBar}` : `bar ${firstBar}`}`;
    firstBar = lastBar + 1;
    els.sectionLoop.append(option);
  });

  const hasPrevious = Array.from(els.sectionLoop.children).some((option) => option.value === previousValue);
  els.sectionLoop.value = hasPrevious ? previousValue : "off";
}

// How a chord is written on screen. "07" is how the chart file writes a diminished seventh.
function getChordLabel(name) {
  return name.replace("?", "").replace(/07(?=\/|$)/, "dim7").replace(/^([A-G][b#]?)0(?=\/|$)/, "$1dim").replace("m/maj7", "m(maj7)");
}

// The four chord types in the editor, and the one change each can take.
const chordTypes = {
  maj7: { "": "maj7", "6": "6", "9": "maj9", "#11": "maj7#11", "no 7": "" },
  m7: { "": "m7", "6": "m6", b5: "m7b5", "9": "m9", "no 7": "m" },
  "7": { "": "7", b9: "7b9", "#9": "7#9", "#11": "7#11", sus: "7sus" },
  dim7: { "": "07" }
};

// Chords the four types don't cover, such as A13, keep their ending as written until a type is picked.
function splitChord(name) {
  const match = /^([A-G])([b#]?)(.*?)(\/[A-G][b#]?)?$/.exec(name || "");
  if (!match) {
    return null;
  }
  const [, letter, accidental, ending, slash = ""] = match;
  const type = Object.keys(chordTypes).find((key) => Object.values(chordTypes[key]).includes(ending)) || "";
  const extra = type ? Object.keys(chordTypes[type]).find((key) => chordTypes[type][key] === ending) : "";
  return { letter, accidental, ending, slash, type, extra };
}

function getBarSlots(barIndex) {
  const chords = getWalkingChords(barIndex) || [];
  return Array.from({ length: state.beatsPerBar }, (_, beat) => chords[beat] || "");
}

function getSoundingChord(barIndex, beat) {
  for (let bar = barIndex; bar >= 0; bar -= 1) {
    const slots = getBarSlots(bar).slice(0, bar === barIndex ? beat + 1 : undefined);
    const chord = slots.reverse().find(Boolean);
    if (chord) {
      return chord;
    }
  }
  return `${getSongKey()?.tonic || "C"}?`;
}

function showEditHint(message = "") {
  const cues = state.editTab === "cues";
  const idle = cues ? state.cueBar === null : state.selectedBarIndex === null;
  let hint = idle ? "Tap a square to edit it." : "Pick a chord, then tap OK.";
  if (cues && state.cueFrom !== null) {
    hint = `Starts at bar ${Math.floor(state.cueFrom / state.beatsPerBar) + 1}. Now tap the bar where it ends.`;
  } else if (cues) {
    hint = idle ? "Tap the bar where a phrase starts." : "Set the exact beats, then tap OK.";
  }
  els.editHint.textContent = message || hint;
  els.editBar.classList.toggle("is-waiting", !message && idle);
  els.cueBack.hidden = !cues || (state.cueFrom === null && !state.cueUndo);
  els.cueBack.textContent = state.cueUndo ? "Undo" : "Cancel";
}

// Chords are edited from the key menu, phrases from the Bell setting and the Edit button, and both by holding a bar.
function setEditing(on, tab = "cues") {
  state.isEditing = on;
  els.editToggle.setAttribute("aria-pressed", String(on));
  document.querySelector("#edit-toggle-label").textContent = on ? "Done" : "Edit";
  els.editBar.hidden = !on;
  els.editMore.hidden = !on;
  els.formGrid.classList.toggle("is-editing", on);
  setEditTab(on ? tab : "chords");
  syncSavedMark();
  window.dispatchEvent(new Event("formclick-editing"));
}

function closeBarEditor() {
  state.selectedBarIndex = null;
  els.barEditor.hidden = true;
  resetCueEditor();
  renderCustomRootLabels();
  renderPhraseMap();
  showEditHint();
}

// An editor sits right under the row of squares that holds the chosen bar.
function placeUnderRow(cell, editor) {
  editor.remove();
  const bars = [...cell.parentElement.children].filter((item) => item.matches(".bar-cell"));
  const lastInRow = bars.filter((bar) => bar.offsetTop === cell.offsetTop).pop();
  if (lastInRow === bars[bars.length - 1]) {
    cell.closest(".section-row").after(editor);
  } else {
    lastInRow.after(editor);
  }
}

function placeBarEditor() {
  const cell = state.barCells[state.selectedBarIndex];
  if (cell && !els.barEditor.hidden) {
    placeUnderRow(cell, els.barEditor);
  }
}

// Keep the square under the finger, then make room if the editor runs off the bottom.
function keepInView(cell, topBefore, editor) {
  window.scrollBy(0, cell.getBoundingClientRect().top - topBefore);
  const below = editor.getBoundingClientRect().bottom + 12 - window.innerHeight;
  const above = cell.getBoundingClientRect().top - document.querySelector(".status-band").getBoundingClientRect().height - 12;
  if (above < 0 || below > 0) {
    window.scrollBy(0, above < 0 ? above : Math.min(below, above));
  }
}

function openBarEditor(barIndex, { beat = 0, follow = false } = {}) {
  const cell = state.barCells[barIndex];
  if (!state.isEditing || !cell) {
    return;
  }
  const topBefore = cell.getBoundingClientRect().top;
  state.selectedBarIndex = barIndex;
  state.selectedBeat = Math.min(beat, state.beatsPerBar - 1);
  els.barEditor.hidden = false;
  placeBarEditor();
  renderBarEditor();
  renderCustomRootLabels();
  showEditHint();
  if (follow) {
    keepInView(cell, topBefore, els.barEditor);
  }
}

function renderPicks(id, picks) {
  const box = document.querySelector(id);
  const focused = box.contains(document.activeElement) ? document.activeElement.dataset.pick : null;
  box.replaceChildren(...picks.map(({ key, label, name, on, off, pick, sub }) => {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.pick = key;
    button.disabled = Boolean(off);
    button.setAttribute("aria-pressed", String(Boolean(on)));
    if (name) {
      button.setAttribute("aria-label", name);
    }
    if (sub) {
      const small = document.createElement("small");
      small.textContent = sub;
      button.append(small);
    }
    button.append(label);
    button.addEventListener("click", pick);
    return button;
  }));
  if (focused !== null) {
    [...box.children].find((button) => button.dataset.pick === focused)?.focus();
  }
}

function renderBarEditor() {
  const bar = state.selectedBarIndex;
  const beat = state.selectedBeat;
  const slots = getBarSlots(bar);
  const written = splitChord(slots[beat]);
  const base = written || splitChord(getSoundingChord(bar, beat));
  const change = (part) => () => {
    const next = { ...base, ...part };
    const ending = next.type ? chordTypes[next.type][next.extra] : next.ending;
    writeChord(next.letter + next.accidental + ending + next.slash);
  };

  document.querySelector("#bar-editor-title").textContent = `Bar ${bar + 1}`;
  const clear = document.querySelector("#clear-beat");
  clear.textContent = beat === 0 ? "Clear bar" : "Clear beat";
  clear.disabled = !slots[beat];
  document.querySelector("#pick-beat").style.setProperty("--picks", state.beatsPerBar > 4 ? 4 : state.beatsPerBar);
  renderPicks("#pick-beat", slots.map((name, index) => ({
    key: index,
    sub: `Beat ${index + 1}`,
    label: name ? getChordLabel(name) : index ? "Hold" : "None",
    on: index === beat,
    pick: () => {
      state.selectedBeat = index;
      renderBarEditor();
    }
  })));
  renderPicks("#pick-letter", [..."CDEFGAB"].map((letter) => ({
    key: letter, label: letter, on: written?.letter === letter, pick: change({ letter, accidental: "", slash: "" })
  })));
  renderPicks("#pick-accidental", [["b", "♭", "Flat"], ["#", "♯", "Sharp"]].map(([key, label, name]) => {
    const on = written?.accidental === key;
    return { key, label, name, on, pick: change({ accidental: on ? "" : key, slash: "" }) };
  }));
  renderPicks("#pick-type", ["maj7", "m7", "7", "dim7"].map((type) => ({
    key: type, label: type, on: written?.type === type, pick: change({ type, extra: "" })
  })));
  const extras = base.type ? Object.keys(chordTypes[base.type]).filter(Boolean) : [];
  renderPicks("#pick-extra", extras.map((extra) => {
    const on = written?.extra === extra;
    return { key: extra, label: extra, on, pick: change({ extra: on ? "" : extra }) };
  }));
  document.querySelector("#pick-extra-title").textContent = base.type ? `Change the ${base.type}` : "Change it";
  if (!extras.length) {
    const note = document.createElement("p");
    note.textContent = base.type ? "Nothing to add to a dim7."
      : base.ending === "?" ? "Pick a type first." : `Picking a type replaces ${getChordLabel(base.letter + base.accidental + base.ending)}.`;
    document.querySelector("#pick-extra").append(note);
  }
}

function writeChord(name) {
  const slots = getBarSlots(state.selectedBarIndex);
  if (!slots[0] && state.selectedBeat > 0) {
    // The bar needs something on beat 1, so what was already sounding carries on into it.
    slots[0] = getSoundingChord(state.selectedBarIndex, 0);
  }
  slots[state.selectedBeat] = name;
  saveBarChords(slots);
  if (!els.rootEditEnabled.checked && !state.pianoEnabled) {
    setBassEnabled(true); // a new chord should be heard
  }
}

function saveBarChords(slots) {
  const bars = getCurrentFormCustomRoots();
  const bar = state.selectedBarIndex;
  if (slots[0]) {
    const chords = slots.slice(1).some(Boolean) ? slots : [slots[0]];
    bars[String(bar)] = window.FormClickLibrary.rootsFromChords(chords);
    bars[`chords:${bar}`] = chords;
  } else {
    delete bars[String(bar)];
    delete bars[`chords:${bar}`];
  }
  if (!state.songPresetKey && !state.isCustomSong) {
    state.isCustomSong = true;
    setSongPresetDisplay(null);
  }
  renderCustomRootLabels();
  renderBarEditor();
  renderPosition();
  renderRootsNote();
  showEditHint();
  syncSongEditorState("Changed");
  syncSavedMark();
  persistAppState();
}

function openSaveDialog() {
  syncSongEditorFromCurrent();
  if (!state.songPresetKey && els.songEditorTitle.value === "Custom form") {
    els.songEditorTitle.value = "";
  }
  els.saveDialog.showModal();
}

function bindBarEditor() {
  els.editToggle.addEventListener("click", () => setEditing(!state.isEditing));
  els.formGrid.addEventListener("click", (event) => {
    const cell = event.target.closest(".bar-cell");
    if (!state.isEditing || !cell) {
      return;
    }
    const barIndex = Number(cell.dataset.barIndex);
    if (state.editTab === "cues") {
      tapCueBar(barIndex);
    } else if (barIndex === state.selectedBarIndex) {
      closeBarEditor();
    } else {
      openBarEditor(barIndex, { follow: true });
    }
  });
  [["#bar-prev", -1], ["#bar-next", 1]].forEach(([id, step]) => {
    const button = document.querySelector(id);
    button.addEventListener("click", () => {
      openBarEditor((state.selectedBarIndex + step + state.barCells.length) % state.barCells.length, { follow: true });
      button.focus({ preventScroll: true });
    });
  });
  document.querySelector("#clear-beat").addEventListener("click", () => {
    const slots = getBarSlots(state.selectedBarIndex);
    if (state.selectedBeat === 0) {
      slots.fill("");
    } else {
      slots[state.selectedBeat] = "";
    }
    saveBarChords(slots);
  });
  document.querySelectorAll(".editor-ok").forEach((button) => button.addEventListener("click", closeBarEditor));
  window.addEventListener("resize", placeBarEditor);
}

function setBassEnabled(enabled) {
  els.rootEditEnabled.checked = enabled;
  els.rootEditEnabled.dispatchEvent(new Event("change", { bubbles: true }));
}

function renderRootsNote() {
  const note = document.querySelector("#roots-note");
  const preset = songPresets[state.songPresetKey];
  const empty = !Object.keys(getCurrentFormCustomRoots()).length;
  const wantsNotes = els.rootEditEnabled.checked || state.pianoEnabled;
  note.textContent = preset?.note
    || (!empty ? "" : preset ? "Root notes still to be added for this tune. The form, click and bell work now."
      : wantsNotes ? "To hear the bass or piano, hold a bar and add some chords." : "");
  note.hidden = !note.textContent;
}

// With a song chosen, Form names that song's layout. On Custom, the layout can be typed in.
function renderFormSections(preset) {
  const option = els.formPreset.querySelector('option[value="customUser"]');
  if (option) {
    option.textContent = preset && state.formKey === "customUser" && els.formPreset.value === "customUser"
      ? `${getTotalBars()} bars, ${state.customForm.sections.map((section) => section.label).join("")}`
      : "Custom form";
  }
  els.formSectionsWrap.hidden = Boolean(preset) || state.formKey !== "customUser";
  if (state.customForm && document.activeElement !== els.formSections) {
    els.formSections.value = formatSectionDefinition(state.customForm.sections);
  }
  showFormSectionsHint(false);
}

function showFormSectionsHint(isError) {
  els.formSectionsHint.textContent = isError
    ? "Use entries such as A:8, B:4, with 64 bars or fewer in total."
    : "Type each section and its number of bars, such as A:8, B:4.";
  els.formSectionsHint.classList.toggle("is-error", isError);
}

function applyFormSections() {
  els.songEditorForm.value = "customUser";
  els.songEditorSections.value = els.formSections.value;
  showFormSectionsHint(!applySongEditorDraft());
}

function setSongPresetDisplay(preset = null) {
  const bars = getTotalBars();
  const form = getCurrentForm();
  const formLabel = els.formPreset.value !== "customUser" && els.formPreset.selectedOptions[0]
    ? els.formPreset.selectedOptions[0].textContent
    : `${bars} bars, ${form.sections.map((section) => section.label).join("")}`;
  document.querySelector("#form-eyebrow").textContent = preset ? `${formLabel} · ${preset.key}` : "Current form";
  els.formName.textContent = preset ? preset.title : state.isCustomSong ? els.songEditorTitle.value.trim() || "Custom song" : form.name;
  document.querySelector("#song-button-title").textContent = preset ? preset.title : els.songEditorTitle.value.trim() ? `Custom: ${els.songEditorTitle.value.trim()}` : "Custom";
  renderFormSections(preset);
  renderRootsNote();
  els.songKey.textContent = preset
    ? preset.key
    : state.isCustomSong ? els.songEditorKey.value.trim() || "Custom" : "None";
  els.clearCurrentSong.disabled = !preset && !state.isCustomSong;
}

function getLocalSongs() {
  const songs = readStorage(storageKeys.localSongs, {});
  return songs && typeof songs === "object" && !Array.isArray(songs) ? songs : {};
}

function isLocalSongKey(songKey) {
  return Boolean(songKey && Object.prototype.hasOwnProperty.call(getLocalSongs(), songKey));
}

function refreshSongPresetMap() {
  originalSongs = { ...builtInSongPresets, ...importedSongs.songs, ...getLocalSongs() };
  songShifts = readStorage(storageKeys.songKeys, {}) || {};
  songPresets = { ...originalSongs };
  Object.entries(songShifts).forEach(([songKey, by]) => {
    if (originalSongs[songKey]) songPresets[songKey] = window.FormClickKeys.moveSong(originalSongs[songKey], by);
  });
}

// Remembers how far songs have been moved. Zero is the key they came in.
function keepSongShifts(changes) {
  songShifts = Object.fromEntries(Object.entries({ ...songShifts, ...changes }).filter(([, by]) => by));
  writeStorage(storageKeys.songKeys, songShifts);
}

// The key of whatever is on screen: { tonic, minor, name }. Null when nobody has said.
function getSongKey() {
  return window.FormClickKeys.readKey(state.songPresetKey ? songPresets[state.songPresetKey]?.key : state.customKey);
}

// Names the key of a song of their own. Chords already there move with it, unless it had no key to move from.
function setCustomKey(name) {
  const was = state.customKey;
  state.customKey = name;
  els.songEditorKey.value = name;
  if (window.FormClickKeys.readKey(was)) {
    state.customBassRoots[state.formKey] = window.FormClickKeys.moveBars(getCurrentFormCustomRoots(), { key: was }, { key: name });
  }
  state.isCustomSong = true;
  renderCustomRootLabels();
  setSongPresetDisplay(null);
  syncSavedMark();
  persistAppState();
}

// The key a Bb or Eb player reads in, which sounds the same as the band's. Concert players read the band's own.
function getReadingKey() {
  const key = getSongKey() || { tonic: "C", minor: false, name: "" };
  return { from: key, to: window.FormClickKeys.keyAbove(key, { Bb: 2, Eb: 9 }[state.reads] || 0) };
}

function setReads(reads) {
  state.reads = ["Bb", "Eb"].includes(reads) ? reads : "C";
  writeStorage(storageKeys.reads, state.reads);
  renderCustomRootLabels();
}

// Editing is always in the band's key, so a chord is changed by the name it's kept under.
function getChartLabel(name) {
  const { from, to } = getReadingKey();
  return getChordLabel(state.isEditing || state.reads === "C" ? name : window.FormClickKeys.moveChord(name, from.tonic, to.tonic));
}

function renderReadsNote() {
  const note = document.querySelector("#reads-note");
  const { to } = getReadingKey();
  note.hidden = state.reads === "C" || !Object.keys(getCurrentFormCustomRoots()).length;
  note.textContent = state.isEditing ? "While you edit, chords are in the band’s key."
    : `Chords for ${state.reads} instruments${to.name ? `, in ${to.name}` : ""}`;
}

// Moves the song on screen to a key some semitones above its own. Chords changed by hand move with it, saved or not.
function setSongKey(by) {
  const songKey = state.songPresetKey;
  const was = songPresets[songKey];
  if (!window.FormClickKeys.readKey(was?.key)) {
    return;
  }
  const now = window.FormClickKeys.moveSong(originalSongs[songKey], by);
  keepSongShifts({ [songKey]: by });
  songPresets[songKey] = now;
  state.customBassRoots[state.formKey] = window.FormClickKeys.moveBars(getCurrentFormCustomRoots(), was, now);
  renderSongPresetOptions();
  renderCustomRootLabels();
  setSongPresetDisplay(now);
  syncSongEditorFromCurrent();
  syncSavedMark();
  persistAppState();
  setRuntimeStatus(`Key changed to ${now.key}`);
}

function appendSongOption(parent, songKey, preset) {
  const option = document.createElement("option");
  option.value = songKey;
  option.textContent = preset.title;
  parent.append(option);
}

function renderSongPresetOptions() {
  window.dispatchEvent(new Event("formclick-songs"));
}

function isSongPresetMap(value) {
  return value && typeof value === "object" && !Array.isArray(value);
}

function validateSongPresets(presets) {
  if (!isSongPresetMap(presets)) {
    throw new Error("Song presets should be an object");
  }

  Object.entries(presets).forEach(([presetKey, preset]) => {
    const formDefinition = core.resolveSongFormDefinition(preset, forms);
    const expectedBars = formDefinition ? getTotalBars({ sections: formDefinition.sections }) : 0;
    const rootsAreValid = Array.isArray(preset.roots)
      && preset.roots.length === expectedBars
      && preset.roots.every((entry) => entry === null || (Array.isArray(entry)
        && entry.length >= 1
        && entry.length <= 7
        && Boolean(entry[0])
        && entry.every((root) => root === "" || Boolean(bassRootLabels[root]))));

    if (!preset.title || !preset.key || !formDefinition || !rootsAreValid) {
      throw new Error(`Invalid song preset: ${presetKey}`);
    }
  });

  return presets;
}

function copySections(sections) {
  return sections.map((section) => ({ label: section.label, bars: section.bars }));
}

function getLegacySongFromSetup(setupId, setup) {
  const snapshot = setup?.snapshot;
  if (!snapshot || typeof snapshot !== "object") {
    return null;
  }

  const sourceForm = snapshot.formKey === "customUser" && snapshot.customForm?.sections
    ? snapshot.customForm
    : forms[snapshot.formKey];
  if (!sourceForm?.sections) {
    return null;
  }

  const useBuiltInForm = builtInFormKeys.includes(snapshot.formKey);
  const totalBars = getTotalBars(sourceForm);
  const rootMap = snapshot.customBassRoots?.[snapshot.formKey] || {};
  const sourceSong = builtInSongPresets[snapshot.songPresetKey];

  return {
    title: String(setup.name || "Imported song").slice(0, 60),
    key: sourceSong?.key || "Custom",
    formKey: useBuiltInForm ? snapshot.formKey : undefined,
    sections: useBuiltInForm ? undefined : copySections(sourceForm.sections),
    bpm: Number(snapshot.bpm) || 140,
    timeSignature: String(snapshot.controls?.timeSignature || snapshot.beatsPerBar || 4),
    bassStyle: snapshot.controls?.bassStyle || "ballad",
    bassVolume: Number(snapshot.controls?.bassVolume ?? 80),
    bassOctave: Number(snapshot.controls?.bassOctave ?? 0),
    roots: Array.from({ length: totalBars }, (_, index) => rootMap[String(index)] || null),
    sourceSetupId: setupId
  };
}

function migrateLegacySetups() {
  const legacySetups = readStorage(storageKeys.legacySetups, {});
  if (!legacySetups || typeof legacySetups !== "object" || Array.isArray(legacySetups)) {
    return;
  }

  const localSongs = getLocalSongs();
  let changed = false;

  Object.entries(legacySetups).forEach(([setupId, setup]) => {
    if (Object.values(localSongs).some((song) => song.sourceSetupId === setupId)) {
      return;
    }

    const migratedSong = getLegacySongFromSetup(setupId, setup);
    if (migratedSong) {
      localSongs[`local-legacy-${setupId}`] = migratedSong;
      changed = true;
    }
  });

  if (changed) {
    writeStorage(storageKeys.localSongs, localSongs);
  }
}

async function loadSongPresets() {
  builtInSongPresets = validateSongPresets(standardSongPresets);
  importedSongs = window.FormClickLibrary.unpack(readStorage(storageKeys.imported, null)) || importedSongs;
  migrateLegacySetups();
  refreshSongPresetMap();
  renderSongPresetOptions();
}

function selectCustomSong() {
  state.customKey = getSongKey()?.name || "";
  state.songPresetKey = "";
  state.isCustomSong = true;
  syncSongEditorFromCurrent({ clearTitle: true });
  setSongPresetDisplay(null);
  syncSongEditorState("New");
  persistAppState();
  setRuntimeStatus("Custom song ready");
}

// Leaves the song and brings back the player's own form, notes and tempo as they were before it.
function returnToCustom() {
  const draft = readStorage(storageKeys.customDraft, null);
  if (!draft?.formKey) {
    clearCurrentSong();
    return;
  }

  const current = getPracticeSnapshot();
  applyPracticeSnapshot({
    ...draft,
    songPresetKey: "",
    phraseMaps: { ...current.phraseMaps, [draft.formKey]: draft.phraseMaps?.[draft.formKey] || [] },
    controls: {
      ...current.controls,
      timeSignature: draft.controls?.timeSignature,
      bassOctave: draft.controls?.bassOctave,
      bassEnabled: draft.controls?.bassEnabled,
      sectionLoop: "off",
      practiceMode: "normal"
    }
  });
  els.songEditorTitle.value = "";
  els.songEditorKey.value = state.customKey;
  setSongPresetDisplay(null);
  syncSongEditorState("New");
  persistAppState();
  restartIfPlaying();
  setRuntimeStatus("Custom");
}

function clearCurrentSong() {
  const preset = songPresets[state.songPresetKey];
  const previousFormKey = state.formKey;
  const displayFormKey = preset?.displayFormKey || els.formPreset.value;
  let nextFormKey = previousFormKey;
  if (builtInFormKeys.includes(displayFormKey)) {
    nextFormKey = displayFormKey;
  } else if (!builtInFormKeys.includes(previousFormKey) && previousFormKey !== "customUser") {
    nextFormKey = "aaba32";
  }
  state.formKey = nextFormKey;

  state.customBassRoots[previousFormKey] = {};
  state.customBassRoots[state.formKey] = {};
  state.phraseMaps[state.formKey] = [];
  if (state.formKey === "customUser" && state.customForm) {
    state.customForm = { name: "Custom form", sections: copySections(state.customForm.sections) };
    forms.customUser = state.customForm;
  }

  state.songPresetKey = "";
  state.customKey = "";
  state.isCustomSong = false;
  els.rootEditEnabled.checked = false;
  renderCustomFormOption();
  setSelectValue(els.formPreset, state.formKey);
  closeBarEditor();
  renderSectionLoopOptions();
  renderTradingModeOptions();
  renderFormGrid();
  syncSongEditorFromCurrent({ clearTitle: true });
  setSongPresetDisplay(null);
  persistAppState();
  restartIfPlaying();
  setRuntimeStatus("No song selected");
}

function applySongPreset(presetKey) {
  if (presetKey === "custom") {
    selectCustomSong();
    return;
  }

  if (!songPresets[presetKey]) {
    clearCurrentSong();
    return;
  }

  const preset = songPresets[presetKey];
  if (state.initialized && !state.songPresetKey) {
    writeStorage(storageKeys.customDraft, getPracticeSnapshot());
  }
  state.songPresetKey = presetKey;
  state.isCustomSong = false;

  const formDefinition = core.resolveSongFormDefinition(preset, forms);
  if (!formDefinition) {
    setRuntimeStatus(`Unable to load ${preset.title || "song"}`);
    return;
  }

  if (formDefinition.usesCustomForm) {
    state.customForm = { name: preset.title, sections: copySections(formDefinition.sections) };
    forms.customUser = state.customForm;
    state.formKey = "customUser";
  } else {
    state.customForm = null;
    delete forms.customUser;
    state.formKey = formDefinition.formKey;
  }

  renderCustomFormOption();
  setSelectValue(els.formPreset, preset.displayFormKey || state.formKey);
  state.customBassRoots[state.formKey] = {};

  state.phraseMaps[presetKey] = (preset.cues || []).map((phrase) => ({ ...phrase }));

  (preset.roots || []).forEach((roots, index) => {
    if (Array.isArray(roots) && roots.length) {
      state.customBassRoots[state.formKey][String(index)] = roots;
    }
  });

  setBpm(preset.bpm || 140);
  setSelectValue(els.timeSignature, preset.timeSignature || 4);
  state.beatsPerBar = Number(els.timeSignature.value);
  setSelectValue(els.bassStyle, preset.bassStyle);
  els.bassOctave.value = String(preset.bassOctave ?? 0);
  els.bassVolume.value = String(preset.bassVolume ?? 80);
  renderSectionLoopOptions();
  renderTradingModeOptions();
  renderFormGrid();
  els.rootEditEnabled.checked = true;
  closeBarEditor();

  setSongPresetDisplay(preset);
  syncSongEditorFromCurrent();
  syncSongEditorState(isLocalSongKey(presetKey) ? "Saved" : importedSongs.songs[presetKey] ? "Imported" : "Built-in");
  syncSavedMark();
  persistAppState();
  restartIfPlaying();
}

function renderCustomRootLabels() {
  renderReadsNote();
  state.barCells.forEach((cell) => {
    const barIndex = Number(cell.dataset.barIndex);
    const entry = getCustomRootEntry(barIndex);
    const label = cell.querySelector(".bar-root-label");

    cell.classList.toggle("has-custom-root", Boolean(entry));
    cell.classList.toggle("is-selected-edit", state.selectedBarIndex === barIndex);

    if (label) {
      const slots = entry || [];
      const chords = entry ? getWalkingChords(barIndex) : null;
      label.classList.toggle("is-chords", Boolean(chords));
      label.dataset.count = String(slots.length);
      label.replaceChildren(...chords ? chords.flatMap((name, slot) => {
        if (!name) {
          return [];
        }
        const item = document.createElement("span");
        item.dataset.slot = String(slot);
        item.textContent = getChartLabel(name);
        return [item];
      }) : slots.map((root, slot) => {
        const item = document.createElement("span");
        item.dataset.slot = String(slot);
        item.className = root ? "" : "is-held";
        item.textContent = root ? getBassRootLabel(root) : "·";
        return item;
      }));
    }

    const rootText = label?.classList.contains("is-chords")
      ? Array.from(label.children, (item) => item.textContent).join(", ")
      : getRootEntryLabel(entry);
    cell.setAttribute("aria-label", rootText ? `Bar ${barIndex + 1}, ${rootText}` : `Bar ${barIndex + 1}, no chord`);
    cell.setAttribute("aria-disabled", String(!state.isEditing));
    cell.tabIndex = state.isEditing ? 0 : -1;
  });
}

function getCurrentPhraseMapKey() {
  return state.songPresetKey || state.formKey;
}

function getBeatInChorus(position) {
  return position.barIndex * state.beatsPerBar + position.beatInBar - 1;
}

const cueColours = [["#2f5688", "#8fc0ff"], ["#5b468f", "#c9b2ff"]];

// Phrases for the song on screen, in beats from the top of the chorus: [{ start, end }], where end is the beat after the last.
// They are stored with the time signature they were made in, so a change of time keeps them on the same bars.
function getCuePhrases(stored = state.phraseMaps[getCurrentPhraseMapKey()]) {
  const per = state.beatsPerBar;
  const total = getTotalBars() * per;
  return (stored || []).map((phrase) => {
    const was = phrase.beats || 4;
    const last = phrase.startBeat + phrase.lengthBeats - 1;
    const start = Math.floor(phrase.startBeat / was) * per + Math.min(phrase.startBeat % was, per - 1);
    const lastBeat = last % was === was - 1 ? per - 1 : Math.min(last % was, per - 1);
    return { start, end: Math.min(total, Math.max(start, Math.floor(last / was) * per + lastBeat) + 1) };
  }).filter((phrase) => phrase.start < total).sort((a, b) => a.start - b.start)
    .map((phrase, index, all) => ({ ...phrase, end: Math.min(phrase.end, all[index + 1]?.start ?? total) }))
    .filter((phrase) => phrase.end > phrase.start);
}

function setCuePhrases(phrases) {
  state.phraseMaps[getCurrentPhraseMapKey()] = phrases.map(({ start, end }, index) => ({
    id: `phrase-${start}`,
    label: `Phrase ${index + 1}`,
    startBeat: start,
    lengthBeats: end - start,
    beats: state.beatsPerBar,
    color: index % 2 ? "purple" : "blue",
    cueIn: true,
    cueOut: true
  }));
  persistAppState();
}

// A new phrase takes over the beats it covers.
function placePhrase(phrases, start, end) {
  return phrases.flatMap((phrase) => {
    if (phrase.end <= start || phrase.start >= end) {
      return [phrase];
    }
    return [{ start: phrase.start, end: start }, { start: end, end: phrase.end }]
      .filter((part) => part.end > part.start).slice(0, 1);
  }).concat({ start, end }).sort((a, b) => a.start - b.start);
}

// Adds a phrase between any two beats, however they were picked.
function addCuePhrase(start, end) {
  const phrases = getCuePhrases();
  if (!phrases.length) {
    state.useMap = true;
  }
  setCuePhrases(placePhrase(phrases, start, end));
  state.cueStart = start;
}

function shouldPlayPhraseMapCue(position, cueType) {
  if (position.isCountIn || els.cueInterval.value !== "map") {
    return false;
  }
  const beat = getBeatInChorus(position);
  return getCuePhrases().some(({ start, end }) => (
    cueType === "in" ? start === beat : end - 1 === beat && end - start > 1
  ));
}

async function previewCue(play) {
  try {
    const audio = state.audioContext && state.audioContext.state !== "closed" ? state.audioContext : createAudioContext();
    if (!state.isPlaying) {
      state.audioNeedsReset = true;
    }
    if (await resumeAudioContext(audio, 600) && audio === state.audioContext) {
      play(audio.currentTime + 0.02);
    }
  } catch (error) {
    console.warn("Unable to preview the cue", error);
  }
}

function getPhrasesInBar(barIndex) {
  const first = barIndex * state.beatsPerBar;
  return getCuePhrases().filter((phrase) => phrase.start < first + state.beatsPerBar && phrase.end > first);
}

function resetCueEditor() {
  state.cueBar = null;
  state.cueStart = null;
  state.cueFrom = null;
  state.cueUndo = null;
  els.cueEditor.hidden = true;
}

function selectPhrase(start, barIndex) {
  state.cueStart = start;
  state.cueBar = barIndex;
  state.cueFrom = null;
  state.cueUndo = null;
}

function tapCueBar(barIndex) {
  const cell = state.barCells[barIndex];
  const topBefore = cell.getBoundingClientRect().top;
  const first = barIndex * state.beatsPerBar;
  const inBar = getPhrasesInBar(barIndex);

  if (state.cueFrom !== null) {
    const fromBarEnd = (Math.floor(state.cueFrom / state.beatsPerBar) + 1) * state.beatsPerBar;
    const start = Math.min(state.cueFrom, first);
    previewCue(playPhraseMapCueOut);
    addCuePhrase(start, Math.max(fromBarEnd, first + state.beatsPerBar));
    selectPhrase(start, barIndex);
  } else if (state.cueBar === barIndex) {
    resetCueEditor();
  } else if (inBar.length) {
    selectPhrase(inBar[inBar.length - 1].start, barIndex);
  } else {
    startPhrase(first);
  }
  renderPhraseMap();
  if (state.cueBar !== null) {
    keepInView(cell, topBefore, els.cueEditor);
  }
}

function startPhrase(beat) {
  resetCueEditor();
  state.cueFrom = beat;
  previewCue(playPhraseMapCueIn);
}

function movePhrase(phrase, start, end) {
  setCuePhrases(placePhrase(getCuePhrases().filter((item) => item.start !== phrase.start), start, end));
  const cell = state.barCells[state.cueBar];
  const topBefore = cell.getBoundingClientRect().top;
  selectPhrase(start, state.cueBar);
  renderPhraseMap();
  keepInView(cell, topBefore, els.cueEditor);
}

function stepPhrase(step) {
  const phrases = getCuePhrases();
  const index = phrases.findIndex((phrase) => phrase.start === state.cueStart);
  const next = phrases[(index + step + phrases.length) % phrases.length];
  const barIndex = Math.floor(next.start / state.beatsPerBar);
  const cell = state.barCells[barIndex];
  const topBefore = cell.getBoundingClientRect().top;
  selectPhrase(next.start, barIndex);
  renderPhraseMap();
  keepInView(cell, topBefore, els.cueEditor);
}

function removePhrases(keep, message) {
  const before = getCuePhrases();
  setCuePhrases(before.filter(keep));
  resetCueEditor();
  state.cueUndo = before;
  renderPhraseMap();
  showEditHint(message);
}

function renderCueEditor() {
  const phrases = getCuePhrases();
  const phrase = phrases.find((item) => item.start === state.cueStart);
  if (state.cueBar === null || !phrase || !state.barCells[state.cueBar]) {
    state.cueBar = null;
    state.cueStart = null;
    els.cueEditor.hidden = true;
    return;
  }

  const per = state.beatsPerBar;
  const startBar = Math.floor(phrase.start / per);
  const endBar = Math.floor((phrase.end - 1) / per);
  const beats = Array.from({ length: per }, (_, beat) => beat);
  els.cueEditor.hidden = false;
  placeUnderRow(state.barCells[state.cueBar], els.cueEditor);
  document.querySelector("#cue-editor-title").textContent = startBar === endBar
    ? `Bar ${startBar + 1}` : `Bars ${startBar + 1} to ${endBar + 1}`;
  document.querySelector("#cue-start-title").textContent = `Starts in bar ${startBar + 1} on beat`;
  document.querySelector("#cue-end-title").textContent = `Ends in bar ${endBar + 1} on beat`;
  document.querySelector("#cue-prev").disabled = phrases.length < 2;
  document.querySelector("#cue-next").disabled = phrases.length < 2;
  ["#pick-cue-start", "#pick-cue-end"].forEach((id) => document.querySelector(id).style.setProperty("--picks", per));
  renderPicks("#pick-cue-start", beats.map((beat) => ({
    key: beat, label: String(beat + 1), on: phrase.start === startBar * per + beat, off: startBar * per + beat >= phrase.end,
    pick: () => {
      previewCue(playPhraseMapCueIn);
      movePhrase(phrase, startBar * per + beat, phrase.end);
    }
  })));
  renderPicks("#pick-cue-end", beats.map((beat) => ({
    key: beat, label: String(beat + 1), on: phrase.end - 1 === endBar * per + beat, off: endBar * per + beat < phrase.start,
    pick: () => {
      previewCue(playPhraseMapCueOut);
      movePhrase(phrase, phrase.start, endBar * per + beat + 1);
    }
  })));

  // Beats left over in this bar can start another phrase.
  const barEnd = (state.cueBar + 1) * per;
  const free = Math.max(...getPhrasesInBar(state.cueBar).map((item) => item.end));
  const add = document.querySelector("#cue-add");
  add.hidden = free >= barEnd;
  add.dataset.beat = String(free);
  add.textContent = `New phrase from beat ${(free % per) + 1}`;
}

// The colour fills the beats. The brighter cue marks stay in the top of the square, clear of the chord names.
function paintCueBar(barIndex, phrases) {
  const per = state.beatsPerBar;
  const fills = [];
  const marks = [];
  const add = (list, from, to, colour) => {
    const last = list.length ? list[list.length - 1].to : 0;
    if (from > last) {
      list.push({ from: last, to: from, colour: "transparent" });
    }
    if (to > Math.max(from, last)) {
      list.push({ from: Math.max(from, last), to, colour });
    }
  };
  const inBar = (beat) => ((beat - barIndex * per) / per) * 100;
  const edges = [];
  phrases.forEach((phrase, index) => {
    const start = Math.max(0, inBar(phrase.start));
    const end = Math.min(100, inBar(phrase.end));
    if (end <= 0 || start >= 100) {
      return;
    }
    const [fill, edge] = cueColours[index % 2];
    add(fills, start, end, fill);
    if (inBar(phrase.start) >= 0) {
      edges.push({ at: start, edge });
    }
    if (!phrase.waiting && inBar(phrase.end) <= 100) {
      edges.push({ at: end - 6, edge });
    }
  });
  if (!fills.length) {
    return "";
  }
  edges.sort((a, b) => a.at - b.at).forEach(({ at, edge }) => add(marks, at, at + 6, edge));
  const draw = (list) => {
    add(list, 100, 100.1, "");
    if (list[list.length - 1].to < 100) {
      list.push({ from: list[list.length - 1].to, to: 100, colour: "transparent" });
    }
    return `linear-gradient(90deg, ${list.filter((part) => part.colour).map((part) => `${part.colour} ${part.from}% ${part.to}%`).join(", ")})`;
  };
  return `${marks.length ? `${draw(marks)} top / 100% 42% no-repeat, ` : ""}${draw(fills)}`;
}

// "Phrase start & end" is one of the Bell choices, picked for you once the song has phrases marked, until you choose another.
function syncCueMenu() {
  const hasMap = getCuePhrases().length > 0;
  els.cueInterval.value = hasMap && state.useMap ? "map" : state.cueAlone;
  els.editPhrases.hidden = els.cueInterval.value !== "map";
  const note = document.querySelector("#cue-note");
  note.hidden = state.editTab !== "cues";
  note.textContent = note.hidden ? "" : !hasMap || state.useMap ? "High note where a phrase starts, low note where it ends." : "These phrases are silent for now. Open the tempo button and set Bell to Phrase start & end to hear them.";
  renderActiveSummaries();
}

// Chords and cues are only kept with a song when it's saved, so say when the screen differs from the saved song.
function hasUnsavedChanges() {
  const form = state.formKey;
  const song = songPresets[state.songPresetKey];
  if (!song) {
    return Object.keys(getCurrentFormCustomRoots()).length > 0 || getCuePhrases().length > 0;
  }
  const chords = () => state.barCells.map((_, bar) => (getWalkingChords(bar) || []).join(",").replace(/,+$/, "")).join("|");
  const cues = (list) => list.map(({ start, end }) => `${start}-${end}`).join();
  const shown = chords();
  const edited = state.customBassRoots[form];
  state.customBassRoots[form] = Object.fromEntries((song.roots || []).flatMap((roots, bar) => (
    Array.isArray(roots) && roots.length ? [[String(bar), roots]] : []
  )));
  const saved = chords();
  state.customBassRoots[form] = edited;
  return shown !== saved || cues(getCuePhrases()) !== cues(getCuePhrases(song.cues || []));
}

function syncSavedMark() {
  const unsaved = hasUnsavedChanges();
  document.querySelector("#unsaved-mark").hidden = !unsaved;
  document.querySelector("#unsaved-chip").hidden = !unsaved || state.isEditing;
}

function renderPhraseMap() {
  const per = state.beatsPerBar;
  let phrases = getCuePhrases();
  const waitingBar = state.cueFrom === null ? null : Math.floor(state.cueFrom / per);
  if (waitingBar !== null) {
    phrases = placePhrase(phrases, state.cueFrom, (waitingBar + 1) * per)
      .map((phrase) => ({ ...phrase, waiting: phrase.start === state.cueFrom }));
  }
  state.barCells.forEach((cell, barIndex) => {
    cell.querySelector(".phrase-map-fill")?.remove();
    const background = paintCueBar(barIndex, phrases);
    cell.classList.toggle("has-cue", Boolean(background));
    cell.classList.toggle("is-cue-pick", state.cueBar === barIndex || waitingBar === barIndex);
    if (background) {
      const fill = document.createElement("span");
      fill.className = "phrase-map-fill";
      fill.style.background = background;
      cell.prepend(fill);
      const number = phrases.findIndex((phrase) => phrase.start < (barIndex + 1) * per && phrase.end > barIndex * per) + 1;
      cell.setAttribute("aria-description", `Phrase ${number}`);
    } else {
      cell.removeAttribute("aria-description");
    }
  });
  els.clearCues.disabled = !getCuePhrases().length;
  syncCueMenu();
  syncSavedMark();
  renderCueEditor();
  if (state.isEditing && state.editTab === "cues") {
    showEditHint();
  }
}

function setEditTab(tab) {
  state.editTab = tab;
  const cues = tab === "cues";
  document.querySelector("#edit-name").textContent = cues ? "Phrases" : "Chords";
  els.formGrid.classList.toggle("is-cues", cues);
  els.playCues.hidden = !cues;
  els.clearCues.hidden = !cues;
  els.clearCurrentSong.hidden = cues;
  closeBarEditor();
}

function bindCueEditor() {
  els.mapBell.addEventListener("change", persistAppState);
  document.querySelector("#cue-remove").addEventListener("click", () => {
    removePhrases((phrase) => phrase.start !== state.cueStart, "Phrase removed.");
  });
  els.clearCues.addEventListener("click", () => removePhrases(() => false, "All phrases cleared."));
  document.querySelector("#cue-prev").addEventListener("click", () => stepPhrase(-1));
  document.querySelector("#cue-next").addEventListener("click", () => stepPhrase(1));
  document.querySelector("#cue-add").addEventListener("click", (event) => {
    startPhrase(Number(event.currentTarget.dataset.beat));
    renderPhraseMap();
  });
  els.cueBack.addEventListener("click", () => {
    const undo = state.cueUndo;
    if (undo) {
      setCuePhrases(undo);
    }
    resetCueEditor();
    renderPhraseMap();
  });
  window.addEventListener("resize", () => {
    if (state.cueBar !== null) {
      placeUnderRow(state.barCells[state.cueBar], els.cueEditor);
    }
  });
}

function renderFormGrid() {
  const form = getCurrentForm();
  let barNumber = 1;

  els.formGrid.innerHTML = "";
  els.formName.textContent = songPresets[state.songPresetKey]?.title || form.name;
  state.barCells = [];
  state.currentBarCell = null;
  state.lastTradingVisualKey = "";
  els.formGrid.style.setProperty("--rows", form.sections.length);

  form.sections.forEach((section) => {
    const row = document.createElement("div");
    row.className = "section-row";

    const label = document.createElement("div");
    label.className = "section-label";
    label.textContent = section.label;

    const bars = document.createElement("div");
    bars.className = "bar-row";
    bars.style.setProperty("--bar-count", Math.min(8, section.bars));

    for (let index = 0; index < section.bars; index += 1) {
      const cell = document.createElement("button");
      cell.type = "button";
      cell.className = "bar-cell";
      cell.dataset.barIndex = String(barNumber - 1);
      cell.setAttribute("aria-label", `Bar ${barNumber}`);

      const number = document.createElement("span");
      number.className = "bar-number";
      number.textContent = String(barNumber);

      const rootLabel = document.createElement("span");
      rootLabel.className = "bar-root-label";

      cell.append(number, rootLabel);

      if (index % 4 === 0) {
        cell.classList.add("phrase-start");
      }

      bars.append(cell);
      state.barCells.push(cell);
      barNumber += 1;
    }

    row.append(label, bars);
    els.formGrid.append(row);
  });

  renderCustomRootLabels();
  renderPhraseMap();
  renderTradingOverlay(getPositionFromBeat(state.activeBeatIndex));
  renderActiveSummaries();
}

function renderTradingOverlay(position) {
  const loop = getActiveLoopRange();
  const visualKey = `${els.practiceMode.value}:${els.sectionLoop.value}:${position.chorus}`;
  if (visualKey === state.lastTradingVisualKey) {
    return;
  }

  state.lastTradingVisualKey = visualKey;
  state.barCells.forEach((cell) => {
    const barIndex = Number(cell.dataset.barIndex);
    const outsideLoop = loop.active && (barIndex < loop.start || barIndex >= loop.start + loop.bars);
    const samplePosition = {
      isCountIn: false,
      barIndex,
      beatInBar: 1,
      chorus: position.chorus,
      section: getSectionForBar(barIndex)
    };
    cell.classList.toggle("is-trading-you", !outsideLoop && ["you", "mine"].includes(trading.turnAt(trading.barOf(samplePosition))?.who));
    cell.classList.toggle("is-outside-loop", outsideLoop);
  });
}

function renderPosition() {
  const position = getPositionFromBeat(state.activeBeatIndex);
  const totalBars = getTotalBars();
  const phraseIndex = position.isCountIn ? 1 : Math.floor(position.barIndex / 8) + 1;
  const phraseCount = Math.max(1, Math.ceil(totalBars / 8));

  els.currentSection.textContent = position.isCountIn ? "In" : position.section.label;
  els.currentBar.textContent = position.isCountIn ? String(position.countInBeat) : String(position.barIndex + 1);
  els.currentBar.classList.toggle("is-counting-in", position.isCountIn);
  els.currentBeat.textContent = position.isCountIn ? String(position.countInBeat) : String(position.beatInBar);
  els.currentChorus.textContent = String(position.chorus);
  els.nextSection.textContent = getNextSectionLabel(position);
  els.phraseStatus.textContent = `Phrase ${phraseIndex} of ${phraseCount}`;
  document.body.dataset.tradeTurn = isTradingMuteBar(position) ? "you" : "backing";

  if (state.currentBarCell) {
    state.currentBarCell.classList.remove("is-current");
  }

  state.currentBarCell = position.isCountIn ? null : state.barCells[position.barIndex] || null;
  if (state.currentBarCell) {
    state.currentBarCell.classList.add("is-current");
    const entry = getCustomRootEntry(position.barIndex);
    const items = [...state.currentBarCell.querySelectorAll("[data-slot]")];
    const showsChords = Boolean(state.currentBarCell.querySelector(".is-chords"));
    const sounding = items.length < 2 || !entry ? -1
      : showsChords ? items.filter((item) => Number(item.dataset.slot) < position.beatInBar).length - 1
        : getRootSlotIndex(entry, position.beatInBar);
    items.forEach((item, index) => item.classList.toggle("is-sounding", index === sounding));
  }

  renderTradingOverlay(position);
  renderActiveSummaries();
}

function setSelectValue(select, value) {
  if (value === undefined || value === null) {
    return;
  }

  const nextValue = String(value);
  if (Array.from(select.options).some((option) => option.value === nextValue)) {
    select.value = nextValue;
  }
}

function renderCustomFormOption() {
  let option = els.formPreset.querySelector('option[value="customUser"]');
  if (!option) {
    option = document.createElement("option");
    option.value = "customUser";
    option.textContent = "Custom form";
    els.formPreset.append(option);
  }

  if (state.customForm) {
    forms.customUser = state.customForm;
  } else {
    delete forms.customUser;
  }
}

function formatSectionDefinition(sections) {
  return sections.map((section) => `${section.label}:${section.bars}`).join(", ");
}

function appendSongEditorFormOption(value, label) {
  const option = document.createElement("option");
  option.value = value;
  option.textContent = label;
  els.songEditorForm.append(option);
}

function getSongEditorFormValue() {
  if (state.songPresetKey && !isLocalSongKey(state.songPresetKey)) {
    return "currentSong";
  }

  if (builtInFormKeys.includes(state.formKey) || state.formKey === "customUser") {
    return state.formKey;
  }

  return "currentSong";
}

function syncSongEditorCustomFields() {
  const isCustom = els.songEditorForm.value === "customUser";
  els.songEditorSectionsWrap.hidden = !isCustom;
  els.songEditorHint.hidden = !isCustom;

  if (isCustom && !els.songEditorSections.value.trim()) {
    els.songEditorSections.value = "A:8, A:8, B:8, A:8";
  }

  if (!isCustom) {
    els.songEditorHint.classList.remove("is-error");
  }
}

function renderSongEditorFormOptions() {
  const selectedValue = getSongEditorFormValue();
  els.songEditorForm.innerHTML = "";

  if (selectedValue === "currentSong") {
    const title = songPresets[state.songPresetKey]?.title || getCurrentForm()?.name || "Current song";
    appendSongEditorFormOption("currentSong", `Song form: ${title}`);
  }

  builtInFormKeys.forEach((formKey) => appendSongEditorFormOption(formKey, forms[formKey].name));
  appendSongEditorFormOption("customUser", "Custom form");
  setSelectValue(els.songEditorForm, selectedValue);

  if (selectedValue === "customUser" && state.customForm?.sections) {
    els.songEditorSections.value = formatSectionDefinition(state.customForm.sections);
  }

  syncSongEditorCustomFields();
}

function syncSongEditorState(status) {
  const isSavedSong = isLocalSongKey(state.songPresetKey);
  els.deleteSong.hidden = !isSavedSong;
  els.saveSong.textContent = isSavedSong ? "Update song" : "Save song";
  els.openSave.textContent = els.saveSong.textContent;
  els.songEditorStatus.textContent = status || (isSavedSong ? "Saved" : state.songPresetKey ? "Built-in" : "New");
}

function markSongEditorChanged() {
  if (state.initialized) {
    syncSongEditorState("Changed");
  }
}

function syncSongEditorFromCurrent(options = {}) {
  const preset = songPresets[state.songPresetKey];
  if (preset) {
    els.songEditorTitle.value = preset.title || "";
    els.songEditorKey.value = preset.key || "";
  } else if (options.clearTitle) {
    els.songEditorTitle.value = "";
    els.songEditorKey.value = state.customKey;
  } else {
    els.songEditorTitle.value ||= state.customForm?.name || "";
  }

  renderSongEditorFormOptions();
  syncSongEditorState();
}

function applySongEditorDraft(options = {}) {
  const formValue = els.songEditorForm.value;

  if (formValue === "currentSong") {
    els.songKey.textContent = els.songEditorKey.value.trim() || songPresets[state.songPresetKey]?.key || "Custom";
    syncSongEditorState(options.status || "In use");
    if (options.announce !== false) {
      setRuntimeStatus(`Using ${els.songEditorTitle.value.trim() || "current song"}`);
    }
    return true;
  }

  const isCustom = formValue === "customUser";
  const sections = isCustom ? core.parseSectionDefinition(els.songEditorSections.value) : null;
  const totalBars = sections ? sections.reduce((total, section) => total + section.bars, 0) : 0;

  if ((!isCustom && !builtInFormKeys.includes(formValue)) || (isCustom && (!sections || totalBars > 64))) {
    els.songEditorHint.hidden = false;
    els.songEditorHint.textContent = "Use entries such as A:8, B:8, with 64 bars or fewer.";
    els.songEditorHint.classList.add("is-error");
    return false;
  }

  const previousFormKey = state.formKey;
  state.customKey = getSongKey()?.name || "";
  state.formKey = formValue;
  state.songPresetKey = "";
  state.isCustomSong = true;
  state.selectedBarIndex = null;

  if (previousFormKey !== formValue) {
    state.customBassRoots[formValue] = {};
    state.phraseMaps[formValue] = [];
  }

  if (isCustom) {
    const name = els.songEditorTitle.value.trim().slice(0, 60) || "Custom form";
    state.customForm = { name, sections };
    forms.customUser = state.customForm;
    els.songEditorHint.textContent = `${totalBars} bars ready.`;
    els.songEditorHint.classList.remove("is-error");
  } else {
    state.customForm = null;
    delete forms.customUser;
    if (previousFormKey === "customUser") {
      delete state.customBassRoots.customUser;
      delete state.phraseMaps.customUser;
    }
  }

  renderCustomFormOption();
  setSelectValue(els.formPreset, state.formKey);
  setSongPresetDisplay(null);
  els.songKey.textContent = els.songEditorKey.value.trim() || "Custom";
  closeBarEditor();
  renderSectionLoopOptions();
  renderTradingModeOptions();
  renderFormGrid();
  renderSongEditorFormOptions();
  syncSongEditorState(options.status || "In use");
  persistAppState();
  restartIfPlaying();
  if (options.announce !== false) {
    setRuntimeStatus(`Using ${isCustom ? state.customForm.name : forms[state.formKey].name}`);
  }
  return true;
}

function getCurrentSongRoots() {
  const rootMap = getCurrentFormCustomRoots();
  return Array.from({ length: getTotalBars() }, (_, index) => rootMap[String(index)] || null);
}

function createLocalSongRecord(title, key) {
  const usesBuiltInForm = builtInFormKeys.includes(state.formKey);
  return {
    title: title.slice(0, 60),
    key: key.slice(0, 40) || "Custom",
    formKey: usesBuiltInForm ? state.formKey : undefined,
    sections: usesBuiltInForm ? undefined : copySections(getCurrentForm().sections),
    bpm: state.bpm,
    timeSignature: String(els.timeSignature.value),
    bassStyle: els.bassStyle.value,
    bassVolume: Number(els.bassVolume.value),
    bassOctave: Number(els.bassOctave.value),
    feel: isStraightFeel() ? "straight" : undefined,
    roots: getCurrentSongRoots(),
    chords: songPresets[state.songPresetKey]?.chords || Object.keys(getCurrentFormCustomRoots()).some((key) => key.startsWith("chords:"))
      ? getCurrentSongRoots().map((_, index) => getWalkingChords(index))
      : undefined
  };
}

function saveLocalSong() {
  const title = els.songEditorTitle.value.trim();
  if (!title) {
    els.songEditorTitle.focus();
    return;
  }

  const selectedLocalKey = isLocalSongKey(state.songPresetKey) ? state.songPresetKey : "";
  const phrases = getCuePhrases();
  const hasChords = songPresets[state.songPresetKey]?.chords
    || Object.keys(getCurrentFormCustomRoots()).some((key) => key.startsWith("chords:"));
  const chords = hasChords ? getCurrentSongRoots().map((_, index) => getWalkingChords(index)) : undefined;
  if (!applySongEditorDraft({ announce: false, status: "Saving" })) {
    return;
  }

  // It's saved in the key it's in now, which becomes its own key.
  keepSongShifts({ [selectedLocalKey]: 0 });
  const localSongs = getLocalSongs();
  const songKey = selectedLocalKey || `local-${Date.now()}`;
  localSongs[songKey] = createLocalSongRecord(title, els.songEditorKey.value.trim());
  localSongs[songKey].chords = chords;
  state.songPresetKey = songKey;
  setCuePhrases(phrases);
  localSongs[songKey].cues = state.phraseMaps[songKey].map((phrase) => ({ ...phrase }));
  writeStorage(storageKeys.localSongs, localSongs);
  refreshSongPresetMap();
  state.isCustomSong = false;
  renderSongPresetOptions();
  setSongPresetDisplay(songPresets[songKey]);
  syncSongEditorFromCurrent();
  syncSongEditorState("Saved");
  syncSavedMark();
  persistAppState();
  els.saveDialog.close();
  showEditHint(`Saved as ${title}.`);
  setRuntimeStatus(`Saved song ${title}`);
}

function deleteLocalSong() {
  const songKey = state.songPresetKey;
  if (!isLocalSongKey(songKey)) {
    return;
  }

  const title = songPresets[songKey].title;
  keepSongShifts({ [songKey]: 0 });
  const localSongs = getLocalSongs();
  delete localSongs[songKey];
  writeStorage(storageKeys.localSongs, localSongs);
  refreshSongPresetMap();
  const phrases = getCuePhrases();
  delete state.phraseMaps[songKey];
  state.customKey = window.FormClickKeys.readKey(els.songEditorKey.value)?.name || "";
  state.songPresetKey = "";
  state.isCustomSong = true;
  setCuePhrases(phrases);
  resetCueEditor();
  renderPhraseMap();
  renderSongPresetOptions();
  setSongPresetDisplay(null);
  els.songKey.textContent = els.songEditorKey.value.trim() || "Custom";
  renderSongEditorFormOptions();
  syncSongEditorState("New");
  persistAppState();
  setRuntimeStatus(`Deleted song ${title}`);
}

function getPracticeSnapshot() {
  return {
    version: 2,
    bpm: state.bpm,
    beatsPerBar: state.beatsPerBar,
    formKey: state.formKey,
    formDisplayKey: els.formPreset.value,
    songPresetKey: state.songPresetKey,
    isCustomSong: state.isCustomSong,
    customKey: state.customKey,
    customForm: state.formKey === "customUser" ? state.customForm : null,
    customBassRoots: state.customBassRoots,
    phraseMaps: state.phraseMaps,
    controls: {
      timeSignature: els.timeSignature.value,
      clickMode: els.clickMode.value,
      countIn: els.countIn.value,
      cueInterval: state.cueAlone,
      cueUseMap: state.useMap,
      clickVolume: els.clickVolume.value,
      cueVolume: els.cueVolume.value,
      bassStyle: els.bassStyle.value,
      bassVolume: els.bassVolume.value,
      pianoEnabled: Boolean(state.pianoEnabled),
      pianoVolume: els.pianoVolume.value,
      pianoStyle: state.pianoStyle === "held" ? "held" : "auto",
      drumsEnabled: Boolean(state.drumsEnabled),
      drumsVolume: els.drumsVolume.value,
      saxVolume: els.saxVolume.value,
      beforeTrading: state.beforeTrading,
      drumsStyle: state.drumsStyle === "brushes" ? "brushes" : "sticks",
      bassOctave: els.bassOctave.value,
      bassEnabled: els.rootEditEnabled.checked,
      practiceMode: els.practiceMode.value,
      tradeWith: els.tradeWith.value,
      soloStyle: els.soloStyle.value,
      clickGaps: els.clickGaps.value,
      sectionLoop: els.sectionLoop.value,
      mapBell: els.mapBell.checked
    }
  };
}

function readStorage(key, fallback) {
  try {
    const value = window.localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch (error) {
    console.warn(`Unable to read ${key}`, error);
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.warn(`Unable to save ${key}`, error);
    return false;
  }
}

function persistAppState() {
  if (!state.initialized) {
    return;
  }

  writeStorage(storageKeys.current, getPracticeSnapshot());
}

function applyPracticeSnapshot(snapshot) {
  if (!snapshot || typeof snapshot !== "object") {
    return false;
  }

  const snapshotCustomForm = snapshot.formKey === "customUser" && snapshot.customForm?.sections
    ? snapshot.customForm
    : null;
  state.customForm = snapshotCustomForm;
  if (snapshotCustomForm) {
    forms.customUser = snapshotCustomForm;
  } else {
    delete forms.customUser;
  }
  renderCustomFormOption();

  const nextFormKey = forms[snapshot.formKey] ? snapshot.formKey : "aaba32";
  state.formKey = nextFormKey;
  state.songPresetKey = songPresets[snapshot.songPresetKey] ? snapshot.songPresetKey : "";
  state.customKey = window.FormClickKeys.readKey(snapshot.customKey)?.name || "";
  const legacyCustomRoots = snapshot.customBassRoots?.[nextFormKey];
  state.isCustomSong = !state.songPresetKey && (
    snapshot.isCustomSong === true
    || (snapshot.isCustomSong === undefined && (nextFormKey === "customUser" || Object.keys(legacyCustomRoots || {}).length > 0))
  );
  state.customBassRoots = snapshot.customBassRoots && typeof snapshot.customBassRoots === "object" ? snapshot.customBassRoots : {};
  state.phraseMaps = snapshot.phraseMaps && typeof snapshot.phraseMaps === "object" ? snapshot.phraseMaps : {};
  state.beatsPerBar = Number(snapshot.beatsPerBar) || 4;
  setBpm(Number(snapshot.bpm) || 140);
  const displayFormKey = songPresets[state.songPresetKey]?.displayFormKey || snapshot.formDisplayKey || nextFormKey;
  setSelectValue(els.formPreset, displayFormKey);
  setSelectValue(els.timeSignature, snapshot.controls?.timeSignature || state.beatsPerBar);
  state.beatsPerBar = Number(els.timeSignature.value);

  renderSectionLoopOptions();
  setSelectValue(els.sectionLoop, snapshot.controls?.sectionLoop);
  renderTradingModeOptions();
  setSelectValue(els.practiceMode, getOfferedTradingMode(snapshot.controls?.practiceMode, getTradingOptionsForForm()));
  setSelectValue(els.clickGaps, snapshot.controls?.clickGaps ?? "off");
  setSelectValue(els.tradeWith, snapshot.controls?.tradeWith === "off" ? "band" : snapshot.controls?.tradeWith ?? "band");
  renderSoloStyles();
  setSelectValue(els.soloStyle, snapshot.controls?.soloStyle ?? "mix");
  setSelectValue(els.clickMode, snapshot.controls?.clickMode === "barline" ? "beatOne" : snapshot.controls?.clickMode);
  setSelectValue(els.countIn, snapshot.controls?.countIn);
  // Settings saved before the menu was shortened move to the nearest choice that's left.
  const savedCue = snapshot.controls?.cueInterval;
  const movedCue = { 12: "chorus", 32: "chorus", off: snapshot.controls?.chorusCue ? "chorus" : "off" }[savedCue];
  setSelectValue(els.cueInterval, movedCue || savedCue || state.cueAlone);
  state.cueAlone = els.cueInterval.value;
  // Before v3 the phrase map had its own switch. If it was off, the regular cues keep playing.
  const mapWasOff = snapshot.controls?.phraseMapEnabled === false && state.phraseMaps[nextFormKey]?.length > 0;
  state.useMap = snapshot.controls?.cueUseMap ?? !mapWasOff;
  setSelectValue(els.bassStyle, snapshot.controls?.bassStyle);
  setSelectValue(els.bassOctave, snapshot.controls?.bassOctave);
  els.rootEditEnabled.checked = snapshot.controls?.bassEnabled ?? false;
  els.mapBell.checked = snapshot.controls?.mapBell ?? true;
  els.clickVolume.value = snapshot.controls?.clickVolume ?? 70;
  els.cueVolume.value = snapshot.controls?.cueVolume ?? 85;
  els.bassVolume.value = snapshot.controls?.bassVolume ?? 80;
  els.pianoVolume.value = snapshot.controls?.pianoVolume ?? 65;
  state.pianoEnabled = snapshot.controls?.pianoEnabled ?? false;
  state.pianoStyle = snapshot.controls?.pianoStyle === "held" ? "held" : "auto";
  els.drumsVolume.value = snapshot.controls?.drumsVolume ?? 70;
  els.saxVolume.value = snapshot.controls?.saxVolume ?? 70;
  state.beforeTrading = snapshot.controls?.beforeTrading ?? null;
  state.drumsEnabled = snapshot.controls?.drumsEnabled ?? false;
  state.drumsStyle = snapshot.controls?.drumsStyle === "brushes" ? "brushes" : "sticks";

  renderFormGrid();
  setSongPresetDisplay(songPresets[state.songPresetKey] || null);
  syncSongEditorFromCurrent();
  renderPosition();
  return true;
}

async function requestWakeLock() {
  if (!state.isPlaying || !navigator.wakeLock?.request || state.wakeLock) {
    return;
  }

  try {
    state.wakeLock = await navigator.wakeLock.request("screen");
    state.wakeLock.addEventListener("release", () => {
      state.wakeLock = null;
    });
  } catch (error) {
    console.warn("Screen wake lock unavailable", error);
  }
}

async function releaseWakeLock() {
  if (!state.wakeLock) {
    return;
  }

  try {
    await state.wakeLock.release();
  } catch (error) {
    console.warn("Could not release wake lock", error);
  }
  state.wakeLock = null;
}

function bindEvents() {
  els.startStop.addEventListener("click", () => {
    if (state.isPlaying) {
      stopMetronome();
    } else {
      startMetronome().catch(handleStartError);
    }
  });

  els.bpm.addEventListener("input", handleBpmInput);
  els.bpm.addEventListener("blur", commitBpmInput);
  els.bpm.addEventListener("keydown", handleBpmKeydown);
  els.bpmRange.addEventListener("input", () => setBpm(Number(els.bpmRange.value)));
  els.bpmDownTen.addEventListener("click", () => changeBpm(-10));
  els.bpmDown.addEventListener("click", () => changeBpm(-1));
  els.bpmUp.addEventListener("click", () => changeBpm(1));
  els.bpmUpTen.addEventListener("click", () => changeBpm(10));
  els.tapTempo.addEventListener("click", handleTapTempo);
  els.rootEditEnabled.addEventListener("change", () => {

    renderCustomRootLabels();
    renderActiveSummaries();
    persistAppState();
  });
  bindCueEditor();
  els.useSongDraft.addEventListener("click", () => applySongEditorDraft());
  els.songEditorForm.addEventListener("change", () => {
    syncSongEditorCustomFields();
    markSongEditorChanged();
  });
  [els.songEditorTitle, els.songEditorKey, els.songEditorSections].forEach((control) => {
    control.addEventListener("input", markSongEditorChanged);
  });
  // Handled here rather than as a form submit, which some embedded pages block.
  els.saveSong.addEventListener("click", saveLocalSong);
  [els.songEditorTitle, els.songEditorKey].forEach((input) => input.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      saveLocalSong();
    }
  }));
  els.openSave.addEventListener("click", openSaveDialog);
  document.querySelector("#save-cancel").addEventListener("click", () => els.saveDialog.close());
  bindBarEditor();
  els.deleteSong.addEventListener("click", deleteLocalSong);
  els.clearCurrentSong.addEventListener("click", () => {
    clearCurrentSong();
    window.dispatchEvent(new Event("formclick-new-song"));
  });
  els.formSections.addEventListener("change", applyFormSections);
  els.formSections.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      els.formSections.blur();
    }
  });

  els.bassStyle.addEventListener("change", () => {
    renderCustomRootLabels();
    renderPosition();
  });
  document.querySelectorAll("[data-bass-choice]").forEach((button) => button.addEventListener("click", () => {
    if (button.dataset.bassChoice === "off") {
      setBassEnabled(false);
      return;
    }
    if (els.bassStyle.value !== "walking") {
      state.lastRootStyle = els.bassStyle.value;
    }
    els.bassStyle.value = button.dataset.bassChoice === "walking" ? "walking" : state.lastRootStyle || "ballad";
    if (!els.rootEditEnabled.checked) {
      setBassEnabled(true);
    }
    els.bassStyle.dispatchEvent(new Event("change"));
    renderActiveSummaries();
  }));
  document.querySelectorAll("[data-piano-choice]").forEach((button) => button.addEventListener("click", () => {
    state.pianoEnabled = button.dataset.pianoChoice === "on";
    renderCustomRootLabels();
    renderPosition();
    renderActiveSummaries();
    persistAppState();
  }));
  document.querySelector("#song-preset").addEventListener("change", (event) => {
    applySongPreset(event.target.value);
  });

  els.formPreset.addEventListener("change", () => {
    const previousFormKey = state.formKey;
    state.formKey = els.formPreset.value;
    if (state.songPresetKey) state.customKey = ""; // the chords kept for that form can be from any song
    state.songPresetKey = "";
    state.isCustomSong = false;

    if (state.formKey === "customUser") {
      if (previousFormKey !== "customUser") {
        state.customBassRoots.customUser = {};
        state.phraseMaps.customUser = [];
      }
      const sections = core.parseSectionDefinition(els.songEditorSections.value)
        || [{ label: "A", bars: 8 }, { label: "A", bars: 8 }, { label: "B", bars: 8 }, { label: "A", bars: 8 }];
      state.customForm = {
        name: "Custom form",
        sections
      };
      forms.customUser = state.customForm;
    } else {
      state.customForm = null;
      delete forms.customUser;
    }

    setSongPresetDisplay(null);
    closeBarEditor();
    renderSectionLoopOptions();
    renderTradingModeOptions();
    renderFormGrid();
    syncSongEditorFromCurrent({ clearTitle: true });
    syncSongEditorState("Changed");
    restartIfPlaying();
  });

  els.timeSignature.addEventListener("change", () => {
    state.beatsPerBar = Number(els.timeSignature.value);
    renderCustomRootLabels();
    if (state.selectedBarIndex !== null) {
      openBarEditor(state.selectedBarIndex);
    }
    renderPhraseMap();
    markSongEditorChanged();
    restartIfPlaying();
  });

  // Trading brings in everyone but you. After that, the mixer is left as the player sets it.
  const isPlayerOn = { piano: () => Boolean(state.pianoEnabled), bass: () => els.rootEditEnabled.checked, drums: () => Boolean(state.drumsEnabled) };
  const switchPlayer = (player, on) => {
    if (on === isPlayerOn[player]()) return;
    if (player === "piano") state.pianoEnabled = on;
    else if (player === "drums") state.drumsEnabled = on;
    else setBassEnabled(on);
  };
  // Whole band: your own mix. Drums: only they play. Anyone else needs the band switched on behind them.
  const gatherBand = () => {
    const chosen = els.tradeWith.value;
    Object.keys(isPlayerOn).forEach((player) => {
      const own = state.beforeTrading?.[player] ?? isPlayerOn[player]();
      // A run is a whole song with you in the band, so the bass and piano are always there, and a drummer only if you had one.
      if (trading.isRun()) { switchPlayer(player, player === "drums" ? own : true); return; }
      switchPlayer(player, chosen === "band" ? own : chosen !== "drums" || player === "drums");
    });
  };
  // Picking a partner who's muted in the mixer brings them back at the level they had.
  const unmuteSax = () => {
    if (els.practiceMode.value !== "normal" && (trading.isRun() || ["sax", "single"].includes(els.tradeWith.value)) && els.saxVolume.value === "0") {
      document.querySelector("#sax-volume-mute").click();
    }
  };
  const bandChanged = () => {
    unmuteSax();
    renderSoloStyles();
    renderCustomRootLabels();
    renderActiveSummaries();
  };
  els.practiceMode.addEventListener("change", () => {
    const isTrading = els.practiceMode.value !== "normal";
    if (isTrading && !state.beforeTrading) {
      state.beforeTrading = Object.fromEntries(Object.entries(isPlayerOn).map(([player, isOn]) => [player, isOn()]));
      gatherBand();
    } else if (!isTrading && state.beforeTrading) {
      Object.keys(isPlayerOn).forEach((player) => switchPlayer(player, state.beforeTrading[player] ?? isPlayerOn[player]()));
      state.beforeTrading = null;
    } else if (isTrading && (state.shownMode === "run") !== trading.isRun()) {
      gatherBand(); // a run and trading all through need different players
    }
    bandChanged();
  });
  els.practiceMode.addEventListener("focus", () => {
    if (els.practiceMode.value === "normal") state.beforeTrading = null; // loading a song can switch trading off
  });
  els.tradeWith.addEventListener("change", () => {
    gatherBand();
    bandChanged();
  });
  els.sectionLoop.addEventListener("change", () => {
    if (state.isPlaying) {
      keepBarAcrossLoopChange(state.playingLoop, els.sectionLoop.value);
    }
    state.playingLoop = els.sectionLoop.value;
  });
  [els.practiceMode, els.tradeWith, els.soloStyle, els.sectionLoop, els.clickGaps].forEach((control) => {
    control.addEventListener("change", () => {
      state.lastTradingVisualKey = "";
      renderPosition();
      persistAppState();
    });
  });

  els.cueInterval.addEventListener("change", () => {
    const picked = els.cueInterval.value;
    state.useMap = picked === "map";
    if (picked !== "map") {
      state.cueAlone = picked;
    }
    syncCueMenu();
  });
  [els.clickMode, els.countIn, els.cueInterval, els.bassStyle, els.bassOctave, els.clickVolume, els.cueVolume, els.bassVolume, els.pianoVolume, els.drumsVolume, els.saxVolume].forEach((control) => {
    control.addEventListener("change", () => {
      renderActiveSummaries();
      if ([els.bassStyle, els.bassOctave, els.bassVolume].includes(control)) {
        markSongEditorChanged();
      }
      persistAppState();
    });
  });

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") {
      pauseForAudioInterruption();
    } else {
      requestWakeLock();
    }
  });

  window.addEventListener("pagehide", pauseForAudioInterruption);

  document.querySelector(".app-shell").addEventListener("change", persistAppState);
}

// The first time someone opens the app, Play gives them a tune with a bass and piano. They're the drummer, so the drums wait in the Mixer.
// Anyone who has been here before keeps what they had.
function startWithBand() {
  applySongPreset("std-all-of-me");
  els.bassStyle.value = "walking";
  els.rootEditEnabled.checked = true;
  state.pianoEnabled = true;
  renderCustomRootLabels();
  renderPosition();
}

async function init() {
  setRuntimeStatus("Ready");
  samplesArrive("FormClickBassSamples", "bass-samples.js").then(loadBassSamples);
  samplesArrive("FormClickPianoSamples", "piano-samples.js").then(loadPianoSamples);
  Promise.all([samplesArrive("FormClickDrumSamples", "drum-samples.js"), samplesArrive("FormClickBrushSamples", "brush-samples.js")]).then(loadDrumSamples);
  samplesArrive("FormClickSaxSamples", "sax-samples.js").then(loadSaxSamples);
  await loadSongPresets();
  setBpm(state.bpm);
  state.reads = readStorage(storageKeys.reads, "C");
  const restored = applyPracticeSnapshot(readStorage(storageKeys.current, null));
  state.restored = restored;
  const olderSongs = getLocalSongs();
  const missing = Object.keys(olderSongs).filter((songKey) => !olderSongs[songKey].cues);
  if (missing.length) {
    missing.forEach((songKey) => {
      olderSongs[songKey].cues = (state.phraseMaps[songKey] || []).map((phrase) => ({ ...phrase }));
    });
    writeStorage(storageKeys.localSongs, olderSongs);
    refreshSongPresetMap();
    renderPhraseMap();
  }

  if (!restored) {
    startWithBand();
  }

  if (!state.songPresetKey) els.songEditorKey.value = state.customKey;
  syncSongEditorFromCurrent();
  bindEvents();
  const mobileSettings = window.matchMedia("(max-width: 560px)");
  if (mobileSettings.matches) {
    els.settingsPanel.open = false;
  }
  mobileSettings.addEventListener?.("change", (event) => {
    if (!event.matches) {
      els.settingsPanel.open = true;
    }
  });
  state.initialized = true;
  persistAppState();

  window.dispatchEvent(new Event("formclick-songs"));

  if ("serviceWorker" in navigator && window.location.protocol !== "file:") {
    navigator.serviceWorker.register("sw.js").catch((error) => {
      console.warn("Offline mode unavailable", error);
    });
  }
}

init().catch((error) => {
  console.error(error);
  setRuntimeStatus("Unable to start");
});
