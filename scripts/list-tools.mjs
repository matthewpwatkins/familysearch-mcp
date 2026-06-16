// Spawns the built MCP server over stdio, lists its tools, and exits.
// Usage: node scripts/list-tools.mjs
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const serverEntry = join(here, "..", "dist", "index.js");

const transport = new StdioClientTransport({
  command: process.execPath,
  args: [serverEntry],
  // No token needed just to list tools.
  env: { ...process.env, FS_ENVIRONMENT: process.env.FS_ENVIRONMENT ?? "integration" },
});

const client = new Client({ name: "list-tools-script", version: "0.0.0" });
await client.connect(transport);
const { tools } = await client.listTools();
console.log(`Connected. ${tools.length} tools registered:\n`);
for (const t of tools) {
  console.log(`- ${t.name}: ${t.description?.split("\n")[0] ?? ""}`);
}
await client.close();
