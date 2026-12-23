/* UN RELEVÉ QUI N'EST PAS DU JOUR LE DIT (porteur, 22/12/2026 ; invariant 9) : rien à l'écran quand il est normal. */
import { Text } from "react-native";
import { phraseReleveAncien } from "@repere/core";
import { couleurs, TYPO } from "../lib/theme";

export function ReleveAncien({ quoi, date }: { quoi: string; date?: string | null }) {
  const phrase = phraseReleveAncien(quoi, date);
  return phrase ? <Text testID="releve-ancien" style={[TYPO.note, { color: couleurs.encre }]}>{phrase}</Text> : null;
}
