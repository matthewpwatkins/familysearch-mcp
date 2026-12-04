#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { buildContext } from "./config.js";
import { registerAuthTools } from "./tools/auth.js";
import { registerReadTools } from "./tools/read.js";
import { registerWriteTools } from "./tools/write.js";
import { registerRawTools } from "./tools/raw.js";
import { installSignInUserAgent } from "./signInUserAgent.js";

async function main(): Promise<void> {
  installSignInUserAgent();
  const ctx = buildContext();

  const server = new McpServer({
    name: "familysearch-mcp-server",
    version: __PKG_VERSION__,
  });

  registerAuthTools(server, ctx);
  registerReadTools(server, ctx);
  registerWriteTools(server, ctx);
  registerRawTools(server, ctx);

  const transport = new StdioServerTransport();
  await server.connect(transport);

  // stdout is the MCP channel; log to stderr only.
  process.stderr.write(
    `FamilySearch MCP server started (environment: ${ctx.environment}).\n`,
  );
}

main().catch((err) => {
  process.stderr.write(
    `Fatal error starting FamilySearch MCP server: ${
      err instanceof Error ? err.stack ?? err.message : String(err)
    }\n`,
  );
  process.exit(1);
});
