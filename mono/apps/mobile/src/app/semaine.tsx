/* CETTE SEMAINE (porteur, 09/12/2026, lot 2 de la V2) : le briefing de la semaine, sur son écran, ouvert depuis le
   bandeau en tête de l'accueil du téléphone (22 h 10) et depuis le Calendrier. */
import { router, Stack } from "expo-router";
import { LienFleche } from "../ui/liens-premium";
import { useSelection } from "../lib/selection";
import { useTheme } from "../lib/themeChoix";
import { AvecDonnees, Page } from "../ui/page";
import { Etiquette } from "../ui/resume";
import { Text, View } from "react-native";
import { PAS, TYPO } from "../lib/theme";
import { niveauTitre } from "../ui/titre";
import { BriefingHebdo } from "../ui/BriefingHebdo";

export default function SemaineEcran() {
  useTheme();
  const { choix } = useSelection();
  return (
    <AvecDonnees rendu={r => (
      <Page>
        <Stack.Screen options={{ title: "Cette semaine" }} />
        {/* 16/12/2026 (porteur, chantier 4.2) : un titre de page à la taille d'une question, plus l'affiche de 40 px sur trois
            lignes ; la commune en étiquette. */}
        <View style={{ gap: PAS }}>
          <Etiquette texte={r.d.nomCommune} />
          <Text style={TYPO.question} {...niveauTitre(1)}>Publié ces 7 derniers jours</Text>
        </View>
        <BriefingHebdo insee={choix ? choix.insee : null} dep={r.d.dep || null} />
        {/* 09/12/2026 (porteur, 22 h 10) : le Repère du jour a quitté le haut de l'accueil du téléphone ; il reste à un geste
            d'ici (et en tête de la page Commune sur l'ordinateur). */}
        <LienFleche testID="lien-repere-du-jour" texte="Le Repère du jour" onPress={() => router.push("/repere-du-jour")} />
      </Page>
    )} />
  );
}
