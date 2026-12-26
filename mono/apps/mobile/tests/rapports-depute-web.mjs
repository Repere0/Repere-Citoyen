/* LES RAPPORTS D'UN DÉPUTÉ SUR SA FICHE (26/12/2026). Fichier d'ESSAI injecté, jamais publié. Demandé à l'ouverture de l'accordéon seulement, trois
 * d'abord, aucun total ; fichier absent et député sans rapport : une phrase vraie. Usage : node apps/mobile/tests/rapports-depute-web.mjs http://localhost:8811 */
import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811", CAP = process.argv[3];
let echecs = 0;
const verifier = (ok, t) => { console.log((ok ? "ok    " : "ECHEC ") + t); if (!ok) echecs++; };
const { deputes } = await (await fetch(BASE + "/data/deputes.json")).json();
const [dep, d] = Object.entries(deputes).find(([c]) => c.startsWith("77")) || Object.entries(deputes)[0], autre = Object.values(deputes).find(x => x.acteurRef !== d.acteurRef);
const jour = new Intl.DateTimeFormat("fr-CA", { timeZone: "Europe/Paris" }).format(new Date());
const r = (k, x = {}) => ({ uid: "RAPPANR5L17B000" + k, nature: "Rapport", date: `2026-0${k}-10`, titre: `ESSAI rapport numéro ${k} sur une proposition de loi`, organe: "Commission des finances", rapporteurs: [d.acteurRef], document: k % 2 === 0, url: "https://www.assemblee-nationale.fr/dyn/17/dossiers/DLR5L17N5000" + k, ...x });
const F = l => ({ v: 1, genere_le: jour, source: { producteur: "Assemblée nationale (ESSAI)", licence: "Licence Ouverte 2.0", releve_le: jour }, rapports: l });
const nav = await chromium.launch();
async function ouvrir(reponse, lien = "/annuaire-fiche") {
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" }), demandes = [], erreurs = [];
  await ctx.route("**/data/rapports-deputes.json", x => { demandes.push(x.request().url()); return reponse ? x.fulfill({ json: reponse }) : x.fulfill({ status: 404, body: "" }); });
  await ctx.addInitScript(() => localStorage.setItem("repere.profil", JSON.stringify({ prenom: "Test", prenomRepondu: true, animationsReduites: true })));
  const page = await ctx.newPage(); page.on("pageerror", e => erreurs.push(String(e)));
  await page.goto(`${BASE}${lien}?${new URLSearchParams({ ref: d.acteurRef, nom: `${d.prenom} ${d.nom}`, dep: dep.split("-")[0], fonction: "Député", lieu: "Essai" })}`, { waitUntil: "networkidle" });
  const b = page.getByRole("button", { name: /Rapports de commission/ }).first(); await b.waitFor({ timeout: 20000 });
  const avant = demandes.length; await b.click(); await page.waitForTimeout(900);
  return { ctx, page, demandes, avant, erreurs };
}
{
  const { ctx, page, demandes, avant, erreurs } = await ouvrir(F([r(5), r(4), r(9, { rapporteurs: [autre.acteurRef] }), r(3), r(2)]));
  verifier(avant === 0 && demandes.length === 1, `le fichier n'est demandé qu'à l'ouverture (${avant} puis ${demandes.length})`);
  verifier(!/\?|PA\d/.test(demandes[0] || "?"), "l'adresse ne dit pas quel député est lu");
  const bloc = page.getByTestId("rapports-depute"), n = () => page.getByTestId("rapport-depute").count();
  verifier(await n() === 3 && !/numéro 9/.test(await bloc.innerText()), "trois rapports d'abord, jamais celui d'un autre");
  verifier(/Rapport · déposé le 10 mai 2026 · Commission des finances/.test(await bloc.innerText()), "nature, date en toutes lettres, commission");
  verifier(!/\b\d+ rapports?\b/.test(await bloc.innerText()), "aucun nombre de rapports");
  if (CAP) { await bloc.scrollIntoViewIfNeeded(); await page.screenshot({ path: `${CAP}/rapports-depute.png` }); }
  await page.getByRole("button", { name: "Voir ses rapports précédents" }).click(); verifier(await n() === 4, "les précédents se déplient");
  verifier(erreurs.length === 0, `aucune erreur (${erreurs.join(" | ")})`); await ctx.close();
}
{ const { ctx, page } = await ouvrir(F([r(9, { rapporteurs: [autre.acteurRef] })])); verifier(/Aucun rapport .* cela ne dit rien du reste de leur travail/s.test(await page.getByTestId("rapports-depute").innerText()), "sans rapport : une phrase vraie"); await ctx.close(); }
{ const { ctx, page } = await ouvrir(null); verifier(await page.getByTestId("rapports-depute-absents").count() === 1, "fichier absent : dit, sans liste vide"); await ctx.close(); }
await nav.close();
console.log(echecs ? `${echecs} ÉCHEC(S)` : "rapports d'un député : zéro échec"); process.exit(echecs ? 1 : 0);
