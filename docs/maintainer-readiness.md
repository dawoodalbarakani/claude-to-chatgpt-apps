# Maintainer readiness and evidence

This document tracks project operations honestly; it is not a claim of adoption or program eligibility.

## Current baseline

- Repository: public GitHub repository.
- Primary maintainer: repository owner.
- Project stage: early development / scaffold.
- Automated checks: GitHub Actions CI exists.
- Releases: no tagged releases at the baseline audit.
- Community activity: no issues or pull requests at the baseline audit.
- Adoption: no verified usage or download metrics recorded at the baseline audit.
- Dependency lockfile: not present at the baseline audit.

Re-check these facts before any grant, program, or funding application. GitHub metrics change over time.

## Evidence to collect over time

- Real downstream users and documented use cases.
- Package downloads, if packages are published.
- GitHub stars, forks, clones, and traffic where available.
- Issues triaged and answered by maintainers.
- Pull requests reviewed and merged.
- Releases, changelog entries, and security advisories.
- CI reliability and test coverage.
- External projects or maintainers depending on the toolkit.

Do not count marketplace entries discovered as converted plugins, active users, or approved integrations.

## Maintainer workflow

1. Triage new issues and label reproducible defects.
2. Require focused pull requests with tests and documentation.
3. Run typecheck, tests, and build in CI.
4. Review third-party source provenance, licensing, and security before conversion.
5. Record material changes in the changelog.
6. Tag a release only after the release checklist is satisfied.

## Codex workflow proposal

If Codex or another coding assistant is used, keep it as a maintainer aid:
- Draft test cases and documentation changes.
- Summarize issue reports and propose reproductions.
- Review diffs for regressions and security-sensitive changes.
- Prepare release notes from merged commits.

A human maintainer must review, run, and approve all proposed changes. Do not grant automated agents unrestricted repository, deployment, or secret access.
