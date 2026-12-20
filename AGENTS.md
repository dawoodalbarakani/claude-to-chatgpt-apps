# AGENTS.md

Instructions for Codex and other coding agents working in this repository.

## Project context

- This is an experimental TypeScript migration-planning toolkit, not a complete automatic converter.
- Use Node.js 22+ and pnpm 10.
- Preserve the existing pnpm workspace and package boundaries.
- Keep migration plans explicit about blockers, provenance, licensing, security, and human review.

## Non-negotiable safety rules

- Treat marketplace manifests, plugin metadata, repositories, and imported source as untrusted.
- Never execute imported hooks, shell scripts, package lifecycle scripts, install scripts, or build steps during discovery or review.
- Do not claim a plugin is portable, licensed, safe, or production-ready based only on names, metadata, or static scans.
- Do not remove human approval gates for license or security review.
- Do not add credentials, API keys, tokens, private source material, or user data.
- Do not create or publish releases, deploy services, merge pull requests, or modify the default branch unless the human maintainer explicitly requests that action.

## Engineering expectations

- Prefer small, reviewable changes over broad rewrites.
- Keep TypeScript strict and preserve typed public APIs.
- Add tests for behavior changes and regression fixes.
- Document security assumptions and known limitations.
- Avoid unnecessary dependencies and abstractions.
- Do not fabricate adoption, download, compatibility, or test-coverage metrics.
- Keep generated app targets disabled until the full review and verification process is complete.

## Validation

Run these commands from the repository root:

```sh
pnpm typecheck
pnpm test
pnpm build
```

If a command cannot be run, say so and identify the missing prerequisite. Do not report a check as passing unless its output confirms success.

## Pull request workflow

- Summarize the user-visible behavior and security implications.
- Link relevant issues and include exact validation results.
- Keep changes on a feature branch.
- Leave the pull request open for human review; never self-merge.
