/* Les HUIT INVARIANTS de Repère, sous forme de données.
 *
 * Ils ne sont pas ici pour la documentation : les tests les importent, et
 * chaque invariant porte le nom du contrôle qui le garde. Un invariant sans
 * contrôle est une intention, pas une règle — la liste le dit explicitement.
 */
export const INVARIANTS = [
  { n: 1, nom: "autonomie",
    regle: "L'application fonctionne hors ligne, sans serveur applicatif.",
    garde: "runtime: service worker installé, réseau coupé, parcours complet" },
  { n: 2, nom: "deux clés nommées, aucun traceur",
    regle: "Deux clés de stockage local nommées (repere.departement, repere.profil, ADR 0006), aucun compte, aucun email, aucun cookie, aucun traceur.",
    garde: "statique + runtime: inventaire des clés écrites sur l'appareil" },
  { n: 3, nom: "aucun classement",
    regle: "Aucun classement, score ou tri numérique de personnes, de partis ou de territoires.",
    garde: "statique: vocabulaire interdit + aucune comparaison inter-territoires" },
  { n: 4, nom: "source et date",
    regle: "Chaque chiffre porte sa source officielle et sa date. Un calcul dérivé est annoncé comme un calcul.",
    garde: "runtime: toute carte chiffrée porte une source" },
  { n: 5, nom: "doctrine du vide",
    regle: "Une absence produit une phrase et un lien, jamais une forme vide, jamais un zéro.",
    garde: "runtime: aucun squelette persistant, aucune barre de largeur nulle" },
  { n: 6, nom: "aucune gamification du vote",
    regle: "Rien qui gamifie le vote ou l'opinion : aucun score, aucune récompense, aucune série, aucun gain ni son de réussite lié à un vote, une position ou un partage. Les effets de mouvement sont permis pour lire, naviguer et suivre une heure ou une durée (assouplie par décision du porteur, 13/10/2026).",
    garde: "statique: vocabulaire de bonne/mauvaise réponse interdit" },
  { n: 7, nom: "palette gelée",
    regle: "Cinq couleurs d'échelon gelées ; aucune autre couleur ne dépasse une amplitude de 24 sur les canaux RGB.",
    garde: "statique: lecture des jetons CSS" },
  { n: 8, nom: "ni patrimoine ni présence",
    regle: "Jamais le patrimoine d'un élu, jamais de donnée de présence ou d'absence.",
    garde: "statique: champs interdits dans les données produites" },
  /* Ajoute le 08/10/2026 : decide par le porteur le 30/09/2026 et ecrit dans
     CLAUDE.md, l'invariant 9 manquait a cette liste, donc a la page Sources
     (« Huit règles »). Le texte est celui de CLAUDE.md. */
  { n: 9, nom: "fraîcheur",
    regle: "Une donnée gardée sur l'appareil peut être affichée pour préserver l'accès hors ligne, mais jamais présentée comme actuelle si elle ne l'est pas : actuelle, publication précédente ou impossible à vérifier, toujours distinguables à l'écran.",
    garde: "runtime + parcours mobile: serveur injoignable, l'écran dit que la publication n'a pas pu être vérifiée" },
];

/* Les cinq couleurs d'échelon, gelées. Toute autre couleur du produit doit avoir
   une amplitude RGB (max - min des canaux) inférieure ou égale à AMPLITUDE_MAX :
   c'est ce qui garantit qu'aucun gris ne devient une couleur politique. */
export const ECHELONS = Object.freeze({
  /* 09/12/2026 (porteur, hotfix premium, ADR 0020) : cinq teintes « bijou » au lieu des gris et des couleurs fades.
     Chacune tient 4,5:1 sous un texte blanc (pastilles d'initiales) et 3:1 sur la carte sombre (traits), et reste
     loin de chaque couleur de donnée (votes, variante daltonienne, jauge, quiz, badge, ambre ; écart mesuré dans
     l'ADR). Le nom de l'échelon reste toujours écrit : la couleur ne porte rien seule, et n'est jamais celle d'un parti.
     Avant : la commune et l'interco en gris, la région en violet (décisions C9 et C14 du 01/12/2026). */
  ville:  "#626a8a",   /* ardoise */
  agglo:  "#0e7490",   /* pétrole */
  dept:   "#b45309",   /* cuivre, inchangé */
  region: "#a8409e",   /* prune */
  france: "#1d1d1f",   /* encre */
});
export const AMPLITUDE_MAX = 24;

export function amplitude(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex).trim());
  if (!m) return null;
  const v = m[1];
  const c = [0, 2, 4].map(i => parseInt(v.slice(i, i + 2), 16));
  return Math.max(...c) - Math.min(...c);
}

/* Une adresse réseau ne doit JAMAIS porter un code de commune : cela révélerait
   au serveur la commune de son lecteur. La maille est le département. */
const CODE_COMMUNE = /[/=](\d{5}|2[AB]\d{3})(\.json|\/|$|&)/;
const PARAM_COMMUNE = /[?&](insee|commune)=/i;
export function adresseFautive(url) {
  const u = String(url);
  return CODE_COMMUNE.test(u) || PARAM_COMMUNE.test(u);
}

