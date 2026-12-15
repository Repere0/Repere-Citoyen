/* AMENDEMENTS DES DÉPUTÉS (porteur, 15/12/2026, phase 1.2 du V8).
 * Lit l'archive « Amendements » de la 17e législature (dépilée par outils/collecte.py) et publie :
 *   amendements-index.json      la source, le total lu, la liste des départements publiés ;
 *   amendements/DD.json         pour chaque député du département : son total d'amendements déposés et les
 *                               RECENTS plus récents (date, texte, article, sort écrit, objet, lien officiel).
 * Découpage par département (invariant 2) : l'adresse demandée ne dit pas quel député est consulté.
 * Aucun taux ni score : le sort reste écrit amendement par amendement (invariants 3 et 6).
 * Usage : node scripts/collecte-amendements.mjs <sortie> <archive dépilée> <acteurs AMO30> <deputes.json> [--minimum N]
 * Sous le minimum (1 par défaut), il échoue SANS rien écrire : la publication garde le relevé de la veille. */
import fs from "node:fs";
import path from "node:path";
import { lireActeursAN } from "./questions-an.mjs";
import { lireAmendements } from "./amendements-an.mjs";

const [SORTIE, ENTREE, ACTEURS, DEPUTES] = process.argv.slice(2, 6);
const iMin = process.argv.indexOf("--minimum");
const MINIMUM = iMin > 0 ? Number(process.argv[iMin + 1]) : 1;
const RECENTS = 20;
if (!SORTIE || !ENTREE || !ACTEURS || !DEPUTES) { console.error("usage : collecte-amendements.mjs <sortie> <archive> <acteurs> <deputes.json> [--minimum N]"); process.exit(2); }

const debut = Date.now();
const { amendements, illisibles } = lireAmendements(ENTREE, lireActeursAN(ACTEURS));
if (amendements.length < MINIMUM) {
  console.error(`${amendements.length} amendements lus dans ${ENTREE} (${illisibles} illisibles), moins que le minimum de ${MINIMUM} : rien n'est écrit.`);
  process.exit(1);
}
const deputes = JSON.parse(fs.readFileSync(DEPUTES, "utf8")).deputes || {};
const parAuteur = new Map();
for (const a of amendements) if (a.auteur.ref) (parAuteur.get(a.auteur.ref) || parAuteur.set(a.auteur.ref, []).get(a.auteur.ref)).push(a);

const source = {
  producteur: "Assemblée nationale",
  producteur_affiche: "Assemblée nationale — Amendements",
  licence: "Licence Ouverte 2.0",
  url: "https://data.assemblee-nationale.fr/travaux-parlementaires/amendements",
  legislature: 17,
  portee: "amendements déposés par les députés, avec leur sort quand il est publié",
  releve_le: new Date().toISOString().slice(0, 10),
};
const parDep = new Map();
for (const [cle, d] of Object.entries(deputes)) {
  const dep = cle.split("-")[0];
  if (!d || !d.acteurRef) continue;
  const siens = (parAuteur.get(d.acteurRef) || []).slice().sort((a, b) => String(b.d || "").localeCompare(String(a.d || "")));
  const entree = { total: siens.length, recents: siens.slice(0, RECENTS).map(({ auteur, ...reste }) => reste) };
  (parDep.get(dep) || parDep.set(dep, {}).get(dep))[d.acteurRef] = entree;
}
fs.mkdirSync(path.join(SORTIE, "amendements"), { recursive: true });
let octets = 0;
for (const [dep, table] of parDep) {
  const texte = JSON.stringify({ v: 1, source, departement: dep, taille_recents: RECENTS, deputes: table });
  octets += Buffer.byteLength(texte);
  fs.writeFileSync(path.join(SORTIE, "amendements", dep + ".json"), texte);
}
const index = { v: 1, source, total: amendements.length, illisibles, departements: [...parDep.keys()].sort() };
fs.writeFileSync(path.join(SORTIE, "amendements-index.json"), JSON.stringify(index));
console.log(`amendements : ${amendements.length} lus (${illisibles} illisibles), ${parAuteur.size} auteurs députés, ${parDep.size} départements, ${(octets / 1024).toFixed(0)} Ko publiés, ${((Date.now() - debut) / 1000).toFixed(1)} s, mémoire maximale ${(process.resourceUsage().maxRSS / 1024).toFixed(0)} Mo`);
