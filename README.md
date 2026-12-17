# Claude to ChatGPT Apps Studio

Migration toolkit for auditing Claude Code marketplace entries and converting eligible plugins into:
- **Standalone ChatGPT Apps**: independently deployable MCP apps per eligible plugin.
- **Unified App**: one MCP gateway with a registry and namespaced tools.

This is a migration framework, not a claim that every marketplace plugin is automatically portable. Every source requires provenance, license, security, capability, and API-availability review.

## Workspace
- `packages/converter`: marketplace normalization, capability mapping, migration plans.
- `packages/plugin-registry`: lifecycle state machine and release gates.
- `packages/security`: static risk checks; never executes imported code.
- `packages/mcp-adapters`: MCP tool namespacing primitives.
- `apps/standalone`: generated per-plugin app targets.
- `apps/unified-hub`: unified gateway scaffold.

## Requirements
Node.js 22+, pnpm 10+.

```sh
pnpm install
pnpm typecheck
pnpm test
```

## Lifecycle
`DISCOVERED → SOURCE_RESOLVED → INSPECTED → LICENSE_REVIEW → SECURITY_REVIEW → PLANNED → IMPLEMENTED → VERIFIED → RELEASED`

A release is blocked until license and security reviews are approved.

## Mapping
| Claude artifact | ChatGPT target | Caveat |
|---|---|---|
| Skills | App skill/instructions | Rewrite for target tool contracts |
| Commands | MCP tools/workflows | Define typed input/output |
| Agents | Bounded workflows | Rebuild orchestration explicitly |
| MCP servers | MCP integrations | Audit transport, auth and hosting |
| Hooks | Supported server events | Local hooks are not directly portable |
| Shell/CLI | Hosted backend adapter | Never execute imported scripts |
| UI | Optional MCP Apps UI | UI is optional |

## Security
Treat marketplace metadata and source as untrusted. Never run imported hooks, shell scripts, install scripts, or build steps during discovery. Pin source commits, record license evidence, review network/filesystem/process/secret access, and keep generated apps disabled until tests and human review pass.

The official marketplace discovery snapshot used to start this project contained 316 entries on 2026-12-17. This is a discovery count, not an approval or portability count.
