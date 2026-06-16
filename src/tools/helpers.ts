import { FSApiError, FSAuthError } from "familysearch-client";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";

export type ToolResult = CallToolResult;

export function ok(data: unknown): ToolResult {
  const text =
    typeof data === "string" ? data : JSON.stringify(data, null, 2);
  return { content: [{ type: "text", text }] };
}

export function errorResult(message: string): ToolResult {
  return { content: [{ type: "text", text: message }], isError: true };
}

/**
 * Wrap a tool handler so client errors become readable MCP error results.
 * Auth expiry is surfaced with explicit instructions to re-supply a token.
 */
export function handle<A>(
  fn: (args: A) => Promise<unknown>,
): (args: A) => Promise<ToolResult> {
  return async (args: A) => {
    try {
      return ok(await fn(args));
    } catch (err) {
      if (err instanceof FSAuthError) {
        return errorResult(
          `Authentication error: ${err.message}\n\n` +
            "Call the `set_access_token` tool with a fresh FamilySearch session token " +
            "(copy it from a logged-in familysearch.org browser session).",
        );
      }
      if (err instanceof FSApiError) {
        return errorResult(
          `FamilySearch API error (HTTP ${err.status}): ${err.message}`,
        );
      }
      return errorResult(
        `Unexpected error: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  };
}
