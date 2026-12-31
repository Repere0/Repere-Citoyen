/* PROJETS AIDÉS EN TÊTE DE BUDGET (porteur, 31/12/2026, sprint final, point 5, option B) : une ligne « Projets aidés par
 * l'État : 2,5 M€ · 22 projets » sous le titre, qui mène au bloc détaillé. Mesure de la hauteur de Budget à 390 px.
 * Usage : node apps/mobile/tests/projets-synthese-web.mjs http://localhost:8811 */
import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
let echecs = 0;
const ok = (c, t) => { console.log((c ? "ok    " : "ECHEC ") + t); if (!c) echecs++; };
const nav = await chromium.launch();
for (const [largeur, mode] of [[390, "clair"], [360, "sombre"], [1440, "clair"]]) {
  const ctx = await nav.newContext({ viewport: { width: largeur, height: 844 }, serviceWorkers: "block" });
  await ctx.addInitScript(m => { localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: m, animationsReduites: true })); localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" })); }, mode);
  const p = await ctx.newPage();
  await p.goto(BASE + "/finances?detail=1", { waitUntil: "networkidle" });
  await p.waitForSelector('[data-testid="synthese-projets"]', { timeout: 15000 }).catch(() => {});
  const s = p.getByTestId("synthese-projets").first();
  if (!(await s.count())) { ok(false, `${largeur} px : ligne de synthèse absente`); await ctx.close(); continue; }
  const t = (await s.innerText()).replace(/\s+/g, " ").trim();
  ok(/Projets aidés par l.État : [\d,\s]+ M?€ · \d+ projets?/.test(t) /* les icônes ajoutent des caractères privés autour */, `${largeur} px : « ${t} »`);
  const yS = (await s.boundingBox()).y, yC = (await p.getByText(/^Dépenses \d{4}$/).first().boundingBox())?.y ?? 0;
  ok(yS < yC, `${largeur} px : la ligne vient avant la carte du chiffre (${Math.round(yS)} px, puis ${Math.round(yC)} px)`);
  await s.click(); await p.waitForTimeout(900);
  const vue = await p.evaluate(() => { const a = document.getElementById("apercu-projets"); if (!a) return null; const r = a.getBoundingClientRect(); return Math.round(r.top); });
  ok(vue !== null && vue >= -2 && vue < 844 * 0.6, `${largeur} px : un geste amène au bloc détaillé (haut du bloc à ${vue} px)`);
  await ctx.close();
}
await nav.close(); console.log(echecs ? `${echecs} échec(s)` : "projets en tête : zéro échec"); process.exit(echecs ? 1 : 0);
