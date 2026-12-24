/* LES QUESTIONS ÉCRITES SUR LA FICHE D'UN DÉPUTÉ (porteur, 15/12/2026, phase 1.1 du V8). Écrit AVANT l'écran.
 * L'index servi sort du vrai script de collecte, lancé sur l'échantillon de l'Assemblée (le conteneur ne la joint pas).
 * Les identifiants fictifs de l'échantillon sont remplacés par ceux de deux députés réels de data/deputes.json, pour
 * que la fiche les trouve : PA900003 (4 questions) devient Arnaud Saint-Martin ; Sylvain Maillard n'en a aucune.
 * Propriétés : l'accordéon est fermé et l'index n'est PAS demandé avant son ouverture ; ouvert, il liste les seules
 * questions de ce député, chacune avec sa date en toutes lettres, son ministère et son lien officiel ; sans question,
 * une phrase vraie. Mobile 390 x 844 et ordinateur 1440 x 900.
 * Usage : node apps/mobile/tests/questions-depute-web.mjs http://localhost:8811 [dossier-captures] */
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
const CAPTURES = process.argv[3];
let echecs = 0;
const verifier = (ok, t) => { console.log((ok ? "ok    " : "ECHEC ") + t); if (!ok) echecs++; };

const RACINE = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../../..");
const SORTIE = fs.mkdtempSync(path.join(os.tmpdir(), "qed-web-"));
execFileSync("node", [path.join(RACINE, "scripts/collecte-questions-ecrites.mjs"), SORTIE,
  path.join(RACINE, "tests/fixtures/questions-ecrites/json"), path.join(RACINE, "tests/fixtures/questions-ecrites/acteur")], { stdio: "pipe" });
const index = JSON.parse(fs.readFileSync(path.join(SORTIE, "questions-ecrites-index.json"), "utf8"));
const deputes = JSON.parse(fs.readFileSync(path.join(RACINE, "data/deputes.json"), "utf8")).deputes;
const REF = Object.values(deputes).find(d => d.prenom === "Arnaud" && d.nom === "Saint-Martin")?.acteurRef;
verifier(!!REF, `Arnaud Saint-Martin a un identifiant dans data/deputes.json (${REF})`);
const texte = JSON.stringify(index).replaceAll("PA900003", REF);
const attendues = JSON.parse(texte).questions.filter(q => q.auteur && q.auteur.ref === REF);
verifier(attendues.length === 4, `l'index de l'échantillon porte 4 questions pour lui (${attendues.length})`);

const fiche = (nom) => BASE + "/elu?" + new URLSearchParams({ nom, role: "Député", echelon: "france", niveau: "Parlement", institution: "Assemblée nationale" });

