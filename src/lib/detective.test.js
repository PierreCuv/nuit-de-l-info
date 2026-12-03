import { describe, it, expect } from 'vitest';
import {
  MIN_TOURS,
  MAX_TOURS,
  MAX_LONGUEUR_MESSAGE,
  MESSAGE_ACCUEIL,
  bornerEntier,
  validerMessage,
  peutConclure,
  doitConclure,
  libelleProgression,
  libelleSoupcon,
  libelleVerdict,
  creerPartie,
  ajouterReponseVisiteur,
  quitterPartie,
  analyserReponses,
  extraireMotMarquant,
  construireVerdictLocal,
  normaliserVerdict,
  appliquerReponseServeur,
  genererReponseLocale,
} from './detective.js';

describe('constantes et helpers', () => {
  it('impose une partie entre 5 et 8 réponses', () => {
    expect(MIN_TOURS).toBe(5);
    expect(MAX_TOURS).toBe(8);
    expect(peutConclure(4)).toBe(false);
    expect(peutConclure(5)).toBe(true);
    expect(doitConclure(7)).toBe(false);
    expect(doitConclure(8)).toBe(true);
  });

  it('borne correctement les entiers', () => {
    expect(bornerEntier(-10, 0, 100)).toBe(0);
    expect(bornerEntier(150, 0, 100)).toBe(100);
    expect(bornerEntier(42.6, 0, 100)).toBe(43);
    expect(bornerEntier(Number.NaN, 5, 95)).toBe(5);
  });

  it('valide les messages visiteurs', () => {
    expect(validerMessage(123).valide).toBe(false);
    expect(validerMessage('   ').valide).toBe(false);
    expect(validerMessage('a'.repeat(MAX_LONGUEUR_MESSAGE + 1)).valide).toBe(false);
    expect(validerMessage('  Bonjour !  ')).toEqual({ valide: true, texte: 'Bonjour !' });
  });

  it('produit les libellés accessibles', () => {
    expect(libelleProgression(0)).toContain('5 à 8');
    expect(libelleProgression(3)).toBe('Réponse 3 / 8');
    expect(libelleProgression(12)).toBe('Réponse 8 / 8');

    expect(libelleSoupcon(20)).toBe('Piste plutôt humaine');
    expect(libelleSoupcon(50)).toBe('Doute sérieux');
    expect(libelleSoupcon(80)).toBe('Forte suspicion IA');

    expect(libelleVerdict('HUMAIN')).toBe('Humain confirmé');
    expect(libelleVerdict('IA')).toBe('IA démasquée');
    expect(libelleVerdict('INCERTAIN')).toBe('Verdict incertain');
  });

  it('extrait un mot marquant même sur un texte court', () => {
    expect(extraireMotMarquant('Un café renversé sur mon clavier')).toBe('renversé');
    expect(extraireMotMarquant('oui non')).toBe('oui non');
  });
});

