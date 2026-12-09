/* DEUX FORMES D'ACTION DISCRÈTES (porteur, 09/12/2026, hotfix premium : « boutons massifs »).
 * - LienFleche : une ligne de texte suivie d'une flèche « → », sans fond ni bordure. Pour une action secondaire
 *   (« Site officiel de la mairie », « 22 projets aidés par l'État »). Cible de 48 px, comme partout.
 * - BoutonContour : un bouton à contour fin, fond transparent, avec une flèche. Pour l'action d'une carte qui n'est pas
 *   l'action principale de l'écran (« Voir ce qui se passe à Melun »). Aucune couleur neuve : l'encre du thème. */
import { Pressable, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { CIBLE, couleurs, PAS, POLICE, RAYON, TYPO } from "../lib/theme";
import { enfonce } from "./mouvement";

/* `gras` (09/12/2026) : sur les pages du bureau où chaque lien est noir et gras (desktop-ux-final-web.mjs). */
export function LienFleche({ texte, onPress, icone, etiquette, role = "link", testID, gras = false }: {
  texte: string; onPress: () => void; icone?: keyof typeof Ionicons.glyphMap; etiquette?: string; role?: "link" | "button"; testID?: string; gras?: boolean;
}) {
  return (
    <Pressable onPress={onPress} accessibilityRole={role} accessibilityLabel={etiquette ?? texte} testID={testID}
      style={({ pressed }) => ({ minHeight: CIBLE, alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: PAS * 2, ...enfonce(pressed) })}>
      {icone ? <Ionicons name={icone} size={18} color={couleurs.lien} accessible={false} importantForAccessibility="no" /> : null}
      <Text style={[TYPO.corps, { color: couleurs.lien, fontFamily: gras ? POLICE.texteGras : POLICE.texteMoyen }]}>{texte}</Text>
      <Text style={[TYPO.corps, { color: couleurs.lien, fontFamily: gras ? POLICE.texteGras : POLICE.texteMoyen }]} accessible={false} importantForAccessibility="no">→</Text>
    </Pressable>
  );
}

export function BoutonContour({ texte, onPress, testID }: { texte: string; onPress: () => void; testID?: string }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={texte} testID={testID}
      style={({ pressed }) => ({ minHeight: CIBLE, alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: PAS * 2,
        paddingHorizontal: PAS * 4, borderRadius: RAYON.pastille, borderWidth: 1.5, borderColor: couleurs.encre, backgroundColor: "transparent", ...enfonce(pressed) })}>
      <Text style={[TYPO.corps, { color: couleurs.encre, fontFamily: POLICE.titre }]}>{texte}</Text>
      <View accessible={false} importantForAccessibility="no-hide-descendants"><Text style={[TYPO.corps, { color: couleurs.encre, fontFamily: POLICE.titre }]}>→</Text></View>
    </Pressable>
  );
}