const nav = await chromium.launch();
for (const [vue, taille] of [["mobile", { width: 390, height: 844 }], ["ordinateur", { width: 1440, height: 900 }]]) {
  const ctx = await nav.newContext({ viewport: taille, serviceWorkers: "block" });
  await ctx.addInitScript(() => { localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" })); localStorage.setItem("repere.profil", JSON.stringify({ prenom: "Test", prenomRepondu: true, mode: "clair", animationsReduites: true })); });
  await ctx.route(/\/data\/empreintes\.json/, r => r.fulfill({ status: 404, body: "" }));
  let demandes = 0;
  await ctx.route(/\/data\/questions-ecrites-index\.json/, r => { demandes++; return r.fulfill({ status: 200, contentType: "application/json", body: texte }); });
  const page = await ctx.newPage();
  const erreurs = []; page.on("pageerror", e => erreurs.push(e.message));

  await page.goto(fiche("Arnaud Saint-Martin"), { waitUntil: "networkidle" }); await page.waitForTimeout(1500);
  const bouton = page.getByRole("button", { name: /^Questions écrites au Gouvernement/ });
  verifier(await bouton.count() === 1, `${vue} : la fiche du député a une section « Questions écrites au Gouvernement »`);
  verifier(demandes === 0 && await page.getByTestId("questions-depute").count() === 0, `${vue} : fermée, l'index n'est pas demandé (${demandes} demande)`);
  if (!await bouton.count()) { await ctx.close(); continue; }
  await bouton.click(); await page.waitForTimeout(1200);
  const items = page.getByTestId("question-depute");
  verifier(await items.count() === 3, `${vue} : ouverte, ses 3 dernières questions et seulement elles (${await items.count()})`);
  const textes = await items.allInnerTexts();
  const analyses = attendues.map(q => q.analyse).filter(Boolean);
  verifier(textes.every(t => analyses.some(a => t.includes(a))), `${vue} : chaque ligne est une de ses questions (aucune d'un autre député)`);
  verifier(textes.every(t => /\d{1,2}(er)? \p{L}+ 20\d\d/u.test(t) && !/20\d\d-\d\d-\d\d/.test(t)), `${vue} : dates en toutes lettres`);
  verifier(await page.getByTestId("questions-depute").getByRole("link", { name: /La question n° .*site externe/ }).count() === 3, `${vue} : chaque question renvoie à son texte officiel`);
  verifier(/Source : Assemblée nationale/.test(await page.getByTestId("questions-depute").innerText()), `${vue} : la source est écrite`);
  const bloc = await page.getByTestId("questions-depute").innerText();
  verifier(!/\d+ questions?/.test(bloc) && /Toutes les questions écrites/.test(bloc), `${vue} : aucun nombre de questions, un lien vers toutes`);
  if (CAPTURES) { await page.getByTestId("questions-depute").scrollIntoViewIfNeeded(); await page.screenshot({ path: `${CAPTURES}/questions-depute-${vue}.png` }); }

  await page.goto(fiche("Sylvain Maillard"), { waitUntil: "networkidle" }); await page.waitForTimeout(1500);
  await page.getByRole("button", { name: /^Questions écrites au Gouvernement/ }).click(); await page.waitForTimeout(1200);
  verifier(await page.getByTestId("question-depute").count() === 0 && /Aucune question écrite/.test(await page.getByTestId("questions-depute-aucune").innerText()),
    `${vue} : un député sans question : une phrase vraie, aucune ligne inventée`);
  verifier(erreurs.length === 0, `${vue} : aucune erreur JavaScript ${erreurs[0] || ""}`);
  await ctx.close();
}
/* Un index publié AVANT ce changement (sans identifiant d'auteur) : on ne peut pas savoir qui a posé quoi.
 * Dire « aucune question » serait faux : une phrase vraie, et aucune ligne. */
{
  const ancien = JSON.parse(texte); for (const q of ancien.questions) delete q.auteur.ref;
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
  await ctx.addInitScript(() => { localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" })); localStorage.setItem("repere.profil", JSON.stringify({ prenom: "Test", prenomRepondu: true, animationsReduites: true })); });
  await ctx.route(/\/data\/empreintes\.json/, r => r.fulfill({ status: 404, body: "" }));
  await ctx.route(/\/data\/questions-ecrites-index\.json/, r => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(ancien) }));
  const page = await ctx.newPage();
  await page.goto(fiche("Arnaud Saint-Martin"), { waitUntil: "networkidle" }); await page.waitForTimeout(1500);
  await page.getByRole("button", { name: /^Questions écrites au Gouvernement/ }).click(); await page.waitForTimeout(1200);
  const corps = await page.locator("body").innerText();
  verifier(!/Aucune question écrite/.test(corps) && await page.getByTestId("questions-depute-non-reliees").count() === 1,
    "index sans identifiant d'auteur : pas de « aucune question » (faux), une phrase qui dit pourquoi");
  await ctx.close();
}
await nav.close();
console.log(echecs ? `questions du député : ${echecs} échec(s)` : "questions du député : zéro échec");
process.exit(echecs ? 1 : 0);
