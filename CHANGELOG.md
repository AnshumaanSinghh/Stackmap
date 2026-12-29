# Changelog

## Unreleased

- Fixed: `stackmap diff`, the MCP `stackmap_diff` tool and the GitHub Action no longer need a `tar` program. On Windows, `diff` failed when Git's own `tar` came first on the PATH.
- Fixed: files marked `export-ignore` in `.gitattributes` no longer show up as added in every diff, and a folder that is new since the base ref is compared with nothing instead of failing.
- Fixed: `stackmap readme --check` no longer reports drift only because README.md was checked out with CRLF line endings.
- Fixed: `stackmap check`, `stackmap_check` and the GitHub Action fail when `.stackmap.json` cannot be parsed or a `--config` file is missing. They used to pass with no rules.
- Fixed: a mistyped option is an error (exit code 2). It used to swallow the next argument, so `readme --chekc .` rewrote the file.
- Fixed: on Windows, maps saved to a path with `&` or similar characters open in the browser.
- Fixed: JSON and `--config` files saved with a byte order mark (Windows PowerShell) can be read.
- Fixed: `stackmap check <folder>` in GitHub Actions annotates the right file when the folder is not the repository root.
- Docs: how accurate Stackmap is, and what it misses.

## 1.0.1

- New: `skills/stackmap`, an agent skill (`SKILL.md` plus reference files) for Claude Code, Cursor, Copilot and other agents. It covers mapping a system, explaining a component and what depends on it, reviewing a branch's architecture changes, keeping the README diagram current, enforcing rules and setting up the MCP server.
- Security: Stackmap never reads a file outside the project being mapped, including its own config files (`.stackmap.json`, `stackmap.config.json`, `package.json`) when they are symlinks to somewhere else. An explicit `--config` path is still read wherever it is. Paths taken from repository content (a docker-compose build context or Dockerfile name with `../`, or a symlink) could reach files beyond the repository; only `FROM` lines were used, but on pull requests from forks nothing outside the checkout should be read at all. Files reached through a symlink are now skipped too, the same way the file listing already skipped them.

## 1.0.0

Stackmap is rebuilt from the ground up as a command-line tool that maps a system's architecture from its code. The earlier canvas prototype (a Next.js, Fastify and Socket.io scaffold) is still in the git history.

- Maps apps, services, workers, libraries, databases, caches, queues, storage, search and third-party APIs from JavaScript and TypeScript, Python, Go, Rust, Ruby, PHP, Java and Kotlin, .NET and Elixir projects.
- Reads docker-compose, Dockerfiles, Kubernetes manifests, Terraform, Wrangler, Render, `.env.example` files and ORM configuration.
- Reads self-hosting compose files the way they run. It leaves out one-off jobs (migrations, init), services behind opt-in profiles, dev-only copies of the app and database admin UIs. It maps the project's published image back to its source folder, and recognises a service built `FROM postgres` as PostgreSQL.
- Every node and edge carries file:line evidence and a confidence level; declared-but-unused dependencies are flagged.
- Outputs: interactive self-contained HTML, SVG, Mermaid, Markdown inventory, JSON and Graphviz DOT.
- `stackmap readme` keeps a Mermaid diagram in the README current; `--check` fails CI when it drifts.
- `stackmap diff` and the GitHub Action report architecture changes on pull requests.
- `stackmap check` enforces architecture rules from `.stackmap.json`.
- `stackmap why` explains any node with its evidence and impact.
- `stackmap mcp` serves the map to AI coding agents over the Model Context Protocol.
- Catalog of technologies verified against npm, PyPI, the Go proxy, crates.io, RubyGems, Packagist, Maven Central, NuGet, Hex and Docker Hub.
