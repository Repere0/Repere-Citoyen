/* DÉFILER VERS CE QU'ON VIENT DE CHOISIR (02/12/2026, porteur : « au clic sur un cercle ou un filtre, un défilement
 * fluide vers la section correspondante »).
 *
 * Mesuré avant : toucher un niveau de « Qui décide » filtrait la carte… 1,5 écran plus bas, sans rien montrer.
 *
 * Sur le web (la bêta), l'élément visé est un nœud du DOM : scrollIntoView défile le conteneur qui le porte (le
 * ScrollView de Page), en douceur, ou d'un coup si le lecteur a demandé de réduire les animations. Sur iOS et Android,
 * rien pour l'instant : l'application native n'est pas celle de la bêta (dit, pas deviné). Le défilement attend la
 * fin du rendu (le contenu filtré n'existe pas encore au moment du toucher). */
import { Platform } from "react-native";
import type { RefObject } from "react";

export function defilerVers(cible: RefObject<unknown>, reduit: boolean) {
  if (Platform.OS !== "web") return;
  setTimeout(() => {
    const n = cible.current as { scrollIntoView?: (o: ScrollIntoViewOptions) => void } | null;
    if (n && typeof n.scrollIntoView === "function") n.scrollIntoView({ behavior: reduit ? "auto" : "smooth", block: "start" });
  }, 60);
}

/* LE RETOUR À LA LISTE (porteur, 26/12/2026) : lire et rendre la position du bloc qui défile autour d'un élément. Web seulement ; ailleurs, rien. */
export function defilant(cible: RefObject<unknown>): HTMLElement | null {
  let n = Platform.OS === "web" ? (cible.current as HTMLElement | null) : null;
  while (n && !/auto|scroll/.test(getComputedStyle(n).overflowY)) n = n.parentElement;
  return n;
}
export const positionLue = (cible: RefObject<unknown>) => defilant(cible)?.scrollTop ?? 0;
export function poserPosition(cible: RefObject<unknown>, y: number) {
  const n = defilant(cible);
  if (n) n.scrollTop = y;
}
