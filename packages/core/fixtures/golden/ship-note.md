# Ship Note — v0.2.0

**Repo:** example/releaseproof  
**Since:** v0.1.0  
**Generated:** 2026-12-02T00:00:00.000Z  
**Decision:** NEEDS-REVIEW  

## Summary

2 commit(s), 2 PR(s) (2 merged), 42 test(s) (0 failed, 1 flaky), 3 changed file(s).

Risk profile: 3 risk(s): 2 low, 1 medium

## Why ship

- All 42 tests pass (1 flaky).
- 2 PR(s) merged into the range.
- No screenshot regressions detected.
- Rollback anchor available: v0.1.0.

## Risk register

### [MEDIUM] 1 migration(s) (35/100)

0001_init
Evidence: 0001_init

### [LOW] 3 file(s) changed (6/100)

No high-risk paths touched.

### [LOW] 1 flaky test(s) (6/100)

0 failed, 1 flaky, 1 skipped out of 42 tests across 1 suite(s).
Evidence: unit

## Rollback plan

- Last known good: v0.1.0
- Tag: v0.1.0
- Migrations: 0001_init
- Feature flags: new-ship-note

1. Revert to last-known-good commit v0.1.0.
1. Apply rollback migrations for: 0001_init.
1. Disable feature flags: new-ship-note.
> Migrations may be irreversible; confirm down-migrations exist.
> Latest commit in range: abc123d (feat: add ship note generator).

## Evidence

### Commits

- `abc123d` feat: add ship note generator — Ada (2026-11-28T10:00:00Z)
- `def456a` fix: handle empty test run — Grace (2026-11-29T09:30:00Z)

### Pull requests

- #12 Add ship note generator (merged) — https://example.com/pr/12
- #13 Handle empty test run (merged)

### Test runs

- unit: passed — 40/42 passed, 0 failed, 1 flaky, 1 skipped

### Screenshots

- Home page renders ship note (home) — diff: none

## Unknowns

None.
