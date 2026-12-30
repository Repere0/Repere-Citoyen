/* SANS COMMUNE CHOISIE, UN TITRE DE NIVEAU 1 (29/12/2026, WCAG 1.3.1 et 2.4.6) : Finances, Qui décide, Calendrier, Ma commune, Vote et
 * Semaine n'avaient aucun titre ; un lecteur d'écran qui saute de titre en titre ne trouvait rien.
 * Usage : node apps/mobile/tests/titre-sans-commune-web.mjs http://localhost:8811 */
import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
let echecs = 0;
const ok = (c, t) => { console.log((c ? "ok    " : "ECHEC ") + t); if (!c) echecs++; };
const nav = await chromium.launch(); const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
await ctx.addInitScript(() => { localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "clair", animationsReduites: true })); });
const p = await ctx.newPage();
for (const r of ["/finances", "/qui-decide", "/a-venir", "/chez-vous", "/vote", "/semaine"]) {
  await p.goto(BASE + r, { waitUntil: "networkidle" }); await p.waitForTimeout(1200);
  const h1 = await p.locator('h1:visible, [role="heading"][aria-level="1"]:visible').allInnerTexts();
  ok(h1.length === 1 && /Aucune commune n.est choisie/.test(h1[0]), `${r} : un titre de niveau 1 (${JSON.stringify(h1)})`);
}
await nav.close(); console.log(echecs ? `${echecs} échec(s)` : "titre sans commune : zéro échec"); process.exit(echecs ? 1 : 0);
