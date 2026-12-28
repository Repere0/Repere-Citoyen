/* LES SCHÉMAS EXÉCUTABLES DES FAMILLES CRITIQUES (porteur, 28/12/2026, P0). Lus par valider-donnees.mjs avant toute publication.
 *
 * Calibrés sur les 1 427 fichiers publiés le 28/12/2026 (hors photos), pas de mémoire. Bornes de volume larges exprès : elles attrapent une source
 * vidée ou doublée, pas une variation normale. À REVOIR à chaque nouvelle législature : les compteurs de l'Assemblée repartent de zéro.
 *
 *   ou          : les fichiers de la famille ; le premier est son sommaire, qui porte la date du relevé.
 *   motifs      : [expression du chemin, forme attendue]. Un fichier de la famille sans motif est refusé.
 *   volumes     : { nom d'un compteur: [min, max] }, comptés par `lignes(nom, ...)`.
 *   arret       : vrai = fichiers communs à tout le site, impossibles à reprendre seuls. La chaîne s'arrête, le site d'hier reste en ligne.
 *                 Sinon la famille est reprise de la dernière publication.
 *   obligatoire : son absence arrête aussi la chaîne. */
import { date, dep, entier, insee, lignes, liste, nombre, objet, ou, siren, table, texte, url, vide } from "./formes-donnees.mjs";

const nul = f => ou(vide, f);
const source = objet({ producteur: texte, licence: texte, url });
const sourceDatee = objet({ producteur: texte, licence: texte, url, releve_le: date });
/* Population, puis six agrégats en euros et en euros par habitant : toujours treize valeurs. */
const comptes = table(/^20\d\d$/, liste(nul(nombre), 13, 13));
const elu = objet({ nom: texte, fonction: texte });
const auteur = objet({ ref: /^PA\d+$/, nom: texte });
const entreeSenat = lignes("entrees", objet({ cat: texte, date: nul(date), titre: texte, url }));

