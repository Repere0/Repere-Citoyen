/* PAGE ÉLUS : LA RECHERCHE D'ABORD, ET LES SÉNATEURS (brief de reprise du 22/12/2026, point D).
 * Mesuré sur main le 22/12 : avec une commune choisie, « Vos élus à Melun » passait AVANT le champ de recherche, qui
 * descendait sous la liste locale ; le filtre « Sénateurs » répondait « pas encore dans l'annuaire » alors que 348
 * sénateurs sont publiés (senateurs.json, collecte du Sénat). Propriétés gardées, téléphone ET ordinateur :
 *   - le champ de recherche est au-dessus de « Vos élus » ; dès qu'on cherche, la liste locale s'efface ;
 *   - « Sénateurs » liste les sénateurs publiés, avec leur groupe écrit ; une recherche par nom les trouve sous « Tous » ;
 *   - toucher un sénateur ouvre SA fiche dans Repère (/senateur), jamais une page d'un autre élu ;
 *   - aucun avatar de sénateur ne porte de couleur de groupe (initiales neutres, photo sur la fiche seulement, ADR 0028).
 * Données servies par le test. Usage : node apps/mobile/tests/annuaire-senateurs-web.mjs http://localhost:8811 */
import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
const CAP = process.argv[3];
let echecs = 0;
const verifier = (ok, texte) => { console.log((ok ? "ok    " : "ECHEC ") + texte); if (!ok) echecs++; };
const SENAT = { source: { producteur: "Sénat (essai)", licence: "Licence Ouverte 2.0", url: "https://exemple.invalid" }, genere_le: "2026-12-21",
  groupes: [{ sigle: "RDPI", sieges: 1 }, { sigle: "LR", sieges: 1 }],
  senateurs: [
    { id: "19591F", nom: "Iacovelli", prenom: "Xavier", civilite: "M.", groupe: "RDPI", groupeLibelle: "Groupe Rassemblement des démocrates, progressistes et indépendants", commission: "Commission des affaires sociales" },
    { id: "21032E", nom: "Essai", prenom: "Anne", civilite: "Mme", groupe: "LR", groupeLibelle: "Groupe Les Républicains" },
  ] };
const nav = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
for (const [plateforme, W, H, m] of [["téléphone", 390, 844, true], ["ordinateur", 1440, 900, false]]) {
  const ctx = await nav.newContext({ viewport: { width: W, height: H }, isMobile: m, hasTouch: m, serviceWorkers: "block", timezoneId: "Europe/Paris" });
  await ctx.addInitScript(() => { localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "sombre", animationsReduites: true, alertes: [] })); localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" })); });
  await ctx.route("**/data/empreintes.json", r => r.fulfill({ status: 404, body: "" }));
  await ctx.route("**/data/senateurs.json", r => r.fulfill({ json: SENAT }));
  const page = await ctx.newPage();
  await page.goto(BASE + "/elus", { waitUntil: "networkidle" }); await page.waitForTimeout(3000);
  const champ = page.getByLabel(/^Chercher un élu/).first();
  const vos = page.getByTestId("vos-elus").first();
  const yChamp = (await champ.boundingBox().catch(() => null))?.y ?? Infinity;
  const yVos = await vos.count() ? (await vos.boundingBox())?.y ?? -1 : -1;
  verifier(yVos > 0 && yChamp < yVos, `${plateforme} : le champ de recherche est au-dessus de « Vos élus » (champ ${Math.round(yChamp)} px, vos élus ${Math.round(yVos)} px)`);
  if (CAP) await page.screenshot({ path: `${CAP}/elus-${W}.png` });

  await champ.fill("iacovelli"); await page.waitForTimeout(1500);
  const t = (await page.locator("body").innerText()).replace(/\s+/g, " ");
  verifier(await page.getByTestId("vos-elus").count() === 0, `${plateforme} : dès qu'on cherche, « Vos élus » s'efface`);
  verifier(/Xavier Iacovelli/.test(t) && /Sénateur/.test(t) && /RDPI/.test(t), `${plateforme} : « iacovelli » trouve le sénateur, sa fonction et son groupe`);
  await champ.fill(""); await page.waitForTimeout(800);

  await page.getByRole("tab", { name: "Sénateurs" }).first().click(); await page.waitForTimeout(1200);
  const t2 = (await page.locator("body").innerText()).replace(/\s+/g, " "); if (process.env.DEBUG) console.log(t2.slice(0, 900));
  verifier(!/Les sénateurs ne sont pas encore dans l'annuaire/.test(t2) && /Anne Essai/.test(t2) && /Sénatrice/.test(t2) && /2 élus affichés/.test(t2), `${plateforme} : « Sénateurs » liste les 2 sénateurs publiés (Sénatrice écrit pour Mme)`);
  const bords = await page.locator('[data-testid="avatar-senateur"]').evaluateAll(es => es.map(e => [...e.querySelectorAll("*")].map(x => { const c = getComputedStyle(x); return [c.backgroundColor, c.borderTopColor, c.color]; })
    .flat().filter(v => v && v !== "rgba(0, 0, 0, 0)").sort().join(",")));
  verifier(bords.length === 2 && bords[0].length > 0 && new Set(bords).size === 1, `${plateforme} : avatars des sénateurs identiques, sans couleur de groupe (RDPI et LR : mêmes couleurs, ${bords[0] ? bords[0].split(",").length : 0} valeurs comparées)`);
  if (CAP) await page.screenshot({ path: `${CAP}/elus-senateurs-${W}.png` });
  const carte = page.getByText("Xavier Iacovelli");
  if (await carte.count()) { await carte.first().click(); await page.waitForTimeout(1500); }
  verifier(/\/senateur\?m=19591F/.test(page.url()), `${plateforme} : toucher le sénateur ouvre sa fiche (${page.url().replace(BASE, "")})`);
  await ctx.close();
}
await nav.close();
if (echecs) { console.log(`${echecs} échec(s)`); process.exit(1); }
console.log("élus et sénateurs : zéro échec");
