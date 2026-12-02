# ReleaseProof

Local-first release proof generator. Turns commits, PRs, test results and screenshots into a one-page ship note that explains **why a release is safe to ship**, **what could break**, and **how to roll back** — better than a changelog, because it shows the evidence behind the decision.

No account, no cloud service required. Everything reads from your local repo, local JSON and local images.

## Install

Requires Node 20+ and pnpm.

```sh
pnpm install
```

## Run

```sh
# Print a Markdown ship note to stdout
pnpm cli -- --repo .

# Write artifacts
pnpm cli -- --repo . --out ship-note.md --html ship-note.html --json proof.json

# Use a full proof input file (commits, PRs, tests, screenshots, migrations, flags)
pnpm cli -- --input ./fixtures/proof.json --screenshots fixtures/shots --html ship-note.html --json proof.json

# Offline mode (never call gh or the network)
pnpm cli -- --repo . --offline --out ship-note.md

# Filter risks by score and limit to commits since a tag
pnpm cli -- --repo . --since v0.1.0 --risk-threshold 40 --out ship-note.md
```

Useful flags (see `pnpm cli -- --help`):

| Flag | Description |
| --- | --- |
| `--repo <path>` | Repository path (default: `.`) |
| `--since <tag>` | Only include commits since this tag (default: last tag) |
| `--input <file>` | Load a full proof input JSON file |
| `--tests <file>` | Load test runs JSON |
| `--screenshots <dir>` | Load screenshots from a directory |
| `--gh` | Enrich with PRs via the `gh` CLI (ignored with `--offline`) |
| `--offline` | Offline mode: never call gh or the network |
| `--format <fmt>` | `md` \| `html` \| `json` \| `all` |
| `--risk-threshold <n>` | Only keep risks with score >= n (0–100) |
| `--out <md>` | Write Markdown ship note |
| `--html <file>` | Write printable HTML one-pager |
| `--json [file]` | Print/write proof.json |

## Input format

`--input` expects a JSON file matching `ProofInput`:

```json
{
  "repo": "example/releaseproof",
  "since": "v0.1.0",
  "commits": [{ "sha": "...", "shortSha": "...", "message": "...", "author": "...", "date": "ISO", "files": ["..."], "prNumber": 12, "prUrl": "..." }],
  "pullRequests": [{ "number": 12, "title": "...", "url": "...", "state": "merged", "author": "...", "mergedAt": "ISO", "labels": ["..."], "commits": ["sha"] }],
  "testRuns": [{ "suite": "unit", "status": "passed", "total": 42, "passed": 40, "failed": 0, "skipped": 1, "flaky": 1, "results": [{ "name": "...", "status": "passed", "durationMs": 80 }] }],
  "screenshots": [{ "id": "home", "path": "fixtures/shots/home.png", "caption": "...", "takenAt": "ISO", "diffStatus": "none", "diffNote": "..." }],
  "migrations": ["0001_init"],
  "featureFlags": ["new-ship-note"],
  "lastKnownGood": "v0.1.0",
  "lastTag": "v0.1.0"
}
```

`--tests` accepts either a bare array of `TestRun` objects or `{ "testRuns": [...] }`.
`--screenshots` loads images from a directory (PNG/JPEG/WebP/GIF) and builds captions from filenames.

## Offline behavior

ReleaseProof is local-first. By default it reads git history and local files only. The optional `--gh` flag shells out to the `gh` CLI to enrich pull requests; `--offline` (or absence of `--gh`) guarantees no network or CLI calls. Screenshots are embedded as data URIs in the HTML output, so the one-pager is fully self-contained.

## Outputs

- `ship-note.md` — Markdown one-pager: summary, why ship, risk register, rollback plan, evidence, unknowns
- `ship-note.html` — printable HTML one-pager with screenshot gallery
- `proof.json` — machine-readable `ShipNote` (decision, risks, rollback, evidence)

## Web UI

```sh
pnpm web
```

Serves the React/Vite UI on localhost. It loads `public/proof.json` (or a file you pick) and renders the one-pager.

## VS Code extension

```sh
pnpm vscode:compile
```

The extension (`packages/vscode-extension`) registers the `ReleaseProof: Show Ship Note` command, which builds a proof input from the workspace folder and renders the ship note in a webview.

## Plugin / packaging notes

- `packages/core` is pure TypeScript with no DOM/vscode imports — it can be imported as a library (`@releaseproof/core`) from any Node 20+ app.
- `packages/cli` exposes a `releaseproof` bin (`node --experimental-strip-types packages/cli/src/cli.ts`).
- `packages/web` is a standard Vite app; `pnpm --filter @releaseproof/web build` produces a static bundle.
- `packages/vscode-extension` wraps core via a thin extension host; package with `vsce` after compiling.
- To publish the CLI as an npm package, build/bundle `packages/core` and `packages/cli` and set the `bin` entry to the compiled CLI.

## Development

```sh
pnpm test          # full Vitest suite
pnpm test -- risk  # subset
```
