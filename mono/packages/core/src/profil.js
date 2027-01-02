/* PROFIL DE LECTURE ET NIVEAU DE ZOOM — 30/10/2026 (V26, ADR 0006).
 *
 * Le profil est la seconde (et derniere) cle locale de l'application : repere.profil.
 * Il ne porte que des reglages de lecture. Ce fichier est PUR : aucune lecture de
 * stockage ici (c'est lib/profil.tsx, dans l'application, qui lit et ecrit). Il dit
 * seulement ce qui est valide, et ce que chaque niveau de zoom garde. */

import { THEMES } from "./themes.js";
import { nettoyerAlertes } from "./alertes.js";

export const NIVEAUX_ZOOM = ["rue", "region", "france"];
export const TAILLES_TEXTE = [16, 18, 22, 26];
export const ESPACEMENTS = [1.5, 1.8, 2.1];
/* 01/12/2026 (porteur, décision C6) : « Très élevé » retiré : il ne faisait pas davantage que « Élevé ». */
export const CONTRASTES = ["normal", "eleve"];
/* D67 (V35) : auto = suit le système ; clair et sombre fixent le thème. */
export const MODES = ["auto", "clair", "sombre"];

/* 02/01/2027 (porteur, ADR 0050) : le parcours Présidentielle 2027. Les points d'entrée, puis les six étapes dans leur ordre. */
export const ENTREES_2027 = ["decouvrir", "voter", "comprendre"];
export const ETAPES_2027 = ["election", "voter", "institutions", "verifier", "agir", "campagne"];

export const PROFIL_DEFAUT = {
  niveauZoom: "france",
  tailleTexte: 16,
  espacement: 1.5,
  contraste: "normal",
  policeDyslexie: false,
  animationsReduites: false,
  modeDaltonien: false,
  masquerImages: false,
  /* Clair par défaut (« Néo-Civique » des maquettes Stitch, décision du porteur du 09/11/2026 ; remplace
     le sombre par défaut du 07/11/2026). Système, Clair, Sombre restent au choix. */
  mode: "clair",
  themes: [],
  /* 13/11/2026 (porteur, ADR 0009) : le prénom que le lecteur a bien voulu donner, pour un « Bonjour ». Facultatif,
     vide par défaut, gardé sur l'appareil seulement, jamais transmis. */
  prenom: "",
  /* 02/12/2026 (porteur, ADR 0017) : la question du prénom a eu sa réponse (« Non merci » sur la carte, ou « Pas de
     prénom »). Un booléen et rien d'autre : ni date, ni compteur. Faux tant qu'on n'a pas répondu. */
  prenomRepondu: false,
  /* 25/11/2026 (ADR 0013) : les sujets d'alerte choisis ; null tant que la question n'a pas été posée. */
  alertes: null,
  /* 25/12/2026 (ADR 0037) : le jour de la dernière visite (AAAA-MM-JJ), seulement si un sujet d'alerte est choisi. Un jour, ni heure ni nombre. */
  vuLe: null,
  /* 02/01/2027 (ADR 0050) : { entree, vues } du parcours 2027 ; null tant que le lecteur ne l'a pas commencé. Ni date, ni réponse, ni résultat. */
  progression2027: null,
};

/* Seuls les deux champs connus passent ; le reste (date, score, réponses) est jeté. Sans point d'entrée valide, rien. */
function nettoyerProgression2027(v) {
  if (!v || typeof v !== "object" || !ENTREES_2027.includes(v.entree)) return null;
  const vues = Array.isArray(v.vues) ? v.vues : [];
  return { entree: v.entree, vues: ETAPES_2027.filter(e => vues.includes(e)) };
}

/* Un prénom affichable : lettres, espaces, traits d'union et apostrophes, 24 caractères au plus. Tout le reste
   (chiffres, balises, adresses) rend une chaîne vide : ce champ ne garde pas autre chose qu'un prénom. */
export const PRENOM_MAX = 24;

/* 26/12/2026 (porteur, ADR 0043) : les points et les rangs du quiz sont retirés. Un ancien total n'est plus lu ; il disparaît de l'appareil au
   prochain réglage enregistré. */
export function nettoyerPrenom(v) {
  if (typeof v !== "string") return "";
  const t = v.replace(/[\u2019\u02BC]/g, "'").replace(/\s+/g, " ").trim();
  return t.length >= 1 && t.length <= PRENOM_MAX && /^\p{L}[\p{L} '-]*$/u.test(t) ? t : "";
}

const jourLisible = v => typeof v === "string" && /^20\d{2}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().slice(0, 10) === v;
/* Valeur par champ : une valeur absente ou mal formee revient au defaut de ce champ,
   sans effacer les autres. Rend toujours un profil complet. */
export function valideProfil(v) {
  const src = v && typeof v === "object" && !Array.isArray(v) ? v : {};
  const pris = (x, liste) => (liste.includes(x) ? x : undefined);
  const bool = x => (typeof x === "boolean" ? x : undefined);
  /* D47 (V27) : « tout » n'existe plus. Un profil gardé avant garde le même comportement en « France ». */
  const niveau = src.niveauZoom === "tout" ? "france" : src.niveauZoom;
  const out = {
    niveauZoom: pris(niveau, NIVEAUX_ZOOM),
    tailleTexte: pris(src.tailleTexte, TAILLES_TEXTE),
    espacement: pris(src.espacement, ESPACEMENTS),
    /* Un profil gardé avec « Très élevé » garde un contraste élevé, pas le contraste normal. */
    contraste: pris(src.contraste === "tres-eleve" ? "eleve" : src.contraste, CONTRASTES),
    policeDyslexie: bool(src.policeDyslexie),
    animationsReduites: bool(src.animationsReduites),
    modeDaltonien: bool(src.modeDaltonien),
    masquerImages: bool(src.masquerImages),
    mode: pris(src.mode, MODES),
    /* D57 (V31) : thèmes d'intérêt, parmi THEMES, sans doublon. */
    themes: Array.isArray(src.themes) ? [...new Set(src.themes)].filter(t => THEMES.includes(t)) : [],
    prenom: nettoyerPrenom(src.prenom),
    prenomRepondu: bool(src.prenomRepondu),
    alertes: nettoyerAlertes(src.alertes),
    progression2027: nettoyerProgression2027(src.progression2027),
  };
  out.vuLe = out.alertes && out.alertes.length && jourLisible(src.vuLe) ? src.vuLe : null;
  for (const k of Object.keys(out)) if (out[k] === undefined) out[k] = PROFIL_DEFAUT[k];
  /* null est une valeur (« jamais demandé ») : nettoyerAlertes la rend telle quelle. */
  return out;
}

/* Le filtre de zoom (V26 bloc 2, D47 V27), sur l'echelon d'un element : ville, agglo,
   dept, region, france. « rue » garde le local ; « region » cache le national ;
   « france » ne cache rien (c'est l'affichage complet d'avant). */
const LOCAL = ["ville", "agglo", "dept"];
export function visibleAuNiveau(niveau, echelon) {
  if (niveau === "rue") return LOCAL.includes(echelon);
  if (niveau === "region") return echelon !== "france";
  return true;
}

export const LIBELLE_NIVEAU = {
  rue: "Ma rue",
  region: "Ma région",
  france: "La France",
};
