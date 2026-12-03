// Défi Red Bull : mesure la mémoire du musée sur un parcours complet, dans un vrai Chrome.
// Usage (build de prod servi par `npx vite preview --port 4917`) :
//   npm i --no-save puppeteer-core && node scripts/mesure-memoire.mjs [url] [chemin-chrome]
// puppeteer-core n'est PAS une dépendance du projet (--no-save) : il ne sert qu'à cette mesure.
// Mesures : tas JS après ramasse-miettes (CDP HeapProfiler + Runtime.getHeapUsage), nœuds DOM et écouteurs
// (Performance.getMetrics), mémoire privée du processus de rendu de l'onglet (≈ « Empreinte mémoire » du Gestionnaire
// de tâches de Chrome) et de Chrome entier (navigateur + GPU + onglet), lues via PowerShell sous Windows,
// octets transférés (Network.loadingFinished). TOURS=n répète les salles interactives n fois (détection de fuite).
import puppeteer from 'puppeteer-core';
import { execSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, basename } from 'node:path';

const URL_SITE = process.argv[2] ?? 'http://localhost:4917/';
const CHROME = process.argv[3] ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const profil = mkdtempSync(join(tmpdir(), 'mesure-musee-'));
const navigateur = await puppeteer.launch({
  executablePath: CHROME, headless: false, userDataDir: profil, defaultViewport: { width: 1366, height: 800 },
  args: ['--no-first-run', '--no-default-browser-check', '--disable-features=SpareRendererForSitePerProcess'],
});

const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const Mo = (o) => Math.round((o / 1048576) * 10) / 10;

/** Processus Chrome de CE profil : [{ pid, rendu, octets }] (mémoire privée). Windows seulement, sinon []. */
function processus() {
  if (process.platform !== 'win32') return [];
  const ps = `Get-CimInstance Win32_Process -Filter "Name='chrome.exe'" | Where-Object { $_.CommandLine -like '*${basename(profil)}*' } | ForEach-Object { '' + $_.ProcessId + ';' + ($_.CommandLine -like '*--type=renderer*') + ';' + (Get-Process -Id $_.ProcessId).PrivateMemorySize64 }`;
  return execSync(`powershell -NoProfile -Command "${ps.replace(/"/g, '\\"')}"`).toString().trim().split(/\s+/)
    .map((l) => l.split(';')).map(([pid, r, o]) => ({ pid: Number(pid), rendu: r === 'True', octets: Number(o) }));
}
// Les processus de rendu présents avant d'ouvrir le musée (page vierge, extensions internes) ne sont pas l'onglet.
const avant = new Set(processus().filter((p) => p.rendu).map((p) => p.pid));
const somme = (liste) => (liste.length ? Mo(liste.reduce((t, p) => t + p.octets, 0)) : null);
console.log(JSON.stringify({ etape: '0. Chrome sans le musée', chromeMo: somme(processus()) }));
// L'onglet du musée est ouvert APRÈS ce relevé : ses processus de rendu sont les nouveaux.
const page = await navigateur.newPage();
const cdp = await page.createCDPSession();
await cdp.send('Performance.enable');
await cdp.send('Network.enable');
let octets = 0;
cdp.on('Network.loadingFinished', (e) => { octets += e.encodedDataLength; });

const releves = [];
let pic = { tas: 0, onglet: 0, chrome: 0 };
async function relever(etape, { gc = true } = {}) {
  if (gc) await cdp.send('HeapProfiler.collectGarbage');
  const { usedSize } = await cdp.send('Runtime.getHeapUsage');
  const m = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]));
  const procs = processus();
  const r = { etape, tasJsMo: Mo(usedSize), ongletMo: somme(procs.filter((p) => p.rendu && !avant.has(p.pid))), chromeMo: somme(procs), noeuds: m.Nodes, ecouteurs: m.JSEventListeners, documents: m.Documents, transfereKo: Math.round(octets / 1024) };
  pic = { tas: Math.max(pic.tas, r.tasJsMo), onglet: Math.max(pic.onglet, r.ongletMo ?? 0), chrome: Math.max(pic.chrome, r.chromeMo ?? 0) };
  releves.push(r);
  console.log(JSON.stringify(r));
}

