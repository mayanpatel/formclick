// Learns the sound of each drum from a few example hits, then names new hits by the closest match.
// Classic script, no dependencies. Defines globalThis.FormClickKit (and module.exports in Node).
(function (root) {
  "use strict";
  const BANDS = 32, LOW = 40, HIGH = 16000, SIZE = 4096;
  const SPAN = 0.03, STARTS = [0, 0.02, 0.04]; // three overlapping looks at the first 70 ms
  const NEEDS = 0.075; // seconds of sound needed after a hit before it can be named
  const FLOOR = 5; // anything 50 dB below the loudest band counts as silence

  const cosines = new Float64Array(SIZE / 2), sines = new Float64Array(SIZE / 2), swap = new Uint16Array(SIZE);
  for (let i = 0; i < SIZE / 2; i++) { cosines[i] = Math.cos((2 * Math.PI * i) / SIZE); sines[i] = -Math.sin((2 * Math.PI * i) / SIZE); }
  for (let i = 1; i < SIZE; i++) swap[i] = (swap[i >> 1] >> 1) | (i & 1 ? SIZE / 2 : 0);
  const re = new Float64Array(SIZE), im = new Float64Array(SIZE);

  // The strength of each band in a slice of sound.
  function bandsOf(read, from, length, rate) {
    re.fill(0); im.fill(0);
    for (let i = 0; i < length; i++) re[swap[i]] = read(from + i) * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / length));
    for (let half = 1; half < SIZE; half *= 2) {
      const step = SIZE / 2 / half;
      for (let start = 0; start < SIZE; start += half * 2) {
        for (let k = 0; k < half; k++) {
          const a = start + k, b = a + half, c = cosines[k * step], s = sines[k * step];
          const x = re[b] * c - im[b] * s, y = re[b] * s + im[b] * c;
          re[b] = re[a] - x; im[b] = im[a] - y; re[a] += x; im[a] += y;
        }
      }
    }
    const out = new Float64Array(BANDS);
    for (let band = 0; band < BANDS; band++) {
      const top = LOW * Math.pow(HIGH / LOW, (band + 1) / BANDS), bottom = Math.min(LOW * Math.pow(HIGH / LOW, band / BANDS), top - rate / SIZE);
      const first = Math.ceil((bottom * SIZE) / rate), last = Math.min(SIZE / 2 - 1, Math.max(first, Math.ceil((top * SIZE) / rate) - 1));
      let sum = 0;
      for (let k = first; k <= last; k++) sum += re[k] * re[k] + im[k] * im[k];
      out[band] = sum / (last - first + 1) / length;
    }
    return out;
  }

  // What a hit sounds like, whatever its loudness. What was already ringing is taken away first.
  // read(i) gives sample i, and "at" is the sample where the hit starts.
  // print: the strength of each band. limit: in bands where the ringing drowned the hit, the most it could have been, otherwise null.
  function describe(read, at, rate) {
    const length = Math.round(SPAN * rate);
    const before = bandsOf(read, at - Math.round(0.035 * rate), length, rate);
    const looks = STARTS.map(function (start) { return bandsOf(read, at + Math.round((start - 0.002) * rate), length, rate); });
    let most = 1e-20;
    looks.forEach(function (look) { for (let b = 0; b < BANDS; b++) { look[b] = Math.max(0, look[b] - before[b]); most = Math.max(most, look[b]); } });
    const small = Math.pow(10, -FLOOR), print = [], limit = [];
    looks.forEach(function (look) {
      for (let b = 0; b < BANDS; b++) {
        print.push(Math.log10(look[b] / most + small));
        limit.push(look[b] < before[b] * 0.5 ? Math.log10((before[b] * 1.5) / most + small) : null);
      }
    });
    return { print: print, limit: limit };
  }

  // How far a hit is from a sound given as band strengths.
  function apart(hit, sound) {
    const small = Math.pow(10, -FLOOR);
    let most = 0, sum = 0;
    for (let i = 0; i < sound.length; i++) most = Math.max(most, sound[i]);
    for (let i = 0; i < sound.length; i++) {
      const value = Math.log10(sound[i] / most + small);
      const miss = hit.limit[i] === null ? value - hit.print[i] : Math.max(0, value - hit.limit[i]);
      sum += miss * miss;
    }
    return Math.sqrt(sum / sound.length);
  }

  // examples: { snare: [print, print], ... }. A drum can have a second set, such as "ride:time", which counts as the same drum.
  // isCymbal says which drums are cymbals, because a cymbal can be hit together with a drum.
  // The matcher returns { drum, also }, where "also" is a cymbal heard at the same moment, or null if nothing has been learned.
  function createMatcher(examples, isCymbal) {
    const nameOf = function (key) { return key.split(":")[0]; };
    const sounds = Object.keys(examples).filter(function (key) { return examples[key].length; }).map(function (key) {
      const sets = examples[key];
      return { drum: nameOf(key), cymbal: isCymbal(nameOf(key)), bands: sets[0].map(function (_, i) { return Math.pow(10, sets.reduce(function (sum, each) { return sum + each[i]; }, 0) / sets.length); }) };
    });
    const mixed = new Float64Array(BANDS * STARTS.length);
    return function (hit) {
      let best = null;
      sounds.forEach(function (sound) { const distance = apart(hit, sound.bands); if (!best || distance < best.distance) best = { sound: sound, distance: distance }; });
      if (!best) return null;
      const found = { drum: best.sound.drum, also: null };
      if (best.sound.cymbal) return found;
      let closest = best.distance - 0.05; // a second sound has to make it clearly closer
      sounds.forEach(function (sound) {
        if (!sound.cymbal) return;
        for (let db = -24; db <= 30; db += 3) {
          const share = Math.pow(10, db / 10);
          for (let i = 0; i < mixed.length; i++) mixed[i] = best.sound.bands[i] + share * sound.bands[i];
          const distance = apart(hit, mixed);
          if (distance < closest) { closest = distance; found.also = sound.drum; }
        }
      });
      return found;
    };
  }

  const api = { describe: describe, createMatcher: createMatcher, NEEDS: NEEDS };
  root.FormClickKit = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(globalThis);
