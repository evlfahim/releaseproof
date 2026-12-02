import { existsSync, readFileSync } from 'node:fs';
import { extname } from 'node:path';
import type { ShipNote, Screenshot } from './types.ts';
import { riskSummary } from './risk.ts';

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

const MIME: Record<string, string> = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif' };

function shotDataUri(s: Screenshot): string | null {
  try {
    if (!s.path || !existsSync(s.path)) return null;
    const mime = MIME[extname(s.path).toLowerCase()];
    if (!mime) return null;
    return `data:${mime};base64,${readFileSync(s.path).toString('base64')}`;
  } catch { return null; }
}

const DIFF_LABEL: Record<string, string> = { none: 'no diff', changed: 'changed', unknown: 'unknown' };

function gallery(note: ShipNote): string {
  const shots = note.evidence.screenshots;
  if (!shots.length) return '<p>No screenshots.</p>';
  const counts = { none: 0, changed: 0, unknown: 0 };
  for (const s of shots) counts[s.diffStatus ?? 'unknown'] = (counts[s.diffStatus ?? 'unknown'] ?? 0) + 1;
  const summary = `<p class="gallery-summary">${shots.length} screenshot${shots.length === 1 ? '' : 's'} · <span class="diff-badge none">${counts.none} no diff</span> <span class="diff-badge changed">${counts.changed} changed</span> <span class="diff-badge unknown">${counts.unknown} unknown</span></p>`;
  const figures = shots.map(s => {
    const uri = shotDataUri(s);
    const img = uri ? `<img src="${uri}" alt="${esc(s.caption)}" loading="lazy">` : `<div class="missing">image not found: ${esc(s.path)}</div>`;
    const status = s.diffStatus ?? 'unknown';
    const badge = `<span class="diff-badge ${esc(status)}">${esc(DIFF_LABEL[status] ?? status)}</span>`;
    return `<figure class="shot">${img}<figcaption><strong>${esc(s.caption)}</strong>${s.takenAt ? ` <span class="taken">${esc(s.takenAt)}</span>` : ''}${badge}${s.diffNote ? `<br><em>${esc(s.diffNote)}</em>` : ''}</figcaption></figure>`;
  }).join('');
  return `${summary}<div class="gallery">${figures}</div>`;
}

const SEV_COLOR: Record<string, string> = { low: '#2e7d32', medium: '#f9a825', high: '#ef6c00', critical: '#c62828' };

