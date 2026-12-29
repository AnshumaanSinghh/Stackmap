---
name: stackmap
description: Maps what a codebase is really made of (apps, services, workers, databases, queues, storage and third-party APIs) from its code, with the file and line behind every connection. Use it before changing an unfamiliar repository, to find what a change could break, to review what a branch adds to the architecture, or to keep an architecture diagram in the README up to date.
---

# Stackmap: the architecture map, with receipts

Stackmap reads a repository's package manifests, imports, docker-compose and Kubernetes files, Terraform, `.env.example` templates and ORM config. From them it builds a map of the system: the apps, services and workers, and the databases, caches, queues, storage buckets and third-party APIs they use, each with the file and line that put it on the map. It is deterministic static analysis, not an AI model: the same code always gives the same map.

## How this skill runs Stackmap

From the repository root:

```bash
npx -y stackmap-cli@1.0.1 <command>
```

- **Pinned version.** The exact version is pinned, so what runs is the code this skill was written and tested against. `-y` lets npx start without an interactive prompt, which an agent cannot answer.
- **What touches the network.** npx downloads the open-source `stackmap-cli` package (MIT, zero dependencies) from the npm registry on first use, and checks the registry each time it starts. Stackmap itself makes no network requests, never runs the project's code, and never reads `.env` or other secret files. From `.env.example`-style templates it keeps variable names, never values.
- **No network at all.** If the user prefers it, install once with `npm install -g stackmap-cli@1.0.1`, then use `stackmap` wherever this skill says `npx -y stackmap-cli@1.0.1`.
- **Requirements:** Node.js 20 or later.
- **Another folder:** pass its path as the last argument, for example `npx -y stackmap-cli@1.0.1 why redis services/api`.
- **Always give a subcommand or a format.** Run bare, Stackmap writes an HTML map and opens a browser. Use a subcommand, or `-f md -o -` / `-f json -o -` to print to the terminal. Ignore the "Regenerate with …" hint at the top of Stackmap's Markdown output, and use the commands in this skill instead.

## When to use it

- The user asks how a project is put together, what it depends on, or what talks to what.
- You are about to change code in a repository you have not mapped yet: map it first.
- A change touches a database, queue, cache, service or third-party integration: check what depends on it before editing.
- You are reviewing a branch or pull request: find out what it adds to or removes from the architecture.
- The user wants an architecture diagram, or wants one kept current in the README.
- The user wants rules such as "frontends never talk to the database" enforced in CI.

## 1. Map the system

```bash
npx -y stackmap-cli@1.0.1 -f md -o -
```

This prints a Markdown inventory. It starts with a Mermaid diagram, then lists each app, service and worker with its frameworks, what it talks to, its environment variables, its deploy targets and the evidence lines. For machine reading, use `-f json -o -` (schema `stackmap/1`).

Report back in this order: the running parts (apps, services, workers), the data stores, the third-party services, and anything notable. Notable means things like a service that talks to another service's database, or dependencies that are declared but never imported. State facts with their `file:line` evidence, and read "Read the map honestly" below before you report.

## 2. Explain one component and what depends on it

```bash
npx -y stackmap-cli@1.0.1 why <name>
```

`<name>` is either a technology on the map (`postgresql`, `mongodb`, `redis`, `stripe`, `openai`) or one of the project's own apps, services or workers, given by name, folder or own package name (`api`, `apps/web`). It is not a dependency's package name (`mongoose` will not match; use `mongodb`), and not a file path. If nothing matches, the error lists the names that do.

The output shows:
- why the component is on the map;
- who uses it, and through which client and environment variables;
- the line `If <name> is down, these depend on it: …`.

`--json` returns the component with its direct users and what it uses. The "depend on it" list appears only in the text output.

**Evidence shows why a connection exists, not every place the code uses it.** Each link carries a few lines of proof, not a complete list of call sites. Before you change, upgrade, replace or remove something:

1. Run `why` on it to learn which parts depend on it, directly or through others.
2. Search the code for its client library and its models or wrappers to find every place that must change. For MongoDB, search for the `mongoose` imports and models; for Stripe, the `stripe` import and webhook handlers.
3. List every dependent part and every file to change in your plan.

## 3. Review what a branch changes in the architecture

```bash
npx -y stackmap-cli@1.0.1 diff <base>
```

`<base>` is a git ref such as `main` or `origin/main`, and the working tree is compared against it. Add `--head <ref>` to compare two refs instead. Lines starting with `+` and `-` are added and removed services, data stores, third-party APIs and connections, each with its `file:line`.

