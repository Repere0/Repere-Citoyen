/* DEUX FORMES D'ACTION DISCRÈTES (porteur, 09/12/2026, hotfix premium : « boutons massifs »).
 * - LienFleche : au téléphone et à la tablette, une ligne PLEINE LARGEUR (48 px, chevron à droite) : on voit d'un coup d'oeil ce qui se touche
 *   (porteur, 26/12/2026). Sur ordinateur, et avec `inline`, un texte suivi de « → », sans fond. Pour une action secondaire
 *   (« Site officiel de la mairie », « 22 projets aidés par l'État »). Cible de 48 px, comme partout.
 * - GroupeLiens : plusieurs lignes d'action dans une seule surface, séparées par un filet.
 * - BoutonContour : un bouton à contour fin, fond transparent, avec une flèche. Pour l'action d'une carte qui n'est pas
 *   l'action principale de l'écran (« Voir ce qui se passe à Melun »). Aucune couleur neuve : l'encre du thème. */
import { Children, useContext, type ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useBureau } from "../lib/bureau";
import { CIBLE, couleurs, FILET, PAS, POLICE, RAYON, surface, TYPO } from "../lib/theme";
import { DansUneCarte } from "./contexte-carte";
import { enfonce } from "./mouvement";

/* `gras` (09/12/2026) : sur les pages du bureau où chaque lien est noir et gras (desktop-ux-final-web.mjs). */
export function LienFleche({ texte, onPress, icone, etiquette, role = "link", testID, gras = false, inline = false }: {
  texte: string; onPress: () => void; icone?: keyof typeof Ionicons.glyphMap; etiquette?: string; role?: "link" | "button"; testID?: string; gras?: boolean; inline?: boolean;
}) {
  const { bureau } = useBureau(), ou = useContext(DansUneCarte);
  if (!bureau && !inline) return (
    <Pressable onPress={onPress} accessibilityRole={role} accessibilityLabel={etiquette ?? texte} testID={testID}
      style={({ pressed }) => [{ minHeight: CIBLE, width: "100%", flexDirection: "row", alignItems: "center", gap: PAS * 3, paddingVertical: PAS * 2 },
        ou === "carte" ? null : { paddingHorizontal: PAS * 4 }, ou ? null : { ...surface(2), borderRadius: RAYON.bloc }, enfonce(pressed)]}>
      {icone ? <Ionicons name={icone} size={18} color={couleurs.encre} accessible={false} importantForAccessibility="no" /> : null}
      <Text style={[TYPO.corps, { flex: 1, minWidth: 0, color: couleurs.encre, fontFamily: POLICE.texteMoyen }]}>{texte}</Text>
      <Ionicons name="chevron-forward" size={20} color={couleurs.sourd} accessible={false} importantForAccessibility="no" />
    </Pressable>
  );
  return (
    <Pressable onPress={onPress} accessibilityRole={role} accessibilityLabel={etiquette ?? texte} testID={testID}
      style={({ pressed }) => ({ minHeight: CIBLE, alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: PAS * 2, ...enfonce(pressed) })}>
      {icone ? <Ionicons name={icone} size={18} color={couleurs.lien} accessible={false} importantForAccessibility="no" /> : null}
      <Text style={[TYPO.corps, { color: couleurs.lien, fontFamily: gras ? POLICE.texteGras : POLICE.texteMoyen }]}>{texte}</Text>
      <Text style={[TYPO.corps, { color: couleurs.lien, fontFamily: gras ? POLICE.texteGras : POLICE.texteMoyen }]} accessible={false} importantForAccessibility="no">→</Text>
    </Pressable>
  );
}

export function BoutonContour({ texte, court, onPress, testID }: { texte: string; /* Affiché à la place d'un texte qui prendrait deux lignes ; le nom accessible reste entier et le contient. */ court?: string; onPress: () => void; testID?: string }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={texte} testID={testID}
      style={({ pressed }) => ({ minHeight: CIBLE, alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: PAS * 2,
        paddingHorizontal: PAS * 4, paddingVertical: PAS * 2, maxWidth: "100%", borderRadius: RAYON.pastille, borderWidth: 1.5, borderColor: couleurs.encre, backgroundColor: "transparent", ...enfonce(pressed) })}>
      <Text style={[TYPO.reponse, { color: couleurs.encre, flexShrink: 1 }]}>{court ?? texte}</Text>
      <View accessible={false} importantForAccessibility="no-hide-descendants"><Text style={[TYPO.reponse, { color: couleurs.encre }]}>→</Text></View>
    </Pressable>
  );
}

export function GroupeLiens({ children, testID }: { children: ReactNode; testID?: string }) {
  const { bureau } = useBureau(), l = Children.toArray(children).filter(Boolean);
  if (!l.length) return null;
  if (bureau) return <View testID={testID} style={{ gap: PAS }}>{l}</View>;
  return (
    <DansUneCarte.Provider value="groupe">
      <View testID={testID} style={{ ...surface(2), borderRadius: RAYON.bloc, overflow: "hidden" }}>
        {l.map((x, i) => <View key={i} style={i ? { borderTopWidth: 1, borderTopColor: FILET.n2 } : null}>{x}</View>)}
      </View>
    </DansUneCarte.Provider>
  );
}
