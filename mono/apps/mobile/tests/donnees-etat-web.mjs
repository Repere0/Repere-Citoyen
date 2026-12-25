/* LA COUVERTURE DES DONNÉES, PAR COMMUNE (porteur, 24/12/2026). Fichier d'essai : une commune complète, une partielle, une en anomalie.
 * Rien n'est masqué ; l'ordre est alphabétique, jamais par statut ; les filtres se combinent et n'atteignent pas l'adresse ; trois semaines plus
 * loin, le statut est refait ; fichier absent : une phrase. Usage : node apps/mobile/tests/donnees-etat-web.mjs http://localhost:8811 [captures] */
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.argv[2] || "http://localhost:8811", CAP = process.argv[3];
let echecs = 0; const dire = (ok, t) => { console.log((ok ? "ok    " : "ECHEC ") + t); if (!ok) echecs++; };
const u = (nom, plus = {}) => ({ nom, maire: 1, exercices: [2023, 2024, 2025], projets: 3, delib: null, ...plus });
const F = { v: 1, genere_le: "2026-12-24", exercice: 2025, paris: { 1: { nom: "Paris Centre", maire: 1, conseil: 23, budget: 2023 }, 11: { nom: "Paris 11e", maire: 1, conseil: 33, budget: 2023 } }, departements: {
  75: { 75056: u("Paris") },
  77: { 77001: u("Zone ESSAI", { delib: { n: 30, de: "2020-01-01", a: "2026-09-10", ecart: 90 } }), 77002: u("Absente ESSAI", { maire: 0, exercices: [] }), ...Object.fromEntries(Array.from({ length: 39 }, (_, i) => [`771${i + 10}`, u(`Commune ${String(i).padStart(2, "0")} ESSAI`)])) },
  95: { 95001: u("Voisine ESSAI", { projets: 0 }) } } };
