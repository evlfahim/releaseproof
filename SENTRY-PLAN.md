# ReleaseProof

> A local-first CLI/web tool that turns commits, PRs, test results and screenshots into a one-page ship note that explains why a release is safe to ship, what could break, and how to roll back.

Task: ReleaseProof: local-first release proof generator that turns commits, PRs, tests and screenshots into a one-page ship note with risks and rollback; better than changelogs by explaining why ship #devtools #vscode #web _(idea from Jarvis)_

## Why it is better than what exists
- Changelogs that list what changed without saying why it is safe
- Release-note generators that ignore test evidence and rollback risk
- CI dashboards that show pass/fail but not a decision-ready ship note
- Hosted release tools that require accounts and send code metadata to the cloud

## Features
- Local-first: reads git history, local test JSON and screenshots; no required account or paid service
- One-page ship note in Markdown and printable HTML: summary, why ship, risk register, rollback plan, evidence
- Deterministic risk scoring from changed files, test coverage, flaky/failing tests and screenshot diffs
- PR/commit grouping with links to evidence and explicit unknowns
- Screenshot evidence gallery with human-readable captions and optional visual diff notes
- Rollback plan generated from tags, migrations, feature flags and last-known-good commit
- Offline mode with optional gh/GitHub CLI enrichment when available
- Exportable artifacts: ship-note.md, ship-note.html, proof.json
- VS Code extension and web UI over the same core engine

## Stack
TypeScript/Node 20+, pnpm workspaces, Vitest, commander/yargs CLI, React+Vite web UI, plain HTML/CSS output; optional VS Code extension using the same core package

## Becoming a plugin
Keep packages/core pure TypeScript with no vscode/DOM imports; CLI and web import it directly; VS Code extension wraps core via a thin extension host calling the same API and renders a webview/sidebar; npm package can be installed as a CLI or imported as a library

## Steps
- [x] 1. Set up pnpm workspace with packages/core, packages/cli, packages/web and packages/vscode-extension; add Vitest and run `pnpm test`
- [x] 2. Implement core types for Commit, PullRequest, TestRun, Screenshot, RiskItem and ShipNote; add fixtures and `pnpm test`
- [x] 3. Add git reader that lists commits since last tag and changed files; verify with `pnpm cli -- --repo . --since v0.1.0 --json`
- [x] 4. Add PR/test/screenshot loaders for local JSON and optional gh CLI; verify with `pnpm cli -- --repo . --input ./fixtures/proof.json --json`
- [x] 5. Implement deterministic risk scoring and rollback planner; verify with `pnpm test -- risk`
- [x] 6. Generate Markdown ship note with summary, why ship, risks, rollback and evidence; verify with `pnpm cli -- --repo . --out ship-note.md`
- [x] 7. Generate printable HTML one-pager and proof.json; verify with `pnpm cli -- --repo . --html ship-note.html --json proof.json`
- [x] 8. Add screenshot gallery and captions from local images; verify by opening `ship-note.html`
- [x] 9. Add web UI with React/Vite that loads proof.json and renders the one-pager; verify with `pnpm web` and `pnpm test -- web`
- [x] 10. Add VS Code extension skeleton that calls core and shows the ship note in a webview; verify with `pnpm vscode:compile`
- [x] 11. Add CLI flags for offline mode, output format, since-tag and risk threshold; verify with `pnpm cli -- --help`
- [x] 12. Add snapshot tests for Markdown/HTML output and a golden fixture; verify with `pnpm test -- snapshot`
- [x] 13. Add README with install, run, input format, offline behavior and plugin/extension packaging notes; verify with `pnpm cli -- --repo . --out README-check.md`
- [x] 14. Catch missing/invalid --input and --repo errors and print friendly messages with non-zero exit codes
- [x] 15. Document --gh/GH_TOKEN behavior and offline guarantees in the README
- [ ] 16. Verify screenshot gallery markup and add visible diff-status badges to the HTML one-pager
- [ ] 17. Add a non-zero exit or explicit warning when a repo yields an empty ship note
