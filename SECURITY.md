# Security Policy

## Scope

Security reports are welcome for this repository's code, build and release workflows, and the handling of third-party marketplace metadata and source code.

## Reporting a vulnerability

Please use GitHub's **Private vulnerability reporting** feature for this repository when it is enabled. If it is unavailable, open a minimal public issue asking the maintainer for a private reporting channel; do not include exploit details, credentials, personal data, or sensitive artifacts in a public issue.

## Safe handling principles

- Treat marketplace manifests, plugin metadata, and source files as untrusted input.
- Do not execute imported scripts, hooks, package lifecycle scripts, or build steps during discovery.
- Pin inspected source to immutable commits where possible.
- Review license, provenance, network access, filesystem access, process execution, and secret handling.
- Static scanning is a triage aid, not proof of safety.
- Keep generated integrations disabled until tests and human review are complete.
- Never upload secrets or private user data to issue trackers or CI logs.

## Supported versions

Only the current default branch is actively maintained while the project is in its early development stage. No production support or security response SLA is promised yet.
