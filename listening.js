// Listens to the player: finds when notes are struck, how hard, and roughly how bright they are.
// Classic script, no dependencies. Defines globalThis.FormClickListening (and module.exports in Node).
(function (root) {
  "use strict";

  // Pure streaming detector. "pitch" follows notes as well as hits, and "voice" with it means they're sung.
  function createDetector(options) {
    const sampleRate = options.sampleRate;
    const onOnset = options.onOnset || function () {};
    const onAttack = options.quick && options.onAttack || function () {}; // something was struck, before its pitch is known
    const onEnd = options.onEnd || function () {}; // following pitch only: the note with this id has stopped
    const sensitivity = options.sensitivity || 1; // above 1 hears quieter notes, below 1 fewer false ones
    // "quick" names a pitch after 60 ms instead of 130, for when something else will check it.
    const settleTime = options.quick ? 0.06 : 0.13, pitchesNeeded = options.quick && !options.voice ? 5 : 10;
    const refractory = options.refractorySeconds || 0.045;

    // Window of about 21 ms, moved on in steps of about 5 ms.
    const size = Math.pow(2, Math.round(Math.log2(sampleRate * 0.0213)));
    const hop = Math.max(16, Math.round(sampleRate * 0.0053));
    const half = size / 2;
    const ringSize = size * 4;
    const minimumGate = 0.0004; // about -68 dBFS: quieter peaks than this are never notes

    const ring = new Float32Array(ringSize);
    const shape = new Float32Array(size);
    for (let i = 0; i < size; i++) shape[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / size);
    const re = new Float32Array(size), im = new Float32Array(size);
    const cosines = new Float32Array(half), sines = new Float32Array(half), swap = new Uint16Array(size);
    for (let i = 0; i < half; i++) {
      cosines[i] = Math.cos((2 * Math.PI * i) / size);
      sines[i] = -Math.sin((2 * Math.PI * i) / size);
    }
    for (let i = 0, bits = Math.log2(size); i < size; i++) {
      let r = 0;
      for (let b = 0; b < bits; b++) if (i & (1 << b)) r |= 1 << (bits - 1 - b);
      swap[i] = r;
    }

    // Bands about a third of an octave wide, never narrower than one bin.
    const edges = [1];
    const top = Math.min(half, Math.floor((16000 / sampleRate) * size));
    while (edges[edges.length - 1] < top) {
      const last = edges[edges.length - 1];
      edges.push(Math.min(top, Math.max(last + 1, Math.round(last * 1.26))));
    }
    const bands = edges.length - 1;
    const centre = new Float32Array(bands);
    for (let b = 0; b < bands; b++) centre[b] = ((edges[b] + edges[b + 1]) / 2) * (sampleRate / size);

    const history = 10; // frames of band values kept
    const logs = [], powers = [];
    for (let i = 0; i < history; i++) { logs.push(new Float32Array(bands)); powers.push(new Float32Array(bands)); }
    const floor = new Float32Array(bands);
    const smooth = new Float32Array(bands);
    const recent = new Float32Array(24); // about 125 ms of novelty values
    const sorted = new Float32Array(24);
    const hopSeconds = hop / sampleRate;
    const rise = Math.pow(10, (6 * hopSeconds) / 10); // the noise floor may rise 6 dB a second

    let written, sinceHop, frame, baseTime, baseIndex, lastTime, lastPeak, novelty, reference, warm, silent;

    function reset() {
      ring.fill(0); recent.fill(0); floor.fill(0); smooth.fill(0);
      for (let i = 0; i < history; i++) { logs[i].fill(0); powers[i].fill(0); }
      written = 0; sinceHop = 0; frame = 0; baseTime = 0; baseIndex = 0; lastTime = -Infinity; lastPeak = 0;
      novelty = [0, 0, 0];
      reference = 0.05;
      warm = 0; silent = false;
      thinned = 0; pile = 0; piled = 0; note = null; pending = []; quietFrames = 0; calm = [1, 1, 1, 1, 1, 1, 1, 0.001]; calmFrames = 0; struck = null; lastRms = 0;
      in1 = 0; in2 = 0; out1 = 0; out2 = 0;
    }

    function transform() {
      const start = written - size;
      for (let i = 0; i < size; i++) {
        re[swap[i]] = ring[(start + i + ringSize) % ringSize] * shape[i];
      }
      im.fill(0);
      for (let span = 1; span < size; span *= 2) {
        const step = half / span;
        for (let i = 0; i < size; i += span * 2) {
          for (let k = 0; k < span; k++) {
            const a = i + k, b = a + span, c = cosines[k * step], s = sines[k * step];
            const x = re[b] * c - im[b] * s, y = re[b] * s + im[b] * c;
            re[b] = re[a] - x; im[b] = im[a] - y;
            re[a] += x; im[a] += y;
          }
        }
      }
    }

    function median() {
      sorted.set(recent); sorted.sort();
      return sorted[12];
    }

    // Finds the start of the attack in the raw sound, to about a millisecond.
    // Returns seconds, and the loudest sample since then.
    function locate() {
      const step = Math.max(8, Math.round(sampleRate / 2000));
      const span = Math.min(written, size + hop * 4);
      const steps = Math.floor(span / step), start = written - steps * step;
      const envelope = [];
      let previous = ring[(start - 1 + ringSize) % ringSize];
      for (let n = 0; n < steps; n++) {
        let sum = 0;
        for (let i = 0; i < step; i++) {
          const x = ring[(start + n * step + i) % ringSize];
          const d = x - previous * 0.9; // lifts the attack above low ringing
          previous = x;
          sum += d * d + x * x * 0.1;
        }
        envelope.push(Math.sqrt(sum / step));
      }
      // The steepest climb marks the attack; walk from the quiet before it to the point it takes off.
      const look = 6;
      let best = look, bestClimb = -1;
      for (let n = look; n < steps - 2; n++) {
        let before = 0, after = 0;
        for (let i = 1; i <= look; i++) before += envelope[n - i];
        for (let i = 0; i < look; i++) after += envelope[Math.min(steps - 1, n + i)];
        const climb = (after - before) * after / (before + after + 1e-9);
        if (climb > bestClimb) { bestClimb = climb; best = n; }
      }
      // Hold each peak for 4 ms so the swing of a low note does not read as silence, then walk back
      // from the climb, up to 15 ms, to where the sound first left the quiet before it.
      const held = envelope.map(function (value, n) {
        for (let i = 1; i <= 8 && n - i >= 0; i++) value = Math.max(value, envelope[n - i]);
        return value;
      });
      const from = Math.max(0, best - 30);
      let quiet = Infinity, loud = 0;
      for (let n = from; n < best; n++) quiet = Math.min(quiet, held[n]);
      for (let i = 0; i < look; i++) loud = Math.max(loud, envelope[Math.min(steps - 1, best + i)]);
      const line = quiet + (loud - quiet) * 0.15;
      let at = best;
      while (at < Math.min(steps - 1, best + look) && held[at] <= line) at++;
      while (at > from && held[at - 1] > line) at--;
      let peak = 0;
      for (let i = start + at * step; i < written; i++) peak = Math.max(peak, Math.abs(ring[i % ringSize]));
      return { time: baseTime + (start + at * step - baseIndex) / sampleRate, peak: peak };
    }

    function colourOf(now, before) {
      let low = 0, mid = 0, high = 0;
      for (let b = 0; b < bands; b++) {
        const gain = Math.max(0, now[b] - before[b]) * centre[b]; // evens out the natural tilt towards the bass
        if (centre[b] < 200) low += gain; else if (centre[b] < 5000) mid += gain; else high += gain;
      }
      const total = low + mid + high + 1e-20;
      if (high / total > 0.42) return "high";
      if (low / total > 0.4) return "low";
      return "mid";
    }

    function analyse() {
      // Microphones often begin with pure digital silence. Learning that as the room's noise level
      // would make the room itself sound like notes, so wait for real sound.
      let loudest = 0;
      for (let i = 1; i <= hop; i++) loudest = Math.max(loudest, Math.abs(ring[(written - i) % ringSize]));
      if (loudest < 1e-6) { silent = true; return; }
      if (silent) { silent = false; warm = 0; frame = 0; recent.fill(0); novelty = [0, 0, 0]; }
      transform();
      const now = frame % history, old = (frame - 3 + history * 2) % history;
      let sum = 0;
      for (let b = 0; b < bands; b++) {
        let p = 0;
        for (let k = edges[b]; k < edges[b + 1]; k++) p += re[k] * re[k] + im[k] * im[k];
        p = p / (edges[b + 1] - edges[b]) / (half * half) + 1e-13;
        powers[now][b] = p;
        // The floor follows a smoothed power: down quickly, up slowly.
        smooth[b] = frame === 0 ? p : smooth[b] + (p - smooth[b]) * 0.12;
        if (warm < 8 || smooth[b] < floor[b]) floor[b] = smooth[b]; else floor[b] = Math.min(smooth[b], floor[b] * rise);
        logs[now][b] = Math.log10(1 + p / (floor[b] * 3));
      }
      for (let b = 0; b < bands; b++) {
        // Comparing with the neighbours too keeps vibrato and slides from counting as new notes.
        const o = logs[old];
        let past = Math.max(o[b], b ? o[b - 1] : 0, b < bands - 1 ? o[b + 1] : 0);
        // One swing of a very low note outlasts the window, so look further back there.
        if (centre[b] < 200) for (let i = 4; i < 9; i++) past = Math.max(past, logs[(frame - i + history * 2) % history][b]);
        if (logs[now][b] > past) sum += logs[now][b] - past;
      }
      sum /= bands;
      frame++;
      novelty[0] = novelty[1]; novelty[1] = novelty[2]; novelty[2] = sum;
      const threshold = median() * 1.6 + 0.08 / sensitivity;
      recent[frame % recent.length] = sum;
      if (warm < 8) { warm++; return; } // needs about 40 ms of sound first

      if (novelty[1] > threshold && novelty[1] >= novelty[0] && novelty[1] > novelty[2]) {
        const found = locate();
        // A pedal creaking just before a bass drum is far quieter than the hit, so it must not hide the hit.
        const tooSoon = found.time - lastTime < refractory;
        const swamps = tooSoon && !options.pitch && found.time - lastTime > 0.01 && found.peak > lastPeak * 4;
        if ((tooSoon && !swamps) || found.peak < minimumGate) return;
        lastTime = found.time; lastPeak = found.peak;
        if (options.pitch) { attack(found.time); return; }
        reference = Math.max(found.peak, reference * 0.995);
        const db = 20 * Math.log10(found.peak + 1e-9);
        const level = Math.max(0, Math.min(1, 1 + (db - 20 * Math.log10(reference)) / 40));
        onOnset({
          time: found.time,
          level: level,
          colour: colourOf(powers[now], powers[(frame - 4 + history * 2) % history]),
          db: db,
          replaces: swamps // the quiet sound just reported was only the start of this one
        });
      }
    }

    // ---- Following a voice or a single-note instrument ----
    // The McLeod method (the one the Pitchy library uses), on sound thinned to about 12 kHz so it stays cheap.
    const thinBy = Math.max(1, Math.round(sampleRate / 12000));
    const thinRate = sampleRate / thinBy;
    const span = 512, longest = Math.ceil(thinRate / 65), shortest = Math.floor(thinRate / 1100);
    const small = new Float32Array(span), view = new Float32Array(span), nsdf = new Float32Array(longest + 2);
    let thinned, pile, piled, note, pending, quietFrames, quietFrom, calm, calmFrames, struck, lastRms, count = 0;
    // Takes out rumble below about 60 Hz, which would hide a quiet note.
    const w = Math.tan((Math.PI * 60) / thinRate), norm = 1 / (1 + Math.SQRT2 * w + w * w);
    const turn1 = 2 * (w * w - 1) * norm, turn2 = (1 - Math.SQRT2 * w + w * w) * norm;
    let in1, in2, out1, out2;
    function steady(x) {
      const y = norm * (x - 2 * in1 + in2) - turn1 * out1 - turn2 * out2;
      in2 = in1; in1 = x; out2 = out1; out1 = y;
      return y;
    }

    function pitchOf() {
      for (let i = 0; i < span; i++) view[i] = small[(thinned + i) % span];
      let energy = 0;
      for (let i = 0; i < span; i++) energy += view[i] * view[i];
      const rms = Math.sqrt(energy / span);
      if (rms < 0.0005) return { rms: rms, midi: null };
      let top = 0;
      for (let lag = 0; lag <= longest + 1; lag++) {
        let cross = 0, power = 0;
        for (let i = 0; i + lag < span; i++) { cross += view[i] * view[i + lag]; power += view[i] * view[i] + view[i + lag] * view[i + lag]; }
        nsdf[lag] = power > 0 ? (2 * cross) / power : 0;
      }
      // The first peak after the curve has dipped below zero that comes close to the highest one.
      const peaks = [];
      let dipped = false, at = -1;
      for (let lag = 1; lag <= longest; lag++) {
        if (nsdf[lag] < 0) { dipped = true; if (at >= 0) { peaks.push(at); at = -1; } continue; }
        if (dipped && lag >= shortest && nsdf[lag] >= nsdf[lag - 1] && nsdf[lag] >= nsdf[lag + 1] && (at < 0 || nsdf[lag] > nsdf[at])) at = lag;
      }
      if (at >= 0) peaks.push(at);
      peaks.forEach(function (lag) { top = Math.max(top, nsdf[lag]); });
      const lag = peaks.find(function (x) { return nsdf[x] >= top * 0.82; });
      if (lag === undefined || top < 0.72) return { rms: rms, midi: null };
      const a = nsdf[lag - 1], b = nsdf[lag], c = nsdf[lag + 1];
      const shift = a - 2 * b + c ? (a - c) / (2 * (a - 2 * b + c)) : 0;
      return { rms: rms, clear: top, midi: 69 + 12 * Math.log2(thinRate / (lag + shift) / 440) };
    }

    // ---- Which string was just plucked ----
    // Strings that are still ringing blur the pitch, so this compares the sound before the pluck with the sound after it.
    // What's new belongs to the new note.
    const wide = 4096, slice = options.quick ? 720 : 1536;
    const older = new Float32Array(wide); // the last third of a second, at the thinned rate
    const wideRe = new Float32Array(wide), wideIm = new Float32Array(wide);
    const wideCos = new Float32Array(wide / 2), wideSin = new Float32Array(wide / 2), wideSwap = new Uint16Array(wide), wideShape = new Float32Array(slice);
    for (let i = 0; i < wide / 2; i++) { wideCos[i] = Math.cos((2 * Math.PI * i) / wide); wideSin[i] = -Math.sin((2 * Math.PI * i) / wide); }
    for (let i = 1; i < wide; i++) wideSwap[i] = (wideSwap[i >> 1] >> 1) | (i & 1 ? wide / 2 : 0);
    for (let i = 0; i < slice; i++) wideShape[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / slice);
    const before = new Float32Array(wide / 2), after = new Float32Array(wide / 2), fresh = new Float32Array(wide / 2);
    // Both spectra come out of one transform, because this runs where the sound is made and has to be quick.
    function compare(ago) {
      wideRe.fill(0); wideIm.fill(0);
      for (let i = 0; i < slice; i++) {
        const to = wideSwap[i], from = thinned - slice + i + wide * 2;
        wideRe[to] = older[(from - ago) % wide] * wideShape[i];
        wideIm[to] = older[from % wide] * wideShape[i];
      }
      for (let half = 1; half < wide; half *= 2) {
        const step = wide / 2 / half;
        for (let start = 0; start < wide; start += half * 2) {
          for (let k = 0; k < half; k++) {
            const a = start + k, b = a + half, c = wideCos[k * step], n = wideSin[k * step];
            const x = wideRe[b] * c - wideIm[b] * n, y = wideRe[b] * n + wideIm[b] * c;
            wideRe[b] = wideRe[a] - x; wideIm[b] = wideIm[a] - y; wideRe[a] += x; wideIm[a] += y;
          }
        }
      }
      for (let i = 1; i < wide / 2; i++) {
        const j = wide - i, sumRe = wideRe[i] + wideRe[j], lessRe = wideRe[i] - wideRe[j], sumIm = wideIm[i] + wideIm[j], lessIm = wideIm[i] - wideIm[j];
        before[i] = Math.sqrt(sumRe * sumRe + lessIm * lessIm); after[i] = Math.sqrt(sumIm * sumIm + lessRe * lessRe);
      }
    }
    // "ago" is how many thinned samples have passed since the pluck.
    function pluckedPitch(ago) {
      compare(ago);
      let most = 0;
      for (let i = 1; i < after.length - 1; i++) {
        fresh[i] = Math.max(0, after[i] - Math.max(before[i - 1], before[i], before[i + 1]));
        most = Math.max(most, fresh[i]);
      }
      if (!most) return null;
      const at = function (frequency) {
        const place = (frequency * wide) / thinRate, i = Math.floor(place);
        return i + 1 >= fresh.length ? 0 : Math.sqrt((fresh[i] + (fresh[i + 1] - fresh[i]) * (place - i)) / most);
      };
      let best = null;
      for (let midi = 38; midi <= 86; midi += 0.2) {
        const base = 440 * Math.pow(2, (midi - 69) / 12);
        let on = 0, off = 0, weights = 0;
        for (let part = 1; part <= 8 && base * part < 4500; part++) {
          const weight = Math.pow(part, -0.4), stretched = base * part * (1 + 0.00005 * part * part);
          on += at(stretched) * weight; off += at(base * (part - 0.5)) * weight; weights += weight;
        }
        const score = (on - off * 0.5) / weights;
        if (!best || score > best.score) best = { midi: midi, score: score };
      }
      return best;
    }

    const middleOf = function (list) { return list.slice().sort(function (a, b) { return a - b; })[Math.floor(list.length / 2)]; };
    function report(time, peak, midi) {
      reference = Math.max(peak, reference * 0.995);
      const db = 20 * Math.log10(peak + 1e-9);
      const found = { time: time, id: ++count, db: db, level: Math.max(0, Math.min(1, 1 + (db - 20 * Math.log10(reference)) / 40)), colour: "mid" };
      if (midi !== undefined) found.midi = midi;
      onOnset(found);
      return count;
    }
    function tell() {
      if (!note || note.id || note.pitches.length < 4) return;
      if (struck && Math.abs(note.time - struck.time) < 0.1) return; // wait to hear what was struck
      note.id = report(note.time, note.peak, middleOf(note.pitches));
    }
    function finish(time) {
      tell();
      if (note && note.id) onEnd({ id: note.id, time: quietFrames ? quietFrom : time });
      note = null;
    }
    function begin(time, pitches, rms, clear) {
      finish(time);
      note = { time: time, pitches: pitches, clear: clear, peak: rms, low: rms, id: 0 };
      pending = [];
    }

    // A moment after an attack: what was it? Something struck again, a new note, a chord, or only a cough or a consonant.
    function settle(rms, gate) {
      const hit = struck;
      struck = null;
      if (rms < gate * 1.5 || rms < hit.rms * 0.35) return;
      const plucked = pluckedPitch(thinned - hit.sample);
      const midi = plucked && plucked.score > 0.3 ? plucked.midi : undefined;
      const followed = note && note.pitches.length >= 4 ? middleOf(note.pitches) : null;
      const agrees = followed !== null && midi !== undefined && Math.abs(followed - midi) < 0.75;
      const starting = note && !note.id && Math.abs(note.time - hit.time) < 0.1;
      if (starting && followed !== null && middleOf(note.clear) > 0.95) return; // one clean pitch needs no second opinion
      if (agrees && (starting || hit.rms < hit.before * 1.25)) return; // the pitch follower has it already
      if (midi === undefined && note && (note.id || followed !== null)) return;
      if (starting) note = null;
      finish(hit.time);
      note = { time: hit.time, pitches: [], peak: hit.rms, low: rms, id: report(hit.time, hit.rms, midi), held: true };
      pending = [];
    }

    // The quietest moment of the last eight seconds is the room. It's never taken to be loud, because the band may just have been playing.
    function roomLevel(rms) {
      if (++calmFrames >= 100) { calmFrames = 0; calm.shift(); calm.push(rms); }
      calm[calm.length - 1] = Math.min(calm[calm.length - 1], rms);
      return Math.min(0.003, Math.min.apply(null, calm));
    }

    // A new note is a new pitch that holds, a string struck again, or a sound that starts again after a gap or a dip.
    function follow(time) {
      const now = pitchOf();
      lastRms = now.rms;
      const gate = Math.max(0.0007, roomLevel(now.rms) * 2);
      const voiced = now.midi !== null && now.rms > gate;
      if (struck) struck.rms = Math.max(struck.rms, now.rms);
      if (struck && time - struck.time > settleTime) settle(now.rms, gate);
      if (note && note.held) {
        if (now.rms > Math.max(gate, note.peak * 0.12)) { quietFrames = 0; return; }
        if (!quietFrames) quietFrom = time;
        if (++quietFrames >= 3) finish(time);
        return;
      }
      if (!voiced) {
        pending = [];
        if (!quietFrames) quietFrom = time;
        if (++quietFrames >= 4) finish(time);
        return;
      }
      quietFrames = 0;
      if (!note) { begin(time, [now.midi], now.rms, [now.clear]); return; }
      note.low = Math.min(note.low, now.rms);
      const again = note.low < note.peak * 0.5 && now.rms > note.low * 1.7; // the same note sung again
      if (Math.abs(now.midi - middleOf(note.pitches)) > 0.75) pending.push({ midi: now.midi, clear: now.clear, time: time }); else pending = [];
      if (pending.length >= 6 && pending.every(function (x) { return Math.abs(x.midi - pending[pending.length - 1].midi) < 0.8; })) {
        const pitches = pending.map(function (x) { return x.midi; }), clear = pending.map(function (x) { return x.clear; });
        // The first moments of a pluck or a scoop can read as another pitch. That's one note settling, not two.
        if (!note.id && pending[0].time - note.time < 0.1) { note.pitches = pitches; note.clear = clear; pending = []; } else begin(pending[0].time, pitches, now.rms, clear);
      } else if (again) begin(time, [now.midi], now.rms, [now.clear]);
      else if (!pending.length) { note.pitches.push(now.midi); note.clear.push(now.clear); note.peak = Math.max(note.peak, now.rms); if (now.rms >= note.peak * 0.8) note.low = note.peak; }
      if (note.pitches.length >= pitchesNeeded) tell();
    }
    // An attack while following pitch waits a moment to see what it turns into.
    function attack(time) {
      if (options.voice) return; // a consonant is an attack too, but only a held pitch is a sung note
      onAttack(time);
      if (struck) settle(struck.rms, 0);
      struck = { time: time, sample: thinned - Math.round((baseTime + (written - baseIndex) / sampleRate - time) * thinRate), rms: 0, before: lastRms };
    }

    function push(block, startTimeSeconds) {
      const expected = baseTime + (written - baseIndex) / sampleRate;
      if (written === 0 || Math.abs(startTimeSeconds - expected) > 0.0005) {
        // A gap in the sound would look like an attack, so start listening afresh after a real one.
        if (written > 0 && Math.abs(startTimeSeconds - expected) > 0.03) { const keep = reference; reset(); reference = keep; }
        baseTime = startTimeSeconds; baseIndex = written;
      }
      for (let i = 0; i < block.length; i++) {
        const x = block[i];
        ring[written % ringSize] = x === x ? x : 0;
        written++;
        if (options.pitch) {
          pile += x === x ? x : 0;
          if (++piled === thinBy) {
            small[thinned % span] = older[thinned % wide] = steady(pile / thinBy); thinned++; pile = 0; piled = 0;
            // Every 10 ms. A note starts about a third of the way into the window that first hears it.
            if (thinned >= span && thinned % Math.round(thinRate / 100) === 0) follow(baseTime + (written - baseIndex) / sampleRate - (span / thinRate) * 0.35);
          }
        }
        if (++sinceHop >= hop) { sinceHop = 0; if (written >= size) analyse(); }
      }
    }

    reset();
    return { push: push, reset: reset };
  }

  // Runs in the AudioWorklet scope. It only hands the sound over in blocks of about 20 ms, so the listening can never
  // hold up the band's sound.
  function registerRelay() {
    registerProcessor("formclick-relay", class extends AudioWorkletProcessor {
      constructor() {
        super();
        this.block = new Float32Array(1024); this.filled = 0; this.start = 0; this.running = true;
        this.port.onmessage = () => { this.running = false; };
      }
      process(inputs) {
        const channels = inputs[0];
        if (channels && channels.length) {
          if (!this.filled) this.start = currentTime;
          for (let i = 0; i < channels[0].length; i++) {
            let sum = 0;
            for (let c = 0; c < channels.length; c++) sum += channels[c][i];
            this.block[this.filled++] = sum / channels.length;
          }
          if (this.filled >= this.block.length) { this.port.postMessage({ time: this.start, block: this.block.slice() }); this.filled = 0; }
        }
        return this.running;
      }
    });
  }

  function problem(name, message, cause) {
    const error = new Error(message);
    error.name = name;
    if (cause) error.cause = cause;
    return error;
  }

  function translate(error) {
    const name = error && error.name;
    if (name === "NotAllowedError" || name === "SecurityError" || name === "PermissionDeniedError") {
      const result = problem("MicrophoneDenied", "The microphone was not allowed.", error);
      // Inside a frame it may be the page around it that forbids it.
      result.maybeBlockedByPage = root.self !== root.top;
      return result;
    }
    if (name === "NotFoundError" || name === "OverconstrainedError") return problem("MicrophoneNotFound", "No microphone was found.", error);
    if (name === "NotReadableError" || name === "AbortError") return problem("MicrophoneBusy", "The microphone could not be started. Another app may be using it.", error);
    return problem("MicrophoneUnsupported", "This browser could not listen to the microphone.", error);
  }

  // Call from a tap or click. Onset times are in audioContext time, less latencySeconds if given.
  async function openMicrophone(audioContext, options) {
    options = options || {};
    const onOnset = options.onOnset || function () {};
    const onEnd = options.onEnd || function () {};
    const onLevel = options.onLevel || function () {};
    const onSound = options.onSound || function () {}; // every block of sound, with the time it began
    const latency = options.latencySeconds || 0;
    const nav = root.navigator;
    if (root.isSecureContext === false) throw problem("MicrophoneUnsupported", "The microphone needs a secure (https) page.");
    if (!nav || !nav.mediaDevices || !nav.mediaDevices.getUserMedia) throw problem("MicrophoneUnsupported", "This browser has no microphone access.");

    if (audioContext.state !== "running") audioContext.resume().catch(function () {}); // while the tap still counts

    const session = nav.audioSession;
    const oldSession = session && session.type;
    const setSession = function (type) { try { if (session) session.type = type; } catch (e) { /* optional */ } };
    setSession("play-and-record");

    let stream, source, node, quiet, url, stopped = false;
    const stop = function () {
      if (stopped) return;
      stopped = true;
      if (node && node.port) { node.port.onmessage = null; node.port.postMessage("stop"); }
      if (node) node.onaudioprocess = null;
      [source, node, quiet].forEach(function (n) { if (n) n.disconnect(); });
      if (stream) stream.getTracks().forEach(function (t) { t.stop(); });
      if (session) setSession(oldSession);
    };

    try {
      stream = await nav.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: { ideal: 1 } }
      });
      source = audioContext.createMediaStreamSource(stream);
      const report = function (onset) {
        if (!stopped) onOnset(latency ? Object.assign({}, onset, { time: onset.time - latency }) : onset);
      };
      const reportEnd = function (end) { if (!stopped) onEnd({ id: end.id, time: end.time - latency }); };
      let path = "worklet";
      const detector = options.detector || createDetector({
        sampleRate: audioContext.sampleRate, sensitivity: options.sensitivity, refractorySeconds: options.refractorySeconds,
        pitch: Boolean(options.pitch), voice: Boolean(options.voice), onOnset: report, onEnd: reportEnd
      });
      const hear = function (block, time) {
        if (stopped) return;
        let peak = 0;
        for (let i = 0; i < block.length; i++) peak = Math.max(peak, Math.abs(block[i]));
        onLevel(peak);
        onSound(block, time);
        detector.push(block, time);
      };
      try {
        if (options.forceFallback || !audioContext.audioWorklet) throw new Error("no worklet");
        url = URL.createObjectURL(new Blob(["(" + registerRelay.toString() + ")();"], { type: "text/javascript" }));
        // Only once per context: registering the same name twice throws.
        if (!audioContext.formClickListener) {
          audioContext.formClickListener = audioContext.audioWorklet.addModule(url);
          audioContext.formClickListener.catch(function () { audioContext.formClickListener = null; });
        }
        await audioContext.formClickListener;
        node = new AudioWorkletNode(audioContext, "formclick-relay", { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [1] });
        node.port.onmessage = function (event) { hear(event.data.block, event.data.time); };
      } catch (e) {
        path = "script-processor";
        const length = 512;
        node = audioContext.createScriptProcessor(length, 1, 1);
        let start = null;
        node.onaudioprocess = function (event) {
          const duration = length / audioContext.sampleRate;
          // playbackTime is when this block's reply would sound: two blocks after it began to arrive.
          const measured = (event.playbackTime || audioContext.currentTime + duration) - 2 * duration;
          start = start === null || Math.abs(measured - start) > duration * 1.5 ? measured : start;
          hear(event.inputBuffer.getChannelData(0).slice(), start);
          start += duration;
        };
      } finally {
        if (url) URL.revokeObjectURL(url);
      }
      quiet = audioContext.createGain();
      quiet.gain.value = 0; // the microphone is never played back; the path only keeps the node running
      source.connect(node); node.connect(quiet); quiet.connect(audioContext.destination);

      const track = stream.getAudioTracks()[0];
      track.addEventListener("ended", function () { // unplugged, or permission taken back
        if (stopped) return;
        stop();
        if (options.onEnded) options.onEnded();
      });
      const given = track.getSettings ? track.getSettings() : {};
      return {
        stop: stop,
        settings: {
          path: path,
          contextSampleRate: audioContext.sampleRate,
          microphoneSampleRate: given.sampleRate,
          echoCancellation: given.echoCancellation,
          noiseSuppression: given.noiseSuppression,
          autoGainControl: given.autoGainControl,
          inputLatency: given.latency,
          baseLatency: audioContext.baseLatency,
          outputLatency: audioContext.outputLatency
        }
      };
    } catch (error) {
      stop();
      throw translate(error);
    }
  }

  // Asks for the microphone and lets go of it again, to find out if it's allowed. Call from a tap or click.
  async function askPermission() {
    const nav = root.navigator;
    if (!nav || !nav.mediaDevices || !nav.mediaDevices.getUserMedia) throw problem("MicrophoneUnsupported", "This browser has no microphone access.");
    let stream;
    try { stream = await nav.mediaDevices.getUserMedia({ audio: true }); } catch (error) { throw translate(error); }
    stream.getTracks().forEach(function (track) { track.stop(); });
  }

  const api = { createDetector: createDetector, openMicrophone: openMicrophone, askPermission: askPermission };
  root.FormClickListening = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(globalThis);
