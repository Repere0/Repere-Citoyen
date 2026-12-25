/* LES TRAVAUX DU SÉNAT DE LABORATOIRE (16/12/2026). Le conteneur ne joint pas data.senat.fr : les fichiers sont
 * PRODUITS ICI par la fonction de découpage réelle de la collecte (decouper), à partir d'entrées écrites à la main.
 * Ils n'existent nulle part ailleurs et ne sont jamais publiés. Les noms sont fictifs ; les matricules ont la forme
 * de ceux du Sénat. */
import { decouper } from "../../../../scripts/collecte-senat-travaux.mjs";

export const MAT = { a: "19591F", b: "20032A", c: "21011C" };
const SEN = {
  [MAT.a]: { nom: "Lambert", prenom: "Claire", circonscription: "Essonne", groupe: "Groupe de laboratoire A", debut_mandat: "2023-10-02",
    appartenances: [{ organisme: "Commission des finances", type: "Commission permanente", depuis: "2023-10-04", fonction: "Membre" },
      { organisme: "Délégation aux collectivités territoriales", type: "Délégation", depuis: "2023-10-10", fonction: "Vice-présidente" },
      { organisme: "Mission d'évaluation de laboratoire", type: "Mission d'évaluation et de contrôle", depuis: "2024-01-10", fonction: "Membre" }] },
  [MAT.b]: { nom: "Moreau", prenom: "Paul", circonscription: "Val-de-Marne", groupe: "Groupe de laboratoire B", debut_mandat: "2020-10-01", appartenances: [] },
  [MAT.c]: { nom: "Petit", prenom: "Luc", circonscription: "Yvelines", groupe: null, debut_mandat: "2023-10-02", appartenances: [] },
};
const a = m => ({ nom: `${SEN[m].prenom} ${SEN[m].nom}`, matricule: m });
const libre = nom => ({ nom });
const LONG = "Proposition de loi visant à renforcer l'accès des habitants des communes rurales aux services publics de proximité et aux transports collectifs du quotidien";
export const COURT = "Proposition de loi sur l'eau potable";

const entrees = [];
/* Textes : 2026 et 2025 (deux fichiers par année). Des titres courts et longs ; un auteur non rattaché. */
for (let i = 0; i < 40; i++) entrees.push({ cat: "textes", date: i < 2 ? `2026-12-0${2 + i}` : `2026-${String(1 + (i % 11)).padStart(2, "0")}-${String(1 + (i % 27)).padStart(2, "0")}`,
  titre: i === 0 ? COURT : i === 1 ? LONG : `Proposition de loi numéro ${i} relative aux collectivités`, url: "https://www.senat.fr/dossier-legislatif/ppl25-" + i + ".html",
  type: "Proposition de loi", themes: [i % 2 ? "Collectivités territoriales" : "Environnement"], etat: "Déposé",
  auteurs: i === 0 ? [a(MAT.a), libre("Jean Dupont"), a(MAT.b)] : [a(i % 3 ? MAT.b : MAT.a)] });
for (let i = 0; i < 6; i++) entrees.push({ cat: "textes", date: `2025-0${1 + i}-15`, titre: `Proposition de loi de 2025 numéro ${i}`, url: "https://www.senat.fr/x" + i,
  type: "Proposition de loi", themes: ["Justice"], auteurs: [a(MAT.a)] });
entrees.push({ cat: "rapports", date: "2026-11-20", titre: "Rapport d'information sur les finances locales", url: "https://www.senat.fr/rap/r25-100.html",
  organisme: "Commission des finances", type: "Rapport d'information", resume: "Le rapport publié par le Sénat examine l'évolution des dotations aux communes.", auteurs: [a(MAT.a)] });
entrees.push({ cat: "enquetes", date: "2026-07-08", titre: "Rapport de la commission d'enquête sur la qualité de l'eau", url: "https://www.senat.fr/rap/r25-200.html",
  organisme: "Commission d'enquête sur la qualité de l'eau", type: "Rapport de commission d'enquête", resume: "Résumé publié par le Sénat : la commission formule des recommandations.", auteurs: [a(MAT.b), libre("Anne Martin")] });
