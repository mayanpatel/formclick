// "Before": the band exactly as the app builds it today, handed over one bar at a time. It hears nothing and knows no plan.
(function attachToday(root, factory) {
  const node = typeof module !== "undefined" && module.exports;
  const api = factory(node ? require("../../walking.js") : root.FormClickWalking, node ? require("../../comping.js") : root.FormClickComping, node ? require("../../drumming.js") : root.FormClickDrumming);
  if (node) module.exports = api;
  root.FormClickToday = api;
})(typeof globalThis !== "undefined" ? globalThis : this, (Walking, Comping, Drumming) => {
  function createToday({ chart, bpm }) {
    const rows = chart.map((name) => [name, "", "", ""]);
    const swing = Walking.offBeat(bpm);
    const feel = Comping.tempoFeel(bpm);
    const swung = (at) => (at === 0.5 ? swing : at);
    const choruses = new Map();
    const build = (chorus) => {
      const line = Walking.addFeel(Walking.buildLine(rows, 4, chorus), 4, chorus);
      const comping = Comping.buildComping(rows, 4, chorus, { feel });
      const drums = Drumming.buildDrums([rows.length], 4, chorus, { feel, piano: new Set(comping.map(({ slot }) => slot)) });
      const bars = rows.map(() => []);
      const add = (kind, beat, at, more) => bars[Math.floor(beat / 4)].push({ kind, at: (beat % 4) + at, ...more });
      line.forEach((event, beat) => {
        if (!event) return;
        add("bass", beat, 0, { notes: [event.note], length: event.length, velocity: event.velocity });
        if (event.skip && event.skip.chance < Walking.skipChance(bpm)) add("bass", beat, swing, { notes: [event.skip.note], length: 0.28, velocity: event.skip.velocity });
      });
      comping.forEach((hit) => add("piano", Math.floor(hit.slot / 2), hit.slot % 2 ? swing : 0, { notes: hit.notes, length: hit.length, velocity: hit.velocity }));
      drums.forEach((hits, beat) => hits.forEach((hit) => add("drums", beat, swung(hit.at), { drum: hit.drum, velocity: hit.velocity })));
      return bars;
    };
    return {
      bar(index) {
        const chorus = Math.max(1, Math.floor(index / 12) + 1);
        if (!choruses.has(chorus)) choruses.set(chorus, build(chorus));
        return { events: choruses.get(chorus)[((index % 12) + 12) % 12], doing: { bass: "Walking", piano: "Steady chords", drums: "Ride, with snare and kick" } };
      }
    };
  }
  return { createToday };
});
