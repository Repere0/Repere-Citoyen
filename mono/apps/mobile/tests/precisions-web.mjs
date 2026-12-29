/* LES PRÉCISIONS DANS DES BULLES, LOT 1 (porteur, 29/12/2026, 18 h 54 : « garder ces précisions, mais les réduire ou les cacher
 * derrière une bulle »). Mesuré sur main : /candidats portait deux paragraphes de méthode (200 px au téléphone), /elections
 * un paragraphe sur les démarches. Attendu : les bulles fermées d'emblée, le texte entier à l'ouverture ; la date et la
 * réserve (« D'autres personnes ont pu se déclarer », « Liens vérifiés le … ») restent visibles.
 * Usage : node apps/mobile/tests/precisions-web.mjs http://localhost:8811 */
import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
let echecs = 0;
const verifier = (ok, texte) => { console.log((ok ? "ok    " : "ECHEC ") + texte); if (!ok) echecs++; };
const nav = await chromium.launch();
for (const w of [390, 1440]) {
  const ctx = await nav.newContext({ viewport: { width: w, height: 900 }, serviceWorkers: "block" });
  await ctx.addInitScript(() => { localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "clair", alertes: [] })); localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" })); });
  const page = await ctx.newPage();
  for (const [r, id, visible, cache] of [
    ["/candidats", "precisions-candidats", /Liste relue le .* D'autres personnes ont pu se déclarer/, /au moins deux autres médias disent déclarés/],
    ["/candidats", "precisions-parrainages", /Liste non officielle/, /au moins 500 élus/],
    ["/elections", "precisions-demarches", /Liens vérifiés le \d/, /Repère n'envoie rien/],
  ]) {
    await page.goto(BASE + r, { waitUntil: "networkidle" }); await page.waitForTimeout(1200);
    /* Sur /candidats, la liste des déclarations est derrière un bouton quand la liste officielle existe ; ici elle n'existe pas. */
    const avant = await page.evaluate(() => document.querySelector("[role=main]").innerText);
    verifier(await page.getByTestId(`${id}-bouton`).count() === 1 && await page.getByTestId(`${id}-bulle`).count() === 0, `${w} px ${r} : « ${id} » est une bulle fermée d'emblée`);
    verifier(visible.test(avant) && !cache.test(avant), `${w} px ${r} : la date ou la réserve restent visibles, l'explication est repliée`);
    await page.getByTestId(`${id}-bouton`).click(); await page.waitForTimeout(150);
    verifier(cache.test(await page.getByTestId(`${id}-bulle`).innerText().catch(() => "")), `${w} px ${r} : l'explication entière est dans la bulle`);
  }
  await ctx.close();
}
await nav.close();
if (echecs) { console.error(`${echecs} échec(s)`); process.exit(1); }
console.log("précisions : en bulles, rien de perdu");
