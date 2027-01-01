// The app's own recordings, played on any audio context. Both bands come through here at the same settings.
const BandSound = (() => {
  "use strict";
  const LEVEL = { piano: 0.34, bass: 1, drums: 1.15, sax: 0.42 };
  const kit = { soft: {}, firm: {}, bass: {}, sax: {}, sticks: {}, brushes: {} };
  async function load(progress) {
    const offline = new OfflineAudioContext(1, 1, 44100);
    const jobs = [];
    const add = (data, keep) => jobs.push(async () => {
      const buffer = await offline.decodeAudioData(Uint8Array.from(atob(data), (letter) => letter.charCodeAt(0)).buffer);
      const sound = buffer.getChannelData(0);
      let peak = 0;
      for (const value of sound) peak = Math.max(peak, Math.abs(value));
      keep({ buffer, start: Math.max(0, sound.findIndex((value) => Math.abs(value) > peak * 0.05) / buffer.sampleRate - 0.003) });
    });
    [[FormClickPianoSamples.soft, "soft"], [FormClickPianoSamples.firm, "firm"], [FormClickBassSamples, "bass"], [FormClickSaxSamples, "sax"]]
      .forEach(([samples, name]) => Object.entries(samples).forEach(([note, data]) => add(data, (sound) => { kit[name][note] = sound; })));
    [[FormClickDrumSamples, "sticks"], [FormClickBrushSamples, "brushes"]].forEach(([samples, name]) => Object.entries(samples).forEach(([drum, hits]) => {
      kit[name][drum] = [];
      hits.forEach(({ v, gain, data }, index) => add(data, (sound) => { kit[name][drum][index] = { v, gain, ...sound }; }));
    }));
    let done = 0;
    await Promise.all(jobs.map(async (job) => { await job(); done += 1; progress?.(done / jobs.length); }));
  }

  // band: where the band goes. Its last stage is also what the microphone listener compares against.
  function open(audio) {
    const size = Math.floor(audio.sampleRate * 0.9);
    const impulse = audio.createBuffer(2, size, audio.sampleRate);
    for (let side = 0; side < 2; side += 1) {
      const data = impulse.getChannelData(side);
      let smooth = 0;
      for (let index = 0; index < size; index += 1) { smooth += (Math.random() * 2 - 1 - smooth) * 0.22; data[index] = smooth * Math.exp((-6 * index) / size); }
    }
    // The band and the soloist have a path each, so they can be recorded separately.
    const bus = () => {
      const master = audio.createGain();
      const limiter = audio.createDynamicsCompressor();
      const room = audio.createConvolver();
      const wet = audio.createGain();
      Object.entries({ threshold: -8, knee: 4, ratio: 12, attack: 0.003, release: 0.16 }).forEach(([name, value]) => { limiter[name].value = value; });
      master.gain.value = 1.5;
      master.connect(limiter);
      limiter.connect(audio.destination);
      room.buffer = impulse;
      wet.gain.value = 0.28;
      room.connect(wet).connect(master);
      return { master, limiter, room };
    };
    const band = bus();
    const solo = bus();
    const { master } = band;

    const nearest = (note, set) => Object.keys(set).map(Number).reduce((best, key) => (Math.abs(key - note) < Math.abs(best - note) ? key : best));
    function tone(set, note, when, length, level, { release, attack = 0.004, dark = 0, bend = 0 }) {
      const key = nearest(note, set);
      const source = audio.createBufferSource();
      const gain = audio.createGain();
      source.buffer = set[key].buffer;
      source.playbackRate.value = 2 ** ((note - key) / 12);
      gain.gain.setValueAtTime(0, when);
      gain.gain.linearRampToValueAtTime(level, when + attack);
      gain.gain.setTargetAtTime(0, when + Math.max(0.03, attack, length), release);
      if (bend) { source.detune.setValueAtTime(-bend, when); source.detune.linearRampToValueAtTime(0, when + 0.09); }
      let end = source;
      if (dark) {
        end = audio.createBiquadFilter();
        end.type = "lowpass";
        end.frequency.value = dark;
        source.connect(end);
      }
      const to = set === kit.sax ? solo : band;
      end.connect(gain).connect(to.master);
      if (set !== kit.bass) gain.connect(to.room);
      source.start(when, set[key].start);
      source.stop(when + length + 0.7);
    }
    const last = {};
    const players = {
      piano: ({ notes, velocity }, when, length, level) => notes.forEach((note, index) => (
        tone(kit[velocity > 0.74 ? "firm" : "soft"], note, when + index * 0.005, length, LEVEL.piano * level * velocity * (index === notes.length - 1 ? 1 : 0.8), { release: 0.075 }))),
      bass: ({ notes: [note], velocity }, when, length, level) => tone(kit.bass, note, when, length, LEVEL.bass * level * velocity, { release: 0.035 }),
      sax: ({ notes: [note], velocity, grace }, when, length, level) => tone(kit.sax, note, when, length, LEVEL.sax * level * velocity * velocity,
        { release: 0.03, attack: 0.012, bend: grace ? 110 : 0, dark: 1500 + 5200 * velocity * velocity }),
      drums: ({ drum, velocity, brushes, length: sweep = 0 }, when, length, level) => {
        const samples = (brushes && kit.brushes[drum]) || kit.sticks[drum];
        if (!samples) return;
        const { index, gain: loud } = FormClickDrumming.chooseSample(samples, velocity, Math.random, last[drum]);
        last[drum] = index;
        const source = audio.createBufferSource();
        const gain = audio.createGain();
        const most = LEVEL.drums * level * loud;
        source.buffer = samples[index].buffer;
        source.connect(gain).connect(master);
        if (sweep) { // a brush sweep swells after the beat and falls away
          gain.gain.setValueAtTime(0, when);
          gain.gain.linearRampToValueAtTime(most, when + length * 0.2);
          gain.gain.linearRampToValueAtTime(most * 0.12, when + length * 0.95);
          gain.gain.linearRampToValueAtTime(0, when + length * 1.15);
          source.loop = true;
          source.start(when, Math.random() * 0.4);
          source.stop(when + length * 1.2);
        } else { gain.gain.value = most; source.start(when, samples[index].start); }
      }
    };
    return {
      tap: band.limiter,
      soloTap: solo.limiter,
      // beat: seconds per beat. level: 1 unless the two bands are being matched.
      play: (event, when, beat, level = 1) => players[event.kind](event, when, (event.length || 0) * beat, level),
      close() {
        [band, solo].forEach(({ master: each, limiter }) => { each.gain.setTargetAtTime(0, audio.currentTime, 0.02); setTimeout(() => { each.disconnect(); limiter.disconnect(); }, 250); });
      }
    };
  }
  return { load, open };
})();
