# Architecture rules

Rules turn a team's conventions into checks that run in CI. Put them in `.stackmap.json` at the project root:

```json
{
  "rules": [
    { "deny": "kind:app -> category:database", "message": "Frontends go through the API" },
    { "deny": "* -> category:analytics", "except": "web, marketing" },
    { "deny": "worker -> api", "message": "Workers read from the queue, not the API" },
    { "require": "kind:service -> Sentry", "message": "Every service reports errors" },
    { "require": "kind:service, kind:worker -> category:observability" }
  ]
}
```

Run them with `npx -y stackmap-cli@1.0.1 check`. Each violation prints the message and the `file:line` that caused it. The command exits with code 1 when anything is violated, or when a rule cannot be parsed. In GitHub Actions, violations also appear as annotations on the pull request.

## Rule types

- **`deny: "A -> B"`**: nothing matching `A` may connect to anything matching `B`.
- **`require: "A -> B"`**: everything matching `A` must connect to something matching `B`.
- **`except`**: selectors exempt from the rule, as a comma-separated string or an array.
- **`message`**: what to print when the rule is broken.
- **`view`**: `services` (default) or `everything`. In the services view, connections made through internal libraries count as direct. If `apps/web` imports `packages/db`, and `packages/db` talks to PostgreSQL, then `web -> PostgreSQL` exists for the rules, and the violation points at the line in `web` that imports the library.

The arrow is written `->` inside the string. A rule written as an object (for example `{ "deny": { "from": "a", "to": "b" } }`) is not valid, and `check` reports it as a config error.

## Selectors

| Selector | Matches |
|---|---|
| `*` | everything |
| `web` | a node named `web`, or with that id, package name or path |
| `apps/*` | units whose path matches the glob |
| `kind:app` | by kind: `app`, `service`, `worker`, `cli`, `library`, `container`, `mobile`, `desktop`, `datastore`, `external` |
| `category:payments` | by category: `database`, `cache`, `queue`, `storage`, `search`, `vector`, `auth`, `payments`, `email`, `messaging`, `ai`, `observability`, `analytics`, `cms`, `flags`, `realtime`, `workflow`, `cloud`, `integrations` |
| `tech:stripe` | a technology by catalog id (`postgresql`, `redis`, `openai`, `stripe` …) |

Separate several selectors with commas: `"kind:service, kind:worker"`.

## Rules worth suggesting

- Keep personal data in one service: `{ "deny": "* -> category:analytics", "except": "web" }`
- One place spends money on AI: `{ "deny": "* -> category:ai", "except": "ai-gateway" }`
- No service reads another service's database: `{ "deny": "billing -> tech:mongodb" }`
- Every service has monitoring: `{ "require": "kind:service -> category:observability" }`

Run `npx -y stackmap-cli@1.0.1 check` once after writing rules, to confirm they parse and pass or fail as intended.
