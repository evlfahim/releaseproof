export interface Commit {
  sha: string;
  shortSha: string;
  message: string;
  author: string;
  date: string; // ISO 8601
  files: string[];
  prUrl?: string;
  prNumber?: number;
}

export interface PullRequest {
  number: number;
  title: string;
  url?: string;
  state: 'open' | 'merged' | 'closed';
  author?: string;
  mergedAt?: string;
  labels?: string[];
  commits: string[]; // shas
}

export interface TestResult {
  name: string;
  status: 'passed' | 'failed' | 'skipped' | 'flaky';
  durationMs?: number;
  retries?: number;
  message?: string;
}

export interface TestRun {
  suite: string;
  status: 'passed' | 'failed' | 'partial' | 'unknown';
  startedAt?: string;
  finishedAt?: string;
  total: number;
  passed: number;
  failed: number;
  skipped: number;
  flaky: number;
  results: TestResult[];
}

export interface Screenshot {
  id: string;
  path: string;
  caption: string;
  takenAt?: string;
  diffNote?: string; // human-readable visual diff note
  diffStatus?: 'none' | 'changed' | 'unknown';
}

export type RiskSeverity = 'low' | 'medium' | 'high' | 'critical';

export interface RiskItem {
  id: string;
  title: string;
  severity: RiskSeverity;
  score: number; // 0-100 deterministic
  category: 'tests' | 'coverage' | 'files' | 'screenshots' | 'rollback' | 'unknown';
  detail: string;
  evidence?: string[];
}

export interface RollbackPlan {
  lastKnownGood: string | null;
  tag?: string;
  migrations: string[];
  featureFlags: string[];
  steps: string[];
  notes: string[];
}

export interface ShipNote {
  version: string;
  generatedAt: string;
  repo: string;
  since?: string;
  summary: string;
  whyShip: string[];
  risks: RiskItem[];
  rollback: RollbackPlan;
  evidence: {
    commits: Commit[];
    pullRequests: PullRequest[];
    testRuns: TestRun[];
    screenshots: Screenshot[];
  };
  unknowns: string[];
  decision: 'ship' | 'ship-with-risks' | 'do-not-ship' | 'needs-review';
}

export interface ProofInput {
  repo: string;
  since?: string;
  commits: Commit[];
  pullRequests: PullRequest[];
  testRuns: TestRun[];
  screenshots: Screenshot[];
  migrations?: string[];
  featureFlags?: string[];
  lastKnownGood?: string;
  lastTag?: string;
}
