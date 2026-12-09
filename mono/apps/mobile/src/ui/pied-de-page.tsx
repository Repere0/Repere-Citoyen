/* LE PIED DE PAGE (porteur, 09/12/2026, hotfix premium : « les liens flottent dans le vide et prennent une place
   folle »). Une bordure fine au-dessus, une seule ligne : « Signaler une erreur » à gauche, « Copier le lien » à
   droite (web). Passe à la ligne si l'écran est étroit. */
import { StyleSheet, View } from "react-native";
import { couleurs, PAS } from "../lib/theme";
import type { Signalement } from "../lib/pied";
import { LienSignaler } from "./contact";
import { BoutonCopierLien } from "./partage/partager-texte";

export function PiedDePage({ signalement }: { signalement: Signalement | null }) {
  return (
    <View testID="pied-de-page" style={{ marginTop: PAS * 6, paddingTop: PAS * 2, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: couleurs.trait,
      flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", columnGap: PAS * 4 }}>
      {signalement ? <LienSignaler {...signalement} /> : <View />}
      <BoutonCopierLien compact />
    </View>
  );
}
