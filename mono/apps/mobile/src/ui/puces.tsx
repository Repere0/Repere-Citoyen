/* LES PUCES DE FILTRE, sorties de ui/projets-aides.tsx le 24/12/2026 : l'écran de la couverture filtre de la même façon. */
import type { ReactNode } from "react";
import { Pressable, ScrollView, Text, useWindowDimensions, View } from "react-native";
import { CIBLE, couleurs, PAS, POLICE, RAYON, TYPO } from "../lib/theme";
import { enfonce } from "./mouvement";

export function Puce({ texte, on, onPress, etiquette }: { texte: string; on: boolean; onPress: () => void; etiquette?: string }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: on }} aria-pressed={on} accessibilityLabel={etiquette ?? texte}
      style={({ pressed }) => ({ minHeight: CIBLE, justifyContent: "center", paddingHorizontal: PAS * 4, borderRadius: RAYON.pastille,
        borderWidth: on ? 0 : 1, borderColor: couleurs.trait, backgroundColor: on ? couleurs.encre : couleurs.carte, ...enfonce(pressed) })}>
      <Text style={{ fontSize: 14, fontFamily: POLICE.texteMoyen, color: on ? couleurs.sol : couleurs.encre }}>{texte}</Text>
    </Pressable>
  );
}
export function Rangee({ titre, children }: { titre: string; children: ReactNode }) {
  /* Téléphone : une rangée qui glisse ; écran large : les puces passent à la ligne, toutes visibles. */
  const large = useWindowDimensions().width >= 700;
  return (
    <View style={{ gap: PAS }}>
      <Text style={TYPO.micro}>{titre}</Text>
      {large ? <View style={{ flexDirection: "row", flexWrap: "wrap", gap: PAS * 2 }}>{children}</View>
        : <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: PAS * 2, paddingRight: PAS * 4 }}>{children}</ScrollView>}
    </View>
  );
}
