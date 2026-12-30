/* Le client de données : chargement paresseux, cache, préchargement.
 *
 * TROIS ÉTAGES, dans cet ordre : mémoire, IndexedDB, réseau. Le réseau n'est
 * touché que si les deux premiers sont vides — c'est ce qui fait qu'un lecteur
 * hors ligne, revenu le lendemain, voit encore son département.
 *
 * UNE SEULE FONCTION COMPOSE LES ADRESSES. C'est délibéré : deux endroits qui
 * dérivent la même règle finissent toujours par diverger, et ici la règle est
 * un invariant — aucune adresse ne doit porter un code de commune.
 */
import { sha256Hex } from "./empreinte.js";
import { magasin, oublierMemoire } from "./store.js";
import { adresseFautive } from "./invariants.js";

export let BASE_DONNEES = "/data";

/* L'APPLICATION MOBILE LIT LES MEMES FICHIERS, SUR LE MEME HOTE (29/09/2026).
 * Le site les sert a cote de lui (« /data ») ; l'application, qui n'a pas
 * d'hote a elle, les lit a l'adresse publique du site. Seule la BASE change :
 * les chemins, la garde de chaque adresse (aucun code de commune) et la
 * lecture restent ceux de ce fichier, la seule fabrique d'adresses du produit.
 * Une base qui porterait elle-meme un code de commune est refusee. */
export function configurerBase(base) {
  let b = String(base || "");
  let fin = b.length;
  while (fin > 0 && b[fin - 1] === "/") fin--;
  b = b.slice(0, fin);
  if (!/^(https:\/\/[a-z0-9.-]+(:\d+)?)?(\/[A-Za-z0-9_-]+)*$/.test(b) || adresseFautive(b + "/")) {
    throw new Error("base de donnees refusee : " + base);
  }
  BASE_DONNEES = b;
}

/* DETTE DE FRAICHEUR, FERMEE LE 22/09/2026 (mission phase 3.2, §7).
 *
 * LE DEFAUT TROUVE, EN TESTANT LE PORTAGE DES ELUS LE MEME JOUR : un onglet
 * qui avait deja visite Repere gardait dans IndexedDB un `index.json` mis en
 * cache AVANT l'ajout du champ `region_code` — et affichait "aucune donnee
 * regionale publiee" pour l'Ile-de-France, qui en a pourtant une. Rien ne
 * comparait jamais la FORME du cache a celle que le code qui tourne
 * s'attend a lire. Un navigateur revenu le lendemain d'un jour ou le schema
 * a change aurait garde ce mensonge indefiniment, sans qu'aucun message
 * d'erreur ne le signale — une panne silencieuse, la plus difficile a voir.
 *
 * LE MECANISME, MINIMAL : `index.json` porte deja un champ `v` (pose par
 * extract-html.js, jamais exploite jusqu'ici). SCHEMA_ATTENDU est LA MEME
 * VALEUR, mais figee dans le CODE CLIENT — donc dans le paquet JS construit
 * a un instant donne. Si le cache et le code divergent, le cache est
 * FAUX PAR CONSTRUCTION, pas seulement perime : on le jette entierement
 * (pas seulement l'index — un departement mis en cache la meme semaine
 * appartient a la meme generation de schema) et on repart au reseau.
 *
 * CE QUE CE MECANISME NE FAIT PAS : bumper SCHEMA_ATTENDU n'est pas
 * automatique et ne doit jamais l'etre — un changement qui ne touche pas la
 * FORME des donnees (un nouveau champ optionnel, une correction de contenu)
 * n'a pas besoin de vider le cache de tout le monde. C'est une decision
 * humaine, au moment ou une extraction change reellement de forme.
 *
 * DISTINCT DE `build_id` (voir extract-html.js) : SCHEMA_ATTENDU gouverne
 * la mise au rebut du cache ; `build_id` est une provenance informative
 * (quel commit a produit ces donnees), qui change tous les jours sans
 * jamais devoir vider quoi que ce soit — sinon la mise en cache perdrait
 * tout son sens. */
export const SCHEMA_ATTENDU = 1;

/* La SEULE fabrique d'adresses du produit. */
export function adresseDepartement(dep) {
  const d = String(dep).toUpperCase();
  if (!/^(\d{2,3}|2[AB])$/.test(d)) throw new Error("code de departement invalide : " + dep);
  const url = `${BASE_DONNEES}/departments/${d}.json`;
  /* Ceinture et bretelles : la garde relit ce qu'elle vient de composer. Le jour
     ou quelqu'un ajoutera un parametre, elle le verra. */
  if (adresseFautive(url)) throw new Error("adresse fautive composee : " + url);
  return url;
}
/* Photos d'elus sous licence libre (D27, ADR 0004) : PAR DEPARTEMENT, jamais par elu. Une
   adresse par elu dirait au serveur quel elu le lecteur regarde, donc ou il habite. */
export function adressePhotosElus(dep) {
  const d = String(dep).toUpperCase();
  if (!/^(\d{2,3}|2[AB])$/.test(d)) throw new Error("code de departement invalide : " + dep);
  const url = `${BASE_DONNEES}/photos-elus/${d}.json`;
  if (adresseFautive(url)) throw new Error("adresse fautive composee : " + url);
  return url;
}
export function adresseIndex() { return `${BASE_DONNEES}/index.json`; }
/* Le fichier des deputes ne porte AUCUN code de commune, et n'est demande que
   par l'ecran qui l'affiche : la maille reste la circonscription. */
export function adresseDeputes() { return `${BASE_DONNEES}/deputes.json`; }
/* LE CATALOGUE DES SCRUTINS : ce sur quoi on a vote, sans aucune position.
   Commun a toute la France, demande une seule fois, et seulement par l'ecran
   qui affiche les votes. */
export function adresseScrutins() { return `${BASE_DONNEES}/scrutins.json`; }
/* L'INDEX DE LA BETA : nom de commune -> code INSEE, pour les huit departements
   d'Ile-de-France. Il ne sert QU'A trouver un departement : le code INSEE ne
   sort jamais de la memoire du navigateur, et aucune adresse n'est composee avec
   lui. C'est ce que garde `adresseFautive`. */
export function adresseCommunesBeta() { return `${BASE_DONNEES}/communes-beta.json`; }
/* Codes postaux -> communes (12/11/2026) : { source, codes: { "77000": ["77288"], ... } }. Un seul fichier pour
   l'Ile-de-France, jamais un code de commune dans l'adresse. Tant que la chaine de collecte ne le publie pas,
   le fichier est absent et la recherche par code postal le dit (doctrine du vide). */
export function adresseCodesPostaux() { return `${BASE_DONNEES}/codes-postaux.json`; }
/* Paris par arrondissement (17/11/2026, scripts/collecte-paris-arrondissements.mjs) : circonscriptions et maires. */
/* Les budgets votés des arrondissements (24/12/2026, ADR 0036) : un fichier à part, sous ODbL. */
export function adresseParisBudgets() { return `${BASE_DONNEES}/paris-budgets.json`; }
export function adresseParisArrondissements() { return `${BASE_DONNEES}/paris-arrondissements.json`; }
/* Resumes « En clair » des textes votes (12/11/2026) : un seul fichier national, seulement les resumes VALIDES par le
   porteur (scripts/resumes-clairs.mjs --publier). Absent ou vide : l'ecran dit « Pas encore de resume pour ce texte ». */
export function adresseResumesClairs() { return `${BASE_DONNEES}/resumes-clairs.json`; }
/* LE DÉCOUPAGE ADMINISTRATIF DES HUIT DÉPARTEMENTS D'ÎLE-DE-FRANCE (V59, bloc 1.1) :
   un seul fichier, communes actuelles, avec EPCI, EPT et population. Il porte des codes INSEE,
   comme communes-beta.json, mais il est demandé ENTIER, jamais composé avec un code de commune. */
export function adresseDecoupageIdf() { return `${BASE_DONNEES}/decoupage-idf.json`; }
/* LES GROUPES POLITIQUES DES DEPUTES (V62) : un seul fichier pour toute la France, comme les
   deputes. Sa source et sa date vivent dedans (invariant 4). */
