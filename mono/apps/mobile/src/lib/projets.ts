/* LES PROJETS AIDÉS PAR L'ÉTAT, LUS POUR UN CITOYEN (porteur, 16/12/2026).
 *
 * Deux décisions du porteur, écrites ici parce que ce fichier est le seul à les appliquer :
 *  1. TITRE ACCENTUÉ + INTITULÉ OFFICIEL. La DGCL publie ses intitulés sans accents (« Amenagement de la place saint
 *     jean »). Le titre affiché remet les accents par un dictionnaire FERMÉ : un mot absent du dictionnaire reste tel
 *     quel, rien n'est deviné. L'intitulé officiel reste lisible mot pour mot dans la fiche du projet, avec la mention
 *     « accents ajoutés par Repère ».
 *  2. THÈME ATTRIBUÉ PAR REPÈRE. La source ne publie aucun thème ni quartier. Le thème est déduit des mots de
 *     l'intitulé, par une liste fixe et dans un ordre fixe ; aucun mot reconnu donne « Autre ». C'est dit à l'écran.
 *     Aucun quartier n'est déduit.
 */
import type { ComponentProps } from "react";
import type Ionicons from "@expo/vector-icons/Ionicons";

export type Projet = { annee: number; dispositif: string; intitule: string; subvention: number; cout?: number; [k: string]: unknown };

/* Forme sans accent (minuscules) -> forme accentuée. Mots relevés dans les intitulés de la bêta le 16/12/2026. */
const ACCENTS: Record<string, string> = {
  acces: "accès", accessibilite: "accessibilité", activite: "activité", activites: "activités", amelioration: "amélioration",
  amenagement: "aménagement", amenagements: "aménagements", bibliotheque: "bibliothèque", batiment: "bâtiment",
  batiments: "bâtiments", biodiversite: "biodiversité", chateau: "château", chaudiere: "chaudière", cimetiere: "cimetière",
  complementaire: "complémentaire", conformite: "conformité", creation: "création", creche: "crèche", creches: "crèches",
  defense: "défense", demolition: "démolition", deplacement: "déplacement", deploiement: "déploiement",
  desimpermeabilisation: "désimperméabilisation", destine: "destiné", destinee: "destinée", destines: "destinés",
  destinees: "destinées", developpement: "développement", ecole: "école", ecoles: "écoles", ecologique: "écologique",
  eclairage: "éclairage", eclairages: "éclairages", eglise: "église", electricite: "électricité", electrique: "électrique",
  electriques: "électriques", elementaire: "élémentaire", elementaires: "élémentaires", energetique: "énergétique",
  energetiques: "énergétiques", energie: "énergie", equipement: "équipement", equipements: "équipements",
  etancheite: "étanchéité", etat: "État", etude: "étude", etudes: "études", exterieur: "extérieur",
  exterieure: "extérieure", exterieurs: "extérieurs", exterieures: "extérieures", facade: "façade", facades: "façades",
  fenetres: "fenêtres", fetes: "fêtes", fraicheur: "fraîcheur", hotel: "hôtel", ilot: "îlot", ilots: "îlots",
  interieur: "intérieur", interieure: "intérieure", interieurs: "intérieurs", materiel: "matériel", materiels: "matériels",
  mediatheque: "médiathèque", medicale: "médicale", modernise: "modernisé", mobilite: "mobilité", musee: "musée",
  numerique: "numérique", numeriques: "numériques", operation: "opération", periscolaire: "périscolaire",
  photovoltaique: "photovoltaïque", photovoltaiques: "photovoltaïques", pole: "pôle", preau: "préau",
  prevention: "prévention", proximite: "proximité", qualite: "qualité", reamenagement: "réaménagement",
  realisation: "réalisation", reduction: "réduction", refection: "réfection", refectoire: "réfectoire",
  rehabilitation: "réhabilitation", renovation: "rénovation", renovations: "rénovations", reparation: "réparation",
  reseau: "réseau", reseaux: "réseaux", reserve: "réserve", sante: "santé", securisation: "sécurisation",
  securise: "sécurisé", securisee: "sécurisée", securite: "sécurité", situe: "situé", situes: "situés",
  synthetique: "synthétique", systeme: "système", theatre: "théâtre", videoprotection: "vidéoprotection",
  video: "vidéo", vegetalisation: "végétalisation", aerien: "aérien", amenages: "aménagés", beton: "béton",
  cineraire: "cinéraire", college: "collège", colleges: "collèges", collegiens: "collégiens", finalite: "finalité",
  funeraire: "funéraire", funeraires: "funéraires", hebergement: "hébergement", intergenerationnel: "intergénérationnel",
  medias: "médias", medical: "médical", securises: "sécurisés", surveilles: "surveillés", vegetalise: "végétalisé",
};
/* « a » n'a d'accent que devant ces mots : ailleurs il peut être le verbe avoir, on n'y touche pas. */
const A_DEVANT = new Set(["la", "l", "proximite", "destination", "usage", "vocation", "partir", "titre"]);

