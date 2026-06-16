import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { ServerContext } from "../config.js";
/**
 * A generic escape hatch over the FamilySearch HTTP client. Lets a caller reach
 * ANY endpoint — including the many not wrapped by a dedicated tool — with full
 * auth, 429 throttling, and 401 handling applied. The curated tools remain the
 * ergonomic path; this exists for completeness.
 */
export declare function registerRawTools(server: McpServer, ctx: ServerContext): void;
//# sourceMappingURL=raw.d.ts.map