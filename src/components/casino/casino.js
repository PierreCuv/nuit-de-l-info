import '../../styles/casino.css';
import { creerMagasin } from './magasin.js';
import { installerChibi } from './chibi.js';
import { installerVerrous } from './verrou.js';
import { creerConseillerIA } from './ia.js';
import { installerBonus } from './bonus.js';

/** Va à l'année `annee` de la frise et y met le focus. */
export function allerA(annee) {
  const carte = document.getElementById(`carte-${annee}`)?.closest('.carte');
  if (!carte) return;
  carte.scrollIntoView({ block: 'center' });
  carte.focus();
}

/**
 * Branche le casino : chibi dans `pied`, verrous sur la frise.
 * La table (jeux, shop, classeur) n'est chargée qu'au premier duel.
 */
export function installerCasino({
  pied,
  frise,
  stockage = globalThis.localStorage,
  chargerTable = () => import('./table.js'),
  conseiller = creerConseillerIA(),
}) {
  const magasin = creerMagasin(stockage);
  const bandeau = frise ? installerVerrous(frise, magasin) : null;
  installerBonus({ bandeau, magasin, allerA, marque: document.querySelector('.marque') });
  let table;
  const chibi = installerChibi(pied, {
    ouvrir: async () => {
      if (!table) {
        const { creerTable } = await chargerTable();
        table = creerTable(magasin, { conseiller, allerA, quandFerme: () => chibi.focus() });
        document.body.append(table.dialog);
      }
      await table.ouvrir();
    },
  });
  return { magasin, chibi };
}