export const SCHEMAS = {
  "sommaire": {
    nom: "Sommaire des données", arret: true, obligatoire: true, ou: ["index.json"], volumes: { departements: [100, 110] },
    motifs: [[/^index\.json$/, objet({ v: entier, genere_le: date, sources: objet({ elus: source, comptes: source, projets: source, communes: source, deputes: source, scrutins: source }),
      departements: lignes("departements", objet({ code: dep, nom: texte, communes: entier })) })]],
  },
  "communes": {
    nom: "Élus locaux, budgets, intercommunalités", arret: true, obligatoire: true, ou: ["departments/"],
    volumes: { communes: [34000, 36000], maires: [33000, 36000], comptes: [33000, 36000], intercommunalites: [28000, 36000], conseils: [90, 104], comptes_departements: [90, 104] },
    motifs: [[/^departments\/\w+\.json$/, objet({ d: dep,
      communes: lignes("communes", objet({ nom: texte }, {
        maire: lignes.un("maires", elu), comptes: lignes.un("comptes", comptes), agglo: lignes.un("intercommunalites", objet({ nom: texte }, { delegues: liste(elu) })) }), insee) }, {
      conseil_departemental: lignes.un("conseils", liste(elu, 1)), comptes_departement: lignes.un("comptes_departements", comptes) })]],
  },
  "comptes-regions": {
    nom: "Comptes des régions", arret: true, ou: ["comptes-regions.json"], volumes: { regions: [12, 20] },
    motifs: [[/^comptes-regions\.json$/, objet({ source, regions: lignes("regions", comptes, /^\d\d$/), noms_regions: table(/^\d\d$/, texte) })]],
  },
  "projets": {
    nom: "Projets aidés par l'État (DETR, DSIL, DSID, DPV)", arret: true, ou: ["projets/"], volumes: { projets: [4000, 25000], fichiers: [8, 8] },
    motifs: [[/^projets\/\w+\.json$/, objet({ d: dep, mis_a_jour_le: date, releve_le: date,
      communes: table(insee, lignes("projets", objet({ annee: entier, dispositif: /^(DETR|DSIL|DSID|DPV)( |$)/, intitule: texte, subvention: nul(nombre), cout: nul(nombre) }))) })]],
  },
  "deputes": {
    nom: "Députés", arret: true, ou: ["deputes.json"], volumes: { deputes: [500, 577] },
    motifs: [[/^deputes\.json$/, objet({ source: sourceDatee, deputes: lignes("deputes", objet({ prenom: texte, nom: texte, acteurRef: /^PA\d+$/, dateDebut: date }), /^\w+-\d+$/) })]],
  },
  "votes-recents": {
    nom: "Derniers votes, par département, et votes solennels", arret: true, ou: ["scrutins.json", "scrutins/", "scrutins-solennels.json", "scrutins-solennels-recents.json"],
    volumes: { recents: [1, 12], solennels: [50, 1000], departements: [100, 110] },
    motifs: [
      [/^scrutins\.json$/, objet({ source: sourceDatee, scrutins: lignes("recents", objet({ u: texte, n: texte, d: date, t: texte, s: texte, dec: objet({ pour: nombre, contre: nombre, abstentions: nombre }) })) })],
      [/^scrutins\/\w+\.json$/, lignes.un("departements", objet({ d: /^(\d\d|2[AB]|97\d|98\d|099)$/, releve_le: date, positions: table(/^\d+$/, table(/^PA\d+$/, texte)) }))],
      [/^scrutins-solennels\.json$/, objet({ source: sourceDatee, scrutins: lignes("solennels", objet({ numero: texte, date, titre: texte, sort: texte, pour: entier, contre: entier, abstentions: entier, url })) })],
      [/^scrutins-solennels-recents\.json$/, objet({ source: sourceDatee, recents: liste(objet({ n: texte, d: date, t: texte, url })) })],
    ],
  },
  "scrutins": {
    nom: "Votes de l'Assemblée", ou: ["scrutins-index.json", "scrutins-details/", "scrutins-tranches/"], volumes: { scrutins: [5000, 40000] },
    motifs: [
      [/^scrutins-index\.json$/, objet({ source: sourceDatee, total_publics: entier, tranches: entier, scrutins: liste(objet({ n: texte, d: date, t: texte, s: texte, lot: entier, url }), 1) })],
      [/^scrutins-details\/\d+\.json$/, objet({ source: sourceDatee, scrutins: lignes("scrutins", objet({ n: texte, u: texte, d: date, t: texte, s: texte, url, dec: objet({ pour: nombre, contre: nombre, abstentions: nombre }), groupes: liste(objet({ ref: texte })) })) })],
      [/^scrutins-tranches\/\d+\.json$/, objet({ scrutins: liste(objet({ n: texte, d: date, t: texte, lot: entier })) })],
    ],
  },
  "questions-gouvernement": {
    nom: "Questions au Gouvernement", ou: ["questions-gouvernement-index.json", "questions-gouvernement/"], volumes: { questions: [1000, 12000] },
    motifs: [
      [/^questions-gouvernement-index\.json$/, objet({ source: sourceDatee, total: entier, questions: liste(objet({ uid: texte, n: texte, d: date, auteur, url, lot: entier }), 1) })],
      [/^questions-gouvernement\/\d+\.json$/, objet({ source: sourceDatee, questions: lignes("questions", objet({ uid: texte, n: texte, d: date, auteur, ministere: texte, reponse: nul(texte) })) })],
    ],
  },
  "questions-ecrites": {
    nom: "Questions écrites", ou: ["questions-ecrites-index.json", "questions-ecrites/", "questions-ecrites-tranches/", "questions-recentes/"], volumes: { questions: [10000, 80000] },
    motifs: [
      [/^questions-ecrites-index\.json$/, objet({ source: sourceDatee, total: entier, tranches: entier, questions: liste(objet({ uid: texte, n: texte, d: date, auteur, lot: entier }), 1) })],
      [/^questions-ecrites\/\d+\.json$/, objet({ source: sourceDatee, questions: lignes("questions", objet({ uid: texte, n: texte, d: date, auteur, ministere: texte, question: texte })) })],
      [/^questions-ecrites-tranches\/\d+\.json$/, objet({ questions: liste(objet({ uid: texte, n: texte, d: date, lot: entier })) })],
      [/^questions-recentes\/\d+\.json$/, objet({ source: sourceDatee, deputes: table(/^PA\d+$/, liste(objet({}))) })],
    ],
  },
  "rapports-deputes": {
    nom: "Rapports des députés", ou: ["rapports-deputes.json"], volumes: { rapports: [500, 5000] },
    motifs: [[/^rapports-deputes\.json$/, objet({ genere_le: date, source: sourceDatee, rapports: lignes("rapports", objet({ uid: texte, date, titre: texte, rapporteurs: liste(/^PA\d+$/, 1), url })) })]],
  },
  "rapports-publics": {
    nom: "Rapports publics", ou: ["rapports-publics/index.json", "rapports-publics/"], volumes: { rapports: [15000, 40000] },
    motifs: [
      [/^rapports-publics\/index\.json$/, objet({ genere_le: date, source, annees: liste(entier, 20) })],
      [/^rapports-publics\/\d{4}\.json$/, objet({ annee: entier, entrees: lignes("rapports", objet({ t: texte, d: date, u: texte })) })],
    ],
  },
  "deliberations": {
    nom: "Délibérations", ou: ["deliberations/meta.json", "deliberations/"], volumes: { deliberations: [7000, 400000], communes: [12, 1266], fichiers: [9, 9] },
    motifs: [
      [/^deliberations\/meta\.json$/, objet({ maj: date, source: objet({ producteur: texte, licence: texte }), communes: lignes("communes", insee), epci: liste(siren), par_source: liste(objet({ source: texte }), 1) })],
      [/^deliberations\/\d\d\.json$/, objet({ maj: date, decisions: lignes("deliberations", objet({ id: texte, date, sujet: texte, jeu: url, lien_source: nul(url), insee: nul(insee), institution: nul(texte) })) })],
    ],
  },
  "travaux-senat": {
    nom: "Travaux du Sénat", ou: ["senat/travaux/index.json", "senat/travaux/", "senat/senateurs/"], volumes: { entrees: [5000, 200000], fiches: [300, 360] },
    motifs: [
      [/^senat\/travaux\/index\.json$/, objet({ genere_le: date, depuis: date, sources: table(/./, objet({ producteur: texte, licence: texte, url })) })],
      [/^senat\/travaux\/[\w-]+\.json$/, objet({ cat: texte, entrees: entreeSenat })],
      [/^senat\/senateurs\/\w+\.json$/, lignes.un("fiches", objet({ matricule: texte, senateur: objet({ nom: texte, prenom: texte, circonscription: texte }), entrees: liste(objet({ cat: texte, titre: texte })) }))],
    ],
  },
  "senateurs": {
    nom: "Sénateurs", ou: ["senateurs.json"], volumes: { senateurs: [300, 360] },
    motifs: [[/^senateurs\.json$/, objet({ genere_le: date, source, groupes: liste(objet({ sigle: texte, libelle: texte, sieges: entier }), 3), senateurs: lignes("senateurs", objet({ nom: texte })) })]],
  },
  "aides-consultations": {
    nom: "Aides de la Région et consultations", ou: ["aides-consultations.json"], volumes: { aides: [0, 60], consultations: [0, 300] },
    motifs: [[/^aides-consultations\.json$/, objet({ genere_le: date,
      aides: nul(objet({ source: sourceDatee, liste: lignes("aides", objet({ nom: texte, url })) })), consultations: nul(objet({ source: sourceDatee, liste: lignes("consultations", objet({ url })) })) })]],
  },
};
