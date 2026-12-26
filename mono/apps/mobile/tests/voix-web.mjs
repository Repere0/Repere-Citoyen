// LA VOIX DE REPÈRE, LUE SUR L'ÉCRAN (01/12/2026, porteur : méga-bench UX v2, décision 8).
// Le correctif d'élision du 01/12 avait été cherché dans le code : « Voir la fiche de {nom} », écrit en clair dans le
// JSX, lui avait échappé. Ce contrôle lit le TEXTE AFFICHÉ (innerText des écrans visibles) de deux communes, dont une
// qui commence par une voyelle, sur les écrans principaux, et y cherche les fautes de voix déjà rencontrées :
//   - « de » ou « que » devant une voyelle (jamais devant un h : « de Hauts-de-France » est juste, h aspiré) ;
//   - un nom propre encore en capitales de la source (« Kadir MEBAREK ») ;
//   - « 1 décembre » au lieu de « 1er décembre » ;
//   - une autre formule de la date de publication que « Publication Repère du … ».
// Usage : node apps/mobile/tests/voix-web.mjs http://localhost:8811
import { createRequire } from "node:module";
import { passerBienvenue } from "./_premier-lancement.mjs";
const { chromium } = createRequire(import.meta.url)("playwright");

const BASE = process.argv[2] || "http://localhost:8811";
let echecs = 0;
const verifier = (ok, texte) => {
  console.log((ok ? "ok   " : "ECHEC") + " " + texte);
  if (!ok) { echecs++; if (process.env.GITHUB_ACTIONS) console.log(`::error title=voix (texte affiché)::${texte.replace(/\n/g, " ")}`); }
};

const MOIS = "janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre";
/* Sigles publiés tels quels (organismes, dispositifs) : ce ne sont pas des noms de personnes en capitales. */
const SIGLES = new Set(["OFGL", "DSIL", "DPV", "DETR", "DSID", "RNE", "INSEE", "ANTS", "UDI", "DGCL", "CAF", "URSSAF", "SNCF", "RATP", "TVA", "PLU", "PDF", "QAG", "LFI", "UDR", "LIOT", "GDR", "EPR"]);
/* Noms de personnes dont la particule ne s'élide pas : ils s'écrivent comme l'état civil, publié par le RNE ou le Sénat
   (02/12/2026 : « Guillaume de Almeida Chaves », revenu avec senateurs.json, faisait échouer la garde). */
const PARTICULES = ["de Almeida"];
const FAUTES = [
  { nom: "élision manquée (de, que devant une voyelle)", re: /(?<![\p{L}'’])(de|que|De|Que) (?=[AEIOUYÉÈÊËÎÏÔÛÙÂÀaeiouyéèêëîïôûùâà])[\p{L}-]+/gu },
  { nom: "nom propre en capitales de la source", re: /\b\p{Lu}[\p{Ll}-]+(?: \p{Lu}[\p{Ll}-]+)* \p{Lu}{3,}(?:-\p{Lu}{2,})*\b(?![\p{Ll}])/gu },
  { nom: "« 1 » au lieu de « 1er » devant un mois", re: new RegExp(`(?<![\\d])1 (?:${MOIS})\\b`, "giu") },
  { nom: "autre formule de la date de publication", re: /Données du \d|Données Repère publiées le/g },
];

const nav = await chromium.launch();
async function lire(page) {
  /* Le texte visible seulement : un écran caché de la pile n'est pas lu (innerText ignore display: none). */
  return page.evaluate(() => document.body.innerText);
}
for (const commune of ["Amponville", "Melun"]) {
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: "reduce", locale: "fr-FR" });
  const page = await ctx.newPage();
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  await passerBienvenue(page);
  if (!(await page.getByLabel(/Où habitez-vous/).isVisible().catch(() => false))) await page.getByRole("button", { name: "Chercher une commune" }).first().click();
  await page.getByLabel(/Où habitez-vous/).fill(commune);
  await page.waitForTimeout(900);
  await page.getByRole("button", { name: new RegExp("^" + commune + ",") }).first().click();
  await page.getByRole("button", { name: `Oui, retenir ${commune}` }).click();
  await page.waitForTimeout(800);
  const lus = [];
  lus.push(["Aujourd'hui", await lire(page)]);
  for (const onglet of ["Qui décide", "Budget", "Calendrier", "Démarches"]) {
    await page.getByRole("tab", { name: new RegExp(onglet, "i") }).first().click();
    await page.waitForTimeout(2200);
    lus.push([onglet, await lire(page)]);
  }
  /* Le vote du député : par le geste du lecteur, depuis l'accueil. */
  await page.getByRole("tab", { name: /Aujourd'hui/ }).first().click();
  await page.waitForTimeout(1200);
  const vote = page.getByRole("button", { name: /Comprendre ce vote/ });
  if (await vote.count()) { await vote.first().click(); await page.waitForTimeout(2500); lus.push(["vote", await lire(page)]); }
  for (const chemin of ["repere-du-jour", "elus", "presidentielle-2027", "sources", "confidentialite", "reglages"]) {
    await page.goto(BASE + "/" + chemin, { waitUntil: "networkidle" });
    await page.waitForTimeout(1800);
    lus.push([chemin, await lire(page)]);
  }
  verifier(lus.length >= 10, `${commune} : ${lus.length} écrans lus`);
  for (const f of FAUTES) {
    const trouves = [];
    for (const [ecran, texte] of lus) for (const m of texte.matchAll(f.re)) if (!SIGLES.has(m[0].split(" ").pop().split("-")[0]) && !PARTICULES.includes(m[0])) trouves.push(`${ecran} : « ${texte.slice(Math.max(0, m.index - 25), m.index + m[0].length + 10).replace(/\s+/g, " ")} »`);
    verifier(trouves.length === 0, `${commune} · ${f.nom} : ${trouves.length ? [...new Set(trouves)].slice(0, 6).join(" | ") : "aucune"}`);
  }
  await ctx.close();
}
await nav.close();
console.log(echecs === 0 ? "voix : zéro échec" : `voix : ${echecs} échec(s)`);
process.exit(echecs === 0 ? 0 : 1);
