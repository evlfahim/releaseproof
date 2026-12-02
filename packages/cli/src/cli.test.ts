import { describe, it, expect } from 'vitest';
import { workspaceInfo } from '@releaseproof/core';

describe('cli', () => {
  it('imports core', () => {
    expect(workspaceInfo().name).toBe('@releaseproof/core');
  });
});
