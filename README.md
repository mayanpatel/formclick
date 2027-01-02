# FormClick

FormClick is a form-aware metronome prototype for jazz drummers. The app is intentionally built in small, testable iterations so each practice feature can be checked before the next layer is added.

## Current Milestone: v3.22

Version 3 puts the song first. Pick a tune, press Play, and the bass and piano follow its chords. A new player starts on All of Me with both of them on. The space bar plays and stops.

- **Player bar:** song title with its key, which opens a menu, or your place in the song while it plays. Form, Time and Loop are under the title. Then Tempo (with the click settings), Jam, Drills and Mixer, and a beat strip. Only one of Tempo, Mixer and the Jam panel is open at a time, and it's still open next time if you leave it open.
- **Songs:** 50 built-in standards, search by title or composer, your own saved songs, and songs imported from a chart file on your device.
- **Bass:** Roots (whole or quarter notes) or a Walking line built from the chords, played with recorded bass notes.
- **Piano:** Auto comping or Held chords, played with recorded piano notes.
- **Drums:** a jazz drummer, off until you turn it up in the Mixer. Ride, hi-hat foot, comping that changes from chorus to chorus, fills into new sections and a crash at the top. Straight tunes get closed hi-hat and rim click. Play it with sticks or brushes. It needs no chords.
- **Mixer:** one row each for Bass, Piano, Drums, Click and Bell. Zero is off. The mixer stays as you left it when you change songs.
- **Key:** tap the key to move a song to any of the 12 keys, and back. The chart, bass, piano and solos move together, and each song remembers its key. Show chords for Bb or Eb instruments writes the chart in the player's own key while the band stays where it is.
- **Your own song:** choose Custom, pick its key, and chord editing opens on bar 1.
- **Edit chords:** in the key menu, or hold a bar. Up to four chords in a bar, picked by root, type and extension.
- **Phrases:** a melody map, from the Bell setting, or by holding a bar. Mark where each phrase starts and ends to colour the bars and hear a sound at each point.
- **Click and bell:** quarters, 2 & 4, beat 1 or off; count-in; a bell every 1, 2, 3, 4, 8 or 16 bars, at the top of each chorus, or at the start and end of every marked phrase. A small bell marks the bars where it sounds.
- **Practice tools:** click gaps and section loop.
- **Jam:** tap Jam and switch it on to play with the band to a plan. The panel has three sections, one open at a time: Listening (microphone or taps), Plan and Band (who plays, their styles and how they reply). The switch is also above the chart when the panel is closed. Your turn is silent, the chart shows what was played, and the players can answer what you tap, or what the microphone hears. The microphone only works over https or on localhost, and your last turn stays in the page's memory.
- **Plans:** start from Trade, Solo, Comp or Full tune. Trade 2s, 4s, 8s, choruses, or build up through them, with players in turn, one player or the whole band. A plan goes chorus by chorus and either loops or ends together. Change any chorus or save your own under My runs. Drummers get plans that keep time instead of playing the melody. Each song keeps its plan.
- **Tour:** opens the first time someone uses the app, and from Tour at the bottom of the page. Pick a practice problem (learn a song, timing, phrasing, the melody map or trading), and it points at each real control in turn.
- Works offline once opened online, keeps the screen awake while playing, and resumes after an audio interruption.

## Run

Open `index.html` directly in a browser, or serve this folder locally:

```sh
python3 -m http.server 4173
```

Then visit `http://localhost:4173`.

Use the localhost or hosted version when installing FormClick or testing offline mode. In Safari on iPad, choose Share, then Add to Home Screen. Open the installed app online once so its files are cached before relying on it offline.

When a file changes, change `?v=` in `index.html` and the matching line and `cacheName` in `sw.js`. The static test checks that they agree.

## Songs

The built-in songs are in `library.js` (five older ones have their roots in `app.js`). Their chords are drafts of commonly played changes and have not all been checked by ear. The list to check is in `TODO.md`.

