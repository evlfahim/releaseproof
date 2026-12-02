# Changelog

## 0.1.0

Initial release.

- Local-first CLI/web tool that turns commits, PRs, test results and screenshots into a one-page ship note
- Deterministic risk scoring from changed files, test coverage, flaky/failing tests and screenshot diffs
- Rollback plan generated from tags, migrations, feature flags and last-known-good commit
- Markdown and printable HTML one-pager plus machine-readable `proof.json`
- Screenshot evidence gallery with captions and diff-status badges
- Offline mode with optional `gh` CLI enrichment
- React/Vite web UI and VS Code extension over the same core engine
- Friendly CLI errors with non-zero exit codes (1 input/repo, 2 flag value, 3 empty note)
