/* LIEN D'ÉVITEMENT SUR L'ORDINATEUR (crunch du 29/12/2026, WCAG 2.4.1). Mesuré au clavier : à 1 440 px, le premier arrêt
 * était le logo de la barre du haut ; « Aller au contenu » venait après les douze arrêts de la barre. Il doit être le
 * PREMIER arrêt, téléphone comme ordinateur, et Entrée doit porter le focus dans la zone principale.
 * Usage : node apps/mobile/tests/evitement-bureau-web.mjs http://localhost:8811 */
import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
let echecs = 0;
const verifier = (ok, texte) => { console.log((ok ? "ok    " : "ECHEC ") + texte); if (!ok) echecs++; };
const nav = await chromium.launch();
for (const vue of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
  const ctx = await nav.newContext({ viewport: vue, serviceWorkers: "block" });
  await ctx.addInitScript(() => { localStorage.setItem("repere.profil", JSON.stringify({ prenom: "Test", prenomRepondu: true, mode: "sombre", animationsReduites: true, alertes: [] })); localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" })); });
  const page = await ctx.newPage();
  for (const r of ["/", "/chez-vous", "/scrutins"]) {
    await page.goto(BASE + r, { waitUntil: "networkidle" }); await page.waitForTimeout(1500);
    await page.keyboard.press("Tab");
    const premier = await page.evaluate(() => document.activeElement?.getAttribute("data-testid"));
    verifier(premier === "lien-evitement", `${vue.width} px ${r} : le premier arrêt du clavier est « Aller au contenu » (${premier})`);
    await page.keyboard.press("Enter"); await page.waitForTimeout(300);
    const dansMain = await page.evaluate(() => !!document.activeElement?.closest("[role=main]") || document.activeElement?.getAttribute("role") === "main");
    verifier(dansMain, `${vue.width} px ${r} : Entrée porte le focus dans la zone principale`);
  }
  await ctx.close();
}
await nav.close();
if (echecs) { console.log(`${echecs} échec(s)`); process.exit(1); }
