/* LE VIDE DU VOTE D'UN DEPUTE, EN CINQ ETATS — 29/10/2026.
 *
 * « Aucun vote » recouvrait cinq causes différentes. Une seule règle, partagée
 * par le site et l'application (invariant 5 : une absence de donnée produit une
 * phrase vraie, et un échec n'est jamais une absence) :
 *   RELEVE_NON_LU        le fichier des votes ou des députés n'est pas arrivé ;
 *   RELEVE_INCOHERENT    les deux relevés ne se correspondent pas (appariement refusé) ;
 *   CIRCO_INCONNUE       la commune n'a pas de circonscription dans la fiche ;
 *   CIRCO_SANS_DEPUTE    aucun député de la commune n'est dans le fichier des députés ;
 *   CIRCO_PARTAGEE       la commune est à cheval sur plusieurs circonscriptions : aucun
 *                        député n'est désigné sans l'adresse du lecteur ;
 *   POSITION_ABSENTE     le relevé est lu, le député est identifié, mais il n'a
 *                        aucune position dans le périmètre publié.
 * Seul le dernier état dit « aucun vote » : les quatre autres disent ce qui manque.
 * Un non-vote n'est pas publié par l'Assemblée (outils/scrutins_an.py) : une
 * position absente ne veut pas dire que le député était absent. */
import { dateFr } from "./format.js";
import { memeNom } from "./noms.js";
import { positionsFiables, REFUS_APPARIEMENT } from "./votes.js";
import { POSITION_NON_PORTEE } from "./phrases.js";
import { de } from "./phrases.js";

export const ETAT_VOTE = Object.freeze({
  RELEVE_NON_LU: "releve-non-lu",
  RELEVE_INCOHERENT: "releve-incoherent",
  CIRCO_INCONNUE: "circo-inconnue",
  CIRCO_SANS_DEPUTE: "circo-sans-depute",
  CIRCO_PARTAGEE: "circo-partagee",
  POSITION_ABSENTE: "position-absente",
  DONNEE_ILLISIBLE: "donnee-illisible",
  ELU_NON_IDENTIFIE: "elu-non-identifie",
});

export const URL_SCRUTINS_AN = "https://www.assemblee-nationale.fr/dyn/17/scrutins/";

const circosDe = fiche => Array.isArray(fiche.circo) ? fiche.circo : (fiche.circo == null ? [] : [fiche.circo]);

/* L'état du vide quand AUCUN vote n'est affiché. Les données absentes valent null.
   Ordre : ce qui n'est pas lu, puis ce qui ne s'apparie pas, puis ce qui manque
   dans la fiche ou le fichier des députés, puis l'absence de position. */
export function etatVoteVide({ fiche, dep, cat, pos, deputes }) {
  if (!cat || !pos || !deputes || !deputes.deputes) return ETAT_VOTE.RELEVE_NON_LU;
  if (!positionsFiables(cat, pos)) return ETAT_VOTE.RELEVE_INCOHERENT;
  const circos = circosDe(fiche || {});
  if (circos.length === 0) return ETAT_VOTE.CIRCO_INCONNUE;
  /* Une commune à cheval : il suffit qu'une circonscription ait son député. */
  const identifies = circos.filter(c => { const d = deputes.deputes[dep + "-" + c]; return d && d.acteurRef; });
  if (identifies.length === 0) return ETAT_VOTE.CIRCO_SANS_DEPUTE;
  return ETAT_VOTE.POSITION_ABSENTE;
}

/* L'état du vide POUR UNE PERSONNE (la fiche d'un élu). Rend null quand cette
   personne a un vote : la fiche l'affiche. Ne lit jamais le vote d'un autre député
   de la commune : `faits` est filtré sur le nom de la personne. */