export function renderHtml(note: ShipNote): string {
  const decisionColor = note.decision === 'ship' ? '#2e7d32' : note.decision === 'do-not-ship' ? '#c62828' : '#f9a825';
  const risks = note.risks.map(r => `
    <li class="risk">
      <div class="risk-head"><span class="badge" style="background:${SEV_COLOR[r.severity] ?? '#555'}">${esc(r.severity.toUpperCase())}</span>
      <strong>${esc(r.title)}</strong><span class="score">${r.score}/100</span></div>
      <p>${esc(r.detail)}</p>
      ${r.evidence && r.evidence.length ? `<p class="ev">Evidence: ${r.evidence.map(esc).join(', ')}</p>` : ''}
    </li>`).join('');
  const why = note.whyShip.map(w => `<li>${esc(w)}</li>`).join('');
  const commits = note.evidence.commits.map(c => `<li><code>${esc(c.shortSha)}</code> ${esc(c.message)} — ${esc(c.author)} (${esc(c.date || 'unknown')})</li>`).join('');
  const prs = note.evidence.pullRequests.map(p => `<li>#${p.number} ${esc(p.title)} (${esc(p.state)})${p.url ? ` — <a href="${esc(p.url)}">${esc(p.url)}</a>` : ''}</li>`).join('');
  const tests = note.evidence.testRuns.map(t => `<li>${esc(t.suite)}: ${esc(t.status)} — ${t.passed}/${t.total} passed, ${t.failed} failed, ${t.flaky} flaky, ${t.skipped} skipped</li>`).join('');
  const unknowns = note.unknowns.length ? note.unknowns.map(u => `<li>${esc(u)}</li>`).join('') : '<li>None.</li>';
  const steps = note.rollback.steps.map((s, i) => `<li>${esc(s)}</li>`).join('');
  const notes = note.rollback.notes.map(n => `<p class="note">${esc(n)}</p>`).join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Ship Note — ${esc(note.version)}</title>
<style>
  :root { color-scheme: light; }
  * { box-sizing: border-box; }
  body { font-family: -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif; max-width: 880px; margin: 0 auto; padding: 32px 24px; color: #1c1c1e; line-height: 1.5; }
  h1 { font-size: 1.8rem; margin: 0 0 4px; }
  h2 { font-size: 1.15rem; border-bottom: 2px solid #eee; padding-bottom: 4px; margin-top: 32px; }
  .meta { color: #555; font-size: 0.9rem; }
  .decision { display: inline-block; padding: 6px 14px; border-radius: 6px; color: #fff; font-weight: 700; letter-spacing: 0.05em; margin: 12px 0; }
  .summary { background: #f6f8fa; border-radius: 8px; padding: 12px 16px; }
  ul { padding-left: 22px; }
  li { margin: 6px 0; }
  .risk { border: 1px solid #e5e5e5; border-radius: 8px; padding: 10px 14px; margin: 10px 0; }
  .risk-head { display: flex; align-items: center; gap: 10px; }
  .badge { color: #fff; font-size: 0.7rem; font-weight: 700; padding: 2px 8px; border-radius: 4px; }
  .score { margin-left: auto; color: #555; font-variant-numeric: tabular-nums; }
  .ev { color: #555; font-size: 0.85rem; }
  .gallery { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 14px; }
  .shot { margin: 0; border: 1px solid #e5e5e5; border-radius: 8px; overflow: hidden; background: #fff; }
  .shot img { width: 100%; height: 160px; object-fit: cover; display: block; background: #f0f0f0; }
  .shot .missing { padding: 40px 12px; text-align: center; color: #888; font-size: 0.85rem; }
  .shot figcaption { padding: 8px 10px; font-size: 0.85rem; }
  .shot .taken { color: #888; font-size: 0.75rem; }
  .gallery-summary { font-size: 0.85rem; color: #555; margin: 0 0 10px; }
  .diff-badge { display: inline-block; font-size: 0.7rem; font-weight: 700; padding: 2px 8px; border-radius: 999px; color: #fff; background: #555; margin-left: 6px; vertical-align: middle; }
  .diff-badge.none { background: #2e7d32; } .diff-badge.changed { background: #c62828; } .diff-badge.unknown { background: #f9a825; color: #3a2a00; }
  .gallery-summary .diff-badge { margin-left: 0; margin-right: 4px; }
  .note { background: #fff8e1; border-left: 4px solid #f9a825; padding: 8px 12px; border-radius: 4px; }
  code { background: #f0f0f0; padding: 1px 5px; border-radius: 4px; font-size: 0.85em; }
  @media print { body { padding: 0; } h2 { page-break-after: avoid; } .risk { page-break-inside: avoid; } }
</style>
</head>
<body>
<h1>Ship Note — ${esc(note.version)}</h1>
<p class="meta">Repo: ${esc(note.repo)} &nbsp;·&nbsp; Since: ${esc(note.since ?? '(all history)')} &nbsp;·&nbsp; Generated: ${esc(note.generatedAt)}</p>
<div class="decision" style="background:${decisionColor}">${esc(note.decision.toUpperCase())}</div>
<h2>Summary</h2>
<div class="summary"><p>${esc(note.summary)}</p><p>Risk profile: ${esc(riskSummary(note.risks))}</p></div>
<h2>Why ship</h2>
<ul>${why}</ul>
<h2>Risk register</h2>
${note.risks.length ? `<ul class="risks">${risks}</ul>` : '<p>No risks identified.</p>'}
<h2>Rollback plan</h2>
<ul>
  <li>Last known good: ${esc(note.rollback.lastKnownGood ?? 'unknown')}</li>
  ${note.rollback.tag ? `<li>Tag: ${esc(note.rollback.tag)}</li>` : ''}
  ${note.rollback.migrations.length ? `<li>Migrations: ${note.rollback.migrations.map(esc).join(', ')}</li>` : ''}
  ${note.rollback.featureFlags.length ? `<li>Feature flags: ${note.rollback.featureFlags.map(esc).join(', ')}</li>` : ''}
</ul>
<ol>${steps}</ol>
${notes}
<h2>Evidence</h2>
<h3>Commits</h3><ul>${commits || '<li>No commits.</li>'}</ul>
<h3>Pull requests</h3><ul>${prs || '<li>No pull requests.</li>'}</ul>
<h3>Test runs</h3><ul>${tests || '<li>No test runs.</li>'}</ul>
<h3>Screenshots</h3>${gallery(note)}
<h2>Unknowns</h2>
<ul>${unknowns}</ul>
</body>
</html>
`;
}

export function renderProofJson(note: ShipNote): string {
  return JSON.stringify(note, null, 2);
}
