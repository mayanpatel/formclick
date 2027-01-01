const test = require("node:test");
const assert = require("node:assert/strict");
const T = require("../experiments/rhythm-trainer/timing.js");

const clicks = [0, 0.47, 1, 1.61, 2.05, 2.63, 3.13, 3.8];
const table = (id) => T.TABLE.find((item) => item.id === id);
const rudiment = (id) => T.RUDIMENTS.find((item) => item.id === id);
const play = (plan, spb, offOf) => plan.targets.map((note, i) => ({ time: note.beat * spb + offOf(note, i) / 1000, db: -10 }));
const reportOf = (plan, spb, hits) => { const { off, extra } = T.place(plan.targets, plan.levels, hits, spb); return T.report(plan, off, extra); };

test("the table runs from one to seven notes a beat, and every rudiment fits its bar", () => {
  const plan = T.plan(T.TABLE, 2);
  assert.equal(plan.beats, 56);
  assert.equal(plan.targets.length, 8 * (1 + 2 + 3 + 4 + 5 + 6 + 7));
  T.RUDIMENTS.forEach((item) => assert.equal((item.n * 4) % item.pat.length, 0, item.name));
});

test("finds the sound delay, even when it's longer than the gap between clicks and some are missed", () => {
  for (const delay of [0.012, 0.14, 0.55]) {
    const onsets = clicks.filter((_, i) => i !== 2).map((click, i) => ({ time: click + delay + (i % 2 ? 0.001 : -0.001), db: -30 }));
    onsets.push({ time: 0.9, db: -50 }, { time: 2.2, db: -45 });
    assert.ok(Math.abs(T.findDelay(clicks, onsets).delay - delay) < 0.002);
  }
});

test("doesn't make up a delay from noise or silence", () => {
  assert.equal(T.findDelay(clicks, []), null);
  assert.equal(T.findDelay(clicks, [0.3, 0.8, 1.9, 2.4, 3.4, 4].map((time) => ({ time, db: -40 }))), null);
});

test("knows its own click from a real hit", () => {
  const count = [-2, -1.5, -1, -0.5];
  const leak = T.clickLeak(count, count.map((time) => ({ time: time + 0.001, db: -35 })));
  assert.equal(leak, -35);
  assert.equal(T.clickLeak(count, [{ time: -1.45, db: -20 }]), null);
  assert.ok(T.isLeak({ time: 1.001, db: -34 }, 0.5, leak));
  assert.ok(!T.isLeak({ time: 1.001, db: -12 }, 0.5, leak), "a louder hit on the beat counts");
  assert.ok(!T.isLeak({ time: 1.02, db: -35 }, 0.5, leak), "a soft hit off the click counts");
  assert.ok(!T.isLeak({ time: 1, db: -35 }, 0.5, null), "on headphones nothing is thrown away");
});

test("one hit counts for one note, and the rest are missed or extra", () => {
  const plan = T.plan([table("2")], 1), hits = play(plan, 0.8, () => -12);
  hits.splice(3, 1);
  hits.push({ time: 0.42, db: -10 });
  const { off, extra } = T.place(plan.targets, plan.levels, hits, 0.8);
  assert.equal(off[3], null);
  assert.equal(Math.round(off[1]), -12);
  assert.equal(extra, 1);
});

test("the report names what's rushed and dragged", () => {
  const plan = T.plan(T.TABLE, 1);
  const lean = { 5: -20, 7: -24, 3: 18 };
  const report = reportOf(plan, 60 / 70, play(plan, 60 / 70, (note, i) => (lean[plan.levels[note.level].item.id] || 0) + (i % 2 ? 4 : -4)));
  assert.equal(report.title, "You rush the fives and sevens, and drag the triplets");
  assert.equal(report.missed, 0);
});

test("the report finds the early second note of a double", () => {
  const plan = T.plan([rudiment("para")], 4);
  const report = reportOf(plan, 60 / 70, play(plan, 60 / 70, ({ step }) => ([3, 7].includes(step) ? -24 : 1)));
  assert.equal(report.title, "The second note of each double comes early");
  assert.deepEqual(report.rows.map(({ lean }) => lean), [0, 0, 0, -1, 0, 0, 0, -1]);
});

test("even, uneven and barely heard playing are told apart", () => {
  const plan = T.plan([table("4")], 4), spb = 60 / 70;
  assert.equal(reportOf(plan, spb, play(plan, spb, () => 2)).title, "Steady all the way through");
  assert.equal(reportOf(plan, spb, play(plan, spb, (note) => (note.bar % 2 ? 35 : -35))).title, "Centred on the click, but uneven");
  assert.match(reportOf(plan, spb, play(plan, spb, () => 2).slice(0, 10)).title, /^I only heard 10 of 64/);
});

test("stopping early only counts the notes that had gone by", () => {
  const plan = T.plan([table("4")], 4), { off, extra } = T.place(plan.targets, plan.levels, play(plan, 0.8, () => 0).slice(0, 20), 0.8);
  const report = T.report(plan, off, extra, 20);
  assert.equal(report.total, 20);
  assert.equal(report.missed, 0);
});
