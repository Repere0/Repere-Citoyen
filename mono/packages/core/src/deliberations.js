/* @repere/core — LES DÉLIBÉRATIONS D'UNE COMMUNE (porteur, 09/12/2026). Une seule règle pour le téléphone et le bureau.
 * Le paquet est celui du département (data/deliberations/<dép>.json, invariant 2 : l'adresse ne dit pas la commune) ;
 * le tri se fait ici. Ordre : la plus récente d'abord (une date, jamais une valeur, invariant 3).
 * Les thèmes sont une RÈGLE FIXE de mots-clés, lisible ci-dessous : aucune machine ne classe ni ne résume
 * (CONTEXTE § 10). Une délibération peut avoir plusieurs thèmes, ou aucun. */
import { correspond, motsCible, motsRecherche } from "./recherche.js";

const sansAccent = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
export const THEMES_DELIBERATION = [
  { cle: "budget", libelle: "Budget", motif: /\b(budgets?|budgetaires?|subventions?|tarifs?|taxes?|impots?|emprunts?|garanties?|redevances?|comptes? administratifs?|comptes? de gestion|decisions? modificatives?|non.valeur|finances?)\b/ },
  { cle: "urbanisme", libelle: "Urbanisme", motif: /\b(urbanisme|plan local|plu|permis|foncier|fonciere|cession|acquisition|amenagement|voirie|logements?|bail|zac)\b/ },
  { cle: "personnel", libelle: "Personnel", motif: /\b(personnel|emplois?|effectifs?|recrutement|agents?|remuneration|indemnites?|postes?|fonction publique)\b/ },
  { cle: "ecoles", libelle: "Écoles et enfance", motif: /\b(ecoles?|scolaires?|periscolaire|creches?|enfance|jeunesse|cantine|petite enfance)\b/ },
];

export function themesDeliberation(d) {
  const t = sansAccent([d && d.sujet, d && d.matiere].filter(Boolean).join(" "));
  return THEMES_DELIBERATION.filter(x => x.motif.test(t)).map(x => x.cle);
}

/** @param {{ decisions?: object[] } | null} paquet @param {string} insee @param {{ saisie?: string, theme?: string | null }} [options] */
export function deliberationsCommune(paquet, insee, { saisie = "", theme = null } = {}) {
  const toutes = paquet && Array.isArray(paquet.decisions) ? paquet.decisions : [];
  const cherches = motsRecherche(saisie);
  return toutes
    .filter(d => d && d.insee === insee)
    .filter(d => !theme || themesDeliberation(d).includes(theme))
    .filter(d => !cherches.length || correspond(cherches, motsCible([d.sujet, d.matiere, d.numero].filter(Boolean).join(" "))))
    .sort((a, b) => String(b.date).localeCompare(String(a.date)) || String(b.numero || "").localeCompare(String(a.numero || "")));
}

/* LES DÉLIBÉRATIONS DE L'INTERCOMMUNALITÉ (porteur, 09/12/2026) : pour une commune sans délibérations ouvertes, celles
   de son EPCI, avec son nom (l'écran dit que c'est l'EPCI qui a voté, pas la commune). null s'il n'y en a pas. */
export function deliberationsIntercommunalite(paquet, insee, options = {}) {
  const epci = paquet && paquet.epci ? Object.entries(paquet.epci).find(([, e]) => Array.isArray(e.communes) && e.communes.includes(insee)) : null;
  if (!epci) return null;
  const [siren, e] = epci;
  const decisions = deliberationsCommune({ decisions: (paquet.decisions || []).filter(d => d && d.epci === siren).map(d => ({ ...d, insee: "epci" })) }, "epci", options);
  return decisions.length ? { siren, nom: e.nom || "votre intercommunalité", licence: e.licence || null, decisions } : null;
}
