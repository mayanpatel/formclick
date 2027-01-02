const assert = require("node:assert/strict");
const test = require("node:test");
const runs = require("../runs.js");

const ready = (id) => runs.READY.find((run) => run.id === id);
const memory = (start = {}) => { const kept = { ...start }; return { getItem: (key) => kept[key] ?? null, setItem: (key, value) => { kept[key] = value; } }; };
const lineup = ["piano", "sax", "bass"];
const whoHas = (run, chorus = 32) => runs.turnsOf(run, chorus, lineup).map(({ who }) => who);

test("a full tune goes head, sax, you, fours, head", () => {
  assert.deepEqual(whoHas(ready("full")), ["head", "sax", "mine", "piano", "you", "sax", "you", "bass", "you", "piano", "you", "head"]);
  assert.equal(runs.layOut(ready("full"), 32).bars, 160);
});

test("turns leave no gaps, on any form and trade length", () => {
  [8, 12, 16, 32, 64].forEach((chorus) => [2, 4, 8].forEach((bars) => [1, 2, 3].forEach((times) => {
    const run = { end: "stop", parts: [{ kind: "head", times: 1 }, { kind: "trade", bars, who: "single", times }, { kind: "comp", who: "bass", times: 2 }] };
    let at = 0;
    const turns = runs.turnsOf(run, chorus, lineup);
    turns.forEach((turn) => { assert.equal(turn.start, at); at += turn.bars; });
    assert.equal(at, runs.layOut(run, chorus).bars);
    assert.ok(turns.some(({ who }) => who === "you"), `you get a turn in ${bars}s over ${chorus} bars`);
  })));
});

test("one soloist over two choruses stays the same musician, and comes back as another", () => {
  const sax = { kind: "comp", who: "sax", times: 2 };
  const turns = runs.turnsOf({ end: "stop", parts: [sax, { kind: "solo", times: 1 }, sax] }, 12, lineup).filter(({ who }) => who === "sax");
  assert.deepEqual(turns.map(({ stretch }) => stretch), [0, 0, 1, 1]);
  assert.deepEqual(turns.map(({ count }) => count), [0, 1, 2, 3]);
});

test("a run stops after its last chorus, or goes round", () => {
  const run = ready("comp");
  assert.equal(runs.turnAt(run, 95, 32, lineup).who, "bass");
  assert.equal(runs.turnAt(run, 96, 32, lineup), null);
  const round = { ...run, end: "round" };
  assert.deepEqual([runs.turnAt(round, 96, 32, lineup).who, runs.turnAt(round, 100, 32, lineup).start], ["sax", 96]);
  assert.notEqual(runs.turnAt(round, 96, 32, lineup).stretch, runs.turnAt(round, 0, 32, lineup).stretch);
});

test("says what's left and what's next", () => {
  const run = ready("full");
  const now = runs.partAt(run, 42, 32); // the eleventh bar of the second chorus
  assert.equal(now.left, 22);
  assert.equal(runs.nameOf(run, now.part.index), "Comp");
  assert.equal(runs.nameOf(run, now.next.index), "Your solo");
  assert.equal(runs.partAt(run, 159, 32).next, null);
  assert.equal(runs.partAt({ ...run, end: "round" }, 159, 32).next.index, 0);
});

test("each song keeps its run, and a new song starts with the last one used", () => {
  const storage = memory();
  const store = runs.createStore(storage);
  assert.equal(store.current("a").id, "trade");
  store.put("a", ready("full"));
  store.put("b", ready("comp"));
  const again = runs.createStore(storage);
  assert.deepEqual([again.current("a").id, again.current("b").id, again.current("c").id], ["full", "comp", "comp"]);
});

test("saved runs are kept, replaced under the same name, and deleted", () => {
  const storage = memory();
  const store = runs.createStore(storage);
  const run = structuredClone(ready("full"));
  run.parts.pop();
  assert.equal(store.changed(run), true);
  const saved = store.keep("a", run, " Gig ");
  assert.equal(store.changed(store.current("a")), false);
  run.parts.pop();
  store.keep("a", run, "gig");
  const again = runs.createStore(storage);
  assert.deepEqual(again.mine().map(({ name, parts }) => [name, parts.length]), [["gig", 3]]);
  again.drop("a", saved.id);
  assert.equal(again.mine().length, 0);
  assert.equal(again.current("a").id, "trade");
});

test("damaged saves fall back to trading", () => {
  ["nonsense", "null", '{"last":{"parts":[{"kind":"?"}]},"mine":4,"songs":{"a":{}}}'].forEach((text) => {
    assert.equal(runs.createStore(memory({ "formclick-runs-v1": text })).current("a").id, "trade");
  });
});

test("a drummer keeps time first and last, and is never asked for the melody", () => {
  const store = runs.createStore(memory());
  store.put("a", ready("full"));
  const full = store.current("a", true);
  assert.deepEqual(full.parts.map(({ kind }) => kind), ["head", "comp", "trade", "solo", "head"]);
  runs.ready(true).forEach((run) => run.parts.forEach((_, index) => assert.doesNotMatch(runs.nameOf(run, index, true) + runs.wordsFor(run, index, true), /head|melody/i)));
  assert.equal(runs.nameOf(full, 0, true), "Keep time");
});

