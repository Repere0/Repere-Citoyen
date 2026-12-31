/* QUI DÉCIDE, AU TÉLÉPHONE, SANS LES PASTILLES « TOUS LES ÉLUS / ASSEMBLÉE / SÉNAT » (porteur, 31/12/2026, capture iPhone).
 * Usage : node apps/mobile/tests/qui-decide-sans-pastilles-web.mjs http://localhost:8811 */
import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
let echecs = 0;
const ok = (c, t) => { console.log((c ? "ok    " : "ECHEC ") + t); if (!c) echecs++; };
const nav = await chromium.launch();
for (const largeur of [390, 360]) {
  const ctx = await nav.newContext({ viewport: { width: largeur, height: 844 }, serviceWorkers: "block" });
  await ctx.addInitScript(() => { localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "sombre", animationsReduites: true })); localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" })); });
  const p = await ctx.newPage();
  await p.goto(BASE + "/qui-decide", { waitUntil: "networkidle" });
  await p.getByText(/Qui décide pour/).first().waitFor({ timeout: 15000 }).catch(() => {});
  ok(await p.getByText(/Qui décide pour/).count() >= 1 && await p.getByText(/Qui s.occupe de/).count() >= 1, `${largeur} px : la page est là`);
  ok(await p.getByTestId("acces-elus-parlement").count() === 0, `${largeur} px : plus de pastilles « Tous les élus / Assemblée / Sénat »`);
  await ctx.close();
}
await nav.close(); console.log(echecs ? `${echecs} échec(s)` : "qui décide sans pastilles : zéro échec"); process.exit(echecs ? 1 : 0);
