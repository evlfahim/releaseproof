import { describe, it, expect } from 'vitest';
import { workspaceInfo } from '@releaseproof/core';

describe('web', () => {
  it('imports core', () => {
    expect(workspaceInfo().version).toBeTruthy();
  });
});
