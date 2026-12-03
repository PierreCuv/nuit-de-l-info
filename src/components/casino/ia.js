/**
 * Conseil du croupier.
 * La probabilité est déjà calculée (lib/casino/conseil.js) ; l'IA ne fait que la reformuler.
 * Quota gratuit serré → au plus `max` appels par visite, réponses en cache, et la phrase
 * de repli (`conseil.texte`) dès que l'IA est absente, lente, en erreur ou à court de quota.
 */

/** Sans IA : la phrase de repli. */
export const conseillerLocal = async (conseil) => conseil.texte;

export function creerConseillerIA({ url = '/api/casino', max = 3, fetchFn = globalThis.fetch, delaiMax = 5000 } = {}) {
  const cache = new Map();
  let appels = 0;
  return async (conseil) => {
    const cle = `${conseil.jeu}:${Math.round(conseil.proba * 100)}`;
    if (cache.has(cle)) return cache.get(cle);
    if (appels >= max || !fetchFn) return conseil.texte;
    appels++;
    try {
      const rep = await fetchFn(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ faits: conseil.faits }),
        signal: AbortSignal.timeout(delaiMax),
      });
      if (!rep.ok) return conseil.texte;
      const { texte } = await rep.json();
      if (typeof texte !== 'string' || !texte.trim() || texte.length > 400) return conseil.texte;
      cache.set(cle, texte.trim());
      return texte.trim();
    } catch {
      return conseil.texte;
    }
  };
}