Each built-in song is one row: title, composer, key, form, tempo, chart, and beats per bar if it isn't 4. In a chart `|` separates bars and a space separates chords. One chord fills the bar, two land on beats 1 and 3, and with three or four each takes a beat, with `-` where the previous chord carries on.

### Importing songs

Songs, then Choose file, reads a JSON list of songs. It stays in the browser on that device and is never uploaded. File format in the app shows this same example:

```json
[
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
]
```

`|` starts a new bar and `,` separates chords in it. `Bbm7,,,Eb7` holds the first chord for three beats. A section with `Endings` is played once for each ending, and `Repeats` is how many extra times a section is played.

## Test

```sh
node --test tests/*.test.js
```

`experiments/mic-trading/` is a separate page for testing trading by microphone with Piano 1. It uses the app's own listening, piano, solos and replies.

`experiments/note-model/` records you once and shows what two listening engines heard, one above the other: the base engine, and improved note recognition. You can also trade with Piano 1 using either. It uses the app's own files.

`experiments/learn-my-kit/` asks for each drum and cymbal, learns how they sound, and compares its naming with the app's. It can also record a minute of swing. It uses the app's own listening and `kit.js`, and saves the kit in the same place as the app.

`experiments/learn-my-instrument/` asks a singer, guitarist or pianist for a few known notes and chords, then checks itself on others, with and without what it learned. `instrument.js` turns the note model's output into chords or a sung line. What a setup learns is only the player's range and softest note: on recordings of 29 singers (vocadito) and 6 guitarists (GuitarSet), tuning anything else to one player didn't help.

Then check by hand on an iPad and a phone: play a song with Walking bass and piano, change song while playing, edit and save a song, reload, and open the installed app without a connection.

## Version Notes

### v3.23: Improve timing in the tour

- "Practise rudiments in time" is now "Improve timing". It explains how to practise with click gaps, then what Drills is for.
- "Trade with a band" is now "Trade and jam", to match the Jam button.

### v3.22: Change a song's key

- The key beside the song's name opens a menu: 12 keys, back to the original, and Edit chords. A gold dot there means the song isn't saved.
- Show chords for Concert, Bb or Eb instruments is remembered for every song. Chords are always edited in the band's key.
- Phrase start & end is always in the Bell list. With no phrases marked, choosing it opens phrase marking. After that, Edit phrases is below it.
- Hold a bar, or right-click it, to change its chord or start a phrase there. This works while a song plays too.
- A new Custom song asks for its key, then opens chord editing.
- The Edit button is gone. Done and Save song stay above the chart while you edit, Save song is also at the top of Songs, and your own songs there have a bin to delete them.
- Opening Tempo or Mixer closes the Jam panel, and the other way round. Jam itself stays on.
- Mixer is just its icon on every screen, and lights up while it's open.
- `keys.js` moves chords and roots between keys. `chart-menus.js` has the two menus.

### v3.21: One Jam panel

- Trading and runs are one thing: a plan. Trade is a plan of one step that loops, and settings saved before carry over.
- The panel has three sections, Listening, Plan and Band. Jam's switch is in the panel and above the chart.
- The sign above the chart is smaller.
- The Rhythm button is now called Drills.

### v3.20: Bell and Phrases

- Cues is now called Bell, and its choices say how often it rings, such as Every 4 bars or Top of chorus.
- A small bell beside the bar number marks each bar where it rings, with Jam on or off. It replaces the blue dot, which trading had hidden.
- The Cues tab in Edit is now Phrases, and Melody map in the Bell list is now Phrase start & end.

### v3.19: Simpler player bar

- Tempo and Set up are one button. Its shelf holds the tempo, Click, Count-in, Cues and Click gaps, and the button shows the tempo and the click.
- Form, Time and Loop are under the song's name. Loop is an icon with a badge for the section it repeats, and its list gives each section's bars.
- Trade is now called Jam. It still holds trading and runs.
- Mixer is the last button and has an icon. On phones and upright iPads, Mixer and Edit are just their icons.

