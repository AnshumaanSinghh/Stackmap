# Fixing or extending the map: `.stackmap.json`

Stackmap needs no configuration. When it gets something wrong, or cannot see something (a legacy system reached over SOAP, a partner's SFTP server), describe the fix in `.stackmap.json` at the project root. Every key is optional. The same object can also go under a `"stackmap"` key in `package.json`.

```json
{
  "name": "Acme",
  "ignore": ["legacy/**", "tools/"],
  "include": ["examples/reference-app/package.json"],
  "hide": ["category:analytics"],
  "labels": { "web": "Customer dashboard", "api": "Public API" },
  "technologies": [
    { "id": "acme-billing-sdk", "name": "Acme Billing", "kind": "external", "category": "payments", "npm": ["@acme/billing-sdk"], "env": ["ACME_BILLING_*"] }
  ],
  "nodes": [
    { "id": "legacy-erp", "name": "Legacy ERP", "kind": "external", "category": "integrations", "description": "SOAP, on-premises" }
  ],
  "edges": [
    { "from": "api", "to": "legacy-erp", "label": "SOAP" }
  ],
  "rules": [
    { "deny": "kind:app -> category:database", "message": "Frontends go through the API" }
  ]
}
```

| Key | What it does |
|---|---|
| `name` | Project name on the map. Defaults to the root package name, then the git remote, then the folder name. |
| `ignore` | Globs for paths to skip (`*`, `**`, `?`; a pattern without `/` matches any folder or file with that name). `.gitignore` is always honoured. |
| `include` | Globs for manifests that would otherwise be skipped (by default, `examples/`, `fixtures/`, `test/`, `templates/` and similar folders are not part of the system). |
| `hide` | Selectors (see `rules.md`) for nodes to remove from the map. |
| `labels` | Rename nodes. Keys are selectors or names, values are the new label. |
| `technologies` | Extra catalog entries, usually a company's internal SDKs. An entry with an existing `id` overrides it. Matchers include package names for `npm`, `pypi`, `go`, `cargo`, `gem`, `composer`, `maven`, `nuget` and `hex`, plus `docker` image names, `env` variable globs, `hosts`, URL `schemes` and `terraform` resource types. |
| `nodes` | Things Stackmap cannot detect. `kind` is `app`, `service`, `worker`, `datastore` or `external`; give a `category` for data stores and external services. |
| `edges` | Connections Stackmap cannot detect. `from` and `to` are node names or ids; `label` is shown on the arrow. |
| `rules` | Architecture rules for `stackmap check` (see `rules.md`). |

Nodes and edges added here carry evidence pointing at `.stackmap.json`, so the map still says where each fact came from. Before you edit a user's `.stackmap.json`, tell them what you will add and why.
