/* UN TITRE OFFICIEL LONG, EN DEUX LIGNES (28/11/2026, hotfix H3, audit du jour).
 *
 * Mesuré en production le 28/11 sur 41 titres du calendrier : médiane 4 lignes, 90e centile 7, maximum 11 (307 caractères),
 * en gras. Sans IA : on ne réécrit rien. Le titre est coupé à deux lignes, et « Lire tout » le déplie sur place. Le texte
 * officiel reste entier dans la page (le lecteur d'écran le lit en entier, invariant 4) ; seul l'œil est soulagé.
 *
 * Le seuil est un nombre de caractères, pas une mesure de rendu : à 390 px, une ligne de 17 px tient environ 35 caractères,
 * deux lignes environ 70. À 60, un titre qui pourrait passer sur trois lignes a toujours son bouton ; un titre court n'en a
 * jamais. Sur grand écran, un titre de 61 caractères peut avoir un bouton qui ne déplie rien : c'est le prix d'une règle
 * qui ne dépend pas du moteur de rendu.
 *
 * MESURE DU RENDU EN PLUS DU SEUIL (porteur, 16/12/2026, brief UI/UX, chantier 1 : « ne pas se fier uniquement au seuil
 * de 60 caractères »). Sous le seuil, le titre est mesuré une fois rendu : s'il fait plus de deux lignes (grande police
 * du confort de lecture, colonne étroite), il est replié et « Lire tout » apparaît. Le titre garde tout son texte, que
 * le lecteur d'écran lit en entier. */
import { useEffect, useState, type ReactNode } from "react";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Pressable, StyleSheet, Text, TextStyle, View } from "react-native";
import { CIBLE, couleurs, PAS, POLICE, TYPO } from "../lib/theme";
import { enfonce } from "./mouvement";

export const SEUIL_TITRE_LONG = 60;

/* `lien` (16/12/2026, chantier 3) : le titre ouvre une fiche. Le lien enveloppe le titre et son chevron ; « Lire tout »
   reste un bouton FRÈRE du lien, dessous, jamais à l'intérieur (aucun interactif imbriqué). Le lecteur d'écran entend
   le titre entier dans le nom du lien, replié ou non. */
/* `action` (27/12/2026) : un second bouton, à droite de « Lire tout », pour ne pas lui donner une ligne de plus. */
export function TitreDepliable({ texte, style, testID, lien, action }: {
  texte: string; style: TextStyle; testID?: string; lien?: { onPress: () => void; etiquette: string; avant?: ReactNode }; action?: ReactNode;
}) {
  const [ouvert, setOuvert] = useState(false);
  const [deborde, setDeborde] = useState(false);
  useEffect(() => { setDeborde(false); }, [texte]);
  const long = (texte || "").length > SEUIL_TITRE_LONG || deborde;
  const ligne = Number(StyleSheet.flatten(style)?.lineHeight) || 24;
  /* Sous le seuil, le titre est d'abord rendu sans limite : sa hauteur dit son nombre de lignes. Plus de deux lignes :
     il est replié et « Lire tout » apparaît. Une fois vu trop long, il le reste (jusqu'à un autre texte). */
  const titre = (
    <Text testID={testID} style={style} numberOfLines={long && !ouvert ? 2 : undefined}
      onLayout={long ? undefined : e => { if (e.nativeEvent.layout.height > ligne * 2 + 2) setDeborde(true); }}>{texte}</Text>
  );
  return (
    <View>
      {lien ? (
        <Pressable onPress={lien.onPress} accessibilityRole="link" accessibilityLabel={lien.etiquette}
          style={({ pressed }) => ({ minHeight: CIBLE, gap: 2, ...enfonce(pressed) })}>
          {lien.avant}
          <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 8 }}>
            <View style={{ flex: 1 }}>{titre}</View>
            <Ionicons name="chevron-forward" size={18} color={couleurs.sourd} style={{ marginTop: 2 }} accessible={false} importantForAccessibility="no" />
          </View>
        </Pressable>
      ) : titre}
      <View style={action ? { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: PAS * 6 } : null}>
      {long ? (
        <Pressable onPress={() => setOuvert(o => !o)} accessibilityRole="button"
          accessibilityLabel={ouvert ? "Réduire le titre" : "Lire tout le titre"} testID="lire-tout" accessibilityState={{ expanded: ouvert }} aria-expanded={ouvert}
          style={({ pressed }) => ({ minHeight: CIBLE, justifyContent: "center", alignSelf: "flex-start", ...enfonce(pressed) })}>
          <Text style={[TYPO.note, { color: couleurs.lien, fontFamily: POLICE.texteMoyen }]}>{ouvert ? "Réduire" : "Lire tout"}</Text>
        </Pressable>
      ) : null}
      {action}
      </View>
    </View>
  );
}
