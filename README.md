# familysearch-mcp

A [Model Context Protocol](https://modelcontextprotocol.io) server for the
[FamilySearch API](https://developers.familysearch.org/), built on the
[familysearch-client](https://github.com/matthewpwatkins/familysearch-client) library.

Private repo, installed over your GitHub SSH auth — no registry or tokens required.

## Authentication

Supply your FamilySearch username and password via env vars. The server logs in
automatically on first use and re-authenticates whenever the session expires — no manual
token copying required.

```
FS_USERNAME=your.username
FS_PASSWORD=yourpassword
```

The acquired session token is persisted to `~/.familysearch/token-<env>.json` and reused
across restarts.

> **Note:** Auto-login targets production only. For beta/integration, use `FS_ACCESS_TOKEN`
> instead.

## Install

Requires Node 18+ and SSH access to the private repos (you, as the owner, already have this — verify
with `ssh -T git@github.com`).

### Recommended: install once, launch instantly

`npx git+ssh://…` re-resolves the git URL on every launch (~25s+), which is slow for a server your
client starts each session. Installing once is faster and makes launches near-instant:

```bash
git clone --branch v0.2.1 git@github.com:matthewpwatkins/familysearch-mcp.git ~/familysearch-mcp
npm install -g ~/familysearch-mcp
```

Install from a local clone. On npm 10, `npm install -g "git+ssh://…"` can leave the global
command pointing into a temporary clone that npm deletes afterwards, so the command
vanishes (`familysearch-mcp: No such file or directory`) and the MCP client reports
"connection closed".

Then point the client at the installed command:

```json
{
  "mcpServers": {
    "familysearch": {
      "command": "familysearch-mcp",
      "env": { "FS_USERNAME": "<username>", "FS_PASSWORD": "<password>", "FS_ENVIRONMENT": "production" }
    }
  }
}
```

Update later with `git -C ~/familysearch-mcp fetch --tags && git -C ~/familysearch-mcp checkout vX.Y.Z && npm install -g ~/familysearch-mcp`.

Claude Code:
```bash
claude mcp add --scope user familysearch familysearch-mcp --env FS_USERNAME=<username> --env FS_PASSWORD=<password> --env FS_ENVIRONMENT=production
```

### Alternative: npx (no install step)

```json
{
  "mcpServers": {
    "familysearch": {
      "command": "npx",
      "args": ["-y", "git+ssh://git@github.com/matthewpwatkins/familysearch-mcp.git#v0.2.0"],
      "env": { "FS_USERNAME": "<username>", "FS_PASSWORD": "<password>", "FS_ENVIRONMENT": "production" }
    }
  }
}
```

Claude Code (macOS/Linux):
```bash
claude mcp add --scope user familysearch npx -y "git+ssh://git@github.com/matthewpwatkins/familysearch-mcp.git#v0.2.0" --env FS_USERNAME=<username> --env FS_PASSWORD=<password> --env FS_ENVIRONMENT=production
```

Claude Code (Windows — requires `cmd /c` wrapper due to a [known CLI bug](https://github.com/anthropics/claude-code/issues/3825)):
```bash
claude mcp add --scope user familysearch cmd /c npx -y "git+ssh://git@github.com/matthewpwatkins/familysearch-mcp.git#v0.2.0" --env FS_USERNAME=<username> --env FS_PASSWORD=<password> --env FS_ENVIRONMENT=production
```

Note: npx re-resolves the git URL on each launch (~10–25s) even though the package ships prebuilt,
so prefer the global install above for day-to-day use. On Windows especially, global install avoids
the `cmd /c` workaround and its potential stdio pipe issues.

### Environment variables

| Variable          | Default                              | Purpose                                                  |
| ----------------- | ------------------------------------ | -------------------------------------------------------- |
| `FS_USERNAME`     | (none)                               | FamilySearch username — enables auto-login.              |
| `FS_PASSWORD`     | (none)                               | FamilySearch password — enables auto-login.              |
| `FS_ENVIRONMENT`  | `production`                         | `production` \| `beta` \| `integration`.                 |
| `FS_TOKEN_STORE`  | `~/.familysearch/token-<env>.json`   | Where the session token is persisted (mode 0600).        |
| `FS_ACCESS_TOKEN` | (none)                               | Manual session token — overrides auto-login if set.      |
| `FS_USER_AGENT`   | `familysearch-mcp-server/0.1.0`      | `User-Agent` header.                                     |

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
