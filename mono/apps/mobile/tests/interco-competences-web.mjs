/* CE QUE FAIT L'INTERCOMMUNALITÉ, DANS QUI DÉCIDE (26/12/2026). Une commune de la Métropole : le territoire puis la Métropole ; une commune de grande
 * couronne : son agglomération seule. Fermé à l'arrivée. Usage : node apps/mobile/tests/interco-competences-web.mjs http://localhost:8811 */
import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811", CAP = process.argv[3];
let echecs = 0; const verifier = (ok, t) => { console.log((ok ? "ok    " : "ECHEC ") + t); if (!ok) echecs++; };
const nav = await chromium.launch();
for (const [d, c, noms, W] of [["93", "93066", ["Plaine Commune", "la Métropole du Grand Paris"], 390], ["77", "77288", ["la communauté d'agglomération Melun Val de Seine"], 390], ["93", "93066", ["Plaine Commune", "la Métropole du Grand Paris"], 1440]]) {
  const ctx = await nav.newContext({ viewport: { width: W, height: 900 }, serviceWorkers: "block" });
  await ctx.addInitScript(([d, c]) => { localStorage.setItem("repere.departement", JSON.stringify({ d, c })); localStorage.setItem("repere.profil", JSON.stringify({ prenom: "Test", prenomRepondu: true, mode: "clair", animationsReduites: true })); }, [d, c]);
  const page = await ctx.newPage(), erreurs = []; page.on("pageerror", e => erreurs.push(String(e)));
  await page.goto(BASE + "/qui-decide?niveau=agglo", { waitUntil: "networkidle" }); await page.waitForTimeout(2500);
  const bloc = page.getByTestId("competences-interco").first();
  if (!(await bloc.count())) { const r = page.getByRole("button", { name: /Intercommunalité/ }).first(); if (await r.count()) await r.click(); await page.waitForTimeout(600); }
  await bloc.waitFor({ timeout: 10000 }).catch(() => {});
  const b = bloc.getByRole("button", { name: /^Ce que fait/ }), lus = await b.evaluateAll(es => es.map(e => e.getAttribute("aria-label").replace(/^Ce que fait (.*)\. Voir plus$/, "$1")));
  verifier(JSON.stringify(lus) === JSON.stringify(noms), `${c}, ${W} px : ${lus.join(" puis ") || "rien"}`);
  if (!lus.length) { await ctx.close(); continue; }
  await b.first().click(); await page.waitForTimeout(400); const t = await bloc.innerText();
  verifier(/déchets ménagers/.test(t) && /relevé du 26 décembre 2026/.test(t) && /ne pas être renseigné/.test(t), `${c} : compétences, date du relevé et limite de la source`);
  verifier(!/pas encore son nom/.test(await page.locator("body").innerText()), `${c} : plus de « Repère n'a pas encore son nom »`);
  verifier(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${c} : aucun débordement`);
  if (CAP) { await bloc.scrollIntoViewIfNeeded(); await page.screenshot({ path: `${CAP}/interco-${c}-${W}.png` }); }
  verifier(!erreurs.length, `aucune erreur (${erreurs.join(" | ")})`); await ctx.close();
}
await nav.close(); console.log(echecs ? `${echecs} ÉCHEC(S)` : "compétences des intercommunalités : zéro échec"); process.exit(echecs ? 1 : 0);
