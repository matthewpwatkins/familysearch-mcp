import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { handle } from "./helpers.js";
import type { ServerContext } from "../config.js";

/**
 * A generic escape hatch over the FamilySearch HTTP client. Lets a caller reach
 * ANY endpoint — including the many not wrapped by a dedicated tool — with full
 * auth, 429 throttling, and 401 handling applied. The curated tools remain the
 * ergonomic path; this exists for completeness.
 */
export function registerRawTools(server: McpServer, ctx: ServerContext): void {
  server.registerTool(
    "fs_request",
    {
      title: "Raw FamilySearch API request",
      description:
        "Call any FamilySearch platform endpoint directly. Provide a path relative to the " +
        "platform base (e.g. 'tree/persons/L123-456', 'places/description/123', " +
        "'tree/ancestry?person=L123-456'). Auth, throttling, and retries are handled for you. " +
        "Prefer the dedicated tools when one exists; use this for endpoints they don't cover. " +
        "Returns { status, headers, data }. WRITE methods (POST/PUT/DELETE) mutate live data.",
      inputSchema: {
        method: z
          .enum(["GET", "POST", "PUT", "DELETE", "HEAD"])
          .default("GET")
          .describe("HTTP method."),
        path: z
          .string()
          .min(1)
          .describe(
            "Path relative to the platform base (no leading slash, no '/platform'). " +
              "May include a query string.",
          ),
        query: z
          .record(z.string(), z.union([z.string(), z.number(), z.boolean()]))
          .optional()
          .describe("Query parameters (merged with any in the path)."),
        body: z
          .unknown()
          .optional()
          .describe("Request body for POST/PUT. Objects are JSON-serialized."),
        accept: z
          .string()
          .optional()
          .describe(
            "Override the Accept header, e.g. 'application/x-gedcomx-atom+json' for search/feeds.",
          ),
        contentType: z
          .string()
          .optional()
          .describe("Override the Content-Type header for the request body."),
      },
      annotations: { title: "Raw FamilySearch API request", readOnlyHint: false },
    },
    handle(async ({ method, path, query, body, accept, contentType }) => {
      const res = await ctx.client.http.request({
        method,
        url: path,
        ...(query ? { query } : {}),
        ...(body !== undefined ? { body } : {}),
        ...(accept ? { accept } : {}),
        ...(contentType ? { contentType } : {}),
      });
      // Surface a compact view: status, a few useful headers, and the parsed body.
      const headers: Record<string, string> = {};
      for (const key of ["content-type", "x-entity-id", "location", "x-processing-time"]) {
        const value = res.headers.get(key);
        if (value) headers[key] = value;
      }
      return { status: res.status, headers, data: res.data };
    }),
  );
}
