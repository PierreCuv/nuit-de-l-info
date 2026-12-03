// @vitest-environment happy-dom
import { describe, it, expect } from 'vitest';
import { el } from './dom.js';

describe('el', () => {
  it('crée un élément avec attributs et enfants', () => {
    const a = el('a', { href: '#/plan' }, 'Plan');
    expect(a.tagName).toBe('A');
    expect(a.getAttribute('href')).toBe('#/plan');
    expect(a.textContent).toBe('Plan');
  });

  it("n'interprète jamais le texte comme du HTML", () => {
    const p = el('p', {}, '<img src=x onerror=alert(1)>');
    expect(p.querySelector('img')).toBeNull();
    expect(p.textContent).toBe('<img src=x onerror=alert(1)>');
  });
});
