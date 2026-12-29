/* LES PRÉCISIONS, DANS UNE BULLE (porteur, 29/12/2026 : « c'est de la data super importante, mais il faut la réduire en
 * taille ou la cacher derrière une bulle, sinon ça fait trop lourd », et « je le dis pour toute l'appli »).
 * Une pastille discrète (icône d'information et un libellé court), fermée d'emblée sur téléphone comme sur ordinateur ;
 * un toucher déplie une bulle au texte plus petit (TYPO.micro). Rien n'est retiré : méthode, source, date de relevé,
 * chiffres détaillés restent à un geste. Le lecteur d'écran entend « déplié » ou « replié ». */
import { useState, type ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { couleurs, PAS, POLICE, RAYON, TYPO } from "../lib/theme";
import { enfonce } from "./mouvement";
import { ChevronOuvrir } from "./details";

export function Precisions({ titre, children, testID }: { titre: string; children: ReactNode; testID?: string }) {
  const [ouvert, setOuvert] = useState(false);
  return (
    <View testID={testID} style={{ gap: PAS * 2, alignItems: "flex-start" }}>
      <Pressable onPress={() => setOuvert(o => !o)} accessibilityRole="button" accessibilityState={{ expanded: ouvert }} aria-expanded={ouvert}
        accessibilityLabel={titre} testID={testID ? `${testID}-bouton` : undefined}
        style={({ pressed }) => ({ minHeight: 44, flexDirection: "row", alignItems: "center", gap: PAS * 2, paddingHorizontal: PAS * 3,
          borderRadius: RAYON.pastille, backgroundColor: couleurs.voile, ...enfonce(pressed) })}>
        <Ionicons name="information-circle-outline" size={18} color={couleurs.sourd} accessible={false} importantForAccessibility="no" />
        <Text style={[TYPO.note, { color: couleurs.encre, fontFamily: POLICE.texteMoyen }]}>{titre}</Text>
        <ChevronOuvrir ouvert={ouvert} />
      </Pressable>
      {ouvert ? (
        <View testID={testID ? `${testID}-bulle` : undefined} style={{ alignSelf: "stretch", gap: PAS * 2, padding: PAS * 4, borderRadius: RAYON.bloc, backgroundColor: couleurs.voile }}>
          {children}
        </View>
      ) : null}
    </View>
  );
}

/* Le texte d'une bulle : petit, gris secondaire (contraste AA mesuré sur le voile). */
export function TextePrecision({ children, testID }: { children: ReactNode; testID?: string }) {
  return <Text testID={testID} style={TYPO.micro}>{children}</Text>;
}
