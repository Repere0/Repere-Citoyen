/* LA MARQUE D'UN GROUPE, SANS LA COULEUR (porteur, 24/12/2026, P0 ; WCAG 1.4.1). Trois formes (rond, carré, losange) alternent dans
 * l'ordre affiché : deux groupes voisins n'ont jamais la même, dans le dessin comme dans la légende. La forme ne dit rien du
 * groupe : ni camp, ni taille, ni rang. */
import { useState } from "react";
import { Pressable, Text, View, type ViewStyle } from "react-native";
import { couleurs, CIBLE, PAS, POLICE, TYPO } from "../lib/theme";
import { TRAIT_FORT } from "../lib/palette";
import { enfonce } from "./mouvement";

const NOMS = ["rond", "carré", "losange"] as const;
export const nomForme = (rang: number) => NOMS[rang % 3];
/* À poser après la taille : le losange est un carré tourné, réduit pour garder la même place. */
export const forme = (rang: number, taille: number, echelle = 1): ViewStyle => ({
  borderRadius: rang % 3 === 0 ? taille / 2 : Math.min(1.5, taille / 6),
  transform: rang % 3 === 2 ? [{ rotate: "45deg" }, { scale: 0.8 * echelle }] : [{ scale: (rang % 3 === 1 ? 0.9 : 1) * echelle }],
});

/* LE TABLEAU ÉQUIVALENT au dessin : groupe, sièges, forme. Replié : la légende dit déjà l'essentiel à l'œil. */
export function TableauGroupes({ lignes, qui }: { lignes: { cle: string; nom: string; sieges: number }[]; qui: string }) {
  const [ouvert, setOuvert] = useState(false);
  const cellule = { paddingVertical: PAS * 2 } as const;
  return (
    <View>
      <Pressable testID="tableau-groupes-bouton" onPress={() => setOuvert(o => !o)} accessibilityRole="button" aria-expanded={ouvert} accessibilityState={{ expanded: ouvert }}
        style={({ pressed }) => ({ minHeight: CIBLE, justifyContent: "center", alignSelf: "flex-start", ...enfonce(pressed) })}>
        <Text style={[TYPO.note, { color: couleurs.lien, fontFamily: POLICE.texteMoyen }]}>{ouvert ? "Masquer le tableau" : "Lire ces chiffres en tableau"}</Text>
      </Pressable>
      {ouvert ? (
        <View role="table" testID="tableau-groupes" aria-label={`${qui} par groupe`}>
          <View role="row" style={{ flexDirection: "row", gap: PAS * 3, borderBottomWidth: 1, borderBottomColor: TRAIT_FORT }}>
            <Text role="columnheader" style={[TYPO.note, cellule, { flex: 1 }]}>Groupe</Text>
            <Text role="columnheader" style={[TYPO.note, cellule, { width: 64 }]}>Forme</Text>
            <Text role="columnheader" style={[TYPO.note, cellule, { width: 56, textAlign: "right" }]}>Sièges</Text>
          </View>
          {lignes.map((l, i) => (
            <View key={l.cle} role="row" style={{ flexDirection: "row", gap: PAS * 3, borderBottomWidth: 1, borderBottomColor: couleurs.trait }}>
              <Text role="rowheader" style={[TYPO.corps, cellule, { flex: 1 }]}>{l.nom}</Text>
              <Text role="cell" style={[TYPO.note, cellule, { width: 64 }]}>{nomForme(i)}</Text>
              <Text role="cell" style={[TYPO.corps, cellule, { width: 56, textAlign: "right", fontVariant: ["tabular-nums"] }]}>{l.sieges}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}
