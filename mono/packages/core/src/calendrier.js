/* @repere/core — LE CALENDRIER SE LIT PAR JOURNEE — 07/10/2026 (PR D de la refonte).
 *
 * MESURE (agenda de l'Assemblee releve le 5/10/2026) : 79 seances publiques, dont
 * 30 sur la seconde partie du projet de loi de finances, souvent trois le meme jour
 * (9 h, 15 h, 21 h 30), chacune ecrite en toutes lettres. L'ecran repetait trois
 * fois le meme intitule officiel, et les autres points de l'ordre du jour etaient
 * caches derriere « En savoir plus ».
 *
 * CE QUI CHANGE : les seances d'une meme institution sur un meme texte, LE MEME
 * JOUR, deviennent une seule ligne avec leurs heures. L'ordre du calendrier est
 * garde (chaque ligne est placee a sa premiere seance) ; rien n'est retire.
 *
 * CE QUI NE CHANGE PAS : l'intitule affiche est celui de la PREMIERE seance du
 * groupe, mot pour mot. La cle de regroupement retire seulement l'amorce de
 * procedure (« Suite de la discussion », « Discussion »), comme titreLisible ;
 * elle ne sert qu'a comparer, jamais a afficher.
 *
 * LES AUTRES POINTS DE L'ORDRE DU JOUR viennent du champ `description` quand il
 * suit la forme ecrite par scripts/agenda-an.mjs (« Également à l'ordre du jour :
 * A ; B »). Ils sont listes mot pour mot, sans doublon (au sens du texte), et sans le texte du
 * groupe lui-meme. Une description d'une autre forme (Senat) reste un texte libre. */
import { dateFr } from "./format.js";
import { partiesParis } from "./heure-paris.js";

const AMORCE = /^(suite de la discussion|discussion)\s+/i;
const PREFIXE_POINTS = /^Également à l'ordre du jour\s*:\s*/;

export function cleTexte(titre) {
  return String(titre || "").trim().replace(AMORCE, "").toLowerCase();
}

export function pointsOrdreDuJour(description) {
  const d = String(description || "");
  if (!PREFIXE_POINTS.test(d)) return null;
  return d.replace(PREFIXE_POINTS, "").split(" ; ").map(t => t.trim()).filter(Boolean);
}

/* `evenements` : deja fusionnes et tries (chaque evenement porte `institution`).
   Renvoie des groupes dans l'ordre de leur premiere seance :
   { jour, institution, cle, titre, debut, heures[], seances, categorie, lieu,
     points[] | null, texteLibre | null, debuts[] } */
/* LA CATÉGORIE RÉELLE (porteur, 29/12/2026, défaut de vérité). Le flux du Sénat range « Travaux des commissions semaine de
   contrôle » sous « Séance publique » : c'est le créneau de séance laissé aux commissions, sans séance publique. L'écran
   affichait « Sénat · Séance publique » sous un titre qui dit le contraire, et ce créneau comptait comme une séance. Le
   titre publié l'emporte alors sur la catégorie du flux. Une seule règle, pour le calendrier comme pour l'accueil. */
export function categorieReelle(e) {
  const c = (e && e.categorie) || null;
  if (c && /^Séance publique$/.test(c) && /^\s*Travaux (des|en) commissions?\b/i.test(String((e && e.titre) || ""))) return "Travaux des commissions";
  return c;
}

