/* « ? » APRÈS UN TERME (porteur, 25/12/2026, ADR 0040) : une petite icône en ligne, jamais un soulignement (décision du 09/11/2026). Elle ouvre la définition
 * dans le dictionnaire. À la première occurrence du terme sur la page seulement. La zone tactile fait 48 px sans écarter les lignes. */
import { Platform, Pressable } from "react-native";
import { router } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { CIBLE, couleurs, PAS } from "../lib/theme";
import { enfonce } from "./mouvement";

export function AideTerme({ mot }: { mot: string }) {
  const dit = `Comprendre ce terme : ${mot}`;
  return (
    <Pressable testID="aide-terme" onPress={() => router.push({ pathname: "/dictionnaire", params: { mot } })} accessibilityRole="link" accessibilityLabel={dit}
      ref={e => { if (Platform.OS === "web" && e) (e as unknown as HTMLElement).title = dit; }}
      style={({ pressed }) => ({ width: CIBLE, height: CIBLE, marginVertical: -PAS * 3, alignItems: "center", justifyContent: "center", ...enfonce(pressed) })}>
      <Ionicons name="help-circle-outline" size={18} color={couleurs.sourd} accessible={false} importantForAccessibility="no" />
    </Pressable>
  );
}