/* Les PROMESSES, écrites une seule fois et rendues telles quelles.
 *
 * Pourquoi elles vivent ici et pas dans l'écran qui les affiche : elles citent
 * les mots que les contrôles d'invariants interdisent (« classement »,
 * « présence », « patrimoine »). Un contrôle qui confond la promesse et la
 * violation ne sert à rien — le projet s'est déjà fait piéger trois fois par une
 * garde qui trébuchait sur son propre commentaire. Ce fichier est le seul endroit
 * exempté, parce qu'il EST la liste des règles. */
export const PROMESSES = [
  "Aucune donnée de présence ou d'absence, aucun patrimoine, aucun classement.",
  "Ces règles ne sont pas des intentions : chacune a un contrôle qui échoue si elle est enfreinte.",
];

/* Champs interdits dans toute donnée produite (invariant 8). */
export const CHAMPS_INTERDITS = [
  "patrimoine", "declaration_patrimoine", "hatvp_patrimoine",
  "presence", "absence", "assiduite", "taux_presence", "participation_seance",
];

/* Vocabulaire qui trahirait un classement (invariant 3) ou une gamification du
   vote (invariant 6), cherché dans le TEXTE AFFICHÉ, jamais dans le code. */
export const MOTS_CLASSEMENT = [
  "classement", "palmarès", "palmares", "top 10", "top 5", "meilleur",
  "pire", "mieux que", "moins bien que", "note globale", "moyenne nationale",
  /* 23/11/2026 (porteur) : le défi comparatif du quiz partagé (« Peux-tu faire mieux ? »). */
  "faire mieux",
];
export const MOTS_GAMIFICATION = [
  "bonne réponse", "mauvaise réponse", "bonne reponse", "score de vote",
  "tu as gagné", "tu as perdu",
];

/* Mots français qui ne doivent jamais s'afficher sans leurs accents. Les
   commentaires du code sont volontairement sans accents ; le texte affiché,
   jamais. Faute commise deux fois le 25 août 2026, d'où ce contrôle. */
export const MOTS_A_ACCENTS = [
  "Repere", "depute", "deputes", "elu", "elus", "decoupage", "legislative",
  "depense", "depenses", "annee", "annees", "impots", "donnees", "verifie",
  "ministere", "Repertoire", "resultat", "resultats", "reel", "meme", "memes",
  "eleve", "elevee", "facon", "regulier", "irregulieres", "exterieur",
];

/* Resumes « En clair » (12/11/2026, scripts/resumes-clairs.mjs) : un resume qui contient l'un de ces mots est refuse.
   Jugement ou comparaison de valeur ; radical suivi de ses terminaisons. */
/* Frontières Unicode (27/11/2026) : avec \b, « controversé » (finale accentuée) n'était jamais refusé. */
export const JUGEMENT_RESUME = /(?<![\p{L}\d])(mieux|pires?|meilleure?s?|importante?s?|majeure?s?|historiques?|controvers[ée]e?s?|scandal\w*|excellente?s?|catastroph\w*|inacceptables?|courageu\w+|dangereu\w+|heureusement|malheureusement|enfin|bonne nouvelle|mauvaise nouvelle|il faut|on doit)(?![\p{L}\d])/giu;
/* EXCEPTIONS FACTUELLES (porteur, 26/11/2026) : « jeunes majeurs » désigne un âge légal (18 ans révolus), pas une
   importance. Ces expressions sont ôtées avant la recherche des mots de jugement ; « un enjeu majeur » reste refusé. */
export const FAITS_RESUME = /(?<![\p{L}\d])jeunes majeure?s(?![\p{L}\d])/giu;
/* JUGER UN CHIFFRE (27/11/2026, explications de budgets et de votes) : un montant ou un score de vote n'est ni
   « élevé » ni « faible » sans point de comparaison, et la source n'en donne pas. Ces mots s'ajoutent à
   JUGEMENT_RESUME pour les explications de chiffres (budget, vote). « plus » et « moins » restent permis
   (invariant 3, ADR 0002) : le contrôle des nombres refuse déjà toute moyenne ou tout chiffre inventé. */
/* Frontières Unicode, pas \b : en JavaScript, \b ne voit pas de début de mot devant une lettre accentuée (« élevée »,
   « énorme » passaient le contrôle, mesuré le 27/11/2026). */
export const JUGEMENT_CHIFFRES = /(?<![\p{L}\d])(élevée?s?|faibles?|lourde?s?|légère?s?|beaucoup|peu|seulement|trop|énorme?s?|considérables?|modestes?|raisonnables?|excessi(?:f|ve)s?|dépensi[eè]re?s?|endettée?s?|large(?:ment)?|nettement|largement|confortable?s?|inquiétante?s?|préoccupante?s?|serrée?s?|écrasante?s?|massi(?:f|ve)(?:ment|s)?)(?![\p{L}\d])/giu;

