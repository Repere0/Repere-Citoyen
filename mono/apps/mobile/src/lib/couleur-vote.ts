/* LA COULEUR D'UN VOTE, SELON LE RÉGLAGE (V29 bloc 3, D56). Le réglage « mode daltonien »
 * vit dans repere.profil (ADR 0006). Seuls les écrans de l'application l'utilisent : les
 * cartes de partage gardent leur palette figée (D5). */
import { useProfil } from "./profil";
import { COULEUR_VOTE, COULEUR_VOTE_DALTONIEN, couleurs } from "./theme";
import { rapportContraste } from "./palette";

export function useCouleurVote() {
  const { profil } = useProfil();
  return profil?.modeDaltonien ? COULEUR_VOTE_DALTONIEN : COULEUR_VOTE;
}

/* 24/12/2026 (P0, WCAG 1.4.11) : une position non nulle se voit toujours (3 px au moins, le nombre écrit à côté), et une couleur
   sous 3:1 sur la carte (le corail en sombre, l'émeraude et l'ardoise en clair) est cernée de gris. Les couleurs ne changent pas (invariant 7). */
export const SEGMENT_MIN = 3;
export const contourFaible = (fond: string) => (rapportContraste(fond, couleurs.carte) < 3 ? { borderTopWidth: 1, borderBottomWidth: 1, borderColor: couleurs.sourd } : null);
