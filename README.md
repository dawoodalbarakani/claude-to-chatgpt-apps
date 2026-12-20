# Claude to ChatGPT Apps Studio

An early-stage TypeScript toolkit for **auditing and planning the migration** of eligible Claude Code marketplace plugins into standalone ChatGPT Apps or a unified MCP application.

The project is a migration framework, not an automatic or lossless converter. Portability depends on source availability, licensing, security, supported ChatGPT capabilities, and the amount of redesign required.

> **Status: experimental.** The current repository contains initial planning, registry, static security-triage, MCP namespacing, and unified-hub foundations. These components are not a claim of production readiness or complete plugin conversion.

## What it is intended to do

- Inspect marketplace entries and normalize plugin metadata.
- Classify source artifacts such as skills, commands, agents, MCP servers, hooks, scripts, and optional UI.
- Produce migration plans with blockers, risk indicators, and human-review requirements.
- Inspect a caller-supplied plugin source snapshot and export a disabled ChatGPT app draft, workflow drafts, inventory, and review report.
- Track a plugin through provenance, license, security, implementation, verification, and release gates.
- Prepare standalone app targets or a unified MCP gateway.

## Workspace

| Path | Responsibility | Current status |
| --- | --- | --- |
| `packages/shared` | Shared domain types | Initial types |
| `packages/converter` | Classification and migration planning | Initial heuristic implementation |
| `packages/migration-engine` | Source snapshot inspection and migration package generation | Working, disabled-by-default draft exporter |
| `packages/plugin-registry` | Lifecycle transitions and release gates | Initial state machine |
| `packages/security` | Non-executing source-text triage | Heuristic checks only |
| `packages/mcp-adapters` | Namespaced tool definitions | Minimal primitive |
| `apps/unified-hub` | HTTP health and discovery scaffold | MCP transport not configured |
| `apps/standalone` | Generated standalone app target | Design notes only |

## Requirements

- Node.js 22+
- pnpm 10+

## Getting started

```sh
pnpm install
pnpm typecheck
pnpm test
pnpm build
```

Run the unified hub scaffold:

```sh
pnpm dev:hub
```

The health endpoint is available at `http://localhost:8787/health`. The discovery endpoint at `/.well-known/studio` explicitly reports that MCP is not yet configured.

## First end-to-end migration slice

The `@studio/migration-engine` package accepts a source snapshot supplied by the caller and produces a reviewable migration package:

- `app/instructions.md`: consolidated skill instructions.
- `app/workflow-drafts.json`: command and agent markdown represented as human-reviewed workflow drafts.
- `migration-report.json`: blockers, warnings, inventory, and heuristic security findings.
- `source-inventory.json`: source paths and artifact classifications.

The output app is always disabled. MCP configuration is reduced to server names and transport hints; commands, arguments, environment values, and credentials are not copied. Hook configurations and critical security findings block progression. The engine does not clone repositories, install dependencies, execute imported code, create a runnable ChatGPT app, or deploy anything.

The API is exported from `@studio/migration-engine` as `inspectPluginSource(bundle)`. See `packages/migration-engine/src/index.test.ts` for representative input and output behavior.

## Migration lifecycle

```text
DISCOVERED
  -> SOURCE_RESOLVED
  -> INSPECTED
  -> LICENSE_REVIEW
  -> SECURITY_REVIEW
  -> PLANNED
  -> IMPLEMENTED
  -> VERIFIED
  -> RELEASED
```

A plugin must not be marked released until license and security reviews are approved. Automated classification and static scanning never replace human review.

## Mapping guidance

| Claude artifact | Possible ChatGPT target | Important caveat |
| --- | --- | --- |
| Skills | App skills or instructions | Rewrite for target tool contracts |
| Commands | MCP tools or workflows | Define typed input and output |
| Agents | Bounded workflows | Rebuild orchestration explicitly |
| MCP servers | MCP integrations | Audit transport, authentication, schemas, and hosting |
| Hooks | Supported server events | Local lifecycle hooks are not directly portable |
| Shell / CLI | Reviewed backend adapter | Never execute imported scripts |
| UI | Optional MCP Apps UI | Rebuild only when useful |

## Security model and limitations

- Treat marketplace metadata and source as untrusted input.
- Never execute imported hooks, shell scripts, package lifecycle scripts, or build steps during discovery.
- Pin inspected source to immutable revisions where possible.
- Record provenance and license evidence.
- Review process execution, network access, filesystem access, and secret handling.
- Static scanning is heuristic triage, not a sandbox, full static-analysis engine, or proof that code is safe.
- Keep generated integrations disabled until tests and human review are complete.

See [SECURITY.md](SECURITY.md) and [docs/maintainer-readiness.md](docs/maintainer-readiness.md).

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request. Contributions should include tests, documentation, and a clear description of security and compatibility implications.

## Project evidence

The discovery inventory in [docs/marketplace-snapshot.md](docs/marketplace-snapshot.md) records 316 upstream marketplace entries observed on 2026-12-17. This is a source-discovery count only. It is **not** a count of converted plugins, compatible plugins, users, downloads, or production integrations.

Current adoption and maintenance evidence must be taken from live repository metrics and real downstream usage. Do not infer adoption from the size of the marketplace inventory.

## Roadmap

1. Harden input validation and migration-plan tests.
2. Expand provenance and license evidence models.
3. Add structured, explainable security findings and review gates.
4. Implement an end-to-end conversion vertical slice for a deliberately selected, permissively licensed example.
5. Add verified MCP transport and generated-app integration tests.
6. Publish a release only after reproducible installation, tests, security review, and documentation are in place.

## License

The repository includes an MIT license. Third-party marketplace plugins retain their own licenses and terms; this project's license does not grant rights to imported content.
