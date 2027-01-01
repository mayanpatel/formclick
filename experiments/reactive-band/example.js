// A sax player to hear the band react to, when you haven't got your instrument to hand. The solo is the same every time, so Before and After
// can be compared fairly. It goes along with the plan for a while, then does something the plan didn't expect.
(function attachExample(root, factory) {
  const node = typeof module !== "undefined" && module.exports;
  const api = factory(node ? require("../../soloing.js") : root.FormClickSoloing);
  if (node) module.exports = api;
  root.FormClickExample = api;
})(typeof globalThis !== "undefined" ? globalThis : this, (Soloing) => {
  // Four bars at a time: how hard the sax plays compared with the plan, and what to listen for.
  const STORY = [
    [[0, "playing quietly"], [0.5, "suddenly busy and loud"], [null, "leaving space"]],
    [[-0.1, "easing in"], [0.05, "going along with the plan"], [0.15, "building"]],
    [[0.05, "playing hard"], [0.05, "playing hard"], [-0.75, "dropping right down"]],
    [[0, "going along with the plan"], [0.3, "pushing harder than the plan"], [null, "leaving space"]]
  ];
  function createExample({ chart, seed = 1, bpm, plan, planAt, roleAt }) {
    const choruses = new Map();
    const partOf = (index) => STORY[(plan.trade && index >= (plan.levels.length - 1) * 12 ? 1 : Math.floor(index / 12)) % STORY.length][Math.floor((index % 12) / 4)];
    const forceOf = (index) => { const [lean] = partOf(index); return lean === null ? null : Math.min(1, Math.max(0.12, planAt(plan, index) + lean)); };
    // Four bars at a time, choosing the made-up phrase that comes closest to how busy this part should be.
    function phrase(first, force) {
      const wanted = 1.5 + force * 8;
      const chords = Array.from({ length: 5 }, (_, at) => [chart[(first + at) % 12], "", "", ""]).flat();
      let best = null;
      for (let tries = 0; tries < 14; tries += 1) {
        const bars = [[], [], [], []];
        Soloing.buildSolo({ style: force > 0.6 ? "cannonball" : "gordon", chords, bars: 4, beatsPerBar: 4, seed: seed + tries * 3, turn: first / 4, bpm, feel: {} }).forEach((note) => {
          const at = note.beat + Soloing.noteOffset(note, bpm);
          if (at >= 0 && at < 16) bars[Math.floor(at / 4)].push({ ...note, at: at % 4, tied: false, velocity: Math.min(1, note.velocity * (0.5 + force * 0.6)) });
        });
        const miss = bars.reduce((sum, bar) => sum + Math.abs(bar.length - wanted), 0);
        if (!best || miss < best.miss) best = { miss, bars };
      }
      const most = Math.round(wanted * 1.35);
      return best.bars.map((bar) => { const kept = new Set([...bar].sort((a, b) => b.velocity - a.velocity).slice(0, most)); return bar.filter((note) => kept.has(note)); });
    }
    function build(chorus) {
      return [0, 4, 8].flatMap((place) => {
        const first = chorus * 12 + place;
        const force = forceOf(first);
        if (force !== null) return phrase(first, force);
        // Space still gets one soft phrase ending, so it sounds like a choice.
        const [opening] = phrase(first, 0.2);
        return [opening.slice(0, 2).map((note) => ({ ...note, velocity: 0.45 })), [], opening.slice(0, 2).map((note) => ({ ...note, velocity: 0.45 })), []];
      });
    }
    return {
      bar(index) {
        if (roleAt(plan, index) !== "you") return [];
        const chorus = Math.floor(index / 12);
        if (!choruses.has(chorus)) choruses.set(chorus, build(chorus));
        return choruses.get(chorus)[index % 12];
      },
      doing: (index) => (roleAt(plan, index) === "you" ? partOf(index)[1] : "")
    };
  }
  return { createExample };
});