export function regrouperParJour(evenements) {
  const groupes = [];
  const index = new Map();
  for (const e of evenements || []) {
    const jour = String(e.debut || "").slice(0, 10);
    const k = [jour, e.institution || "", categorieReelle(e) || "", cleTexte(e.titre)].join("|");
    let g = index.get(k);
    if (!g) {
      g = { jour, institution: e.institution, cle: e.cle, source: e.source, titre: e.titre, debut: e.debut,
        categorie: categorieReelle(e), lieu: e.lieu || null, debuts: [], fins: [], points: null, textesLibres: [], dossiers: [],
        /* 16/12/2026 (fiche d'un rendez-vous) : l'adresse publiée par la source pour CE rendez-vous, si elle en donne une. */
        url: /^https:\/\//.test(String(e.url || "")) ? e.url : null };
      index.set(k, g);
      groupes.push(g);
    }
    g.debuts.push(e.debut);
    /* 27/11/2026 : les dossiers legislatifs de l'ordre du jour (agenda de l'Assemblee), sans doublon. */
    for (const d of Array.isArray(e.dossiers) ? e.dossiers : []) if (!g.dossiers.includes(d)) g.dossiers.push(d);
    /* La fin de chaque seance, au meme rang que son debut. null quand la source ne
       la donne pas : l'ecran l'ecrit (« fin non publiee »), il n'invente rien. */
    g.fins.push(e.fin && String(e.fin) >= String(e.debut) ? e.fin : null);
    const pts = pointsOrdreDuJour(e.description);
    if (pts) {
      g.points = g.points || [];
      /* sans doublon AU SENS DU TEXTE : « Discussion de X » (9 h) et « Suite de la
         discussion de X » (15 h) sont un seul point ; la premiere forme est gardee. */
      for (const p of pts) {
        const c = cleTexte(p);
        if (c !== cleTexte(g.titre) && !g.points.some(q => cleTexte(q) === c)) g.points.push(p);
      }
    } else if (e.description && !g.textesLibres.includes(e.description)) {
      g.textesLibres.push(e.description);
    }
  }
  for (const g of groupes) g.seances = g.debuts.length;
  return groupes;
}

/* L'AGE D'UN RELEVE, EN JOURS ENTIERS (heure de Paris). La collecte releve chaque
   matin : 0 ou 1 jour est l'etat normal ; au-dela, au moins une collecte a manque
   et l'agenda a pu changer depuis. null si la date est absente ou illisible. */
export function ageReleve(releve_le, maintenant) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(releve_le || ""));
  if (!m) return null;
  const now = maintenant instanceof Date ? maintenant : new Date();
  const p = partiesParis(now);
  const auj = Date.UTC(Number(p.year), Number(p.month) - 1, Number(p.day));
  const rel = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Math.round((auj - rel) / 864e5);
}
export const AGE_RELEVE_NORMAL = 1;

/* L'AGENDA RESTE AU DERNIER RELEVE RECU (porteur, 22/12/2026) : senat.fr ne repondait plus depuis deux jours. Sa date
   s'ecrit partout ou on le lit ; rien quand le releve est normal (invariant 9). */
/** @param {string} institution @param {string | null | undefined} releve_le @param {Date} [maintenant] @returns {string | null} */
export function phraseAgendaAncien(institution, releve_le, maintenant) {
  return phraseReleveAncien(`Agenda ${institution === "Sénat" ? "du Sénat" : "de l'Assemblée nationale"}`, releve_le, maintenant, "Il a pu changer depuis.");
}
/* Le même signal pour les autres familles relevées chaque matin (porteur, 22/12/2026) : questions, sénateurs, photos. */
/** @param {string} quoi @param {string | null | undefined} releve_le @param {Date} [maintenant] @param {string} [suite] @returns {string | null} */
export function phraseReleveAncien(quoi, releve_le, maintenant, suite = "Des changements plus récents peuvent manquer.") {
  const age = ageReleve(releve_le, maintenant);
  if (age === null || age <= AGE_RELEVE_NORMAL) return null;
  return `${quoi}, dernière mise à jour : ${dateFr(releve_le)} (il y a ${age} jours). ${suite}`;
}

/* LE SUJET COURT D'UN RENDEZ-VOUS (porteur, 09/12/2026, calendrier simplifié). Une règle fixe, jamais une réécriture
   (CONTEXTE § 10 : aucun résumé écrit par une machine) : on coupe au premier « : », tiret long ou parenthèse quand ce
   qui précède fait au moins deux mots ; on abrège deux sigles officiels (PLF, PLFSS) ; on garde huit mots au plus, et
   la coupure se voit (« … »). Le titre officiel reste à un geste (« Voir le texte officiel »). */
