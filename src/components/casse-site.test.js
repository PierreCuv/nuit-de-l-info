// @vitest-environment happy-dom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { activerCasseSite } from './casse-site.js';

// happy-dom n'a pas de canvas : un faux contexte 2D suffit pour tester le branchement au DOM.
function fauxContexte(canvas) {
  return new Proxy({}, {
    get(_, nom) {
      if (nom === 'getImageData' || nom === 'createImageData') {
        return (a, b, l = a, h = b) => {
          const data = new Uint8ClampedArray((nom === 'getImageData' ? canvas.width * canvas.height : l * h) * 4);
          if (nom === 'getImageData') data.fill(255); // pixels opaques : tout donne du sable
          return { data };
        };
      }
      if (nom === 'measureText') return () => ({ width: 10 });
      return () => {};
    },
    set: () => true,
  });
}

describe('casse-site : mode démolition', () => {
  let quitter;
  let rappel;
  let bouton;

  beforeEach(() => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function () { return fauxContexte(this); });
    vi.stubGlobal('requestAnimationFrame', vi.fn((f) => { rappel = f; return 1; }));
    vi.stubGlobal('cancelAnimationFrame', vi.fn());
    document.body.innerHTML = '<button id="lanceur" data-casse-site-ignorer>Casser</button><main><h1>Titre</h1><p>Texte</p></main>';
    bouton = document.getElementById('lanceur');
    quitter = activerCasseSite({ retourFocus: bouton });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  const barre = () => document.querySelector('[role="toolbar"]');
  const bouton_ = (texte) => [...barre().querySelectorAll('button')].find((b) => b.textContent.includes(texte));

  it('ajoute la toile, la barre d\'outils et démarre la boucle', () => {
    expect(document.querySelector('.casse-site-toile')).not.toBeNull();
    expect(barre().getAttribute('aria-label')).toBe('Outils de démolition');
    expect(document.activeElement).toBe(bouton_('Marteau'));
    expect(requestAnimationFrame).toHaveBeenCalled();
    quitter();
  });

  it('change d\'outil avec aria-pressed', () => {
    bouton_('Restaurer').click();
    expect(bouton_('Restaurer').getAttribute('aria-pressed')).toBe('true');
    expect(bouton_('Marteau').getAttribute('aria-pressed')).toBe('false');
    quitter();
  });

  it('quitter retire tout, arrête la boucle et rend le focus', () => {
    bouton_('Quitter').click();
    expect(document.querySelector('.casse-site-toile')).toBeNull();
    expect(barre()).toBeNull();
    expect(cancelAnimationFrame).toHaveBeenCalled();
    expect(document.activeElement).toBe(bouton);
  });

  it('Échap quitte le mode', () => {
    dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(barre()).toBeNull();
  });

  it('« Casser au hasard » annonce le résultat', () => {
    bouton_('hasard').click();
    expect(barre().querySelector('[aria-live]').textContent).toMatch(/cassé|Plus rien/);
    bouton_('Tout réparer').click();
    expect(barre().querySelector('[aria-live]').textContent).toContain('reconstruit');
    quitter();
    expect(document.querySelectorAll('[style*="hidden"]')).toHaveLength(0);
  });

  it('désintègre un élément en particules, puis le restaure', () => {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ left: 16, top: 16, right: 80, bottom: 32, width: 64, height: 16 });
    vi.spyOn(document, 'createRange').mockReturnValue({ setStart() {}, setEnd() {}, getBoundingClientRect: () => ({ left: 16, top: 16, width: 30, height: 16 }) });
    const titre = document.querySelector('h1');
    const elementFromPoint = vi.fn(() => titre);
    document.elementFromPoint = elementFromPoint;
    const toile = document.querySelector('.casse-site-toile');
    const pointeur = (type, x, y) => toile.dispatchEvent(new MouseEvent(type, { clientX: x, clientY: y, buttons: 1, bubbles: true }));
    const annonce = () => barre().querySelector('[aria-live]').textContent;
    const jouer = (debut, n) => { for (let t = debut; t < debut + n; t++) rappel(t * 17); };

    pointeur('pointerdown', 20, 20); // le marteau frappe le titre
    expect(titre.style.visibility).toBe('hidden');
    expect(annonce()).toMatch(/Le titre part en poussière : \d+ particules/);

    pointeur('pointerdown', 20, 20); // 2e coup au même endroit : il détache des particules, il ne casse rien d'autre
    expect(elementFromPoint).toHaveBeenCalledTimes(1);

    jouer(0, 400); // ~7 s : tout est retombé en sable
    bouton_('Restaurer').click();
    pointeur('pointerdown', 48, innerHeight - 2);
    for (let x = 0; x < innerWidth; x += 10) pointeur('pointermove', x, innerHeight - 2); // on glisse comme un pinceau
    expect(annonce()).toMatch(/particules retournent à leur place/);

    bouton_('Tout réparer').click();
    jouer(400, 400);
    expect(titre.style.visibility).toBe('');
    expect(annonce()).toBe('Un morceau du musée est réparé.');

    document.dispatchEvent(new Event('visibilitychange'));
    quitter();
  });

  it('quitter en pleine démolition rend tous les éléments visibles', () => {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ left: 16, top: 16, right: 80, bottom: 32, width: 64, height: 16 });
    vi.spyOn(document, 'createRange').mockReturnValue({ setStart() {}, setEnd() {}, getBoundingClientRect: () => ({ left: 16, top: 16, width: 30, height: 16 }) });
    bouton_('hasard').click();
    expect(document.querySelector('main [style*="hidden"]')).not.toBeNull();
    quitter();
    expect(document.querySelector('main [style*="hidden"]')).toBeNull();
  });

  it("« Tout casser » pulvérise d'un coup tous les blocs du musée", () => {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ left: 16, top: 16, right: 80, bottom: 32, width: 64, height: 16 });
    vi.spyOn(document, 'createRange').mockReturnValue({ setStart() {}, setEnd() {}, getBoundingClientRect: () => ({ left: 16, top: 16, width: 30, height: 16 }) });
    bouton_('Tout casser').click();
    // <main> est trop petit ici pour être refusé : il part entier, avec ses enfants dedans.
    expect(document.querySelector('main').style.visibility).toBe('hidden');
    expect(bouton.style.visibility).toBe(''); // le bouton du jeu n'est jamais cassé
    expect(barre().querySelector('[aria-live]').textContent).toMatch(/Tout le musée part en poussière : \d+ particules/);
    quitter();
  });

  it("trop de débris : la page s'enfonce sous leur poids, et ne remonte pas toute seule quand on répare", () => {
    // Un gros bloc (38 % de l'écran) : bien au-delà du seuil de poids.
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ left: 16, top: 16, right: 616, bottom: 516, width: 600, height: 500 });
    vi.spyOn(document, 'createRange').mockReturnValue({ setStart() {}, setEnd() {}, getBoundingClientRect: () => ({ left: 16, top: 16, width: 30, height: 16 }) });
    const defilement = vi.fn();
    vi.stubGlobal('scrollBy', defilement);
    const jouer = (debut, n) => { for (let t = debut; t < debut + n; t++) rappel(t * 17); };
    const total = () => defilement.mock.calls.reduce((s, [, dy]) => s + dy, 0);

    bouton_('Tout casser').click();
    jouer(0, 60);
    expect(barre().querySelector('[aria-live]').textContent).toMatch(/enfonce sous leur poids/);
    const pas = defilement.mock.calls.map(([, dy]) => dy);
    expect(pas[0]).toBeGreaterThan(0);
    expect(pas[3]).toBeGreaterThan(pas[0]); // la page accélère, comme une chute
    const descendu = total();

    expect(descendu).toBeGreaterThan(innerHeight);

    bouton_('Tout réparer').click();
    jouer(60, 400);
    expect(total()).toBe(descendu); // la page reste où elle est : on défile librement

    bouton_('Tout casser').click(); // et le poids la refait plonger
    jouer(460, 60);
    expect(total()).toBeGreaterThan(descendu);
    quitter();
  });

  it('« Tout casser » casse aussi ce qui est hors écran, en bas de la page', () => {
    // Le bloc est bien plus bas que l'écran.
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ left: 16, top: innerHeight + 200, right: 80, bottom: innerHeight + 216, width: 64, height: 16 });
    vi.spyOn(document, 'createRange').mockReturnValue({ setStart() {}, setEnd() {}, getBoundingClientRect: () => ({ left: 16, top: 16, width: 30, height: 16 }) });
    Object.defineProperty(document.documentElement, 'scrollHeight', { value: innerHeight * 3, configurable: true });
    quitter();
    quitter = activerCasseSite({ retourFocus: bouton });
    bouton_('Tout casser').click();
    expect(document.querySelector('main').style.visibility).toBe('hidden');
    expect(barre().querySelector('[aria-live]').textContent).toMatch(/Tout le musée part en poussière/);
    quitter();
    delete document.documentElement.scrollHeight;
  });

  it('au-delà du budget de particules (mémoire), le reste du musée tient bon', () => {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ left: 16, top: 16, right: 80, bottom: 32, width: 64, height: 16 });
    vi.spyOn(document, 'createRange').mockReturnValue({ setStart() {}, setEnd() {}, getBoundingClientRect: () => ({ left: 16, top: 16, width: 30, height: 16 }) });
    quitter();
    document.body.insertAdjacentHTML('beforeend', '<section><p>A</p></section><section><p>B</p></section>');
    quitter = activerCasseSite({ retourFocus: bouton, maxParticules: 300 }); // 1 bloc = 256 particules
    bouton_('Tout casser').click();
    expect(document.querySelectorAll('[style*="hidden"]')).toHaveLength(2); // 2 blocs, puis plus de place
    expect(barre().querySelector('[aria-live]').textContent).toMatch(/saturé de poussière/);
    quitter();
  });

  it('un élément à moitié restauré peut être recassé par « Tout casser »', () => {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ left: 16, top: 16, right: 80, bottom: 32, width: 64, height: 16 });
    vi.spyOn(document, 'createRange').mockReturnValue({ setStart() {}, setEnd() {}, getBoundingClientRect: () => ({ left: 16, top: 16, width: 30, height: 16 }) });
    const titre = document.querySelector('h1');
    document.elementFromPoint = () => titre;
    const toile = document.querySelector('.casse-site-toile');
    const pointeur = (type, x, y) => toile.dispatchEvent(new MouseEvent(type, { clientX: x, clientY: y, buttons: 1, bubbles: true }));
    const jouer = (debut, n) => { for (let t = debut; t < debut + n; t++) rappel(t * 17); };
    pointeur('pointerdown', 20, 20);
    jouer(0, 300);
    bouton_('Restaurer').click();
    pointeur('pointerdown', 20, innerHeight - 4); // on n'en ramène qu'une partie
    jouer(300, 100);
    expect(titre.style.visibility).toBe('hidden'); // incomplet : toujours l'image trouée
    bouton_('Tout casser').click();
    // <main> (32 × 8 cellules = 256 particules) part, plus les particules du titre déjà revenues à leur place.
    const n = Number(barre().querySelector('[aria-live]').textContent.match(/(\d+) particules/)[1]);
    expect(n).toBeGreaterThan(256);
    quitter();
  });

  it('« Tout casser » casse vraiment tout : ce qui flotte (fixe, collé) et les grands conteneurs peints', () => {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ left: 16, top: 16, right: 80, bottom: 32, width: 64, height: 16 });
    vi.spyOn(document, 'createRange').mockReturnValue({ setStart() {}, setEnd() {}, getBoundingClientRect: () => ({ left: 16, top: 16, width: 30, height: 16 }) });
    document.body.insertAdjacentHTML('beforeend', '<div id="fixe" style="position: fixed"><p>Bulle</p></div><nav id="colle" style="position: sticky">Visite</nav>'
      + '<section id="peinte" style="background: rgb(200, 2, 3)"></section>');
    bouton_('Tout casser').click();
    for (const id of ['fixe', 'colle', 'peinte']) expect(document.getElementById(id).style.visibility).toBe('hidden');
    expect(document.querySelector('main').style.visibility).toBe('hidden');
    quitter();
    expect(document.getElementById('fixe').style.visibility).toBe('');
  });

  it('dans une fenêtre modale (casino), le jeu se met dedans et casse la fenêtre, pas la page', () => {
    quitter();
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ left: 16, top: 16, right: 80, bottom: 32, width: 64, height: 16 });
    vi.spyOn(document, 'createRange').mockReturnValue({ setStart() {}, setEnd() {}, getBoundingClientRect: () => ({ left: 16, top: 16, width: 30, height: 16 }) });
    document.body.insertAdjacentHTML('beforeend', '<dialog open id="casino"><p id="mise">Mise</p></dialog>');
    const casino = document.getElementById('casino');
    casino.scrollBy = vi.fn();
    casino.matches = (sel) => sel === ':modal'; // happy-dom ne connaît pas showModal()
    quitter = activerCasseSite({ retourFocus: bouton });
    expect(casino.querySelector('.casse-site-couche .casse-site-toile')).not.toBeNull();
    bouton_('Tout casser').click();
    expect(document.getElementById('mise').style.visibility).toBe('hidden');
    expect(document.querySelector('main').style.visibility).toBe(''); // la page sous la fenêtre ne bouge pas
    // Échap quitte le jeu sans fermer la fenêtre ; la molette fait défiler la fenêtre.
    const annule = new Event('cancel', { cancelable: true });
    casino.dispatchEvent(annule);
    expect(annule.defaultPrevented).toBe(true);
    casino.querySelector('.casse-site-toile').dispatchEvent(new WheelEvent('wheel', { deltaY: 40, cancelable: true }));
    expect(casino.scrollBy).toHaveBeenCalledWith(0, 40);
    dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(casino.querySelector('.casse-site-couche')).toBeNull();
    expect(document.getElementById('mise').style.visibility).toBe('');
  });

  it('le marteau casse le trait de la frise (pseudo-élément d’un bloc trop grand), caché jusqu’à sa réparation', () => {
    const vrai = getComputedStyle;
    vi.spyOn(window, 'getComputedStyle').mockImplementation((n, p) => (n.id === 'frise' && p === '::before'
      ? { content: '""', display: 'block', visibility: vrai(n).visibility, position: 'absolute', left: '100px', top: '0px', width: '4px',
        height: '400px', backgroundColor: 'rgb(255, 212, 92)', backgroundImage: 'none', transform: 'none' }
      : n.id === 'frise' ? { ...vrai(n), visibility: vrai(n).visibility, position: 'relative', borderLeftWidth: '0px', borderTopWidth: '0px' } : vrai(n)));
    document.body.insertAdjacentHTML('beforeend', '<ol id="frise"></ol>');
    const frise = document.getElementById('frise');
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ left: 0, top: 0, right: 2000, bottom: 2000, width: 2000, height: 2000 });
    document.elementFromPoint = () => frise;
    const toile = document.querySelector('.casse-site-toile');
    toile.dispatchEvent(new MouseEvent('pointerdown', { clientX: 300, clientY: 300, bubbles: true })); // à côté du trait : rien
    expect(frise.dataset.casseCache).toBeUndefined();
    toile.dispatchEvent(new MouseEvent('pointerdown', { clientX: 101, clientY: 50, bubbles: true }));
    expect(frise.dataset.casseCache).toBe('before');
    expect(frise.style.visibility).toBe(''); // la frise elle-même reste
    bouton_('Tout réparer').click();
    for (let t = 0; t < 400; t++) rappel(t * 17);
    expect(frise.dataset.casseCache).toBeUndefined();
    quitter();
  });

  it('« Tout casser » sur un écran vide le dit', () => {
    bouton_('Tout casser').click(); // happy-dom : tout mesure 0 px, rien n'est à l'écran
    expect(barre().querySelector('[aria-live]').textContent).toBe('Plus rien à casser ici !');
    quitter();
  });

  it('défiler sur mobile (hauteur qui change) ne quitte pas, changer de largeur si', () => {
    const largeur = innerWidth;
    dispatchEvent(new Event('resize'));
    expect(barre()).not.toBeNull();
    Object.defineProperty(window, 'innerWidth', { value: largeur + 200, configurable: true });
    dispatchEvent(new Event('resize'));
    expect(barre()).toBeNull();
    Object.defineProperty(window, 'innerWidth', { value: largeur, configurable: true });
  });
});
