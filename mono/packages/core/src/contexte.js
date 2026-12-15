/* @repere/core — LA LIGNE DE CONTEXTE D'UNE COMMUNE (porteur, 09/12/2026, lot 2 de la V2).
 * Population (Insee, via le découpage administratif Etalab) et taux de chômage AU SENS DU RECENSEMENT (Insee, via
 * data.gouv.fr) : jamais appelé « taux de chômage » tout court, ce n'est pas celui du BIT. La comparaison, quand elle est
 * demandée, se fait avec la France entière AU SENS DU RECENSEMENT, la même année (ADR 0002 : un fait, jamais « mieux »).
 * Une donnée absente n'est jamais un zéro : elle n'est pas écrite (invariant 5). */
const virgule = n => String(n).replace(".", ",");
/** @param {{ population?: number | null, populationComptes?: number | null, insee?: { annee: string, france?: { taux: number }, communes: Record<string, number> } | null, code?: string | null, france?: boolean, court?: boolean }} [o] @returns {string | null} */
/* Audit V4 (R3, 15/12/2026) : `populationComptes`, la population avec laquelle l'OFGL calcule le montant par habitant.
 * Quand elle diffère de celle de l'Insee (Melun 2025 : 43 919 contre 45 995), les deux sont écrites, chacune avec son
 * producteur : sans elle, le lecteur ne retrouve pas le montant par habitant affiché au-dessus. */
export function ligneContexte({ population = null, insee = null, code = null, france = false, court = false, populationComptes = null } = {}) {
  const morceaux = [];
  const nb = n => n.toLocaleString("fr-FR").replace(/[\u202f\u00a0]/g, " ");
  const deux = typeof population === "number" && population > 0 && typeof populationComptes === "number" && populationComptes > 0 && populationComptes !== population;
  if (typeof population === "number" && population > 0) morceaux.push(`${nb(population)} ${court ? "hab." : "habitant" + (population > 1 ? "s" : "")}${deux ? " (Insee)" : ""}`);
  if (deux) morceaux.push(court ? `${nb(populationComptes)} hab. pour les comptes (OFGL)` : `${nb(populationComptes)} habitants retenus par l'OFGL pour les comptes`);
  const taux = insee && insee.communes && typeof insee.communes[code] === "number" ? insee.communes[code] : null;
  if (taux !== null) {
    const fr = france && insee.france && typeof insee.france.taux === "number" ? ` ; France entière : ${virgule(insee.france.taux)} %` : "";
    morceaux.push(court ? `chômage ${virgule(taux)} % (recensement ${insee.annee})` : `${virgule(taux)} % de chômage (recensement ${insee.annee}${fr})`);
  }
  return morceaux.length ? morceaux.join(" · ") : null;
}
