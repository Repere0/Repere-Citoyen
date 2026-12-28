/* LES VOTES DE CHAQUE DÉPUTÉ, D'OÙ QU'ON L'OUVRE, ET LA LISTE EN UN GESTE (porteur, 25/12/2026).
 * Défaut mesuré : avec une commune choisie, la fiche de tout député élu ailleurs disait « Repère ne retrouve pas… dans le fichier des députés ».
 * Usage : node apps/mobile/tests/deputes-votes-web.mjs http://localhost:8811 [captures] */
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.argv[2] || "http://localhost:8811", CAP = process.argv[3];
let echecs = 0;
const ok = (c, t) => { console.log((c ? "ok    " : "ECHEC ") + t); if (!c) echecs++; };
const nav = await chromium.launch();
const ouvrir = async commune => {
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block", timezoneId: "Europe/Paris" });
  await ctx.addInitScript(c => { localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "sombre", animationsReduites: true, alertes: [] })); if (c) localStorage.setItem("repere.departement", JSON.stringify(c)); }, commune);
  return { ctx, page: await ctx.newPage() };
};
const { ctx, page } = await ouvrir({ d: "77", c: "77288" });
await page.goto(BASE + "/", { waitUntil: "networkidle" });
const lire = f => page.evaluate(async u => (await fetch(u)).json(), `/data/${f}`);
const table = Object.entries((await lire("deputes.json")).deputes), cat = await lire("scrutins.json"), pos = {};
/* Les deux cas signalés, puis un député sur quarante : métropole, Corse, outre-mer et étranger compris selon le fichier. */
const panel = [...table.filter(([, d]) => /^(Abomangoli|Bernalicis)$/.test(d.nom)), ...table.filter((_, i) => i % 40 === 7)];
ok(panel.length >= 12, `${panel.length} députés au panel`);
for (const [cle, d] of panel) {
  const dep = cle.split("-")[0], nom = `${d.prenom} ${d.nom}`; pos[dep] ??= (await lire(`scrutins/${dep}.json`)).positions;
  const n = cat.scrutins.filter(s => pos[dep][s.n]?.[d.acteurRef]).length;
  await page.goto(BASE + "/elu?" + new URLSearchParams({ nom, echelon: "france", role: "Député", niveau: "Assemblée nationale" }), { waitUntil: "networkidle" });
  const bloc = page.getByTestId("votes-depute"); await bloc.waitFor({ timeout: 15000 }); await page.waitForTimeout(400);
  const t = await bloc.innerText(), cartes = await bloc.getByText("Comprendre ce vote").count();
  ok(!/ne retrouve pas|pu être associés/.test(await page.locator("body").innerText()) && cartes === Math.min(3, n) && (n > 0 || /Aucun vote nominatif n'est disponible/.test(t)), `${cle} ${nom} : ${n} vote(s) publié(s), ${cartes} carte(s)`);
  if (CAP && panel.indexOf(panel.find(x => x[0] === cle)) < 2) await page.screenshot({ path: `${CAP}/depute-${cle}.png` });
}
/* CHRONOLOGIE MÊLÉE (porteur, 25/12/2026) : votes et questions écrites, trois faits au plus, du plus récent au plus ancien ; aucune ligne « Dernier vote ». */
{ const [cle, d] = table.find(([c, x]) => { const dep = c.split("-")[0]; return pos[dep] && cat.scrutins.filter(s => pos[dep][s.n]?.[x.acteurRef]).length >= 3; }), nom = `${d.prenom} ${d.nom}`, dernier = cat.scrutins.map(s => s.d).sort().at(-1);
  const q = (i, jour) => ({ uid: `QANR5L17QE${i}`, n: String(i), d: jour, ministere: "Transports", analyse: `ESSAI sujet ${i}`, rep: i % 2 === 0 });
  await ctx.route("**/data/questions-recentes/*.json", r => r.fulfill({ json: { v: 1, source: {}, deputes: { [d.acteurRef]: [q(4, "2099-01-01"), q(3, dernier), q(2, "2020-02-02"), q(1, "2020-01-01")] } } }));
  await page.goto(BASE + "/elu?" + new URLSearchParams({ nom, echelon: "france", role: "Député", niveau: "Assemblée nationale" }), { waitUntil: "networkidle" });
  const bloc = page.getByTestId("votes-depute"); await bloc.getByTestId("carte-question").first().waitFor({ timeout: 15000 });
  const t = await bloc.innerText(), votes = await bloc.getByText("Comprendre ce vote").count(), qs = await bloc.getByTestId("carte-question").allInnerTexts();
  ok(votes + qs.length === 3 && /ESSAI sujet 3/.test(qs[0]) && !/sujet 4/.test(t), `${cle} : trois faits mêlés (${votes} votes, ${qs.length} questions), rien de daté du futur`);
  ok(t.indexOf("Comprendre ce vote") < t.indexOf("ESSAI sujet 3") && !/Dernier vote/i.test(t) && !/\b\d+ (votes|questions)\b/i.test(t), `${cle} : du plus récent au plus ancien, ni « Dernier vote » ni compte`);
  const total = cat.scrutins.filter(s => pos[cle.split("-")[0]][s.n]?.[d.acteurRef]).length;
  if (total > votes) { await bloc.getByText("Voir tous ses votes publiés").click(); ok(await bloc.getByText("Comprendre ce vote").count() === total, `${cle} : tous ses votes se déplient sur place`); }
  if (CAP) await page.screenshot({ path: `${CAP}/depute-mele.png` }); await ctx.unroute("**/data/questions-recentes/*.json"); }
/* Le fil d'Ariane, puis « Tous les députés » depuis le Parlement, en un geste. */
await page.getByTestId("fil-ariane").getByRole("link", { name: "Aller à : Députés" }).click(); await page.waitForTimeout(1200);
ok(await page.getByRole("tab", { name: "Députés", exact: true }).getAttribute("aria-selected") === "true", "fil d'Ariane : « Députés » ouvre la liste filtrée");
/* Table des groupes servie par le test : le lien ne dépend pas d'elle, l'hémicycle si. */
await ctx.route("**/data/deputes-groupes.json", r => r.fulfill({ json: { source: { producteur: "Essai", licence: "Licence Ouverte 2.0", url: "https://exemple.invalid" }, genere_le: "2026-12-25", groupes: Object.fromEntries(table.map(([, d], i) => [d.acteurRef, { groupe: i % 2 ? "GDR" : "EPR", nom: `${d.prenom} ${d.nom}` }])) } }));
await page.evaluate(async () => { for (const d of await indexedDB.databases()) await new Promise(r => { const q = indexedDB.deleteDatabase(d.name); q.onsuccess = q.onerror = q.onblocked = r; }); });
await page.goto(BASE + "/scrutins", { waitUntil: "networkidle" }); await page.waitForTimeout(1500); { const g = page.getByRole("button", { name: /^Les \d+ groupes\. Voir plus/ }); if (await g.count()) { await g.first().click(); await page.waitForTimeout(300); } } await page.getByTestId("tous-les-deputes").first().waitFor({ timeout: 15000 });
await page.getByTestId("tous-les-deputes").first().click(); await page.waitForTimeout(1500);
ok(new RegExp(`${table.length} élus affichés`).test(await page.locator("body").innerText()), `Parlement : « Tous les députés » en un geste, ${table.length} affichés`);
await ctx.close();
{ const { ctx, page } = await ouvrir(null); await page.goto(BASE + "/elus?f=deputes", { waitUntil: "networkidle" }); await page.waitForTimeout(1500);
  await page.getByRole("button", { name: /, .*,/ }).first().click(); await page.getByTestId("votes-depute").waitFor({ timeout: 15000 }).then(() => ok(true, "sans commune choisie : la fiche de l'annuaire montre aussi les votes"), () => ok(false, "sans commune choisie : pas de votes sur la fiche")); await ctx.close(); }
/* 25/12/2026 : un lien partagé vers /elu, reçu sans commune choisie, montre le député, jamais « Aucune commune n'est choisie ». */
{ const { ctx, page } = await ouvrir(null), [, d] = table[7], nom = `${d.prenom} ${d.nom}`;
  await page.goto(BASE + "/elu?" + new URLSearchParams({ nom, echelon: "france", role: "Député", niveau: "Assemblée nationale" }), { waitUntil: "networkidle" }); await page.waitForTimeout(1500);
  const t = await page.locator("body").innerText(); ok(await page.getByTestId("votes-depute").count() === 1 && t.includes(nom) && !/Aucune commune n'est choisie/.test(t), `lien direct sans commune : la fiche de ${nom} s'ouvre`); await ctx.close(); }
await nav.close(); console.log(echecs ? `${echecs} échec(s)` : "députés : zéro échec"); process.exit(echecs ? 1 : 0);
