/* ÉLECTIONS NATIONALES À VENIR (V30, bloc 2). Dates écrites dans le code, pas dans data/ :
 * mono/data/ n'est pas versionné, donc un fichier de données n'arriverait jamais à la publication.
 *
 * Vérifié le 24/12/2026 :
 *   - présidentielle AVANCÉE D'UNE SEMAINE (communiqué de l'Élysée du 23/12/2026) : premier tour le 11 avril 2027, second tour
 *     le 25 avril (service-public.gouv.fr, A15053, mise à jour le 23/12/2026). Le décret de convocation n'est pas encore publié ;
 *   - inscription sur les listes : au plus tard le 5 mars 2027, sauf cas particuliers (service-public.gouv.fr, F34240, 23/12/2026) ;
 *   - législatives : aucune date fixée à cette date (LCP). Le brief indiquait « juin 2027 » : non vérifié,
 *     donc non écrit. Les élections passées (municipales 2026, sénatoriales 2026) ne sont pas listées.
 * À reverifier avant chaque publication : une date peut être fixée par décret. */
import DATES from "./elections-dates.json";

/* 25/12/2026 : les dates vivent dans elections-dates.json, lu aussi par les pages écrites à la construction (scripts/sans-js.mjs). */
export const ELECTIONS_VERIFIEES_LE = DATES.verifieLe;
export const ELECTIONS_SOURCE = {
  producteur: "Service-public.gouv.fr",
  url: "https://www.service-public.gouv.fr/particuliers/actualites/A15053?lang=fr",
};

/* LES TROIS DÉMARCHES EN LIGNE (05/11/2026). Liens vers les services officiels : l'application n'envoie
 * rien, c'est le lecteur qui ouvre le site de l'État (invariants 1 et 2 : pas d'adresse saisie ici).
 * URL relevées sur les fiches service-public F34852 (vérifiée le 08/10/2025), F1367 (03/03/2026) et
 * F1604 (02/02/2026), consultées le 05/11/2026. */
export const DEMARCHES_VERIFIEES_LE = "2026-11-05";
export const DEMARCHES = [
  { texte: "Vérifier mon inscription et mon bureau de vote", url: "https://www.service-public.gouv.fr/particuliers/vosdroits/R51788" },
  { texte: "M'inscrire sur les listes électorales en ligne", url: "https://www.service-public.gouv.fr/particuliers/vosdroits/R16396" },
  { texte: "Faire une procuration en ligne", url: "https://www.service-public.gouv.fr/particuliers/vosdroits/R58939" },
];

/* Le second tour et la date limite d'inscription vivent ici, avec le premier tour : une seule adresse à corriger. */
export const SECOND_TOUR = DATES.tour2;
export const INSCRIPTION = { limite: DATES.inscription, cas: DATES.inscriptionCas, url: "https://www.service-public.gouv.fr/particuliers/vosdroits/F34240" };
/* Nouveau : décret du 9 décembre 2026, pour les scrutins dont le premier tour a lieu après le 1er avril 2027 (A19184, mise à jour le 23/12/2026, lue le 02/01/2027). */
export const PROCURATION = { tour1: DATES.procuration1, tour2: DATES.procuration2, url: "https://www.service-public.gouv.fr/particuliers/actualites/A19184" };
export const STATUT_DATES = "Dates annoncées par l'Élysée le 23 décembre 2026, une semaine plus tôt que prévu. Le décret qui les fixe n'est pas encore publié.";

export type Election = { date: string | null; type: "presidentielle" | "legislatives"; titre: string; description: string };

export const ELECTIONS: Election[] = [
  {
    date: DATES.tour1,
    type: "presidentielle",
    titre: "Élection présidentielle : premier tour",
    description: "Dans plusieurs territoires d'outre-mer, le vote a lieu la veille, le samedi, pour tenir compte du décalage horaire.",
  },
  {
    date: null,
    type: "legislatives",
    titre: "Élections législatives 2027",
    description: "Aucune date n'est fixée à ce jour. La dernière élection législative s'est tenue à l'été 2024.",
  },
];

/* LA PROCHAINE ÉLECTION À RAPPELER SUR L'ACCUEIL (V37, bloc 6).
 * Seulement si la date tombe dans les 180 prochains jours, jour J compris. Au-delà, ou sans date fixée,
 * rien n'est affiché : pas de compte à rebours vers une date qui n'existe pas encore. */
export const FENETRE_RAPPEL_JOURS = 180;
export function prochaineElection(aujourdhui: Date): { election: Election; jours: number } | null {
  const ce = Date.UTC(aujourdhui.getFullYear(), aujourdhui.getMonth(), aujourdhui.getDate());
  let plusProche: { election: Election; jours: number } | null = null;
  for (const election of ELECTIONS) {
    if (!election.date) continue;
    const [a, m, j] = election.date.split("-").map(Number);
    const jours = Math.round((Date.UTC(a, m - 1, j) - ce) / 86_400_000);
    if (jours < 0 || jours > FENETRE_RAPPEL_JOURS) continue;
    if (!plusProche || jours < plusProche.jours) plusProche = { election, jours };
  }
  return plusProche;
}

/* Le nombre de jours avant une date (déplacé de l'écran de la présidentielle le 13/11/2026 : une seule fonction pour
   le compte à rebours de la présidentielle et celui du Repère du jour). */
export const joursAvant = (iso: string) => {
  const [a, m, j] = iso.split("-").map(Number);
  const n = new Date();
  return Math.round((Date.UTC(a, m - 1, j) - Date.UTC(n.getFullYear(), n.getMonth(), n.getDate())) / 86400000);
};