/* Rapports dont un député est rapporteur (26/12/2026) : un fichier pour toute la France, demandé à l'ouverture de l'accordéon. */
export function adresseRapportsDeputes() { return `${BASE_DONNEES}/rapports-deputes.json`; }
export function adresseDeputesGroupes() { return `${BASE_DONNEES}/deputes-groupes.json`; }
/* LE PLAN DE L'HEMICYCLE (13/11/2026) : un seul fichier pour toute la France, la place reelle de chaque
   siege dans la salle et le depute qui l'occupe. Sa source et sa date vivent dedans (invariant 4).
   Il ne part qu'a l'ouverture de l'ecran du Parlement. */
export function adresseHemicyclePlan() { return `${BASE_DONNEES}/hemicycle-plan.json`; }
/* LES SENATEURS (13/11/2026) : un seul fichier pour toute la France, comme les deputes. Sa source, sa
   licence relevee et sa date vivent dedans (invariant 4). Il ne part qu'a l'ouverture de l'onglet Senat. */
export function adresseSenateurs() { return `${BASE_DONNEES}/senateurs.json`; }
/* LES COMPTES REGIONAUX : un seul petit fichier, commun a toute la France —
   comme scrutins.json. Les comptes DEPARTEMENTAUX, eux, vivent directement
   dans chaque paquet departemental (`adresseDepartement`) : un departement ne
   pese que 1,4 Ko de plus, et le paquet est deja telecharge pour toute autre
   raison. Une region couvre plusieurs departements — la dupliquer dans chacun
   coalescerait plus cher que ce seul fichier, encore une fois commun a la
   France entiere et jamais adresse par code de commune ou de departement. Il
   ne part qu'a l'ouverture de « Ou va l'argent ». */
export function adresseComptesRegions() { return `${BASE_DONNEES}/comptes-regions.json`; }
/* LE CONSEIL REGIONAL, UN FICHIER PAR REGION — jamais un fichier France
   entiere (mesure le 22/09/2026 : 148 Ko pour 14 regions contre 17 Ko pour
   la seule Ile-de-France, voir extract-html.js). Le code de region n'est
   PAS un code de commune ni un code de departement : deux caracteres qui
   ne peuvent jamais coincider avec un code INSEE a cinq chiffres, la meme
   propriete que la garde `adresseFautive` verifie ailleurs. */
export function adresseElusRegion(code) {
  const c = String(code);
  if (!/^\d{2}$/.test(c)) throw new Error("code de region invalide : " + code);
  const url = `${BASE_DONNEES}/elus-regions/${c}.json`;
  if (adresseFautive(url)) throw new Error("adresse fautive composee : " + url);
  return url;
}
/* LE CALENDRIER CITOYEN, PILOTE SENAT : un seul fichier, commun a toute la
   France — un agenda parlementaire n'est pas une donnee territoriale, et ne
   porte donc jamais de code de departement ni de commune. */
export function adresseCalendrierSenat() { return `${BASE_DONNEES}/calendrier-senat.json`; }
export function adresseAgendaAN() { return `${BASE_DONNEES}/agenda-an.json`; }
export function adresseScrutinsSolennels() { return `${BASE_DONNEES}/scrutins-solennels.json`; }
/* COUCHE 1, PAS COUCHE 2 — le teaser (8 plus recents, titre tronque) que
   "Ce qui se passe" charge d'emblee avec le Senat et l'Assemblee, PAS le
   detail complet des 95 (celui-ci n'arrive qu'au clic "Voir tous les
   scrutins recents", via chargerScrutinsSolennels ci-dessus). Mesure le
   23/09/2026 : 1,3-1,9 Ko contre 29,8 Ko pour le fichier complet — c'est
   cet ecart qui justifie deux fichiers plutot qu'un. */
export function adresseScrutinsSolennelsRecents() { return `${BASE_DONNEES}/scrutins-solennels-recents.json`; }
export function adresseQuestionsGouvernementIndex() { return `${BASE_DONNEES}/questions-gouvernement-index.json`; }
export function adresseQuestionGouvernementLot(lot) {
  /* Number("") et Number(null) valent 0 : une absence ne doit JAMAIS tomber sur le lot 0000. */
  if (lot === null || lot === undefined || String(lot).trim() === "") throw new Error("lot QAG invalide : " + lot);
  const n = Number(lot);
  if (!Number.isInteger(n) || n < 0 || n > 9999) throw new Error("lot QAG invalide : " + lot);
  const lotPadded = String(n).padStart(4, "0");
  return `${BASE_DONNEES}/questions-gouvernement/${lotPadded}.json`;
}
/* 09/12/2026 (porteur) : les questions écrites, publiées comme les Questions au Gouvernement (index et lots de 64). */
export function adresseQuestionsEcritesIndex() { return `${BASE_DONNEES}/questions-ecrites-index.json`; }
export function adresseQuestionsEcritesTranche(tranche) {
  const n = Number(tranche);
  if (tranche === null || tranche === undefined || String(tranche).trim() === "" || !Number.isInteger(n) || n < 0 || n > 9999) throw new Error("tranche de questions écrites invalide : " + tranche);
  const lotPadded = String(n).padStart(4, "0");
  return `${BASE_DONNEES}/questions-ecrites-tranches/${lotPadded}.json`;
}
/* 25/12/2026 : les cinq dernières questions de chaque député (chronologie de la fiche), vingt fichiers. */
export function adresseQuestionsRecentes(k) {
  if (!Number.isInteger(k) || k < 0 || k > 9999) throw new Error("fichier de questions récentes invalide : " + k);
  const fichier = String(k).padStart(4, "0");
  return `${BASE_DONNEES}/questions-recentes/${fichier}.json`;
}
export function adresseQuestionEcriteLot(lot) {
  if (lot === null || lot === undefined || String(lot).trim() === "") throw new Error("lot de questions écrites invalide : " + lot);
  const n = Number(lot);
  if (!Number.isInteger(n) || n < 0 || n > 9999) throw new Error("lot de questions écrites invalide : " + lot);
  const lotPadded = String(n).padStart(4, "0");
  return `${BASE_DONNEES}/questions-ecrites/${lotPadded}.json`;
}
export function adresseScrutinsIndex() { return `${BASE_DONNEES}/scrutins-index.json`; }
export function adresseScrutinsTranche(tranche) {
  const n = Number(tranche);
  if (tranche === null || tranche === undefined || String(tranche).trim() === "" || !Number.isInteger(n) || n < 0 || n > 9999) throw new Error("tranche de scrutins invalide : " + tranche);
  const lotPadded = String(n).padStart(4, "0");
  return `${BASE_DONNEES}/scrutins-tranches/${lotPadded}.json`;
}
export function adresseScrutinLot(lot) {
  /* Number("") et Number(null) valent 0 : une absence ne doit JAMAIS tomber sur le lot 0000. */
  if (lot === null || lot === undefined || String(lot).trim() === "") throw new Error("lot de scrutin invalide : " + lot);
  const n = Number(lot);
  if (!Number.isInteger(n) || n < 0 || n > 9999) throw new Error("lot de scrutin invalide : " + lot);
  const lotPadded = String(n).padStart(4, "0");
  return `${BASE_DONNEES}/scrutins-details/${lotPadded}.json`;
}
/* LE FIL EDITORIAL — voir lib/faits.js pour la tracabilite complete (source
   YAML -> geste humain -> outils/evenements.py -> ce fichier). Un seul
   fichier pour la France entiere, jamais un code de commune dans l'adresse :
   les evenements a l'echelle d'une commune portent leur "insee" comme CLE a
   l'interieur du fichier, jamais comme parametre de la requete. */
