// @vitest-environment happy-dom
import { describe, it, expect } from 'vitest';
import { AVATARS, creerAvatar } from './avatar.js';

describe('creerAvatar', () => {
  it('crée une image accessible pour chaque pose', () => {
    for (const pose of Object.keys(AVATARS)) {
      const img = creerAvatar(pose);
      expect(img.tagName).toBe('IMG');
      expect(img.getAttribute('src')).toBe(`/avatars/${pose}.webp`);
      expect(img.alt).toBe(AVATARS[pose]);
      expect(img.classList.contains(`avatar--${pose}`)).toBe(true);
      expect(img.height).toBe(160);
    }
  });

  it('accepte une taille et le mode décoratif', () => {
    const img = creerAvatar('muscu', { taille: 80, decoratif: true });
    expect(img.height).toBe(80);
    expect(img.alt).toBe('');
  });

  it('refuse une pose inconnue', () => {
    expect(() => creerAvatar('danse')).toThrow('inconnue');
  });
});
