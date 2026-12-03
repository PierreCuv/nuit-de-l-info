// @vitest-environment happy-dom
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { afficherSortie, MENSONGES_AVANT_OEUF } from './sortie.js';

let conteneur;
let ouvrir;

const champ = (nom) => conteneur.querySelector(`#idee-${nom}`);
function remplir(annee, titre, description) {
  champ('annee').value = annee;
  champ('titre').value = titre;
  champ('description').value = description;
}
const envoyer = () => conteneur.querySelector('form').dispatchEvent(new Event('submit', { cancelable: true }));
const ouverte = (id) => conteneur.querySelector(`#${id}`).hasAttribute('open');
const fermer = (id) => conteneur.querySelector(`#${id} button`).click();

beforeEach(() => {
  // Comportement des <dialog> rendu déterministe, indépendamment du moteur de test.
  HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', ''); };
  HTMLDialogElement.prototype.close = function () {
    if (!this.hasAttribute('open')) return;
    this.removeAttribute('open');
    this.dispatchEvent(new Event('close'));
  };
  conteneur = document.createElement('section');
  document.body.replaceChildren(conteneur);
  ouvrir = vi.fn();
  afficherSortie(conteneur, ouvrir);
});

describe('formulaire', () => {
  it('affiche le titre, un bouton et des champs avec label, dont une année à écrire', () => {
    expect(conteneur.querySelector('h2').textContent).toContain('qu\'inventeras-tu');
    expect(conteneur.querySelector('button').textContent).toBe('Proposer une idée d\'événement');
    for (const c of conteneur.querySelectorAll('form input, form textarea')) {
      expect(conteneur.querySelector(`label[for="${c.id}"]`), c.id).not.toBeNull();
      expect(c.getAttribute('aria-describedby')).toBe(`${c.id}-erreur`);
    }
    expect(champ('annee').type).toBe('number');
    expect(champ('annee').min).toBe('2047');
    expect(conteneur.querySelector('select')).toBeNull();
  });

  it('le bouton ouvre le formulaire, Annuler le ferme', () => {
    conteneur.querySelector('button').click();
    expect(conteneur.querySelector('dialog').hasAttribute('open')).toBe(true);
    conteneur.querySelector('.bouton--discret').click();
    expect(conteneur.querySelector('dialog').hasAttribute('open')).toBe(false);
  });

  it('une idée valide (année après 2046) ouvre le lien GitHub, vide le formulaire et remercie', () => {
    remplir('2050', 'Le vélo volant', 'Un vélo qui décolle sur les pistes cyclables.');
    envoyer();
    expect(ouvrir).toHaveBeenCalledTimes(1);
    const url = ouvrir.mock.calls[0][0];
    expect(url).toContain('github.com');
    expect(champ('titre').value).toBe('');
    expect(conteneur.querySelector('[role="status"]').textContent).toContain('Merci');
    expect(conteneur.querySelector('[role="status"] a').getAttribute('href')).toBe(url);
    expect(ouverte('idee-menteur')).toBe(false);
  });

  it('n\'interprète pas le HTML saisi', () => {
    remplir('2050', '<img src=x>', 'Une description <b>assez</b> longue.');
    envoyer();
    expect(conteneur.querySelector('img')).toBeNull();
    expect(conteneur.querySelector('b')).toBeNull();
  });
});

describe('année impossible', () => {
  it('ouvre le pop-up « tu es un menteur » et affiche aussi l\'erreur en texte', () => {
    remplir('2030', 'Titre', 'Une description assez longue.');
    envoyer();
    const popup = conteneur.querySelector('#idee-menteur');
    expect(popup.hasAttribute('open')).toBe(true);
    expect(popup.getAttribute('role')).toBe('alertdialog');
    expect(popup.textContent).toContain('Formulaire impossible');
    expect(popup.textContent).toContain('Tu es un menteur');
    expect(champ('annee-erreur').textContent).toContain('après 2046');
    expect(champ('annee').getAttribute('aria-invalid')).toBe('true');
    expect(ouvrir).not.toHaveBeenCalled();
  });

  it('2046 est refusé (non compris), tout comme une année vide', () => {
    remplir('2046', 'Titre', 'Une description assez longue.');
    envoyer();
    expect(ouverte('idee-menteur')).toBe(true);
    fermer('idee-menteur');
    remplir('', 'Titre', 'Une description assez longue.');
    envoyer();
    expect(ouverte('idee-menteur')).toBe(true);
  });

  it('en fermant le pop-up, le focus revient sur l\'année à corriger', () => {
    remplir('1999', 'Titre', 'Une description assez longue.');
    envoyer();
    fermer('idee-menteur');
    expect(document.activeElement).toBe(champ('annee'));
    expect(ouverte('idee-oeuf')).toBe(false);
  });

  it('une autre erreur (titre) ne déclenche pas le pop-up', () => {
    remplir('2050', '', 'Une description assez longue.');
    envoyer();
    expect(ouverte('idee-menteur')).toBe(false);
    expect(document.activeElement).toBe(champ('titre'));
  });

  it(`l'easter egg s'ouvre à la fermeture du ${MENSONGES_AVANT_OEUF}e pop-up, puis le compteur repart`, () => {
    for (let i = 1; i <= MENSONGES_AVANT_OEUF; i++) {
      expect(ouverte('idee-oeuf')).toBe(false);
      remplir('2000', 'Titre', 'Une description assez longue.');
      envoyer();
      fermer('idee-menteur');
    }
    expect(ouverte('idee-oeuf')).toBe(true);
    fermer('idee-oeuf');
    remplir('2000', 'Titre', 'Une description assez longue.');
    envoyer();
    fermer('idee-menteur');
    expect(ouverte('idee-oeuf')).toBe(false);
  });

  it('au 3e mensonge, demande DOOM (musee:doom) ; si DOOM répond, ni formulaire ni fenêtre de secours', () => {
    const doom = vi.fn((e) => e.preventDefault());
    document.addEventListener('musee:doom', doom);
    conteneur.querySelector('button').click();
    for (let i = 1; i <= MENSONGES_AVANT_OEUF; i++) {
      remplir('2000', 'Titre', 'Une description assez longue.');
      envoyer();
      fermer('idee-menteur');
    }
    document.removeEventListener('musee:doom', doom);
    expect(doom).toHaveBeenCalledTimes(1);
    expect(ouverte('idee-oeuf')).toBe(false);
    expect(conteneur.querySelector('dialog').hasAttribute('open')).toBe(false);
  });
});
