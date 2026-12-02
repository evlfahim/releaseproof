import type { ShipNote } from '@releaseproof/core';

export async function loadProof(url: string): Promise<ShipNote> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return (await r.json()) as ShipNote;
}

export function parseProof(text: string): ShipNote {
  const j = JSON.parse(text);
  if (!j || typeof j !== 'object' || !j.repo) throw new Error('invalid proof.json');
  return j as ShipNote;
}