/** Clique le bouton dont le texte contient `texte` (dans le dernier <dialog> ouvert, sinon la page). */
async function cliquer(texte, selecteur = 'button') {
  const ok = await page.evaluate((texte, selecteur) => {
    const racine = [...document.querySelectorAll('dialog[open]')].at(-1) ?? document;
    const b = [...racine.querySelectorAll(selecteur)].find((x) => x.textContent.includes(texte) || x.getAttribute('aria-label')?.includes(texte));
    b?.click();
    return Boolean(b);
  }, texte, selecteur);
  if (!ok) console.warn(`  (introuvable : ${texte})`);
  await attendre(300);
}
const fermerDialogue = () => page.evaluate(() => [...document.querySelectorAll('dialog[open]')].at(-1)?.close());

await page.goto(URL_SITE, { waitUntil: 'networkidle0' });
await attendre(1500);
await relever('1. accueil chargé');

// Toute la frise, en défilant comme un visiteur.
const hauteur = await page.evaluate(() => document.documentElement.scrollHeight);
for (let y = 0; y < hauteur; y += 400) { await page.evaluate((y) => scrollTo(0, y), y); await attendre(80); }
await relever('2. frise défilée');

// Visite guidée : Suivant x 21.
for (let i = 0; i < 21; i++) await cliquer('Suivant');
await relever('3. visite guidée (21 œuvres)');

// Parcours des salles interactives, répété TOURS fois : si la mémoire grimpe à chaque tour, il y a une fuite.
const TOURS = Number(process.env.TOURS ?? 3);
for (let tour = 1; tour <= TOURS; tour++) {
  // Casino : 5 clics sur le chibi = duel, puis la table, puis une partie de chaque jeu.
  if (tour === 1) { for (let i = 0; i < 5; i++) await cliquer('Le guide du musée', 'button.chibi'); }
  else await cliquer('Le croupier du musée', 'button.chibi');
  await attendre(3000);
  await cliquer('Roulette');
  await page.evaluate(() => [...document.querySelectorAll('dialog[open]')].at(-1)?.querySelector('[data-cle]')?.click());
  await cliquer('Lancer la bille'); await attendre(6000);
  await fermerDialogue(); await attendre(300);
  await cliquer('Blackjack');
  await cliquer('Miser'); await cliquer('Distribuer'); await attendre(2000); await cliquer('Rester'); await attendre(4000);
  await fermerDialogue(); await attendre(300);
  await cliquer('Machine à sous');
  await cliquer('JOUER'); await attendre(4000);
  await fermerDialogue(); await attendre(300);
  await cliquer('Boutique'); await attendre(500); await fermerDialogue(); await attendre(300);
  await cliquer('Classeur'); await attendre(500); await fermerDialogue(); await attendre(300);
  await relever(`4. casino ouvert, 3 jeux joués (tour ${tour})`, { gc: false });
  await cliquer('Quitter la table'); await attendre(500);
  await relever(`5. casino fermé (tour ${tour})`);

  // Chatbot détective : ouvert puis fermé (sans appel à l'IA).
  await cliquer('Contrôle IA');
  await attendre(800);
  await fermerDialogue(); await attendre(500);
  await relever(`6. chatbot ouvert/fermé (tour ${tour})`);

  // Casse-briques « Casse-site » (défi Capgemini) : tout casser, puis quitter.
  await cliquer('Casser le musée'); await attendre(1500);
  await cliquer('Tout casser'); await attendre(4000);
  await relever(`7. casse-site en cours (tour ${tour})`, { gc: false });
  await page.keyboard.press('Escape'); await attendre(800);
  await relever(`8. casse-site quitté (tour ${tour})`);

  // DOOM (easter egg « iddqd ») : jouer quelques secondes, puis Quitter.
  await page.evaluate(() => document.activeElement?.blur());
  await page.keyboard.type('iddqd'); await attendre(8000);
  await relever(`9. DOOM en cours (tour ${tour})`, { gc: false });
  await cliquer('Quitter'); await attendre(1500);
  await relever(`10. DOOM quitté (tour ${tour})`);

}

// 404 puis retour à l'accueil (vite preview renvoie index.html pour une URL inconnue : on ouvre la vraie page 404.html).
await page.goto(new URL('/404.html', URL_SITE).href, { waitUntil: 'networkidle0' });
await relever('11. page 404');
await page.goto(URL_SITE, { waitUntil: 'networkidle0' }); await attendre(3000);
await cdp.send('HeapProfiler.collectGarbage');
await relever('12. retour accueil');

console.log('\nPIC', JSON.stringify(pic), 'transféré total (Ko)', Math.round(octets / 1024));
console.table(releves);
await navigateur.close();
