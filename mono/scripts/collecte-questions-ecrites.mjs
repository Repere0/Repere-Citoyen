/* QUESTIONS ÉCRITES DE L'ASSEMBLÉE NATIONALE (porteur, 09/12/2026).
 * Le téléchargement est celui de toutes les archives de l'Assemblée (outils/collecte.py, source « questions_ecrites ») :
 * une seule règle de téléchargement, de vérification de l'archive et de journal. Ce script lit l'archive dépilée et
 * publie, comme les Questions au Gouvernement :
 *   questions-ecrites-index.json  la liste (numéro, date, député et son identifiant AN, ministère, rubrique, analyse,
 *                                 réponse oui ou non) ; l'identifiant relie la question à la fiche du député (15/12/2026) ;
 *   questions-ecrites/NNNN.json   les textes, par lots de 64 ;
 *   questions-ecrites-tranches/NNNN.json   (22/12/2026) l'index entier, par tranches de 2 000 : à 20 845 questions, il pesait
 *                                 1,1 Mo compressé d'un coup. L'index garde alors les 200 dernières et `tranches`.
 *   questions-recentes/NNNN.json   (25/12/2026) les cinq dernières de chaque député, pour la chronologie de sa fiche ;
 * Usage : node scripts/collecte-questions-ecrites.mjs <sortie> <archive dépilée> <acteurs AMO30>
 * Sans question exploitable, il échoue SANS rien écrire : la publication garde le relevé de la veille. */
import fs from "node:fs";
import path from "node:path";
import { decouperIndex, ecrireTranches } from "./decouper-index.mjs";
import { questionsRecentes } from "../packages/core/src/questions.js";
import { lireActeursAN, lireQuestions } from "./questions-an.mjs";

const SORTIE = process.argv[2] || "./scripts";
const ENTREE = process.argv[3] || "../data/brut_Questions_ecrites";
const ACTEURS = process.argv[4] || path.resolve(SORTIE, "../../data/brut_AMO30/json/acteur");
const LOT = 64;
const option = (nom, defaut) => { const a = process.argv.find(x => x.startsWith(`--${nom}=`)); return a ? Number(a.split("=")[1]) : defaut; };
const RECENTES = option("recentes", 200), TRANCHE = option("tranche", 2000);

const questions = lireQuestions(ENTREE, lireActeursAN(ACTEURS));
if (!questions.length) { console.error("aucune question écrite exploitable dans " + ENTREE); process.exit(1); }
const source = {
  producteur: "Assemblée nationale",
  producteur_affiche: "Assemblée nationale — Questions écrites",
  licence: "Licence Ouverte 2.0",
  url: "https://data.assemblee-nationale.fr/travaux-parlementaires/questions/questions-ecrites",
  legislature: 17,
  portee: "questions écrites des députés et réponses des ministres publiées au Journal officiel",
  releve_le: new Date().toISOString().slice(0, 10),
};
const entier = { v: 1, source, total: questions.length, taille_lot: LOT,
  questions: questions.map((q, i) => ({ uid: q.uid, n: q.n, d: q.d, auteur: { nom: q.auteur.nom, ref: q.auteur.ref }, ministere: q.ministereCourt,
    rubrique: q.rubrique, analyse: q.analyse, rep: !!q.reponse, lot: Math.floor(i / LOT) })) };
const dir = path.join(SORTIE, "questions-ecrites");
fs.mkdirSync(SORTIE, { recursive: true });
fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
for (let i = 0, l = 0; i < questions.length; i += LOT, l++)
  fs.writeFileSync(path.join(dir, String(l).padStart(4, "0") + ".json"), JSON.stringify({ v: 1, source, lot: l, questions: questions.slice(i, i + LOT) }));
const { tete: index, tranches } = decouperIndex(entier, "questions", { recentes: RECENTES, tranche: TRANCHE });
ecrireTranches(path.join(SORTIE, "questions-ecrites-tranches"), tranches);
ecrireTranches(path.join(SORTIE, "questions-recentes"), questionsRecentes(entier.questions).map(deputes => ({ v: 1, source, deputes })));
fs.writeFileSync(path.join(SORTIE, "questions-ecrites-index.json"), JSON.stringify(index));
console.log("questions écrites : " + questions.length + " question(s), " + Math.ceil(questions.length / LOT) + " lot(s), "
  + entier.questions.filter(q => q.rep).length + " avec réponse");
