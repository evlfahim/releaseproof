import { execFileSync } from 'node:child_process';
import { existsSync, statSync } from 'node:fs';
import type { Commit } from './types.ts';

function git(repo: string, args: string[]): string {
  return execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
}

export function getLastTag(repo: string): string | null {
  try {
    const out = git(repo, ['describe', '--tags', '--abbrev=0']).trim();
    return out || null;
  } catch {
    return null;
  }
}

export function listCommitsSince(repo: string, since?: string): Commit[] {
  const range = since ? `${since}..HEAD` : 'HEAD';
  let out: string;
  try {
    out = git(repo, ['log', range, '--format=%H%x1f%h%x1f%an%x1f%aI%x1f%B%x1e']);
  } catch {
    return [];
  }
  const commits: Commit[] = [];
  for (const block of out.split('\x1e').map(s => s.trim()).filter(Boolean)) {
    const parts = block.split('\x1f');
    if (parts.length < 5) continue;
    const [sha, shortSha, author, date, ...bodyParts] = parts;
    const message = bodyParts.join('\x1f').trim().split('\n')[0];
    let files: string[] = [];
    try {
      const f = git(repo, ['diff-tree', '--no-commit-id', '--name-only', '-r', sha]).trim();
      files = f ? f.split('\n').filter(Boolean) : [];
    } catch {
      files = [];
    }
    commits.push({ sha, shortSha, message, author, date, files });
  }
  return commits;
}

export function changedFilesSince(repo: string, since?: string): string[] {
  const range = since ? `${since}..HEAD` : 'HEAD';
  try {
    const out = git(repo, ['diff', '--name-only', range]).trim();
    return out ? [...new Set(out.split('\n').filter(Boolean))] : [];
  } catch {
    return [];
  }
}

export function assertGitRepo(repo: string): void {
  if (!existsSync(repo)) throw new Error(`repository path does not exist: ${repo}`);
  if (!statSync(repo).isDirectory()) throw new Error(`repository path is not a directory: ${repo}`);
  try {
    execFileSync('git', ['-C', repo, 'rev-parse', '--is-inside-work-tree'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  } catch {
    throw new Error(`not a git repository: ${repo}`);
  }
}

export function tagExists(repo: string, tag: string): boolean {
  try {
    execFileSync('git', ['-C', repo, 'rev-parse', '--verify', '--quiet', `refs/tags/${tag}`], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    return true;
  } catch {
    return false;
  }
}