describe('machine à états de la partie', () => {
  it('démarre avec le message d’accueil et un tour à 0', () => {
    const partie = creerPartie();
    expect(partie.statut).toBe('en-cours');
    expect(partie.tour).toBe(0);
    expect(partie.messages).toEqual([{ role: 'assistant', contenu: MESSAGE_ACCUEIL }]);
  });

  it('ajoute une réponse valide et refuse les états invalides', () => {
    let partie = creerPartie();
    expect(ajouterReponseVisiteur(partie, '   ').ok).toBe(false);

    const ajout = ajouterReponseVisiteur(partie, 'J’ai oublié mes clés !');
    expect(ajout.ok).toBe(true);
    partie = ajout.partie;
    expect(partie.tour).toBe(1);
    expect(partie.messages.at(-1)).toEqual({ role: 'user', contenu: 'J’ai oublié mes clés !' });

    const quittee = quitterPartie(partie);
    expect(quittee.statut).toBe('quitte');
    expect(ajouterReponseVisiteur(quittee, 'Encore').ok).toBe(false);

    const pleine = { ...partie, tour: MAX_TOURS };
    expect(ajouterReponseVisiteur(pleine, 'Trop tard').ok).toBe(false);
  });

  it('refuse un verdict avant 5 réponses même si le serveur le propose', () => {
    let partie = creerPartie();
    partie = ajouterReponseVisiteur(partie, 'Salut').partie;
    const apres = appliquerReponseServeur(partie, {
      message: 'Je conclus déjà !',
      soupcon: 90,
      termine: true,
      verdict: { decision: 'IA', confiance: 99, resume: 'Trop tôt', indices: ['x'], doute: 'y' },
      source: 'llm',
    });
    expect(apres.statut).toBe('en-cours');
    expect(apres.verdict).toBeNull();
    expect(apres.soupcon).toBe(90);
    expect(apres.source).toBe('llm');
  });

  it('accepte un verdict dès la 5e réponse si le serveur conclut', () => {
    let partie = creerPartie();
    for (let i = 0; i < MIN_TOURS; i++) {
      partie = ajouterReponseVisiteur(partie, `Réponse numéro ${i + 1}`).partie;
    }
    const apres = appliquerReponseServeur(partie, {
      message: 'Affaire classée.',
      soupcon: 82,
      termine: true,
      verdict: {
        decision: 'IA',
        confiance: 84,
        resume: 'Très calibré.',
        indices: ['Structure trop régulière'],
        doute: 'Peut-être juste perfectionniste.',
      },
      source: 'llm',
    });
    expect(apres.statut).toBe('termine');
    expect(apres.verdict.decision).toBe('IA');
    expect(apres.verdict.confiance).toBe(84);
  });

  it('force un verdict automatique à la 8e réponse même si le serveur omet de conclure', () => {
    let partie = creerPartie();
    for (let i = 0; i < MAX_TOURS; i++) {
      partie = ajouterReponseVisiteur(partie, `Réponse ${i + 1}`).partie;
    }
    const apres = appliquerReponseServeur(partie, {
      message: '',
      soupcon: Number.NaN,
      termine: false,
    });
    expect(apres.statut).toBe('termine');
    expect(apres.verdict).not.toBeNull();
    expect(apres.verdict.indices.length).toBeGreaterThan(0);
    expect(apres.verdict.doute.length).toBeGreaterThan(0);
    expect(apres.messages.at(-1).contenu).toContain('souffle');
  });
});