export function etatVotePersonne({ fiche, dep, cat, pos, deputes, faits, nom }) {
  if (!cat || !pos || !deputes || !deputes.deputes) return ETAT_VOTE.RELEVE_NON_LU;
  if (!positionsFiables(cat, pos)) return ETAT_VOTE.RELEVE_INCOHERENT;
  const circos = circosDe(fiche || {});
  if (circos.length === 0) return ETAT_VOTE.CIRCO_INCONNUE;
  const identifies = circos.map(c => deputes.deputes[dep + "-" + c]).filter(d => d && d.acteurRef);
  if (identifies.length === 0) return ETAT_VOTE.CIRCO_SANS_DEPUTE;
  const moi = identifies.find(d => memeNom([d.prenom, d.nom].filter(Boolean).join(" "), nom));
  if (!moi) return ETAT_VOTE.ELU_NON_IDENTIFIE;
  const a_un_vote = (faits || []).some(f => f.type === "vote" && f.position && memeNom(f.qui, nom));
  return a_un_vote ? null : ETAT_VOTE.POSITION_ABSENTE;
}

/* LES VOTES D'UN DÉPUTÉ, PAR SON IDENTIFIANT (25/12/2026). La fiche cherchait chaque député parmi ceux de la commune du lecteur : hors de
   sa circonscription, elle affichait « ne retrouve pas » pour un député en exercice. `ref` vient de deputes.json, `pos` est le fichier de SON
   département : le nom et la commune du lecteur n'entrent plus dans le calcul. Rend { etat, votes } ; `etat` vaut null quand il y a un vote. */
export function votesDuDepute({ cat, pos, ref }) {
  if (!cat || !pos || !Array.isArray(cat.scrutins)) return { etat: ETAT_VOTE.RELEVE_NON_LU, votes: [] };
  if (!positionsFiables(cat, pos)) return { etat: ETAT_VOTE.RELEVE_INCOHERENT, votes: [] };
  if (!ref) return { etat: ETAT_VOTE.ELU_NON_IDENTIFIE, votes: [] };
  const brutes = cat.scrutins.map(sc => ({ sc, position: pos.positions[sc.n]?.[ref] })).filter(v => v.position);
  const votes = brutes.filter(v => ["p", "c", "a"].includes(v.position)).sort((a, b) => (a.sc.d < b.sc.d ? 1 : a.sc.d > b.sc.d ? -1 : 0));
  return { etat: votes.length ? null : brutes.length ? ETAT_VOTE.DONNEE_ILLISIBLE : ETAT_VOTE.POSITION_ABSENTE, votes };
}

/** Le texte affiché pour chaque état. `releve` : date de récupération (ISO) ;
   `portee` : le périmètre écrit par la source (srcScrutins.portee).
   @param {string} etat  un des valeurs de ETAT_VOTE
   `elu` : vrai quand `nom` est la personne dont on parle (fiche d'élu, partage) ;
   sans lui, `nom` est celui de la commune et ne sert jamais de nom de député.
   @param {{ nom?: string, releve?: string, portee?: string, elu?: boolean }} [o] */
