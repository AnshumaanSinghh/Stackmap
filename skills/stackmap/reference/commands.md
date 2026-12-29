# Stackmap commands

All commands run as `npx -y stackmap-cli@1.0.1 <command> [options] [path]`, or `stackmap <command> …` after `npm install -g stackmap-cli@1.0.1`. `path` defaults to the current folder.

| Command | What it does |
|---|---|
| `stackmap [path]` | Map the project. Writes an interactive HTML map and opens it, unless you give a format or `--no-open`. |
| `stackmap readme [path]` | Keep a Mermaid diagram in `README.md` up to date, between `<!-- stackmap:start -->` and `<!-- stackmap:end -->`. |
| `stackmap diff <base> [path]` | Architecture changes since a git ref, or since a saved JSON map. |
| `stackmap check [path]` | Enforce the rules in `.stackmap.json`. |
| `stackmap why <name> [path]` | Why something is on the map, who uses it, what depends on it, with `file:line` evidence. |
| `stackmap mcp [path]` | Run as an MCP server over stdio for AI coding agents. |

## Options

| Option | Meaning |
|---|---|
| `-f, --format <fmt>` | `html` (default), `svg`, `mermaid`, `md`, `json`, `dot` |
| `-o, --out <file>` | Write output to a file; `-` prints to stdout |
| `--libraries` | Draw internal libraries instead of folding them into the apps that use them |
| `--no-open` | Do not open the browser |
| `--config <file>` | Config file (default `.stackmap.json`) |
| `--json` | Machine-readable output for `diff`, `check` and `why` |
| `--file <file>` | `readme`: the Markdown file to update (default `README.md`) |
| `--check` | `readme`: fail if the diagram is out of date instead of writing it |
| `--head <ref>` | `diff`: compare against this git ref instead of the working tree |
| `-q, --quiet` | Only print errors |
| `-v, --version` | Print the version |

## Output formats

| Format | Output |
|---|---|
| `md` | Inventory: a Mermaid diagram, then every unit, data store and API, with the code lines behind each. Best as agent context. |
| `json` | The full graph (`schema: "stackmap/1"`): `project`, `summary`, `nodes`, `edges`, `warnings`. Every node and edge has `evidence: [{ file, line, why, text }]`. |
| `mermaid` | A Mermaid flowchart. Third-party services are folded by category when there are more than 14. |
| `svg` | A static image with a legend, following light and dark mode. |
| `dot` | Graphviz. |
| `html` | One self-contained interactive file, with no external scripts. |

## Exit codes

| Command | 0 | 1 |
|---|---|---|
| `check` | All rules pass, or there are no rules | A rule is violated, or a rule or the config file cannot be read |
| `readme --check` | The diagram is current | The diagram is missing or out of date |
| `why` | Found | Nothing matches the name |
| all | Success | |

A usage error (an unknown command or option) exits with code 2.

## What a unit is

A unit is a folder with a package manifest: `package.json`, `pyproject.toml`, `requirements*.txt`, `Pipfile`, `setup.py`, `go.mod`, `Cargo.toml`, `Gemfile`, `composer.json`, `pom.xml`, `build.gradle(.kts)`, `*.csproj` or `mix.exs`. Units are classified as:

- **app**: a frontend or full-stack framework that runs on its own;
- **service**: a backend framework, a Dockerfile, a start script, or started by docker-compose;
- **worker**: runs background jobs, or compose starts it with a worker command;
- **library**: imported by other units;
- **cli**: has a `bin` entry or is a command-line binary.

Manifests in `examples/`, `fixtures/`, `test/`, `templates/`, `playground/` and similar folders are left out by default.
