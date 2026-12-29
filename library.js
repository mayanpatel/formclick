// The built-in standards. Their chords are drafted from commonly played changes, not copied from any chart file.
// Chart text: | separates bars, spaces separate chords. One chord = whole bar, two = beats 1 and 3,
// three or four = one slot per beat, with - where the previous chord carries on.
(function () {
  const A = "aaba32", C = "abac32";
  const S = (text) => text.split(" ").map((part) => { const [label, bars] = part.split(":"); return { label, bars: Number(bars) }; });
  const blues = (I, IV, dim, VI, ii, V) => `${I}|${IV}|${I}|${I}|${IV}|${dim}|${I}|Am7 ${VI}|${ii}|${V}|${I} ${VI}|${ii} ${V}`;
  const fBlues = blues("F7", "Bb7", "Bb7", "D7", "Gm7", "C7");
  const rhythm = "Bb6 G7|Cm7 F7|Bb6 G7|Cm7 F7|Bb7|Eb7|Bb6 G7|Cm7 F7";
  const rhythmBridge = "|D7|D7|G7|G7|C7|C7|F7|F7|";
  const bodyA = "Ebm7 Bb7b13|Ebm7 Ab7|Dbmaj7 Gb7|Fm7 E07|Ebm7 Ebm7/Db|Cm7b5 F7b9|Bbm7 - Ebm7 Ab7|";
  const satinA = "Dm7 G7|Dm7 G7|Em7 A7|Em7 A7|Am7 D7|Abm7 Db7|";
  const mistyA = "Ebmaj7|Bbm7 Eb7|Abmaj7|Abm7 Db7|Ebmaj7 Cm7|Fm7 Bb7|";
  const flyA = "Am7|Dm7|G7|Cmaj7|Fmaj7|Bm7b5|E7b9|Am7|Dm7|G7|Em7|A7|Dm7|G7|C6|Bm7b5 E7b9";
  const allA = "C6|C6|E7|E7|A7|A7|Dm7|Dm7|";
  const trainA = "C6|C6|D7b5|D7b5|Dm7|G7|C6|";
  // Chords for the five songs FormClick already has. Their root notes are unchanged.
  const existingCharts = {
    autumnLeavesGm: "Cm7|F7|Bbmaj7|Ebmaj7|Am7b5|D7b9|Gm6|Gm6|Cm7|F7|Bbmaj7|Ebmaj7|Am7b5|D7b9|Gm6|Gm6|Am7b5|D7b9|Gm6|Gm6|Cm7|F7|Bbmaj7|Ebmaj7|Am7b5|D7b9|Gm7|C7|F7|Bbmaj7|Ebmaj7|D7b9",
    sunnySideC: "C6|E7|Am7|D7|G7|G7|C6|G7|C6|E7|Am7|D7|G7|G7|C6|C7|F6|F6|C6|C6|Am7|D7|G7|G7|C6|E7|Am7|D7|G7|G7|C6|G7",
    blueBossaCm: "Cm7|Cm7|Fm7|Fm7|Dm7b5|G7b9|Cm7|Cm7|Ebm7|Ab7|Dbmaj7|Dbmaj7|Dm7b5|G7b9|Cm7|G7b9",
    iGotRhythmBb: `${rhythm}|${rhythm}${rhythmBridge}${rhythm}`,
    haveYouMetMissJonesF: "Fmaj7|Gb07|Gm7|C7|Am7|Dm7|Gm7|C7|Fmaj7|Gb07|Gm7|C7|Am7|Dm7|C7|F7|Bbmaj7|Abm7 Db7|Gbmaj7|Em7 A7|Dmaj7|Abm7 Db7|Gbmaj7|Gm7 C7|Fmaj7|Gb07|Gm7|C7|Am7 Dm7|Gm7 C7|F6|Gm7 C7"
  };
  // title, composer, key, form, bpm, chart, beats
  const rows = [
    ["Body and Soul", "Johnny Green", "Db major", A, 66, bodyA + "Db6 Gb7 Fm7b5 Bb7|" + bodyA + "Db6 - Em7 A7|Dmaj7 Em7|Dmaj7 - Gm7 C7|F#m7 Bm7|Em7 A7 Dmaj7 -|Dm7 G7|Cmaj7 Eb07|Dm7 G7|C7 - B7 Bb7|" + bodyA + "Db6"],
    ["All the Things You Are", "Jerome Kern", "Ab major", "A:8 A:8 B:8 A:12", 150, "Fm7|Bbm7|Eb7|Abmaj7|Dbmaj7|Dm7 G7|Cmaj7|Cmaj7|Cm7|Fm7|Bb7|Ebmaj7|Abmaj7|Am7b5 D7b9|Gmaj7|Gmaj7|Am7|D7|Gmaj7|Gmaj7|F#m7b5|B7b9|Emaj7|C7#5|Fm7|Bbm7|Eb7|Abmaj7|Dbmaj7|Dbm6|Cm7|B07|Bbm7|Eb7|Abmaj7|Gm7b5 C7b9"],
    ["Summertime", "George Gershwin", "A minor", "sixteen16", 100, "Am6|Am6|Am6|Am6|Dm7|Dm7|E7b9|E7b9|Am6|Am6|Am6|D7|Cmaj7 Am7|Bm7b5 E7b9|Am6|E7b9"],
    ["'Round Midnight", "Thelonious Monk", "Eb minor", A, 60, "Ebm7 Cm7b5|Fm7b5 Bb7b9|Ebm7 Ab7|Bm7 E7 Bbm7 Eb7|Abm7 Db7|Ebm7 Ab7|B7|Bb7b9|Ebm7 Cm7b5|Fm7b5 Bb7b9|Ebm7 Ab7|Bm7 E7 Bbm7 Eb7|Abm7 Db7|Ebm7 Ab7|B7 Bb7b9|Ebm6|Cm7b5 F7b9|Bb7b9|Cm7b5 F7b9|Bb7b9|Abm7 Db7|Gbmaj7 B7|Fm7b5|Bb7b9|Ebm7 Cm7b5|Fm7b5 Bb7b9|Ebm7 Ab7|Bm7 E7 Bbm7 Eb7|Abm7 Db7|Ebm7 Ab7|B7 Bb7b9|Ebm6"],
    ["Take the \"A\" Train", "Billy Strayhorn", "C major", A, 160, trainA + "Dm7 G7|" + trainA + "Gm7 C7|Fmaj7|Fmaj7|Fmaj7|Fmaj7|D7|D7|Dm7|G7b9|" + trainA + "Dm7 G7"],
    ["Caravan", "Juan Tizol, Duke Ellington", "F minor", "A:16 A:16 B:16 A:16", 200, "C7b9|C7b9|C7b9|C7b9|C7b9|C7b9|C7b9|C7b9|C7b9|C7b9|C7b9|C7b9|Fm6|Fm6|Fm6|Fm6|C7b9|C7b9|C7b9|C7b9|C7b9|C7b9|C7b9|C7b9|C7b9|C7b9|C7b9|C7b9|Fm6|Fm6|Fm6|Fm6|F7|F7|F7|F7|Bb7|Bb7|Bb7|Bb7|Eb7|Eb7|Eb7|Eb7|Abmaj7|Abmaj7|Gm7b5|C7b9|C7b9|C7b9|C7b9|C7b9|C7b9|C7b9|C7b9|C7b9|C7b9|C7b9|C7b9|C7b9|Fm6|Fm6|Fm6|Fm6"],
    ["My Funny Valentine", "Richard Rodgers", "C minor", "A:8 A:8 B:8 A:12", 76, "Cm|Cm/B|Cm7/Bb|Am7b5|Abmaj7|Fm7|Dm7b5|G7b9|Cm|Cm/B|Cm7/Bb|Am7b5|Abmaj7|Fm7|Fm7|Bb7b9|Ebmaj7 Fm7|Gm7 Fm7|Ebmaj7 Fm7|Gm7 Fm7|Ebmaj7 G7|Cm7 - Bbm7 A7|Abmaj7|Dm7b5 G7b9|Cm|Cm/B|Cm7/Bb|Am7b5|Abmaj7|Dm7b5 G7b9|Cm7|Bbm7 Eb7|Abmaj7|Fm7 Bb7|Eb6|Dm7b5 G7b9"],
    ["Stella by Starlight", "Victor Young", "Bb major", "A:8 B:8 C:8 D:8", 130, "Em7b5|A7b9|Cm7|F7|Fm7|Bb7|Ebmaj7|Ab7#11|Bbmaj7|Em7b5 A7b9|Dm7|Bbm7 Eb7|Fmaj7|Em7b5 A7b9|Am7b5|D7b9|G7#5|G7#5|Cm7|Cm7|Ab7#11|Ab7#11|Bbmaj7|Bbmaj7|Em7b5|A7b9|Dm7b5|G7b9|Cm7b5|F7b9|Bbmaj7|Bbmaj7"],
    ["Satin Doll", "Duke Ellington", "C major", A, 120, satinA + "Cmaj7|C6 A7|" + satinA + "Cmaj7|C6|Gm7 C7|Gm7 C7|Fmaj7|Fmaj7|Am7 D7|Am7 D7|G7|G7|" + satinA + "Cmaj7|C6 A7"],
    ["Misty", "Erroll Garner", "Eb major", A, 66, mistyA + "Gm7 C7|Fm7 Bb7|" + mistyA + "Eb6|Eb6|Bbm7|Eb7b9|Abmaj7|Abmaj7|Am7|D7|Gm7b5 C7b9|Fm7 Bb7|" + mistyA + "Eb6|Fm7 Bb7"],
    ["A Night in Tunisia", "Dizzy Gillespie", "D minor", A, 180, "Eb7|Dm6|Eb7|Dm6|Eb7|Dm6|Em7b5 A7b9|Dm6|Eb7|Dm6|Eb7|Dm6|Eb7|Dm6|Em7b5 A7b9|Dm6|Am7b5|D7b9|Gm6|Gm6|Gm7b5|C7b9|F6|Em7b5 A7b9|Eb7|Dm6|Eb7|Dm6|Eb7|Dm6|Em7b5 A7b9|Dm6"],
    ["All of Me", "Gerald Marks, Seymour Simons", "C major", C, 140, allA + "E7|E7|Am7|Am7|D7|D7|G7|G7|" + allA + "F6|Fm6|C6|A7|Dm7|G7|C6|Dm7 G7"],
    ["What Is This Thing Called Love", "Cole Porter", "C major", A, 180, "Gm7b5|C7b9|Fm7|Fm7|Dm7b5|G7b9|Cmaj7|Cmaj7|Gm7b5|C7b9|Fm7|Fm7|Dm7b5|G7b9|Cmaj7|Cmaj7|Cm7|F7|Bbmaj7|Bbmaj7|Ab7|Ab7|Dm7b5|G7b9|Gm7b5|C7b9|Fm7|Fm7|Dm7b5|G7b9|Cmaj7|Cmaj7"],
    ["Love for Sale", "Cole Porter", "Bb minor", "A:16 A:16 B:16 A:16", 190, "Eb7|Eb7|Bbm7|Bbm7|Eb7|Eb7|Bbm7|Bbm7|Ebm7|Ab7|Dbmaj7|Gb7|Cm7b5|F7b9|Bbm7|Bbm7|Eb7|Eb7|Bbm7|Bbm7|Eb7|Eb7|Bbm7|Bbm7|Ebm7|Ab7|Dbmaj7|Gb7|Cm7b5|F7b9|Bbm7|Bbm7|Ebm7|Ab7|Dbmaj7|Bb7b9|Ebm7|Ab7|Dbmaj7|Dbmaj7|Fm7b5|Bb7b9|Ebm7|Ebm7|Gb7|Gb7|Cm7b5|F7b9|Eb7|Eb7|Bbm7|Bbm7|Eb7|Eb7|Bbm7|Bbm7|Ebm7|Ab7|Dbmaj7|Gb7|Cm7b5|F7b9|Bbm7|Bbm7"],
    ["Night and Day", "Cole Porter", "C major", "A:16 A:16 B:16", 150, "Dm7b5|G7b9|Cmaj7|Cmaj7|Dm7b5|G7b9|Cmaj7|Cmaj7|F#m7b5|Fm7|Em7|Eb07|Dm7|G7|Cmaj7|Cmaj7|Dm7b5|G7b9|Cmaj7|Cmaj7|Dm7b5|G7b9|Cmaj7|Cmaj7|F#m7b5|Fm7|Em7|Eb07|Dm7|G7|C6|Bb7|Ebmaj7|Ebmaj7|Cmaj7|Cmaj7|Ebmaj7|Ebmaj7|Cmaj7|Cmaj7|F#m7b5|Fm7|Em7|Eb07|Dm7|G7|C6|C6"],
    ["On Green Dolphin Street", "Bronislaw Kaper", "C major", C, 150, "Cmaj7|Cmaj7|Cm7|Cm7|D7/C|Dbmaj7/C|Cmaj7|Cmaj7|Dm7|G7|Cmaj7|Cmaj7|Fm7|Bb7|Ebmaj7|Dm7 G7|Cmaj7|Cmaj7|Cm7|Cm7|D7/C|Dbmaj7/C|Cmaj7|Cmaj7|Dm7 Dm7/C|Bm7b5 E7b9|Am7 Am7/G|F#m7b5 B7b9|Em7 A7|Dm7 G7|C6|Dm7 G7"],
    ["How High the Moon", "Morgan Lewis", "G major", C, 170, "Gmaj7|Gmaj7|Gm7|C7|Fmaj7|Fmaj7|Fm7|Bb7|Ebmaj7|Am7b5 D7b9|Gm7|Am7b5 D7b9|Gmaj7|Am7 D7|Bm7 Bb7|Am7 D7|Gmaj7|Gmaj7|Gm7|C7|Fmaj7|Fmaj7|Fm7|Bb7|Ebmaj7|Am7b5 D7b9|Gmaj7|Am7 D7|Bm7 Bb7|Am7 D7|G6|Am7 D7"],
    ["Georgia on My Mind", "Hoagy Carmichael", "F major", A, 70, "Fmaj7|Em7b5 A7|Dm7 Dm7/C|Bm7b5 Bbm6|Am7 D7|Gm7 C7|Am7 D7|Gm7 C7|Fmaj7|Em7b5 A7|Dm7 Dm7/C|Bm7b5 Bbm6|Am7 D7|Gm7 C7|F6|Em7b5 A7|Dm7 Gm6|Dm7 Bb7|Dm7 Gm6|Dm7 G7|Dm7 Gm6|Dm7 E7|Am7 D7|Gm7 C7|Fmaj7|Em7b5 A7|Dm7 Dm7/C|Bm7b5 Bbm6|Am7 D7|Gm7 C7|F6|Gm7 C7"],
    ["But Not for Me", "George Gershwin", "Eb major", C, 150, "F7|Fm7 Bb7|Ebmaj7|Gm7 C7|F7|Fm7 Bb7|Ebmaj7|Bbm7 Eb7|Abmaj7|Db7|Ebmaj7|Cm7|F7|F7|Fm7|Bb7|F7|Fm7 Bb7|Ebmaj7|Gm7 C7|F7|Fm7 Bb7|Ebmaj7|Bbm7 Eb7|Abmaj7|Db7|Gm7|C7|Fm7|Bb7|Eb6|Cm7"],
    ["Alone Together", "Arthur Schwartz", "D minor", "A:14 A:14 B:8 A:8", 130, "Dm6|Em7b5 A7b9|Dm6|Em7b5 A7b9|Dm6|Am7b5 D7b9|Gm7|Gm7|Bm7 E7|Gm7 C7|Fmaj7|Em7b5 A7b9|Dmaj7|Em7b5 A7b9|Dm6|Em7b5 A7b9|Dm6|Em7b5 A7b9|Dm6|Am7b5 D7b9|Gm7|Gm7|Bm7 E7|Gm7 C7|Fmaj7|Em7b5 A7b9|Dmaj7|Dmaj7|Am7b5|D7b9|Gm6|Gm6|Gm7b5|C7b9|Fmaj7|Em7b5 A7b9|Dm6|Em7b5 A7b9|Dm6|Em7b5 A7b9|Dm6 Bm7b5|Bb7 A7b9|Dm6|Em7b5 A7b9"],
    ["Cherokee", "Ray Noble", "Bb major", "A:16 A:16 B:16 A:16", 240, "Bbmaj7|Bbmaj7|Fm7|Bb7|Ebmaj7|Ebmaj7|Ab7|Ab7|Bbmaj7|Bbmaj7|C7|C7|Cm7|G7b9|Cm7|F7|Bbmaj7|Bbmaj7|Fm7|Bb7|Ebmaj7|Ebmaj7|Ab7|Ab7|Bbmaj7|Bbmaj7|C7|C7|Cm7|F7|Bb6|Bb6|C#m7|F#7|Bmaj7|Bmaj7|Bm7|E7|Amaj7|Amaj7|Am7|D7|Gmaj7|Gmaj7|Gm7|C7|Cm7|F7|Bbmaj7|Bbmaj7|Fm7|Bb7|Ebmaj7|Ebmaj7|Ab7|Ab7|Bbmaj7|Bbmaj7|C7|C7|Cm7|F7|Bb6|Bb6"],
    ["Bye Bye Blackbird", "Ray Henderson", "F major", "A:8 B:8 C:8 D:8", 140, "Fmaj7|Fmaj7|Fmaj7|Fmaj7|Fmaj7|Ab07|Gm7|C7|Gm7|Gm7|Gm7|Gm7|Gm7|C7|F6|F6|F7|F7|Am7b5|D7b9|Gm7|Bbm6|Gm7|C7|Fmaj7|Fmaj7|Am7b5|D7b9|Gm7|C7|F6|Gm7 C7"],
    ["There Will Never Be Another You", "Harry Warren", "Eb major", C, 160, "Ebmaj7|Ebmaj7|Dm7b5|G7b9|Cm7|Cm7|Bbm7|Eb7|Abmaj7|Db7|Ebmaj7|Cm7|F7|F7|Fm7|Bb7|Ebmaj7|Ebmaj7|Dm7b5|G7b9|Cm7|Cm7|Bbm7|Eb7|Abmaj7|Db7|Ebmaj7|Am7b5 D7b9|Ebmaj7 Ab7|Gm7 C7|Fm7 Bb7|Eb6"],
    ["Softly, as in a Morning Sunrise", "Sigmund Romberg", "C minor", A, 150, "Cm6|Dm7b5 G7b9|Cm6|Dm7b5 G7b9|Cm6|Dm7b5 G7b9|Cm6|Dm7b5 G7b9|Cm6|Dm7b5 G7b9|Cm6|Dm7b5 G7b9|Cm6|Dm7b5 G7b9|Cm6|Cm6|Ebmaj7|Ebmaj7|C7b9|C7b9|Fm7|F#07|G7|Dm7b5 G7b9|Cm6|Dm7b5 G7b9|Cm6|Dm7b5 G7b9|Cm6|Dm7b5 G7b9|Cm6|Dm7b5 G7b9"],
    ["Out of Nowhere", "Johnny Green", "G major", C, 150, "Gmaj7|Gmaj7|Bbm7|Eb7|Gmaj7|Gmaj7|Bm7|E7b9|Am7|E7b9|Am7|Am7|Eb7|Eb7|Am7|D7|Gmaj7|Gmaj7|Bbm7|Eb7|Gmaj7|Gmaj7|Bm7|E7b9|Am7|E7b9|Am7|Cm7 F7|Bm7 E7|Am7 D7|G6|Am7 D7"],
    ["My One and Only Love", "Guy Wood", "C major", A, 60, "Cmaj7 Am7|Dm7 G7|Cmaj7 C7|Fmaj7 Bb7|Em7 Am7|Dm7 G7|Em7 A7|Dm7 G7|Cmaj7 Am7|Dm7 G7|Cmaj7 C7|Fmaj7 Bb7|Em7 Am7|Dm7 G7|C6|F#m7b5 B7b9|Em7|F#m7b5 B7b9|Em7|F#m7b5 B7b9|Em7 Em/D#|Em7/D A7|Dm7|G7|Cmaj7 Am7|Dm7 G7|Cmaj7 C7|Fmaj7 Bb7|Em7 Am7|Dm7 G7|C6|Dm7 G7"],
    ["In a Sentimental Mood", "Duke Ellington", "F major", A, 60, "Dm Dm/C#|Dm7/C Dm6/B|Gm Gm/F#|Gm7/F A7b9|Dm7 D7b9|Gm7 C7|F6|Em7b5 A7b9|Dm Dm/C#|Dm7/C Dm6/B|Gm Gm/F#|Gm7/F A7b9|Dm7 D7b9|Gm7 C7|F6|Abm7 Db7|Dbmaj7 Bbm7|Ebm7 Ab7|Dbmaj7 Bbm7|Ebm7 Ab7|Dbmaj7 Bbm7|Ebm7 Ab7|Gm7|C7|Dm Dm/C#|Dm7/C Dm6/B|Gm Gm/F#|Gm7/F A7b9|Dm7 D7b9|Gm7 C7|F6|Em7b5 A7b9"],
    ["Just Friends", "John Klenner", "G major", C, 160, "Cmaj7|Cmaj7|Cm7|F7|Gmaj7|Gmaj7|Bbm7|Eb7|Am7|D7|Bm7|Em7|A7|A7|Am7 D7|Dm7 G7|Cmaj7|Cmaj7|Cm7|F7|Gmaj7|Gmaj7|Bbm7|Eb7|Am7|D7|F#m7b5 B7b9|Em7|A7|Am7 D7|G6|Dm7 G7"],
    ["It Could Happen to You", "Jimmy Van Heusen", "Eb major", C, 140, "Ebmaj7|Gm7b5 C7b9|Fm7|Am7b5 D7b9|Ebmaj7|Abmaj7 Db7|Gm7|C7b9|Fm7|Dm7b5 G7b9|Cm7|Cm7|F7|F7|Fm7|Bb7|Ebmaj7|Gm7b5 C7b9|Fm7|Am7b5 D7b9|Ebmaj7|Abmaj7 Db7|Gm7|C7b9|Fm7|Abm7 Db7|Ebmaj7|Gm7b5 C7b9|Fm7|Bb7|Eb6|Fm7 Bb7"],
    ["The Days of Wine and Roses", "Henry Mancini", "F major", C, 130, "Fmaj7|Eb7#11|Am7b5|D7b9|Gm7|Gm7|Bbm7|Eb7|Am7|Dm7|Gm7|C7|Em7b5|A7b9|Dm7 G7|Gm7 C7|Fmaj7|Eb7#11|Am7b5|D7b9|Gm7|Gm7|Bbm7|Eb7|Am7|Dm7 Dm7/C|Bm7b5|Bb7#11|Am7 Dm7|Gm7 C7|F6|Gm7 C7"],
    ["There Is No Greater Love", "Isham Jones", "Bb major", A, 150, "Bbmaj7|Eb7|Ab7|G7|C7|C7|Cm7|F7|Bbmaj7|Eb7|Ab7|G7|C7|Cm7 F7|Bb6|Bb6|Am7b5 D7b9|Gm7|Am7b5 D7b9|Gm7|Am7b5 D7b9|Gm7|C7|Cm7 F7|Bbmaj7|Eb7|Ab7|G7|C7|Cm7 F7|Bb6|Cm7 F7"],
    ["All Blues", "Miles Davis", "G", "G:8 C:8 D:8", 140, "G7|G7|G7|G7|G7|G7|G7|G7|C7|C7|C7|C7|G7|G7|G7|G7|D7#9|D7#9|Eb7#9|D7#9|G7|G7|G7|G7", 3],
    ["So What", "Miles Davis", "D minor", A, 136, [16, 8, 8].map((bars, i) => Array(bars).fill(["Dm7", "Ebm7", "Dm7"][i]).join("|")).join("|")],
    ["C Jam Blues", "Duke Ellington", "C major", "blues12", 160, "C7|C7|C7|C7|F7|F7|C7|A7|Dm7|G7|C7|C7 G7"],
    ["Blue Monk", "Thelonious Monk", "Bb major", "blues12", 110, "Bb7|Eb7|Bb7|Bb7|Eb7|E07|Bb7|Bb7|F7|F7|Bb7|Bb7 F7"],
    ["Billie's Bounce", "Charlie Parker", "F major", "blues12", 170, fBlues],
    ["Straight, No Chaser", "Thelonious Monk", "F major", "blues12", 160, fBlues],
    ["Solar", "Miles Davis", "C minor", "A:12", 160, "Cm6|Cm6|Gm7|C7|Fmaj7|Fmaj7|Fm7|Bb7|Ebmaj7|Ebm7 Ab7|Dbmaj7|Dm7b5 G7b9"],
    ["Oleo", "Sonny Rollins", "Bb major", "rhythm32", 220, `${rhythm}|${rhythm}${rhythmBridge}${rhythm}`],
    ["St. Thomas", "Sonny Rollins", "C major", "sixteen16", 190, "C6|Em7 A7|Dm7 G7|C6|C6|Em7 A7|Dm7 G7|C6|Em7b5|A7b9|Dm7|G7|C7 C7/E|F6 F#07|C6/G G7|C6"],
    ["Confirmation", "Charlie Parker", "F major", A, 200, "Fmaj7|Em7b5 A7b9|Dm7 G7|Cm7 F7|Bb7|Am7 D7|G7|Gm7 C7|Fmaj7|Em7b5 A7b9|Dm7 G7|Cm7 F7|Bb7|Am7 D7|Gm7 C7|F6|Cm7|F7|Bbmaj7|Bbmaj7|Ebm7|Ab7|Dbmaj7|Gm7 C7|Fmaj7|Em7b5 A7b9|Dm7 G7|Cm7 F7|Bb7|Am7 D7|Gm7 C7|F6"],
    ["Footprints", "Wayne Shorter", "C minor", "A:8 B:8 C:8", 150, "Cm7|Cm7|Cm7|Cm7|Cm7|Cm7|Cm7|Cm7|Fm7|Fm7|Fm7|Fm7|Cm7|Cm7|Cm7|Cm7|F#m7b5|F7#11|E7alt|A7alt|Cm7|Cm7|Cm7|Cm7", 3],
    ["Fly Me to the Moon", "Bart Howard", "C major", "A:16 B:16", 120, flyA + "|" + flyA],
    ["Someday My Prince Will Come", "Frank Churchill", "Bb major", C, 140, "Bbmaj7|D7#5|Ebmaj7|G7#5|Cm7|G7#5|Cm7|F7|Dm7|Db07|Cm7|F7|Dm7|Db07|Cm7|F7|Bbmaj7|D7#5|Ebmaj7|G7#5|Cm7|G7#5|Cm7|F7|Fm7|Bb7|Ebmaj7|E07|Bbmaj7/F|F7|Bb6|F7", 3],
    ["The Girl from Ipanema", "Antonio Carlos Jobim", "F major", "A:8 A:8 B:16 A:8", 130, "Fmaj7|Fmaj7|G7|G7|Gm7|Gb7#11|Fmaj7|Gb7#11|Fmaj7|Fmaj7|G7|G7|Gm7|Gb7#11|Fmaj7|Fmaj7|Gbmaj7|Gbmaj7|B7|B7|F#m7|F#m7|D7|D7|Gm7|Gm7|Eb7|Eb7|Am7|D7b9|Gm7|C7b9|Fmaj7|Fmaj7|G7|G7|Gm7|Gb7#11|Fmaj7|Gb7#11"]
  ];
  const letters = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const names = ["C1", "Db1", "D1", "Eb1", "E1", "F1", "Gb1", "G1", "Ab1", "A1", "Bb1", "B1"];
  function noteName(letter, accidental) {
    const shift = accidental === "b" ? 11 : accidental === "#" ? 1 : 0;
    return names[(letters[letter] + shift) % 12];
  }
  // The bass plays the note after a slash (C7/G gives G). "m/maj7" is a chord type, not a slash bass.
  function chordBass(text) {
    const chord = /^\s*([A-G])([b#]?)/.exec(text);
    if (!chord) return "";
    const slash = /\/([A-G])([b#]?)\s*$/.exec(text);
    return slash ? noteName(slash[1], slash[2]) : noteName(chord[1], chord[2]);
  }
  function slotFor(index, count, beats) {
    if (count === 4 && beats === 3) return Math.min(index, 2);
    return count > beats ? Math.floor((index * beats) / count) : Math.ceil((index * beats) / count);
  }
  function tidyBar(slots) {
    const used = slots.map((r, i) => (r ? i : -1)).filter((i) => i >= 0);
    if (!used.length) return null;
    if (used.length === 1) return [slots[used[0]]];
    if (slots.length === 4 && used.length === 2 && used[1] === 2) return [slots[0], slots[2]];
    return slots;
  }
  // | separates bars and commas separate beats. An empty beat or bar carries on; brackets hold alternate chords, left out here.
  function parseChords(text, beats, carry) {
    return text.replace(/\([^)]*\)/g, "").split("|").map((bar) => {
      const parts = bar.split(",").map((part) => part.trim());
      const names = Array(beats).fill("");
      const slots = Array(beats).fill("");
      if (!parts[0]) { names[0] = carry.chord; slots[0] = carry.root; }
      let lastChord = names[0];
      let lastRoot = slots[0];
      parts.forEach((part, i) => {
        const note = chordBass(part);
        const slot = slotFor(i, parts.length, beats);
        if (!note || (names[slot] && i > 0)) return;
        if (part !== lastChord) names[slot] = part;
        if (note !== lastRoot) slots[slot] = note;
        lastChord = part;
        lastRoot = note;
      });
      carry.chord = lastChord;
      carry.root = lastRoot;
      return { roots: tidyBar(slots), chords: !names[0] ? null : names.slice(1).some(Boolean) ? names : [names[0]] };
    });
  }
  function readChart(chart, beats) {
    const parsed = parseChords(chart.replace(/ /g, ",").replace(/-/g, ""), beats, { root: "", chord: "" });
    return { roots: parsed.map((bar) => bar.roots), chords: parsed.map((bar) => bar.chords) };
  }
  const composers = { autumnLeavesGm: "Joseph Kosma", sunnySideC: "Jimmy McHugh", blueBossaCm: "Kenny Dorham", iGotRhythmBb: "George Gershwin", haveYouMetMissJonesF: "Richard Rodgers" };
  const presets = {};
  const barsOf = { aaba32: 32, abac32: 32, rhythm32: 32, blues12: 12, sixteen16: 16 };
  rows.forEach(([title, composer, key, form, bpm, chart, beats = 4]) => {
    const custom = form.includes(":");
    const bars = custom ? S(form).reduce((sum, s) => sum + s.bars, 0) : barsOf[form];
    const { roots, chords } = chart ? readChart(chart, beats) : { roots: Array.from({ length: bars }, () => null) };
    if (roots.length !== bars) throw new Error(`${title}: ${roots.length} bars, expected ${bars}`);
    presets["std-" + title.toLowerCase().replace(/[^a-z0-9]+/g, "-")] = {
      title, composer, key, bpm, roots, chords, bassOctave: 0, timeSignature: String(beats),
      ...(custom ? { sections: S(form) } : { formKey: form })
    };
  });

  const existingChords = Object.fromEntries(Object.entries(existingCharts).map(([key, chart]) => [key, readChart(chart, 4)]));

  const chordsIn = (segment) => String(segment?.Chords || "");
  const styleTempo = [[/ballad/i, 66], [/slow/i, 90], [/up tempo/i, 220], [/medium up/i, 180], [/bossa|latin|samba|afro|calypso/i, 140], [/waltz/i, 150], [/funk|rock|even/i, 110]];
  const keyName = (key) => (/^[A-G][b#]?(min)?$/.test(key) ? key.replace(/min$/, "") + (key.endsWith("min") ? " minor" : " major") : key || "Key not given");

  // Sections that open with the same four bars share a letter. The file's own letters are often missing or start at B.
  function nameSections(blocks) {
    const opening = (bars) => JSON.stringify(bars.slice(0, 4).map((bar) => bar.roots));
    const seen = [];
    return blocks.map((bars) => {
      const start = opening(bars);
      if (!seen.includes(start)) seen.push(start);
      return { label: String.fromCharCode(65 + (seen.indexOf(start) % 26)), bars: bars.length };
    });
  }

  function convertSong(song) {
    const beats = song.TimeSignature ? Number.parseInt(song.TimeSignature, 10) : 4;
    if (!song.Title || !Array.isArray(song.Sections) || ![2, 3, 4, 5, 6, 7].includes(beats)) return null;
    const body = song.Sections.filter((section) => !["i", "v"].includes(section.Label));
    const used = body.length ? body : song.Sections;
    const carry = { root: "", chord: "" };
    let blocks = [];
    used.forEach((section) => {
      const main = chordsIn(section.MainSegment);
      const endings = (section.Endings || []).map(chordsIn);
      const repeats = Number(section.Repeats) || 0;
      const passes = Math.min(8, Math.max(endings.length, repeats + 1));
      for (let pass = 0; pass < passes; pass += 1) {
        // With fewer endings than passes, the endings belong to the last passes.
        const ending = endings[pass - (passes - endings.length)];
        const bars = [...(main ? parseChords(main, beats, carry) : []), ...(ending ? parseChords(ending, beats, carry) : [])];
        if (bars.length) blocks.push(bars);
      }
    });
    if (blocks.length === 1 && blocks[0].length >= 16 && blocks[0].length % 8 === 0) {
      const whole = blocks[0];
      blocks = Array.from({ length: whole.length / 8 }, (_, i) => whole.slice(i * 8, i * 8 + 8));
    }
    const bars = blocks.flat();
    const roots = bars.map((bar) => bar.roots);
    const chords = bars.map((bar) => bar.chords);
    if (!roots.length || roots.length > 256) return null;
    const sections = nameSections(blocks);
    const shape = sections.map((section) => section.label).join("");
    const notes = [];
    if (used.length < song.Sections.length) notes.push("The intro or verse is left out, so the form loops cleanly.");
    if (shape === "AAB" && sections[0].bars === sections[2].bars && sections[0].bars >= 8) notes.push("This chart stops after the B section. If the tune goes back to A, the file has left that out.");
    if (!song.TimeSignature) notes.push("The file gives no time signature, so this is set to 4/4.");
    const style = String(song.Rhythm || "");
    return {
      title: String(song.Title).replace(/^(.*?), (The|A|An)$/, "$2 $1").slice(0, 80), composer: String(song.Composer || ""), key: keyName(String(song.Key || "")),
      bpm: (styleTempo.find(([test]) => test.test(style)) || [0, 140])[1],
      timeSignature: String(beats), bassOctave: 0, sections, roots, chords, note: notes.join(" "),
      ...(/bossa|latin|samba|afro|calypso|funk|rock|even/i.test(style) && !/swing/i.test(style) ? { feel: "straight" } : {})
    };
  }
  function convertFile(data) {
    if (!Array.isArray(data) || !data.length) throw new Error("no songs");
    const songs = {};
    const skipped = [];
    data.forEach((raw, index) => {
      let song = null;
      try { song = convertSong(raw || {}); } catch (error) { /* listed as skipped */ }
      if (song) songs[`imp-${index}`] = song; else skipped.push(String(raw?.Title || `Song ${index + 1}`));
    });
    if (!Object.keys(songs).length) throw new Error("no songs");
    return { songs, skipped };
  }
  // Browser storage is small, so bars are kept as short text.
  const pack = (value) => ({ ...value, songs: Object.fromEntries(Object.entries(value.songs).map(([key, song]) => [key, {
    ...song, roots: song.roots.map((bar) => (bar || []).map((r) => r.slice(0, -1) || "-").join(" ")).join("|"),
    chords: song.chords.map((bar) => (bar || []).map((name) => name || "-").join(" ")).join("|")
  }])) });
  const unpack = (value) => value?.songs && ({ ...value, songs: Object.fromEntries(Object.entries(value.songs).map(([key, song]) => [key, {
    ...song, roots: song.roots.split("|").map((bar) => (bar ? bar.split(" ").map((r) => (r === "-" ? "" : `${r}1`)) : null)),
    // Songs imported before walking bass was added have no chords until the file is imported again.
    chords: song.chords && song.chords.split("|").map((bar) => (bar ? bar.split(" ").map((name) => (name === "-" ? "" : name)) : null))
  }])) });

  // Shown in the app under "File format". A made-up tune that uses everything an import file can hold.
  const example = `[
  {
    "Title": "Back Room Stroll",
    "Composer": "Your name",
    "Key": "F",
    "Rhythm": "Medium Swing",
    "TimeSignature": "4/4",
    "Sections": [
      {
        "Label": "A",
        "MainSegment": { "Chords": "Fmaj7|D7b9|Gm7|C7|Am7,D7|Gm7,C7" },
        "Endings": [
          { "Chords": "Fmaj7|Gm7,C7" },
          { "Chords": "F6|Cm7,F7" }
        ]
      },
      {
        "Label": "B",
        "Repeats": 1,
        "MainSegment": { "Chords": "Bbmaj7|Bbm7,,,Eb7|Am7|D7b9" }
      }
    ]
  }
]`;
  // The bass notes for one bar of chords, one slot per beat.
  function rootsFromChords(chords) {
    let last = "";
    return tidyBar(chords.map((name) => {
      const note = name ? chordBass(name) : "";
      if (!note || note === last) return "";
      last = note;
      return note;
    }));
  }
  window.FormClickLibrary = { rootsFromChords, presets, composers, existingChords, convertFile, pack, unpack, example };
})();
