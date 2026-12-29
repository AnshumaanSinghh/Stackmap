# Running Stackmap as an MCP server

Set this up only when the user asks for it. The server speaks the Model Context Protocol over stdio, and maps the folder it is started in (or a path given as the last argument). Like the CLI, it reads the code locally, makes no network requests and never reads secret files.

Every agent below runs the same command: `npx -y stackmap-cli@1.0.1 mcp`.

## Claude Code

```bash
claude mcp add stackmap -- npx -y stackmap-cli@1.0.1 mcp
```

On Windows, if an agent cannot start `npx`, run it through `cmd`: command `cmd`, arguments `/c`, `npx`, `-y`, `stackmap-cli@1.0.1`, `mcp`.

## Cursor

`.cursor/mcp.json` in the project, or `~/.cursor/mcp.json` for all projects:

```json
{ "mcpServers": { "stackmap": { "command": "npx", "args": ["-y", "stackmap-cli@1.0.1", "mcp"] } } }
```

## VS Code (GitHub Copilot agent mode)

`.vscode/mcp.json` in the project:

```json
{ "servers": { "stackmap": { "type": "stdio", "command": "npx", "args": ["-y", "stackmap-cli@1.0.1", "mcp"] } } }
```

## Windsurf

`~/.codeium/windsurf/mcp_config.json`:

```json
{ "mcpServers": { "stackmap": { "command": "npx", "args": ["-y", "stackmap-cli@1.0.1", "mcp"] } } }
```

## Codex CLI

`~/.codex/config.toml`:

```toml
[mcp_servers.stackmap]
command = "npx"
args = ["-y", "stackmap-cli@1.0.1", "mcp"]
```

## Gemini CLI

`~/.gemini/settings.json`:

```json
{ "mcpServers": { "stackmap": { "command": "npx", "args": ["-y", "stackmap-cli@1.0.1", "mcp"] } } }
```

## Any other MCP client

Add a stdio server with command `npx` and arguments `-y`, `stackmap-cli@1.0.1`, `mcp`. Agents change where they keep this setting between versions. If a file above is not picked up, use the agent's own "add MCP server" command or settings screen with the same command and arguments.

## The tools

| Tool | Input | Returns |
|---|---|---|
| `stackmap_overview` | `libraries` (optional boolean) | Every app, service and worker, what each talks to, deploy targets and env vars, with `file:line` evidence. Start here. |
| `stackmap_lookup` | `name` | One component (service, database, queue or API): what it is, who uses it, what it uses, and the code behind each link. |
| `stackmap_impact` | `name` | Everything that depends on the component, directly or through other parts. |
| `stackmap_diff` | `base` (git ref) | New or removed services, data stores, third-party APIs and connections between that ref and the working tree. |
| `stackmap_check` | none | Violations of the rules in `.stackmap.json`, with locations. |

To confirm it works after setup, ask the agent to call `stackmap_overview` and summarise the result.
