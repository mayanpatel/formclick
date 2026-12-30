const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const core = require("../core.js");

// Trading 4s on a 32-bar tune, taking turns.
function load({ mode = "trade4", partner = "single" } = {}) {
  const els = { practiceMode: { value: mode }, tradeWith: { value: partner }, sectionLoop: { value: "off" }, rootEditEnabled: { checked: true }, saxVolume: { value: "50" } };
  const context = vm.createContext({
    els, core, state: { pianoEnabled: true, drumsEnabled: true, beatsPerBar: 4, formKey: "a", songPresetKey: "b" },
    getActiveLoopRange: () => ({ start: 0, bars: 32, active: false }),
    getCurrentForm: () => ({ sections: [1, 2, 3, 4] }),
    getPositionFromBeat: (beat) => ({ chorus: Math.floor(beat / 128) + 1, barIndex: Math.floor(beat / 4) % 32, beatInBar: (beat % 4) + 1, section: { start: 0, bars: 8, index: 0 }, isCountIn: false })
  });
  vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "trading.js"), "utf8"), context);
  return vm.runInContext("trading", context);
}
const order = (trading) => Array.from(trading.turnsBetween(0, trading.roundBars()), (turn) => turn.who);

test("taking turns, the drums sit out until added, because that's the player's seat", () => {
  const trading = load();
  assert.deepEqual([...new Set(order(trading))].sort(), ["bass", "piano", "sax", "you"]);
  trading.set("dropped", []);
  assert.ok(order(trading).includes("drums"));
});

test("sitting a player out leaves the others taking turns", () => {
  const trading = load();
  trading.set("dropped", ["drums", "sax"]);
  assert.deepEqual([...new Set(order(trading))].sort(), ["bass", "piano", "you"]);
});

test("one player and the whole band alternate with the player", () => {
  assert.deepEqual(order(load({ partner: "drums" })).slice(0, 4), ["drums", "you", "drums", "you"]);
  assert.deepEqual(order(load({ partner: "band" })).slice(0, 4), ["band", "you", "band", "you"]);
});

test("no turns when trading is off", () => {
  assert.equal(load({ mode: "normal" }).turnAt(0), null);
});