In a review, call out explicitly:
- every new third-party service, because it means data now flows to another company;
- every new database or queue;
- any connection a team rule would forbid.

If there is no git history, save a baseline before the change and compare against it afterwards. Keep the baseline file outside the repository, so it is never committed:

```bash
npx -y stackmap-cli@1.0.1 -f json -o <outside-the-repo>/stackmap-base.json
npx -y stackmap-cli@1.0.1 diff <outside-the-repo>/stackmap-base.json
```

## 4. Keep an architecture diagram in the README

Ask the user before writing to their README. Then:

```bash
npx -y stackmap-cli@1.0.1 readme
```

This adds or refreshes a Mermaid diagram between `<!-- stackmap:start -->` and `<!-- stackmap:end -->` markers. GitHub renders the diagram natively.
- `npx -y stackmap-cli@1.0.1 readme --check` writes nothing and exits with code 1 when the diagram is out of date, which suits CI.
- `--file docs/ARCHITECTURE.md` targets another Markdown file.

## 5. Enforce architecture rules

Rules live in `.stackmap.json` at the project root:

```json
{
  "rules": [
    { "deny": "kind:app -> category:database", "message": "Frontends go through the API" },
    { "deny": "* -> category:ai", "except": "ai-gateway", "message": "Only the gateway calls AI providers" }
  ]
}
```

```bash
npx -y stackmap-cli@1.0.1 check
```

Every violation prints its message and the `file:line` that caused it. The command exits with code 1 on any violation, and also when a rule cannot be parsed, so it can fail CI. Selectors and rule types are in `reference/rules.md`.

## 6. Other outputs

| Need | Command |
|---|---|
| Static image for docs or slides | `npx -y stackmap-cli@1.0.1 -f svg -o docs/architecture.svg` |
| Mermaid text | `npx -y stackmap-cli@1.0.1 -f mermaid -o -` |
| Graphviz | `npx -y stackmap-cli@1.0.1 -f dot -o -` |
| Interactive map as a file | `npx -y stackmap-cli@1.0.1 -o architecture.html --no-open` |
| An inventory file to keep as agent context | `npx -y stackmap-cli@1.0.1 -f md -o STACK.md` |

Write files into the repository only when the user asks for them.

## Read the map honestly

**When Stackmap and the code disagree, trust the code, and say which `file:line` you checked.**

- **Dashed links come in two kinds.** The Markdown output labels each one:
  - `_(declared only)_`: the package is in a manifest but never imported. Say "declared but unused".
  - `_(inferred)_`: Stackmap infers the link without a direct import, for example a frontend that reaches its API through a proxy path. Say it is inferred, and check the code before relying on it.
- **Imported is not the same as reachable.** A file that imports a service counts even if nothing loads that file. If a finding looks like dead code, check whether anything imports the file before you call it "used".
- **What static analysis cannot see:**
  - services chosen at run time, such as a URL typed into a settings page;
  - assets loaded from HTML or CSS, such as web fonts or CDN scripts;
  - a Dockerfile that compose does not reference;
  - git submodules that are not checked out;
  - source code in languages Stackmap does not read. It reads JavaScript and TypeScript, Python, Go, Rust, Ruby, PHP, Java and Kotlin, C# and .NET, and Elixir; for other languages it maps only manifests, compose files and configuration.
- **Missing from the map is not missing from the system.** In a hand check of 30 open-source apps, 92% of findings were right, but Stackmap found only 49% of the technologies the apps use. Never call the map complete. If the user confirms something exists, offer to record it in `.stackmap.json` with `nodes` and `edges` (see `reference/config.md`). The map then marks it as coming from config.

## Optional: a persistent MCP server

Agents that support the Model Context Protocol can run Stackmap as a server. Set it up only when the user asks for it. It gives the agent five tools:

- `stackmap_overview`: the whole system.
- `stackmap_lookup`: one component, its users and the evidence.
- `stackmap_impact`: everything that depends on a component.
- `stackmap_diff`: changes since a git ref.
- `stackmap_check`: rule violations.

The configuration for Claude Code, Cursor, VS Code, Windsurf, Codex CLI and Gemini CLI is in `reference/mcp-setup.md`.

## Reference files

- `reference/commands.md`: every command, option, output format and exit code
- `reference/rules.md`: rule types and selectors for `stackmap check`
- `reference/config.md`: `.stackmap.json` keys for fixing or extending the map
- `reference/mcp-setup.md`: MCP server setup for each agent
