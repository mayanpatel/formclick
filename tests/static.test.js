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

["song-editor-title", "song-editor-key", "song-editor-form", "song-editor-sections", "use-song-draft", "save-song", "delete-song"].forEach((id) => {
  assert.ok(ids.includes(id), `Missing Song editor control #${id}`);
});

const styles = Array.from(html.matchAll(/href="([^"?]+\.css)/g), (match) => fs.readFileSync(path.join(root, match[1]), "utf8")).join("\n");
const player = fs.readFileSync(path.join(root, "player.js"), "utf8");
const tour = fs.readFileSync(path.join(root, "tour.js"), "utf8");
const libraryUi = fs.readFileSync(path.join(root, "library-ui.js"), "utf8");
[...Array.from(player.matchAll(/\$\("([\w-]+)"\)/g)), ...Array.from(libraryUi.matchAll(/\$\("([\w-]+)"\)/g)), ...Array.from(tour.matchAll(/(?:\$|menu)\("([\w-]+)"/g))]
  .map((match) => match[1])
  .filter((id) => id !== "tune-key" && id !== "practice-said")
  .forEach((id) => assert.ok(ids.includes(id), `Missing HTML element for #${id}`));

// Songs and settings already saved on someone's device are kept under these names. Renaming one loses them.
["formclick-state-v2", "formclick-local-songs-v1", "formclick-setups-v1", "formclick-imported-v1", "formclick-custom-v1"].forEach((key) => {
  assert.ok(app.includes(`"${key}"`), `Saved data key missing: ${key}`);
});
assert.match(app, /core\.resolveSongFormDefinition\(/, "Song presets should resolve known forms and custom sections");
assert.match(coreSource, /function normalizeSongSections\(/, "Song presets should validate custom sections");

["setup-preset", "setup-name", "setup-form", "setup-sections", "use-practice-setup", "save-setup", "delete-setup", "custom-form-name", "custom-form-sections", "apply-custom-form", "remove-custom-form"].forEach((id) => {
  assert.ok(!ids.includes(id), `Obsolete duplicate setup control still present: #${id}`);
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
  .concat(Array.from(styles.matchAll(/url\("([^"]+)"\)/g), (match) => match[1]))
  .forEach((asset) => {
    assert.ok(cachedFiles.includes(asset), `sw.js must cache the exact address the page requests: ${asset}`);
  });

const readme = fs.readFileSync(path.join(root, "README.md"), "utf8");
const credits = readme.slice(readme.indexOf("## Credits"));
assert.match(html, /formclick#credits/, "The app links to the credits");
["Frank Wen", "Alexander Holm", "creativecommons.org/licenses/by/3.0", "Inter Project Authors", "openfontlicense.org"].forEach((name) => {
  assert.ok(credits.includes(name), `README credits should name ${name}`);
});

console.log("static tests passed");