export function adresseEvenements() { return `${BASE_DONNEES}/evenements.json`; }
/* Agregats regionaux pre-calcules (30/10/2026) : un fichier pour toute la France, sans code de commune. */
export function adresseAgregatsRegionaux() { return `${BASE_DONNEES}/agregats-regionaux.json`; }
/* Sites des mairies d'Ile-de-France (D28, 30/10/2026) : un seul fichier, les codes INSEE sont des cles internes. */
export function adresseSitesEtat() { return `${BASE_DONNEES}/sites-etat.json`; }
export function adresseEtatDonnees() { return `${BASE_DONNEES}/etat-donnees.json`; }
export function adressePublication() { return `${BASE_DONNEES}/publication.json`; }
export function adresseCouverture() { return `${BASE_DONNEES}/couverture-idf.json`; }
export function adresseAidesConsultations() { return `${BASE_DONNEES}/aides-consultations.json`; }
export function adresseDemarches() { return `${BASE_DONNEES}/demarches-etat.json`; }
export function adresseMairies() { return `${BASE_DONNEES}/mairies-idf.json`; }
/* L'actu locale hebdomadaire des communes pilotes (D29-D31, 30/10/2026) : un seul fichier, les codes INSEE sont des cles internes. */
/* La présidentielle 2027 (09/11/2026) : quatre fichiers nationaux (candidats, débats, réunions, méta), et depuis le
   12/11/2026 (ADR 0008) les photos libres des candidats (scripts/collecte-photos-elus.mjs),
   produits par scripts/collecte-presidentielle.mjs. Un fichier vide est un état normal. */
const FICHIERS_PRESIDENTIELLE = { candidats: "PRC", debats: "PRD", meetings: "PRM", meta: "PRT", photos: "PRP" };
export function adressePresidentielle(fichier) {
  if (!Object.hasOwn(FICHIERS_PRESIDENTIELLE, fichier)) throw new Error("fichier de la présidentielle inconnu : " + fichier);
  return `${BASE_DONNEES}/presidentielle-2027/${fichier}.json`;
}
/* Flux RSS officiels des mairies (D81, ADR 0007) : seuls les flux publies, jamais le HTML d'un site. */
export function adresseActuellesRss() { return `${BASE_DONNEES}/actuelles-rss.json`; }
/* LES POSITIONS, PAR DEPARTEMENT — jamais par depute, jamais par commune. Une
   adresse par depute dirait au serveur quel elu on regarde, donc, a une
   circonscription pres, ou l'on habite. Deuxieme et derniere fabrique
   d'adresses departementales : elle passe la meme garde que la premiere. */
export function adresseVotes(dep) {
  const d = String(dep).toUpperCase();
  if (!/^(\d{2,3}|2[AB])$/.test(d)) throw new Error("code de departement invalide : " + dep);
  const url = `${BASE_DONNEES}/scrutins/${d}.json`;
  if (adresseFautive(url)) throw new Error("adresse fautive composee : " + url);
  return url;
}
/* LES PROJETS FINANCES PAR L'ETAT, PAR DEPARTEMENT — et surtout pas par
   commune. C'est la seule donnee du produit qui soit propre a UNE commune et
   non a un territoire entier : une adresse par commune aurait donc dit au
   serveur, exactement, ou habite celui qui regarde. Le paquet departemental
   porte les projets de toutes ses communes, et le tri se fait dans le
   navigateur. Troisieme et derniere fabrique d'adresses departementales. */
export function adresseProjets(dep) {
  const d = String(dep).toUpperCase();
  if (!/^(\d{2,3}|2[AB])$/.test(d)) throw new Error("code de departement invalide : " + dep);
  const url = `${BASE_DONNEES}/projets/${d}.json`;
  if (adresseFautive(url)) throw new Error("adresse fautive composee : " + url);
  return url;
}

/* CE QUI A ETE RETIRE ICI, PUIS REMIS, ET POURQUOI.
 *
 * Un chargement de `data/deputes.json` vivait a cet endroit. Il partait au
 * reseau des l'ouverture de l'application — 87 Ko avant meme le choix d'un
 * departement — sans cache, sans test de coupure reseau, et l'ecran qui devait
 * l'afficher ne le lisait jamais. Surtout : ce fichier ne declarait ni
 * producteur, ni licence, ni date, alors que l'invariant 4 exige que chaque
 * information affichee porte sa source. Il a donc ete retire.
 *
 * Il revient le 28 aout 2026, avec les quatre choses qui lui manquaient : le
 * releve est versionne dans scripts/deputes.json avec son producteur, sa
 * licence, sa legislature et sa date, l'extraction refuse de publier un fichier
 * qui n'en porterait pas, et il traverse maintenant les trois etages — memoire,
 * IndexedDB, reseau — comme un departement. Il ne part QUE si le lecteur ouvre
 * « Qui decide » : le premier ecran ne le demande pas.
 */

const enVol = new Map();   /* dédoublonne les requêtes simultanées */

export const ETATS = Object.freeze({
  ABSENT: "absent", EN_COURS: "en cours", SERVI: "servi",
  ECHEC: "echec", HORS_LIGNE: "hors ligne", INTROUVABLE: "introuvable",
  INVALIDE: "invalide", ILLISIBLE: "illisible",
});

/* Les phrases de la doctrine du vide. Chaque état a la sienne, et elles disent
   des choses DIFFÉRENTES : confondre « pas encore arrivé » avec « la source ne
   le porte pas » ferait mentir le produit à l'endroit où il demande d'être cru.
   QUATRE CAUSES D'ECHEC, QUATRE PHRASES (30/09/2026) : le reseau n'a pas
   abouti (ECHEC), l'appareil se sait hors ligne (HORS_LIGNE), le fichier
   manque (INTROUVABLE, 404), ou le serveur a repondu autre chose qu'un jeu de
   donnees (INVALIDE : page HTML servie en 200, JSON illisible). Jusqu'ici ce
   dernier cas disait « Repère n'a pas réussi à joindre le serveur » : faux, le
   serveur avait repondu. */
export const PHRASES = Object.freeze({
  [ETATS.EN_COURS]: {
    titre: "Chargement des données de votre département.",
    corps: "Quelques centaines de kilo-octets. Ensuite, Repère fonctionne sans réseau.",
  },
  [ETATS.ECHEC]: {
    titre: "Repère n'a pas réussi à joindre le serveur.",
    corps: "Pour afficher les données de votre département, vérifiez votre connexion et réessayez.",
    action: "Réessayer",
  },
  [ETATS.HORS_LIGNE]: {
    titre: "Vous êtes hors ligne, et ce département n'a jamais été téléchargé sur cet appareil.",
    corps: "Il le sera à votre prochaine connexion. Rien ne se perdra entre-temps.",
  },
  [ETATS.INTROUVABLE]: {
    titre: "Ce département ne figure pas dans le découpage publié.",
    corps: "Le réseau fonctionne : c'est le fichier qui manque, et c'est de notre côté.",
    lien: { texte: "Voir la source officielle", url: "https://www.data.gouv.fr/" },
  },
  /* CINQUIÈME CAUSE (27/11/2026, audit V1) : tous les fichiers sont arrivés, mais leur lecture a levé une erreur
     (donnée inattendue, navigateur ancien, défaut de Repère). Avant, l'écran disait « n'a pas réussi à joindre le
     serveur » : faux, le réseau avait répondu. On ne prétend pas savoir laquelle des trois causes : on le dit. */
  [ETATS.ILLISIBLE]: {
    titre: "Les données de votre département sont arrivées, mais Repère n'a pas pu les lire.",
    corps: "Le réseau fonctionne. L'erreur vient de Repère ou de ce navigateur : réessayer suffit parfois ; sinon, la signaler aide à la corriger.",
    action: "Réessayer",
  },
  [ETATS.INVALIDE]: {
    titre: "Le serveur a répondu, mais pas avec les données attendues.",
    corps: "Le réseau fonctionne : c'est le fichier publié qui pose problème, et c'est de notre côté.",
    action: "Réessayer",
  },
});

