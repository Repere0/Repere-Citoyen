/* LA FRAÎCHEUR DE REPÈRE LUI-MÊME (porteur, 25/12/2026) : quand la dernière collecte a réussi, et si deux copies des données se contredisent.
 * Calculé à l'affichage : une page gardée depuis trois jours le dit (invariant 9). Trois états : récente, ancienne, impossible à vérifier. */
import { minuteParis } from "./aujourdhui.js";
import { jourFr } from "./format.js";

export const DELAI_COLLECTE_H = 24;
/* « jeudi 26 novembre 2026 à 16 h 49 », à l'heure de Paris (changement d'heure compris). */
export function quandParis(iso) {
  const [j, h] = minuteParis(new Date(iso)).split("T"), [hh, mm] = h.split(":");
  return `${jourFr(j)} à ${Number(hh)} h ${mm}`;
}
export function etatPublication(p, maintenant = new Date()) {
  const t = Date.parse(p?.collecte);
  if (!Number.isFinite(t)) return { code: "inconnue", titre: "Dernière collecte réussie : date impossible à vérifier", corps: "Chaque écran garde la date de ses propres données.", alerte: true };
  const titre = `Dernière collecte réussie : ${quandParis(p.collecte)}`;
  if (p.statut === "desynchro") return { code: "desynchro", titre, alerte: true,
    corps: "Désynchronisation : deux copies des données de Repère ne correspondent plus. La mise en ligne suivante est bloquée ; Repère garde la dernière version vérifiée." };
  if (maintenant.getTime() - t > DELAI_COLLECTE_H * 36e5) return { code: "ancienne", titre, alerte: true,
    corps: `Aucune collecte n'a réussi depuis plus de ${DELAI_COLLECTE_H} heures. Les données affichées datent de cette collecte ou d'avant.` };
  return { code: "recente", titre, corps: "Repère relit ses sources une fois par jour.", alerte: false };
}
