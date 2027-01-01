// Makes vendor/tensors.js and vendor/model.js. Only needed to change versions.
//   npm i @spotify/basic-pitch@1.0.1 @tensorflow/tfjs-core@4.22.0 @tensorflow/tfjs-converter@4.22.0 @tensorflow/tfjs-backend-wasm@4.22.0 esbuild
//   node build.js <path to that node_modules>
const fs = require("fs");
const path = require("path");
const modules = path.resolve(process.argv[2]);
const read = (name) => fs.readFileSync(path.join(modules, name));
require(path.join(modules, "esbuild")).buildSync({
  stdin: {
    contents: `import { tensor, setBackend, ready, env } from "@tensorflow/tfjs-core";
import { loadGraphModel } from "@tensorflow/tfjs-converter";
import { setWasmPaths } from "@tensorflow/tfjs-backend-wasm";
globalThis.FormClickTensors = { tensor, setBackend, ready, env, loadGraphModel, setWasmPaths };`,
    resolveDir: path.dirname(modules)
  },
  bundle: true, minify: true, format: "iife", platform: "browser", outfile: path.join(__dirname, "tensors.js"),
  external: ["fs", "path", "os", "crypto", "worker_threads", "util", "perf_hooks", "string_decoder"],
  banner: { js: "// TensorFlow.js 4.22.0 (core, converter, wasm backend), Google, Apache License 2.0. Bundled by build.js." }
});
const model = JSON.parse(read("@spotify/basic-pitch/model/model.json"));
fs.writeFileSync(path.join(__dirname, "model.js"), `// Basic Pitch 1.0.1 by Spotify, Apache License 2.0, https://github.com/spotify/basic-pitch-ts
// and the TensorFlow.js 4.22.0 WebAssembly program, Google, Apache License 2.0. Packed by build.js, not changed.
globalThis.FormClickNoteModel = ${JSON.stringify({
    format: model.format, topology: model.modelTopology, signature: model.signature, specs: model.weightsManifest[0].weights,
    weights: read("@spotify/basic-pitch/model/group1-shard1of1.bin").toString("base64"),
    wasm: read("@tensorflow/tfjs-backend-wasm/dist/tfjs-backend-wasm-simd.wasm").toString("base64")
  })};
`);
