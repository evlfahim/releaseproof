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

### Exit codes

- `0` — success
- `1` — input/repo error (missing file, invalid JSON, missing tag, etc.)
- `2` — invalid flag value (bad `--format`, `--risk-threshold` out of range)
- `3` — ship note is empty (no commits, PRs, test runs or screenshots); a warning is printed and the note is still written/printed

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

ReleaseProof is local-first. By default it reads git history and local files only — no account, no network, no `gh` call.

- `--offline` guarantees zero network/CLI calls: no `gh` invocation, no network access. It also overrides `--gh`.
- Without `--gh`, the CLI never shells out to `gh`.
- `--gh` shells out to the `gh` CLI (`gh pr list --repo <repo> --state all --limit 50 --json ...`) to enrich the ship note with pull requests. This is the only optional network-touching step.
- `gh` requires authentication. In automation, set the `GH_TOKEN` environment variable (or run `gh auth login` interactively). If `gh` is missing, unauthenticated, or fails, ReleaseProof prints a `warning: gh enrichment skipped: ...` line to stderr and continues with an empty PR list — it does not fail the run.
- Screenshots are embedded as data URIs in the HTML output, so the one-pager is fully self-contained.

Offline guarantee: with `--offline` (or without `--gh`), ReleaseProof makes no network or external-CLI calls; the only I/O is reading the repo, input files and screenshots.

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
