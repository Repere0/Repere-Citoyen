/* INTERACTIONS DE « QUI DÉCIDE » ET DU CALENDRIER (02/12/2026, porteur : hotfix UX avant le gel).
 * Mesuré avant :
 *   - « Qui décide » : la légende des niveaux était une pile de cinq lignes (~260 px), les anneaux ne réagissaient pas
 *     au toucher, et un choix filtrait la carte plus d'un écran plus bas, sans rien montrer ;
 *   - calendrier : toucher un jour de la semaine changeait la frise hors de l'écran.
 * Attendu : une ligne par niveau (ADR 0030), un toucher l'ouvre, et chaque choix fait défiler
 * jusqu'à ce qu'il montre. Agenda d'ESSAI injecté, jamais une donnée réelle.
 * Usage : node apps/mobile/tests/interactions-web.mjs http://localhost:8811 [dossier-captures] */
import { createRequire } from "node:module";
import { deplierCalendrier } from "./_outil-calendrier.mjs";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
const CAP = process.argv[3] || null;
let echecs = 0;
const verifier = (ok, texte) => { console.log((ok ? "ok    " : "ECHEC ") + texte); if (!ok) echecs++; };
const nav = await chromium.launch();
const jourParis = d => new Intl.DateTimeFormat("fr-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
const J = k => jourParis(new Date(Date.now() + k * 864e5));
const ouvrir = async chemin => {
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: "block" });
  await ctx.route("**/data/agenda-an.json", r => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({
    source: { producteur: "Assemblée nationale (ESSAI)", licence: "Licence ouverte", url: "https://www.assemblee-nationale.fr/dyn/agenda", releve_le: J(0) },
    evenements: [0, 1, 2, 3, 4, 5, 6].flatMap(k => [
      { debut: `${J(k)}T09:30`, titre: `ESSAI Séance du jour ${k}`, categorie: "Séance publique" },
      { debut: `${J(k)}T11:00`, titre: `ESSAI Audition en commission ${k}`, categorie: "Commission" },
    ]) }) }));
  await ctx.route("**/data/calendrier-senat.json", r => r.abort());
  await ctx.addInitScript(() => {
    localStorage.setItem("repere.profil", JSON.stringify({ prenom: "Test", prenomRepondu: true, mode: "clair", alertes: [] }));
    localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" }));
  });
  const page = await ctx.newPage();
  const erreurs = [];
  page.on("pageerror", e => erreurs.push(String(e.message || e).slice(0, 160)));
  await page.goto(BASE + chemin, { waitUntil: "load" });
  await page.waitForTimeout(3000);
  return { ctx, page, erreurs };
};
const defile = page => page.evaluate(() => { const m = document.querySelector('[role="main"]'); return m ? m.scrollTop : -1; });
const enHaut = async (page, testid) => { const b = await page.getByTestId(testid).first().boundingBox().catch(() => null); return b ? Math.round(b.y) : null; };

/* 1. Qui décide */
{
  const { ctx, page, erreurs } = await ouvrir("/qui-decide");
  /* 23/12/2026 (ADR 0030) : sur téléphone, le dessin et sa légende ont laissé la place à la liste ; un toucher sur la ligne
     d'un niveau l'ouvre sur place, et son titre reste à l'écran. */
  const lignes = page.getByRole("button", { name: /(déplier|replier) ce que ce niveau décide$/ });
  verifier(await lignes.count() === 5, `qui décide : cinq lignes de niveau (${await lignes.count()})`);
  await lignes.nth(2).click();
  await page.waitForTimeout(900);
  const bt = await lignes.nth(2).boundingBox();
  verifier(await lignes.nth(2).getAttribute("aria-expanded") === "true" && bt && bt.y >= 0 && bt.y < 800, `qui décide : un niveau touché s'ouvre, son titre reste à l'écran (${bt && Math.round(bt.y)} px du haut)`);
  if (CAP) await page.screenshot({ path: `${CAP}/interactions-qui-1.png` });

  /* Une puce de sujet : défilement jusqu'à la réponse. */
  await page.getByRole("button", { name: "Montrer tous les niveaux" }).click().catch(() => {});
  await page.evaluate(() => { const m = document.querySelector('[role="main"]'); if (m) m.scrollTop = 0; });
  await page.waitForTimeout(400);
  await page.getByRole("button", { name: /: qui s'en occupe \?$/ }).nth(1).click();
  await page.waitForTimeout(1400);
  const y3 = await enHaut(page, "ancre-niveaux");
  verifier(y3 !== null && y3 >= -2 && y3 < 160, `qui décide : un sujet choisi fait défiler jusqu'à sa réponse (${y3} px du haut)`);
  verifier(erreurs.length === 0, "qui décide : aucune erreur JavaScript" + (erreurs[0] ? " (" + erreurs[0] + ")" : ""));
  await ctx.close();
}

/* 2. Calendrier */
{
  const { ctx, page, erreurs } = await ouvrir("/a-venir");
  await page.locator('[data-testid="jour-frise"]:visible').first().waitFor({ timeout: 15000 }).catch(() => {});
  await deplierCalendrier(page);
  const picto = await page.locator('[data-testid="picto-seance"]').first().evaluate(e => parseFloat(getComputedStyle(e).fontSize)).catch(() => 0);
  verifier(picto >= 20, `calendrier : le pictogramme du type de séance est lisible d'un coup d'œil (${picto} px, 16 avant)`);
  const noeud = page.locator('[data-testid="noeud-jour"]').first();
  verifier(await noeud.count() === 1 && await noeud.evaluate(e => getComputedStyle(e).opacity) === "1", "calendrier : les nœuds de la frise ont fini d'apparaître");
  const avant = await defile(page);
  await page.locator('[data-testid="semaine-jour"]').nth(3).click();
  await page.waitForTimeout(1400);
  const apres = await defile(page), y = await enHaut(page, "ancre-frise");
  verifier(apres > avant + 50 && y !== null && y >= -2 && y < 160, `calendrier : un jour touché dans la semaine fait défiler jusqu'à la frise (défilement ${avant} -> ${apres} px, frise à ${y} px du haut)`);
  if (CAP) await page.screenshot({ path: `${CAP}/interactions-calendrier.png` });
  verifier(erreurs.length === 0, "calendrier : aucune erreur JavaScript" + (erreurs[0] ? " (" + erreurs[0] + ")" : ""));
  await ctx.close();
}

/* 3. « Réduire les animations » : rien ne s'anime, tout est là. */
{
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: "block", reducedMotion: "reduce" });
  await ctx.addInitScript(() => {
    localStorage.setItem("repere.profil", JSON.stringify({ prenom: "Test", prenomRepondu: true, mode: "clair", alertes: [], animationsReduites: true }));
    localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" }));
  });
  const page = await ctx.newPage();
  await page.goto(BASE + "/qui-decide", { waitUntil: "load" }); await page.waitForTimeout(2500);
  await page.getByRole("button", { name: /: qui s'en occupe \?$/ }).nth(1).click();
  await page.waitForTimeout(400);
  const y = await enHaut(page, "ancre-niveaux");
  verifier(y !== null && y < 160, `animations réduites : le choix amène quand même à la carte, sans fondu (${y} px du haut)`);
  await ctx.close();
}

await nav.close();
console.log(echecs ? `${echecs} échec(s)` : "tout est vert");
process.exit(echecs ? 1 : 0);