### v3.18: Runs

Plan a song chorus by chorus from the Trade panel: head, comp, your solo, trade, head out. Four ready-made runs that suit drums or a melody instrument, one control for how many times round, your own saved ones, and an ending.

### v3.17: The Rhythm trainer

- Rhythm (now called Drills), next to Trade, tests your timing through the microphone. Table of time goes from quarter notes to groups of seven around a circle. Rudiments plays a pattern, shows it as notation with sticking, then tests you on it.
- Both end in a report of what was rushed or dragged, and by how much. From there you can practise the weakest part, or trade fours at the same tempo.
- It first plays eight clicks and times how long they take to come back, because that delay would otherwise read as dragging.
- If the app has learned your kit, Count hits on can leave out everything but one drum, such as the snare while your foot keeps time.
- `trainer-timing.js` holds the patterns, the matching and the report. `trainer.js` is the screen.

### v3.16: Six first-use fixes

- While a song plays, the chart scrolls to keep the current and next rows in view. Scroll or tap something yourself and it waits six seconds before following again. On narrower screens, whose turn it is stays in view too.
- On a phone held sideways, the whole Songs window scrolls, so you can reach every song.
- The space bar plays and stops, and so does a page-turner pedal that sends a space. It still types a space in a text box, and still presses the button you reached with Tab.
- New players start on All of Me with a walking bass and piano. Saved settings stay as they were.
- The first time trading is switched on, it asks how you'll play, then listens for one hit or note before any music starts. Check it hears you, in the Trade panel, does that again at any time.
- Credits is a screen in the app and works offline. The bass is under the MIT licence, not CC BY 3.0. The saxophone was recorded by Karoryfer Samples.

### v3.15: See your kit light up

- "Your kit is saved" shows a picture of the kit, and each drum lights up when it's heard. It starts from the drum stool, and a button switches to a view from above, where every sound has its own place and harder hits get a wider ring. The choice is remembered.
- Tap a drum to learn one of its sounds again.
- "Play freely" fills the screen with the kit and a line for each sound, so you can see what was heard and when.
- `kit-view.js` draws both pictures and the lines.

### v3.14: Learn my kit

