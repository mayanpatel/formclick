const assert = require("node:assert/strict");
const test = require("node:test");
const Band = require("../experiments/reactive-band/band.js");
const Example = require("../experiments/reactive-band/example.js");
const Following = require("../experiments/reactive-band/following.js");

const chart = ["G7", "C7", "G7", "G7", "C7", "C7", "G7", "G7", "D7", "C7", "G7", "D7"];
const plan = { levels: [0.2, 0.5, 0.9, 0.6], trade: true };
const perform = (youAt, follow = 1) => {
  const conductor = Band.createConductor();
  const band = Band.createBand({ chart, seed: 3, bpm: 120 });
  return Array.from({ length: 49 }, (_, bar) => {
    const role = Band.roleAt(plan, bar);
    const call = conductor.next(plan, bar, bar && Band.roleAt(plan, bar - 1) === "you" ? youAt(bar - 1) : null, follow);
    return { role, call, ...band.bar(bar, call, { role, ahead: Band.planAt(plan, bar + 1) }) };
  });
};
const playing = (energy) => () => ({ energy, busy: energy, rest: false, gap: false });

test("the plan builds over four bars, trades fours and ends", () => {
  assert.equal(Band.planAt(plan, 0), 0.2);
  assert.ok(Band.planAt(plan, 10) > Band.planAt(plan, 9));
  assert.equal(Band.planAt(plan, 24), 0.9);
  assert.equal(Band.planAt(plan, 35), 0.9); // a drop waits for the top of the form
  assert.deepEqual([39, 40, 43, 44, 48, 49].map((bar) => Band.roleAt(plan, bar)), ["you", "drums", "drums", "you", "end", null]);
});

test("playing harder than the plan lifts the band, and playing softer brings it down", () => {
  const plain = perform(() => null);
  const hard = perform(playing(0.95));
  const soft = perform(playing(0.15));
  assert.ok(hard[1].call.energy > plain[1].call.energy + 0.1); // one bar later
  assert.ok(hard[6].call.energy > plain[6].call.energy + 0.3);
  assert.ok(soft[30].call.energy < plain[30].call.energy - 0.3);
  assert.ok(soft[30].call.energy > soft[2].call.energy); // the plan still sets the direction
  perform(playing(0.95), 0).forEach(({ call }) => assert.ok(Math.abs(call.energy - call.planned) < 1e-9));
});

test("the piano fills only a real gap, with a short phrase that finishes inside the bar", () => {
  const filler = Band.createFiller({ chart, seed: 7, bpm: 120 });
  assert.equal(filler.at(4, 1, { silent: 2, energy: 0.5 }), null); // only a breath
  assert.equal(filler.at(4, 3, { silent: 4, energy: 0.5 }), null); // too near the next bar
  const phrase = filler.at(5, 1, { silent: 3.5, energy: 0.5 });
  assert.ok(phrase.length >= 3 && phrase.length <= 5);
  phrase.forEach(({ at, velocity }) => assert.ok(at >= 1 && at < 3 && velocity < 0.9));
  assert.equal(filler.at(6, 0, { silent: 6, energy: 0.5 }), null); // it doesn't go on and on
});

test("the piano plays less while the soloist is busy", () => {
  const count = (busy) => { const band = Band.createBand({ chart, seed: 3, bpm: 120 }); let notes = 0; for (let bar = 24; bar < 35; bar += 1) notes += band.bar(bar, { energy: 0.92, busy, space: false }).events.filter(({ kind }) => kind === "piano").reduce((sum, event) => sum + event.notes.length, 0); return notes; };
  assert.ok(count(0.85) < count(0.2) * 0.6);
});

test("everything played can be played", () => {
  const bars = perform((bar) => (bar % 4 === 2 ? { energy: 0, busy: 0, rest: true, gap: true } : playing(0.6)()));
  bars.forEach(({ events, role }) => events.forEach((event) => {
    assert.ok(event.at >= 0 && event.at < (role === "drums" ? 16 : 4) + 0.01);
    assert.ok(event.velocity > 0 && event.velocity <= 1);
    if (event.kind === "bass") assert.ok(event.notes[0] >= 28 && event.notes[0] <= 52);
  }));
});

