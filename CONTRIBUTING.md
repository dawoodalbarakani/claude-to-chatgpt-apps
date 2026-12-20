# Contributing

Thanks for helping improve Claude to ChatGPT Apps Studio.

## Project status

This repository is an early-stage migration toolkit. A package or adapter is not considered production-ready merely because its scaffold exists. Check the README and open issues before relying on a capability.

## Before opening a pull request

1. Open or find an issue describing the change for substantial work.
2. Keep changes focused and avoid unrelated refactors.
3. Add or update tests for behavior changes.
4. Update documentation when public behavior, security assumptions, or setup steps change.
5. Never execute imported marketplace hooks, scripts, install steps, or build commands as part of discovery.
6. Do not commit credentials, tokens, private source material, or generated secrets.

## Local checks

Requirements: Node.js 22 or newer and pnpm 10.

```sh
pnpm install
pnpm typecheck
pnpm test
pnpm build
```

The repository currently does not commit a pnpm lockfile. Until one is generated and reviewed, dependency installation is not fully reproducible; do not describe CI as frozen-lockfile reproducible.

## Pull request expectations

- Explain the problem and the proposed change.
- Link related issues.
- Include test commands and their results.
- Call out compatibility or security implications.
- Keep marketplace source data untrusted and preserve human review gates.

## Review and release

Changes require maintainer review. Releases must include a changelog entry, passing CI, reviewed dependency changes, and explicit license and security review for generated integrations. Never mark a plugin released based only on automated static scanning.
