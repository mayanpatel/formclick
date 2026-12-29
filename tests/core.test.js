const assert = require("node:assert/strict");
const core = require("../core.js");

const aaba = {
  sections: [
    { label: "A", bars: 8 },
    { label: "A", bars: 8 },
    { label: "B", bars: 8 },
    { label: "A", bars: 8 }
  ]
};

assert.equal(core.getTotalBars(aaba), 32);
assert.deepEqual(core.getSectionForBar(17, aaba), {
  index: 2,
  label: "B",
  start: 16,
  end: 24,
  bars: 8
});

const normalPosition = core.getPositionFromBeat({
  beatIndex: 32 * 4,
  form: aaba,
  beatsPerBar: 4
});
assert.equal(normalPosition.barIndex, 0);
assert.equal(normalPosition.chorus, 2);

const loopedPosition = core.getPositionFromBeat({
  beatIndex: 8 * 4,
  form: aaba,
  beatsPerBar: 4,
  sectionLoopValue: "2"
});
assert.equal(loopedPosition.barIndex, 16);
assert.equal(loopedPosition.chorus, 2);

const loop = core.getLoopRange(aaba, "off");
const bandBar = core.getPositionFromBeat({ beatIndex: 0, form: aaba, beatsPerBar: 4 });
const youBar = core.getPositionFromBeat({ beatIndex: 4 * 4, form: aaba, beatsPerBar: 4 });
assert.equal(core.isTradingMuteBar(bandBar, "trade4", loop), false);
assert.equal(core.isTradingMuteBar(youBar, "trade4", loop), true);
assert.equal(core.isTradingMuteBar({ ...bandBar, chorus: 2 }, "tradeChoruses", loop), true);
assert.equal(core.isTradingMuteBar({ ...bandBar, section: { ...bandBar.section, index: 1 } }, "tradeSections", loop), true);

assert.deepEqual(core.getTradingOptions(12).map((option) => option.value), [
  "normal",
  "trade4",
  "trade2",
  "tradeChoruses"
]);
assert.deepEqual(core.getTradingOptions(32).map((option) => option.value), [
  "normal",
  "trade4",
  "trade8",
  "tradeSections",
  "tradeChoruses"
]);

assert.deepEqual(core.clampPhraseRange(7, 8, 12), {
  startBeat: 7,
  lengthBeats: 5,
  endBeat: 12
});

assert.deepEqual(core.parseSectionDefinition("A:8, A:8, B:8, A:8"), [
  { label: "A", bars: 8 },
  { label: "A", bars: 8 },
  { label: "B", bars: 8 },
  { label: "A", bars: 8 }
]);
assert.equal(core.parseSectionDefinition("A eight"), null);

const availableForms = {
  blues12: {
    sections: [
      { label: "I", bars: 4 },
      { label: "IV", bars: 4 },
      { label: "V", bars: 4 }
    ]
  }
};
assert.deepEqual(core.resolveSongFormDefinition({
  formKey: "blues12",
  sections: [{ label: "Ignored", bars: 3 }]
}, availableForms), {
  formKey: "blues12",
  sections: availableForms.blues12.sections,
  usesCustomForm: false
});
assert.deepEqual(core.resolveSongFormDefinition({
  formKey: "custom",
  sections: [{ label: "A", bars: 8 }, { label: "B", bars: 4 }]
}, availableForms), {
  formKey: "customUser",
  sections: [{ label: "A", bars: 8 }, { label: "B", bars: 4 }],
  usesCustomForm: true
});
assert.equal(core.resolveSongFormDefinition({ formKey: "custom" }, availableForms), null);

const blues = availableForms.blues12;
const bluesTurns = (mode, choruses, sectionLoopValue = "off") => {
  const bluesLoop = core.getLoopRange(blues, sectionLoopValue);
  const blockBars = core.getTradeBlockBars(mode);
  const turns = [];
  for (let bar = 0; bar < bluesLoop.bars * choruses; bar += blockBars) {
    const position = core.getPositionFromBeat({ beatIndex: bar * 4, form: blues, beatsPerBar: 4, sectionLoopValue });
    turns.push(core.isTradingMuteBar(position, mode, bluesLoop) ? "you" : "band");
  }
  return turns.join(" ");
};
assert.equal(bluesTurns("trade4", 2), "band you band you band you");
assert.equal(bluesTurns("trade2", 1), "band you band you band you");
assert.equal(bluesTurns("trade4", 4, "1"), "band you band you", "Trading alternates while a 4-bar section loops");

const countInBeat = core.getPositionFromBeat({ beatIndex: -4, form: aaba, beatsPerBar: 4 });
["quarter", "twoFour", "beatOne", "barline", "off"].forEach((mode) => {
  assert.equal(core.shouldPlayMainClick(countInBeat, mode), true, `Count-in should sound with click mode ${mode}`);
});
assert.equal(core.shouldPlayMainClick(bandBar, "off"), false);
assert.equal(core.shouldPlayMainClick(bandBar, "twoFour"), false);
assert.equal(core.shouldPlayMainClick(bandBar, "barline"), true);

assert.equal(core.normalizeBassStyle("walking"), "jazz");
assert.equal(core.normalizeBassStyle("ballad"), "ballad");
assert.equal(core.normalizeBassStyle(undefined), undefined);

require("../bass-samples.js");
const sampleNotes = Object.keys(globalThis.FormClickBassSamples).map(Number);
for (let note = 24; note <= 59; note += 1) {
  const nearest = core.getNearestSampleNote(note, sampleNotes);
  assert.ok(Math.abs(nearest - note) <= 3, `Bass note ${note} is too far from a recorded sample`);
}

console.log("core tests passed");