test("the example solo is the same every time", () => {
  const make = () => { const sax = Example.createExample({ chart, seed: 7, bpm: 120, plan, ...Band }); return Array.from({ length: 48 }, (_, bar) => sax.bar(bar)); };
  assert.deepEqual(make(), make());
});

test("the listener hears the player and not the band coming back through the microphone", () => {
  const rate = 48000;
  const late = Math.round(rate * 0.05);
  let seed = 9;
  const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const length = rate * 12;
  const band = new Float32Array(length);
  const player = new Float32Array(length);
  const strike = (into, at, hz, loud) => { for (let i = 0; i < rate * 0.35; i += 1) if (at + i < length) into[at + i] += loud * Math.exp(-i / (rate * 0.04)) * (Math.sin((2 * Math.PI * hz * i) / rate) + (i < 400 ? random() - 0.5 : 0)); };
  // As dense as the real intro: a low note on each beat, with something higher on every half-beat.
  for (let half = 4; half < 48; half += 1) { strike(band, Math.round(half * rate * 0.25), [440, 1200, 2600][half % 3], 0.2); if (half % 2 === 0) strike(band, Math.round(half * rate * 0.25), 98, 0.3); }
  for (let note = 0; note < 8; note += 1) strike(player, Math.round((8.12 + note * 0.25) * rate), 300 + note * 40, 0.15);
  const follower = Following.createFollower({ rate });
  let learned = false;
  for (let at = 0; at + 1024 <= length; at += 1024) {
    if (!learned && at > rate * 6) { follower.learn(); learned = true; }
    const mic = Float32Array.from({ length: 1024 }, (_, i) => player[at + i] + (at + i >= late ? band[at + i - late] * 0.4 : 0) + (random() - 0.5) * 0.001);
    follower.push(mic, band.slice(at, at + 1024), at / rate);
  }
  assert.ok(Math.abs(follower.lag - 0.05) < 0.02);
  const busy = follower.bar(8, 10.1, 0.5);
  assert.ok(busy.notes >= 7 && busy.notes <= 9, `${busy.notes} notes`);
  assert.equal(follower.bar(6.1, 8, 0.5).rest, true);
  assert.equal(follower.bar(10.6, 12, 0.5).rest, true);
});

test("a take keeps the band and the soloist separable, lined up, and logged", () => {
  const Takes = require("../experiments/reactive-band/takes.js");
  const rate = 1000;
  const take = Takes.create({ rate, about: { title: "Take", made: "", soloist: "You", key: "G", tempo: 120, plan, followingName: "the plan" } });
  const block = (at, mic, out) => take.add({ time: 5 + at / rate, mic: new Float32Array(100).fill(mic), out: new Float32Array(100).fill(out) });
  block(0, 0, 0.5); block(100, 0.25, 0); block(300, 0, 0.5); // one block went missing
  take.bars.push({ at: 5.1, bar: 0, name: "Chorus 1, bar 1", role: "you", version: "after", chord: "G7", heard: null, planned: 0.2, bend: 0, energy: 0.2, why: "", doing: {}, played: [] });
  const { left, right, log } = take.finish({ late: 0.1, live: true });
  const apart = (i) => [(0.75 * left[i] - 0.45 * right[i]) / 0.36, (0.75 * right[i] - 0.45 * left[i]) / 0.36 / log.audio.soloGain].map((value) => Math.round((value / 32767) * 100) / 100 || 0);
  assert.equal(left.length, 400);
  assert.deepEqual([50, 250, 350].map(apart), [[0.5, 0.25], [0, 0], [0.5, 0]]); // the microphone's delay has been taken out
  assert.equal(log.bars[0].seconds, 0.1);
  assert.equal(JSON.parse(Takes.write(log).split("===== DATA =====")[1]).version, "after");
});
