/* @repere/core — FILTRER DES QUESTIONS PARLEMENTAIRES (09/12/2026, questions écrites).
 * Une saisie, plusieurs mots : chaque mot doit commencer un mot du député, du ministère, de la rubrique, de l'analyse
 * ou du numéro (règle de recherche de Repère, sans accents ni casse). Aucun ordre de valeur : celui du relevé,
 * les plus récentes d'abord (l'index est trié du plus ancien au plus récent). */
import { correspond, motsCible, motsRecherche } from "./recherche.js";

export function filtrerQuestions(liste, saisie, max = 50) {
  const tous = Array.isArray(liste) ? liste : [];
  const cherches = motsRecherche(saisie || "");
  const retenues = [];
  for (let i = tous.length - 1; i >= 0 && retenues.length < max; i--) {
    const q = tous[i];
    if (!cherches.length) { retenues.push(q); continue; }
    const cible = motsCible([q.n, q.auteur && q.auteur.nom, q.ministere, q.rubrique, q.analyse].filter(Boolean).join(" "));
    if (correspond(cherches, cible)) retenues.push(q);
  }
  return retenues;
}
