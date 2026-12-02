import React from 'react';
import { useEffect, useMemo, useState } from 'react';
import type { ShipNote } from '@releaseproof/core';

function severityClass(s: string) {
  return `badge badge-${s}`;
}

export default function App() {
  const [note, setNote] = useState<ShipNote | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [source, setSource] = useState<string>('/proof.json');

  useEffect(() => {
    fetch(source)
      .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then((j) => { setNote(j as ShipNote); setError(null); })
      .catch((e) => setError(String(e?.message ?? e)));
  }, [source]);

  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    f.text().then((t) => {
      try { setNote(JSON.parse(t) as ShipNote); setError(null); setSource(`file:${f.name}`); }
      catch (err) { setError(String(err)); }
    });
  };

  const evidenceCount = useMemo(() => note ? {
    commits: note.evidence.commits.length,
    prs: note.evidence.pullRequests.length,
    tests: note.evidence.testRuns.reduce((a, t) => a + t.total, 0),
    shots: note.evidence.screenshots.length,
  } : null, [note]);

  if (error && !note) return <main className="page"><h1>ReleaseProof</h1><p className="error">Could not load proof: {error}</p><p>Run <code>pnpm cli -- --repo . --json proof.json</code> and serve <code>public/proof.json</code>, or use the file picker.</p><FilePicker onFile={onFile} /></main>;
  if (!note) return <main className="page"><p>Loading proof…</p></main>;

  return (
    <main className="page">
      <header className="hero">
        <div>
          <h1>ReleaseProof</h1>
          <p className="repo">{note.repo} · {note.version} · since {note.since ?? 'beginning'}</p>
        </div>
        <span className={`decision decision-${note.decision}`}>{note.decision}</span>
      </header>
      <p className="summary">{note.summary}</p>
      <FilePicker onFile={onFile} />
      <section>
        <h2>Why ship</h2>
        <ul>{note.whyShip.map((w, i) => <li key={i}>{w}</li>)}</ul>
      </section>
      <section>
        <h2>Risk register</h2>
        {note.risks.length === 0 ? <p>No risks.</p> : (
          <table>
            <thead><tr><th>Risk</th><th>Severity</th><th>Score</th><th>Detail</th></tr></thead>
            <tbody>{note.risks.map((r) => (
              <tr key={r.id}><td>{r.title}</td><td><span className={severityClass(r.severity)}>{r.severity}</span></td><td>{r.score}</td><td>{r.detail}</td></tr>
            ))}</tbody>
          </table>
        )}
      </section>
      <section>
        <h2>Rollback plan</h2>
        <p>Last known good: <code>{note.rollback.lastKnownGood ?? 'unknown'}</code>{note.rollback.tag ? ` · tag ${note.rollback.tag}` : ''}</p>
        <ol>{note.rollback.steps.map((s, i) => <li key={i}>{s}</li>)}</ol>
        {note.rollback.notes.map((n, i) => <p key={i} className="note">{n}</p>)}
      </section>
      <section>
        <h2>Evidence</h2>
        <ul className="counts">
          <li>{evidenceCount?.commits} commits</li>
          <li>{evidenceCount?.prs} PRs</li>
          <li>{evidenceCount?.tests} tests</li>
          <li>{evidenceCount?.shots} screenshots</li>
        </ul>
        {note.evidence.screenshots.length > 0 && (
          <div className="gallery">
            {note.evidence.screenshots.map((s) => (
              <figure key={s.id}>
                <figcaption>{s.caption}</figcaption>
                <span className="meta">{s.id}{s.takenAt ? ` · ${s.takenAt}` : ''}{s.diffStatus ? ` · ${s.diffStatus}` : ''}</span>
                {s.diffNote && <p className="note">{s.diffNote}</p>}
              </figure>
            ))}
          </div>
        )}
      </section>
      {note.unknowns.length > 0 && (
        <section><h2>Unknowns</h2><ul>{note.unknowns.map((u, i) => <li key={i}>{u}</li>)}</ul></section>
      )}
      <footer>Generated {note.generatedAt} · ReleaseProof</footer>
    </main>
  );
}

function FilePicker({ onFile }: { onFile: (e: React.ChangeEvent<HTMLInputElement>) => void }) {
  return <label className="picker">Load proof.json <input type="file" accept="application/json" onChange={onFile} /></label>;
}
