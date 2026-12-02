import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, basename, extname } from 'node:path';
import type { PullRequest, Screenshot, TestRun, ProofInput } from './types.ts';
import { parseProofInput } from './validate.ts';

function readJsonFile(path: string, label: string): unknown {
  let raw: string;
  try {
    raw = readFileSync(path, 'utf8');
  } catch (e) {
    throw new Error(`${label} not found or unreadable: ${path} (${(e as NodeJS.ErrnoException).code ?? 'error'})`);
  }
  try {
    return JSON.parse(raw);
  } catch (e) {
    throw new Error(`${label} is not valid JSON: ${path} (${(e as Error).message})`);
  }
}

export function loadProofInputFile(path: string): ProofInput {
  const raw = readJsonFile(path, 'proof input');
  try {
    return parseProofInput(raw);
  } catch (e) {
    throw new Error(`invalid proof input ${path}: ${(e as Error).message}`);
  }
}

export function loadTestRunsFile(path: string): TestRun[] {
  const raw = readJsonFile(path, 'test runs') as Record<string, unknown> | unknown[];
  const arr = Array.isArray(raw) ? raw : (raw as Record<string, unknown>).testRuns;
  if (!Array.isArray(arr)) throw new Error(`invalid test runs file ${path}: must be an array or { testRuns: [...] }`);
  return arr as TestRun[];
}

export function loadScreenshotsDir(dir: string): Screenshot[] {
  if (!existsSync(dir)) throw new Error(`screenshots directory not found: ${dir}`);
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

export function loadPullRequestsGh(repo: string, since?: string, onError?: (message: string) => void): PullRequest[] {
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
  } catch (e) {
    onError?.(`gh enrichment skipped: ${(e as Error).message.split('\n')[0]}`);
    return [];
  }
}
