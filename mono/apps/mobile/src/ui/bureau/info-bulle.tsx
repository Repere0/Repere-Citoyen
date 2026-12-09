/* L'INFO-BULLE (porteur, 03/12/2026, décision 9) : une petite icône « i » à côté d'un terme technique ; au SURVOL de la
 * souris (et au focus du clavier, pour qui n'a pas de souris), une bulle donne la définition du dictionnaire citoyen.
 * Jamais de définition inventée : un mot absent du dictionnaire n'a pas de bulle. Ordinateur seulement (le téléphone
 * garde « En clair », au toucher). « texte » : une bulle qui n'est pas une définition (aperçu d'un élu, 03/12/2026). */
import { enfonce } from "../mouvement";
import Ionicons from "@expo/vector-icons/Ionicons";
import { definition } from "@repere/core";
import { useState, type ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import { couleurs, PAS, RAYON, TYPO } from "../../lib/theme";
import { OMBRE } from "../../lib/theme";

export function InfoBulle({ mot, texte, children }: { mot?: string; texte?: string; children?: ReactNode }) {
  const [ouverte, setOuverte] = useState(false);
  const def = mot ? (definition(mot) as { titre: string; corps: string } | null) : null;
  const contenu = def ? `${def.titre} : ${def.corps}` : texte;
  if (!contenu) return <>{children}</>;
  return (
    <View style={{ position: "relative", zIndex: ouverte ? 50 : 1, maxWidth: "100%", flexDirection: "row", alignItems: "center" }}>
      <Pressable onHoverIn={() => setOuverte(true)} onHoverOut={() => setOuverte(false)} onFocus={() => setOuverte(true)} onBlur={() => setOuverte(false)}
        accessibilityRole={children ? undefined : "button"} accessibilityLabel={children ? undefined : `Définition : ${contenu}`} testID="info-bulle"
        onPress={() => setOuverte(o => !o)}
        style={({ pressed }) => [{ flexShrink: 1, flexDirection: "row", alignItems: "center", gap: PAS }, pressed && enfonce(true)]}>
        {children}
        {children ? null : <Ionicons name="information-circle-outline" size={16} color={couleurs.accent} accessible={false} importantForAccessibility="no" />}
      </Pressable>
      {ouverte ? (
        <View testID="info-bulle-texte" accessibilityLiveRegion="polite" pointerEvents="none"
          style={{ position: "absolute", top: "100%", left: 0, marginTop: PAS, width: 300, padding: PAS * 3, borderRadius: RAYON.bloc - 4,
            backgroundColor: couleurs.carte, borderWidth: 1, borderColor: couleurs.accent, ...OMBRE }}>
          <Text style={[TYPO.note, { color: couleurs.encre }]}>{contenu}</Text>
        </View>
      ) : null}
    </View>
  );
}
