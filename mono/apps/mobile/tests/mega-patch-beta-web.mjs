/* MÉGA-PATCH BÊTA (porteur, 08/12/2026) : les retours du bench fictif (Léa, téléphone Android ; Claire, tablette
 * Android), mesurés sur l'export web à 390 x 844 (téléphone) et 800 x 1280 (tablette). Écrit AVANT le correctif.
 * Ce que le web ne prouve PAS (natif Android seulement) : le vrai clavier, la barre de gestes, Chrome Custom Tabs ;
 * ces trois-là sont gardés dans tests/mega-patch-beta.test.mjs, par lecture du code.
 * Usage : node apps/mobile/tests/mega-patch-beta-web.mjs http://localhost:8811 [dossier-captures] */
import { createRequire } from "node:module";
import fs from "node:fs";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
const CAP = process.argv[3] || null;
if (CAP) fs.mkdirSync(CAP, { recursive: true });
let echecs = 0;
const verifier = (ok, t) => { console.log((ok ? "ok    " : "ECHEC ") + t); if (!ok) echecs++; };
const nav = await chromium.launch();
async function ouvrir(l, h, profil, commune = true) {
  const ctx = await nav.newContext({ viewport: { width: l, height: h }, isMobile: true, hasTouch: true, serviceWorkers: "block" });
  await ctx.addInitScript(([p, c]) => {
    if (p) localStorage.setItem("repere.profil", JSON.stringify(p));
    if (c) localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77284" }));
  }, [profil, commune]);
  return { ctx, page: await ctx.newPage() };
}
const PROFIL = { prenom: "Test", prenomRepondu: true, animationsReduites: true, mode: "clair", alertes: [] };

/* 1. Clavier (P1) : clavier ouvert = fenêtre réduite à 390 x 420. Le champ prénom et « Commencer » restent atteignables. */
{
  const { ctx, page } = await ouvrir(390, 420, null, false);
  await page.goto(BASE + "/reglages", { waitUntil: "networkidle" }); await page.getByTestId("changer-prenom").click(); await page.waitForTimeout(700);
  const bouton = page.getByTestId("continuer-1");
  await bouton.scrollIntoViewIfNeeded({ timeout: 3000 }).catch(() => {});
  const r = await bouton.boundingBox();
  const champ = await page.getByLabel("Votre prénom, facultatif").boundingBox();
  verifier(!!r && r.y >= 0 && r.y + r.height <= 420 + 1, `clavier : « Commencer » se ramène à l'écran en défilant (${r ? Math.round(r.y) + "→" + Math.round(r.y + r.height) : "absent"} pour 420 px)`);
  verifier(!!champ && champ.height >= 44, "clavier : le champ prénom est présent");
  if (CAP) await page.screenshot({ path: `${CAP}/clavier-390x420.png` });
  await ctx.close();
}

/* 3. Tablette (P1) : à 800 x 1280, le contenu prend la largeur disponible (plus de colonne étroite de 640 px). */
{
  const { ctx, page } = await ouvrir(800, 1280, PROFIL);
  for (const chemin of ["/chez-vous", "/finances"]) {
    await page.goto(BASE + chemin, { waitUntil: "networkidle" }); await page.waitForTimeout(2500);
    const l = await page.evaluate(() => { const m = document.querySelector('[role="main"]'); const c = m && m.firstElementChild; return c ? Math.round(c.getBoundingClientRect().width) : 0; });
    verifier(l >= 0.85 * 800, `tablette ${chemin} : le contenu occupe la largeur (${l} px sur 800)`);
    if (CAP) await page.screenshot({ path: `${CAP}/tablette${chemin.replace("/", "-")}.png` });
  }
  await page.goto(BASE + "/", { waitUntil: "networkidle" }); await page.waitForTimeout(2500);
  const lignes = await page.evaluate(() => { const t = [...document.querySelectorAll('[data-testid="tuile-accueil"]')].map(e => Math.round(e.getBoundingClientRect().top)); return { n: t.length, lignes: new Set(t).size }; });
  verifier(lignes.n >= 2 && lignes.lignes <= Math.ceil(lignes.n / 2), `tablette, accueil : les cartes en 2 colonnes (${lignes.n} cartes sur ${lignes.lignes} lignes)`);
  /* Aucune carte coupée au bord droit (le carrousel « Votre commune / Le dernier vote » en coupait une, vu sur capture). */
  const coupees = await page.evaluate(() => [...document.querySelectorAll('[data-testid="carte-carrousel"]')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.left < innerWidth && r.right > innerWidth + 1; }).length);
  verifier(coupees === 0 && (await page.getByTestId('carte-carrousel').count()) > 0, `tablette, accueil : aucune carte coupée au bord droit (${coupees})`);
  if (CAP) await page.screenshot({ path: `${CAP}/tablette-accueil.png` });
  await ctx.close();
}

