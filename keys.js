// Moves songs from one key to another: chord names, bass roots and the key itself, spelt the way a chart would write them.
(function attachKeys(root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.FormClickKeys = api;
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
  const letters = "CDEFGAB";
  const naturals = [0, 2, 4, 5, 7, 9, 11];
  const flats = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"];
  const sharps = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
  const minors = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "G#", "A", "Bb", "B"];
  const mod = (number, by) => ((number % by) + by) % by;
  const pitch = (note) => mod(naturals[letters.indexOf(note[0])] + (note[1] === "#" ? 1 : note[1] === "b" ? -1 : 0), 12);

  // "G minor", and the ways someone might type it when saving a song: Gm, g min, B♭ major. Null when it isn't a key.
  function readKey(text) {
    const typed = String(text || "").trim().replace(/♭/g, "b").replace(/♯/g, "#");
    const match = /^([A-Ga-g][b#]?)\s*(m|min|minor|maj|major)?$/.exec(typed);
    if (!match) return null;
    const tonic = match[1][0].toUpperCase() + match[1].slice(1);
    const minor = /^(m|min|minor)$/.test(match[2] || "");
    return { tonic, minor, name: `${tonic}${minor ? " minor" : match[2] ? " major" : ""}` };
  }

  // A key some semitones up from another, by the name it usually goes by.
  function keyAbove(key, by) {
    if (!mod(by, 12)) return key;
    const tonic = (key.minor ? minors : flats)[mod(pitch(key.tonic) + by, 12)];
    return { ...key, tonic, name: tonic + key.name.slice(key.tonic.length) };
  }

  // The letter moves as far as the key does, so a chord keeps its place in the key. Names nobody reads, such as Cb, are made plain.
  function moveNote(note, from, to) {
    const target = mod(pitch(note) + pitch(to) - pitch(from), 12);
    const letter = mod(letters.indexOf(note[0]) + letters.indexOf(to[0]) - letters.indexOf(from[0]), 7);
    const bend = mod(target - naturals[letter] + 6, 12) - 6;
    const name = letters[letter] + ({ "-1": "b", 1: "#" }[bend] || "");
    return Math.abs(bend) > 1 || ["Cb", "Fb", "E#", "B#"].includes(name) ? (to[1] === "#" || bend > 0 ? sharps : flats)[target] : name;
  }

  const moveChord = (name, from, to) => (name || "")
    .replace(/^[A-G][b#]?/, (note) => moveNote(note, from, to))
    .replace(/\/([A-G][b#]?)$/, (_, note) => `/${moveNote(note, from, to)}`);
  // Roots are written "Eb1", always with flats.
  const moveRoot = (name, by) => (name ? `${flats[mod(pitch(name.slice(0, -1)) + by, 12)]}1` : name);

  function moveSong(song, by) {
    const key = readKey(song?.key);
    if (!key || !mod(by, 12)) return song;
    const to = keyAbove(key, by);
    return {
      ...song,
      key: to.name,
      roots: song.roots?.map((bar) => bar && bar.map((name) => moveRoot(name, by))),
      chords: song.chords?.map((bar) => bar && bar.map((name) => moveChord(name, key.tonic, to.tonic)))
    };
  }

  // The chords on screen, which can hold changes that aren't saved. "was" and "now" are the song before and after.
  function moveBars(bars, was, now) {
    const from = readKey(was.key).tonic;
    const to = readKey(now.key).tonic;
    return Object.fromEntries(Object.entries(bars).map(([bar, entry]) => {
      if (bar.startsWith("chords:")) return [bar, entry.map((name) => moveChord(name, from, to))];
      if (JSON.stringify(entry) === JSON.stringify(was.roots?.[bar])) return [bar, now.roots[bar]];
      return [bar, entry.map((name) => moveRoot(name, pitch(to) - pitch(from)))];
    }));
  }

  // The 12 keys a song can go to, from C up.
  function choices(key) {
    return flats.map((_, target) => {
      const by = mod(target - pitch(key.tonic), 12);
      return { by, key: keyAbove(key, by) };
    });
  }

  return { readKey, keyAbove, moveChord, moveRoot, moveSong, moveBars, choices };
});
