/* L'ASSEMBLÉE SUR TÉLÉPHONE (porteur, 23/12/2026, #212 : Lighthouse mobile 45 à 49). Propriétés, pas une note : une note
 * varie de dix points d'un runner à l'autre. Données d'essai, arrivées en ordre dispersé comme sur un réseau lent.
 * Usage : node apps/mobile/tests/perf-assemblee-web.mjs http://localhost:8811 */
import { createRequire } from "node:module";
import { plan, groupes } from "./fixtures/assemblee-577.mjs";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
let echecs = 0;
const ok = (c, t) => { console.log((c ? "ok    " : "ECHEC ") + t); if (!c) echecs++; };
const SOURCE = { producteur_affiche: "ESSAI", licence: "Licence Ouverte", url: "https://exemple.invalid", releve_le: new Date().toISOString().slice(0, 10) };
const index = { v: 1, source: SOURCE, total_source: 40, total_publics: 40, taille_lot: 50, scrutins: Array.from({ length: 40 }, (_, i) => ({ n: String(i + 1), d: "2026-12-14", t: `ESSAI : l'ensemble du projet de loi numéro ${i + 1}`,
  ty: "scrutin public ordinaire", s: "L'Assemblée nationale a adopté", dec: { pour: "4", contre: "0", abstentions: "0" }, nv: "4", url: "https://exemple.invalid", lot: 0 })) };
const qag = { v: 1, total: 1, source: SOURCE, questions: [{ uid: "QG1", n: "1", d: "2026-12-16", auteur: { nom: "ESSAI Député" }, ministere: "Essai", lot: 0 }] };
const nav = await chromium.launch();
async function ouvrir(chemin, { w = 390, h = 844, retards = {}, enCours = false } = {}) {
  const ctx = await nav.newContext({ viewport: { width: w, height: h }, serviceWorkers: "block", timezoneId: "Europe/Paris" });
  await ctx.addInitScript(() => {
    localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "clair", animationsReduites: true })); localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" }));
    window.decalage = 0; window.qui = [];
    new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) { window.decalage += e.value; window.qui.push(`${e.value.toFixed(3)} ${e.sources?.[0]?.node?.dataset?.testid || e.sources?.[0]?.node?.nodeName}`); } }).observe({ type: "layout-shift", buffered: true });
  });
  const demandes = [];
  const J = { "deputes-groupes.json": groupes, "hemicycle-plan.json": plan, "scrutins-index.json": index, "questions-gouvernement-index.json": qag };
  await ctx.route("**/data/**", async r => {
    const p = new URL(r.request().url()).pathname.split("/data/")[1]; demandes.push(p);
    if (p === "empreintes.json") return r.fulfill({ status: 404, body: "" });
    if (!J[p]) return r.continue();
    await new Promise(x => setTimeout(x, retards[p] || 0)); return r.fulfill({ json: J[p] });
  });
  const page = await ctx.newPage();
  await page.goto(BASE + chemin, { waitUntil: enCours ? "domcontentloaded" : "networkidle" }); await page.waitForTimeout(enCours ? 3000 : 1500);
  return { ctx, page, demandes, qag: () => demandes.filter(d => d.startsWith("questions-gouvernement")).length };
}
/* 1. Les questions ne se chargent qu'à leur onglet, ou quand l'adresse les demande. */
{
  const { ctx, page, qag: n } = await ouvrir("/scrutins");
  ok(n() === 0, `votes : l'index des questions au Gouvernement n'est pas demandé (${n()})`);
  await page.getByRole("tab", { name: "Questions au Gouvernement" }).click(); await page.waitForTimeout(1200);
  ok(n() > 0 && await page.getByText("ESSAI Député").first().isVisible(), "l'onglet Questions au Gouvernement les charge et les affiche");
  await ctx.close();
}
for (const a of ["/scrutins?mode=qag", "/scrutins?mode=qag&question=QG1"]) { const { ctx, page } = await ouvrir(a); ok(await page.getByText("ESSAI Député").first().isVisible(), `${a} : la question s'affiche directement`); await ctx.close(); }
/* 2. L'hémicycle : un élément par siège ; 3. rien ne saute quand les données arrivent tard, dans n'importe quel ordre. */
for (const [w, h] of [[390, 844], [412, 823], [1440, 900]]) for (const [nom, retards] of [["plan en dernier", { "deputes-groupes.json": 700, "hemicycle-plan.json": 1400, "scrutins-index.json": 300 }], ["scrutins en dernier", { "deputes-groupes.json": 900, "hemicycle-plan.json": 500, "scrutins-index.json": 1600 }]]) {
  const { ctx, page } = await ouvrir("/scrutins", { w, h, retards });
  const n = await page.getByTestId("hemicycle-dessin").first().evaluate(e => e.querySelectorAll("*").length);
  ok(n >= 577 && n <= 580, `${w} px, ${nom} : un élément par siège (${n} pour 577)`);
  const [d, qui] = await page.evaluate(() => [window.decalage, window.qui]);
  ok(d < 0.1, `${w} px, ${nom} : la page ne saute pas (décalage ${d.toFixed(3)}, seuil 0,1 ; ${qui.join(", ") || "aucun"})`);
  await ctx.close();
}
/* 4. Pendant la lecture, l'écran n'affirme pas que la composition manque ; absente pour de bon, il le dit sur ordinateur. */
{
  const { ctx, page } = await ouvrir("/scrutins", { w: 1440, h: 900, retards: { "deputes-groupes.json": 9000 }, enCours: true });
  const absente = page.getByText(/répartition des sièges n'est pas encore sur cet appareil/);
  ok(await page.getByText("Les votes de l'Assemblée").first().isVisible() && await absente.count() === 0, "pendant la lecture : aucune absence affirmée");
  await ctx.close();
}
await nav.close();
console.log(echecs ? `\n${echecs} ECHEC(S)` : "\nRESULTAT : l'Assemblée ne charge que ce qu'elle montre, et ne saute pas");
process.exit(echecs ? 1 : 0);
