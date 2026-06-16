// Bundle the server (and all its dependencies — SDK, zod, familysearch-client)
// into a single self-contained dist/index.js so installs need no build step or
// dev tools. Node built-ins stay external automatically (platform: node).
import { build } from "esbuild";
import { readFileSync, writeFileSync, rmSync } from "node:fs";

const outfile = "dist/index.js";
rmSync("dist", { recursive: true, force: true });
await build({
  entryPoints: ["src/index.ts"],
  bundle: true,
  platform: "node",
  format: "esm",
  target: "node18",
  outfile,
  // esbuild bundles everything by default; nothing is marked external.
  logLevel: "info",
});

// Prepend the shebang as the guaranteed first line (an esbuild banner can land
// after a generated prelude, which breaks shebang detection).
const shebang = "#!/usr/bin/env node\n";
const code = readFileSync(outfile, "utf8");
if (!code.startsWith(shebang)) writeFileSync(outfile, shebang + code);
console.log("Bundled dist/index.js");
