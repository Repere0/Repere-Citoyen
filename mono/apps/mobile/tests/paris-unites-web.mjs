/* PARIS EN 17 UNITÉS (porteur, 24/12/2026, ADR 0036). Fichiers d'essai, montants lus à la source.
 * Le lien « #paris-11 » ouvre Paris sur le 11e, sans que l'adresse demandée au serveur le dise ; Paris Centre réunit quatre arrondissements ;
 * le budget dit son année, qu'elle est passée, et la licence ; fichier du budget absent : « Données non publiées », jamais un zéro.
 * Usage : node apps/mobile/tests/paris-unites-web.mjs http://localhost:8811 [captures] */
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.argv[2] || "http://localhost:8811", CAP = process.argv[3];
let echecs = 0; const dire = (ok, t) => { console.log((ok ? "ok    " : "ECHEC ") + t); if (!ok) echecs++; };
const U = [1, ...Array.from({ length: 16 }, (_, i) => i + 5)], S = { producteur: "Producteur ESSAI", licence: "Licence Ouverte 2.0", url: "https://exemple.invalid/x", releve_le: "2026-12-24" };
const arrs = f => Object.fromEntries(Array.from({ length: 20 }, (_, i) => [i + 1, f(i + 1)]));
const PARIS = { v: 1, genere_le: "2026-12-24", circonscriptions: { source: S, methode: "Calcul Repère : essai.", par_arrondissement: arrs(a => (a <= 4 ? ["75-1", "75-5"] : ["75-6"])) },
  maires: { source: S, par_arrondissement: arrs(a => ({ maire: `Essai MAIRE${a}`, fonction: "Maire d'arrondissement", debut: null })) },
  conseils: { source: S, methode: "Rapprochement fait par Repère : essai.", par_unite: Object.fromEntries(U.map(u => [u, [{ nom: "Anne ESSAI", fonction: "Maire d'arrondissement" }, { nom: "Bea ESSAI", conseil_de_paris: true }]])) } };
const BUDGET = { v: 1, exercice: 2023, source: { ...S, producteur: "Ville de Paris", licence: "ODbL", licence_url: "https://opendatacommons.org/licenses/odbl/1-0/" }, unites: Object.fromEntries(U.map(u => [u, { fonctionnement: 8339879, investissement: 375890, total: 8715769 }])) };
const nav = await chromium.launch();
for (const [vue, W, budget] of [["téléphone", 390, true], ["ordinateur", 1440, true], ["budget absent", 390, false]]) {
  const ctx = await nav.newContext({ viewport: { width: W, height: 900 }, serviceWorkers: "block", timezoneId: "Europe/Paris" });
  await ctx.addInitScript(() => localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "clair", alertes: [], animationsReduites: true })));
  await ctx.route("**/data/empreintes.json", r => r.fulfill({ status: 404, body: "" }));
  await ctx.route("**/data/paris-arrondissements.json*", r => r.fulfill({ json: PARIS }));
  await ctx.route("**/data/paris-budgets.json*", r => (budget ? r.fulfill({ json: BUDGET }) : r.fulfill({ status: 404, body: "" })));
  const p = await ctx.newPage(), demandes = [], erreurs = []; p.on("request", r => demandes.push(r.url())); p.on("pageerror", e => erreurs.push(e.message));
  await p.goto(BASE + "/chez-vous#paris-11", { waitUntil: "networkidle" });
  const carte = p.getByTestId("arrondissement-paris"); await p.getByTestId("unite-nom").waitFor({ timeout: 20000 });
  dire(await p.getByTestId("unite-nom").innerText() === "Paris 11e", `${vue} : « #paris-11 » ouvre le 11e`);
  dire(await carte.getByRole("radio").count() === 18, `${vue} : tout Paris et 17 unités`);
  const t = (await p.getByTestId("unite-budget").innerText()).replace(/[\u00a0\u202f]/g, " ");
  if (!budget) { dire(/Données non publiées pour cet arrondissement/.test(t) && !/\d €/.test(t), "budget absent : la phrase standard, aucun montant"); await ctx.close(); continue; }
  dire(/BUDGET VOTÉ 2023/i.test(t) && /8 715 769 €/.test(t) && /données 2023/.test(t) && /pas le budget actuel/.test(t), `${vue} : montant, année réelle, « pas le budget actuel »`);
  dire(/Source : Ville de Paris — Open Data Paris — ODbL — 2023/.test(t), `${vue} : l'attribution ODbL est visible`);
  dire(/Délibérations : données non publiées/.test(await p.getByTestId("unite-deliberations").innerText()), `${vue} : délibérations dites non publiées`);
  await p.getByRole("button", { name: /^Le conseil d'arrondissement/ }).click();
  dire(/Bea Essai\n.*siège aussi au Conseil de Paris/.test(await p.getByTestId("unite-conseil").innerText()), `${vue} : le conseil, et qui siège aussi au Conseil de Paris`);
  if (CAP) await carte.screenshot({ path: `${CAP}/paris-${W}.png` });
  await carte.getByRole("radio", { name: /^Paris Centre/ }).click();
  dire(/partagé entre 2 circonscriptions/.test(await carte.innerText()) && await p.getByTestId("unite-nom").innerText() === "Paris Centre", `${vue} : Paris Centre réunit les circonscriptions des quatre arrondissements`);
  /* 25/12/2026 : le nom d'un fichier de l'application porte une empreinte hexadécimale (/_expo/, /assets/), qui peut contenir « 751xx » par hasard.
     Fixée à la construction, elle ne dit rien du lecteur : seules les autres adresses sont jugées, et la fautive est nommée. */
  const dites = demandes.filter(x => !/^\/(_expo|assets)\//.test(new URL(x).pathname) && /paris-11|paris-centre|751\d\d/.test(x));
  dire(!dites.length, `${vue} : aucune adresse demandée ne dit l'arrondissement ${dites[0] || ""}`);
  dire(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${vue} : aucun débordement`); dire(!erreurs.length, `${vue} : aucune erreur JavaScript ${erreurs[0] || ""}`);
  await ctx.close();
}
await nav.close(); console.log(echecs ? `${echecs} échec(s)` : "Paris en 17 unités : zéro échec"); process.exit(echecs ? 1 : 0);