/* Le titre affiché : accents du dictionnaire, première lettre en capitale, le reste tel que publié. */
export function titreProjet(intitule: string): string {
  /* « _x000D_ » : la trace d'un retour à la ligne de tableur, laissée par la source ; ce n'est pas un mot de l'intitulé. */
  const mots = String(intitule || "").replace(/_x000D_/g, " ").replace(/\s+/g, " ").trim().split(/(\s+)/);
  const sortie = mots.map((m, i) => {
    const elide = m.match(/^([dlDL]')(.+)$/);
    const prefixe = elide ? elide[1] : "", corps = elide ? elide[2] : m;
    const nu = corps.replace(/[.,;:()]+$/, ""), fin = corps.slice(nu.length);
    const bas = nu.toLowerCase();
    let accentue = ACCENTS[bas];
    if (!accentue && bas === "a") {
      const suivant = (mots[i + 2] || "").toLowerCase().replace(/'.*$/, "").replace(/[^a-z]/g, "");
      if (A_DEVANT.has(suivant)) accentue = "à";
    }
    if (!accentue) return m;
    /* La casse du mot publié est gardée : « Ecole » -> « École », « ECOLE » reste en capitales. */
    const casse = nu === nu.toUpperCase() && nu.length > 1 ? accentue.toUpperCase()
      : nu[0] === nu[0].toUpperCase() ? accentue[0].toUpperCase() + accentue.slice(1) : accentue;
    return prefixe + casse + fin;
  }).join("");
  return sortie ? sortie[0].toUpperCase() + sortie.slice(1) : sortie;
}
/* Vrai quand le titre affiché diffère de l'intitulé officiel autrement que par la première capitale. */
export const accentsAjoutes = (intitule: string) => titreProjet(intitule).slice(1) !== String(intitule || "").trim().slice(1);

type Icone = ComponentProps<typeof Ionicons>["name"];
/* Thèmes dans un ORDRE FIXE : le premier dont un mot apparaît l'emporte (« vidéoprotection de l'école » -> Sécurité).
   Les mots se comparent sans accent, au début d'un mot de l'intitulé. */
export const THEMES_PROJETS: { theme: string; icone: Icone; mots: string[] }[] = [
  { theme: "Sécurité", icone: "shield-checkmark-outline", mots: ["police", "videoprotection", "video", "camera", "securisation", "securite", "csu", "gendarmerie", "incendie", "ppms", "alerte", "supervision", "deci"] },
  { theme: "Écoles et enfance", icone: "school-outline", mots: ["ecole", "scolaire", "maternelle", "elementaire", "primaire", "college", "creche", "periscolaire", "cantine", "restauration scolaire", "refectoire", "enfance", "enfants", "garderie", "alsh", "classe", "preau", "gs", "accueil de loisirs", "loisirs"] },
  { theme: "Sport", icone: "football-outline", mots: ["sport", "stade", "gymnase", "piscine", "city stade", "tennis", "dojo", "terrain", "vestiaire", "multisport", "football", "skate", "baignade"] },
  { theme: "Culture et patrimoine", icone: "library-outline", mots: ["eglise", "patrimoine", "musee", "bibliotheque", "mediatheque", "theatre", "culture", "culturel", "conservatoire", "cinema", "chateau", "lavoir", "moulin", "chapelle", "art", "artistique", "fresque", "street"] },
  { theme: "Social, jeunesse et santé", icone: "people-outline", mots: ["centre social", "centres sociaux", "jeunes", "jeunesse", "sante", "medical", "medicale", "social", "sociale", "seniors", "ccas", "logement", "foyer", "maison de sante"] },
  { theme: "Numérique", icone: "hardware-chip-outline", mots: ["numerique", "informatique", "fibre", "tni", "wifi"] },
  { theme: "Énergie et nature", icone: "leaf-outline", mots: ["energetique", "energie", "thermique", "isolation", "chauffage", "chaudiere", "chaufferie", "photovoltaique", "solaire", "led", "parc", "parcs", "jardin", "vegetalisation", "arbre", "eau", "eaux", "assainissement", "biodiversite", "fraicheur", "renaturation", "desimpermeabilisation", "ecologique", "transition", "ventilation", "menuiseries", "fenetres", "chaleur", "phyto"] },
  { theme: "Mobilités", icone: "bicycle-outline", mots: ["cyclable", "velo", "mobilite", "transport", "piste", "liaison douce", "circulation douce", "stationnement", "parking", "gare"] },
  { theme: "Voirie et espaces publics", icone: "trail-sign-outline", mots: ["voirie", "rue", "rues", "place", "chaussee", "trottoir", "espace public", "espaces publics", "pont", "eclairage", "route", "carrefour", "chemin", "cheminement", "voie", "amenagement", "requalification", "cimetiere", "columbarium", "colombarium", "concession", "ossuaire", "caveau", "cineraire", "funeraire", "aire de jeux", "luminaires", "enfouissement"] },
  { theme: "Bâtiments et services publics", icone: "business-outline", mots: ["mairie", "hotel de ville", "batiment", "service", "salle", "accessibilite", "pmr", "local", "locaux", "toiture", "halle", "atelier", "polyvalente", "communal", "municipal"] },
];
export const THEME_AUTRE = { theme: "Autre", icone: "ellipse-outline" as Icone };

const plat = (t: string) => " " + String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim() + " ";
/* Le thème attribué par Repère d'après l'intitulé, ou « Autre ». */
export function themeProjet(intitule: string): { theme: string; icone: Icone } {
  const t = plat(intitule);
  /* Un mot court (4 lettres au plus : « rue », « eau », « parc », « pont ») se compare en mot ENTIER : « Pontault »
     n'est pas un pont, « Eaubonne » n'est pas de l'eau. Un mot plus long se compare au début d'un mot (« sportif »). */
  const trouve = (m: string) => t.includes(" " + m + (m.length <= 4 ? " " : ""));
  for (const th of THEMES_PROJETS) if (th.mots.some(trouve)) return th;
  return THEME_AUTRE;
}

/* La somme des aides, un calcul de Repère (annoncé comme tel à l'écran). */
export const totalAides = (liste: Projet[]) => liste.reduce((s, p) => s + (typeof p.subvention === "number" ? p.subvention : 0), 0);

/* L'aperçu : les projets de l'exercice le plus récent d'abord, dans l'ordre de la source. Jamais trié par montant. */
export function apercuProjets(liste: Projet[], n = 3): Projet[] {
  const ans = [...new Set(liste.map(p => p.annee))].sort((a, b) => b - a);
  return ans.flatMap(a => liste.filter(p => p.annee === a)).slice(0, n);
}

export type FiltreProjets = { theme?: string | null; annee?: number | null; dispositif?: string | null };
export function filtrerProjets(liste: Projet[], f: FiltreProjets): Projet[] {
  return liste.filter(p => (!f.theme || themeProjet(p.intitule).theme === f.theme)
    && (!f.annee || p.annee === f.annee) && (!f.dispositif || p.dispositif === f.dispositif));
}
/* Les thèmes présents dans la liste, dans l'ordre fixe, « Autre » en dernier : jamais un filtre qui mène à vide. */
export function themesPresents(liste: Projet[]): string[] {
  const vus = new Set(liste.map(p => themeProjet(p.intitule).theme));
  return [...THEMES_PROJETS.map(t => t.theme), THEME_AUTRE.theme].filter(t => vus.has(t));
}

/* LA CARTE À PARTAGER (porteur, 24/12/2026) : une image voyage sans la page qui l'explique. Montant, type d'aide, intitulé
   ou source manquants, ou aide supérieure au coût publié : pas de carte, et la raison est écrite à l'écran. */
export function donneesIncompletes(p: Projet, source: { producteur?: string; maj?: string } | null): string | null {
  if (!(p.subvention > 0)) return "le montant de l'aide n'est pas publié";
  if (!p.cout || p.cout <= 0) return "le coût total n'est pas publié";
  if (p.subvention > p.cout) return "l'aide publiée dépasse le coût total publié";
  if (!p.dispositif) return "le type d'aide n'est pas publié";
  if (!String(p.intitule || "").trim()) return "l'intitulé n'est pas publié";
  if (!source || !source.producteur || !source.maj) return "la date de la source manque";
  return null;
}
/* Certains intitulés publiés font près de mille caractères. Au-delà de la place de la carte : coupé entre deux mots, et dit. */
export const MAX_TITRE_CARTE = 150;
export function titreCarte(titre: string): { texte: string; raccourci: boolean } {
  if (titre.length <= MAX_TITRE_CARTE) return { texte: titre, raccourci: false };
  const place = titre.slice(0, MAX_TITRE_CARTE - 4 + 1);
  return { texte: `${place.slice(0, place.lastIndexOf(" ")).replace(/[\s,;:.]+$/, "")} […]`, raccourci: true };
}
