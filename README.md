# familysearch-mcp

A [Model Context Protocol](https://modelcontextprotocol.io) server for the
[FamilySearch API](https://developers.familysearch.org/), built on the
[familysearch-client](https://github.com/matthewpwatkins/familysearch-client) library.

Private repo, installed over your GitHub SSH auth — no registry or tokens required.

## Authentication

You supply a FamilySearch **session/access token** — the value from a logged-in
`familysearch.org` browser session's `localStorage`. It's short-lived (expires after inactivity /
~24h), so:

- Set it initially via the `FS_ACCESS_TOKEN` env var, and/or
- Call the **`set_access_token`** tool at runtime to paste a fresh one (no restart). It's persisted
  to `~/.familysearch/token-<env>.json` and reused across restarts.

## Install

Requires Node 18+ and SSH access to the private repos (you, as the owner, already have this — verify
with `ssh -T git@github.com`).

### Claude Code

```bash
claude mcp add familysearch \
  --env FS_ACCESS_TOKEN=<your token> \
  -- npx -y "git+ssh://git@github.com/matthewpwatkins/familysearch-mcp.git"
```

### Claude Desktop / Cursor / other MCP clients

Add to the client's MCP server config (e.g. `claude_desktop_config.json`):

```json
{
  "mcpServers": {
    "familysearch": {
      "command": "npx",
      "args": ["-y", "git+ssh://git@github.com/matthewpwatkins/familysearch-mcp.git"],
      "env": {
        "FS_ACCESS_TOKEN": "<your token>",
        "FS_ENVIRONMENT": "production"
      }
    }
  }
}
```

`npx` clones and builds on first run (cached afterward). To pin a version, append a tag:
`...familysearch-mcp.git#v0.1.0`.

### Environment variables

| Variable          | Default                              | Purpose                                    |
| ----------------- | ------------------------------------ | ------------------------------------------ |
| `FS_ACCESS_TOKEN` | (none)                               | Initial session token (optional).          |
| `FS_ENVIRONMENT`  | `production`                         | `production` \| `beta` \| `integration`.   |
| `FS_TOKEN_STORE`  | `~/.familysearch/token-<env>.json`   | Where the token is persisted (mode 0600).  |
| `FS_USER_AGENT`   | `familysearch-mcp-server/0.1.0`      | `User-Agent` header.                       |

## Tools

**Auth:** `set_access_token`, `get_auth_status`

**Read:** `get_current_user`, `get_person`, `get_person_with_relationships`, `get_ancestry`,
`get_descendancy`, `search_persons`, `get_person_memories`, `get_person_sources`

**Write (mutates live tree data):** `create_person`, `update_person`, `add_fact`,
`create_couple_relationship`, `create_child_and_parents_relationship`, `attach_source_to_person`,
`create_and_attach_source`, `attach_memory_to_person`

**Raw passthrough:** `fs_request` — call any of the ~160 FamilySearch endpoints directly
(`method`, `path`, `query`, `body`, `accept`), with auth/throttling/retries applied.

## Develop

```bash
npm install   # pulls familysearch-client from GitHub via SSH
npm run build
node scripts/list-tools.mjs   # list registered tools over stdio
```

For local co-development against an unpublished client, `npm link familysearch-client`.
