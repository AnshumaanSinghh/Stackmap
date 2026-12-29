<div align="center">

<img src="docs/images/logo.svg" width="72" height="72" alt="">

# Stackmap

**The architecture diagram that draws itself from your code, and shows its work.**

The services, databases, queues and third-party APIs in your repo, on one map.<br>
Every box and arrow links to the line of code that put it there.

[![CI](https://github.com/AnshumaanSinghh/Stackmap/actions/workflows/ci.yml/badge.svg)](https://github.com/AnshumaanSinghh/Stackmap/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/stackmap-cli?color=2a78d6&label=npm)](https://www.npmjs.com/package/stackmap-cli)
[![zero dependencies](https://img.shields.io/badge/dependencies-0-1baf7a)](package.json)
[![License: MIT](https://img.shields.io/badge/license-MIT-898781)](LICENSE)

[**Live examples**](https://anshumaansinghh.github.io/Stackmap/#gallery) · [Quick start](#quick-start) · [Accuracy](#how-accurate-is-it) · [GitHub Action](#review-architecture-changes-in-pull-requests) · [For AI agents (MCP)](#give-your-ai-agent-a-map) · [Docs](docs/)

</div>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/hero-dark.png">
  <img alt="Stackmap's interactive map of the Plane repository: three React apps, a Django API with Celery workers, PostgreSQL, Redis, RabbitMQ, MinIO and six third-party APIs" src="docs/images/hero-light.png">
</picture>

<p align="center"><sub>The map of <a href="https://github.com/makeplane/plane">Plane</a>, generated from its code in under a second. <a href="https://anshumaansinghh.github.io/Stackmap/gallery/plane.html">Open it live</a>.</sub></p>

## Quick start

```bash
npx stackmap-cli
```

Run it at the root of any project (Node.js 20 or newer). You get a summary in the terminal and an interactive map in your browser:

```text
  Stackmap · acme  363 ms · 24 files

  Apps        web (Next.js)
  Services    api (Fastify), worker
  Data        Amazon S3, PostgreSQL, Redis
  Third-party Mail catcher (dev), OpenAI, PostHog, Postmark, Resend, Sentry, Stripe

  web    → PostHog · Stripe · api · PostgreSQL via Prisma
  api    → OpenAI · PostgreSQL via Prisma · Postmark · Redis · Resend? · Sentry · Stripe
  worker → Redis via BullMQ · PostgreSQL via Prisma
```

No account, no API key, no AI, nothing uploaded. One command, zero dependencies, usually under a second.

No project at hand? Map the example that made the output above:

```bash
git clone https://github.com/AnshumaanSinghh/Stackmap.git
npx stackmap-cli Stackmap/test/fixtures/saas
```

## How accurate is it?

**What it draws is usually right, but it does not find everything.** In a hand check of 30 open-source apps:

- **92% of its findings were right** (114 of 124).
- **It found 49% of the technologies those apps use** (114 of 231). It missed about half.

So treat the map as a well-evidenced start, not a complete inventory. "Not on the map" does not mean "not in the system": check with someone who knows the code, and add what is missing in [`.stackmap.json`](docs/config.md). The usual misses are providers wired up through an app's own adapter code, databases and mail reached through a language's standard library, and languages Stackmap does not read.

The check covered databases, caches, queues, storage, search, vector stores, AI, sign-in, email and payments, on 30 apps drawn at random from the 1,000 in [Stack Census](https://github.com/AnshumaanSinghh/stack-census). Every verdict, with the misses, is in [`accuracy.json`](https://github.com/AnshumaanSinghh/stack-census/blob/main/data/accuracy.json); the [methodology](https://anshumaansinghh.github.io/stack-census/methodology.html#accuracy) explains how it was done.

## Why Stackmap

Architecture diagrams go stale the week they are drawn. The real picture lives in `package.json` files, `docker-compose.yml`, `.env.example`, Terraform and a thousand `import` lines. Stackmap reads them and draws what it finds in the code as it is today:

- **Apps, services and workers.** The deployable units in a monorepo, classified as an app, API, worker or CLI from its frameworks and how it runs.
- **Databases, caches, queues, storage and search.** From drivers and ORMs (Prisma, Drizzle, SQLAlchemy, Active Record ...), compose images, connection URLs and infrastructure code.
- **Third-party APIs.** Stripe, OpenAI, Sentry, Twilio, Slack and 200+ more, from SDK imports, env vars and even raw `fetch("https://api.stripe.com/...")` calls.
- **Who talks to whom.** Service to service, service to database, service to API, including connections hidden behind internal libraries ("web uses PostgreSQL through `packages/db`").

### Every box has a receipt

LLM-drawn diagrams guess. Stackmap draws only what it has evidence for, and shows you the evidence, so a wrong box is quick to spot. Click anything to see the files and lines behind it, with a link to the line on GitHub, and what depends on it.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/evidence-dark.png">
  <img alt="Clicking PostgreSQL in the Cal.com map: four services use it, via Prisma and Kysely, with the import lines behind it and an impact note listing what depends on it" src="docs/images/evidence-light.png">
</picture>

Arrows say how sure they are: **solid** means the code imports or calls it, **dashed** means it is declared in a manifest but never imported (often a dependency you can delete), **dotted** means it was inferred from naming, such as an `API_URL` env var.

## Keep a live diagram in your README

```bash
npx stackmap-cli readme
```

Stackmap writes a [Mermaid](https://mermaid.js.org/) diagram between two markers in your `README.md`. GitHub, GitLab and most docs sites render it natively, and it only changes when your architecture does. Here is the diagram for the example project in [`test/fixtures/saas`](test/fixtures/saas):

```mermaid
flowchart LR
  subgraph apps["Apps"]
    direction TB
    n_web("web<br/><small>Next.js · React</small>")
  end
  subgraph services["Services & workers"]
    direction TB
    n_api["api<br/><small>Fastify</small>"]
    n_worker[/"worker"/]
  end
  subgraph data["Data"]
    direction TB
    n_amazon_s3[("Amazon S3")]
    n_postgresql[("PostgreSQL")]
    n_redis[("Redis")]
  end
  subgraph external["Third-party"]
    direction TB
    n_mail_catcher_dev(["Mail catcher (dev)"])
    n_openai(["OpenAI"])
    n_posthog(["PostHog"])
    n_postmark(["Postmark"])
    n_resend(["Resend"])
    n_sentry(["Sentry"])
    n_stripe(["Stripe"])
  end
  n_api --> n_openai
  n_api -->|"Prisma"| n_postgresql
  n_api --> n_postmark
  n_api --> n_redis
  n_api -.-> n_resend
  n_api --> n_sentry
  n_api --> n_stripe
  n_web --> n_posthog
  n_web --> n_stripe
  n_web -.-> n_api
  n_worker -->|"BullMQ"| n_redis
  n_web -->|"Prisma"| n_postgresql
  n_worker -->|"Prisma"| n_postgresql
  classDef app stroke:#2a78d6,stroke-width:2px
  classDef service stroke:#eb6834,stroke-width:2px
  classDef data stroke:#1baf7a,stroke-width:2px
  classDef worker stroke:#eda100,stroke-width:2px
  classDef external stroke:#e87ba4,stroke-width:2px
  classDef neutral stroke:#898781,stroke-width:2px
  classDef added stroke:#0ca30c,stroke-width:3px
  classDef removed stroke:#d03b3b,stroke-width:3px,stroke-dasharray:6 4
  class n_web app
  class n_api service
  class n_worker worker
  class n_amazon_s3,n_postgresql,n_redis data
  class n_mail_catcher_dev,n_openai,n_posthog,n_postmark,n_resend,n_sentry,n_stripe external
```

Add `npx stackmap-cli readme --check` to CI and the build fails when the map changes and the diagram does not.

## Review architecture changes in pull requests

The GitHub Action comments on every pull request that changes how your system is wired, with a diagram of just the change:

```yaml
# .github/workflows/stackmap.yml
name: Stackmap
on: pull_request
permissions:
  contents: read
  pull-requests: write
jobs:
  map:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: AnshumaanSinghh/Stackmap@v1
```

A pull request that adds the Anthropic SDK and drops PostHog gets this comment:

> ### Stackmap: architecture changes
>
> **New third-party services**
>
> - **Anthropic** (AI), used by web · `apps/web/src/lib/ai.ts:1`
>
> > Data may now be sent to Anthropic. If personal data is involved, check your privacy policy and subprocessor list.
>
> **Removed**
>
> - **PostHog** (Analytics) is no longer used

New databases, service-to-service calls and third-party data flows that Stackmap detects show up in the review instead of slipping through it. Pull requests that change nothing architectural get no comment. More options, including job summaries and README checks, are in [docs/github-action.md](docs/github-action.md).

## Enforce architecture rules

Write the rules your team already has in its head, and let CI hold the line:

```json
{
  "rules": [
    { "deny": "kind:app -> category:database", "message": "Frontends go through the API" },
    { "deny": "* -> category:ai", "except": "api", "message": "Only the API may call AI providers" },
    { "require": "kind:service -> Sentry", "message": "Every service reports errors" }
  ]
}
```

Save that as `.stackmap.json` and run `npx stackmap-cli check`. Violations and a broken config exit non-zero and, in GitHub Actions, are annotated on the line that caused them. Rules see through internal libraries, so a frontend that reaches the database through a shared package still counts. See [docs/rules.md](docs/rules.md).

## Give your AI agent a map

`stackmap mcp` is a [Model Context Protocol](https://modelcontextprotocol.io) server. It gives Claude Code, Cursor, Windsurf and other agents a structured, evidence-backed view of the system before they change it:

```bash
claude mcp add stackmap -- npx -y stackmap-cli mcp
```

```json
{ "mcpServers": { "stackmap": { "command": "npx", "args": ["-y", "stackmap-cli", "mcp"] } } }
```

On Windows, if the agent cannot start `npx`, run it through `cmd`: `claude mcp add stackmap -- cmd /c npx -y stackmap-cli mcp`, or `"command": "cmd", "args": ["/c", "npx", "-y", "stackmap-cli", "mcp"]` in JSON.

| Tool | What the agent gets |
|---|---|
| `stackmap_overview` | The apps, services and workers it found, what each talks to, env vars and deploy targets |
| `stackmap_lookup` | One component: who uses it, what it uses, the file:line behind each link |
| `stackmap_impact` | Everything that depends on a component, directly or indirectly |
| `stackmap_diff` | Architecture changes since a git ref |
| `stackmap_check` | Rule violations, with locations |

Prefer plain files? `npx stackmap-cli -f md -o STACK.md` writes an inventory that works well as agent context and as onboarding docs.

Or give your agent the skill: [`skills/stackmap`](skills/stackmap) is a ready-made `SKILL.md` that teaches Claude Code, Cursor, Copilot and other agents when and how to use Stackmap. With it, an agent maps the system before editing, checks what depends on a component before changing it, reviews what a branch adds to the architecture, and keeps the README diagram current. Copy the folder to `.claude/skills/stackmap` in a project, or `~/.claude/skills/stackmap` for every project.

## How it compares

| | Stackmap | Hand-drawn diagrams | Diagrams as code | AI diagram generators | Import graphs |
|---|:-:|:-:|:-:|:-:|:-:|
| Draws itself from the code | ✓ | ✗ | ✗ | ✓ | ✓ |
| Services, databases, queues and third-party APIs | [about half](#how-accurate-is-it) | ✓ | ✓ | partly | ✗ (files and modules) |
| Links every box and arrow to the code behind it | ✓ | ✗ | ✗ | ✗ | ✓ |
| Same code, same diagram (deterministic) | ✓ | n/a | ✓ | ✗ | ✓ |
| Code never leaves your machine | ✓ | ✓ | ✓ | usually sent to an LLM | ✓ |
| Fails CI when the diagram drifts | ✓ | ✗ | ✗ | ✗ | ✓ |
| Comments architecture changes on pull requests | ✓ | ✗ | ✗ | ✗ | ✗ |

Stackmap does not replace a whiteboard for systems that do not exist yet, or a module graph when you are refactoring code inside one service. It answers the question new teammates, reviewers and auditors actually ask: *what is this system made of, and what does it talk to?*

## What it understands

| | |
|---|---|
| **Languages** | JavaScript and TypeScript (npm, pnpm, Yarn, Bun workspaces), Python (pyproject, uv, Poetry, requirements, Pipfile), Go, Rust, Ruby, PHP, Java and Kotlin (Maven, Gradle, version catalogs), C# and .NET, Elixir |
| **Infrastructure** | docker-compose (with overrides), Dockerfiles, Kubernetes manifests, Terraform, Cloudflare Wrangler bindings, Render blueprints, `.env.example` files |
| **Hosting** | Vercel, Netlify, Cloudflare Workers, Fly.io, Railway, Render, Heroku, Firebase, AWS (SAM, CDK, SST, Serverless), Kubernetes, Docker |
| **Database config** | Prisma, Drizzle, Django, Rails `database.yml`, Spring `application.properties`, Laravel, TypeORM, Knex |
| **Technologies** | 500+ databases, queues, SaaS APIs, frameworks and clients, each [verified against its package registry](scripts/verify-catalog.js) |

See it on real code: the [gallery](https://anshumaansinghh.github.io/Stackmap/#gallery) has interactive maps of Cal.com, Plane, Mastodon, Langfuse, Dub, Immich, Chatwoot and Outline, and [Stack Census](https://anshumaansinghh.github.io/stack-census/) used Stackmap to map 1,000 open-source apps.

## Commands

```text
stackmap [path]                 Map the project and open the interactive map
stackmap readme [path]          Keep a Mermaid diagram in README.md up to date
stackmap diff <base> [path]     Architecture changes since a git ref (or a saved .json)
stackmap check [path]           Enforce the rules in .stackmap.json (exits 1 on violations)
stackmap why <name> [path]      Show why something is on the map, with file:line evidence
stackmap mcp [path]             Run as an MCP server for AI coding agents (stdio)

-f, --format <fmt>    html (default), svg, mermaid, md, json, dot
-o, --out <file>      Write output to a file ("-" for stdout)
    --libraries       Draw internal libraries instead of folding them into their users
```

A few things people do with it:

```bash
npx stackmap-cli why stripe              # who uses Stripe, with the lines that show it
npx stackmap-cli diff origin/main        # what this branch changes in the architecture
npx stackmap-cli -f svg -o docs/arch.svg # a static image for docs and slides
npx stackmap-cli -f json -o stack.json   # the full graph, for your own tooling
```

Fix anything it gets wrong in [`.stackmap.json`](docs/config.md): add services it cannot see, rename nodes, hide noise, or teach it your internal SDKs.

## Privacy

Stackmap runs entirely on your machine and makes no network requests. It never reads `.env` or other secret files, only `.env.example`-style templates, and from those it keeps variable names, URL schemes and host names, never values. The generated HTML is a single self-contained file with no external scripts.

## Contributing

The most useful contribution takes about a minute: if Stackmap missed a database, queue or API your project uses, add it to [`src/catalog/data.js`](src/catalog/data.js) and run `npm test`. See [CONTRIBUTING.md](CONTRIBUTING.md). Bug reports with a small reproduction (a `package.json` and a file or two) are gold.

## License

[MIT](LICENSE) © Anshumaan Singh