export function copieVoteVide(etat, { nom = "", releve, portee, elu = false } = {}) {
  const lien = { texte: "Les scrutins sur le site de l'Assemblée", url: URL_SCRUTINS_AN };
  switch (etat) {
    case ETAT_VOTE.RELEVE_NON_LU:
      return { titre: "Les votes de l'Assemblée nationale sont momentanément indisponibles.",
        corps: "Réessayez plus tard ou consultez le site officiel. Ce n'est pas une absence de vote.", lien };
    case ETAT_VOTE.RELEVE_INCOHERENT:
      return { titre: REFUS_APPARIEMENT.titre, corps: REFUS_APPARIEMENT.corps, lien };
    case ETAT_VOTE.CIRCO_INCONNUE:
      return { titre: nom ? `Repère ne connaît pas la circonscription ${de(nom)}.` : "Repère ne connaît pas la circonscription de cette commune.",
        corps: "Le fichier du ministère de l'Intérieur que Repère lit ne donne pas de circonscription pour cette commune. Repère ne devine pas.", lien };
    case ETAT_VOTE.CIRCO_SANS_DEPUTE:
      return { titre: nom ? `Le fichier des députés ne porte aucun député pour la circonscription ${de(nom)}.` : "Le fichier des députés ne porte aucun député pour cette circonscription.",
        corps: "Ce n'est pas une absence de vote : la donnée manque dans le fichier que Repère lit. Repère ne devine pas le député.", lien };
    case ETAT_VOTE.CIRCO_PARTAGEE:
      /* Pas un état de donnée : une règle de rattachement. Aucun député n'est nommé. */
      return { titre: "Votre commune est partagée entre plusieurs circonscriptions.",
        corps: "Repère ne peut pas dire quel député est le vôtre sans votre adresse, que Repère ne demande pas. Ce vote n'est donc attribué à personne en particulier.", lien };
    case ETAT_VOTE.ELU_NON_IDENTIFIE:
      /* 25/12/2026 (porteur) : jamais « ne retrouve pas » ni « aucun député ne porte ce nom ». C'est le rapprochement fait par Repère qui
         manque, pas la personne. */
      return { titre: "Les votes n'ont pas pu être associés à cette fiche.",
        corps: "La limite vient de Repère, pas de cette personne. Ce n'est pas une absence de vote : ses votes sont publiés par l'Assemblée nationale.", lien };
    case ETAT_VOTE.POSITION_ABSENTE:
      /* Ce qui est constaté : aucune position enregistrée dans le périmètre consulté.
         Ce n'est ni une absence d'activité, ni une donnée sur la présence. */
      if (!portee) {
        return { titre: "Repère ne peut pas dire quels scrutins ont été consultés pour ce relevé.",
          corps: [
            "La source ne précise pas le périmètre de ces données, donc Repère ne peut pas dire si une position manque.",
            releve ? `Données récupérées le ${dateFr(releve)}.` : "La date à laquelle ces données ont été récupérées n'est pas connue.",
            POSITION_NON_PORTEE,
          ].join("\n"),
          lien };
      }
      return { titre: elu && nom ? `Aucun vote nominatif n'est disponible pour ${nom} dans les scrutins consultés.`
          : "Aucune position de député de cette commune n'est enregistrée dans les scrutins consultés.",
        corps: [
          `Ce que couvrent les données : ${portee}.`,
          "Les données ne portent que sur les derniers votes, pas sur toute la législature.",
          releve ? `Données récupérées le ${dateFr(releve)}.` : "La date à laquelle ces données ont été récupérées n'est pas connue.",
          "Un vote solennel est un scrutin public, généralement sur le vote d'ensemble d'un texte majeur, c'est-à-dire le vote sur le texte entier (fiche « Votes » de l'Assemblée nationale, juillet 2024).",
          POSITION_NON_PORTEE,
        ].join("\n"),
        lien };
    case ETAT_VOTE.DONNEE_ILLISIBLE:
      /* Un vote existe, mais sa position n'a pas de libellé connu : ce n'est jamais une absence. */
      return { titre: "Repère ne peut pas afficher le vote de ce député.",
        corps: "Une donnée attendue manque ou n'a pas le bon format. Ce n'est pas une absence de vote.", lien };
    default:
      /* Un état inconnu ou absent ne prend jamais le texte « Aucun » : on le dit. */
      return { titre: "Repère ne peut pas afficher le vote de ce député.",
        corps: "Une donnée attendue manque ou n'a pas le bon format. Ce n'est pas une absence de vote.", lien };
  }
}

/* L'ACTION CITOYENNE (12/11/2026, décision du porteur) : quand la position d'un député est réellement absente des
   scrutins consultés, le lecteur peut lui écrire. Un `mailto:` SANS destinataire : Repère ne connaît pas
   l'adresse du député (aucune donnée ne la porte) et ne la devine pas ; le lecteur la prend sur la fiche officielle.
   Le message est neutre : il pose une question, n'accuse pas, ne dit pas « vous n'avez pas voté » (une position
   absente n'est pas une absence de vote). Repère n'envoie rien : le message s'ouvre dans la messagerie du lecteur. */
export function demandeVotesElu(nom) {
  const sujet = "Où consulter vos positions de vote ?";
  const corps = [
    "Bonjour,",
    "",
    "Je consulte les données publiques de l'Assemblée nationale sur l'application citoyenne Repère. Je n'y trouve aucune position de vote de votre part dans les scrutins consultés, qui ne portent que sur les derniers votes.",
    "",
    "Pouvez-vous m'indiquer où consulter vos positions de vote ?",
    "",
    "Cordialement",
  ].join("\n");
  return { nom, sujet, corps, url: `mailto:?subject=${encodeURIComponent(sujet)}&body=${encodeURIComponent(corps)}` };
}