/* 6. Cosmétique (P3) à 390 x 844 : aucune puce coupée au bord droit. */
{
  const { ctx, page } = await ouvrir(390, 844, PROFIL);
  for (const chemin of ["/", "/qui-decide"]) {
    await page.goto(BASE + chemin, { waitUntil: "networkidle" }); await page.waitForTimeout(2500);
    const coupees = await page.evaluate(() => [...document.querySelectorAll('[role="button"],[role="checkbox"]')]
      .filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.left < innerWidth && r.right > innerWidth + 1; })
      /* 09/12/2026 (porteur, hotfix premium) : les puces de « Qui décide » sont sur une ligne qui glisse ; une puce coupée
         au bord y est voulue (elle dit « il y en a d'autres »), à condition que la ligne défile vraiment. */
      .filter(e => { let p = e.parentElement; while (p) { const cs = getComputedStyle(p); if (/auto|scroll/.test(cs.overflowX) && p.scrollWidth > p.clientWidth + 1) return false; p = p.parentElement; } return true; })
      .map(e => (e.innerText || "").trim()));
    verifier(coupees.length === 0, `${chemin} : aucune puce coupée au bord droit (${coupees.join(", ")})`);
  }
  verifier(await page.getByTestId("nom-anneau").count() === 0, "Qui décide, téléphone : plus de dessin à lire (ADR 0030)");
  if (CAP) await page.screenshot({ path: `${CAP}/qui-decide-390.png` });
  /* Zones tactiles des sources : 48 px (Android recommande 48 dp ; 44 suffisait sur iOS). */
  await page.goto(BASE + "/chez-vous", { waitUntil: "networkidle" }); await page.waitForTimeout(2500);
  const sources = await page.evaluate(() => [...document.querySelectorAll('[role="button"],[role="link"]')].filter(e => /source/i.test(e.getAttribute("aria-label") || e.innerText || "") && e.getBoundingClientRect().width > 0).map(e => Math.round(e.getBoundingClientRect().height)));
  verifier(sources.length > 0 && sources.every(h => h >= 48), `liens de source : 48 px de haut au moins (${sources.join(", ")})`);
  await ctx.close();
}
/* 23/12/2026 (ADR 0030) : le dessin ne vit plus que sur ordinateur ; ses libellés s'y mesurent. */
{
  const { ctx, page } = await ouvrir(1440, 900, PROFIL);
  await page.goto(BASE + "/qui-decide", { waitUntil: "networkidle" }); await page.waitForTimeout(2500);
  const anneaux = await page.evaluate(() => [...document.querySelectorAll('[data-testid="nom-anneau"]')].map(e => { const r = e.getBoundingClientRect(); return { t: r.top, b: r.bottom, lh: parseFloat(getComputedStyle(e).lineHeight), fs: parseFloat(getComputedStyle(e).fontSize) }; }).sort((a, b) => a.t - b.t));
  const ecarts = anneaux.slice(1).map((a, i) => Math.round(a.t - anneaux[i].b));
  verifier(anneaux.length >= 4 && ecarts.every(e => e >= 8) && anneaux.every(a => a.lh >= a.fs * 1.3), `Qui décide : libellés des anneaux espacés (écarts ${ecarts.join(", ")} px, ≥ 8) et non rognés (interligne ≥ 1,3 × taille)`);
  await ctx.close();
}

await nav.close();
console.log(echecs ? `${echecs} échec(s)` : "méga-patch bêta : zéro échec");
process.exit(echecs ? 1 : 0);
