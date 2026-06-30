import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { ok, errorResult } from "./helpers.js";
import type { ServerContext } from "../config.js";

export function registerAuthTools(server: McpServer, ctx: ServerContext): void {
  server.registerTool(
    "set_access_token",
    {
      title: "Set FamilySearch access token",
      description:
        "Provide (or replace) the FamilySearch session/access token used for all API calls. " +
        "Copy the token from a logged-in familysearch.org browser session. The token is persisted " +
        "and reused across restarts. Use this when calls fail with an authentication error.",
      inputSchema: {
        token: z
          .string()
          .min(1)
          .describe("The FamilySearch bearer/session token."),
      },
      annotations: { title: "Set FamilySearch access token", readOnlyHint: false },
    },
    async ({ token }) => {
      try {
        await ctx.tokenProvider.setToken(token);
        return ok(
          `Access token set for the ${ctx.environment} environment. ` +
            "You can now call the other FamilySearch tools.",
        );
      } catch (err) {
        return errorResult(
          `Failed to set token: ${err instanceof Error ? err.message : String(err)}`,
        );
      }
    },
  );

  server.registerTool(
    "get_auth_status",
    {
      title: "Check FamilySearch auth status",
      description:
        "Report whether an access token is currently set and which environment is targeted. " +
        "Does not validate the token against the server.",
      inputSchema: {},
      annotations: { title: "Check FamilySearch auth status", readOnlyHint: true },
    },
    async () => {
      const hasToken = await ctx.tokenProvider.hasToken();
      return ok({
        environment: ctx.environment,
        autoLogin: ctx.autoLogin,
        tokenSet: hasToken,
        hint: hasToken
          ? undefined
          : ctx.autoLogin
            ? "No token cached yet — one will be acquired automatically on the first API call."
            : "No token set. Use set_access_token, FS_ACCESS_TOKEN, or supply FS_USERNAME + FS_PASSWORD for auto-login.",
      });
    },
  );
}
