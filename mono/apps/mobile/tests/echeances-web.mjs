/* LES DATES CIVIQUES DU CALENDRIER (porteur, 25/12/2026). Usage : node apps/mobile/tests/echeances-web.mjs http://localhost:8811 [captures] */
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.argv[2] || "http://localhost:8811", CAP = process.argv[3];
let echecs = 0;
const ok = (c, t) => { console.log((c ? "ok    " : "ECHEC ") + t); if (!c) echecs++; };
const nav = await chromium.launch();
for (const [w, h] of [[390, 844], [1440, 900]]) {
  const ctx = await nav.newContext({ viewport: { width: w, height: h }, serviceWorkers: "block", timezoneId: "Europe/Paris" });
  await ctx.addInitScript(() => { localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "sombre", animationsReduites: true })); localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" })); });
  await ctx.route("**/data/agenda-an.json", r => r.fulfill({ json: { source: { producteur: "Assemblée nationale (ESSAI)", licence: "Licence ouverte", url: "https://www.assemblee-nationale.fr/", releve_le: "2026-12-24" }, evenements: [{ debut: "2027-06-29T15:00", titre: "ESSAI Séance", categorie: "Séance publique" }] } }));
  const page = await ctx.newPage(), t = `${w} px`, erreurs = []; page.on("pageerror", e => erreurs.push(e.message));
  const a = async jour => { await page.clock.setFixedTime(new Date(jour + "T10:00:00+01:00")); await page.goto(BASE + "/a-venir", { waitUntil: "networkidle" }); await page.waitForTimeout(1200); };
  const bloc = page.locator('[data-testid="echeances-civiques"]:visible');
  await a("2026-12-25");
  ok(await bloc.count() === 1 && await page.getByTestId("echeance").count() === 0 && (await bloc.boundingBox()).height <= 80, `${t} : une ligne repliée, le Calendrier reste court`);
  await bloc.getByRole("button", { name: "Les dates civiques à venir" }).click(); await page.waitForTimeout(300);
  const l = await page.getByTestId("echeance").allInnerTexts();
  ok(l.length === 9 && l.every(x => /Source : \S+\.gouv\.fr/.test(x)), `${t} : neuf échéances, chacune avec sa source officielle (${l.length})`);
  ok(l.filter(x => /^(9|23) avril 2027[\s\S]*faire une procuration/.test(x)).length === 2, `${t} : la date limite des procurations, pour chaque tour`);
  ok(/provisoires, à confirmer après publication du décret/.test(await bloc.innerText()), `${t} : les dates sont dites provisoires`);
  ok(l.filter(x => /^À confirmer après le décret/.test(x)).length === 2 && !l.some(x => /liste officielle|parrainages/.test(x) && /2027/.test(x)), `${t} : parrainages et liste officielle sans date inventée`);
  if (CAP) await page.screenshot({ path: `${CAP}/echeances-${w}.png`, fullPage: true });
  await a("2027-04-12"); await bloc.getByRole("button").first().click(); await page.waitForTimeout(300);
  ok((await page.getByTestId("echeance").count()) === 3 && /^23 avril 2027[\s\S]*procuration, second tour/.test(await page.getByTestId("echeance").first().innerText()), `${t} : après le premier tour, restent la procuration et le vote du second tour, et le budget`);
  await a("2027-05-02"); ok(await bloc.count() === 0, `${t} : plus rien à venir, plus de ligne`);
  ok(erreurs.length === 0, `${t} : aucune erreur JavaScript ${erreurs[0] || ""}`); await ctx.close();
}
await nav.close(); console.log(echecs ? `${echecs} échec(s)` : "échéances : zéro échec"); process.exit(echecs ? 1 : 0);
