import type { ProofInput, RiskItem, RiskSeverity, TestRun } from './types.ts';

const SEVERITY_ORDER: RiskSeverity[] = ['low', 'medium', 'high', 'critical'];

function severityFor(score: number): RiskSeverity {
  if (score >= 75) return 'critical';
  if (score >= 50) return 'high';
  if (score >= 25) return 'medium';
  return 'low';
}

function clamp(n: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, n));
}

const RISKY_PATH = /(migration|schema|auth|security|payment|billing|api|config|env|secret|db|database|infra|deploy)/i;

export function scoreRisks(input: ProofInput): RiskItem[] {
  const risks: RiskItem[] = [];
  const allFiles = [...new Set(input.commits.flatMap(c => c.files))];

  // Tests risk
  const runs = input.testRuns;
  if (runs.length === 0) {
    risks.push({
      id: 'tests-missing',
      title: 'No test evidence',
      severity: 'high',
      score: 60,
      category: 'tests',
      detail: 'No test runs were provided; safety cannot be verified from evidence.',
      evidence: [],
    });
  } else {
    const total = runs.reduce((s, r) => s + r.total, 0);
    const failed = runs.reduce((s, r) => s + r.failed, 0);
    const flaky = runs.reduce((s, r) => s + r.flaky, 0);
    const skipped = runs.reduce((s, r) => s + r.skipped, 0);
    const failRate = total > 0 ? failed / total : 0;
    const flakyRate = total > 0 ? flaky / total : 0;
    const score = clamp(failRate * 100 * 1.5 + flakyRate * 100 * 0.5 + (skipped > 0 ? 5 : 0));
    if (score > 0) {
      risks.push({
        id: 'tests-failures',
        title: failed > 0 ? `${failed} failing test(s)` : `${flaky} flaky test(s)`,
        severity: severityFor(score),
        score: Math.round(score),
        category: 'tests',
        detail: `${failed} failed, ${flaky} flaky, ${skipped} skipped out of ${total} tests across ${runs.length} suite(s).`,
        evidence: runs.filter(r => r.failed > 0 || r.flaky > 0).map(r => r.suite),
      });
    }
    const failing = runs.flatMap(r => r.results.filter(x => x.status === 'failed').map(x => `${r.suite}:${x.name}`));
    if (failing.length > 0) {
      risks.push({
        id: 'tests-failing-names',
        title: 'Failing tests',
        severity: 'high',
        score: 70,
        category: 'tests',
        detail: failing.slice(0, 5).join(', ') + (failing.length > 5 ? ` (+${failing.length - 5} more)` : ''),
        evidence: failing.slice(0, 5),
      });
    }
  }

  // Files risk
  const risky = allFiles.filter(f => RISKY_PATH.test(f));
  const scoreFiles = clamp(allFiles.length * 2 + risky.length * 8);
  if (allFiles.length > 0) {
    risks.push({
      id: 'files-changed',
      title: `${allFiles.length} file(s) changed`,
      severity: severityFor(scoreFiles),
      score: Math.round(scoreFiles),
      category: 'files',
      detail: risky.length > 0
        ? `${risky.length} risky path(s): ${risky.slice(0, 5).join(', ')}${risky.length > 5 ? ' …' : ''}`
        : 'No high-risk paths touched.',
      evidence: risky.slice(0, 10),
    });
  }

  // Screenshots risk
  const changedShots = input.screenshots.filter(s => s.diffStatus === 'changed');
  const unknownShots = input.screenshots.filter(s => s.diffStatus === 'unknown' || s.diffStatus === undefined);
  if (changedShots.length > 0) {
    risks.push({
      id: 'screenshots-changed',
      title: `${changedShots.length} screenshot(s) changed`,
      severity: 'medium',
      score: clamp(30 + changedShots.length * 10),
      category: 'screenshots',
      detail: changedShots.map(s => s.caption).join('; '),
      evidence: changedShots.map(s => s.id),
    });
  }
  if (unknownShots.length > 0 && input.screenshots.length > 0) {
    risks.push({
      id: 'screenshots-unknown',
      title: 'Screenshot diffs unverified',
      severity: 'low',
      score: 15,
      category: 'screenshots',
      detail: `${unknownShots.length} screenshot(s) have no diff status.`,
      evidence: unknownShots.map(s => s.id),
    });
  }

  // Rollback risk
  if (!input.lastKnownGood && !input.lastTag) {
    risks.push({
      id: 'rollback-unknown',
      title: 'No rollback anchor',
      severity: 'medium',
      score: 40,
      category: 'rollback',
      detail: 'No last-known-good commit or tag provided; rollback target is unknown.',
      evidence: [],
    });
  }
  if ((input.migrations?.length ?? 0) > 0) {
    risks.push({
      id: 'migrations',
      title: `${input.migrations!.length} migration(s)`,
      severity: 'medium',
      score: clamp(25 + input.migrations!.length * 10),
      category: 'rollback',
      detail: input.migrations!.join(', '),
      evidence: input.migrations,
    });
  }

  // Unknowns
  if (input.pullRequests.length === 0 && input.commits.length > 0) {
    risks.push({
      id: 'prs-missing',
      title: 'No PR evidence',
      severity: 'low',
      score: 20,
      category: 'unknown',
      detail: 'Commits exist but no pull requests were provided.',
      evidence: [],
    });
  }

  return risks.sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
}

export function overallDecision(risks: RiskItem[]): 'ship' | 'ship-with-risks' | 'do-not-ship' | 'needs-review' {
  if (risks.some(r => r.severity === 'critical')) return 'do-not-ship';
  const high = risks.filter(r => r.severity === 'high').length;
  const medium = risks.filter(r => r.severity === 'medium').length;
  if (high >= 2) return 'do-not-ship';
  if (high === 1 || medium >= 3) return 'ship-with-risks';
  if (medium >= 1) return 'needs-review';
  return 'ship';
}

export function riskSummary(risks: RiskItem[]): string {
  if (risks.length === 0) return 'No risks identified.';
  const bySev = new Map<RiskSeverity, number>();
  for (const r of risks) bySev.set(r.severity, (bySev.get(r.severity) ?? 0) + 1);
  const parts = SEVERITY_ORDER.filter(s => bySev.has(s)).map(s => `${bySev.get(s)} ${s}`);
  return `${risks.length} risk(s): ${parts.join(', ')}`;
}
