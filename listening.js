// Listens to the player: finds when notes are struck, how hard, and roughly how bright they are.
// Classic script, no dependencies. Defines globalThis.FormClickListening (and module.exports in Node).
(function (root) {
  "use strict";

  // Pure streaming detector. Must stay self-contained: its source text is also run inside an AudioWorklet.
  function createDetector(options) {
    const sampleRate = options.sampleRate;
    const onOnset = options.onOnset || function () {};
    const sensitivity = options.sensitivity || 1; // above 1 hears quieter notes, below 1 fewer false ones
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

    let written, sinceHop, frame, baseTime, baseIndex, lastTime, novelty, reference, warm, silent;

    function reset() {
      ring.fill(0); recent.fill(0); floor.fill(0); smooth.fill(0);
      for (let i = 0; i < history; i++) { logs[i].fill(0); powers[i].fill(0); }
      written = 0; sinceHop = 0; frame = 0; baseTime = 0; baseIndex = 0; lastTime = -Infinity;
      novelty = [0, 0, 0];
      reference = 0.05;
      warm = 0; silent = false;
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
        if (found.time - lastTime < refractory || found.peak < minimumGate) return;
        lastTime = found.time;
        reference = Math.max(found.peak, reference * 0.995);
        const db = 20 * Math.log10(found.peak + 1e-9);
        const level = Math.max(0, Math.min(1, 1 + (db - 20 * Math.log10(reference)) / 40));
        onOnset({
          time: found.time,
          level: level,
          colour: colourOf(powers[now], powers[(frame - 4 + history * 2) % history]),
          db: db
        });
      }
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
        if (++sinceHop >= hop) { sinceHop = 0; if (written >= size) analyse(); }
      }
    }

    reset();
    return { push: push, reset: reset };
  }

  // Runs in the AudioWorklet scope.
  function registerListener() {
    registerProcessor("formclick-listener", class extends AudioWorkletProcessor {
      constructor(options) {
        super();
        this.detector = createDetector(Object.assign({}, options.processorOptions, {
          sampleRate: sampleRate,
          onOnset: (onset) => this.port.postMessage({ onset: onset })
        }));
        this.running = true; this.peak = 0; this.count = 0; this.mono = new Float32Array(128);
        this.port.onmessage = () => { this.running = false; };
      }
      process(inputs) {
        const channels = inputs[0];
        if (channels && channels.length) {
          const length = channels[0].length;
          if (this.mono.length !== length) this.mono = new Float32Array(length);
          for (let i = 0; i < length; i++) {
            let sum = 0;
            for (let c = 0; c < channels.length; c++) sum += channels[c][i];
            this.mono[i] = sum / channels.length;
            this.peak = Math.max(this.peak, Math.abs(this.mono[i]));
          }
          this.detector.push(this.mono, currentTime);
          this.count += length;
          if (this.count > sampleRate / 20) {
            this.port.postMessage({ level: this.peak });
            this.count = 0; this.peak = 0;
          }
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
      // Only Chromium says outright when the page around a frame forbids it, so flag the doubt elsewhere.
      result.maybeBlockedByPage = frameBlocks || root.self !== root.top;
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
    const onLevel = options.onLevel || function () {};
    const latency = options.latencySeconds || 0;
    const nav = root.navigator;
    if (root.isSecureContext === false) throw problem("MicrophoneUnsupported", "The microphone needs a secure (https) page.");
    if (!nav || !nav.mediaDevices || !nav.mediaDevices.getUserMedia) throw problem("MicrophoneUnsupported", "This browser has no microphone access.");
    const policy = root.document && (root.document.permissionsPolicy || root.document.featurePolicy);
    // The page's own policy is only a hint: let the browser decide and report its answer.
    const frameBlocks = Boolean(policy && policy.allowsFeature && !policy.allowsFeature("microphone"));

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
      let path = "worklet";
      const detectorOptions = { sensitivity: options.sensitivity, refractorySeconds: options.refractorySeconds };
      try {
        if (options.forceFallback || !audioContext.audioWorklet) throw new Error("no worklet");
        const code = createDetector.toString() + "\n(" + registerListener.toString() + ")();";
        url = URL.createObjectURL(new Blob([code], { type: "text/javascript" }));
        // Only once per context: registering the same name twice throws.
        if (!audioContext.formClickListener) {
          audioContext.formClickListener = audioContext.audioWorklet.addModule(url);
          audioContext.formClickListener.catch(function () { audioContext.formClickListener = null; });
        }
        await audioContext.formClickListener;
        node = new AudioWorkletNode(audioContext, "formclick-listener", {
          numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [1], processorOptions: detectorOptions
        });
        node.port.onmessage = function (event) {
          if (stopped) return;
          if (event.data.onset) report(event.data.onset); else onLevel(event.data.level);
        };
      } catch (e) {
        path = "script-processor";
        const length = 512;
        node = audioContext.createScriptProcessor(length, 1, 1);
        const detector = createDetector(Object.assign({}, detectorOptions, { sampleRate: audioContext.sampleRate, onOnset: report }));
        let start = null, peak = 0, blocks = 0;
        node.onaudioprocess = function (event) {
          if (stopped) return;
          const input = event.inputBuffer.getChannelData(0), duration = length / audioContext.sampleRate;
          // playbackTime is when this block's reply would sound: two blocks after it began to arrive.
          const measured = (event.playbackTime || audioContext.currentTime + duration) - 2 * duration;
          start = start === null || Math.abs(measured - start) > duration * 1.5 ? measured : start;
          detector.push(input, start);
          start += duration;
          for (let i = 0; i < input.length; i++) peak = Math.max(peak, Math.abs(input[i]));
          if (++blocks % 5 === 0) { onLevel(peak); peak = 0; }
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

  const api = { createDetector: createDetector, openMicrophone: openMicrophone };
  root.FormClickListening = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(globalThis);
