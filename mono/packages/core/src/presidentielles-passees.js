/* Une seule règle de calcul pour l'écran et pour la page écrite sans JavaScript (scripts/sans-js.mjs). */
const pc = x => `${(x * 100).toLocaleString("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}\u00a0%`;
const n = x => x.toLocaleString("fr-FR");
export function faitsDuTour(t) {
  return [
    `Participation : ${pc(t.votants / t.inscrits)}. Abstention : ${pc((t.inscrits - t.votants) / t.inscrits)}.`,
    `${n(t.inscrits)} inscrits, ${n(t.votants)} votants.`,
    `${n(t.exprimes)} suffrages exprimés\u00a0; ${n(t.votants - t.exprimes)} blancs et nuls${t.blancs === null ? "" : `, dont ${n(t.blancs)} blancs`}.`,
  ];
}
/* La ligne d'une année, repliée : la participation des deux tours. */
export const participationAnnee = tours => `Participation : ${tours.map(t => pc(t.votants / t.inscrits)).join(", puis ")}`;
/* De la plus récente à la plus ancienne ; dans une année, le premier tour d'abord. */
export function parAnnee(tours) {
  return [...new Set(tours.map(t => t.annee))].sort((a, b) => b - a).map(annee => ({ annee, tours: tours.filter(t => t.annee === annee).sort((a, b) => a.tour - b.tour) }));
}
