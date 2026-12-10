/* EXPLORATEUR (porteur, 09/12/2026, lot 3 de la V2) : ouvert depuis la barre latérale (ordinateur) et « Aller plus loin »
 * (téléphone) ; comptes publiés exercice par exercice, médiane d'Île-de-France pour les dépenses totales seulement ;
 * recherche par mots-clés dans les délibérations et les scrutins, filtres année et thème, extraits avec un lien.
 * Usage : node apps/mobile/tests/explorateur-web.mjs http://localhost:8811 */
import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
let echecs = 0;
const verifier = (ok, texte) => { console.log((ok ? "ok    " : "ECHEC ") + texte); if (!ok) echecs++; };
const AGREGATS = { v: 1, regions: { "11": { nom: "Île-de-France", exercices: { "2021": { mediane: 1500, n: 1200, total: 1265 }, "2024": { mediane: 1600, n: 1210, total: 1265 }, "2025": { mediane: 1650, n: 1215, total: 1265 } } } } };
const DELIB = { v: 1, maj: "2026-12-09", source: { producteur: "Test", schema: "scdl" }, decisions: [
  { id: "d1", insee: "77288", date: "2025-03-10", numero: "2025-01", sujet: "Vote du budget primitif de la commune pour 2025", matiere: null, lien_source: "https://exemple.fr/acte.pdf", jeu: null },
  { id: "d2", insee: "77288", date: "2024-06-02", numero: "2024-40", sujet: "Modification du plan local d'urbanisme", matiere: null, lien_source: null, jeu: null },
  { id: "d3", insee: "77001", date: "2025-01-01", numero: "x", sujet: "Budget d'une autre commune", matiere: null, lien_source: null, jeu: null }] };
const SCRUTINS = { scrutins: [{ n: "4012", d: "2025-02-01", t: "Projet de loi de finances pour 2025 (budget de l'État)" }] };
const navigateur = await chromium.launch();
for (const [nom, vue] of [["mobile", { width: 390, height: 844 }], ["ordinateur", { width: 1440, height: 900 }]]) {
  const ctx = await navigateur.newContext({ viewport: vue, serviceWorkers: "block" });
  await ctx.addInitScript(() => { localStorage.setItem("repere.profil", JSON.stringify({ prenom: "Test", prenomRepondu: true, mode: "clair", animationsReduites: true, alertes: [] })); localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" })); });
  const json = o => r => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(o) });
  await ctx.route(/\/data\/agregats-regionaux\.json/, json(AGREGATS));
  await ctx.route(/\/data\/deliberations\/77\.json/, json(DELIB));
  await ctx.route(/\/data\/scrutins\.json/, json(SCRUTINS));
  const page = await ctx.newPage();
  const erreurs = []; page.on("pageerror", e => erreurs.push(String(e.message || e).slice(0, 160)));
  await page.goto(BASE + "/chez-vous", { waitUntil: "networkidle" }); await page.waitForTimeout(2000);
  if (nom === "ordinateur") await page.getByRole("link", { name: "Explorer les données", exact: true }).first().click();
  else await page.getByRole("button", { name: "Explorer les comptes et les décisions" }).click();
  await page.waitForTimeout(2500);
  verifier(/\/explorer$/.test(page.url()), `${nom} : le menu ouvre l'Explorateur (${page.url()})`);
  const ans = await page.getByTestId("explorer-annee").allInnerTexts();
  verifier(ans.length >= 2 && ans.every(t => /^20\d\d/.test(t)), `${nom} : un exercice publié par ligne (${ans.map(t => t.split("\n")[0]).join(", ")})`);
  verifier(ans.every(t => /médiane/.test(t)), `${nom} : la médiane d'Île-de-France en regard, pour les dépenses totales`);
  verifier(/commune médiane d'Île-de-France/.test(await page.getByTestId("explorer-phrase").innerText().catch(() => "")) , `${nom} : la phrase de comparaison, celle de Finances`);
  await page.getByRole("button", { name: "Encours de dette" }).click(); await page.waitForTimeout(300);
  const dette = await page.getByTestId("explorer-budget").innerText();
  verifier(!/médiane \d/.test(dette) && /n'est calculée que pour les dépenses totales/.test(dette), `${nom} : pas de médiane inventée pour la dette`);
  await page.getByTestId("explorer-saisie").fill("budget"); await page.waitForTimeout(1500);
  let res = await page.getByTestId("explorer-resultat").allInnerTexts();
  verifier(res.length === 2 && /^Délibération · 10 mars 2025/.test(res[0]) && /^Scrutin public/.test(res[1]), `${nom} : délibération de la commune et vote, du plus récent au plus ancien (${res.map(t => t.split("\n")[0]).join(" | ")})`);
  verifier(!res.some(t => /autre commune/.test(t)), `${nom} : jamais les délibérations d'une autre commune`);
  verifier(/Voir l'acte/.test(res[0]) && /Voir le scrutin/.test(res[1]), `${nom} : chaque extrait porte un lien vers la source`);
  await page.getByRole("button", { name: "2024", exact: true }).click(); await page.waitForTimeout(300);
  verifier(/^Aucune délibération ni aucun vote ne contient « budget » en 2024/.test(await page.getByTestId("explorer-compte").innerText()), `${nom} : le filtre d'année, et une phrase vraie quand rien ne correspond`);
  await page.getByRole("button", { name: "Toutes", exact: true }).click();
  await page.getByTestId("explorer-saisie").fill("plan"); await page.getByRole("button", { name: "Urbanisme", exact: true }).click(); await page.waitForTimeout(300);
  res = await page.getByTestId("explorer-resultat").allInnerTexts();
  verifier(res.length === 1 && /plan local/.test(res[0]), `${nom} : le filtre de thème`);
  await page.screenshot({ path: `/tmp/explorer-${nom}.png`, fullPage: true });
  verifier(!erreurs.length, `${nom} : aucune erreur de page (${erreurs.join(" | ")})`);
  await ctx.close();
}
await navigateur.close();
if (echecs) { console.log(`${echecs} échec(s)`); process.exit(1); }
