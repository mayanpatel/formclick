const assert = require("node:assert/strict");
const test = require("node:test");
const { buildDrums, chooseSample, describeBars } = require("../drumming.js");

const count = (beats, drum) => beats.flat().filter((hit) => hit.drum === drum).length;
const forms = { aaba: [8, 8, 8, 8], blues: [12], vamp: [8], odd: [16, 10, 3] };

test("every hit is playable: inside its beat, at a sane level, and never the same drum twice at once", () => {
  Object.values(forms).forEach((form) => [2, 3, 4, 5, 6, 7].forEach((meter) => ["ballad", "medium", "fast"].forEach((feel) => [[false, false], [true, false], [false, true], [true, true]].forEach(([even, brushes]) => {
    for (let chorus = 1; chorus <= 6; chorus += 1) {
      const beats = buildDrums(form, meter, chorus, { feel, even, brushes });
      assert.equal(beats.length, form.reduce((a, b) => a + b) * meter);
      beats.forEach((hits) => {
        hits.forEach((hit) => {
          assert.ok(hit.at >= 0 && hit.at < 1, `${hit.drum} at ${hit.at}`);
          assert.ok(hit.velocity >= 0.1 && hit.velocity <= 1);
        });
        const keys = hits.map((hit) => `${hit.drum}${hit.at.toFixed(2)}`);
        assert.equal(new Set(keys).size, keys.length);
        // Two hands: at most two sticks land together.
        const places = {};
        hits.filter((hit) => !["kick", "pedal"].includes(hit.drum)).forEach((hit) => { places[hit.at.toFixed(2)] = (places[hit.at.toFixed(2)] || 0) + 1; });
        Object.values(places).forEach((hands) => assert.ok(hands <= 2));
      });
    }
  }))));
});

test("the same chorus always plays the same part, and the next one differs", () => {
  assert.deepEqual(buildDrums([8, 8], 4, 2), buildDrums([8, 8], 4, 2));
  assert.notDeepEqual(buildDrums([8, 8], 4, 2), buildDrums([8, 8], 4, 3));
});

test("swing keeps the hi-hat foot on 2 and 4 in every bar", () => {
  buildDrums(forms.aaba, 4, 3).forEach((hits, beat) => {
    assert.equal(hits.some((hit) => hit.drum === "pedal"), beat % 2 === 1);
  });
});

test("the crash marks only the top of the form, and fills only end phrases", () => {
  for (let chorus = 1; chorus <= 12; chorus += 1) {
    const beats = buildDrums(forms.aaba, 4, chorus);
    assert.equal(count(beats, "crash"), 1);
    assert.ok(beats[0].some((hit) => hit.drum === "crash"));
    beats.forEach((hits, beat) => {
      const bar = Math.floor(beat / 4);
      if (hits.some((hit) => ["htom", "ltom", "buzz"].includes(hit.drum))) assert.equal(bar % 8, 7);
    });
  }
});

test("phrases follow the sections", () => {
  assert.deepEqual(describeBars([12]).map((bar) => bar.ends).filter(Boolean), ["phrase", "chorus"]);
  assert.deepEqual(describeBars([8, 8]).map((bar, i) => bar.ends && i).filter(Boolean), [7, 15]);
});

test("straight tunes use the closed hi-hat and rim click, not the ride", () => {
  const beats = buildDrums([8, 8], 4, 1, { even: true });
  assert.equal(count(beats, "ride"), 0);
  assert.ok(count(beats, "hat") > 60 && count(beats, "cross") > 20);
});

test("louder hits never come out quieter", () => {
  const samples = [{ v: 0.3, gain: 0.04 }, { v: 0.3, gain: 0.05 }, { v: 0.6, gain: 0.16 }, { v: 0.95, gain: 0.34 }];
  let previous = 0;
  for (let velocity = 0.1; velocity <= 1; velocity += 0.02) {
    const { gain, index } = chooseSample(samples, velocity, () => 0.5);
    assert.ok(gain >= previous && samples[index]);
    previous = gain;
  }
  assert.notEqual(chooseSample(samples, 0.3, () => 0, 0).index, 0);
});

test("brushes keep the time on the snare, with a sweep under every bar and no stick cymbals", () => {
  ["ballad", "medium", "fast"].forEach((feel) => [false, true].forEach((even) => {
    const beats = buildDrums(forms.aaba, 4, 2, { feel, even, brushes: true });
    ["ride", "hat", "cross", "buzz"].forEach((drum) => assert.equal(count(beats, drum), 0));
    for (let bar = 0; bar < 31; bar += 1) assert.ok(count(beats.slice(bar * 4, bar * 4 + 4), "stir") >= 1, `bar ${bar + 1}`);
    beats.flat().forEach((hit) => {
      assert.ok(!("time" in hit));
      if (hit.drum === "stir") assert.ok(hit.length > 0 && hit.length <= 2);
    });
  }));
});
