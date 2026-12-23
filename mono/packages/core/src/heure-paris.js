/* @repere/core — L'HEURE DE PARIS, UN SEUL FORMATEUR (23/12/2026, ticket 212).
 * Creer un Intl.DateTimeFormat charge les regles d'une langue : c'est ce qui bloquait l'ecran sur un telephone lent, et il
 * etait recree a chaque appel, en deux langues. Il est cree une fois, au premier besoin. */
let formateur = null;
export function partiesParis(d) {
  formateur ||= new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  const p = {};
  for (const x of formateur.formatToParts(d)) p[x.type] = x.value;
  return p;
}
