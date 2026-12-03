import { programme } from '../../lib/casino/bonus.js';
import { el } from './outils.js';

/**
 * Sons du casino, optionnels et coupés par défaut.
 * Synthétisés par Web Audio (aucun fichier à télécharger) ; l'AudioContext n'est créé
 * qu'au premier son joué après activation, et fermé dès qu'on recoupe le son.
 */
export function creerSons(Contexte = globalThis.AudioContext ?? globalThis.webkitAudioContext) {
  let actif = false;
  let audio = null;
  const ecouteurs = new Set();

  function couper() {
    audio?.close?.();
    audio = null;
  }

  return {
    actif: () => actif,
    basculer() {
      actif = !actif;
      if (!actif) couper();
      ecouteurs.forEach((f) => f(actif));
      return actif;
    },
    /** Appelle `f(actif)` à chaque bascule ; rend la fonction pour se désabonner. */
    abonner(f) {
      ecouteurs.add(f);
      return () => ecouteurs.delete(f);
    },
    jouer(nom) {
      if (!actif || !Contexte) return;
      audio ??= new Contexte();
      const volume = audio.createGain();
      volume.gain.value = 0.08; // discret
      volume.connect(audio.destination);
      for (const note of programme(nom, audio.currentTime)) {
        const osc = audio.createOscillator();
        osc.type = 'triangle';
        osc.frequency.value = note.freq;
        osc.connect(volume);
        osc.start(note.debut);
        osc.stop(note.fin);
      }
    },
    couper,
  };
}

/** Instance partagée par tout le casino. */
export const sons = creerSons();

/** Interrupteur visible des sons (bouton à bascule, état dit par aria-pressed). */
export function boutonSons(s = sons) {
  const icone = el('span', { 'aria-hidden': 'true' });
  const b = el('button', { type: 'button', onclick: () => s.basculer() }, icone, ' Sons du casino');
  const maj = (actif) => {
    b.setAttribute('aria-pressed', String(actif));
    icone.textContent = actif ? '🔊' : '🔇';
  };
  s.abonner(maj);
  maj(s.actif());
  return b;
}