/* TOUJOURS UNE VERSION A JOUR, JAMAIS UNE COPIE PRISE POUR NEUVE (30/09/2026).
   Chaque demande passe outre les caches HTTP et celui du service worker
   (`cache: "no-cache"`, que sw.js sert reseau d'abord). Faille trouvee apres
   #58 : un fichier absent du magasin etait demande sans cette consigne ; le
   service worker rendait alors sa vieille copie, que ce client notait comme
   « generation courante » — une donnee ancienne presentee comme actuelle.
   Quand le reseau echoue, sw.js rend sa copie en la MARQUANT (en-tete
   x-repere-secours) : ce client la sert, mais comme publication precedente. */
/* INTEGRITE (01/12/2026, mega-patch securite, lot A, couche 3). Le manifeste `empreintes.json`, publie a cote des
   donnees, donne l'empreinte SHA-256 de chaque fichier. Un fichier qui en differe, ou qui n'y figure pas, est refuse
   (etat INVALIDE) : jamais affiche, jamais garde. Le manifeste est lu une fois par session, relu une fois si un
   ecart apparait (une publication a pu paraitre pendant la session). Absent ou illisible : verification impossible,
   le fichier est servi comme avant (limite ecrite dans docs/SECURITY-AUDIT.md). Ce controle attrape une copie
   corrompue, partielle ou d'une autre generation ; il ne protege pas contre un attaquant maitre de l'origine,
   c'est le role du manifeste commite dans Git, verifie au build (apps/mobile/scripts/miroir-donnees.mjs). */
/* L'AVANCE (23/12/2026, apps/mobile/scripts/ouverture-web.mjs) : la page web demande quelques fichiers avant l'arrivée du
   code. Une réponse d'avance sert UNE fois, avec les mêmes contrôles ; en échec ou trop lente, la demande ordinaire part. */
async function demander(url, options) {
  const avance = globalThis.repereAvance;
  const prise = avance && Object.hasOwn(avance, url) ? avance[url] : null;
  if (prise) {
    delete avance[url];
    const coupe = new Promise((_, non) => options.signal.addEventListener("abort", () => non(new Error("délai dépassé")), { once: true }));
    const rep = await Promise.race([prise.catch(() => null), coupe]);
    if (rep && rep.ok) return rep;
  }
  return fetch(url, options);
}
let manifesteEnCours = null, manifesteRelu = false;
function manifesteSession(forcer = false) {
  if (manifesteEnCours && !forcer) return manifesteEnCours;
  manifesteEnCours = (async () => {
    const ctrl = new AbortController();
    const minuteur = setTimeout(() => ctrl.abort(), 8000);
    try {
      const rep = await demander(`${BASE_DONNEES}/empreintes.json`, { credentials: "omit", signal: ctrl.signal, cache: "no-cache" });
      if (!rep.ok || (rep.headers.get("content-type") || "").indexOf("json") === -1) return null;
      const m = JSON.parse(await rep.text());
      return m && m.v === 1 && m.algorithme === "sha256" && m.fichiers && typeof m.fichiers === "object" ? m : null;
    } catch { return null; } finally { clearTimeout(minuteur); }
  })();
  return manifesteEnCours;
}
async function verifierEmpreinte(url, texte) {
  const prefixe = BASE_DONNEES + "/";
  if (!url.startsWith(prefixe)) return;
  const chemin = url.slice(prefixe.length);
  /* index.json n'est pas verifie : il est lu a CHAQUE ouverture, avant tout choix, et le verifier chargerait le
     manifeste sur le premier ecran (plafond 120 Ko, tests/runtime.test.mjs). Il ne porte que la generation et la
     liste des departements ; chaque fichier de donnees affiche, lui, est verifie. */
  if (chemin === "empreintes.json" || chemin === "index.json") return;
  let m = await manifesteSession();
  if (!m) return;
  const h = await sha256Hex(texte);
  if (m.fichiers[chemin] === h) return;
  if (!manifesteRelu) {
    manifesteRelu = true;
    m = await manifesteSession(true);
    if (!m || m.fichiers[chemin] === h) return;
  }
  const e = new Error(m.fichiers[chemin] ? `empreinte differente du manifeste : ${chemin}` : `fichier absent du manifeste d'empreintes : ${chemin}`);
  e.etat = ETATS.INVALIDE;
  throw e;
}

async function auReseau(url, delaiMs) {
  /* lu en parallele du premier fichier de donnees : aucune attente ajoutee ; jamais pour l'index (voir ci-dessus) */
  if (url !== adresseIndex() && url.startsWith(BASE_DONNEES + "/")) manifesteSession().catch(() => {});
  const ctrl = new AbortController();
  const minuteur = setTimeout(() => ctrl.abort(), delaiMs);
  let rep;
  try {
    rep = await demander(url, { credentials: "omit", signal: ctrl.signal, cache: "no-cache" });
  } catch (e) {
    clearTimeout(minuteur);
    throw e;   /* reseau coupe, delai depasse : ECHEC */
  }
  try {
    if (rep.status === 404) { const e = new Error("introuvable"); e.etat = ETATS.INTROUVABLE; throw e; }
    if (!rep.ok) throw new Error("HTTP " + rep.status);
    const type = rep.headers.get("content-type") || "";
    /* Une page d'erreur renvoyée en 200 par un hébergeur n'est pas un jeu de
       données. Le produit a déjà été cassé une fois par ce cas exact. */
    if (type.indexOf("json") === -1) { const e = new Error("type inattendu : " + type); e.etat = ETATS.INVALIDE; throw e; }
    const texte = await rep.text();
    await verifierEmpreinte(url, texte);
    let donnees;
    try { donnees = JSON.parse(texte); }
    catch (err) { const e = new Error("JSON illisible : " + err.message); e.etat = ETATS.INVALIDE; throw e; }
    return { donnees, secours: !!(rep.headers.get("x-repere-secours")) };
  } finally { clearTimeout(minuteur); }
}

const horsLigne = () => typeof navigator !== "undefined" && navigator.onLine === false;

/* LA GENERATION DES DONNEES — CE QUI FAIT QU'UN CACHE SE RAFRAICHIT (30/09/2026).
 *
 * LE DEFAUT, TROUVE EN LISANT CE FICHIER : chaque chargement lisait le magasin
 * d'abord et ne touchait JAMAIS le reseau si le magasin repondait. Seul un
 * changement de schema (decision humaine, SCHEMA_ATTENDU) le vidait. Un
 * lecteur venu une fois gardait donc pour toujours les elus et les comptes de
 * sa premiere visite, alors que la chaine publie chaque nuit : un maire change,
 * un exercice corrige, rien ne lui parvenait. Et le service worker, qui sert
 * lui aussi le cache d'abord, avait une visite de retard.
 *
 * LA REGLE : `index.json` est redemande au reseau a chaque ouverture (17 Ko).
 * Sa date de construction (`build.construit_le`) est la GENERATION courante.
 * Chaque fichier garde note de la generation sous laquelle il a ete recu
 * (cle `socle:GEN` du magasin, qui passe la garde). Un fichier d'une autre
 * generation est redemande au reseau ; si le reseau echoue, le fichier garde
 * est servi quand meme, marque `perime`, pour que l'ecran puisse le dire —
 * jamais un ecran vide a la place d'une donnee presente.
 *
 * HORS LIGNE, rien ne change : l'index garde donne la generation, et tout ce
 * qui a ete recu sous elle est servi depuis l'appareil. */
/* INVARIANT 9 — FRAICHEUR (decision du porteur, 30/09/2026). Trois etats,
 * toujours distinguables a l'ecran :
 *   ACTUELLE    l'index vient du reseau (la publication courante est connue)
 *               et rien de ce qui est affiche n'est d'une generation anterieure ;
 *   PRECEDENTE  au moins un fichier affiche date d'une publication precedente
 *               (le reseau n'a pas permis de le mettre a jour), ou une
 *               publication plus recente est parue depuis l'ouverture ;
 *   INCONNUE    l'index n'a pas pu etre verifie aupres du serveur : on ne
 *               pretend pas que c'est a jour.
 * EN_COURS tant que l'index n'a pas repondu (rien a dire encore). Le site et
 * l'application affichent les MEMES phrases (PHRASES_FRAICHEUR). */
