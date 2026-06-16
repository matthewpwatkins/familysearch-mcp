import { FSApiError, FSAuthError } from "familysearch-client";
export function ok(data) {
    const text = typeof data === "string" ? data : JSON.stringify(data, null, 2);
    return { content: [{ type: "text", text }] };
}
export function errorResult(message) {
    return { content: [{ type: "text", text: message }], isError: true };
}
/**
 * Wrap a tool handler so client errors become readable MCP error results.
 * Auth expiry is surfaced with explicit instructions to re-supply a token.
 */
export function handle(fn) {
    return async (args) => {
        try {
            return ok(await fn(args));
        }
        catch (err) {
            if (err instanceof FSAuthError) {
                return errorResult(`Authentication error: ${err.message}\n\n` +
                    "Call the `set_access_token` tool with a fresh FamilySearch session token " +
                    "(copy it from a logged-in familysearch.org browser session).");
            }
            if (err instanceof FSApiError) {
                return errorResult(`FamilySearch API error (HTTP ${err.status}): ${err.message}`);
            }
            return errorResult(`Unexpected error: ${err instanceof Error ? err.message : String(err)}`);
        }
    };
}
//# sourceMappingURL=helpers.js.map