const nav = await chromium.launch();
for (const [vue, W, jour, present] of [["téléphone", 360, "2026-12-24", true], ["ordinateur", 1280, "2027-01-20", true], ["fichier absent", 390, "2026-12-24", false]]) {
  const ctx = await nav.newContext({ viewport: { width: W, height: 844 }, serviceWorkers: "block", timezoneId: "Europe/Paris" });
  await ctx.clock.setFixedTime(new Date(`${jour}T10:00:00+01:00`));
  await ctx.addInitScript(() => localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "clair", alertes: [], animationsReduites: true })));
  await ctx.route("**/data/couverture-idf.json*", r => (present ? r.fulfill({ json: F }) : r.fulfill({ status: 404, body: "" })));
  const p = await ctx.newPage(), demandes = [], erreurs = []; p.on("request", r => demandes.push(r.url())); p.on("pageerror", e => erreurs.push(e.message));
  await p.goto(BASE + "/donnees-etat", { waitUntil: "networkidle" });
  if (!present) { dire(await p.getByText("Le tableau n'est pas arrivé").isVisible() && !(await p.getByTestId("couverture-commune").count()), "fichier absent : une phrase, aucune forme vide"); await ctx.close(); continue; }
  const lignes = p.getByTestId("couverture-commune"); await lignes.first().waitFor({ timeout: 20000 });
  const compte = async () => (await p.getByTestId("couverture-compte").innerText()).replace(/\s+/g, " ");
  dire(/^45 lignes/.test(await compte()) && await lignes.count() === 30, `${vue} : 43 communes et 2 unités de Paris annoncées, 30 d'abord`);
  await p.getByTestId("couverture-suite").click(); dire(await lignes.count() === 45, `${vue} : la suite se montre, rien n'est masqué`);
  const noms = (await lignes.allInnerTexts()).map(t => t.split("\n")[0]);
  dire(noms.slice(0, 4).join() === "Paris (75),Paris Centre,Paris 11e,Absente ESSAI (77)" && noms[43].startsWith("Zone") && noms[44] === "Voisine ESSAI (95)", `${vue} : par département, puis alphabétique`);
  const zone = lignes.filter({ hasText: "Zone ESSAI" }), attendu = jour === "2026-12-24" ? /Couverture complète/ : /Couverture partielle/;
  dire(attendu.test(await zone.innerText()), `${vue}, le ${jour} : statut refait à la date du jour (${(await zone.innerText()).split("\n")[1]})`);
  await zone.focus(); await p.keyboard.press("Enter");
  dire(/30 décisions, du 1er janvier 2020 au 10 septembre 2026/.test(await p.getByTestId("couverture-detail").innerText()), `${vue} : au clavier, le détail donne le contenu et ses dates`);
  if (CAP) await p.screenshot({ path: `${CAP}/couverture-${W}.png`, fullPage: false });
  await p.getByRole("button", { name: "Source en anomalie", exact: true }).click(); dire(/^1 ligne,/.test(await compte()), `${vue} : filtre « anomalie », une commune`);
  await p.getByRole("button", { name: "Département 95", exact: true }).click(); dire(/Aucune ligne/.test(await compte()), `${vue} : filtres combinés, le vide est dit`);
  await p.getByRole("button", { name: "Toutes les couvertures" }).click(); await p.getByRole("button", { name: "Tous les départements" }).click();
  await p.getByLabel("Chercher une commune dans le tableau").fill("voisine"); dire(/^1 ligne,/.test(await compte()), `${vue} : recherche par nom`);
  await p.getByLabel("Chercher une commune dans le tableau").fill(""); await p.getByRole("button", { name: "Arrondissements de Paris" }).click();
  dire(/^2 lignes/.test(await compte()) && /Ville de Paris — Open Data Paris — ODbL — 2023/.test(await p.getByTestId("couverture-odbl").innerText()) && await p.getByTestId("couverture-famille").count() === 3, `${vue} : filtre « Arrondissements de Paris », trois familles, mention ODbL`);
  dire(!demandes.some(x => /voisine|zone|7700|95001/i.test(x)) && !/voisine|95/i.test(p.url()), `${vue} : aucune adresse ne porte une commune ni un filtre`);
  dire(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${vue} : aucun débordement à ${W} px`); dire(!erreurs.length, `${vue} : aucune erreur JavaScript ${erreurs[0] || ""}`);
  await ctx.close();
}
/* 25/12/2026 (porteur) : « concevoir pour le pire état ». Melun, tout vide, puis tout publié : la commune choisie d'abord, en trois mots, sans note d'ensemble. */
for (const [cas, melun, attendu] of [["tout manque", u("Melun", { maire: 0, exercices: [], projets: null }), ["Non disponible", "Non disponible", "Non disponible", "Non disponible"]],
  ["presque tout", u("Melun", { exercices: [2024, 2025] }), ["Disponible", "Partiel", "Disponible", "Non disponible"]]]) {
  const ctx = await nav.newContext({ viewport: { width: 360, height: 844 }, serviceWorkers: "block", timezoneId: "Europe/Paris" });
  await ctx.clock.setFixedTime(new Date("2026-12-24T10:00:00+01:00"));
  await ctx.addInitScript(() => { localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "clair", alertes: [], animationsReduites: true })); localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288", v: "77288" })); });
  await ctx.route("**/data/couverture-idf.json*", r => r.fulfill({ json: { ...F, departements: { ...F.departements, 77: { ...F.departements[77], 77288: melun } } } }));
  const p = await ctx.newPage(); await p.goto(BASE + "/donnees-etat", { waitUntil: "networkidle" });
  const bloc = p.getByTestId("etat-commune"); await bloc.waitFor({ timeout: 20000 });
  const etats = (await p.getByTestId("etat-famille").allInnerTexts()).map(t => t.split("\n")[1]), texte = await p.locator("body").innerText();
  dire(JSON.stringify(etats) === JSON.stringify(attendu), `${cas} : ${etats.join(", ")}`);
  dire(/État des données pour Melun/i.test(texte) && /Cela ne dit rien de l'activité de la commune/.test(texte) && !/%|score|santé/i.test(await bloc.innerText()), `${cas} : ni score, ni jugement sur la commune`);
  if (CAP) await p.screenshot({ path: `${CAP}/etat-${cas.replace(/ /g, "-")}.png` });
  await ctx.close();
}
/* 25/12/2026 (porteur) : la dernière collecte réussie, visible au-delà de 24 h, en désynchronisation, et si le fichier manque. */
for (const [cas, rep, attendu] of [["récente", { collecte: "2026-12-24T01:00:00Z", statut: "ok" }, /24 décembre 2026 à 2 h 00\nRepère relit/], ["ancienne", { collecte: "2026-12-22T09:00:00Z", statut: "ok" }, /22 décembre 2026 à 10 h 00\nAucune collecte n'a réussi depuis plus de 24 heures/],
  ["désynchro", { collecte: "2026-12-24T01:00:00Z", statut: "desynchro" }, /Désynchronisation/], ["absente", null, /impossible à vérifier/]]) {
  const ctx = await nav.newContext({ viewport: { width: 360, height: 844 }, serviceWorkers: "block", timezoneId: "Europe/Paris" });
  await ctx.clock.setFixedTime(new Date("2026-12-24T10:00:00+01:00"));
  await ctx.addInitScript(() => localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "clair", alertes: [], animationsReduites: true })));
  await ctx.route("**/data/empreintes.json*", r => r.fulfill({ status: 404, body: "" }));
  await ctx.route("**/data/publication.json*", r => (rep ? r.fulfill({ json: rep }) : r.fulfill({ status: 404, body: "" })));
  const p = await ctx.newPage(); await p.goto(BASE + "/donnees-etat", { waitUntil: "networkidle" });
  const b = p.getByTestId("derniere-collecte"); await b.waitFor({ timeout: 20000 });
  dire(attendu.test(await b.innerText()), `collecte ${cas} : ${(await b.innerText()).split("\n")[0]}`);
  if (CAP) await p.screenshot({ path: `${CAP}/collecte-${cas}.png` });
  await ctx.close();
}
await nav.close(); console.log(echecs ? `${echecs} échec(s)` : "couverture des données : zéro échec"); process.exit(echecs ? 1 : 0);
