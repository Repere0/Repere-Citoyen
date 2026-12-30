/* L'ÉCRAN ÉLUS SUR ORDINATEUR (30/12/2026) : la liste prenait toute la largeur de la fenêtre (champ de recherche de 1 250 px à
 * 1 280 px). Une colonne de lecture centrée, 880 px au plus ; au téléphone, rien ne change.
 * Usage : node apps/mobile/tests/liste-des-elus-colonne-web.mjs http://localhost:8811 */
import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
let echecs = 0;
const ok = (c, t) => { console.log((c ? "ok    " : "ECHEC ") + t); if (!c) echecs++; };
const nav = await chromium.launch();
for (const [w, max] of [[1280, 880], [1920, 880], [390, 390]]) {
  const ctx = await nav.newContext({ viewport: { width: w, height: 900 }, serviceWorkers: "block" });
  await ctx.addInitScript(() => { localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "clair", animationsReduites: true })); localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" })); });
  const p = await ctx.newPage(); await p.goto(BASE + "/elus", { waitUntil: "networkidle" }); await p.waitForTimeout(1500);
  const b = await p.locator("input:visible").first().boundingBox();
  ok(b && b.width <= max && (w < 1024 || Math.abs((b.x + b.width / 2) - w / 2) < 40), `${w} px : champ de ${b && Math.round(b.width)} px (au plus ${max}), centré`);
  await ctx.close();
}
await nav.close(); console.log(echecs ? `${echecs} échec(s)` : "élus, colonne de lecture : zéro échec"); process.exit(echecs ? 1 : 0);
