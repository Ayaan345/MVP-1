import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";

const source = resolve("node_modules/mediainfo.js/dist/MediaInfoModule.wasm");
const directory = resolve("public/vendor");
const destination = resolve(directory, "MediaInfoModule.wasm");

if (!existsSync(source)) {
  throw new Error("MediaInfo WebAssembly binary was not found. Run npm install before starting or building ReelManifest.");
}
mkdirSync(directory, { recursive: true });
copyFileSync(source, destination);
process.stdout.write("MediaInfo WebAssembly asset prepared.\n");