export const FRAICHEUR = Object.freeze({
  EN_COURS: "en cours", ACTUELLE: "actuelle", PRECEDENTE: "precedente", INCONNUE: "inconnue",
});
export const PHRASES_FRAICHEUR = Object.freeze({
  [FRAICHEUR.PRECEDENTE]: {
    titre: "Une partie de ce qui s'affiche date d'une publication précédente.",
    corps: "Le réseau n'a pas permis de tout mettre à jour. Rien n'est inventé : ces données ont été publiées, mais ce ne sont pas les dernières.",
  },
  [FRAICHEUR.INCONNUE]: {
    titre: "Repère n'a pas pu vérifier s'il existe une publication plus récente.",
    corps: "Sans connexion au serveur, ce qui s'affiche est la dernière publication reçue sur cet appareil.",
  },
  nouvelle: {
    titre: "Une publication plus récente est disponible.",
    corps: "Ce qui s'affiche date de la publication précédente.",
    action: "Mettre à jour",
  },
});
/* LA DATE DE LA PUBLICATION AFFICHEE (29/10/2026). « Publication précédente »
   ne dit ni laquelle, ni depuis quand : le lecteur doit savoir la date de ce
   qu'il voit. Même formulation sur le site et sur l'application. */
const MOIS_FR = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
function jourPublication(generation) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(generation || ""));
  if (!m) return null;
  const [an, mois, jour] = [Number(m[1]), Number(m[2]), Number(m[3])];
  /* une date doit EXISTER (pas de 13e mois, pas de 31 avril) : sinon, aucune date */
  const reelle = new Date(Date.UTC(an, mois - 1, jour));
  if (reelle.getUTCFullYear() !== an || reelle.getUTCMonth() !== mois - 1 || reelle.getUTCDate() !== jour) return null;
  return jour + " " + MOIS_FR[mois - 1] + " " + an;
}
/* « MIS À JOUR IL Y A X JOURS » — décision du porteur du 16/11/2026 (audit UI, vague 2, tâche 5) ;
   « Dernière publication reçue il y a X jours » quand rien n'a pu être vérifié (voir recueIlYa).
   Remplace « Publication du … » et « … la dernière publication reçue sur cet appareil », qui était
   faux à la première visite hors ligne (rien n'avait été reçu). Le TITRE reste : il dit lequel des
   trois états de l'invariant 9 s'applique (précédente, impossible à vérifier, nouvelle parue).
   X : jours écoulés depuis la publication affichée, à l'heure de Paris. */
export const PAS_ENCORE_RECU = "Pas encore de publication sur cet appareil.";
export function joursDepuis(generation, maintenant) {
  if (!jourPublication(generation)) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(generation));
  const p = {};
  for (const x of new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" })
    .formatToParts(maintenant instanceof Date ? maintenant : new Date())) p[x.type] = x.value;
  const n = Math.round((Date.UTC(Number(p.year), Number(p.month) - 1, Number(p.day)) - Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]))) / 864e5);
  return n < 0 ? null : n;
}
export const misAJour = n => (n === 0 ? "Mis à jour aujourd'hui." : `Mis à jour il y a ${n} jour${n > 1 ? "s" : ""}.`);
/* « IMPOSSIBLE À VÉRIFIER » NE DIT JAMAIS « MIS À JOUR » (choix du porteur du 16/11/2026, sur la garde de
   l'invariant 9 de parcours-web) : on dit depuis quand la publication gardée a été reçue, pas qu'elle est à jour. */
export const recueIlYa = n => (n === 0 ? "Dernière publication reçue aujourd'hui." : `Dernière publication reçue il y a ${n} jour${n > 1 ? "s" : ""}.`);
export function phraseFraicheur(e, maintenant) {
  const base = e.nouvelle ? PHRASES_FRAICHEUR.nouvelle : PHRASES_FRAICHEUR[e.etat];
  if (!base) return null;
  if (!e.generation) return { ...base, corps: PAS_ENCORE_RECU };
  const n = joursDepuis(e.generation, maintenant);
  /* une génération illisible : aucune date inventée, la phrase d'origine reste */
  if (n === null) return base;
  return { ...base, corps: e.etat === FRAICHEUR.INCONNUE && !e.nouvelle ? recueIlYa(n) : misAJour(n) };
}
let indexVerifie = null;                 /* null : pas encore de reponse */
let nouvelleParue = false;
const clesPrecedentes = new Set();
const abonnes = new Set();
function annoncer() { const e = etatFraicheur(); abonnes.forEach(f => { try { f(e); } catch { /* un abonne en faute n'en prive pas les autres */ } }); }
export function etatFraicheur() {
  if (indexVerifie === null) return { etat: FRAICHEUR.EN_COURS, nouvelle: false, generation: GENERATION };
  if (nouvelleParue) return { etat: FRAICHEUR.PRECEDENTE, nouvelle: true, generation: GENERATION };
  if (!indexVerifie) return { etat: FRAICHEUR.INCONNUE, nouvelle: false, generation: GENERATION };
  return { etat: clesPrecedentes.size ? FRAICHEUR.PRECEDENTE : FRAICHEUR.ACTUELLE, nouvelle: false, generation: GENERATION };
}
/* 31/12/2026 : l'abonné reçoit l'état courant tout de suite. Sinon, une annonce faite entre le premier rendu d'un écran
   et son abonnement (useEffect) était perdue jusqu'à la suivante : la date de publication pouvait ne jamais s'afficher. */
export function surFraicheur(f) { abonnes.add(f); try { f(etatFraicheur()); } catch { /* même règle que annoncer() */ } return () => abonnes.delete(f); }
function marquer(cle, precedente) {
  const avant = clesPrecedentes.has(cle);
  if (precedente) clesPrecedentes.add(cle); else clesPrecedentes.delete(cle);
  if (avant !== precedente) annoncer();
}

/* REVERIFIER EN COURS DE ROUTE — un onglet ou une application ouverts
   plusieurs jours ne redemandaient jamais l'index (faille F-2, 30/09/2026).
   Appele au retour du lecteur (onglet redevenu visible, application revenue
   au premier plan). Rend true si une publication plus recente est parue : ce
   qui est a l'ecran date alors de la precedente, et l'ecran le dit. Jamais de
   rechargement automatique : le lecteur decide. */
export async function verifierPublication() {
  const avant = GENERATION;
  indexSession = null;
  const r = await chargerIndex();
  if (r.depuis === "reseau" && avant && GENERATION && GENERATION !== avant) {
    nouvelleParue = true; annoncer(); return true;
  }
  return false;
}
/* Le lecteur a demande la mise a jour : l'ecran va relire sous la nouvelle
   generation. */
export function publicationPriseEnCompte() {
  if (nouvelleParue) { nouvelleParue = false; annoncer(); }
}

const CLE_GENERATIONS = "socle:GEN";
let GENERATION = null;
let indexSession = null;       /* l'index de cette session, une fois etabli */
let indexEnCours = null;
let fileGenerations = Promise.resolve();
const generationDe = ix => (ix && ix.build && ix.build.construit_le) || (ix && ix.genere_le) || null;

async function generationsGardees() {
  const g = await magasin.lire(CLE_GENERATIONS).catch(() => null);
  return g && g.cles && typeof g.cles === "object" ? g.cles : {};
}
/* Les notes de generation s'ecrivent l'une apres l'autre : huit fichiers recus
   en meme temps ne doivent pas s'ecraser mutuellement leur note. */
function noterGeneration(cle) {
  const g = GENERATION;
  if (!g) return Promise.resolve();
  fileGenerations = fileGenerations.then(async () => {
    const cles = await generationsGardees();
    await magasin.ecrire(CLE_GENERATIONS, { cles: { ...cles, [cle]: g } }).catch(() => {});
  }).catch(() => {});
  return fileGenerations;
}

