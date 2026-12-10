/* BULLES ET EXPLORATEUR SUR L'ORDINATEUR (porteur, 10/12/2026, captures 04 et 09).
 * - La bulle d'aide est entière dans l'écran et AU-DESSUS de tout : le point en son centre lui appartient (avant, le
 *   graphique des dépenses passait par-dessus et la colonne la coupait).
 * - L'Explorateur n'a plus de colonne vide : comptes et recherche côte à côte, centrés.
 * Usage : node apps/mobile/tests/info-bulle-web.mjs http://localhost:8811 */
import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
let echecs = 0;
const verifier = (ok, texte) => { console.log((ok ? "ok    " : "ECHEC ") + texte); if (!ok) echecs++; };
const nav = await chromium.launch();
const ctx = await nav.newContext({ viewport: { width: 1440, height: 900 }, serviceWorkers: "block" });
await ctx.addInitScript(() => { localStorage.setItem("repere.profil", JSON.stringify({ prenom: "Test", prenomRepondu: true, mode: "clair", animationsReduites: true, alertes: [] })); localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" })); });
const page = await ctx.newPage();
await page.goto(BASE + "/chez-vous", { waitUntil: "networkidle" }); await page.waitForTimeout(2500);
const icones = page.locator("[data-testid='info-bulle'][aria-label^='Définition']");
const n = await icones.count();
verifier(n >= 2, `page Commune : des bulles de définition (${n})`);
for (let i = 0; i < Math.min(n, 3); i++) {
  await icones.nth(i).hover(); await page.waitForTimeout(300);
  const b = await page.getByTestId("info-bulle-texte").boundingBox();
  /* La bulle laisse passer la souris (pointer-events: none) : elementFromPoint ne la voit pas. On vérifie qu'elle est
     posée hors du contenu (portail sous body, hors de la zone principale), en position fixe, au premier plan. */
  const dessus = b ? await page.evaluate(() => { const e = document.querySelector("[data-testid='info-bulle-texte']"); const c = e && getComputedStyle(e);
    return !!(e && !e.closest("[role='main']") && c.position === "fixed" && Number(c.zIndex) >= 1000); }) : false;
  verifier(!!b && b.x >= 0 && b.y >= 0 && b.x + b.width <= 1440 && b.y + b.height <= 900, `bulle ${i + 1} : entière dans l'écran (${b ? [b.x, b.y, b.width, b.height].map(Math.round).join(", ") : "absente"})`);
  verifier(dessus, `bulle ${i + 1} : au-dessus de tout le reste de la page`);
  await page.mouse.move(5, 5); await page.waitForTimeout(200);
}
await page.goto(BASE + "/explorer", { waitUntil: "networkidle" }); await page.waitForTimeout(2500);
const a = await page.getByTestId("explorer-budget").boundingBox(), r = await page.getByTestId("explorer-recherche").boundingBox();
verifier(!!a && !!r && Math.abs(a.y - r.y) < 4 && r.x > a.x + a.width, "Explorateur : comptes et recherche côte à côte");
const centre = a && r ? (a.x + r.x + r.width) / 2 : 0;
/* 10/12/2026 : sans barre latérale (navigation en haut), le milieu de la page est celui de l'écran. */
verifier(Math.abs(centre - 1440 / 2) < 40, `Explorateur : contenu centré dans la zone de lecture (milieu à ${Math.round(centre)} px)`);
await nav.close();
if (echecs) { console.log(`${echecs} échec(s)`); process.exit(1); }
