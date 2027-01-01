const assert = require("node:assert/strict");
const test = require("node:test");
const { describe, createMatcher, createEar, NEEDS } = require("../kit.js");

const rate = 48000;
let seed = 1;
const noise = () => { seed = (seed * 16807) % 2147483647; return (seed / 2147483647) * 2 - 1; };
// Three made-up sounds: a low thump, a mid thump with a rattle, and a long hiss.
const sounds = {
  kick: (at) => Math.sin(2 * Math.PI * 60 * at) * Math.exp(-20 * at) + noise() * 0.05 * Math.exp(-200 * at),
  snare: (at) => Math.sin(2 * Math.PI * 190 * at) * Math.exp(-25 * at) + noise() * 0.3 * Math.exp(-40 * at),
  ride: (() => { let old = 0; return (at) => { const value = noise(); const high = value - old; old = value; return high * 0.8 * Math.exp(-2 * at); }; })()
};
// hits: [[start, name, loudness]]
function play(hits) {
  const sound = new Float32Array(2 * rate).map(() => noise() * 0.0003);
  hits.forEach(([start, name, loud]) => { for (let i = 0; i + start * rate < sound.length; i += 1) sound[Math.round(start * rate) + i] += loud * sounds[name](i / rate); });
  return (at) => describe((i) => sound[i] || 0, Math.round(at * rate), rate);
}
const examples = Object.fromEntries(Object.keys(sounds).map((name) => [name, [0.8, 0.3].map((loud) => play([[0.5, name, loud]])(0.5).print)]));
const match = createMatcher(examples, (name) => name === "ride");

test("each drum is named, loud or soft", () => {
  Object.keys(sounds).forEach((name) => [0.9, 0.1].forEach((loud) => assert.equal(match(play([[0.5, name, loud]])(0.5)).drum, name)));
});
test("a snare is still a snare while the ride rings", () => {
  assert.equal(match(play([[0.3, "ride", 0.8], [0.6, "snare", 0.5]])(0.6)).drum, "snare");
});
test("a cymbal is heard with a drum, and not when there isn't one", () => {
  assert.deepEqual(match(play([[0.5, "kick", 0.8], [0.5, "ride", 0.5]])(0.5)), { drum: "kick", also: "ride" });
  assert.deepEqual(match(play([[0.5, "kick", 0.8]])(0.5)), { drum: "kick", also: null });
});
test("nothing learned, nothing named", () => assert.equal(createMatcher({}, () => false)(play([[0.5, "kick", 0.8]])(0.5)), null));

test("a hit is named once enough sound has followed it", () => {
  const ear = createEar(rate);
  const sound = new Float32Array(rate);
  for (let i = 0; i < rate / 2; i += 1) sound[rate / 2 + i] = 0.8 * sounds.kick(i / rate);
  let named = null;
  for (let at = 0; at < rate; at += 480) {
    ear.sound(sound.subarray(at, at + 480), 7 + at / rate);
    if (at === rate / 2) ear.after(7.5, NEEDS, () => { named = { at: ear.now(), drum: match(ear.describe(ear.sampleOf(7.5))).drum }; });
  }
  assert.equal(named.drum, "kick");
  assert.ok(named.at > 7.5 + NEEDS && named.at < 7.6);
  assert.ok(ear.isFresh(ear.sampleOf(7.5)));
  assert.ok(!ear.isFresh(ear.sampleOf(7.7)), "still ringing");
});