/* L'INDEX : redemande au reseau a chaque session, le magasin en secours.
 *
 * Il survit a la coupure, comme les departements (defaut mesure et corrige le
 * 22/09 : sans lui, hors ligne, l'application affichait « Repere n'a pas reussi
 * a joindre le serveur » au-dessus de donnees presentes). La garde de schema
 * reste : un index en cache dont le schema ne correspond plus a SCHEMA_ATTENDU
 * est FAUX PAR CONSTRUCTION, et tout le magasin est jete. */
export async function chargerIndex({ delaiMs = 8000 } = {}) {
  if (indexSession) return indexSession;
  if (indexEnCours) return indexEnCours;
  indexEnCours = (async () => {
    const cle = "socle:IDX";
    let enCache = await magasin.lire(cle);
    if (enCache && enCache.v !== SCHEMA_ATTENDU) {
      /* `enCache.v` peut manquer (cache d'avant ce champ) : `!==` le traite
         comme un schema different, ce qui est voulu. Un echec de `vider()`
         n'empeche pas de continuer : la lecture reseau republiera sous les
         memes cles. */
      await magasin.vider().catch(() => {});
      enCache = null;
    }
    const retenir = (r) => {
      GENERATION = generationDe(r.donnees);
      if (r.depuis === "reseau") indexSession = r;
      indexVerifie = r.depuis === "reseau";
      annoncer();
      return r;
    };
    if (horsLigne()) {
      if (enCache) return retenir({ etat: ETATS.SERVI, donnees: enCache, depuis: "cache" });
      indexVerifie = false; annoncer();
      return { etat: ETATS.HORS_LIGNE, donnees: null };
    }
    try {
      /* Avec un index garde, on n'attend pas le reseau plus de trois secondes. */
      const { donnees, secours } = await auReseau(adresseIndex(), enCache ? Math.min(delaiMs, 3000) : delaiMs);
      /* La copie de secours du service worker n'est pas une verification. */
      if (secours) return retenir({ etat: ETATS.SERVI, donnees: enCache || donnees, depuis: "cache" });
      await magasin.ecrire(cle, donnees).catch(() => {});
      return retenir({ etat: ETATS.SERVI, donnees, depuis: "reseau" });
    } catch (e) {
      if (enCache) return retenir({ etat: ETATS.SERVI, donnees: enCache, depuis: "cache", raison: e.message });
      indexVerifie = false; annoncer();
      return { etat: e.etat || ETATS.ECHEC, donnees: null, raison: e.message };
    }
  })();
  try { return await indexEnCours; } finally { indexEnCours = null; }
}

/* Charge un département. Ne relance JAMAIS toute seule après un échec : une
   relance invisible dans un tunnel est un cul-de-sac pour le lecteur. */
export async function chargerDepartement(dep, { delaiMs = 8000 } = {}) {
  return chargerSocle("dep:" + String(dep).toUpperCase(), adresseDepartement(dep), delaiMs);
}

/* LES DÉPUTÉS, comme l'index et les départements : mémoire, magasin, réseau.
 *
 * Un seul fichier pour toute la France — 53 Ko —, demandé une seule fois, et
 * seulement par l'écran « Qui décide ». Hors ligne sans l'avoir jamais reçu, on
 * ne ment pas : l'état revient HORS_LIGNE et l'écran écrit une phrase, pas un
 * nom deviné. */
export async function chargerDeputes({ delaiMs = 8000 } = {}) {
  return chargerSocle("socle:DEP", adresseDeputes(), delaiMs);
}

/* LE CATALOGUE ET LES POSITIONS, memoire -> IndexedDB -> reseau, comme le reste.
 *
 * Deux fichiers et non un seul : le catalogue (28 Ko) est le meme pour tout le
 * monde, les positions d'un departement pesent moins de deux kilo-octets. Un
 * lecteur qui change de commune dans son departement ne retelecharge rien.
 *
 * Ils ne partent QUE si le lecteur deplie « Comment il a vote » : ni le premier
 * ecran, ni « Qui decide » a l'ouverture ne les demandent. */
/* 11 Ko compresses, demandes au premier ecran et une seule fois. C'est ce qui
   permet de taper « Bagnolet » sans savoir qu'on habite dans le 93 : voir la
   mesure des dix etapes en tete de scripts/extract-html.js. */
export async function chargerCommunesBeta({ delaiMs = 8000 } = {}) {
  return chargerSocle("socle:CMB", adresseCommunesBeta(), delaiMs);
}
export async function chargerCodesPostaux({ delaiMs = 8000 } = {}) {
  return chargerSocle("socle:CPO", adresseCodesPostaux(), delaiMs);
}
export async function chargerParisArrondissements({ delaiMs = 8000 } = {}) {
  return chargerSocle("socle:PAR", adresseParisArrondissements(), delaiMs);
}
export async function chargerParisBudgets({ delaiMs = 8000 } = {}) {
  return chargerSocle("socle:PBU", adresseParisBudgets(), delaiMs);
}
export async function chargerResumesClairs({ delaiMs = 8000 } = {}) {
  return chargerSocle("socle:RCL", adresseResumesClairs(), delaiMs);
}
/* Le découpage IDF (V59) : mémoire, magasin, réseau, comme les autres fichiers partagés. */
export async function chargerDecoupageIdf({ delaiMs = 8000 } = {}) {
  return chargerSocle("socle:DIDF", adresseDecoupageIdf(), delaiMs);
}
export async function chargerRapportsDeputes({ delaiMs = 8000 } = {}) {
  return chargerSocle("socle:RAP", adresseRapportsDeputes(), delaiMs);
}
export async function chargerDeputesGroupes({ delaiMs = 8000 } = {}) {
  return chargerSocle("socle:DGRP", adresseDeputesGroupes(), delaiMs);
}
export async function chargerHemicyclePlan({ delaiMs = 8000 } = {}) {
  return chargerSocle("socle:HPLAN", adresseHemicyclePlan(), delaiMs);
}
/* 28/12/2026 (ADR 0047) : l'adresse de la page HATVP des parlementaires, un seul fichier pour tous. */
export function adresseHatvp() { return `${BASE_DONNEES}/hatvp.json`; }
export async function chargerHatvp({ delaiMs = 8000 } = {}) {
  return chargerSocle("socle:HAT", adresseHatvp(), delaiMs);
}
export async function chargerSenateurs({ delaiMs = 8000 } = {}) {
  return chargerSocle("socle:SEN", adresseSenateurs(), delaiMs);
}
export async function chargerComptesRegions({ delaiMs = 8000 } = {}) {
  return chargerSocle("socle:CTR", adresseComptesRegions(), delaiMs);
}
export async function chargerElusRegion(code, { delaiMs = 8000 } = {}) {
  return chargerSocle("reg:" + String(code).toUpperCase(), adresseElusRegion(code), delaiMs);
}
export async function chargerCatalogueScrutins({ delaiMs = 8000 } = {}) {
  return chargerSocle("socle:SCR", adresseScrutins(), delaiMs);
}
/* DÉLIBÉRATIONS (porteur, 09/12/2026) : un paquet par département, comme les projets (invariant 2 : l'adresse ne dit
   jamais la commune). Demandé seulement à l'ouverture de la page d'une commune, jamais au lancement (le paquet de
   l'Essonne pèse 157 Ko compressé, mesuré le 09/12). */
export function adresseDeliberations(dep) {
  const d = String(dep ?? "").toUpperCase();
  if (!/^(\d{2,3}|2[AB])$/.test(d)) throw new Error("code de departement invalide : " + dep);
  const url = `${BASE_DONNEES}/deliberations/${d}.json`;
  if (adresseFautive(url)) throw new Error("adresse fautive composee : " + url);
  return url;
}
export async function chargerDeliberations(dep, { delaiMs = 15000 } = {}) {
  return chargerSocle("delib:" + String(dep).toUpperCase(), adresseDeliberations(dep), delaiMs);
}
/* INSEE (porteur, 09/12/2026) : le chômage au sens du recensement des communes d'Île-de-France, un seul fichier (16 Ko),
   comme le découpage : l'adresse ne dit jamais la commune lue. */
