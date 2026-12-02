import type { ProofInput, ShipNote, RiskItem } from './types.ts';
import { scoreRisks, overallDecision, riskSummary } from './risk.ts';
import { buildRollbackPlan } from './rollback.ts';

export interface BuildShipNoteOptions {
  riskThreshold?: number;
  generatedAt?: string;
}

export function buildShipNote(input: ProofInput, version = 'unreleased', opts: BuildShipNoteOptions = {}): ShipNote {
  const threshold = opts.riskThreshold ?? 0;
  const generatedAt = opts.generatedAt ?? new Date().toISOString();
  const risks = scoreRisks(input).filter(r => r.score >= threshold);
  const rollback = buildRollbackPlan(input);
  const decision = overallDecision(risks);
  const totalTests = input.testRuns.reduce((s, r) => s + r.total, 0);
  const failed = input.testRuns.reduce((s, r) => s + r.failed, 0);
  const flaky = input.testRuns.reduce((s, r) => s + r.flaky, 0);
  const files = [...new Set(input.commits.flatMap(c => c.files))];
  const prs = input.pullRequests;
  const merged = prs.filter(p => p.state === 'merged').length;

  const summary = `${input.commits.length} commit(s), ${prs.length} PR(s) (${merged} merged), ${totalTests} test(s) (${failed} failed, ${flaky} flaky), ${files.length} changed file(s).`;

  const whyShip: string[] = [];
  if (failed === 0 && totalTests > 0) whyShip.push(`All ${totalTests} tests pass (${flaky} flaky).`);
  if (merged > 0) whyShip.push(`${merged} PR(s) merged into the range.`);
  if (input.screenshots.length > 0 && input.screenshots.every(s => s.diffStatus !== 'changed')) whyShip.push('No screenshot regressions detected.');
  if (rollback.lastKnownGood) whyShip.push(`Rollback anchor available: ${rollback.lastKnownGood}.`);
  if (whyShip.length === 0) whyShip.push('No positive evidence found; review the risk register before shipping.');

  const unknowns: string[] = [];
  if (input.testRuns.length === 0) unknowns.push('No test evidence provided.');
  if (input.pullRequests.length === 0 && input.commits.length > 0) unknowns.push('No pull requests provided for the commits in range.');
  if (!input.lastKnownGood && !input.lastTag) unknowns.push('No last-known-good commit or tag.');
  if (input.screenshots.some(s => s.diffStatus === undefined || s.diffStatus === 'unknown')) unknowns.push('Some screenshot diffs are unverified.');

  return {
    version,
    generatedAt,
    repo: input.repo,
    since: input.since,
    summary,
    whyShip,
    risks,
    rollback,
    evidence: {
      commits: input.commits,
      pullRequests: input.pullRequests,
      testRuns: input.testRuns,
      screenshots: input.screenshots,
    },
    unknowns,
    decision,
  };
}

function fmtDate(d?: string): string { return d ?? 'unknown'; }

export function renderMarkdown(note: ShipNote): string {
  const L: string[] = [];
  L.push(`# Ship Note — ${note.version}`);
  L.push('');
  L.push(`**Repo:** ${note.repo}  `);
  L.push(`**Since:** ${note.since ?? '(all history)'}  `);
  L.push(`**Generated:** ${note.generatedAt}  `);
  L.push(`**Decision:** ${note.decision.toUpperCase()}  `);
  L.push('');
  L.push('## Summary');
  L.push('');
  L.push(note.summary);
  L.push('');
  L.push(`Risk profile: ${riskSummary(note.risks)}`);
  L.push('');
  L.push('## Why ship');
  L.push('');
  for (const w of note.whyShip) L.push(`- ${w}`);
  L.push('');
  L.push('## Risk register');
  L.push('');
  if (note.risks.length === 0) L.push('No risks identified.');
  for (const r of note.risks) {
    L.push(`### [${r.severity.toUpperCase()}] ${r.title} (${r.score}/100)`);
    L.push('');
    L.push(r.detail);
    if (r.evidence && r.evidence.length > 0) L.push(`Evidence: ${r.evidence.join(', ')}`);
    L.push('');
  }
  L.push('## Rollback plan');
  L.push('');
  L.push(`- Last known good: ${note.rollback.lastKnownGood ?? 'unknown'}`);
  if (note.rollback.tag) L.push(`- Tag: ${note.rollback.tag}`);
  if (note.rollback.migrations.length > 0) L.push(`- Migrations: ${note.rollback.migrations.join(', ')}`);
  if (note.rollback.featureFlags.length > 0) L.push(`- Feature flags: ${note.rollback.featureFlags.join(', ')}`);
  L.push('');
  for (const s of note.rollback.steps) L.push(`1. ${s}`);
  for (const n of note.rollback.notes) L.push(`> ${n}`);
  L.push('');
  L.push('## Evidence');
  L.push('');
  L.push('### Commits');
  L.push('');
  if (note.evidence.commits.length === 0) L.push('_No commits._');
  for (const c of note.evidence.commits) L.push(`- \`${c.shortSha}\` ${c.message} — ${c.author} (${fmtDate(c.date)})`);
  L.push('');
  L.push('### Pull requests');
  L.push('');
  if (note.evidence.pullRequests.length === 0) L.push('_No pull requests._');
  for (const p of note.evidence.pullRequests) L.push(`- #${p.number} ${p.title} (${p.state})${p.url ? ` — ${p.url}` : ''}`);
  L.push('');
  L.push('### Test runs');
  L.push('');
  if (note.evidence.testRuns.length === 0) L.push('_No test runs._');
  for (const t of note.evidence.testRuns) L.push(`- ${t.suite}: ${t.status} — ${t.passed}/${t.total} passed, ${t.failed} failed, ${t.flaky} flaky, ${t.skipped} skipped`);
  L.push('');
  L.push('### Screenshots');
  L.push('');
  if (note.evidence.screenshots.length === 0) L.push('_No screenshots._');
  for (const s of note.evidence.screenshots) L.push(`- ${s.caption} (${s.id})${s.diffStatus ? ` — diff: ${s.diffStatus}` : ''}`);
  L.push('');
  L.push('## Unknowns');
  L.push('');
  if (note.unknowns.length === 0) L.push('None.');
  for (const u of note.unknowns) L.push(`- ${u}`);
  L.push('');
  return L.join('\n');
}

export function riskList(note: ShipNote): RiskItem[] { return note.risks; }
