// Keeps each time through as a take: the sound, and a log of what was heard, decided and played in every bar.
const BandTakes = (() => {
  "use strict";
  // The band leans left and the soloist right. It sounds like a wide recording, and the two can still be pulled apart exactly.
  const MIX = { left: { band: 0.75, solo: 0.45 }, right: { band: 0.45, solo: 0.75 } };
  const percent = (value) => `${Math.round(value * 100)}%`;
  const round = (value, places = 3) => (typeof value === "number" ? Number(value.toFixed(places)) : value);

  // Why the After band chose its energy, in words.
  function reason({ role, heard, planned, bend, energy, wasBend }) {
    if (role === "intro") return `Intro at ${percent(planned)}, before anyone solos.`;
    if (role === "end") return "The ending, everyone together.";
    const parts = [`The plan says ${percent(planned)}.`];
    if (!heard) parts.push(role === "drums" ? "Drums' four bars." : "Nobody was soloing in the bar before.");
    else if (heard.rest) parts.push("The bar before was empty.");
    else parts.push(`The bar before had ${heard.notes} notes and measured ${percent(heard.energy)}.`);
    const move = bend - wasBend;
    parts.push(Math.abs(bend) < 0.01 ? "So it keeps to the plan." : `So it plays at ${percent(energy)}, ${percent(Math.abs(bend))} ${bend > 0 ? "above" : "below"} the plan${Math.abs(move) < 0.01 ? ", as before" : move > 0 ? ", rising" : ", easing down"}.`);
    return parts.join(" ");
  }

  function create({ rate, about }) {
    const blocks = [];
    const bars = [];
    let size = 0;
    let start = null;
    return {
      bars,
      get start() { return start; },
      get seconds() { return size / rate; },
      add({ mic, out, time }) {
        if (start === null) start = time;
        const at = Math.round((time - start) * rate); // a dropped block leaves silence, not a slip
        const whole = (list) => Int16Array.from(list, (value) => Math.max(-1, Math.min(1, value)) * 32767);
        blocks.push({ at, solo: whole(mic), band: whole(out) });
        size = at + mic.length;
      },
      // late: seconds the soloist's sound arrives behind the band's, for a microphone. live: whether it is one.
      finish({ late = 0, live = false, listening = null, soloNotes = [] }) {
        const band = new Int16Array(size);
        const solo = new Int16Array(size);
        const shift = Math.round(late * rate);
        blocks.forEach((block) => {
          band.set(block.band, block.at);
          const to = block.at - shift;
          if (to >= 0) solo.set(block.solo, to); else if (to + block.solo.length > 0) solo.set(block.solo.subarray(-to), 0);
        });
        blocks.length = 0;
        const strength = (list) => { let sum = 0; let most = 1; for (const value of list) { sum += value * value; most = Math.max(most, Math.abs(value)); } return { rms: Math.sqrt(sum / (list.length || 1)) + 1e-6, most }; };
        const one = strength(solo);
        // A microphone can be very quiet, so it's brought up to sit with the band.
        const gain = live ? Math.min(40, 30000 / one.most, strength(band).rms / one.rms) : 1;
        const left = new Int16Array(size);
        const right = new Int16Array(size);
        for (let i = 0; i < size; i += 1) {
          const mine = solo[i] * gain;
          left[i] = Math.max(-32767, Math.min(32767, band[i] * MIX.left.band + mine * MIX.left.solo));
          right[i] = Math.max(-32767, Math.min(32767, band[i] * MIX.right.band + mine * MIX.right.solo));
        }
        const versions = [...new Set(bars.map(({ version }) => version))];
        const log = {
          ...about, version: versions.length === 1 ? versions[0] : "switched partway", seconds: round(size / rate, 2), listening,
          audio: { rate, mix: MIX, soloGain: round(gain), soloShiftSeconds: round(late), note: "left = band*0.75 + solo*0.45, right = band*0.45 + solo*0.75. The MP3 may begin up to 0.06 s later than these times." },
          bars: bars.map(({ at, ...bar }) => ({ ...bar, seconds: round(at - start, 3) })),
          solo: soloNotes.map(({ time, ...note }) => ({ seconds: round(time - start, 3), ...note })).filter(({ seconds }) => seconds >= 0 && seconds < size / rate)
        };
        return { left, right, log, versions };
      }
    };
  }

  // The log as a file: first a line for each bar to read, then everything for a computer.
  function write(log) {
    const pad = (value, width) => String(value).padEnd(width);
    const lines = [
      "FormClick band that reacts: decision log", `${log.title}. Made ${log.made}.`,
      `New band version ${log.bandVersion}. Soloist: ${log.soloist}. Blues in ${log.key}, tempo ${log.tempo}. Plan: ${log.plan.levels.map(percent).join(", ")}${log.plan.trade ? ", trading fours in the last chorus" : ""}. Following: ${log.followingName}.`,
      log.version === "before" ? "This is today's band. It makes no decisions, so \"After would\" shows what the new band would have done." : "Heard is how hard the soloist played in the bar before, which is what the After band reacts to.", "",
      `${pad("Time", 8)}${pad("Bar", 18)}${pad("Band", 8)}${pad("Chord", 7)}${pad("Heard", 6)}${pad("Plan", 6)}${pad("After", 7)}What was played, and why`
    ];
    log.bars.forEach((bar) => {
      const clock = `${Math.floor(bar.seconds / 60)}:${(bar.seconds % 60).toFixed(1).padStart(4, "0")}`;
      const { piano, bass, drums } = bar.doing;
      lines.push(`${pad(clock, 8)}${pad(bar.name, 18)}${pad(bar.version, 8)}${pad(bar.chord, 7)}${pad(bar.heard ? percent(bar.heard.energy) : "-", 6)}${pad(percent(bar.planned), 6)}${pad(percent(bar.energy), 7)}Piano: ${piano}. Bass: ${bass}. Drums: ${drums}. ${bar.version === "before" ? "After would: " : ""}${bar.why}`);
    });
    return `${lines.join("\n")}\n\n===== DATA =====\n${JSON.stringify(log)}\n`;
  }
  return { create, write, reason, round };
})();
if (typeof module !== "undefined" && module.exports) module.exports = BandTakes;
