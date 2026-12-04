import { homedir } from "node:os";
import { join } from "node:path";
import {
  FamilySearchClient,
  FileTokenStore,
  LoginCredentialProvider,
  TokenProvider,
  type CredentialProvider,
  type Environment,
} from "familysearch-client";

export interface ServerContext {
  client: FamilySearchClient;
  tokenProvider: TokenProvider;
  environment: Environment;
  autoLogin: boolean;
}

function parseEnvironment(value: string | undefined): Environment {
  switch ((value ?? "production").toLowerCase()) {
    case "production":
      return "production";
    case "beta":
      return "beta";
    case "integration":
    case "integ":
      return "integration";
    default:
      throw new Error(
        `Invalid FS_ENVIRONMENT "${value}". Use production, beta, or integration.`,
      );
  }
}

/** Build the client + token provider from environment variables. */
export function buildContext(env: NodeJS.ProcessEnv = process.env): ServerContext {
  const environment = parseEnvironment(env.FS_ENVIRONMENT);
  const storePath =
    env.FS_TOKEN_STORE ?? join(homedir(), ".familysearch", `token-${environment}.json`);

  const tokenProvider = new TokenProvider({
    ...(env.FS_ACCESS_TOKEN ? { initialToken: env.FS_ACCESS_TOKEN } : {}),
    store: new FileTokenStore(storePath),
  });

  const username = env.FS_USERNAME;
  const password = env.FS_PASSWORD;
  const autoLogin = Boolean(username && password);

  const credentials: CredentialProvider = autoLogin
    ? new LoginCredentialProvider({
        username: username!,
        password: password!,
        environment,
        tokenProvider,
      })
    : tokenProvider;

  const client = new FamilySearchClient({
    environment,
    credentials,
    userAgent: env.FS_USER_AGENT ?? `familysearch-mcp-server/${__PKG_VERSION__}`,
  });

  return { client, tokenProvider, environment, autoLogin };
}
