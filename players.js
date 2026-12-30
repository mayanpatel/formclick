// What each player tends to do, in the words of the rules this page uses. A point with no source is my own reading.
const PLAYERS = (() => {
  const WEIMAR = ["Measured from the Weimar Jazz Database", "https://jazzomat.hfm-weimar.de/"];
  return {
    kelly: { sum: "Happy, bluesy and swinging. Short ideas you could sing back.", suits: "Blues and fast swing",
      points: [["Simple chord notes", "Builds ideas from the plain notes of the chord."], ["Says it again", "Repeats an idea and changes notes to fit the next chord."], ["Triplets and slides", "Slides into the notes that get leaned on, with quick triplets on the way."], ["Hangs on the flat seventh", "Likes to stop on a bluesy note that sounds unfinished."]], },
    evans: { sum: "Quiet and singing. One small idea, turned over and over.", suits: "Waltzes, ballads and minor tunes",
      points: [["Starts small", "Grows a solo from two or three notes."], ["Moves the beat", "Plays the same idea again, starting on a different beat."], ["Long arches", "Lines climb slowly, then come down to rest."], ["Two notes at once", "Adds a second note under the ones that need warming up."]], },
    monk: { sum: "Blunt, funny and full of holes. Few notes, all of them on purpose.", suits: "Slower blues and medium swing",
      points: [["Crushed notes", "Hits two notes right next to each other, so they rub."], ["Says it again, oddly", "Repeats one clashing sound until it becomes the idea."], ["Big silences", "Leaves long gaps where you expect notes."], ["Jumps and whole steps", "Leaps across the keyboard, or runs in whole steps on a tense chord."]], },
    cannonball: { sum: "Joyful, bluesy and quick. Long lines with a preacher's punch.", suits: "Blues and fast swing",
      points: [["Blues and gospel", "Leans on blue notes, even on tunes that aren't a blues."], ["Bebop runs", "Strings together quick lines, in the bebop tradition."], ["Notes in between", "Steps through half steps to reach the target note."], ["Scoops", "Bends up into the big notes."]], },
    desmond: { sum: "Light, dry and lyrical. Every phrase answers the one before.", suits: "Waltzes, ballads and minor tunes",
      points: [["Same shape, new place", "Repeats an idea a little higher or lower."], ["Few notes", "Leaves room, and lets a simple idea do the work."], ["High and light", "Stays in the upper part of the horn with a soft touch."], ["Laid back", "Sits a little behind the beat."]], },
    rollins: { sum: "Takes two or three notes and builds a whole solo from them.", suits: "Bossa, calypso and medium swing",
      points: [["One idea all the way", "Keeps coming back to the first idea instead of finding a new one."], ["Changes one thing", "Alters a note, the rhythm or the direction each time."], ["Rhythm first", "Moves the idea around the beat to keep it alive."], ["Short and dry", "Clips notes short, so the gaps swing too."]], },
    chambers: { sum: "Runs like a horn player, but on the bass.", suits: "Medium and fast swing, and blues",
      points: [["Outlines the chord", "You can hear the harmony with nobody else playing."], ["Half steps", "Slips through in-between notes on the way to a chord note."], ["Quick triplets", "Breaks up long runs with a fast turn."], ["Comes home low", "Drops to a low note to finish."]], },
    haden: { sum: "Plain, deep and slow. A folk song on the lowest strings.", suits: "Ballads and bossa",
      points: [["A tune you could sing", "Moves in small steps, like a folk song."], ["Keeps it simple", "Very few notes, none of them there to show off."], ["Lets it ring", "Long notes with a slow, light wobble."], ["Low weight", "Ends on two deep notes together."]], },
    lafaro: { sum: "High, quick and restless. The bass as an equal voice, not the floor.", suits: "Waltzes and minor tunes",
      points: [["Plays up high", "Makes the top of the bass part of the plan."], ["Triplets everywhere", "Whole phrases move in threes."], ["Climb, then tumble", "Goes to the highest note first, then falls in triplets."], ["Wide jumps", "Leaps between notes instead of stepping."]], },
    philly: { sum: "Crisp, witty and swinging. Snare and bass drum in conversation.", suits: "Swing, most of all fast",
      points: [["One idea, new ending", "Repeats a bar but changes how it finishes."], ["Snare and bass drum talk", "The bass drum fills the holes in the snare line."], ["Shifts the accent", "Moves the loud notes off the beat."], ["Signals the way out", "A clear last bar brings everyone back in."]], },
    roach: { sum: "Plays tunes on the drums. Clear, balanced and easy to follow.", suits: "Bossa, calypso and ballads",
      points: [["Drums with a tune", "Lines fall from snare to high tom to low tom."], ["Asks, then answers", "A question on the snare, an answer on the bass drum."], ["Repeats to be remembered", "Brings the same tune back with one small change."], ["Goes away and comes home", "A busier middle, then the first idea again."]], },
    elvin: { sum: "A rolling wave of triplets. Hands and feet as one big sound.", suits: "Waltzes and minor tunes",
      points: [["Rolling triplets", "Groups of three passed between the hands and the bass drum."], ["Leans on the middle one", "Pushes the second note of the triplet, which most drummers skip."], ["Three against four", "Plays three-beat ideas over four, so the bar line blurs."], ["Round the toms", "Moves the same pattern across the whole kit."]], },
    hancock: { sum: "Quick, open and curious. Long gaps, then a burst that goes somewhere new.", suits: "Fast modern swing, bossa and minor tunes",
      points: [["Leaves big gaps", "About a bar of silence between phrases, more than the others measured.", WEIMAR], ["Runs in half steps", "Over a third of moves are to the very next note.", WEIMAR], ["Single lines", "Mostly one clear line of eighth notes."], ["Moves the beat", "Brings an idea back a beat early or late."]], },
    gordon: { sum: "Big, warm and in no hurry. Every note sounds meant.", suits: "Medium swing, blues and ballads",
      points: [["Behind the beat", "Sits back and lets the band pull the line along."], ["Big sound", "Large and spacious, even on quick lines."], ["Starts on the off-beat", "Nearly two thirds of phrases begin between beats.", WEIMAR]], },
    brown: { sum: "Sure-footed and bluesy. The groove never leaves, even in a solo.", suits: "Blues and medium swing",
      points: [["Never loses the beat", "Clear, confident notes that carry the time."], ["Uses the whole bass", "Travels from low to high in well-shaped phrases."], ["Quick triplets", "Drops a fast three into the line to kick it along."], ["Bluesy turns", "Leans on blue notes, then walks back down."]], },
    blakey: { sum: "Drive and drama. Rolls that swell up and burst.", suits: "Blues and medium swing",
      points: [["Press rolls", "The signature sound: a buzz on the snare that swells into a hit."], ["Loud and soft", "Goes from a rumble to an explosion."], ["Feel before speed", "Simple figures played with weight."], ["Toms in threes", "Triplets rolling between the toms and the bass drum."]], }
  };
})();