/* 25/12/2026 : un même rapport en deux documents (forme réelle des titres et des adresses du Sénat), à ranger sous une carte. */
for (const [n, nature] of [[2, "Comptes rendus"], [1, "Rapport et annexes"]]) entrees.push({ cat: "enquetes", date: "2026-09-07", titre: `L'eau de laboratoire : mieux la protéger - ${nature}`,
  url: `https://www.senat.fr/notice-rapport/2025/r25-943-${n}-notice.html`, organisme: "CE Laboratoire", type: "Rapport de commission d'enquête", auteurs: [a(MAT.b)] });
for (let i = 0; i < 12; i++) entrees.push({ cat: "questions", date: `2026-12-${String(1 + i).padStart(2, "0")}`, titre: `Question sur le transport scolaire ${i}`,
  url: "https://www.senat.fr/questions/q" + i, nature: "QE", ministere: "Ministère de l'éducation nationale", auteurs: [a(i % 2 ? MAT.a : MAT.c)] });
entrees.push({ cat: "questions", date: "2026-11-05", titre: "Question de novembre", url: "https://www.senat.fr/questions/qn", nature: "QG", auteurs: [a(MAT.a)] });
entrees.push({ cat: "seances", date: "2026-12-17", heure: "14:30", titre: "Séance publique", url: "https://www.senat.fr/agenda", categorie_agenda: "Séance publique" });
entrees.push({ cat: "auditions", date: "2026-12-18", heure: "09:00", titre: "Audition de la présidente d'une autorité indépendante", organisme: "Commission des lois", url: "https://www.senat.fr/agenda/a" });
entrees.push({ cat: "commissions", date: "2026-12-22", heure: "10:00", titre: "Examen du rapport sur le projet de loi de finances", organisme: "Commission des finances", url: "https://www.senat.fr/agenda/c" });
entrees.push({ cat: "ordre", date: "2026-12-29", titre: "Conférence des présidents", url: "https://www.senat.fr/agenda/o" });

const src = (u, lic = "Licence Ouverte 2.0", extra = {}) => ({ producteur: "Sénat", url: u, licence: lic, modifie: "Tue, 15 Dec 2026 05:12:00 GMT", ...extra });
export function fichiers({ agendaIndisponible = false } = {}) {
  return decouper({
    genere_le: "2026-12-16", depuis: "2020-10-01",
    sources: { ppl: src("https://data.senat.fr/data/dosleg/ppl.csv"), rapports: src("https://data.senat.fr/data/dosleg/rapports.csv"),
      questions: src("https://data.senat.fr/data/questions/questions-depuis-un-an.csv"), general: src("https://data.senat.fr/data/senateurs/ODSEN_GENERAL.csv"),
      agenda: src("https://www.senat.fr/aglae/Global/ical.ics", "non précisée par le Sénat pour ce flux", agendaIndisponible ? { indisponible: true, modifie: null } : {}) },
    senateurs: SEN, entrees: agendaIndisponible ? entrees.filter(e => !["seances", "auditions", "commissions", "ordre"].includes(e.cat)) : entrees,
  });
}
/* Une vignette de 1 pixel, sous licence libre, avec son auteur. */
export const PHOTO = { v: 1, genere_le: "2026-12-16", source: { producteur: "Wikimedia Commons" },
  photo: { data: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", auteur: "Photographe de laboratoire", licence: "CC BY-SA 4.0", page: "https://commons.wikimedia.org/wiki/File:Exemple.jpg" } };
export const LISTE = { v: 1, genere_le: "2026-12-16", source: { producteur: "Sénat (liste de laboratoire, test)", licence: "Licence Ouverte 2.0", url: "https://exemple.invalid/senateurs.json" },
  groupes: [{ sigle: "A", sieges: 1, libelle: "Groupe de laboratoire A" }, { sigle: "B", sieges: 1, libelle: "Groupe de laboratoire B" }, { sigle: "Non inscrit ou sans groupe publié", sieges: 1 }],
  senateurs: Object.entries(SEN).map(([id, s], i) => ({ id, nom: s.nom, prenom: s.prenom, civilite: i === 0 ? "Mme" : "M.", groupe: ["A", "B", ""][i], groupeLibelle: s.groupe || undefined,
    commission: "Commission des finances", fiche: `https://www.senat.fr/senateur/exemple${i}.html` })) };
