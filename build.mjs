// Bundle the server (and all its dependencies — SDK, zod, familysearch-client)
// into a single self-contained dist/index.js so installs need no build step or
// dev tools. Node built-ins stay external automatically (platform: node).
import { build } from "esbuild";
import { readFileSync, writeFileSync, rmSync, chmodSync } from "node:fs";

const { version } = JSON.parse(readFileSync("package.json", "utf8"));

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
  // One version everywhere: the MCP handshake and the User-Agent read package.json at build.
  define: { __PKG_VERSION__: JSON.stringify(version) },
  logLevel: "info",
});

// Prepend the shebang as the guaranteed first line (an esbuild banner can land
// after a generated prelude, which breaks shebang detection).
const shebang = "#!/usr/bin/env node\n";
const code = readFileSync(outfile, "utf8");
if (!code.startsWith(shebang)) writeFileSync(outfile, shebang + code);
// The bin must be executable, or a global install leaves a command the shell refuses to run.
chmodSync(outfile, 0o755);
console.log("Bundled dist/index.js");
