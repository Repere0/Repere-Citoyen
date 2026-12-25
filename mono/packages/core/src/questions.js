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

/* LES DERNIÈRES QUESTIONS DE CHAQUE DÉPUTÉ (porteur, 25/12/2026, chronologie de la fiche) : vingt petits fichiers, rangés par identifiant, au lieu de l'index
 * entier (20 845 questions). Aucun total n'y entre. Le numéro du fichier est un simple rangement : il ne dit ni commune, ni groupe. */
export const QUESTIONS_RECENTES = 5, FICHIERS_QUESTIONS = 20;
export function fichierQuestions(ref) {
  const m = /^PA(\d+)$/.exec(String(ref || ""));
  return m ? Number(m[1]) % FICHIERS_QUESTIONS : null;
}
export function questionsRecentes(questions) {
  const f = Array.from({ length: FICHIERS_QUESTIONS }, () => ({})), par = new Map();
  for (const q of questions) { const r = q.auteur && q.auteur.ref; if (fichierQuestions(r) !== null && q.d) par.set(r, [...(par.get(r) || []), q]); }
  for (const [r, l] of par) f[fichierQuestions(r)][r] = l.sort((a, b) => b.d.localeCompare(a.d) || Number(b.n) - Number(a.n)).slice(0, QUESTIONS_RECENTES)
    .map(q => ({ uid: q.uid, n: q.n, d: q.d, ministere: q.ministere || null, analyse: q.analyse || null, rep: !!q.rep }));
  return f;
}
/* Votes et questions d'une même personne, du plus récent au plus ancien ; même jour : le vote d'abord. Rien de plus tard qu'aujourd'hui. */
/** @param {{ votes?: any[], questions?: any[], jour: string, max?: number }} entree */
export function chronologieDepute({ votes = [], questions = [], jour, max = 5 }) {
  return [...votes.map(v => ({ sorte: "vote", d: v.sc.d, v })), ...questions.map(q => ({ sorte: "question", d: q.d, q }))]
    .filter(x => x.d && x.d <= jour).sort((a, b) => b.d.localeCompare(a.d) || (a.sorte === b.sorte ? 0 : a.sorte === "vote" ? -1 : 1)).slice(0, max);
}

/* LES QUESTIONS ÉCRITES D'UN DÉPUTÉ (porteur, 15/12/2026) : par l'identifiant de l'Assemblée (PA…), jamais par le
 * nom (homonymes, accents, particules). Les plus récentes d'abord ; `total` compte toutes ses questions, même
 * au-delà de `max`. Sans identifiant ou sans question : rien, jamais une question devinée. */
export function questionsDuDepute(index, ref, max = 5) {
  const liste = index && Array.isArray(index.questions) ? index.questions : [];
  if (!ref) return { total: 0, questions: [] };
  const siennes = liste.filter(q => q && q.auteur && q.auteur.ref === ref)
    .sort((a, b) => String(b.d || "").localeCompare(String(a.d || "")));
  return { total: siennes.length, questions: siennes.slice(0, max) };
}