test("a ready-made run follows the instrument, a changed one stays as it is", () => {
  const store = runs.createStore(memory());
  store.put("a", store.find("full", true));
  assert.equal(store.current("a", false).parts[2].kind, "solo");
  assert.equal(store.current("a", true).parts[2].kind, "trade");
  const longer = runs.resize(store.current("a", true), 1);
  store.put("a", longer);
  assert.ok(runs.sameAs(store.current("a", false), longer));
  assert.equal(store.changed(longer, true), true);
});

test("more times round shares out the middle and leaves the ends, and back again", () => {
  let run = runs.ready(true).find(({ id }) => id === "full");
  const times = () => run.parts.map((part) => part.times);
  const seen = [1, 1, 1, 1].map((by) => { run = runs.resize(run, by); return times().join(""); });
  assert.deepEqual(seen, ["12111", "12211", "12221", "13221"]);
  const back = [-1, -1, -1, -1].map((by) => { run = runs.resize(run, by); return times().join(""); });
  assert.deepEqual(back, ["12221", "12211", "12111", "11111"]);
  assert.equal(runs.resize(run, -1), null);
  const head = { kind: "head", times: 1 };
  assert.deepEqual(runs.resize({ end: "stop", parts: [head, head] }, 1).parts.map((part) => part.times), [2, 1]);
});

test("everyone stops for a drummer's solo, and plays behind anyone else's", () => {
  const run = { end: "stop", parts: [{ kind: "head", times: 1 }, { kind: "solo", times: 2 }, { kind: "head", times: 1 }] };
  const who = (drums) => runs.turnsOf(run, 32, lineup, drums).map((turn) => turn.who);
  assert.deepEqual(who(true), ["head", "you", "you", "head"]);
  assert.deepEqual(who(false), ["head", "mine", "mine", "head"]);
  assert.equal(runs.turnAt(run, 40, 32, lineup, true).who, "you");
  assert.equal(runs.turnAt(run, 40, 32, lineup, false).who, "mine");
});

const mineOf = (turns) => turns.filter(({ who }) => ["you", "mine"].includes(who)).reduce((sum, { bars }) => sum + bars, 0);
test("a trade runs long enough for turns to be equal", () => {
  const trade = (bars, end = "stop") => ({ end, parts: [{ kind: "trade", bars, who: "single", times: 1 }] });
  const count = (bars, chorus, end) => runs.layOut(trade(bars, end), chorus).choruses;
  assert.deepEqual([2, 4, 8, "chorus"].map((bars) => count(bars, 12)), [1, 2, 4, 2]);
  assert.deepEqual([2, 4, 8, "chorus"].map((bars) => count(bars, 32)), [1, 1, 1, 2]);
  [[2, 12], [4, 12], [8, 12], [8, 4], ["chorus", 12], ["build", 12], ["build", 32], ["sections", [8, 8, 8, 8]], ["sections", [16, 8, 10]], [8, 15, "round"]].forEach(([bars, chorus, end]) => {
    const turns = runs.turnsOf(trade(bars, end), chorus, lineup);
    assert.equal(mineOf(turns) * 2, turns.reduce((sum, turn) => sum + turn.bars, 0), `${bars} over ${chorus}`);
  });
  assert.equal(count(4, 15), 1, "an odd form isn't dragged out in a run that ends");
});

test("a trade that builds up goes through twos, fours, eights and a chorus each", () => {
  const run = { end: "stop", parts: [{ kind: "trade", bars: "build", who: "piano", times: 1 }] };
  const names = [0, 32, 64, 96, 159].map((bar) => runs.nameOf(run, runs.partAt(run, bar, 32).part));
  assert.deepEqual(names, ["Trade twos", "Trade fours", "Trade eights", "Trade choruses", "Trade choruses"]);
  assert.equal(runs.nameOf(run, 0), "Trade");
  assert.equal(runs.partAt(run, 159, 32).next, null);
});

test("taking turns carries on when a run goes round, so everyone gets one", () => {
  const eights = { end: "round", parts: [{ kind: "trade", bars: 8, who: "single", times: 1 }] };
  const who = [0, 16, 32, 48, 64, 80, 96].map((bar) => runs.turnAt(eights, bar, 32, lineup).who);
  assert.deepEqual(who, ["piano", "sax", "bass", "piano", "sax", "bass", "piano"]);
  assert.equal(runs.cycle(eights, 32, lineup).bars, 96);
  assert.equal(runs.turnAt(eights, 100, 32, lineup).start, 96);
});

test("trading opens the way it was left, and other songs keep theirs", () => {
  const storage = memory();
  const store = runs.createStore(storage);
  store.put("a", ready("trade"));
  const eights = { ...ready("trade"), parts: [{ kind: "trade", bars: 8, who: "bass", times: 1 }] };
  store.put("b", eights);
  assert.equal(runs.createStore(storage).find("trade").parts[0].bars, 8);
  assert.equal(store.current("a").parts[0].bars, 4);
});

test("a plan lent for the tour never replaces anyone's own", () => {
  const store = runs.createStore(memory());
  store.put("a", ready("full"));
  store.lend(ready("trade"));
  assert.equal(store.current("a").id, "trade");
  store.put("a", ready("comp"));
  assert.equal(store.current("b").id, "comp");
  store.lend(null);
  assert.deepEqual([store.current("a").id, store.current("b").id], ["full", "full"]);
});
