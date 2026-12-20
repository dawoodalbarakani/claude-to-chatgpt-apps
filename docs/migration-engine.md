# Migration engine

The `@studio/migration-engine` package turns a caller-supplied source snapshot into a disabled, reviewable migration package.

## API

```ts
import { inspectPluginSource } from '@studio/migration-engine';

const result = inspectPluginSource({
  name: 'Example plugin',
  description: 'A short description',
  source: {
    sourceType: 'git',
    url: 'https://github.com/example/plugin',
    ref: 'immutable-commit-sha'
  },
  files: [
    { path: '.claude-plugin/plugin.json', content: '{"name":"Example plugin"}' },
    { path: 'skills/review/SKILL.md', content: 'Review the requested changes.' },
    { path: 'LICENSE', content: 'MIT' }
  ]
});
```

The example uses placeholder source data. A real caller must resolve and pin the source revision before creating the snapshot.

## Outputs

- `app/instructions.md`: consolidated skill instructions.
- `app/workflow-drafts.json`: command and agent markdown as draft workflows.
- `migration-report.json`: inventory, blockers, warnings, and heuristic findings.
- `source-inventory.json`: classified source files.

The result also includes a migration plan, MCP server transport hints, and explicit blockers. The app draft is always disabled.

## Input and safety boundaries

- Maximum 500 files, 1 MB per file, and 5 MB total UTF-8 content.
- Reject absolute paths, drive-qualified paths, traversal segments, duplicate paths, and malformed JSON.
- Do not fetch remote repositories, install dependencies, execute hooks, run scripts, or invoke imported code.
- Do not copy MCP command lines, arguments, environment variables, or credentials into the migration output.
- Redact common credential-like assignments and bearer tokens from generated instructions and workflow drafts.
- Preserve only a small allowlist of source provenance fields and redact credential-like values from URLs.
- A missing license, hook configuration, or critical heuristic security finding blocks further progression.

## Limitations

This is a source-snapshot inspector and migration-draft exporter, not a complete Claude Code parser or a runnable ChatGPT App generator. Its static scanner is heuristic and may produce false positives or miss issues. Human review of provenance, license terms, source behavior, MCP schemas, authentication, and target API compatibility remains mandatory.
