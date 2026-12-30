/* RECHERCHE À DEUX CARACTÈRES, SANS SUGGESTIONS DU NAVIGATEUR (porteur, 29/12/2026). Mesuré : « a » ramenait
 * 840 résultats ; les champs de recherche laissaient le navigateur proposer d'anciennes saisies (autocomplete="on").
 * Usage : node apps/mobile/tests/recherche-deux-caracteres-web.mjs http://localhost:8811 */
import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
let echecs = 0;
const verifier = (ok, texte) => { console.log((ok ? "ok    " : "ECHEC ") + texte); if (!ok) echecs++; };
const nav = await chromium.launch();
const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
await ctx.addInitScript(() => { localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "clair", alertes: [] })); localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" })); });
const page = await ctx.newPage();
await page.goto(BASE + "/recherche", { waitUntil: "networkidle" }); await page.waitForTimeout(1500);
const champ = page.locator("input").first();
await champ.fill("a"); await page.waitForTimeout(1200);
const t1 = await page.evaluate(() => document.body.innerText);
verifier(await page.getByTestId("trop-court").isVisible().catch(() => false), "« a » : la phrase « Tapez au moins 2 caractères » est affichée");
verifier(!/\d+ résultats? pour/.test(t1) && !/PAGES \(\d|COMMUNES \(\d|ÉLUS \(\d/i.test(t1), "« a » : aucun résultat n'est listé");
verifier(/Tapez au moins 2 caractères/.test(await page.getByTestId("annonce-recherche").textContent().catch(() => "")), "« a » : le lecteur d'écran l'entend");
await champ.fill("me"); await page.waitForTimeout(1500);
verifier(!(await page.getByTestId("trop-court").isVisible().catch(() => false)) && /\d+ résultats? pour « me »/.test(await page.getByTestId("annonce-recherche").textContent().catch(() => "")), "« me » : la recherche part à deux caractères");
for (const r of ["/recherche", "/elus", "/dictionnaire", "/outils"]) {
  await page.goto(BASE + r, { waitUntil: "networkidle" }); await page.waitForTimeout(1200);
  const ac = await page.evaluate(() => [...document.querySelectorAll("input")].filter(e => e.offsetParent !== null).map(e => e.getAttribute("autocomplete")));
  verifier(ac.length > 0 && ac.every(a => a === "off"), `${r} : les champs de recherche refusent les suggestions du navigateur (${ac.join(", ")})`);
  /* 29/12/2026 : le clavier du téléphone propose « Rechercher » (inputmode et enterkeyhint), sans changer l'apparence du champ. */
  const cl = await page.evaluate(() => [...document.querySelectorAll("input")].filter(e => e.offsetParent !== null).map(e => `${e.getAttribute("inputmode")}/${e.getAttribute("enterkeyhint")}`));
  verifier(cl.length > 0 && cl.every(c => c === "search/search"), `${r} : clavier de recherche (${cl.join(", ")})`);
}
await ctx.close(); await nav.close();
if (echecs) { console.error(`${echecs} échec(s)`); process.exit(1); }
console.log("recherche : deux caractères, sans suggestions du navigateur");
