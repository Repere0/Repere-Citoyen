/* LES DEUX ÉTAPES DU BUDGET (13/11/2026, porteur ; déplacées de l'accueil vers Finances le 01/12/2026 : sur l'accueil,
   elles répétaient le nom du maire que « Vos décideurs » montre juste dessous, et l'accueil doit tenir en 2 écrans).
   Les mots de la loi : code général des collectivités territoriales, art. L. 2312-1 (proposé par le maire, voté par le
   conseil municipal). */
import { Text, View } from "react-native";
import { couleurs, PAS, POLICE, TYPO } from "../lib/theme";

export function EtapeBudget({ n, titre, detail }: { n: number; titre: string; detail?: string | null }) {
  return (
    /* 26/11/2026 (porteur) : le rond (24 px, la hauteur d'une ligne de titre) s'aligne sur le titre, pas sur le bloc. */
    <View style={{ flexDirection: "row", alignItems: "flex-start", gap: PAS * 3 }} accessible accessibilityLabel={`Étape ${n} : ${titre}${detail ? `. ${detail}` : ""}`}>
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


export function EtapesBudget({ maire }: { maire: string | null }) {
  return (
    <View style={{ gap: PAS * 3 }} testID="etapes-budget">
      <EtapeBudget n={1} titre="Le maire propose le budget" detail={maire} />
      <EtapeBudget n={2} titre="Le conseil municipal vote ce budget" />
    </View>
  );
}
