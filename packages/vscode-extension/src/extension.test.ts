import { describe, it, expect } from 'vitest';
import { buildExtensionInput } from './extension.ts';
import { buildShipNote } from '@releaseproof/core';

describe('vscode-extension', () => {
  it('builds extension input from git repo', () => {
    const input = buildExtensionInput({ repo: '.' });
    expect(input.repo).toBe('.');
    expect(Array.isArray(input.commits)).toBe(true);
  });

  it('builds a ship note from extension input', () => {
    const input = buildExtensionInput({ repo: '.' });
    const note = buildShipNote(input);
    expect(note.repo).toBe('.');
    expect(note.decision).toBeDefined();
  });
});