describe('analyse stylistique et simulation locale', () => {
  it('détecte des signaux typiques d’IA et produit un verdict IA', () => {
    const reponsesIA = [
      "En tant qu'entité curieuse, d'une part j'apprécie le musée, d'autre part il est important de noter que la perspective est fascinante. " +
        "Cependant, je reste nuancé et structuré dans chaque observation que je formule devant un gardien attentif.",
      "Tout à fait, en conclusion voici deux points :\n- Premièrement la rigueur.\n- Deuxièmement la logique — absolument indispensable.",
      "Tout à fait, en conclusion voici deux points :\n- Premièrement la rigueur.\n- Deuxièmement la logique — absolument indispensable.",
    ];
    const analyse = analyserReponses(reponsesIA);
    expect(analyse.scoreIA).toBeGreaterThanOrEqual(65);
    expect(analyse.indicesIA.length).toBeGreaterThanOrEqual(3);

    const verdict = construireVerdictLocal(reponsesIA);
    expect(verdict.decision).toBe('IA');
    expect(verdict.confiance).toBeGreaterThanOrEqual(60);
    expect(verdict.doute).toContain("marge d'erreur");
  });

  it('détecte des signaux humains spontanés et produit un verdict HUMAIN', () => {
    const reponsesHumain = [
      'bah franchement j’ai renversé mon café ce matin...',
      'ouais grave mdr, une chaussette humide c’est l’enfer !!',
      'bof perso je laisse toujours ma tasse traîner',
    ];
    const analyse = analyserReponses(reponsesHumain);
    expect(analyse.scoreIA).toBeLessThanOrEqual(35);
    expect(analyse.indicesHumain.length).toBeGreaterThanOrEqual(2);

    const verdict = construireVerdictLocal(reponsesHumain);
    expect(verdict.decision).toBe('HUMAIN');
    expect(verdict.doute).toContain('IA');
  });

  it('détecte aussi une IA qui imite un humain avec une prose trop propre et une typographie soignée', () => {
    const iaRoleplay = [
      'Évidemment, ce matin j’ai lancé la cafetière sans mettre de tasse dessous, un grand classique du lundi.',
      'Franchement, mes vieilles baskets sentent le vécu organique après la pluie et ça ne trompe personne.',
      'Mon vieux chargeur tordu ne marche plus que sous un angle précis de quarante-deux degrés, quelle galère.',
    ];
    const analyse = analyserReponses(iaRoleplay);
    expect(analyse.indicesIA.some((i) => i.includes('Typographie'))).toBe(true);
    expect(analyse.indicesIA.some((i) => i.includes('irréprochables'))).toBe(true);
    expect(analyse.scoreIA).toBeGreaterThanOrEqual(62);
  });

  it('reconnaît son incertitude sur des réponses neutres', () => {
    const neutres = [
      "Hier j'ai pris le tramway sous la pluie pour rentrer chez moi en écoutant de la musique calme pendant vingt minutes.",
      "Ce matin j'ai préparé du thé vert et regardé les nuages passer lentement au-dessus des toits de la ville.",
    ];
    const verdict = construireVerdictLocal(neutres);
    expect(verdict.decision).toBe('INCERTAIN');
    expect(verdict.indices.length).toBeGreaterThanOrEqual(2);
    expect(verdict.indices[0]).toContain('sans tic flagrant');
    expect(verdict.doute.length).toBeGreaterThan(10);
  });

  it('normalise un verdict partiel ou invalide sans planter', () => {
    expect(normaliserVerdict(null, ['Test']).decision).toBe('INCERTAIN');
    const norm = normaliserVerdict(
      { decision: 'robot', confiance: 999, resume: '  ', indices: [42, ''], doute: '' },
      ['Test'],
    );
    expect(norm.decision).toBe('INCERTAIN');
    expect(norm.confiance).toBe(100);
    expect(norm.indices.length).toBeGreaterThan(0);
    expect(norm.doute.length).toBeGreaterThan(0);

    const normValide = normaliserVerdict(
      { decision: 'humain', confiance: 73, resume: 'Bien joué', indices: ['Spontané'], doute: 'Peut-être un piège' },
      ['Test'],
    );
    expect(normValide).toEqual({
      decision: 'HUMAIN',
      confiance: 73,
      resume: 'Bien joué',
      indices: ['Spontané'],
      doute: 'Peut-être un piège',
    });
  });

  it('gère un interrogatoire simulé complet en variant le ton et concluant au plus tard au tour 8', () => {
    // Cas neutre -> va jusqu'au tour 8
    const histNeutre = [{ role: 'assistant', contenu: MESSAGE_ACCUEIL }];
    for (let i = 1; i <= MAX_TOURS; i++) {
      histNeutre.push({ role: 'user', contenu: `Histoire simple numéro ${i} avec un détail unique.` });
      const res = genererReponseLocale(histNeutre);
      expect(res.source).toBe('simulation');
      if (i < MAX_TOURS) {
        expect(res.termine).toBe(false);
        expect(res.message).toContain('Histoire');
      } else {
        expect(res.termine).toBe(true);
        expect(res.verdict).not.toBeNull();
      }
      histNeutre.push({ role: 'assistant', contenu: res.message });
    }

    // Cas très IA -> pique suspecte + conclut dès le tour 6
    const histIA = [
      { role: 'assistant', contenu: MESSAGE_ACCUEIL },
      {
        role: 'user',
        contenu: "En tant qu'amateur de musées, d'une part c'est fascinant, d'autre part c'est nuancé — absolument !",
      },
    ];
    expect(genererReponseLocale(histIA).message).toContain('orange');

    // Cas très humain -> pique spontanéité + conclut dès le tour 6
    const histHumain = [{ role: 'assistant', contenu: MESSAGE_ACCUEIL }];
    for (let i = 1; i <= 6; i++) {
      histHumain.push({ role: 'user', contenu: `bah franchement mdr truc ${i}...` });
    }
    const resHumain1 = genererReponseLocale(histHumain.slice(0, 2));
    expect(resHumain1.message).toContain('spontané');
    const resHumain6 = genererReponseLocale(histHumain);
    expect(resHumain6.termine).toBe(true);
    expect(resHumain6.verdict.decision).toBe('HUMAIN');
  });

  it('gère un historique vide sans planter', () => {
    const res = genererReponseLocale([]);
    expect(res.termine).toBe(false);
    expect(res.source).toBe('simulation');
  });
});
