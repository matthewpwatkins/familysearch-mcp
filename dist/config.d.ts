import { FamilySearchClient, TokenProvider, type Environment } from "familysearch-client";
export interface ServerContext {
    client: FamilySearchClient;
    tokenProvider: TokenProvider;
    environment: Environment;
}
/** Build the client + token provider from environment variables. */
export declare function buildContext(env?: NodeJS.ProcessEnv): ServerContext;
//# sourceMappingURL=config.d.ts.map