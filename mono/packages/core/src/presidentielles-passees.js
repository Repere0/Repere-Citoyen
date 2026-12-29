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
/* La participation d'un tour, en part des inscrits (0 à 1). */
export const tauxParticipation = t => t.votants / t.inscrits;
/* La ligne d'une année : chaque tour nommé (29/12/2026, porteur : « puis » ne disait pas lequel était le second). */
export const participationAnnee = tours => tours.map(t => `${t.tour === 1 ? "1er tour" : "2nd tour"} : ${pc(tauxParticipation(t))}`).join(" · ");
/* LA PHRASE DE LECTURE (29/12/2026) : le second tour, de la première à la dernière élection, et l'écart réel entre le
   plus bas et le plus haut. Ni point de départ choisi pour dessiner une tendance, ni jugement. Un calcul de Repère. */
export function phraseParticipation(tours) {
  const seconds = tours.filter(t => t.tour === 2).sort((a, b) => a.annee - b.annee);
  if (seconds.length < 2) return null;
  const premier = seconds[0], dernier = seconds[seconds.length - 1];
  const bas = seconds.reduce((m, t) => (tauxParticipation(t) < tauxParticipation(m) ? t : m));
  const haut = seconds.reduce((m, t) => (tauxParticipation(t) > tauxParticipation(m) ? t : m));
  return `Au second tour, la participation est passée de ${pc(tauxParticipation(premier))} en ${premier.annee} à ${pc(tauxParticipation(dernier))} en ${dernier.annee}. `
    + `Entre les deux, elle a été au plus bas à ${pc(tauxParticipation(bas))} (${bas.annee}) et au plus haut à ${pc(tauxParticipation(haut))} (${haut.annee}). Calcul de Repère.`;
}
/* La moyenne des tours publiés (0 à 1), annoncée comme un calcul là où elle s'affiche. */
export const moyenneParticipation = tours => tours.reduce((s, t) => s + tauxParticipation(t), 0) / tours.length;
/* Le taux écrit, pour l'écran (« 84,3 % »). */
export const pourcentParticipation = t => pc(tauxParticipation(t));
/* De la plus récente à la plus ancienne ; dans une année, le premier tour d'abord. */
export function parAnnee(tours) {
  return [...new Set(tours.map(t => t.annee))].sort((a, b) => b - a).map(annee => ({ annee, tours: tours.filter(t => t.annee === annee).sort((a, b) => a.tour - b.tour) }));
}
