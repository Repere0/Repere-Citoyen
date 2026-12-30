/* ANNONCE DES RÉSULTATS DE RECHERCHE (crunch du 29/12/2026, WCAG 4.1.3). Mesuré en local : quand la recherche trouvait,
 * aucune région annoncée n'existait dans la page ; seul « Aucun résultat » était lu, et dans une région créée en même
 * temps que son texte. La ligne de statut doit exister AVANT la saisie, dire le total après, et rester invisible à l'œil.
 * Usage : node apps/mobile/tests/annonce-recherche-web.mjs http://localhost:8811 */
import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
let echecs = 0;
const verifier = (ok, texte) => { console.log((ok ? "ok    " : "ECHEC ") + texte); if (!ok) echecs++; };
const nav = await chromium.launch();
for (const vue of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
  const ctx = await nav.newContext({ viewport: vue, serviceWorkers: "block" });
  await ctx.addInitScript(() => { localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "clair", alertes: [] })); localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" })); });
  const page = await ctx.newPage();
  await page.goto(BASE + "/recherche", { waitUntil: "networkidle" }); await page.waitForTimeout(1500);
  const annonce = page.getByTestId("annonce-recherche");
  verifier(await annonce.count() === 1 && await annonce.getAttribute("aria-live", { timeout: 3000 }).catch(() => null) === "polite", `${vue.width} px : la ligne de statut existe avant la saisie, en aria-live polite`);
  await page.locator("input").first().fill("melun"); await page.waitForTimeout(2500);
  const t = (await annonce.textContent().catch(() => "")) || "";
  verifier(/^\d+ résultats? pour « melun »\.$/.test(t.trim()), `${vue.width} px : après « melun », elle dit le total (« ${t.trim()} »)`);
  const b = await annonce.boundingBox();
  verifier(!b || b.x + b.width <= 0 || b.width <= 1, `${vue.width} px : elle reste invisible à l'œil`);
  await ctx.close();
}
await nav.close();
if (echecs) { console.error(`${echecs} échec(s)`); process.exit(1); }
console.log("annonce des résultats de recherche : conforme");
