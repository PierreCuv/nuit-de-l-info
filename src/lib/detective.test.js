import { describe, it, expect } from 'vitest';
import {
  validerRequete, compterTours, etapeSuivante, construireMessages, lireVerdict,
  TOURS_MIN, TOURS_MAX, MESSAGE_MAX, HISTORIQUE_MAX,
} from './detective.js';

// Historique avec n réponses du visiteur (et la question du gardien avant chacune).
function partie(n) {
  const h = [];
  for (let i = 0; i < n; i++) {
    h.push({ role: 'gardien', texte: `question ${i}` }, { role: 'visiteur', texte: `réponse ${i}` });
  }
  h.push({ role: 'gardien', texte: 'question suivante' });
  return h;
}

describe('validerRequete', () => {
  it('refuse un corps absent ou qui n’est pas un objet', () => {
    expect(validerRequete(null).erreur).toBeTruthy();
    expect(validerRequete('salut').erreur).toBeTruthy();
    expect(validerRequete([]).erreur).toBeTruthy();
  });

  it('accepte un corps vide (ouverture)', () => {
    expect(validerRequete({})).toEqual({ historique: [], message: '', finir: false });
  });

  it('nettoie le message et lit finir', () => {
    const r = validerRequete({ historique: partie(1), message: '  bonjour  ', finir: true });
    expect(r.message).toBe('bonjour');
    expect(r.finir).toBe(true);
  });

  it('refuse un historique mal formé ou trop long', () => {
    expect(validerRequete({ historique: 'x' }).erreur).toBeTruthy();
    expect(validerRequete({ historique: [{ role: 'admin', texte: 'x' }] }).erreur).toBeTruthy();
    expect(validerRequete({ historique: [{ role: 'visiteur', texte: 3 }] }).erreur).toBeTruthy();
    expect(validerRequete({ historique: [null] }).erreur).toBeTruthy();
    expect(validerRequete({ historique: [{ role: 'toString', texte: 'x' }] }).erreur).toBeTruthy();
    expect(validerRequete({ historique: [{ role: '__proto__', texte: 'x' }] }).erreur).toBeTruthy();
    expect(validerRequete({ historique: [{ role: 'visiteur', texte: 'a'.repeat(1001) }] }).erreur).toBeTruthy();
    const long = Array.from({ length: HISTORIQUE_MAX + 1 }, () => ({ role: 'gardien', texte: 'q' }));
    expect(validerRequete({ historique: long }).erreur).toBeTruthy();
  });

  it('refuse un message qui n’est pas du texte ou trop long', () => {
    expect(validerRequete({ message: 42 }).erreur).toBeTruthy();
    expect(validerRequete({ message: 'a'.repeat(MESSAGE_MAX + 1) }).erreur).toBeTruthy();
  });

  it('refuse de continuer une partie déjà terminée', () => {
    const h = partie(TOURS_MAX).slice(0, -1);
    expect(validerRequete({ historique: h, message: 'encore' }).erreur).toMatch(/terminée/);
  });
});

describe('compterTours', () => {
  it('compte les réponses du visiteur', () => {
    expect(compterTours([])).toBe(0);
    expect(compterTours(partie(3))).toBe(3);
  });
});

describe('etapeSuivante', () => {
  it('ouvre la partie sans historique ni message', () => {
    expect(etapeSuivante({ historique: [], message: '', finir: false })).toEqual({ etape: 'ouverture', tours: 0 });
  });

  it('pose une question tant qu’on est sous le minimum', () => {
    expect(etapeSuivante({ historique: partie(0), message: 'oui', finir: true }))
      .toEqual({ etape: 'question', tours: 1 });
  });

  it('accepte le verdict demandé à partir du minimum de tours', () => {
    expect(etapeSuivante({ historique: partie(TOURS_MIN - 1), message: 'oui', finir: true }).etape).toBe('verdict');
    expect(etapeSuivante({ historique: partie(TOURS_MIN), message: '', finir: true }).etape).toBe('verdict');
    expect(etapeSuivante({ historique: partie(TOURS_MIN - 1), message: 'oui', finir: false }).etape).toBe('question');
  });

  it('force le verdict au maximum de tours', () => {
    expect(etapeSuivante({ historique: partie(TOURS_MAX - 1), message: 'oui', finir: false }))
      .toEqual({ etape: 'verdict', tours: TOURS_MAX });
  });

  it('signale un message vide en cours de partie', () => {
    expect(etapeSuivante({ historique: partie(2), message: '', finir: false }).etape).toBe('invalide');
    expect(etapeSuivante({ historique: partie(2), message: '', finir: true }).etape).toBe('invalide');
  });
});

