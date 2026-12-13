import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
// Serve the pinned Vosk worker separately. Its Emscripten bindings need dynamic
// functions, but the page and all other scripts retain the strict page policy.
const require = createRequire(import.meta.url);
const bundle = readFileSync(require.resolve("vosk-browser"), "utf8");
const match = bundle.match(
  /var WorkerFactory = createBase64WorkerFactory\('([A-Za-z0-9+/=]+)'[^;]*;/,
);
if (!match)
  throw new Error("Unexpected vosk-browser package. Install with npm ci.");
const worker = Buffer.from(match[1], "base64");
const client = bundle.replace(
  match[0],
  `function WorkerFactory(){return new Worker('/runtime/recognizer.js')}`,
);
export function speechAssets(app) {
  app.get("/runtime/vosk.js", (_req, res) => res.type("js").send(client));
  app.get("/runtime/recognizer.js", (_req, res) => {
    res
      .set(
        "Content-Security-Policy",
        "default-src 'none'; script-src 'self' 'unsafe-eval'; connect-src 'self'",
      )
      .type("js")
      .send(worker);
  });
}
