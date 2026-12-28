/* LE BUDGET DU DÉPARTEMENT ET DE LA RÉGION (porteur, 28/12/2026). Mêmes fichiers de l'OFGL, mêmes règles que la commune : montants par habitant
 * publiés, parts sur 100 € calculées. Aucun autre territoire n'est cité : pas de médiane, pas de rang (invariant 3).
 *
 * PARIS : depuis le 1er janvier 2019, une seule collectivité est à la fois commune et département (loi du 28 février 2017). Avant 2019, les
 * montants publiés sous « 75 » sont ceux d'une autre collectivité : ils ne sont pas mis à la suite. */
import { dernierExercice, population, SEUIL_PERIMETRE } from "./comptes.js";
import { parHabitant, repartitionDepenses } from "./visuels.js";

const PARIS_UNIQUE_DEPUIS = 2019;
/** @param {Record<string, unknown[]> | null | undefined} comptes @param {[string, string][]} agregats @param {"dept" | "region"} niveau @param {string} code */
export function budgetTerritoire(comptes, agregats, niveau, code) {
  const paris = niveau === "dept" && code === "75";
  const lus = Object.fromEntries(Object.entries(comptes || {}).filter(([an]) => /^\d{4}$/.test(an) && (!paris || Number(an) >= PARIS_UNIQUE_DEPUIS)));
  const ex = dernierExercice({ comptes: lus }, agregats || []);
  if (!ex) return null;
  const hab = parHabitant(ex.ex);
  if (hab.depenses === null) return null;
  const annees = Object.keys(lus).sort().reverse().map(an => ({ an, depenses: parHabitant(lus[an]).depenses })).filter(x => x.depenses !== null);
  const avant = lus[String(Number(ex.an) - 1)], dAvant = avant ? parHabitant(avant).depenses : null;
  const p1 = avant ? population(avant) : null, p2 = population(ex.ex);
  const comparable = dAvant !== null && dAvant > 0 && !!p1 && !!p2 && Math.abs(p2 - p1) / p1 <= SEUIL_PERIMETRE;
  return { an: ex.an, ex: ex.ex, hab, annees, paris, repartition: repartitionDepenses(ex.ex),
    tendance: comparable ? Math.round((hab.depenses - dAvant) / dAvant * 1000) / 10 : null };
}
