// Works out how busy and how loud you're playing, even with the band coming out of the speakers.
// It's given two sounds at once: the microphone, and exactly what the band is sending out. During the band's intro it learns how much of
// the band reaches the microphone, pitch range by pitch range, and how late. After that it takes the band away and measures what's left.
(function attachFollowing(root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.FormClickFollowing = api;
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
  const clamp = (value, low = 0, high = 1) => Math.min(high, Math.max(low, value));

  // How a bar felt, from the notes in it. notes: { time, db }. usual: how loud you normally are, in dB.
  function describe(notes, from, to, beat, usual) {
    const seconds = to - from;
    const inside = notes.filter(({ time }) => time >= from && time < to);
    const last = inside.at(-1);
    const gap = !last || (inside.length < 5 && to - last.time > beat * 1.9); // a few notes, then the last half of the bar left open
    if (!inside.length) return { energy: 0, busy: 0, loud: 0, notes: 0, rest: true, gap };
    // Eighth notes at a medium tempo are busy. So are fewer notes at a fast one, and triplets at a slow one.
    const busy = clamp(((inside.length / seconds) / 5.2) * 0.6 + ((inside.length * beat) / seconds / 2.4) * 0.4);
    const levels = inside.map(({ db }) => db).sort((a, b) => a - b);
    const loud = usual === null ? 0.5 : clamp(0.5 + (levels[Math.floor(levels.length * 0.6)] - usual) / 18);
    return { energy: clamp(busy * 0.6 + loud * 0.4), busy, loud, notes: inside.length, rest: false, gap };
  }

  function createFollower({ rate }) {
    const size = rate > 60000 ? 2048 : 1024;
    const hop = size / 2;
    const half = size / 2;
    const step = hop / rate; // seconds
    const shape = Float32Array.from({ length: size }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / size));
    const swap = new Uint16Array(size);
    for (let i = 1; i < size; i += 1) swap[i] = (swap[i >> 1] >> 1) | (i & 1 ? half : 0);
    const cos = Float32Array.from({ length: half }, (_, i) => Math.cos((2 * Math.PI * i) / size));
    const sin = Float32Array.from({ length: half }, (_, i) => -Math.sin((2 * Math.PI * i) / size));
    const edges = [];
    for (let hz = 90; hz < 9000; hz *= 1.26) { const bin = Math.round((hz * size) / rate); if (bin > (edges.at(-1) ?? 1)) edges.push(bin); }
    const count = edges.length - 1;
    const re = new Float32Array(size);
    const im = new Float32Array(size);
    const LAGS = Math.ceil(0.36 / step);
    const KEEP = LAGS + 8;

    let mine = new Float32Array(size);
    let theirs = new Float32Array(size);
    let filled = 0;
    let endsAt = 0;
    let frame = 0;
    const band = []; // recent power of the band's own sound
    const tail = new Float32Array(count); // the band as it should be reaching the microphone, echo included
    const gain = new Float32Array(count); // how much of it does
    const room = new Float32Array(count).fill(1e-10); // the room with nobody playing
    let learning = [];
    let quiet = [];
    let lag = Math.round(0.06 / step);
    let heard = 0; // how clearly the band can be heard, 0 to 1
    let ready = false;
    let old = [];
    let novelty = [0, 0, 0];
    let recent = [];
    let lastAt = -1;
    let usual = null;
    let level = 0;
    let notes = [];
    let drift = [];
    let dbs = [-120, -120, -120];

    // Both sounds come out of one transform.
    function powers() {
      for (let i = 0; i < size; i += 1) { re[swap[i]] = mine[i] * shape[i]; im[swap[i]] = theirs[i] * shape[i]; }
      for (let span = 1; span < size; span *= 2) {
        const jump = half / span;
        for (let start = 0; start < size; start += span * 2) {
          for (let k = 0; k < span; k += 1) {
            const a = start + k;
            const b = a + span;
            const x = re[b] * cos[k * jump] - im[b] * sin[k * jump];
            const y = re[b] * sin[k * jump] + im[b] * cos[k * jump];
            re[b] = re[a] - x; im[b] = im[a] - y; re[a] += x; im[a] += y;
          }
        }
      }
      const mic = new Float32Array(count);
      const out = new Float32Array(count);
      for (let b = 0; b < count; b += 1) {
        for (let i = edges[b]; i < edges[b + 1]; i += 1) {
          const j = size - i;
          mic[b] += (re[i] + re[j]) ** 2 + (im[i] - im[j]) ** 2;
          out[b] += (im[i] + im[j]) ** 2 + (re[j] - re[i]) ** 2;
        }
        const scale = 1 / (half * half * (edges[b + 1] - edges[b]));
        mic[b] = mic[b] * scale + 1e-13;
        out[b] = out[b] * scale + 1e-13;
      }
      return { mic, out };
    }
    const reach = (at) => { // the band's power a little while ago, allowing a frame either side
      const most = new Float32Array(count);
      for (let near = -1; near <= 1; near += 1) { const one = band[band.length - 1 - Math.max(0, at + near)]; if (one) for (let b = 0; b < count; b += 1) most[b] = Math.max(most[b], one[b]); }
      return most;
    };
    const middle = (list, share = 0.5) => { const sorted = [...list].sort((a, b) => a - b); return sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * share))]; };

    function analyse(time) {
      const { mic, out } = powers();
      band.push(out);
      if (band.length > KEEP) band.shift();
      frame += 1;
      if (!ready) {
        const loud = out.reduce((sum, value) => sum + value, 0);
        if (loud < 1e-9) quiet.push(mic); else learning.push({ mic, out });
        if (quiet.length > 200) quiet.shift();
        level = 0;
        return;
      }
      const arriving = reach(lag);
      let left = 0;
      let rise = 0;
      const now = new Float32Array(count);
      const ratios = [];
      for (let b = 0; b < count; b += 1) {
        tail[b] = Math.max(arriving[b], tail[b] * 0.82);
        const leak = tail[b] * gain[b];
        if (leak > room[b] * 4) ratios.push(mic[b] / leak);
        // What the band can't explain, with a margin, because rooms aren't tidy.
        const mineOnly = Math.max(0, mic[b] - leak * 2.2 - room[b] * 2.5);
        left += mineOnly;
        now[b] = Math.log10(1 + mineOnly / (room[b] * 6 + leak * 0.8 + 2e-9));
        const past = Math.max(old[0]?.[b] ?? 0, old[0]?.[b - 1] ?? 0, old[0]?.[b + 1] ?? 0, (old[1]?.[b] ?? 0) * 0.9);
        rise += Math.max(0, now[b] - past);
      }
      old = [old[1], now].filter(Boolean);
      // Someone turned the volume: then even the quietest moments stop matching what was learned.
      if (ratios.length > count / 3) drift.push(middle(ratios, 0.35));
      if (drift.length * step > 6) {
        const change = middle(drift, 0.2) / 0.3;
        if (change > 2.5 || change < 0.3) for (let b = 0; b < count; b += 1) gain[b] *= clamp(change, 0.1, 4);
        drift = [];
      }
      rise /= count;
      const db = 10 * Math.log10(left + 1e-12);
      dbs = [dbs[1], dbs[2], db];
      level = level * 0.7 + clamp((db + 75) / 50) * 0.3;
      novelty = [novelty[1], novelty[2], rise];
      recent.push(rise);
      if (recent.length > 40) recent.shift();
      const line = 0.07 + middle(recent) * 1.5;
      if (novelty[1] > line && novelty[1] >= novelty[0] && novelty[1] > novelty[2] && time - step - lastAt > 0.085) {
        lastAt = time - step;
        notes.push({ time: lastAt, db: Math.max(...dbs) });
        if (notes.length > 600) notes = notes.slice(-400);
      }
    }

    // The intro is over: how much of the band got in, and how late?
    function learn() {
      const total = ({ length }) => length;
      if (quiet.length > 4) for (let b = 0; b < count; b += 1) room[b] = Math.max(1e-11, middle(quiet.map((one) => one[b])));
      if (total(learning) > 40) {
        // Line up the jumps in loudness of both sounds.
        const jumps = (key) => learning.map((one, i) => { let sum = 0; if (i) for (let b = 0; b < count; b += 1) sum += Math.max(0, Math.log10(one[key][b] + 1e-9) - Math.log10(learning[i - 1][key][b] + 1e-9)); return sum; });
        const centred = (list) => { const mean = list.reduce((a, b) => a + b, 0) / list.length; return list.map((value) => value - mean); };
        const x = centred(jumps("mic"));
        const y = centred(jumps("out"));
        const scores = [];
        for (let at = 0; at < LAGS; at += 1) {
          let cross = 0;
          let xx = 0;
          let yy = 0;
          for (let i = at; i < x.length; i += 1) { cross += x[i] * y[i - at]; xx += x[i] * x[i]; yy += y[i - at] * y[i - at]; }
          scores.push(cross / Math.sqrt(xx * yy + 1e-12));
        }
        // Steady playing lines up again a beat or half a beat later, so take the earliest good match.
        const top = Math.max(...scores);
        const first = scores.findIndex((score, at) => score > top * 0.85 && score >= (scores[at + 1] ?? -1));
        const best = { score: Math.max(0, top), at: Math.max(0, first) };
        heard = best.score;
        if (heard > 0.25) lag = best.at;
        const ratios = Array.from({ length: count }, () => []);
        const run = new Float32Array(count);
        learning.forEach((one, i) => {
          for (let b = 0; b < count; b += 1) {
            let most = 0;
            for (let near = -1; near <= 1; near += 1) most = Math.max(most, learning[i - Math.max(0, lag + near)]?.out[b] ?? 0);
            run[b] = Math.max(most, run[b] * 0.82);
            if (i > lag + 2 && run[b] > 1e-10) ratios[b].push([run[b], Math.max(0, one.mic[b] - room[b]) / run[b]]);
          }
        });
        ratios.forEach((list, b) => {
          if (!list.length) return;
          const line = middle(list.map(([power]) => power), 0.6); // judged where the band is loud, not where it's only room noise
          gain[b] = middle(list.filter(([power]) => power >= line).map(([, ratio]) => ratio), 0.96);
        });
        // One odd range is smoothed by its neighbours.
        const raw = Float32Array.from(gain);
        for (let b = 0; b < count; b += 1) gain[b] = Math.max(raw[b], Math.min(raw[b - 1] ?? raw[b], raw[b + 1] ?? raw[b]));
      }
      learning = [];
      quiet = [];
      ready = true;
    }

    return {
      // Blocks of the same length from the same moment. time is when they began.
      push(mic, out, time) {
        if (filled && Math.abs(time - (endsAt + 0)) > 0.03) filled = 0;
        for (let i = 0; i < mic.length; i += 1) {
          mine[filled] = mic[i] || 0;
          theirs[filled] = out?.[i] || 0;
          filled += 1;
          if (filled === size) {
            analyse(time + (i + 1 - half) / rate);
            mine.copyWithin(0, hop);
            theirs.copyWithin(0, hop);
            filled = hop;
          }
        }
        endsAt = time + mic.length / rate;
      },
      learn,
      get heard() { return heard; },
      get lag() { return lag * step; },
      get level() { return ready ? level : 0; },
      notes: () => notes,
      bar(from, to, beat) {
        // Anything far quieter than your playing is a scrap of the band, not you.
        const real = notes.filter(({ db }) => db > -78 && (usual === null || db > usual - 22));
        const you = describe(real, from, to, beat, usual);
        if (you.notes > 1) { // your usual loudness settles quickly, then moves slowly
          const loud = middle(real.filter(({ time }) => time >= from && time < to).map(({ db }) => db), 0.6);
          usual = usual === null ? loud : usual + (loud - usual) * (loud > usual + 10 ? 0.7 : 0.1);
        }
        return you;
      }
    };
  }
  return { describe, createFollower };
});
