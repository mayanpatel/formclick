const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const app = fs.readFileSync(path.join(root, "app.js"), "utf8");
const coreSource = fs.readFileSync(path.join(root, "core.js"), "utf8");
const manifest = JSON.parse(fs.readFileSync(path.join(root, "manifest.webmanifest"), "utf8"));

const ids = Array.from(html.matchAll(/\bid="([^"]+)"/g), (match) => match[1]);
assert.equal(new Set(ids).size, ids.length, "HTML IDs should be unique");

const idSelectors = Array.from(app.matchAll(/document\.querySelector\("#([^"]+)"\)/g), (match) => match[1]);
idSelectors.forEach((id) => {
  assert.ok(ids.includes(id), `Missing HTML element for #${id}`);
});

["song-editor-title", "song-editor-key", "song-editor-form", "song-editor-sections", "use-song-draft", "save-song", "library-now", "edit-done"].forEach((id) => {
  assert.ok(ids.includes(id), `Missing Song editor control #${id}`);
});

const styles = Array.from(html.matchAll(/href="([^"?]+\.css)/g), (match) => fs.readFileSync(path.join(root, match[1]), "utf8")).join("\n");
const player = fs.readFileSync(path.join(root, "player.js"), "utf8");
const tour = fs.readFileSync(path.join(root, "tour.js"), "utf8");
const libraryUi = fs.readFileSync(path.join(root, "library-ui.js"), "utf8");
[...Array.from(player.matchAll(/\$\("([\w-]+)"\)/g)), ...Array.from(libraryUi.matchAll(/\$\("([\w-]+)"\)/g)), ...Array.from(tour.matchAll(/(?:\$|menu)\("([\w-]+)"/g))]
  .map((match) => match[1])
  .filter((id) => !["practice-said", "key-menu"].includes(id)) // chart-menus.js makes the key menu
  .forEach((id) => assert.ok(ids.includes(id), `Missing HTML element for #${id}`));

// Songs and settings already saved on someone's device are kept under these names. Renaming one loses them.
["formclick-state-v2", "formclick-local-songs-v1", "formclick-setups-v1", "formclick-imported-v1", "formclick-custom-v1", "formclick-song-keys-v1", "formclick-reads-v1"].forEach((key) => {
  assert.ok(app.includes(`"${key}"`), `Saved data key missing: ${key}`);
});
assert.match(app, /core\.resolveSongFormDefinition\(/, "Song presets should resolve known forms and custom sections");
assert.match(coreSource, /function normalizeSongSections\(/, "Song presets should validate custom sections");

["setup-preset", "setup-name", "setup-form", "setup-sections", "use-practice-setup", "save-setup", "delete-setup", "custom-form-name", "custom-form-sections", "apply-custom-form", "remove-custom-form"].forEach((id) => {
  assert.ok(!ids.includes(id), `Obsolete duplicate setup control still present: #${id}`);
});

// Form, Time and Loop sit under the song's name. The click's settings share the tempo's shelf.
const between = (from, to) => html.slice(html.indexOf(from), html.indexOf(to, html.indexOf(from)));
["form-preset", "time-signature", "section-loop"].forEach((id) => assert.ok(between('class="song-bits"', 'class="bar-buttons"').includes(`id="${id}"`), `#${id} should be under the song's name`));
["bpm", "tap-tempo", "click-mode", "count-in", "cue-interval", "click-gaps"].forEach((id) => assert.ok(between('id="tempo-panel"', 'id="mixer-panel"').includes(`id="${id}"`), `#${id} should be in the tempo shelf`));
Array.from(html.matchAll(/data-fold="[^"]+"[^>]*aria-controls="([^"]+)"/g)).forEach(([, id]) => assert.ok(ids.includes(id), `Missing shelf #${id}`));

// The bell beside a bar's number was once hidden by another stylesheet.
fs.readdirSync(root).filter((file) => file.endsWith(".css")).forEach((file) => {
  assert.doesNotMatch(fs.readFileSync(path.join(root, file), "utf8"), /\.has-bell[^{}]*\{[^}]*display:\s*none/, `${file} should not hide the bell`);
});

const localAssets = [
  ...Array.from(html.matchAll(/(?:src|href)="([^"#]+)"/g), (match) => match[1]),
  ...manifest.icons.map((icon) => icon.src)
]
  .map((asset) => asset.split("?")[0])
  .filter((asset) => asset && !asset.startsWith("http"));

localAssets.forEach((asset) => {
  assert.ok(fs.existsSync(path.join(root, asset)), `Missing local asset: ${asset}`);
});

const serviceWorker = fs.readFileSync(path.join(root, "sw.js"), "utf8");
const cachedFiles = Array.from(serviceWorker.matchAll(/^  "\.\/([^"]*)",?$/gm), (match) => match[1]);
Array.from(html.matchAll(/(?:src|href)="([^"#]+)"/g), (match) => match[1])
  .filter((asset) => !asset.startsWith("http"))
  .concat(Array.from(styles.matchAll(/url\("((?!data:)[^"]+)"\)/g), (match) => match[1]))
  .forEach((asset) => {
    assert.ok(cachedFiles.includes(asset), `sw.js must cache the exact address the page requests: ${asset}`);
  });

// The Rhythm trainer fetches its own stylesheet, and looks for its own elements.
const trainer = fs.readFileSync(path.join(root, "trainer.js"), "utf8");
assert.ok(cachedFiles.includes(trainer.match(/href="(trainer\.css[^"]*)"/)[1]), "sw.js must cache the trainer's stylesheet");
Array.from(trainer.matchAll(/\$\("([\w-]+)"\)/g)).forEach(([, id]) => assert.ok(trainer.includes(`id="${id}"`), `Missing trainer element #${id}`));

const readme = fs.readFileSync(path.join(root, "README.md"), "utf8");
const credits = readme.slice(readme.indexOf("## Credits"));
// The credits have to be readable offline, so they're in the page as well as the README.
const creditsScreen = html.slice(html.indexOf('<dialog id="credits"'), html.indexOf("</dialog>", html.indexOf('<dialog id="credits"')));
["Frank Wen", "Alexander Holm", "Karoryfer Samples", "Nicholaus Brosowsky", "Weimar Jazz Database", "Open Database License (ODbL)", "Spotify", "creativecommons.org/licenses/by/3.0", "Inter Project Authors", "openfontlicense.org"].forEach((name) => {
  assert.ok(credits.includes(name), `README credits should name ${name}`);
  assert.ok(creditsScreen.includes(name), `The Credits screen should name ${name}`);
});
// The bass's licence asks for its notice and wording to come with every copy.
["Copyright (c) 2000-2002, 2008 Frank Wen", "Permission is hereby granted, free of charge", "shall be included in all copies", "WITHOUT WARRANTY OF ANY KIND"].forEach((words) => assert.ok(creditsScreen.includes(words), `The Credits screen should include: ${words}`));

// A new player's first Play needs a song that exists.
const firstSong = app.match(/function startWithBand\(\) \{\s+applySongPreset\("([^"]+)"\)/)?.[1];
globalThis.window = globalThis;
require("../library.js");
assert.ok(globalThis.FormClickLibrary.presets[firstSong], "New players should start on a built-in song");

console.log("static tests passed");
