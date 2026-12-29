/* DATES DES SOURCES (crunch « temporalité de la vérité », 29/12/2026). Deux écrans montraient une source sans sa date :
 * - « Depuis 1965 » (page sans ligne de publication) : chaque tour renvoyait à sa décision du Conseil constitutionnel
 *   sans dire quand elle a été rendue, et rien ne disait quand Repère avait relevé ces décisions ;
 * - « Qui décide » : la source de chaque échelon citait le tableau de la DGCL sans sa date (actualisation de juillet 2025).
 * Usage : node apps/mobile/tests/dates-sources-web.mjs http://localhost:8811 */
import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
let echecs = 0;
const verifier = (ok, texte) => { console.log((ok ? "ok    " : "ECHEC ") + texte); if (!ok) echecs++; };
const nav = await chromium.launch();
for (const vue of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
  const ctx = await nav.newContext({ viewport: vue, serviceWorkers: "block" });
  await ctx.addInitScript(() => { localStorage.setItem("repere.profil", JSON.stringify({ prenom: "Test", prenomRepondu: true, mode: "clair", animationsReduites: true, alertes: [] })); localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" })); });
  const page = await ctx.newPage();
  await page.goto(BASE + "/presidentielles-passees", { waitUntil: "networkidle" }); await page.waitForTimeout(1500);
  /* 29/12/2026 (porteur, 18 h 54) : la méthode et la date du relevé sont dans une bulle « Méthode et source », fermée d'emblée. */
  await page.getByTestId("methode-passees-bouton").click().catch(() => {}); await page.waitForTimeout(200);
  verifier(/relevées par Repère le \d{1,2}(er)? \S+ 20\d\d/.test(await page.getByTestId("releve-passees").innerText().catch(() => "")), `${vue.width} px « Depuis 1965 » : la date du relevé est écrite`);
  /* 29/12/2026 : l'année se touche sous le graphique (les volets ont disparu). */
  await page.getByTestId("annee-1965").click().catch(() => {}); await page.waitForTimeout(200);
  /* Les chiffres de l'élection sont dans une bulle fermée d'emblée. */
  await page.getByTestId("detail-election-bouton").click().catch(() => {}); await page.waitForTimeout(200);
  await page.waitForTimeout(400);
  const t = await page.evaluate(() => document.body.innerText);
  verifier(/Décision 65-6 PDR du 7 décembre 1965/.test(t), `${vue.width} px « Depuis 1965 » : la décision porte sa date (« Décision 65-6 PDR du 7 décembre 1965 »)`);
  await page.goto(BASE + "/qui-decide", { waitUntil: "networkidle" }); await page.waitForTimeout(1500);
  const q = await page.evaluate(() => document.body.innerText);
  const sources = (q.match(/Source : DGCL[^\n]*/g) || []);
  /* Au téléphone, la définition d'un échelon (et sa source) ne s'ouvre qu'au choix d'un niveau : on exige alors seulement qu'aucune ligne visible ne soit sans date. */
  verifier((vue.width < 1024 || sources.length > 0) && sources.every(l => /actualisé en juillet 2025/.test(l)), `${vue.width} px « Qui décide » : chaque source DGCL porte sa date (${sources.length} lignes)`);
  await ctx.close();
}
await nav.close();
if (echecs) { console.error(`${echecs} échec(s)`); process.exit(1); }
console.log("dates des sources : tout est daté");
