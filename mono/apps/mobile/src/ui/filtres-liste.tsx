/* LES FILTRES D'UNE LISTE : pastille, rangée qui défile, groupe et feuille. Écrits pour « Travaux du Sénat » (16/12/2026), partagés avec
 * « Rapports publics » depuis le 28/12/2026. */
import { Modal, Pressable, ScrollView, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { MARQUE_DEFILEMENT } from "../lib/defilement-ios";
import { CIBLE, couleurs, PAS, POLICE, RAYON, TYPO } from "../lib/theme";
import { enfonce } from "./mouvement";
import { niveauTitre } from "./titre";

export function Puce({ texte, on, onPress, etiquette, testID }: { texte: string; on: boolean; onPress: () => void; etiquette?: string; testID?: string }) {
  return (
    <Pressable onPress={onPress} testID={testID} accessibilityRole="button" accessibilityState={{ selected: on }} aria-pressed={on} accessibilityLabel={etiquette ?? texte}
      style={({ pressed }) => ({ minHeight: CIBLE, justifyContent: "center", paddingHorizontal: PAS * 4, borderRadius: RAYON.pastille,
        borderWidth: on ? 0 : 1, borderColor: couleurs.trait, backgroundColor: on ? couleurs.encre : couleurs.carte, ...enfonce(pressed) })}>
      <Text style={{ fontSize: 14, fontFamily: POLICE.texteMoyen, color: on ? couleurs.sol : couleurs.encre }}>{texte}</Text>
    </Pressable>
  );
}
/* `plie` (ordinateur) : à la souris, une rangée qui défile cache ses dernières pastilles sans le dire ; elles passent à la ligne. */
export const Rangee = ({ children, testID, plie = false }: { children: React.ReactNode; testID?: string; plie?: boolean }) => plie ? <View testID={testID} style={{ flexDirection: "row", flexWrap: "wrap", gap: PAS * 2 }}>{children}</View> : (
  <ScrollView horizontal testID={testID} showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: PAS * 2, paddingRight: PAS * 4 }}>{children}</ScrollView>
);
export const Groupe = ({ titre, children, testID }: { titre: string; children: React.ReactNode; testID?: string }) => (
  <View style={{ gap: PAS * 2 }} testID={testID}>
    <Text style={TYPO.etiquette}>{titre}</Text>
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: PAS * 2 }}>{children}</View>
  </View>
);

export function FeuilleFiltres({ visible, fermer, children }: { visible: boolean; fermer: () => void; children: React.ReactNode }) {
  return (
    <Modal aria-label="Filtres" visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={fermer}>
      <View testID="feuille-filtres" style={{ flex: 1, backgroundColor: couleurs.sol }}>
        <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: PAS * 6, paddingTop: PAS * 4, gap: PAS * 3 }}>
          <Text style={[TYPO.question, { flex: 1 }]} {...niveauTitre(1)}>Filtres</Text>
          <Pressable onPress={fermer} accessibilityRole="button" accessibilityLabel="Fermer les filtres"
            style={({ pressed }) => ({ minHeight: CIBLE, minWidth: CIBLE, alignItems: "center", justifyContent: "center", ...enfonce(pressed) })}>
            <Ionicons name="close" size={24} color={couleurs.encre} accessible={false} importantForAccessibility="no" />
          </Pressable>
        </View>
        <ScrollView {...MARQUE_DEFILEMENT} contentContainerStyle={{ width: "100%", maxWidth: 760, alignSelf: "center", padding: PAS * 6, gap: PAS * 6 }}>
          {children}
          <Pressable onPress={fermer} accessibilityRole="button" testID="voir-resultats"
            style={({ pressed }) => ({ minHeight: CIBLE, alignItems: "center", justifyContent: "center", borderRadius: RAYON.pastille, backgroundColor: couleurs.encre, ...enfonce(pressed) })}>
            <Text style={{ fontSize: 16, fontFamily: POLICE.texteMoyen, color: couleurs.sol }}>Voir la liste</Text>
          </Pressable>
        </ScrollView>
      </View>
    </Modal>
  );
}
