/* « DERNIÈRE ÉTAPE PUBLIÉE : undefined » (audit du 29/12/2026). Mesuré sur main : l'écran /vote lisait `.l` sur les étapes que
 * etapesDuScrutin (core) rend avec `libelle`. Toute page de vote dont le texte a des étapes affichait « undefined ».
 * Attendu : la dernière étape, écrite ; et jamais « undefined », « NaN » ni « Invalid Date » sur /vote.
 * Usage : node apps/mobile/tests/vote-sans-undefined-web.mjs http://localhost:8811 */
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
  await page.goto(BASE + "/vote", { waitUntil: "networkidle" }); await page.waitForTimeout(1500);
  const t = await page.evaluate(() => document.querySelector("[role=main]").innerText);
  verifier(!/undefined|NaN|Invalid Date|\[object Object\]/.test(t), `${w} px /vote : aucun texte technique à l'écran`);
  const m = t.match(/Dernière étape publiée : ([^\n]*)/);
  verifier(!m || (m[1].trim().length > 3 && !/undefined/.test(m[1])), `${w} px /vote : la dernière étape est écrite (« ${m ? m[1].trim().slice(0, 60) : "pas d'étapes dans ce relevé"} »)`);
  await ctx.close();
}
await nav.close();
if (echecs) { console.error(`${echecs} échec(s)`); process.exit(1); }
console.log("vote : aucun « undefined »");
