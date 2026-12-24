/* LES DEUX ÉTAPES DU BUDGET (13/11/2026, porteur ; déplacées de l'accueil vers Finances le 01/12/2026 : sur l'accueil,
   elles répétaient le nom du maire que « Vos décideurs » montre juste dessous, et l'accueil doit tenir en 2 écrans).
   Les mots de la loi : code général des collectivités territoriales, art. L. 2312-1 (proposé par le maire, voté par le
   conseil municipal). */
import { Text, View } from "react-native";
import { couleurs, PAS, POLICE, TYPO } from "../lib/theme";

export function EtapeBudget({ n, titre, detail }: { n: number; titre: string; detail?: string | null }) {
  return (
    /* 26/11/2026 (porteur) : le rond (24 px, la hauteur d'une ligne de titre) s'aligne sur le titre, pas sur le bloc. */
    <View role="group" style={{ flexDirection: "row", alignItems: "flex-start", gap: PAS * 3 }} accessible accessibilityLabel={`Étape ${n} : ${titre}${detail ? `. ${detail}` : ""}`}>
      <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: couleurs.voile, alignItems: "center", justifyContent: "center" }}>
        <Text style={[TYPO.note, { fontFamily: POLICE.section, color: couleurs.encre }]}>{n}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[TYPO.corps, { fontFamily: POLICE.titre }]}>{titre}</Text>
        {detail ? <Text style={TYPO.note}>{detail}</Text> : null}
      </View>
    </View>
  );
}


/* 09/12/2026 (porteur, hotfix premium, « condense les étapes 1 et 2 ») : les deux étapes sur une seule ligne compacte,
   reliées par une flèche ; elles passent à la ligne si l'écran est trop étroit. Les mots de la loi ne changent pas. */
export function EtapesBudget({ maire }: { maire: string | null }) {
  const etape = (n: number, titre: string, detail?: string | null) => (
    <View role="group" style={{ flexDirection: "row", maxWidth: "100%", alignItems: "center", gap: PAS * 2 }} accessible accessibilityLabel={`Étape ${n} : ${titre}${detail ? `. ${detail}` : ""}`}>
      <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: couleurs.voile, alignItems: "center", justifyContent: "center" }}>
        <Text style={[TYPO.micro, { fontFamily: POLICE.section, color: couleurs.encre }]}>{n}</Text>
      </View>
      <Text style={[TYPO.note, { flexShrink: 1, color: couleurs.encre, fontFamily: POLICE.texteMoyen }]}>{titre}{detail ? <Text style={{ color: couleurs.sourd, fontFamily: POLICE.texte }}>{` (${detail})`}</Text> : null}</Text>
    </View>
  );
  return (
    <View testID="etapes-budget" style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: PAS * 2, rowGap: PAS }}>
      {etape(1, "Le maire propose le budget", maire)}
      <Text style={[TYPO.note, { color: couleurs.sourd }]} accessible={false} importantForAccessibility="no">→</Text>
      {etape(2, "Le conseil municipal vote ce budget")}
    </View>
  );
}
