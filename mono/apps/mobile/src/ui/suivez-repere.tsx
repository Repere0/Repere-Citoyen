/* « SUIVEZ REPÈRE » (28/11/2026, porteur) : Instagram, X, LinkedIn, en pied de l'accueil. Rien si aucune adresse n'est
 * réglée dans app.json : jamais un lien mort. Un lien simple, ouvert par le lecteur : aucun paramètre de suivi
 * (reseaux-regle.ts le refuse), aucun script tiers, aucun bouton « partager » de ces réseaux. */
import { Pressable, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { RESEAUX } from "../lib/reseaux";
import { CIBLE, couleurs, PAS, TYPO } from "../lib/theme";
import { enfonce } from "./mouvement";
import { niveauTitre } from "./titre";
import { ouvrirLien } from "../lib/ouvrir-lien";

export function SuivezRepere() {
  if (!RESEAUX.length) return null;
  return (
    <View testID="suivez-repere" style={{ gap: PAS * 2, alignItems: "center", marginTop: PAS * 6 }}>
      <Text style={TYPO.etiquette} {...niveauTitre(2)}>Suivez Repère</Text>
      <View style={{ flexDirection: "row", gap: PAS * 4 }}>
        {RESEAUX.map(r => (
          <Pressable key={r.cle} onPress={() => ouvrirLien(r.url)} accessibilityRole="link" accessibilityLabel={r.etiquette}
            style={({ pressed }) => ({ minWidth: CIBLE, minHeight: CIBLE, alignItems: "center", justifyContent: "center", ...enfonce(pressed) })}>
            <Ionicons name={r.icone} size={24} color={couleurs.encre} accessible={false} importantForAccessibility="no" />
          </Pressable>
        ))}
      </View>
    </View>
  );
}