export function adresseInseeIdf() { return `${BASE_DONNEES}/insee-idf.json`; }
export async function chargerInseeIdf({ delaiMs = 8000 } = {}) {
  return chargerSocle("socle:INS", adresseInseeIdf(), delaiMs);
}
export async function chargerVotes(dep, { delaiMs = 8000 } = {}) {
  return chargerSocle("vote:" + String(dep).toUpperCase(), adresseVotes(dep), delaiMs);
}
export async function chargerProjets(dep, { delaiMs = 8000 } = {}) {
  return chargerSocle("proj:" + String(dep).toUpperCase(), adresseProjets(dep), delaiMs);
}
/* LES TRAVAUX DU SÉNAT (16/12/2026, chantier Sénat). Un index, puis un fichier par catégorie (textes et rapports par
   année, questions par mois), demandé à l'ouverture de la catégorie ; un fichier par sénateur, demandé à l'ouverture de
   sa fiche. Les chemins viennent de l'index publié : la fabrique n'accepte que senat/travaux/<nom>.json, et le
   matricule du Sénat (cinq chiffres et une lettre), jamais un code de commune (invariant 2). */
function nomTravauxSenat(nom) {
  const n = String(nom ?? "").replace(/^senat\/travaux\//, "").replace(/\.json$/, "");
  if (!/^[a-z]+(-\d{4}(-\d{2})?)?$/.test(n)) throw new Error("fichier de travaux du Senat invalide : " + nom);
  return n;
}
export function adresseTravauxSenat(nom = "index") {
  const n = nomTravauxSenat(nom);
  return `${BASE_DONNEES}/senat/travaux/${n}.json`;
}
export async function chargerTravauxSenat(nom = "index", { delaiMs = 12000 } = {}) {
  return chargerSocle("sen-t:" + nomTravauxSenat(nom), adresseTravauxSenat(nom), delaiMs);
}
export function adresseFicheSenateur(matricule) {
  const m = String(matricule ?? "").toUpperCase();
  if (!/^\d{5}[A-Z]$/.test(m)) throw new Error("matricule du Senat invalide : " + matricule);
  return `${BASE_DONNEES}/senat/senateurs/${m}.json`;
}
export async function chargerFicheSenateur(matricule, { delaiMs = 12000 } = {}) {
  return chargerSocle("sen-f:" + String(matricule).toUpperCase(), adresseFicheSenateur(matricule), delaiMs);
}
/* LES RAPPORTS PUBLICS (28/12/2026) : un index, puis un fichier par année, demandé à l'ouverture de l'année. */
function nomRapportsPublics(nom) {
  if (!/^(index|\d{4})$/.test(String(nom))) throw new Error("fichier de rapports publics invalide : " + nom);
  return String(nom);
}
export function adresseRapportsPublics(nom = "index") {
  const n = nomRapportsPublics(nom);
  return `${BASE_DONNEES}/rapports-publics/${n}.json`;
}
export async function chargerRapportsPublics(nom = "index", { delaiMs = 12000 } = {}) {
  return chargerSocle("rap-p:" + nomRapportsPublics(nom), adresseRapportsPublics(nom), delaiMs);
}
/* La photo d'un sénateur (D27) : Wikimedia Commons sous licence libre, un fichier par sénateur, demandé à l'ouverture
   de sa fiche (condition 5 du porteur). Un sénateur sans photo : 404, et la fiche garde ses initiales. */
export function adressePhotoSenateur(matricule) {
  const m = String(matricule ?? "").toUpperCase();
  if (!/^\d{5}[A-Z]$/.test(m)) throw new Error("matricule du Senat invalide : " + matricule);
  return `${BASE_DONNEES}/senat/photos/${m}.json`;
}
export async function chargerPhotoSenateur(matricule, { delaiMs = 8000 } = {}) {
  return chargerSocle("sen-p:" + String(matricule).toUpperCase(), adressePhotoSenateur(matricule), delaiMs);
}
export async function chargerCalendrierSenat({ delaiMs = 8000 } = {}) {
  return chargerSocle("socle:CAL", adresseCalendrierSenat(), delaiMs);
}
export async function chargerAgendaAN({ delaiMs = 8000 } = {}) {
  return chargerSocle("socle:AGA", adresseAgendaAN(), delaiMs);
}
export async function chargerScrutinsSolennels({ delaiMs = 8000 } = {}) {
  return chargerSocle("socle:SOL", adresseScrutinsSolennels(), delaiMs);
}
export async function chargerScrutinsSolennelsRecents({ delaiMs = 8000 } = {}) {
  return chargerSocle("socle:SOR", adresseScrutinsSolennelsRecents(), delaiMs);
}
/* 20 s (8 avant le 09/12/2026) : l'index pèse 706 Ko, quatre fois un fichier de département ; sur un réseau mobile
   moyen, 8 s ne suffisaient pas et l'écran disait « pas encore sur cet appareil ». */
export async function chargerQuestionsGouvernementIndex({ delaiMs = 20000 } = {}) {
  return chargerSocle("socle:QGI", adresseQuestionsGouvernementIndex(), delaiMs);
}
export async function chargerQuestionGouvernementLot(lot, { delaiMs = 8000 } = {}) {
  return chargerSocle("socle:QGL:" + String(lot), adresseQuestionGouvernementLot(lot), delaiMs);
}
/* L'index des questions ecrites (22/12/2026) : la tete porte les plus recentes ; les tranches portent tout, demandees trois
   par trois et seulement si `complet`. Une tranche manque : la liste n'est pas dite complete, elle est en echec. Un index
   d'avant le decoupage (sans `tranches`) est deja entier. */
async function reunirTranches(tete, liste, charger) {
  const n = tete.donnees ? Number(tete.donnees.tranches) || 0 : 0;
  if (!n) return tete;
  const morceaux = [];
  for (let i = 0; i < n; i += 3) {
    const lot = await Promise.all([i, i + 1, i + 2].filter(k => k < n).map(charger));
    const rate = lot.find(r => !r.donnees || !Array.isArray(r.donnees[liste]));
    if (rate) return { etat: rate.etat === ETATS.SERVI ? ETATS.ECHEC : rate.etat, donnees: null, raison: "tranche manquante" };
    morceaux.push(...lot.map(r => r.donnees[liste]));
  }
  return { ...tete, donnees: { ...tete.donnees, [liste]: morceaux.flat() } };
}
export async function chargerQuestionsEcritesIndex({ delaiMs = 20000, complet = true } = {}) {
  const tete = await chargerSocle("socle:QEI", adresseQuestionsEcritesIndex(), delaiMs);
  return complet ? reunirTranches(tete, "questions", k => chargerQuestionsEcritesTranche(k, { delaiMs })) : tete;
}
export async function chargerQuestionsEcritesTranche(lot, { delaiMs = 20000 } = {}) {
  return chargerSocle("socle:QET:" + String(lot), adresseQuestionsEcritesTranche(lot), delaiMs);
}
export async function chargerQuestionsRecentes(lot, { delaiMs = 8000 } = {}) {
  return chargerSocle("socle:QER:" + String(lot), adresseQuestionsRecentes(lot), delaiMs);
}
export async function chargerQuestionEcriteLot(lot, { delaiMs = 8000 } = {}) {
  return chargerSocle("socle:QEL:" + String(lot), adresseQuestionEcriteLot(lot), delaiMs);
}
/* 23/12/2026 (#212) : meme decoupage que les questions ecrites. */
export async function chargerScrutinsIndex({ delaiMs = 20000, complet = true } = {}) {
  const tete = await chargerSocle("socle:SOI", adresseScrutinsIndex(), delaiMs);
  return complet ? reunirTranches(tete, "scrutins", k => chargerScrutinsTranche(k, { delaiMs })) : tete;
}
export async function chargerScrutinsTranche(lot, { delaiMs = 20000 } = {}) {
  return chargerSocle("socle:SOIT:" + String(lot), adresseScrutinsTranche(lot), delaiMs);
}
export async function chargerScrutinLot(lot, { delaiMs = 8000 } = {}) {
  return chargerSocle("socle:SOLT:" + String(lot), adresseScrutinLot(lot), delaiMs);
}
export async function chargerEvenements({ delaiMs = 8000 } = {}) {
  return chargerSocle("socle:EVT", adresseEvenements(), delaiMs);
}
export async function chargerPhotosElus(dep, { delaiMs = 8000 } = {}) {
  return chargerSocle("photos:" + String(dep).toUpperCase(), adressePhotosElus(dep), delaiMs);
}
export async function chargerPresidentielle(fichier, { delaiMs = 8000 } = {}) {
  return chargerSocle("socle:" + FICHIERS_PRESIDENTIELLE[fichier], adressePresidentielle(fichier), delaiMs);
}
export async function chargerActuellesRss({ delaiMs = 8000 } = {}) {
  return chargerSocle("socle:RSS", adresseActuellesRss(), delaiMs);
}
/* L'état de chaque famille de données (24/12/2026) : lu à l'ouverture de l'écran « Sources » seulement. */
export async function chargerEtatDonnees({ delaiMs = 8000 } = {}) {
  return chargerSocle("socle:ETA", adresseEtatDonnees(), delaiMs);
}
/* L'état de la publication (25/12/2026). JAMAIS gardé dans le magasin : une version remise en ligne « désynchro » a la même génération que la
   précédente, une copie gardée dirait donc « tout va bien ». Absent ou hors ligne : null, et l'écran écrit qu'il ne peut pas vérifier. */
export async function chargerPublication({ delaiMs = 8000 } = {}) {
  if (horsLigne()) return null;
  try { return (await auReseau(adressePublication(), delaiMs)).donnees; } catch { return null; }
}
/* La couverture de chaque commune (24/12/2026) : un fichier pour la région, lu à l'ouverture de son écran seulement. */
export async function chargerCouverture({ delaiMs = 8000 } = {}) {
  return chargerSocle("socle:COU", adresseCouverture(), delaiMs);
}
/* Les démarches de l'État (22/12/2026) : un fichier national, lu à l'ouverture de l'écran seulement. */
export async function chargerAidesConsultations({ delaiMs = 8000 } = {}) {
  return chargerSocle("socle:AID", adresseAidesConsultations(), delaiMs);
}
export async function chargerDemarches({ delaiMs = 8000 } = {}) {
  return chargerSocle("socle:DEM", adresseDemarches(), delaiMs);
}
/* Quelques sites de l'État (SIG, 22/12/2026) : lus à l'ouverture du bloc seulement. */
export async function chargerSitesEtat({ delaiMs = 8000 } = {}) {
  return chargerSocle("socle:SIG", adresseSitesEtat(), delaiMs);
}
export async function chargerMairies({ delaiMs = 8000 } = {}) {
  return chargerSocle("socle:MAI", adresseMairies(), delaiMs);
}
export async function chargerAgregatsRegionaux({ delaiMs = 8000 } = {}) {
  return chargerSocle("socle:AGR", adresseAgregatsRegionaux(), delaiMs);
}

/* Le trajet commun des trois etages, ecrit UNE fois : memoire, magasin, reseau,
   avec la regle de generation ci-dessus. */
async function chargerSocle(cle, url, delaiMs) {
  /* La generation d'abord : sans elle, on ne sait pas si le magasin est a jour. */
  if (GENERATION === null) await chargerIndex().catch(() => {});
  const enCache = await magasin.lire(cle);
  const aJour = enCache && (GENERATION === null || (await generationsGardees())[cle] === GENERATION);
  if (aJour) { marquer(cle, false); return { etat: ETATS.SERVI, donnees: enCache, depuis: "cache" }; }
  if (enVol.has(cle)) return enVol.get(cle);
  /* Une copie d'une autre generation, servie faute de mieux : PRECEDENTE si
     l'on sait qu'une publication plus recente existe (index verifie) ; sinon
     l'etat INCONNUE de l'index le dit deja. */
  const faute = (donnees, raison) => {
    marquer(cle, indexVerifie === true);
    return { etat: ETATS.SERVI, donnees, depuis: "cache", perime: true, raison };
  };
  const promesse = (async () => {
    if (horsLigne()) {
      if (enCache) return faute(enCache);
      return { etat: ETATS.HORS_LIGNE, donnees: null };
    }
    try {
      const { donnees, secours } = await auReseau(url, delaiMs);
      if (secours) return faute(enCache || donnees, "copie de secours du service worker");
      await magasin.ecrire(cle, donnees).catch(() => {});
      await noterGeneration(cle);
      marquer(cle, false);
      return { etat: ETATS.SERVI, donnees, depuis: "reseau" };
    } catch (e) {
      /* Le reseau a echoue, mais une version precedente est la : on la sert,
         marquee, plutot qu'un ecran vide sur une donnee presente. */
      if (enCache) return faute(enCache, e.message);
      return { etat: e.etat || ETATS.ECHEC, donnees: null, raison: e.message };
    } finally { enVol.delete(cle); }
  })();
  enVol.set(cle, promesse);
  return promesse;
}

/* Pour les tests seulement : simuler une application qu'on rouvre (generation,
   index, requetes en vol, memoire de session). Le support — disque ou
   IndexedDB — n'est pas touche : c'est ce qui survit a une reouverture. */
export function nouvelleSessionPourTest() {
  GENERATION = null; indexSession = null; indexEnCours = null; enVol.clear();
  manifesteEnCours = null; manifesteRelu = false;
  indexVerifie = null; nouvelleParue = false; clesPrecedentes.clear();
  oublierMemoire();
  fileGenerations = Promise.resolve();
}

/* Préchargement : quand le navigateur est inactif, et JAMAIS en réseau mesuré.
   Un préchargement qui consomme le forfait de quelqu'un sans le lui demander
   est un abus, même s'il rend l'application plus rapide.
 *
 * DEUX GARDES AJOUTEES, ET LA MESURE QUI LES A IMPOSEES. Le prechargement se
 * declenchait au survol ET au focus, sans delai ni plafond. Au clavier, traverser
 * la liste des cent quatre territoires met le focus sur chacun d'eux : cent
 * quatre paquets departementaux mis en file, une centaine de kilo-octets chacun,
 * une douzaine de mega-octets pour quelqu'un qui cherchait simplement le sien a
 * la tabulation. La fonction violait donc exactement ce que son commentaire
 * interdit.
 *
 *   1. UNE INTENTION A LA FOIS. Chaque appel annule le precedent : il faut que
 *      le survol ou le focus SE POSE un quart de seconde pour que quoi que ce
 *      soit parte. Traverser la liste ne declenche plus rien.
 *   2. UN PLAFOND. Un lecteur a un departement, parfois deux quand il hesite.
 *      Au-dela de trois paquets reellement telecharges d'avance, on s'arrete et
 *      on attend un vrai clic. Les lectures qui viennent du cache ne comptent
 *      pas : elles ne coutent rien.
 */
const DELAI_INTENTION = 250;
const PLAFOND_PRECHARGEMENTS = 3;
let minuteurIntention = null;
let prechargesAuReseau = 0;

export function annulerPrechargement() {
  if (minuteurIntention !== null) { clearTimeout(minuteurIntention); minuteurIntention = null; }
}

export function prechargerDepartement(dep) {
  if (typeof navigator === "undefined") return;
  const c = navigator.connection;
  if (c && (c.saveData || /2g/.test(c.effectiveType || ""))) return;
  if (prechargesAuReseau >= PLAFOND_PRECHARGEMENTS) return;

  annulerPrechargement();
  minuteurIntention = setTimeout(() => {
    minuteurIntention = null;
    const lancer = () => chargerDepartement(dep)
      .then(r => { if (r && r.depuis === "reseau") prechargesAuReseau++; })
      .catch(() => {});
    if (typeof requestIdleCallback === "function") requestIdleCallback(lancer, { timeout: 2000 });
    else setTimeout(lancer, 300);
  }, DELAI_INTENTION);
}
