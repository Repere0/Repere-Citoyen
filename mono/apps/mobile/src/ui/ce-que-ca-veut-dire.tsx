/* « CE QUE ÇA VEUT DIRE » (porteur, 26/12/2026) : sous le premier terme difficile d'une page, une ligne de texte qui se déplie sur place : la
 * définition du dictionnaire, le texte officiel quand il a été relu, et le lien vers le dictionnaire. Le lecteur ne quitte pas sa page. Un mot absent
 * du dictionnaire n'affiche rien. */
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { GLOSSAIRE, sourceDuMot } from "@repere/core";
import { ouvrirLien } from "../lib/ouvrir-lien";
import { mentionPdf } from "../lib/lien-sur.js";
import { CIBLE, couleurs, PAS, TYPO } from "../lib/theme";
import { enfonce } from "./mouvement";

export function CeQueCaVeutDire({ mot }: { mot: string | null | undefined }) {
  const [ouvert, setOuvert] = useState(false);
  const def = mot && Object.hasOwn(GLOSSAIRE, mot) ? (GLOSSAIRE as Record<string, { titre: string; corps: string }>)[mot] : null;
  if (!mot || !def) return null;
  const ref = sourceDuMot(mot);
  const lien = (texte: string, dit: string, ouvrir: () => void) => (
    <Pressable onPress={ouvrir} accessibilityRole="link" accessibilityLabel={dit} style={({ pressed }) => ({ minHeight: CIBLE, justifyContent: "center", alignSelf: "flex-start", ...enfonce(pressed) })}>
      <Text style={[TYPO.note, { color: couleurs.lien }]}>{texte}</Text>
    </Pressable>
  );
  return (
    <View testID="ce-que-ca-veut-dire">
      <Pressable onPress={() => setOuvert(o => !o)} accessibilityRole="button" accessibilityState={{ expanded: ouvert }} aria-expanded={ouvert} accessibilityLabel={`Ce que ça veut dire : ${def.titre}`}
        style={({ pressed }) => ({ minHeight: CIBLE, alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: PAS, ...enfonce(pressed) })}>
        <Text style={[TYPO.note, { color: couleurs.lien, flexShrink: 1 }]}>Ce que ça veut dire : {def.titre}</Text>
        <Ionicons name={ouvert ? "chevron-up" : "chevron-down"} size={14} color={couleurs.sourd} accessible={false} importantForAccessibility="no" />
      </Pressable>
      {ouvert ? (
        <View testID="ce-que-ca-veut-dire-fiche" style={{ paddingLeft: PAS * 3, borderLeftWidth: 2, borderLeftColor: couleurs.trait }}>
          <Text style={TYPO.corps}>{def.corps}</Text>
          {ref ? lien(`Texte de référence : ${ref.texte}${mentionPdf(ref.url)}`, `Texte de référence : ${ref.texte}${mentionPdf(ref.url)}. Ouvrir le site officiel`, () => { ouvrirLien(ref.url); }) : null}
          {lien("Ouvrir dans le dictionnaire", `${def.titre} : ouvrir dans le dictionnaire`, () => router.push({ pathname: "/dictionnaire", params: { mot } }))}
        </View>
      ) : null}
    </View>
  );
}
