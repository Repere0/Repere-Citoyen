/* L'EXPLORATEUR (porteur, 09/12/2026, lot 3 de la V2) : comptes de la commune exercice par exercice et recherche
   documentaire. Ouvert depuis la barre latérale du bureau et « Aller plus loin » sur le téléphone. */
import { Stack } from "expo-router";
import { View } from "react-native";
import { PAS } from "../lib/theme";
import { useSelection } from "../lib/selection";
import { srcComptesPublies } from "../lib/sources";
import { useTheme } from "../lib/themeChoix";
import { AvecDonnees, Page, Question } from "../ui/page";
import { Explorer } from "../ui/Explorer";

export default function ExplorerEcran() {
  useTheme();
  const { choix } = useSelection();
  return (
    <AvecDonnees rendu={r => (
      /* 10/12/2026 (porteur, capture 09) : pas de colonne de lecture vide à gauche : la page prend toute la largeur. */
      <Page colonnes={false}>
        <Stack.Screen options={{ title: "Explorer" }} />
        <View style={{ width: "100%", maxWidth: 1200, alignSelf: "center", gap: PAS * 4 }}>
        <Question etiquette={r.d.nomCommune} question="Explorer les comptes et les décisions" />
        {choix ? <Explorer nom={r.d.nomCommune} insee={choix.insee} dep={r.d.dep} fiche={r.d.fiche as never} index={r.index as never} source={srcComptesPublies(r.d as never)} /> : null}
        </View>
      </Page>
    )} />
  );
}
