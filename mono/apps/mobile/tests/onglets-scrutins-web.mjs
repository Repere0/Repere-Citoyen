/* ONGLETS DE /scrutins À 320 PX (chasse du 29/12/2026). Mesuré : trois tiers égaux donnaient 77 px à « Votes publics »,
 * qui en demande 90 ; l'écran affichait « Votes pu… ». Aucun libellé d'onglet ne doit être coupé, de 320 à 1 440 px.
 * Usage : node apps/mobile/tests/onglets-scrutins-web.mjs http://localhost:8811 */
import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
let echecs = 0;
const verifier = (ok, texte) => { console.log((ok ? "ok    " : "ECHEC ") + texte); if (!ok) echecs++; };
const nav = await chromium.launch();
for (const w of [320, 360, 390, 1440]) {
  const ctx = await nav.newContext({ viewport: { width: w, height: 800 }, serviceWorkers: "block" });
  await ctx.addInitScript(() => { localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "sombre", alertes: [] })); localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" })); });
  const page = await ctx.newPage();
  await page.goto(BASE + "/scrutins", { waitUntil: "networkidle" }); await page.waitForTimeout(1200);
  const onglets = await page.evaluate(() => [...document.querySelectorAll("[role=tablist] [role=tab]")].filter(e => e.offsetParent !== null)
    .map(e => { const t = [...e.querySelectorAll("*")].find(x => x.children.length === 0 && x.textContent.trim()) || e; return { t: t.textContent.trim(), coupe: t.scrollWidth > t.clientWidth + 1, h: Math.round(e.getBoundingClientRect().height) }; }));
  verifier(onglets.length >= 3, `${w} px : les onglets sont là (${onglets.map(o => o.t).join(", ")})`);
  verifier(onglets.every(o => !o.coupe), `${w} px : aucun libellé coupé${onglets.filter(o => o.coupe).map(o => " (« " + o.t + " »)").join("")}`);
  verifier(onglets.every(o => o.h >= 44), `${w} px : chaque onglet garde 44 px de haut au moins`);
  verifier(await page.evaluate(() => document.documentElement.scrollWidth) <= w, `${w} px : la page ne déborde pas`);
  await ctx.close();
}
await nav.close();
if (echecs) { console.error(`${echecs} échec(s)`); process.exit(1); }
console.log("onglets de /scrutins : entiers à toutes les largeurs");
