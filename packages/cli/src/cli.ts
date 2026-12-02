#!/usr/bin/env node
import { workspaceInfo, getLastTag, listCommitsSince, changedFilesSince } from '@releaseproof/core';

const args = process.argv.slice(2);
const get = (flag: string): string | undefined => {
  const i = args.indexOf(flag);
  return i >= 0 ? args[i + 1] : undefined;
};

const repo = get('--repo') ?? '.';
const since = get('--since');
const json = args.includes('--json');

if (args.includes('--help') || args.includes('-h')) {
  console.log('Usage: releaseproof [--repo <path>] [--since <tag>] [--json]');
  process.exit(0);
}

const lastTag = getLastTag(repo);
const effectiveSince = since ?? lastTag ?? undefined;
const commits = listCommitsSince(repo, effectiveSince);
const files = changedFilesSince(repo, effectiveSince);

if (json) {
  console.log(JSON.stringify({ repo, since: effectiveSince ?? null, lastTag, commits, files }, null, 2));
} else {
  const info = workspaceInfo();
  console.log(`releaseproof CLI (${info.version})`);
  console.log(`repo: ${repo}`);
  console.log(`since: ${effectiveSince ?? '(none)'}`);
  console.log(`commits: ${commits.length}`);
  for (const c of commits) console.log(`  ${c.shortSha} ${c.message} (${c.files.length} files)`);
  console.log(`changed files: ${files.length}`);
}
