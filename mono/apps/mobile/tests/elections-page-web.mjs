/* LA PAGE ÉLECTIONS (Bloc 4, 24/12/2026) : dates officielles, démarches, et rien sur les candidats.
 * Usage : node apps/mobile/tests/elections-page-web.mjs http://localhost:8811 [dossier de captures] */
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.argv[2] || "http://localhost:8811", CAP = process.argv[3];
let echecs = 0;
const ok = (c, t) => { console.log((c ? "ok    " : "ECHEC ") + t); if (!c) echecs++; };
const nav = await chromium.launch();
for (const [w, h] of [[390, 844], [1440, 900]]) {
  const ctx = await nav.newContext({ viewport: { width: w, height: h }, serviceWorkers: "block" });
  await ctx.addInitScript(() => localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "sombre", animationsReduites: true })));
  const page = await ctx.newPage(), t = `${w} px`, erreurs = [], demandes = [];
  page.on("pageerror", e => erreurs.push(e.message)); page.on("request", r => demandes.push(r.url()));
  const a = async jour => { await page.clock.setFixedTime(new Date(jour + "T12:00:00+01:00")); await page.goto(BASE + "/elections", { waitUntil: "networkidle" }); await page.waitForTimeout(1000); return page.locator("body").innerText(); };
  const corps = await a("2026-12-24"), dates = await page.getByTestId("dates-elections").innerText();
  ok(/5 mars 2027[\s\S]*11 avril 2027[\s\S]*25 avril 2027/.test(dates), `${t} : inscription, premier tour, second tour, dans l'ordre`);
  ok(/n'est pas encore publié/.test(corps), `${t} : le décret attendu est dit`);
  ok(!/candidat|sondage|programme|parti\b/i.test(corps), `${t} : aucun candidat, sondage, programme ni parti`);
  ok(!demandes.some(u => /presidentielle/.test(u)), `${t} : les données des candidats ne sont pas demandées`);
  for (const l of ["Vérifier mon inscription et mon bureau de vote", "M'inscrire sur les listes électorales en ligne", "Faire une procuration en ligne"]) ok(await page.getByRole("link", { name: new RegExp("^" + l) }).count() === 1, `${t} : « ${l} »`);
  if (CAP) await page.screenshot({ path: `${CAP}/elections-${w}.png`, fullPage: true });
  await a("2027-03-20"); ok(!/5 mars 2027/.test(await page.getByTestId("dates-elections").innerText()), `${t} : une échéance passée quitte la liste`);
  await a("2027-05-10"); ok(await page.getByTestId("dates-elections").count() === 0, `${t} : le scrutin passé, plus de dates en tête`);
  await page.clock.setFixedTime(new Date("2026-12-24T12:00:00+01:00"));
  await page.goto(BASE + "/outils", { waitUntil: "networkidle" }); await page.waitForTimeout(800); await page.getByTestId("vers-elections").click(); await page.waitForTimeout(800);
  ok(/\/elections/.test(page.url()), `${t} : Outils mène à la page`);
  ok(erreurs.length === 0, `${t} : aucune erreur JavaScript ${erreurs[0] || ""}`); await ctx.close();
}
await nav.close(); console.log(echecs ? `${echecs} échec(s)` : "page élections : zéro échec"); process.exit(echecs ? 1 : 0);
