const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const app = fs.readFileSync(path.join(root, "app.js"), "utf8");
const coreSource = fs.readFileSync(path.join(root, "core.js"), "utf8");
const manifest = JSON.parse(fs.readFileSync(path.join(root, "manifest.webmanifest"), "utf8"));

const ids = Array.from(html.matchAll(/id="([^"]+)"/g), (match) => match[1]);
assert.equal(new Set(ids).size, ids.length, "HTML IDs should be unique");

const idSelectors = Array.from(app.matchAll(/document\.querySelector\("#([^"]+)"\)/g), (match) => match[1]);
idSelectors.forEach((id) => {
  assert.ok(ids.includes(id), `Missing HTML element for #${id}`);
});

["song-editor-title", "song-editor-key", "song-editor-form", "song-editor-sections", "use-song-draft", "save-song", "delete-song"].forEach((id) => {
  assert.ok(ids.includes(id), `Missing Song editor control #${id}`);
});

assert.ok(ids.includes("trading-bass-help"), "Missing Trading bass explanation tooltip");
assert.ok(ids.includes("bass-editor-hint"), "Missing Bass editor guidance");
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
  .concat("songs.json")
  .forEach((asset) => {
    assert.ok(cachedFiles.includes(asset), `sw.js must cache the exact address the page requests: ${asset}`);
  });

assert.match(html, /creativecommons\.org\/licenses\/by\/3\.0/, "The bass samples need their CC BY 3.0 credit");

console.log("static tests passed");
