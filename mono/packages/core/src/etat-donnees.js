/* L'ÉTAT D'UNE FAMILLE DE DONNÉES (porteur, 24/12/2026, P0). Une seule règle, lue par la collecte (scripts/etat-donnees.mjs, qui
 * alerte) et par l'écran « Sources » (qui la REFAIT avec la date du jour : un fichier gardé hors ligne ne se dit pas à jour,
 * invariant 9).
 *   bloqué  : rien de publié, aucune date de relevé, relevé plus vieux que le délai, ou un territoire de la bêta resté ancien ;
 *   dégradé : servie, mais une partie est ancienne, la source dépasse son rythme, ou une information de provenance manque ;
 *             ou le nombre de lignes a brusquement changé (`anomalie`, écrite par scripts/lignage.mjs) ;
 *             (plusieurs sources, `sources_multiples` : l'adresse est sur chaque ligne, pas dans l'en-tête) ;
 *   ok      : le reste. « ok » veut dire « relevée à temps », jamais « exacte » ni « complète ». */
const JOUR = 864e5;
const age = (d, auj) => { const n = d ? Math.floor((Date.parse(auj) - Date.parse(d)) / JOUR) : NaN; return Number.isFinite(n) ? n : null; };
export function statutFamille(f, aujourdhui) {
  const bloque = [], degrade = [];
  if (f.absente) bloque.push(f.absente);
  else {
    const a = age(f.releve, aujourdhui);
    if (a === null) bloque.push("date du relevé non écrite");
    else if (a > f.delai) bloque.push(`relevé vieux de ${a} jours, pour ${f.delai} au plus`);
    if (f.delai_source) { const s = age(f.source, aujourdhui); if (s !== null && s > f.delai_source) degrade.push(`source publiée il y a ${s} jours, pour ${f.delai_source} attendus`); }
    bloque.push(...(f.bloquants || [])); degrade.push(...(f.partiels || []));
    if (f.anomalie) degrade.push(`anomalie : ${f.anomalie}`);
    for (const [cle, nom] of [["producteur", "producteur"], ["licence", "licence"], ["url", "adresse de la source"]]) if (!f[cle] && !(cle === "url" && f.sources_multiples)) degrade.push(`non écrit dans le fichier : ${nom}`);
  }
  return { statut: bloque.length ? "bloqué" : degrade.length ? "dégradé" : "ok", raisons: [...bloque, ...degrade] };
}
export const LIBELLE_STATUT = { ok: "Relevée à temps", "dégradé": "Dégradée", "bloqué": "En retard ou absente" };
