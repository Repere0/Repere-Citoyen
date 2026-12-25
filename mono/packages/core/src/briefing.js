/* LE BRIEFING DE LA SEMAINE (porteur, 09/12/2026, lot 2 de la V2).
 *
 * Trois à cinq faits publiés ces 7 derniers jours, choisis par une règle FIXE, écrite à l'écran (REGLE_BRIEFING) :
 * aucune machine ne juge de l'importance, rien n'est trié par importance (invariant 3), aucune note, aucun score.
 *
 * Trois sortes, chacune venue d'un fichier public daté :
 * - « vote » : les scrutins SOLENNELS de l'Assemblée nationale (catalogue relevé par Repère), pas tous les scrutins publics ;
 * - « deliberation » : les délibérations du conseil municipal de la commune (données ouvertes, schéma SCDL) ;
 * - « budget » : les faits du fil éditorial validés par le porteur dont le thème est « Budget ».
 *
 * La règle : on ne garde que ce qui est daté des 7 derniers jours (aujourd'hui compris, heure de Paris) ; chaque sorte a
 * d'abord droit à 2 places, prises par ses publications les plus récentes ; les places restantes, jusqu'à 5, vont aux
 * plus récentes de ce qui reste, toutes sortes confondues ; à date égale, l'ordre de la liste SORTES_BRIEFING, puis le
 * texte (ordre alphabétique) : le même fichier donne toujours le même briefing. L'affichage va de la plus récente à la
 * plus ancienne.
 *
 * Moins de 3 publications : on montre ce qu'il y a et on le dit ; aucune : une phrase vraie (doctrine du vide). */
import { publieCesJours } from "./alertes.js";
import { themesDuTexte } from "./themes.js";

export const SORTES_BRIEFING = ["vote", "deliberation", "budget"];
export const LIBELLE_SORTE_BRIEFING = { vote: "Vote à l'Assemblée", deliberation: "Délibération", budget: "Budget" };
export const BRIEFING_JOURS = 7;
export const BRIEFING_MAX = 5;
export const BRIEFING_MIN = 3;
export const BRIEFING_PAR_SORTE = 2;
export const REGLE_BRIEFING = "Ce qui a été publié ces 7 derniers jours : 2 places au plus récent de chaque sorte (votes solennels de l'Assemblée, délibérations de la commune, budgets), puis les plus récents, 5 au plus. Rien n'est classé par importance.";

const parDate = (a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : 0)
  || SORTES_BRIEFING.indexOf(a.sorte) - SORTES_BRIEFING.indexOf(b.sorte)
  || a.texte.localeCompare(b.texte, "fr");

/** @param {{ aujourdhui: string, scrutins?: {n: string, d: string, t: string}[], deliberations?: {id: string, date: string, sujet: string}[], evenements?: {id: string, d: string, t: string}[] }} entree
 *  @returns {{ elements: { sorte: string, d: string, texte: string, cle: string }[], complet: boolean }} */
export function briefingHebdo({ aujourdhui, scrutins = [], deliberations = [], evenements = [] }) {
  const dans = iso => publieCesJours(iso, aujourdhui, BRIEFING_JOURS);
  const tous = [
    ...scrutins.filter(x => x && x.t && dans(x.d)).map(x => ({ sorte: "vote", d: String(x.d).slice(0, 10), texte: String(x.t), cle: String(x.n) })),
    ...deliberations.filter(x => x && x.sujet && dans(x.date)).map(x => ({ sorte: "deliberation", d: String(x.date).slice(0, 10), texte: String(x.sujet), cle: String(x.id) })),
    ...evenements.filter(x => x && x.t && dans(x.d) && themesDuTexte(x.t).includes("Budget")).map(x => ({ sorte: "budget", d: String(x.d).slice(0, 10), texte: String(x.t), cle: String(x.id) })),
  ].sort(parDate);
  const pris = new Set();
  const compte = {};
  for (const e of tous) {
    if (pris.size >= BRIEFING_MAX) break;
    if ((compte[e.sorte] || 0) < BRIEFING_PAR_SORTE) { pris.add(e); compte[e.sorte] = (compte[e.sorte] || 0) + 1; }
  }
  for (const e of tous) { if (pris.size >= BRIEFING_MAX) break; pris.add(e); }
  const elements = [...pris].sort(parDate);
  return { elements, complet: elements.length >= BRIEFING_MIN };
}

/* La phrase de tête, vraie dans les trois cas (aucune, moins de 3, 3 à 5). */
export function phraseBriefing(n) {
  if (!n) return "Repère n'a rien à montrer pour ces 7 derniers jours parmi les votes solennels de l'Assemblée, les délibérations en données ouvertes et les budgets. Cela ne signifie pas qu'aucune décision n'a été prise.";
  if (n < BRIEFING_MIN) return `Seulement ${n === 1 ? "une publication" : "deux publications"} ces 7 derniers jours.`;
  return `${n} publications ces 7 derniers jours.`;
}
