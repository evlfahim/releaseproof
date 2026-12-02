#!/usr/bin/env node
import { writeFileSync } from 'node:fs';
import { workspaceInfo, buildShipNote, renderMarkdown, renderHtml, renderProofJson, getLastTag, listCommitsSince, changedFilesSince, loadProofInputFile, loadTestRunsFile, loadScreenshotsDir, loadPullRequestsGh, assertGitRepo, tagExists } from '@releaseproof/core';

const args = process.argv.slice(2);
const get = (flag: string): string | undefined => {
  const i = args.indexOf(flag);
  return i >= 0 ? args[i + 1] : undefined;
};

const HELP = `Usage: releaseproof [options]

Options:
  --repo <path>          Repository path (default: .)
  --since <tag>          Only include commits since this tag (default: last tag)
  --input <proof.json>   Load a full proof input JSON file
  --tests <file>         Load test runs JSON (array or { testRuns: [...] })
  --screenshots <dir>    Load screenshots from a directory
  --gh                   Enrich with pull requests via gh CLI (ignored with --offline)
  --offline              Offline mode: never call gh or the network
  --format <fmt>         Output format: md | html | json | all (default: all when files given, else summary)
  --risk-threshold <n>   Only keep risks with score >= n (0-100, default: 0)
  --out <md>             Write Markdown ship note to <md>
  --html <html>          Write printable HTML one-pager to <html>
  --json [proof.json]    Print/write proof.json (bare --json prints summary JSON to stdout)
  -h, --help             Show this help

Exit codes: 0 success, 1 input/repo error, 2 invalid flag value, 3 empty ship note (warning printed)
`;

if (args.includes('--help') || args.includes('-h')) {
  console.log(HELP);
  process.exit(0);
}

const repo = get('--repo') ?? '.';

function fail(msg: string, code = 1): never {
  console.error(`error: ${msg}`);
  process.exit(code);
}

try {
  assertGitRepo(repo);
} catch (e) {
  fail((e as Error).message);
}
const since = get('--since');
if (since && !tagExists(repo, since)) {
  fail(`--since tag not found: ${since}`);
}
const input = get('--input');
const tests = get('--tests');
const shots = get('--screenshots');
const offline = args.includes('--offline');
const gh = args.includes('--gh') && !offline;
const format = (get('--format') ?? 'all').toLowerCase();
if (!['md', 'html', 'json', 'all'].includes(format)) {
  console.error(`Unknown --format "${format}" (expected md|html|json|all)`);
  process.exit(2);
}
const thresholdRaw = get('--risk-threshold');
const riskThreshold = thresholdRaw === undefined ? 0 : Number(thresholdRaw);
if (!Number.isFinite(riskThreshold) || riskThreshold < 0 || riskThreshold > 100) {
  console.error('--risk-threshold must be a number between 0 and 100');
  process.exit(2);
}
const jsonIdx = args.indexOf('--json');
const jsonPath = jsonIdx >= 0 && args[jsonIdx + 1] && !args[jsonIdx + 1].startsWith('--') ? args[jsonIdx + 1] : undefined;
const json = jsonIdx >= 0 || format === 'json';
const out = get('--out');
const html = get('--html');

const lastTag = getLastTag(repo);
const effectiveSince = since ?? lastTag ?? undefined;

let proofInput: import('@releaseproof/core').ProofInput;
let files: string[];

if (input) {
  let p: import('@releaseproof/core').ProofInput;
  try {
    p = loadProofInputFile(input);
  } catch (e) {
    fail((e as Error).message);
  }
  proofInput = { ...p, repo: p.repo || repo, since: p.since ?? effectiveSince };
  files = [...new Set(p.commits.flatMap(c => c.files))];
} else {
  const commits = listCommitsSince(repo, effectiveSince);
  files = changedFilesSince(repo, effectiveSince);
  proofInput = { repo, since: effectiveSince, commits, pullRequests: [], testRuns: [], screenshots: [], lastTag: lastTag ?? undefined };
}
try {
  if (tests) proofInput.testRuns = loadTestRunsFile(tests);
  if (shots) proofInput.screenshots = loadScreenshotsDir(shots);
} catch (e) {
  fail((e as Error).message);
}
if (gh) proofInput.pullRequests = loadPullRequestsGh(repo, effectiveSince, (msg) => console.error(`warning: ${msg}`));

const note = buildShipNote(proofInput, 'unreleased', { riskThreshold });

const wantMd = format === 'all' || format === 'md';
const wantHtml = format === 'all' || format === 'html';
const wantJson = format === 'all' || format === 'json';

const isEmpty = note.evidence.commits.length === 0 && note.evidence.pullRequests.length === 0 && note.evidence.testRuns.length === 0 && note.evidence.screenshots.length === 0;

let wrote = false;
if (out && wantMd) { writeFileSync(out, renderMarkdown(note)); console.log(`wrote ${out}`); wrote = true; }
if (html && wantHtml) { writeFileSync(html, renderHtml(note)); console.log(`wrote ${html}`); wrote = true; }
if (json && jsonPath && wantJson) { writeFileSync(jsonPath, renderProofJson(note)); console.log(`wrote ${jsonPath}`); wrote = true; }
if (isEmpty) {
  console.error('warning: ship note is empty (no commits, pull requests, test runs or screenshots)');
  if (wrote) process.exit(3);
}
if (wrote) process.exit(isEmpty ? 3 : 0);

if (json && wantJson) {
  if (format === 'json' && !jsonPath && args.indexOf('--json') < 0) {
    console.log(renderProofJson(note));
  } else {
    console.log(JSON.stringify({ repo, since: effectiveSince ?? null, lastTag, commits: proofInput.commits, files, pullRequests: proofInput.pullRequests, testRuns: proofInput.testRuns, screenshots: proofInput.screenshots }, null, 2));
  }
} else if (wantHtml && !html) {
  console.log(renderHtml(note));
} else if (wantMd && !out) {
  console.log(renderMarkdown(note));
} else {
  const info = workspaceInfo();
  console.log(`releaseproof CLI (${info.version})`);
  console.log(`repo: ${repo}`);
  console.log(`since: ${effectiveSince ?? '(none)'}`);
  console.log(`commits: ${proofInput.commits.length}`);
  console.log(`pull requests: ${proofInput.pullRequests.length}`);
  console.log(`test runs: ${proofInput.testRuns.length}`);
  console.log(`screenshots: ${proofInput.screenshots.length}`);
}
if (isEmpty) process.exit(3);