- In the Trade panel, with the microphone and Drums chosen, "Learn my kit" asks for each drum and cymbal twice. From then on the app knows which one you hit, and not only whether it was low, middle or high.
- It works for any kit. You choose which drums you have, with a middle tom and a second crash as extras, and can skip any. What it learns is numbers, not sound, and stays on the device. You can teach one drum again, or forget the kit.
- The drummer answers on the same drums. Piano, sax and bass follow your line round the kit, from bass drum and low tom up to cymbals. The hi-hat foot counts as time, not as part of your idea. The chart draws each drum at its own height.
- In steady time a ride can pass for a crash. So a crash only counts while trading if it's at least 4 dB louder than the cymbals around it.
- Without a saved kit, nothing changes.
- `kit.js` compares hits with what was learned, and `my-kit.js` holds the setup. Its one sensitivity setting was chosen on 12 electronic kits from the [E-GMD dataset](https://magenta.tensorflow.org/datasets/e-gmd) (Google Magenta, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)). Two swing performances on those kits gave the right kind of drum 89% of the time, against 75% without a learned kit. None of the dataset is in the app.

### v3.13.1: Bass drum hits no longer go missing

- With the microphone on Drums, a quiet sound just before a bass drum, such as the pedal moving, made the app ignore the hit itself. A much louder sound now takes the quiet one's place (`replaces` in `listening.js`).

### v3.13: Improved note recognition by default

- With the microphone on Instrument, improved note recognition is on unless you switch it off. The note model (about 2.3 MB) is loaded the first time it's needed, not when the app opens.
- The base engine listens until the model is ready, and if it can't load.
- If checks take too long, or the page keeps stalling during your turn, the base engine takes over and the app offers to stay on it. That choice is remembered.
- Before this, off was the default, so an "off" saved in v3.12 isn't kept.

### v3.12: Improved note recognition

- In the Trade panel, with the microphone and Instrument chosen, there's an "Improved note recognition" switch. It's off by default, and nothing extra is loaded until it's on (about 2.3 MB, then kept for offline use).
- Each note is marked sooner, then a small note model (Basic Pitch) checks it in a background worker and corrects it, usually before the band answers. It's for single notes, not chords.
- If a device takes more than a second for each check, the app stops checking and carries on with quick guesses, and the panel says so. It tries again the next time you press play.
- `listening.js` has a `quick` option for this. `hearing.js` joins the two kinds of listening, `note-check.js` runs the worker, and `note-model/` holds the model and its licence.

### v3.11: Microphone check in the tour

- The tour's trading path asks for the microphone before the music starts, and says what to do if it's blocked.
- Piano 1 always answers in that path.

### v3.10: Voice, Instrument and checking your turn

- The microphone listens for a voice, an instrument or drums. Voice ignores breaths and consonants. Instrument picks out each new string while others are still ringing.
- Notes on the chart have names where there's room, and the note you're on shows above the chart.
- The tour's trading path uses the microphone, says what to expect from Voice, Instrument and Drums, and ends by checking your turn. Tapping and the examples are marked as demos.
- After you stop, Check your last turn plays your recording, plays what the app heard, and saves the recording.

### v3.9: Hears you better

- With the microphone on a voice or a single instrument, much quieter playing is heard, guitar included. Strummed chords count too, for their rhythm.
- Your notes are drawn as lines that grow while you hold them, at the height you played them, instead of small dots.
- If a whole turn goes by with nothing heard, the app says so.

### v3.8: Trade button

- Trade is its own button beside Edit. The switch and every trading setting are behind it, and the button stays lit while trading is on.
- On iPad and desktop the button shows and hides the panel beside the chart. On narrower screens it opens over the chart.
- Set up no longer has a Trading switch.

### v3.7: Trading mode

- Trading has a single switch in Set up and its own panel: turn length, who you trade with, and how they answer.
- Piano, sax, bass and drum players with different styles solo over the changes, and can reply to your rhythm.
- On narrower screens the panel opens over the chart from Trade settings.

### v3.6: Jazz drummer

- Drums join the bass and piano in the Mixer, off until you turn them up, with a Sticks or Brushes choice.
- The drummer comps with the piano, fills into new sections, and lays out on your turn when trading.

### v3.5: Five-path tour

- The tour now has five paths: learn a song, rudiments in time, phrasing, the melody map and trading. Each step says what to tap, then why or what to play.
- After Press play the tour waits for Next, so there is time to read what to play.
- The second melody phrase ends on beat 1 of its third bar, to show a phrase can end on any beat.
- A finished path goes back to the tour options instead of into the next path.
- Turning Loop off while playing now carries on from the bar you are on.
- Trading offers 2s, 4s, 8s and Choruses on every song.
- On a sideways iPad the bars stay large while editing.

### v3.4: Upright iPad

- On an iPad held upright the bars are a little taller and the chord names larger.

### v3.3: Steady chart size

- In landscape the chart is now the size that fits with the Mixer open, and it keeps that size when a shelf opens or closes.

### v3.2: Bigger chart in landscape

- On a wide screen held sideways, such as an iPad, the chart uses the full width and the height left under the player bar, with larger chord names.

### v3.1: Tour

- Added a guided tour in `tour.js` and `tour.css`. It covers getting lost in the tune, phrasing, the melody map, click gaps, trading, looping a section, and playing or adding songs.
- Anyone with saved settings doesn't get it on opening, and can put their settings back when they finish it.
- The tour finds controls by id and menus by value. If one is renamed, update `tour.js` too.

### v3.0: Songs First

Changed:

- New layout: a player bar on top with Tempo, Set up and Mixer shelves, and the chart below.
- Built-in songs grew from 5 to 50, with chords, search and import.
- Walking bass is back and follows the full chords. Added piano.
- The Song editor, Bass editor and Phrase map became one Edit button with Chords and Cues.
- The phrase map is now the melody map, a choice under Cues. It has its own sound.
- Removed Solo view, the Trading bass menu and the separate chorus bell switch. Set Cues to Chorus for the bell alone.
- Songs and settings saved in earlier versions are kept.
- `songs.json` is gone. Built-in songs are part of the app's code.

### v2.1: Sampled Bass and Practice Fixes

Changed:

- Bass roots use recorded acoustic bass notes and sound one octave higher than before, so they carry on iPad speakers.
- Removed the Walking bass style. Songs saved with it load with Jazz quarter pulse.
- Trade 2s, 4s and 8s keep alternating across choruses, so a 12-bar blues no longer gives you the same bars every time.
- The count-in sounds even when Click is Off.
- One online visit is enough for the app to work offline.

### v2.0: Practice Tool Upgrade

Built:

- Reworked the visual hierarchy around the form grid and active practice state.
- Added responsive tablet/mobile layouts with 44px-or-larger bar targets.
- Completed the form-aware trading choices and Band/You form overlays.
- Added automatic restore, a unified Song editor workflow, and editable phrase ranges.
- Preserved `.rollback-v2.0-before-song-editor` as the rollback point before local songs replaced named setups.
- Added mixer controls, output limiting, Solo View, wake lock, and offline installation support.
- Extracted pure form/trading logic into `core.js` with automated tests.
- Added stale visual-callback protection and an audio-permission fallback.
- Preserved `.rollback-v1.8-before-full-upgrade` as the pre-v2.0 rollback snapshot.

### v1.8: Phrase Map

Built:

- Added the first Phrase map layer for full and partial-bar visual ranges.
- Added optional cue-in and cue-out sounds for mapped phrase ranges.
- Kept the previous v1.7 layout as the rollback point before this feature.

### v1.7: Trading Bass

Built:

- Added a Trading bass control to the Trading mode panel.
- Split click/cue muting from bass muting during trading sections.
- Let bass continue across the full form during Trade 4s or Trade 8s when Trading bass is set to Full form.
- Kept Band only available for the previous support-mute behavior.
- Moved Section loop into its own panel outside Trading mode.

### v1.6.1: Trading Panel Cleanup

Changed:

- Renamed Practice mode to Trading mode.
- Removed Goal deck and Goal readout.
- Removed Chorus goals mode.

### v1.6: Practice Modes and Loops

Built:

- Practice mode selector with Normal, Trade 4s, Trade 8s, and Chorus goals.
- Chorus goal prompt decks for phrasing, vocabulary, and time feel.
- Section loop selector generated from the current form.
- Trading modes mute support sounds during You blocks while the form keeps moving.

### v1.5.9: Preset Bass Octave

Built:

- Song presets can define `bassOctave`.
- Applying a song preset updates the Bass octave control.
- The Bass octave control remains editable after preset selection.

### v1.5.8: Whole Notes Keyboard Bass

Built:

- Whole notes now use the keyboard bass sound.
- Removed the separate Keyboard whole notes option.
- Bass volume defaults higher.
- Added Bass octave control beside volume.

### v1.5.7: Keyboard Whole Notes

Built:

- Keyboard whole-note bass style.
- Sustained sine/triangle voice with a short keyboard-style attack.
- Uses the same whole-bar and split-bar timing as Whole notes.

### v1.5.6: Blue Bossa Preset

Built:

- Blue Bossa song preset in C minor.
- 16-bar A/B form for Blue Bossa.
- Preset fills all 16 bass-root labels.

### v1.5.5: Sunny Side and Style Cleanup

Built:

- Sunny Side of the Street preset in C major.
- Whole notes restored as the default bass style.
- Removed Rock eighths.
- Walking bass and Jazz quarter pulse have slightly longer sustain.

### v1.5.4: Sustained Whole Notes

Built:

- Dedicated sustained bass voice for Whole notes.
- Whole-note bass now holds through most of the bar.
- Walking bass keeps the shorter sampled articulation.

### v1.5.3: Walking Bass Lite

Built:

- Walking bass style as the default bass style.
- Quarter-note line using root, inner motion, fifth, and chromatic approach to the next assigned bar root.
- Simple velocity shaping so beat 1 speaks more strongly.

### v1.5.2: Lightweight Sampled Bass

Built:

- Runtime-generated plucked bass sample buffers for each root.
- Sample playback path before the synth fallback.
- Reused sample buffers so repeated notes stay lightweight.

### v1.5.1: Better Bass Tone

Built:

- Two-oscillator bass voice with a round fundamental and subtle harmonic bite.
- Moving low-pass filter and faster pluck envelope.
- Short filtered transient for a more fingered attack.
- Song presets now auto-enable Bass editor.

### v1.5: Song Preset Layer

Built:

- Song preset panel above Bass editor.
- Autumn Leaves preset in G minor.
- Preset application fills the 32-bar form and explicit bass-root labels.

### v1.4.3: Explicit Bar Playback

Changed:

- Bass editor opens the selected-bar panel immediately.
- Added a Set button so default-looking roots, such as C on bar 1, can be explicitly assigned.
- Bass notes only play on bars with explicit saved roots.

### v1.4.2: Bar-Driven Bass Roots

Changed:

- Removed Bass roots and Single root controls.
- Whole notes is now the default bass style.

### v1.4.1: Bass Editor Bug Fixes

Fixed:

- Bar 1 now shows a bass root label when its editable value matches the default form root.
- Split bars now trigger a second-half bass note in ballad style instead of sustaining only the first root.

### v1.4: Bass Editor Cleanup

The bass controls now sit under the form editor, and Bass editor replaces the separate Bass on/off checkbox.

Built:

- Bass editor toggle as the single switch for bass playback and bar-root editing.
- Bass style and volume hidden inside the Bass editor.
- Bass editor controls stay hidden until the editor is enabled.

### v1.3: Bar Root Editor

The first lightweight sequencer editing milestone is complete.

Built:

- Bass editor toggle.
- Click-to-select bars in the form grid.
- Whole-bar root assignment.
- Optional split half-bar roots.
- Clear button for returning a bar to the default bass root behavior.
- Custom root labels on edited bars.

### v1.2: Form-Aware Bass Roots

Phase 2 bass is complete.

Built:

- Form-aware bass root fallback.
- Preset-aware section root maps.
- Current bass root readout beside the phrase readout.
- Simple root movement for blues, AABA, ABAC, rhythm changes, 16-bar tune, and modal/vamp forms.

### v1.1: Bass Pulse Layer

Phase 1 bass is complete.

Built:

- Bass on/off toggle.
- Bass volume control.
- Root note selector, default C.
- Style selector with jazz quarter pulse, rock eighths, and whole notes.
- Basic synthesized bass sound locked to the existing metronome scheduler.

### v1.0: Form-Aware Metronome

The first milestone established the core practice tool: transport, tempo, click modes, count-in, cue intervals, top-of-chorus bell, form presets, and the live jazz form grid.

## Bassline Development Cycle

The bassline should be added as a practice layer, not as a full backing-track engine. Each phase should be small enough to test by playing along for a few minutes.

### Phase 1: Bass Pulse Layer

Goal: add a simple, reliable bass pulse that locks to the existing metronome scheduler.

Status: complete in v1.1.

Build:

- Bass on/off toggle.
- Bass volume control.
- Root note selector, default C.
- Style selector with three simple patterns: jazz quarter notes, rock eighth notes, and whole notes.
- Basic synthesized bass sound.

Test:

- Start/stop keeps bass and click aligned.
- BPM changes do not drift.
- Bass volume can sit under the click.
- Jazz quarter pulse and whole-note patterns feel clearly different.

Done when:

- You can practice a full 32-bar AABA form with click cues and a stable bass pulse.

### Phase 2: Form-Aware Bass Roots

Goal: make the bassline reflect the form without requiring full chord charts yet.

Status: complete in v1.2.

Build:

- Section root mapping, such as A = C and B = F.
- Preset-aware roots for blues and modal/vamp forms.
- Optional fifth movement for simple bass motion.
- Visual root label per current section.

Test:

- Roots change at the right section boundaries.
- 12-bar blues feels like I / IV / V rather than one static note.
- AABA and ABAC forms make the bridge feel different.

Done when:

- The bassline helps you hear the form, not just the tempo.

### Phase 2.5: Bar Root Editor

Goal: allow lightweight root sequencing before full chord-symbol entry.

Status: complete in v1.3.

Build:

- Click a bar in edit mode.
- Assign one root for the whole bar.
- Optionally split the bar into first-half and second-half roots.
- Show custom roots directly on edited bars.

Test:

- Custom roots override the form root map.
- Split roots change halfway through a bar.
- Clear restores the default root behavior.

### Phase 3: Style Expansion and Practice Control

Goal: add musical variety while keeping the controls clear.

Build:

- Add funk and Latin-style patterns.
- Add simple/busy variation control.
- Add bass mute option for gap-style practice.
- Save bass settings inside practice presets.

Test:

- Each style has a recognizable rhythmic identity.
- Muting the bass helps independence practice without breaking the form display.
- Saved presets recall click, cue, form, and bass settings together.

Done when:

- FormClick can switch between jazz, rock, funk, Latin, and ballad practice feels without becoming cluttered.

## Future Iterations

1. Add local saved presets.
2. Add a custom form builder.
3. Add gap-click and random mute modes.
4. Add fullscreen solo mode.

## Credits

These are also in the app, under Credits. Change both together.

- Bass: [Fluid (R3) SoundFont](https://github.com/gleitz/midi-js-soundfonts) acoustic bass, copyright 2000-2002, 2008 Frank Wen, [MIT licence](https://raw.githubusercontent.com/musescore/MuseScore/3.x/share/sound/FluidR3Mono_License.md), turned into MP3s by Benjamin Gleitzman. The licence is in full in the app's Credits.
- Piano: [Salamander Grand Piano V3](https://archive.org/details/SalamanderGrandPianoV3) by Alexander Holm, notes shortened and compressed for this app, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/).
- Drums: [Virtuosity Drums](https://github.com/sfzinstruments/virtuosity_drums) by Versilian Studios, played by Austin McMahon, hits shortened and compressed for this app, [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/).
- Brushes: [Swirly Drums](https://github.com/sfzinstruments/karoryfer.swirly-drums) by Karoryfer Samples, hits and sweeps shortened, mixed and compressed for this app, [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/).
- Saxophone: recorded by [Karoryfer Samples](https://www.karoryfer.com/karoryfer-samples), edited by Nicholaus Brosowsky for [tonejs-instruments](https://github.com/nbrosowsky/tonejs-instruments), notes evened out, shortened and compressed for this app, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/).
- Solo habits: contains information from the [Weimar Jazz Database](https://jazzomat.hfm-weimar.de/) (Jazzomat Research Project), which is made available here under the [Open Database License (ODbL)](https://opendatacommons.org/licenses/odbl/1-0/). Only totals are used, never the notes of a recorded solo.
- Improved note recognition: [Basic Pitch](https://github.com/spotify/basic-pitch-ts) by Spotify, run with [TensorFlow.js](https://www.tensorflow.org/js) by Google, both [Apache 2.0](https://www.apache.org/licenses/LICENSE-2.0).
- Typeface: [Inter](https://github.com/rsms/inter) by The Inter Project Authors, [SIL Open Font License](https://openfontlicense.org).
