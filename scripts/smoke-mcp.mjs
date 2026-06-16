// End-to-end MCP test: connects to the server, lists tools, sets the token,
// and calls get_current_user + fs_request through the MCP protocol.
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const serverEntry = join(here, "..", "dist", "index.js");
const token = process.env.FS_ACCESS_TOKEN;

const transport = new StdioClientTransport({
  command: process.execPath,
  args: [serverEntry],
  env: { ...process.env, FS_ENVIRONMENT: process.env.FS_ENVIRONMENT ?? "beta" },
});
const client = new Client({ name: "smoke-mcp", version: "0.0.0" });
await client.connect(transport);

const { tools } = await client.listTools();
console.log(`Tools registered: ${tools.length}`);

if (token) {
  const set = await client.callTool({ name: "set_access_token", arguments: { token } });
  console.log(`set_access_token: ${set.content?.[0]?.text?.split("\n")[0]}`);

  const cur = await client.callTool({ name: "get_current_user", arguments: {} });
  const curText = cur.content?.[0]?.text ?? "";
  console.log(`get_current_user: ${curText.includes("personId") ? curText.match(/"personId":\s*"([^"]+)"/)?.[0] : curText.slice(0, 80)}`);

  const raw = await client.callTool({
    name: "fs_request",
    arguments: { method: "GET", path: "tree/ancestry", query: { person: "KWF9-ZWY", generations: 2 } },
  });
  const rawText = raw.content?.[0]?.text ?? "";
  let personCount = "?";
  try {
    const parsed = JSON.parse(rawText);
    personCount = parsed.data?.persons?.length ?? "?";
  } catch {}
  console.log(`fs_request GET tree/ancestry: status in body, persons=${personCount}, isError=${raw.isError ?? false}`);
} else {
  console.log("(no FS_ACCESS_TOKEN — skipped live tool calls)");
}

await client.close();
