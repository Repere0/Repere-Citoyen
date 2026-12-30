/* EN QUOI ÇA ME CONCERNE : LA FICHE DE VOTRE DÉPUTÉ (porteur, nuit du 29 au 30/12/2026). Melun choisie (77, 1re circonscription) :
 * la fiche d'Arnaud Saint-Martin (PA841845) le dit ; celle d'un autre député ne dit rien ; sans commune choisie, rien.
 * Données locales (deputes.json, departments/77.json). Usage : node apps/mobile/tests/votre-depute-web.mjs http://localhost:8811 */
import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
let echecs = 0;
const ok = (c, t) => { console.log((c ? "ok    " : "ECHEC ") + t); if (!c) echecs++; };
const nav = await chromium.launch();
const fiche = (ref, nom) => `/annuaire-fiche?ref=${ref}&nom=${encodeURIComponent(nom)}&fonction=D%C3%A9put%C3%A9&dep=77`;
for (const [commune, url, attendu, titre] of [
  [true, fiche("PA841845", "Arnaud Saint-Martin"), /^Siège pour votre circonscription, celle de Melun\.$/, "Melun choisie, son député : la ligne est là"],
  [true, fiche("PA330008", "Député de l'Ain"), null, "Melun choisie, un autre député : rien"],
  [false, fiche("PA841845", "Arnaud Saint-Martin"), null, "sans commune choisie : rien"],
]) {
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
  await ctx.addInitScript(c => { localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "clair", animationsReduites: true })); if (c) localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" })); }, commune);
  const p = await ctx.newPage(); await p.goto(BASE + url, { waitUntil: "networkidle" }); await p.waitForTimeout(2000);
  const t = (await p.getByTestId("votre-depute").innerText().catch(() => "")).trim();
  ok(attendu ? attendu.test(t) : t === "", `${titre} (« ${t} »)`);
  await ctx.close();
}
await nav.close(); console.log(echecs ? `${echecs} échec(s)` : "votre député : zéro échec"); process.exit(echecs ? 1 : 0);