/** @param {string | null | undefined} titre @returns {string} */
export function sujetCourt(titre) {
  let x = String(titre ?? "").trim().replace(/\.\s*$/, "");
  if (!x) return "";
  const coupe = x.search(/\s:\s|\s[—–]\s|\s?\(/);
  if (coupe > 0) {
    const avant = x.slice(0, coupe).trim();
    if (avant.split(/\s+/).length >= 2) x = avant;
  }
  x = x.replace(/projet de loi de financement de la sécurité sociale pour (\d{4})/i, "PLFSS $1")
    .replace(/projet de loi de finances pour (\d{4})/i, "PLF $1");
  const mots = x.split(/\s+/);
  return mots.length > 8 ? mots.slice(0, 8).join(" ") + "…" : x;
}

/* LA LIGNE EN CLAIR D'UN RENDEZ-VOUS (porteur, 22/12/2026 : « compréhensible en 3 secondes »). Une règle fixe, jamais une
   réécriture : les mots de procédure partent, la nature du texte et le sujet sont recopiés. La nature reste devant le
   sujet : « Proposition de loi : mettre fin à… » dit une intention, pas un fait. Deux noms courants seulement, pour les
   deux textes financiers : « projet » toujours (rien n'est adopté), et « financement », pas « budget », pour la Sécurité
   sociale (cette loi n'a pas de portée budgétaire, vie-publique.fr). Le titre officiel entier reste affiché dessous. Quand retirer le mot de liaison casserait
   la phrase, le nom entier du texte est recopié. Hors débat d'un texte : null, rien n'est deviné. */
const DEBAT = "(?:suite de la |fin de la )?discussion(?:, après engagement de la procédure accélérée,)? (?:de la |du )";
const RE_BUDGET = new RegExp(`^(?:${DEBAT})?(?:projet de loi de finances|plf) pour (\\d{4})(?: [–—-] .*?mission « ([^»]+) ».*)?$`, "i");
const RE_BUDGET_SECU = new RegExp(`^(?:${DEBAT})?(?:projet de loi de financement de la sécurité sociale|plfss) pour (\\d{4})$`, "i");
const RE_LOI = new RegExp(`^${DEBAT}((?:proposition|projet) de loi(?: organique| constitutionnelle)?)( .+)$`, "i");
const RE_LIEN = /^ (?:visant|tendant|relatifs?|relatives?) (?:à|aux?) (?:la |les |l')?/i;
/** @param {string | null | undefined} titre @returns {string | null} */
export function titreEnClair(titre) {
  const x = String(titre ?? "").trim().replace(/\.$/, "");
  if (!x || x.length > 1000 || x.includes(";")) return null;
  const b = RE_BUDGET.exec(x);
  if (b) return `Projet de budget de l'État pour ${b[1]}${b[2] ? ` : ${b[2].trim()}` : ""}`;
  const s = RE_BUDGET_SECU.exec(x);
  if (s) return `Projet de financement de la Sécurité sociale pour ${s[1]}`;
  const l = RE_LOI.exec(x);
  if (!l) return null;
  const nature = l[1].charAt(0).toUpperCase() + l[1].slice(1), lien = RE_LIEN.exec(l[2]);
  const sujet = lien ? l[2].slice(lien[0].length) : "";
  /* « visant à X et à Y », « à ce que », « à la fois » : retirer le premier « à » casserait la phrase ; le nom entier. */
  return !sujet || / (?:à|aux?) la fois | à ce que /i.test(l[2]) || /(?:,|\bet|\bou|\bni) (?:à|aux?) /i.test(sujet) ? nature + l[2] : `${nature} : ${sujet}`;
}
