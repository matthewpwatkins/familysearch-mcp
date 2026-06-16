import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
export type ToolResult = CallToolResult;
export declare function ok(data: unknown): ToolResult;
export declare function errorResult(message: string): ToolResult;
/**
 * Wrap a tool handler so client errors become readable MCP error results.
 * Auth expiry is surfaced with explicit instructions to re-supply a token.
 */
export declare function handle<A>(fn: (args: A) => Promise<unknown>): (args: A) => Promise<ToolResult>;
//# sourceMappingURL=helpers.d.ts.map