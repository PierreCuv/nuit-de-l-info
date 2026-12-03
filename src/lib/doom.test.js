import { describe, it, expect } from 'vitest';
import { detecteurDoom, frappeIgnoree } from './doom.js';

describe('easter egg DOOM', () => {
  it('détecte « iddqd », même en majuscules ou après une fausse note', () => {
    const taper = detecteurDoom();
    expect([...'xiddqd'].map(taper)).toEqual([false, false, false, false, false, true]);
    expect([...'IDDQD'].map(taper).at(-1)).toBe(true);
    expect([...'iddqx'].map(taper).some(Boolean)).toBe(false);
  });

  it('ignore les frappes dans un champ ou une boîte de dialogue', () => {
    const dans = (sel) => ({ closest: (s) => (s.split(', ').includes(sel) ? {} : null) });
    expect(frappeIgnoree(dans('input'))).toBe(true);
    expect(frappeIgnoree(dans('dialog'))).toBe(true);
    expect(frappeIgnoree(dans('main'))).toBe(false);
    expect(frappeIgnoree(null)).toBe(false);
    expect(frappeIgnoree(globalThis)).toBe(false);
  });
});
