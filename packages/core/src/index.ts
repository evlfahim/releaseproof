export * from './types.ts';
import type { ProofInput } from './types.ts';

export const CORE_VERSION = '0.1.0';

export interface WorkspaceInfo {
  name: string;
  version: string;
}

export function workspaceInfo(): WorkspaceInfo {
  return { name: '@releaseproof/core', version: CORE_VERSION };
}

export function parseProofInput(raw: unknown): ProofInput {
  if (typeof raw !== 'object' || raw === null) throw new Error('proof input must be an object');
  const r = raw as Record<string, unknown>;
  if (typeof r.repo !== 'string' || !r.repo) throw new Error('proof input requires repo');
  const arr = (v: unknown, name: string) => {
    if (v === undefined) return [];
    if (!Array.isArray(v)) throw new Error(`proof input ${name} must be an array`);
    return v;
  };
  const input: ProofInput = {
    repo: r.repo,
    since: typeof r.since === 'string' ? r.since : undefined,
    commits: arr(r.commits, 'commits') as ProofInput['commits'],
    pullRequests: arr(r.pullRequests, 'pullRequests') as ProofInput['pullRequests'],
    testRuns: arr(r.testRuns, 'testRuns') as ProofInput['testRuns'],
    screenshots: arr(r.screenshots, 'screenshots') as ProofInput['screenshots'],
    migrations: Array.isArray(r.migrations) ? (r.migrations as string[]) : undefined,
    featureFlags: Array.isArray(r.featureFlags) ? (r.featureFlags as string[]) : undefined,
    lastKnownGood: typeof r.lastKnownGood === 'string' ? r.lastKnownGood : undefined,
    lastTag: typeof r.lastTag === 'string' ? r.lastTag : undefined,
  };
  for (const c of input.commits) {
    if (!c.sha || !c.message) throw new Error('commit requires sha and message');
    if (!Array.isArray(c.files)) throw new Error(`commit ${c.sha} requires files array`);
  }
  for (const t of input.testRuns) {
    if (!t.suite) throw new Error('test run requires suite');
    if (typeof t.total !== 'number') throw new Error(`test run ${t.suite} requires total`);
  }
  for (const s of input.screenshots) {
    if (!s.id || !s.path || !s.caption) throw new Error('screenshot requires id, path and caption');
  }
  return input;
}
export * from './git.ts';