describe('construireMessages', () => {
  it('ouverture : prompt système + amorce', () => {
    const m = construireMessages('PROMPT', { historique: [], message: '' }, { etape: 'ouverture', tours: 0 });
    expect(m).toHaveLength(2);
    expect(m[0]).toEqual({ role: 'system', content: 'PROMPT' });
    expect(m[1].role).toBe('user');
  });

  it('question : convertit les rôles et rappelle le tour dans le prompt système', () => {
    const m = construireMessages('PROMPT', { historique: partie(1), message: 'ma réponse' }, { etape: 'question', tours: 2 });
    expect(m[0].content).toContain('PROMPT');
    expect(m[0].content).toContain(`Tour 2 sur ${TOURS_MAX}`);
    expect(m.slice(1).map((x) => x.role)).toEqual(['assistant', 'user', 'assistant', 'user']);
    expect(m.at(-1).content).toBe('ma réponse');
  });

  it('verdict : consigne JSON dans le prompt système, jamais dans un message visiteur', () => {
    const m = construireMessages('PROMPT', { historique: partie(5), message: '' }, { etape: 'verdict', tours: 5 });
    expect(m[0].role).toBe('system');
    expect(m[0].content).toMatch(/^PROMPT/);
    expect(m[0].content).toMatch(/JSON/);
    expect(m[0].content).toContain('5 réponses');
    expect(m.at(-1)).toEqual({ role: 'user', content: '[Le visiteur attend le verdict.]' });
    expect(m.slice(1).some((x) => /JSON/.test(x.content))).toBe(false);
  });

  it('verdict : finit sur la réponse du visiteur quand il y en a une', () => {
    const m = construireMessages('PROMPT', { historique: partie(7), message: 'dernière' }, { etape: 'verdict', tours: 8 });
    expect(m.at(-1)).toEqual({ role: 'user', content: 'dernière' });
  });
});

describe('lireVerdict', () => {
  it('lit un verdict JSON valide, même entouré de texte', () => {
    const brut = 'Voici : {"verdict":"ia","confiance":87.6,"indices":[" trop poli ","cite Wikipédia","zéro faute","en trop"],"texte":"Démasqué !"} fin';
    expect(lireVerdict(brut)).toEqual({
      verdict: 'ia', confiance: 88, indices: ['trop poli', 'cite Wikipédia', 'zéro faute'], texte: 'Démasqué !',
    });
  });

  it('borne la confiance et filtre les indices invalides', () => {
    const v = lireVerdict('{"verdict":"humain","confiance":250,"indices":["ok",3,""],"texte":"Humain !"}');
    expect(v.confiance).toBe(100);
    expect(v.indices).toEqual(['ok']);
    expect(lireVerdict('{"verdict":"humain","confiance":-5,"texte":"x"}').confiance).toBe(0);
  });

  it('se replie sur « incertain » si le verdict est inconnu', () => {
    const v = lireVerdict('{"verdict":"chat","confiance":90,"indices":"x"}');
    expect(v.verdict).toBe('incertain');
    expect(v.confiance).toBe(0);
    expect(v.indices).toEqual([]);
    expect(v.texte).toMatch(/circuits/);
  });

  it('se replie sur un verdict de secours si ce n’est pas du JSON', () => {
    expect(lireVerdict('je pense que c’est un humain').verdict).toBe('incertain');
    expect(lireVerdict('{pas du json}').verdict).toBe('incertain');
    expect(lireVerdict('} {').verdict).toBe('incertain');
  });
});
