import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, basename, extname } from 'node:path';
import type { PullRequest, Screenshot, TestRun, ProofInput } from './types.ts';
import { parseProofInput } from './validate.ts';

export function loadProofInputFile(path: string): ProofInput {
  const raw = JSON.parse(readFileSync(path, 'utf8'));
  return parseProofInput(raw);
}

export function loadTestRunsFile(path: string): TestRun[] {
  const raw = JSON.parse(readFileSync(path, 'utf8'));
  const arr = Array.isArray(raw) ? raw : raw.testRuns;
  if (!Array.isArray(arr)) throw new Error('test runs file must be an array or { testRuns: [...] }');
  return arr as TestRun[];
}

export function loadScreenshotsDir(dir: string): Screenshot[] {
  if (!existsSync(dir)) return [];
  const exts = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif']);
  const out: Screenshot[] = [];
  for (const f of readdirSync(dir)) {
    const ext = extname(f).toLowerCase();
    if (!exts.has(ext)) continue;
    const id = basename(f, ext);
    out.push({ id, path: join(dir, f), caption: id.replace(/[-_]/g, ' ') });
  }
  return out.sort((a, b) => a.id.localeCompare(b.id));
}

export function loadPullRequestsGh(repo: string, since?: string): PullRequest[] {
  try {
    const args = ['pr', 'list', '--repo', repo, '--state', 'all', '--limit', '50',
      '--json', 'number,title,url,state,author,mergedAt,labels,commits'];
    const out = execFileSync('gh', args, { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
    const raw = JSON.parse(out) as Array<Record<string, unknown>>;
    return raw.map(r => ({
      number: r.number as number,
      title: (r.title as string) ?? '',
      url: r.url as string | undefined,
      state: ((r.state as string)?.toLowerCase() === 'merged' ? 'merged' : (r.state as string)?.toLowerCase() === 'closed' ? 'closed' : 'open') as PullRequest['state'],
      author: (r.author as { login?: string } | undefined)?.login,
      mergedAt: r.mergedAt as string | undefined,
      labels: Array.isArray(r.labels) ? (r.labels as Array<{ name?: string }>).map(l => l.name).filter(Boolean) as string[] : undefined,
      commits: Array.isArray(r.commits) ? (r.commits as Array<{ oid?: string }>).map(c => c.oid).filter(Boolean) as string[] : [],
    }));
  } catch {
    return [];
  }
}
