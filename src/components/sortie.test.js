// @vitest-environment happy-dom
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { afficherSortie } from './sortie.js';

let conteneur;
let ouvrir;

function remplir(annee, titre, description) {
  conteneur.querySelector('#idee-annee').value = annee;
  conteneur.querySelector('#idee-titre').value = titre;
  conteneur.querySelector('#idee-description').value = description;
}
const envoyer = () => conteneur.querySelector('form').dispatchEvent(new Event('submit', { cancelable: true }));

beforeEach(() => {
  conteneur = document.createElement('section');
  document.body.replaceChildren(conteneur);
  ouvrir = vi.fn();
  afficherSortie(conteneur, ouvrir);
  HTMLDialogElement.prototype.showModal ??= function () { this.open = true; };
});

describe('afficherSortie', () => {
  it('affiche le titre, un bouton et un formulaire dont chaque champ a un label', () => {
    expect(conteneur.querySelector('h2').textContent).toContain('qu\'inventeras-tu');
    expect(conteneur.querySelector('button').textContent).toBe('Proposer une idée d\'événement');
    for (const champ of conteneur.querySelectorAll('select, input, textarea')) {
      expect(conteneur.querySelector(`label[for="${champ.id}"]`), champ.id).not.toBeNull();
      expect(champ.getAttribute('aria-describedby')).toBe(`${champ.id}-erreur`);
    }
  });

  it('propose les années 2027 à 2046', () => {
    const options = [...conteneur.querySelectorAll('#idee-annee option')].map((o) => o.value).filter(Boolean);
    expect(options[0]).toBe('2027');
    expect(options.at(-1)).toBe('2046');
  });

  it('le bouton ouvre le formulaire en modale', () => {
    const dialogue = conteneur.querySelector('dialog');
    const showModal = vi.spyOn(dialogue, 'showModal').mockImplementation(() => {});
    conteneur.querySelector('button').click();
    expect(showModal).toHaveBeenCalled();
  });

  it('Annuler ferme la modale', () => {
    const dialogue = conteneur.querySelector('dialog');
    const close = vi.spyOn(dialogue, 'close').mockImplementation(() => {});
    conteneur.querySelector('.bouton--discret').click();
    expect(close).toHaveBeenCalled();
  });

  it('affiche les erreurs en texte, marque les champs et met le focus sur le premier', () => {
    envoyer();
    for (const nom of ['annee', 'titre', 'description']) {
      expect(conteneur.querySelector(`#idee-${nom}-erreur`).textContent).not.toBe('');
      expect(conteneur.querySelector(`#idee-${nom}`).getAttribute('aria-invalid')).toBe('true');
    }
    expect(document.activeElement.id).toBe('idee-annee');
    expect(ouvrir).not.toHaveBeenCalled();
  });

  it('une idée valide ouvre le lien GitHub, vide le formulaire et remercie', () => {
    conteneur.querySelector('dialog').close = vi.fn();
    remplir('2035', 'Le vélo volant', 'Un vélo qui décolle sur les pistes cyclables.');
    envoyer();
    expect(ouvrir).toHaveBeenCalledTimes(1);
    const url = ouvrir.mock.calls[0][0];
    expect(url).toContain('github.com');
    expect(url).toContain(encodeURIComponent('Le vélo volant').replace(/%20/g, '+'));
    expect(conteneur.querySelector('#idee-titre').value).toBe('');
    expect(conteneur.querySelector('[role="status"]').textContent).toContain('Merci');
    expect(conteneur.querySelector('[role="status"] a').getAttribute('href')).toBe(url);
    expect(conteneur.querySelector('#idee-titre').hasAttribute('aria-invalid')).toBe(false);
  });

  it('efface les erreurs une fois le formulaire corrigé', () => {
    conteneur.querySelector('dialog').close = vi.fn();
    envoyer();
    remplir('2035', 'Titre', 'Une description assez longue.');
    envoyer();
    expect(conteneur.querySelector('#idee-titre-erreur').textContent).toBe('');
  });

  it('n\'interprète pas le HTML saisi', () => {
    conteneur.querySelector('dialog').close = vi.fn();
    remplir('2035', '<img src=x>', 'Une description <b>assez</b> longue.');
    envoyer();
    expect(conteneur.querySelector('img')).toBeNull();
    expect(conteneur.querySelector('b')).toBeNull();
  });
});
