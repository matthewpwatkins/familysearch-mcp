import { homedir } from "node:os";
import { join } from "node:path";
import { FamilySearchClient, FileTokenStore, TokenProvider, } from "familysearch-client";
function parseEnvironment(value) {
    switch ((value ?? "production").toLowerCase()) {
        case "production":
            return "production";
        case "beta":
            return "beta";
        case "integration":
        case "integ":
            return "integration";
        default:
            throw new Error(`Invalid FS_ENVIRONMENT "${value}". Use production, beta, or integration.`);
    }
}
/** Build the client + token provider from environment variables. */
export function buildContext(env = process.env) {
    const environment = parseEnvironment(env.FS_ENVIRONMENT);
    const storePath = env.FS_TOKEN_STORE ?? join(homedir(), ".familysearch", `token-${environment}.json`);
    const tokenProvider = new TokenProvider({
        ...(env.FS_ACCESS_TOKEN ? { initialToken: env.FS_ACCESS_TOKEN } : {}),
        store: new FileTokenStore(storePath),
    });
    const client = new FamilySearchClient({
        environment,
        credentials: tokenProvider,
        userAgent: env.FS_USER_AGENT ?? "familysearch-mcp-server/0.1.0",
    });
    return { client, tokenProvider, environment };
}
//# sourceMappingURL=config.js.map