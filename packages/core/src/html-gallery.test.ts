import { describe, it, expect } from 'vitest';
import { renderHtml } from './html.ts';
import { buildShipNote } from './shipnote.ts';
import type { ProofInput } from './types.ts';

const input: ProofInput = {
  repo: 'demo', since: 'v0.1.0',
  commits: [], pullRequests: [], testRuns: [],
  screenshots: [
    { id: 'home', path: 'fixtures/shots/home.png', caption: 'Home page', diffStatus: 'none' },
    { id: 'missing', path: 'does/not/exist.png', caption: 'Missing shot', diffStatus: 'changed', diffNote: 'button moved' },
  ],
};

describe('screenshot gallery', () => {
  it('renders gallery with captions and embedded images', () => {
    const html = renderHtml(buildShipNote(input));
    expect(html).toContain('class="gallery"');
    expect(html).toContain('Home page');
    expect(html).toContain('data:image/png;base64,');
    expect(html).toContain('Missing shot');
    expect(html).toContain('image not found');
    expect(html).toContain('button moved');
  });
});

describe('diff-status badges', () => {
  it('renders a badge per screenshot and a gallery summary', () => {
    const html = renderHtml(buildShipNote(input));
    expect(html).toContain('gallery-summary');
    expect(html).toContain('diff-badge none');
    expect(html).toContain('diff-badge changed');
    expect(html).toContain('no diff');
    expect(html).toContain('changed</span>');
    expect(html.match(/<figure/g)?.length).toBe(2);
  });
});
